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
  registration.update = vi.fn(() => updateError ? Promise.reject(updateError) : Promise.resolve());
  serviceWorker.register = vi.fn(() => registrationError ? Promise.reject(registrationError) : Promise.resolve(registration));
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
  test("does not reload on initial installation, but reloads once on a later controller update", () => {
    const { page, serviceWorker } = setup({ controlled: false });
    serviceWorker.controller = {};
    serviceWorker.dispatchEvent(new Event("controllerchange"));
    expect(page.location.reload).not.toHaveBeenCalled();
    serviceWorker.controller = {};
    serviceWorker.dispatchEvent(new Event("controllerchange"));
    serviceWorker.dispatchEvent(new Event("controllerchange"));
    expect(page.location.reload).toHaveBeenCalledTimes(1);
  });

  test("checks after registration and when the tab becomes visible", async () => {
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
    expect(document.cookie).toBe("session=keep");
    expect(page.localStorage.clear).not.toHaveBeenCalled();
    expect(page.sessionStorage.clear).not.toHaveBeenCalled();
    expect(page.caches.keys).not.toHaveBeenCalled();
    expect(page.caches.delete).not.toHaveBeenCalled();
  });

  test("activates a waiting update and an update that finishes installing", async () => {
    const { page, serviceWorker, registration } = setup();
    const waiting = { postMessage: vi.fn() };
    registration.waiting = waiting;
    page.dispatchEvent(new Event("load"));
    await flush();
    expect(waiting.postMessage).toHaveBeenCalledWith({ type: "SKIP_WAITING" });
    const installing = new EventTarget();
    installing.state = "installing";
    registration.installing = installing;
    registration.dispatchEvent(new Event("updatefound"));
    installing.state = "installed";
    installing.dispatchEvent(new Event("statechange"));
    expect(waiting.postMessage).toHaveBeenCalledTimes(2);
    serviceWorker.dispatchEvent(new Event("controllerchange"));
    expect(page.location.reload).toHaveBeenCalledTimes(1);
  });

  test("does not activate a waiting worker on first installation", async () => {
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
    document.dispatchEvent(new Event("visibilitychange"));
    await flush();
    expect(registration.update).toHaveBeenCalledTimes(2);
  });
});
