import React from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, render, screen, waitFor } from "@testing-library/react";
import ProtectedImage from "./ProtectedImage";

function deferred() {
  let resolve;
  const promise = new Promise((done) => { resolve = done; });
  return { promise, resolve };
}

const imageResponse = (blob) => ({ ok: true, blob: () => Promise.resolve(blob) });
let createObjectURL;
let revokeObjectURL;

beforeEach(() => {
  createObjectURL = vi.fn();
  revokeObjectURL = vi.fn();
  const NativeURL = globalThis.URL;
  vi.stubGlobal("URL", class extends NativeURL {
    static createObjectURL = createObjectURL;
    static revokeObjectURL = revokeObjectURL;
  });
  vi.stubGlobal("fetch", vi.fn());
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("ProtectedImage", () => {
  it("displays a fetched image and revokes its object URL on unmount", async () => {
    const blob = new Blob(["image"], { type: "image/png" });
    fetch.mockResolvedValue(imageResponse(blob));
    createObjectURL.mockReturnValue("blob:current");

    const { unmount } = render(<ProtectedImage src="/api/files/current.png" alt="Portrait" />);
    await waitFor(() => expect(screen.getByRole("img", { name: "Portrait" }).getAttribute("src")).toBe("blob:current"));
    expect(createObjectURL).toHaveBeenCalledWith(blob);
    unmount();
    expect(revokeObjectURL).toHaveBeenCalledWith("blob:current");
  });

  it("does not let an older request replace the image after src changes", async () => {
    const oldBlob = deferred();
    const currentBlob = new Blob(["current"]);
    const readOldBlob = vi.fn(() => oldBlob.promise);
    fetch
      .mockResolvedValueOnce({ ok: true, blob: readOldBlob })
      .mockResolvedValueOnce(imageResponse(currentBlob));
    createObjectURL.mockReturnValue("blob:current");

    const { rerender } = render(<ProtectedImage src="/api/files/old.png" alt="Portrait" />);
    await waitFor(() => expect(readOldBlob).toHaveBeenCalled());
    rerender(<ProtectedImage src="/api/files/current.png" alt="Portrait" />);
    await waitFor(() => expect(screen.getByRole("img", { name: "Portrait" }).getAttribute("src")).toBe("blob:current"));

    await act(async () => { oldBlob.resolve(new Blob(["old"])); await oldBlob.promise; });
    expect(screen.getByRole("img", { name: "Portrait" }).getAttribute("src")).toBe("blob:current");
    expect(createObjectURL).toHaveBeenCalledTimes(1);
    expect(createObjectURL).toHaveBeenCalledWith(currentBlob);
  });

  it("does not create an object URL when a request completes after unmount", async () => {
    const pendingBlob = deferred();
    const readBlob = vi.fn(() => pendingBlob.promise);
    fetch.mockResolvedValue({ ok: true, blob: readBlob });
    const { unmount } = render(<ProtectedImage src="/api/files/old.png" alt="Portrait" />);
    await waitFor(() => expect(readBlob).toHaveBeenCalled());
    unmount();

    await act(async () => { pendingBlob.resolve(new Blob(["old"])); await pendingBlob.promise; });
    expect(createObjectURL).not.toHaveBeenCalled();
    expect(revokeObjectURL).not.toHaveBeenCalled();
  });

  it("shows the fallback when the image request fails", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    fetch.mockResolvedValue({ ok: false, status: 503 });
    render(<ProtectedImage src="/api/files/missing.png" alt="Portrait" fallback="/fallback.png" />);

    await waitFor(() => expect(screen.getByRole("img", { name: "Portrait" }).hasAttribute("data-loading")).toBe(false));
    expect(screen.getByRole("img", { name: "Portrait" }).getAttribute("src")).toBe("/fallback.png");
    expect(createObjectURL).not.toHaveBeenCalled();
  });
});
