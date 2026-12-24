import React from 'react';
import { act, renderHook } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, expect, test } from "vitest";
import { useLayoutState } from "./useLayoutState";

const wrapper = ({ children }) => <MemoryRouter>{children}</MemoryRouter>;

function touch(target, type, x, y) {
  const event = new Event(type, { bubbles: true });
  const point = { clientX: x, clientY: y };
  Object.defineProperty(event, "touches", { value: type === "touchend" || type === "touchcancel" ? [] : [point] });
  Object.defineProperty(event, "changedTouches", { value: [point] });
  target.dispatchEvent(event);
}

beforeEach(() => { window.innerWidth = 375; });

test("sidebar opens only for intentional horizontal edge gestures", () => {
  const { result } = renderHook(() => useLayoutState(), { wrapper });
  act(() => { touch(document.body, "touchstart", 180, 100); touch(document.body, "touchend", 300, 100); });
  expect(result.current.isSidebarOpen).toBe(false);
  act(() => { touch(document.body, "touchstart", 5, 100); touch(document.body, "touchend", 80, 220); });
  expect(result.current.isSidebarOpen).toBe(false);
  act(() => { touch(document.body, "touchstart", 5, 100); touch(document.body, "touchend", 100, 110); });
  expect(result.current.isSidebarOpen).toBe(true);
  act(() => { touch(document.body, "touchstart", 100, 100); touch(document.body, "touchend", 10, 105); });
  expect(result.current.isSidebarOpen).toBe(false);
});

test("cancelled and interactive gestures do not open sidebar", () => {
  const { result } = renderHook(() => useLayoutState(), { wrapper });
  const input = document.createElement("input");
  document.body.appendChild(input);
  act(() => { touch(input, "touchstart", 5, 100); touch(input, "touchend", 110, 100); });
  expect(result.current.isSidebarOpen).toBe(false);
  act(() => { touch(document.body, "touchstart", 5, 100); touch(document.body, "touchcancel", 40, 100); touch(document.body, "touchend", 110, 100); });
  expect(result.current.isSidebarOpen).toBe(false);
  input.remove();
});

test("menu button state remains independently toggleable", () => {
  const { result } = renderHook(() => useLayoutState(), { wrapper });
  act(() => result.current.handleToggleSidebar());
  expect(result.current.isSidebarOpen).toBe(true);
  act(() => result.current.handleToggleSidebar());
  expect(result.current.isSidebarOpen).toBe(false);
});

test("an open dialog blocks edge swipes outside the dialog", () => {
  const { result } = renderHook(() => useLayoutState(), { wrapper });
  const modal = document.createElement("div");
  modal.className = "modal show";
  document.body.appendChild(modal);
  act(() => { touch(document.body, "touchstart", 5, 100); touch(document.body, "touchend", 100, 100); });
  expect(result.current.isSidebarOpen).toBe(false);
  modal.remove();
});
