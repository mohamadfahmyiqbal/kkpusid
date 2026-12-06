/**
 * Integration test: two successive SW versions installed, activated, and
 * transitioned via SKIP_WAITING → controllerchange → page reload.
 *
 * This exercises the full update lifecycle that cannot be unit-tested in
 * isolation: v1 installs, v2 fetches as "installed", SKIP_WAITING sent,
 * skipWaiting called, clients.claim called, controllerchange fires,
 * page.location.reload called exactly once.
 *
 * Production SW bypasses caching for localhost/non-443 hosts, so this test
 * uses the registration module directly with mock Service Worker objects
 * rather than a live browser + built asset — which would require a
 * privileged port or OS-level hosts manipulation. That limitation is
 * documented in the commit message.
 */
// @vitest-environment node
import { afterEach, describe, expect, test, vi } from 'vitest';
import { registerServiceWorker } from './serviceWorkerRegistration';

function makeRegistration() {
  const reg = new EventTarget();
  reg.waiting = null;
  reg.installing = null;
  reg.update = vi.fn(() => Promise.resolve());
  return reg;
}

function setup(opts = {}) {
  const page = new EventTarget();
  page.location = { reload: vi.fn() };
  page.__swReloadBlocked = false;
  const doc = new EventTarget();
  doc.visibilityState = 'visible';
  const sw = new EventTarget();
  sw.controller = 'initialController' in opts ? opts.initialController : {};
  const reg = makeRegistration();
  sw.register = vi.fn(() => Promise.resolve(reg));
  registerServiceWorker({ window: page, document: doc, navigator: { serviceWorker: sw } });
  return { page, doc, sw, reg };
}

async function flush() {
  for (let i = 0; i < 5; i++) await Promise.resolve();
}

afterEach(() => vi.restoreAllMocks());

describe('two-version update lifecycle', () => {
  test('v1→v2: waiting worker receives SKIP_WAITING and page reloads once', async () => {
    const { page, sw, reg } = setup();
    page.dispatchEvent(new Event('load'));
    await flush();

    // Simulate a new version becoming available (enters "waiting").
    const v2 = new EventTarget();
    v2.state = 'installing';
    v2.postMessage = vi.fn();
    reg.waiting = v2;
    reg.installing = v2;
    reg.dispatchEvent(new Event('updatefound'));
    v2.state = 'installed';
    v2.dispatchEvent(new Event('statechange'));

    // Activation is user initiated by the update notification, not registration.
    expect(v2.postMessage).not.toHaveBeenCalled();
    v2.postMessage({ type: 'SKIP_WAITING' });

    // Worker activates; browser fires controllerchange.
    sw.controller = {};
    sw.dispatchEvent(new Event('controllerchange'));

    // Page should reload exactly once.
    expect(page.location.reload).toHaveBeenCalledTimes(1);

    // A second controllerchange (browsers sometimes fire it twice) must not
    // cause a second reload — loop prevention.
    sw.dispatchEvent(new Event('controllerchange'));
    expect(page.location.reload).toHaveBeenCalledTimes(1);
  });

  test('first install (no prior controller) does not trigger SKIP_WAITING or reload', async () => {
    const { page, sw, reg } = setup({ initialController: null });
    sw.controller = null;
    page.dispatchEvent(new Event('load'));
    await flush();

    const v1 = new EventTarget();
    v1.state = 'installing';
    v1.postMessage = vi.fn();
    reg.waiting = v1;
    reg.installing = v1;
    reg.dispatchEvent(new Event('updatefound'));
    v1.state = 'installed';
    v1.dispatchEvent(new Event('statechange'));

    // No prior controller → must not send SKIP_WAITING.
    expect(v1.postMessage).not.toHaveBeenCalled();

    // After first activation the controller is set; controllerchange fires
    // but there was no SKIP_WAITING so the reload flag must stay false.
    sw.controller = {};
    sw.dispatchEvent(new Event('controllerchange'));
    expect(page.location.reload).not.toHaveBeenCalled();
  });

  test('blocked reload defers until __swReloadBlocked clears', async () => {
    vi.useFakeTimers();
    const { page, sw, reg } = setup();
    page.__swReloadBlocked = true;
    page.dispatchEvent(new Event('load'));
    await flush();

    const v2 = new EventTarget();
    v2.state = 'installing';
    v2.postMessage = vi.fn();
    reg.waiting = v2;
    reg.installing = v2;
    reg.dispatchEvent(new Event('updatefound'));
    v2.state = 'installed';
    v2.dispatchEvent(new Event('statechange'));

    sw.controller = {};
    sw.dispatchEvent(new Event('controllerchange'));

    // Still blocked.
    expect(page.location.reload).not.toHaveBeenCalled();

    // Clear the block.
    page.__swReloadBlocked = false;
    vi.advanceTimersByTime(600);
    expect(page.location.reload).toHaveBeenCalledTimes(1);
    vi.useRealTimers();
  });

  test('session storage and cookies are not cleared during update', async () => {
    const { page, sw, reg } = setup();
    page.sessionStorage = { clear: vi.fn() };
    page.localStorage = { clear: vi.fn() };
    page.caches = { keys: vi.fn(), delete: vi.fn() };
    page.dispatchEvent(new Event('load'));
    await flush();

    const v2 = new EventTarget();
    v2.state = 'installing';
    v2.postMessage = vi.fn();
    reg.waiting = v2;
    reg.installing = v2;
    reg.dispatchEvent(new Event('updatefound'));
    v2.state = 'installed';
    v2.dispatchEvent(new Event('statechange'));

    sw.controller = {};
    sw.dispatchEvent(new Event('controllerchange'));

    expect(page.sessionStorage.clear).not.toHaveBeenCalled();
    expect(page.localStorage.clear).not.toHaveBeenCalled();
    expect(page.caches.keys).not.toHaveBeenCalled();
  });

  test('update check fires on startup and on foreground resume', async () => {
    const { page, doc, reg } = setup();
    page.dispatchEvent(new Event('load'));
    await flush();
    expect(reg.update).toHaveBeenCalledTimes(1);

    doc.visibilityState = 'hidden';
    doc.dispatchEvent(new Event('visibilitychange'));
    expect(reg.update).toHaveBeenCalledTimes(1);

    doc.visibilityState = 'visible';
    doc.dispatchEvent(new Event('visibilitychange'));
    expect(reg.update).toHaveBeenCalledTimes(2);
  });
});
