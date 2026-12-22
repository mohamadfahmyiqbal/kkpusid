import React from 'react';
import { afterEach, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import NotificationPrompt from "./NotificationPrompt";
import { subscribeUser } from "../../utils/helper/pushHelper";
import api from "../../utils/api/common";

vi.mock("../../utils/helper/pushHelper", () => ({ subscribeUser: vi.fn() }));
vi.mock("../../utils/api/common", () => ({ default: { post: vi.fn() } }));

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.clearAllMocks();
  vi.unstubAllGlobals();
});

it("keeps registration usable when notifications are unavailable", () => {
  const descriptor = Object.getOwnPropertyDescriptor(window, "Notification");
  delete window.Notification;
  try {
    const { container } = render(<NotificationPrompt memberId="test" />);
    expect(container).toBeEmptyDOMElement();
  } finally {
    if (descriptor) Object.defineProperty(window, "Notification", descriptor);
  }
});

it("does not claim activation when subscription fails", async () => {
  vi.useFakeTimers();
  vi.stubGlobal("navigator", { serviceWorker: {} });
  vi.stubGlobal("PushManager", function PushManager() {});
  vi.stubGlobal("Notification", { permission: "default", requestPermission: vi.fn().mockResolvedValue("granted") });
  subscribeUser.mockResolvedValue(false);
  render(<NotificationPrompt memberId="test" />);
  act(() => vi.advanceTimersByTime(2000));
  await act(async () => fireEvent.click(screen.getByRole("button", { name: "Aktifkan" })));
  expect(subscribeUser).toHaveBeenCalledWith("test");
  expect(api.post).not.toHaveBeenCalled();
  expect(screen.getByText(/Notifikasi belum dapat diaktifkan/)).toBeInTheDocument();
  subscribeUser.mockResolvedValue(true);
  await act(async () => fireEvent.click(screen.getByRole("button", { name: "Coba lagi" })));
  expect(api.post).toHaveBeenCalledWith("/push/test-push", expect.objectContaining({ member_id: "test" }));
  expect(screen.queryByText(/Notifikasi belum dapat diaktifkan/)).not.toBeInTheDocument();
});

it("does not offer activation without push support", () => {
  vi.useFakeTimers();
  vi.stubGlobal("navigator", { serviceWorker: {} });
  vi.stubGlobal("Notification", { permission: "default" });
  vi.stubGlobal("PushManager", undefined);
  render(<NotificationPrompt memberId="test" />);
  act(() => vi.advanceTimersByTime(2000));
  expect(screen.queryByRole("button", { name: "Aktifkan" })).not.toBeInTheDocument();
  expect(subscribeUser).not.toHaveBeenCalled();
});

it("offers retry when automatic reconciliation fails", async () => {
  vi.stubGlobal("navigator", { serviceWorker: {} });
  vi.stubGlobal("Notification", { permission: "granted" });
  vi.stubGlobal("PushManager", function PushManager() {});
  subscribeUser.mockResolvedValue(false);
  render(<NotificationPrompt memberId="test" />);
  expect(await screen.findByRole("button", { name: "Coba lagi" })).toBeInTheDocument();
  expect(api.post).not.toHaveBeenCalled();
});
