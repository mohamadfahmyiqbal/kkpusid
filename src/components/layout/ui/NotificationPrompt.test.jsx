import React from "react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { act, cleanup, render, screen } from "@testing-library/react";
import NotificationPrompt from "./NotificationPrompt";
import { subscribeUser } from "../../../utils/helper/pushHelper";

vi.mock("../../../utils/helper/pushHelper", () => ({ subscribeUser: vi.fn() }));

beforeEach(() => {
  vi.useFakeTimers();
  vi.stubGlobal("navigator", { serviceWorker: {} });
  vi.stubGlobal("Notification", { permission: "default" });
  vi.stubGlobal("PushManager", function PushManager() {});
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.clearAllMocks();
});

it("does not offer push when PushManager is unavailable", () => {
  vi.stubGlobal("PushManager", undefined);
  render(<NotificationPrompt memberId="member" />);
  act(() => vi.advanceTimersByTime(2000));
  expect(screen.queryByRole("button", { name: "Aktifkan" })).not.toBeInTheDocument();
  expect(subscribeUser).not.toHaveBeenCalled();
});

it("offers activation when push is supported", () => {
  render(<NotificationPrompt memberId="member" />);
  act(() => vi.advanceTimersByTime(2000));
  expect(screen.getByRole("button", { name: "Aktifkan" })).toBeInTheDocument();
});

it("reconciles an already granted supported subscription", () => {
  vi.stubGlobal("Notification", { permission: "granted" });
  render(<NotificationPrompt memberId="member" />);
  expect(subscribeUser).toHaveBeenCalledWith("member");
});
