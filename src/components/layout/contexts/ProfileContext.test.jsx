import React from "react";
import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, expect, test, vi } from "vitest";
import { ProfileProvider, useProfile } from "./ProfileContext";
import UAuth from "../../../utils/api/UAuth";
import { initSocket } from "../../../utils/socket";

vi.mock("../../../utils/api/UAuth", () => ({ default: { getProfile: vi.fn() } }));
vi.mock("../../../utils/api/UBilling", () => ({ default: { getPendingBills: vi.fn().mockResolvedValue({}) } }));
vi.mock("../../../utils/api/UNotification", () => ({ default: { getNotifications: vi.fn().mockResolvedValue({ data: {} }) } }));
vi.mock("../../../utils/socket", () => ({ initSocket: vi.fn() }));
vi.mock("jwt-decode", () => ({ jwtDecode: () => ({ member_id: "a" }) }));

let handlers;
let socket;
const response = { data: { success: true, data: { member_id: "a", full_name: "Test Member" } } };
function View() {
  const { userData, loading, error, retryProfile, logout, socketConnected } = useProfile();
  return <><span>{loading ? "loading" : userData?.full_name || "no profile"}</span><span>{error}</span><span>{socketConnected ? "connected" : "offline"}</span><button onClick={retryProfile}>Retry</button><button onClick={logout}>Logout</button></>;
}
beforeEach(() => {
  sessionStorage.clear();
  localStorage.clear();
  vi.clearAllMocks();
  handlers = {};
  socket = { connected: false, on: vi.fn((event, handler) => { handlers[event] = handler; }), emit: vi.fn(), disconnect: vi.fn() };
  initSocket.mockReturnValue(socket);
  UAuth.getProfile.mockResolvedValue(response);
});
test("hydrates login and refresh via REST when socket fails, then reconnects", async () => {
  render(<ProfileProvider><View /></ProfileProvider>);
  sessionStorage.setItem("token", "synthetic");
  act(() => window.dispatchEvent(new Event("storage_sync")));
  act(() => handlers.connect_error());
  expect(await screen.findByText("Test Member")).toBeTruthy();
  expect(UAuth.getProfile).toHaveBeenCalledTimes(1);
  act(() => handlers.connect());
  expect(screen.getByText("connected")).toBeTruthy();
  expect(socket.emit).toHaveBeenCalledWith("profile:request");
  act(() => handlers.disconnect());
  expect(screen.getByText("offline")).toBeTruthy();
});
test("refresh hydrates and REST failure permits manual retry without duplicate requests", async () => {
  sessionStorage.setItem("token", "synthetic");
  UAuth.getProfile.mockRejectedValueOnce(new Error("offline"));
  render(<ProfileProvider><View /></ProfileProvider>);
  expect(await screen.findByText(/Gagal memuat data profil/)).toBeTruthy();
  fireEvent.click(screen.getByText("Retry"));
  expect(await screen.findByText("Test Member")).toBeTruthy();
  expect(UAuth.getProfile).toHaveBeenCalledTimes(2);
});
test("session expiration clears session and profile", async () => {
  sessionStorage.setItem("token", "synthetic");
  UAuth.getProfile.mockRejectedValueOnce({ response: { status: 401 } });
  render(<ProfileProvider><View /></ProfileProvider>);
  await waitFor(() => expect(sessionStorage.getItem("token")).toBeNull());
  expect(await screen.findByText("no profile")).toBeTruthy();
});
test("logout ignores a late profile response", async () => {
  sessionStorage.setItem("token", "synthetic");
  let resolve;
  UAuth.getProfile.mockReturnValueOnce(new Promise((r) => { resolve = r; }));
  render(<ProfileProvider><View /></ProfileProvider>);
  fireEvent.click(screen.getByText("Logout"));
  await act(async () => resolve(response));
  expect(screen.getByText("no profile")).toBeTruthy();
  expect(sessionStorage.getItem("token")).toBeNull();
});
test("old session response cannot overwrite a newer authenticated session", async () => {
  sessionStorage.setItem("token", "old-token");
  let resolveOld;
  UAuth.getProfile.mockReturnValueOnce(new Promise((r) => { resolveOld = r; }));
  UAuth.getProfile.mockResolvedValueOnce({ data: { success: true, data: { full_name: "New Member" } } });
  render(<ProfileProvider><View /></ProfileProvider>);
  sessionStorage.setItem("token", "new-token");
  act(() => window.dispatchEvent(new Event("storage_sync")));
  expect(await screen.findByText("New Member")).toBeTruthy();
  await act(async () => resolveOld(response));
  expect(screen.getByText("New Member")).toBeTruthy();
});
