import { describe, it, expect, vi, beforeEach } from "vitest";

const { get } = vi.hoisted(() => ({
  get: vi.fn(() => Promise.resolve({ data: { status: true, data: [] } })),
}));

vi.mock("./common", () => ({
  default: { get, post: vi.fn() },
}));

import USimpanan from "./USimpanan";

describe("USimpanan API parameter contract", () => {
  beforeEach(() => {
    get.mockClear();
  });

  it("sends account detail category as a query param object", async () => {
    const controller = new AbortController();
    await USimpanan.getAccountDetail(
      { category: "SS_SUKARELA" },
      { signal: controller.signal }
    );

    expect(get).toHaveBeenCalledWith("/simpanan/account-detail", {
      signal: controller.signal,
      params: { category: "SS_SUKARELA" },
    });
  });

  it("forwards the abort signal when loading savings history", async () => {
    const controller = new AbortController();
    await USimpanan.getSavingsHistory(
      { category: "SS_SUKARELA", start_date: "2026-01-01" },
      { signal: controller.signal }
    );

    expect(get).toHaveBeenCalledWith("/simpanan/riwayat", {
      signal: controller.signal,
      params: { category: "SS_SUKARELA", start_date: "2026-01-01" },
    });
  });

  it("treats the products argument as request config, not query params", async () => {
    const controller = new AbortController();
    await USimpanan.getProducts({ signal: controller.signal });

    expect(get).toHaveBeenCalledWith("/simpanan/products", {
      signal: controller.signal,
    });
  });
});
