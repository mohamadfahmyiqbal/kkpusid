// @vitest-environment node
import { afterEach, describe, expect, test, vi } from "vitest";
import { registerServiceWorker } from "./serviceWorkerRegistration";

function setup({ controlled = true, registrationError, updateError } = {}) {
  const page = new EventTarget();
  page.location = { reload: vi.fn() };
  page.localStorage = { clear: vi.fn() };
  page.sessionStorage = { clear: vi.fn() };
  page.caches = { keys: vi.fn(), delete: vi.fn() };
  const document = new EventTarget();
  document.visibilityState = "visible";
  document.cookie = "session=keep";
  const serviceWorker = new EventTarget();
  serviceWorker.controller = controlled ? {} : null;
  const registration = new EventTarget();
  registration.waiting = null;
  registration.installing = null;
  registration.update = vi.fn(() =>
    updateError ? Promise.reject(updateError) : Promise.resolve()
  );
  serviceWorker.register = vi.fn(() =>
    registrationError ? Promise.reject(registrationError) : Promise.resolve(registration)
  );
  registerServiceWorker({ window: page, document, navigator: { serviceWorker } });
  return { page, document, serviceWorker, registration };
}

async function flush() {
  await Promise.resolve();
  await Promise.resolve();
  await Promise.resolve();
}

afterEach(() => vi.restoreAllMocks());

describe("service worker update lifecycle", () => {
  test("keeps an update waiting until the user requests activation", async () => {
    const { page, registration } = setup();
    const waiting = { postMessage: vi.fn() };
    registration.waiting = waiting;
    page.dispatchEvent(new Event("load"));
    await flush();
    expect(waiting.postMessage).not.toHaveBeenCalled();
  });
  test("does not reload on initial installation (no prior controller)", async () => {
    // First install: controller is null before and after, so no reload.
    const { page, serviceWorker } = setup({ controlled: false });
    serviceWorker.controller = null;
    serviceWorker.dispatchEvent(new Event("controllerchange"));
    expect(page.location.reload).not.toHaveBeenCalled();
  });

  test("reloads once when controller changes with an existing session", async () => {
    // Update case: hadController was true, new controller fires → reload.
    const { page, serviceWorker } = setup({ controlled: true });
    serviceWorker.controller = {};
    serviceWorker.dispatchEvent(new Event("controllerchange"));
    expect(page.location.reload).toHaveBeenCalledTimes(1);
    // Second controllerchange must not cause a second reload (loop prevention).
    serviceWorker.dispatchEvent(new Event("controllerchange"));
    expect(page.location.reload).toHaveBeenCalledTimes(1);
  });

  test("does not reload when window.__swReloadBlocked is set", async () => {
    vi.useFakeTimers();
    const { page, serviceWorker } = setup({ controlled: true });
    page.__swReloadBlocked = true;
    serviceWorker.controller = {};
    serviceWorker.dispatchEvent(new Event("controllerchange"));
    // Blocked — no immediate reload.
    expect(page.location.reload).not.toHaveBeenCalled();
    // Clear the block; next timer tick should trigger reload.
    page.__swReloadBlocked = false;
    vi.advanceTimersByTime(600);
    expect(page.location.reload).toHaveBeenCalledTimes(1);
    vi.useRealTimers();
  });

  test("checks for update after registration and when the tab becomes visible", async () => {
    const { page, document, serviceWorker, registration } = setup();
    page.dispatchEvent(new Event("load"));
    await flush();
    expect(serviceWorker.register).toHaveBeenCalledWith("/sw.js");
    expect(registration.update).toHaveBeenCalledTimes(1);
    document.visibilityState = "hidden";
    document.dispatchEvent(new Event("visibilitychange"));
    expect(registration.update).toHaveBeenCalledTimes(1);
    document.visibilityState = "visible";
    document.dispatchEvent(new Event("visibilitychange"));
    expect(registration.update).toHaveBeenCalledTimes(2);
    // Authentication state must not be touched.
    expect(document.cookie).toBe("session=keep");
    expect(page.localStorage.clear).not.toHaveBeenCalled();
    expect(page.sessionStorage.clear).not.toHaveBeenCalled();
    expect(page.caches.keys).not.toHaveBeenCalled();
    expect(page.caches.delete).not.toHaveBeenCalled();
  });

  test("does not automatically activate a waiting or newly installed worker", async () => {
    const { page, serviceWorker, registration } = setup();
    const waiting = { postMessage: vi.fn() };
    registration.waiting = waiting;
    page.dispatchEvent(new Event("load"));
    await flush();
    // A waiting worker that existed before load → activated immediately.
    expect(waiting.postMessage).not.toHaveBeenCalled();

    // A new worker that finishes installing → activateWaitingWorker is called again.
    const installing = new EventTarget();
    installing.state = "installing";
    registration.installing = installing;
    // The waiting slot now points to the new worker-with-postMessage mock.
    const waiting2 = { postMessage: vi.fn() };
    registration.waiting = waiting2;
    registration.dispatchEvent(new Event("updatefound"));
    installing.state = "installed";
    installing.dispatchEvent(new Event("statechange"));
    expect(waiting2.postMessage).not.toHaveBeenCalled();
  });

  test("does not activate a waiting worker on first installation (no controller yet)", async () => {
    const { page, registration } = setup({ controlled: false });
    registration.waiting = { postMessage: vi.fn() };
    page.dispatchEvent(new Event("load"));
    await flush();
    expect(registration.waiting.postMessage).not.toHaveBeenCalled();
  });

  test("reports registration failures", async () => {
    const error = new Error("registration failed");
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    const { page } = setup({ registrationError: error });
    page.dispatchEvent(new Event("load"));
    await flush();
    expect(log).toHaveBeenCalledWith("Registrasi Service Worker gagal:", error);
  });

  test("reports update failures and retries when visible", async () => {
    const error = new Error("update failed");
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    const { page, document, registration } = setup({ updateError: error });
    page.dispatchEvent(new Event("load"));
    await flush();
    expect(log).toHaveBeenCalledWith("Pemeriksaan update Service Worker gagal:", error);
    document.visibilityState = "visible";
    document.dispatchEvent(new Event("visibilitychange"));
    await flush();
    expect(registration.update).toHaveBeenCalledTimes(2);
  });
});
