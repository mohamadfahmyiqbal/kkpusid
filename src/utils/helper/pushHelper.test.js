import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import api from "../api/common";
import { subscribeUser } from "./pushHelper";

vi.mock("../api/common", () => ({ default: { get: vi.fn(), post: vi.fn() } }));
vi.mock("./vapidHelper", () => ({ urlBase64ToUint8Array: vi.fn(() => new Uint8Array([1])) }));

describe("subscribeUser", () => {
  beforeEach(() => {
    localStorage.clear();
    vi.clearAllMocks();
    vi.stubGlobal("PushManager", function PushManager() {});
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    localStorage.clear();
    vi.restoreAllMocks();
  });

  it("does not attempt a subscription when push is unavailable", async () => {
    vi.stubGlobal("navigator", {});
    expect(await subscribeUser("member")).toBe(false);
    vi.stubGlobal("navigator", { serviceWorker: { ready: Promise.resolve({}) } });
    vi.stubGlobal("PushManager", undefined);
    expect(await subscribeUser("member")).toBe(false);
    vi.stubGlobal("PushManager", function PushManager() {});
    expect(await subscribeUser("member")).toBe(false);
    expect(api.get).not.toHaveBeenCalled();
    expect(api.post).not.toHaveBeenCalled();
  });

  it("reports failure when saving the subscription fails", async () => {
    const subscription = { endpoint: "https://push.example/subscription" };
    const pushManager = { getSubscription: vi.fn().mockResolvedValue(null), subscribe: vi.fn().mockResolvedValue(subscription) };
    vi.stubGlobal("navigator", { serviceWorker: { ready: Promise.resolve({ pushManager }) } });
    api.get.mockResolvedValue({ data: { success: true, vapid_public_key: "key" } });
    api.post.mockRejectedValue(new Error("offline"));
    vi.spyOn(console, "error").mockImplementation(() => {});

    expect(await subscribeUser("member")).toBe(false);
    expect(localStorage.getItem("push_vapid_used")).toBeNull();
  });

  it("synchronizes a new subscription before reporting success", async () => {
    const subscription = { endpoint: "https://push.example/subscription" };
    const pushManager = { getSubscription: vi.fn().mockResolvedValue(null), subscribe: vi.fn().mockResolvedValue(subscription) };
    vi.stubGlobal("navigator", { serviceWorker: { ready: Promise.resolve({ pushManager }) } });
    api.get.mockResolvedValue({ data: { success: true, vapid_public_key: "key" } });
    api.post.mockResolvedValue({});
    vi.spyOn(console, "log").mockImplementation(() => {});

    expect(await subscribeUser("member")).toBe(true);
    expect(api.post).toHaveBeenCalledWith("/push/subscribe", { subscription, member_id: "member", device_type: "Web Browser" });
    expect(localStorage.getItem("push_vapid_used")).toBe("key");
  });

  it("reports success for a synchronized existing subscription", async () => {
    const pushManager = { getSubscription: vi.fn().mockResolvedValue({ endpoint: "existing" }) };
    vi.stubGlobal("navigator", { serviceWorker: { ready: Promise.resolve({ pushManager }) } });
    api.get.mockResolvedValue({ data: { success: true, vapid_public_key: "key" } });
    localStorage.setItem("push_vapid_used", "key");

    expect(await subscribeUser("member")).toBe(true);
    expect(api.post).not.toHaveBeenCalled();
  });
});
