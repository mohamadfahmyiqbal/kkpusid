// @vitest-environment node
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { describe, expect, test, vi } from 'vitest';

const workerSource = readFileSync(new URL('../public/sw.js', import.meta.url), 'utf8');

function createWorker(initialCaches = {}, { failOpen = false } = {}) {
  const listeners = {};
  const stores = new Map(Object.entries(initialCaches).map(([name, entries]) => [name, new Map(Object.entries(entries))]));
  const key = (request) => new URL(typeof request === 'string' ? request : request.url, 'https://app.example').pathname;
  const caches = {
    keys: async () => [...stores.keys()],
    delete: async (name) => stores.delete(name),
    open: async (name) => {
      if (failOpen) throw new Error('cache unavailable');
      if (!stores.has(name)) stores.set(name, new Map());
      const store = stores.get(name);
      return {
        addAll: async (urls) => urls.forEach((url) => store.set(key(url), new Response(`installed ${key(url)}`))),
        match: async (request) => store.get(key(request))?.clone(),
        put: async (request, response) => store.set(key(request), response.clone()),
      };
    },
  };
  const fetch = vi.fn((url) => Promise.resolve(new Response(`installed ${key(url)}`)));
  const self = {
    location: new URL('https://app.example'),
    addEventListener: (type, callback) => { listeners[type] = callback; },
    skipWaiting: vi.fn(async () => {}),
    clients: { claim: vi.fn(async () => {}), matchAll: vi.fn(async () => []) },
  };
  runInNewContext(workerSource, { self, caches, fetch, URL, Request, Response, console });
  async function lifecycle(type) {
    let promise;
    listeners[type]({ waitUntil: (value) => { promise = value; } });
    await promise;
  }
  function request(path, options = {}) {
    let response;
    const pending = [];
    listeners.fetch({
      request: {
        url: new URL(path, self.location).href,
        method: 'GET',
        mode: 'cors',
        destination: '',
        headers: new Headers(),
        ...options,
      },
      respondWith: (value) => { response = value; },
      waitUntil: (value) => pending.push(value),
    });
    return { response, pending };
  }
  return { stores, fetch, self, lifecycle, request, listeners };
}

describe('service worker updates', () => {
  test('calls skipWaiting only via SKIP_WAITING message, not automatically during activate', async () => {
    const worker = createWorker();
    await worker.lifecycle('install');
    await worker.lifecycle('activate');
    // activate must NOT auto-call skipWaiting; it is sent by the registration module.
    expect(worker.self.skipWaiting).not.toHaveBeenCalled();
    // The message event handler must call skipWaiting when type matches.
    worker.listeners.message({ data: { type: 'SKIP_WAITING' } });
    expect(worker.self.skipWaiting).toHaveBeenCalledOnce();
    // Unrecognised message types must be ignored.
    worker.listeners.message({ data: { type: 'OTHER' } });
    expect(worker.self.skipWaiting).toHaveBeenCalledOnce();
  });

  test('deletes only obsolete app caches on activation and claims clients', async () => {
    const worker = createWorker({
      'static-v1.0.1': {},
      'dynamic-v1.0.1': {},
      'koperasi-v1.0.1': {},
      'koperasi-static-v1': {},
      'another-app': {},
      'static-v2': {},
    });
    await worker.lifecycle('install');
    await worker.lifecycle('activate');
    expect(worker.self.clients.claim).toHaveBeenCalledOnce();
    expect([...worker.stores.keys()].sort()).toEqual(['another-app', 'koperasi-static-v3', 'static-v2']);
  });

  test('fetches fresh navigations and falls back to the installed shell only when offline', async () => {
    const worker = createWorker();
    await worker.lifecycle('install');
    worker.fetch.mockClear();
    worker.fetch.mockResolvedValueOnce(new Response('fresh shell'))
      .mockResolvedValueOnce(new Response('server error', { status: 500 }))
      .mockRejectedValueOnce(new Error('offline'));
    const navigation = { mode: 'navigate', destination: 'document' };
    expect(await (await worker.request('/orders/1', navigation).response).text()).toBe('fresh shell');
    expect(worker.fetch.mock.calls[0][1]).toEqual({ cache: 'no-cache' });
    expect((await worker.request('/orders/1', navigation).response).status).toBe(500);
    expect(await (await worker.request('/orders/1', navigation).response).text()).toBe('installed /index.html');
  });

  test('treats HTML requests as network-first', async () => {
    const worker = createWorker();
    await worker.lifecycle('install');
    worker.fetch.mockResolvedValue(new Response('new html'));
    const html = worker.request('/index.html');
    expect(await (await html.response).text()).toBe('new html');
  });

  test('refreshes the offline shell after a successful root navigation without caching other pages', async () => {
    const worker = createWorker();
    await worker.lifecycle('install');
    worker.fetch.mockResolvedValueOnce(new Response('updated shell', { headers: { 'content-type': 'text/html' } }))
      .mockResolvedValueOnce(new Response('private page', { headers: { 'content-type': 'text/html' } }))
      .mockRejectedValueOnce(new Error('offline'));
    const navigation = { mode: 'navigate', destination: 'document' };
    expect(await (await worker.request('/', navigation).response).text()).toBe('updated shell');
    expect(await (await worker.request('/private', navigation).response).text()).toBe('private page');
    expect(await (await worker.request('/private', navigation).response).text()).toBe('updated shell');
  });

  test('uses fresh script assets online and their cached version offline', async () => {
    const worker = createWorker();
    worker.fetch.mockResolvedValueOnce(new Response('first version'))
      .mockResolvedValueOnce(new Response('updated version'))
      .mockRejectedValueOnce(new Error('offline'));
    const script = { destination: 'script' };
    expect(await (await worker.request('/assets/app.js', script).response).text()).toBe('first version');
    expect(await (await worker.request('/assets/app.js', script).response).text()).toBe('updated version');
    expect(await (await worker.request('/assets/app.js', script).response).text()).toBe('updated version');
  });

  test('loads assets from the network when cache storage is unavailable', async () => {
    const worker = createWorker({}, { failOpen: true });
    worker.fetch.mockResolvedValueOnce(new Response('fresh asset'));
    expect(await (await worker.request('/assets/app.js', { destination: 'script' }).response).text()).toBe('fresh asset');
  });

  test('loads static assets from the network when cache storage is unavailable', async () => {
    const worker = createWorker({}, { failOpen: true });
    worker.fetch.mockResolvedValueOnce(new Response('logo'));
    expect(await (await worker.request('/icon-192.png').response).text()).toBe('logo');
  });

  test('leaves APIs, cross-origin and personalized requests to the browser', () => {
    const worker = createWorker();
    expect(worker.request('/api/profile').response).toBeUndefined();
    expect(worker.request('/api').response).toBeUndefined();
    expect(worker.request('https://other.example/assets/app.js', { destination: 'script' }).response).toBeUndefined();
    expect(worker.request('/profile/data').response).toBeUndefined();
    expect(worker.fetch).not.toHaveBeenCalled();
    expect(worker.stores.size).toBe(0);
  });
});
