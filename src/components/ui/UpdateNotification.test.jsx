import React from 'react';
import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import UpdateNotification from "./UpdateNotification";

const original = Object.getOwnPropertyDescriptor(navigator, "serviceWorker");

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  delete window.__swReloadBlocked;
  if (original) Object.defineProperty(navigator, "serviceWorker", original);
  else delete navigator.serviceWorker;
});

function setup({ controlled = true, waiting = true } = {}) {
  const worker = { postMessage: vi.fn() };
  const registration = new EventTarget();
  registration.waiting = waiting ? worker : null;
  registration.installing = null;
  Object.defineProperty(navigator, "serviceWorker", { configurable: true, value: { controller: controlled ? {} : null, ready: Promise.resolve(registration) } });
  render(<UpdateNotification />);
  return { worker, registration };
}

describe("UpdateNotification", () => {
  it("defers an available update while a modal is open and restores it after closing", async () => {
    const modal = document.createElement("div");
    modal.setAttribute("role", "dialog");
    modal.setAttribute("aria-modal", "true");
    document.body.appendChild(modal);
    const { worker } = setup();
    await act(async () => {});
    expect(screen.queryByRole("button", { name: "Perbarui Sekarang" })).toBeNull();
    modal.remove();
    const button = await screen.findByRole("button", { name: "Perbarui Sekarang" });
    fireEvent.click(button);
    expect(worker.postMessage).toHaveBeenCalledWith({ type: "SKIP_WAITING" });
  });
  it("does not prompt on first install", async () => {
    setup({ controlled: false });
    await act(async () => {});
    expect(screen.queryByRole("button", { name: "Perbarui Sekarang" })).toBeNull();
  });

  it("waits for explicit action and honors the operation guard", async () => {
    const { worker } = setup();
    const button = await screen.findByRole("button", { name: "Perbarui Sekarang" });
    expect(worker.postMessage).not.toHaveBeenCalled();
    window.__swReloadBlocked = true;
    fireEvent.click(button);
    expect(worker.postMessage).not.toHaveBeenCalled();
    expect(screen.getByText(/Selesaikan proses/)).toBeTruthy();
    window.__swReloadBlocked = false;
    fireEvent.click(button);
    expect(worker.postMessage).toHaveBeenCalledWith({ type: "SKIP_WAITING" });
    expect(screen.getByRole("button", { name: "Memperbarui…" }).disabled).toBe(true);
  });

  it("recovers from activation timeout with retry available", async () => {
    const { worker } = setup();
    const button = await screen.findByRole("button", { name: "Perbarui Sekarang" });
    vi.useFakeTimers();
    fireEvent.click(button);
    act(() => vi.advanceTimersByTime(15000));
    expect(screen.getByText(/Pembaruan belum selesai/)).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Perbarui Sekarang" }));
    expect(worker.postMessage).toHaveBeenCalledTimes(2);
  });

  it("notices a newly installed waiting worker", async () => {
    const { worker, registration } = setup({ waiting: false });
    await act(async () => {});
    const installing = new EventTarget();
    registration.installing = installing;
    act(() => registration.dispatchEvent(new Event("updatefound")));
    registration.waiting = worker;
    act(() => installing.dispatchEvent(new Event("statechange")));
    await waitFor(() => expect(screen.getByRole("button", { name: "Perbarui Sekarang" })).toBeTruthy());
  });
});