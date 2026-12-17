import React from "react";
import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";
import { useWithdrawalData } from "./useWithdrawalData";

const state = vi.hoisted(() => ({ socket: null }));
vi.mock("../../../../components/layout/contexts", () => ({
  useProfile: () => ({ userData: { bank_info: { bank_account_no: "test" } } }),
  useSocket: () => ({ socket: state.socket }),
}));

function Probe() {
  const { loading, error, balance, refreshHistory } = useWithdrawalData("SS_SUKARELA");
  return <div><span>{error || (loading.balance ? "loading" : `ready:${balance}`)}</span><button onClick={refreshHistory}>retry</button></div>;
}

afterEach(() => { state.socket = null; vi.useRealTimers(); });

test("disconnected socket reaches an unavailable state instead of loading indefinitely", () => {
  vi.useFakeTimers();
  render(<Probe />);
  act(() => vi.advanceTimersByTime(15000));
  expect(screen.getByText(/tidak tersedia/i)).toBeTruthy();
});

test("valid updates load, malformed data fails closed, retry and reconnect recover", () => {
  vi.useFakeTimers();
  const handlers = {};
  const socket = { connected: true, on: (event, fn) => { handlers[event] = fn; }, off: (event, fn) => { if (handlers[event] === fn) delete handlers[event]; }, emit: vi.fn() };
  state.socket = socket;
  render(<Probe />);
  expect(socket.emit).toHaveBeenCalled();
  act(() => handlers["withdrawals:update"]({ category: "SS_SUKARELA", balance: "25000", withdrawals: [] }));
  expect(screen.getByText("ready:25000")).toBeTruthy();
  act(() => handlers["withdrawals:update"]({ category: "SS_SUKARELA", withdrawals: [] }));
  expect(screen.getByText(/tidak tersedia/i)).toBeTruthy();
  fireEvent.click(screen.getByText("retry"));
  expect(screen.getByText("loading")).toBeTruthy();
  act(() => vi.advanceTimersByTime(10000));
  expect(screen.getByText(/tidak tersedia/i)).toBeTruthy();
  act(() => handlers.connect());
  act(() => handlers["withdrawals:update"]({ category: "SS_SUKARELA", balance: 30000, withdrawals: [] }));
  expect(screen.getByText("ready:30000")).toBeTruthy();
  act(() => { socket.connected = false; handlers.disconnect(); });
  expect(screen.getByText(/tidak tersedia/i)).toBeTruthy();
});
