import React from 'react';
import { useState } from "react";
import { afterEach, describe, expect, it } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import Sidebar from "./Sidebar";
import SidebarToggleButton from "../ui/SidebarToggleButton";

function MobileSidebar() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <SidebarToggleButton sidebarShown={open} onClick={() => setOpen(!open)} controlsId="app-sidebar" />
      <Sidebar isDesktop={false} isSidebarOpen={open} onClose={() => setOpen(false)} />
    </>
  );
}

afterEach(cleanup);

describe("sidebar navigation", () => {
  it("excludes closed mobile navigation and restores focus after closing", () => {
    render(<MemoryRouter><MobileSidebar /></MemoryRouter>);
    const toggle = screen.getByRole("button", { name: /buka sidebar/i });
    expect(screen.queryByRole("navigation", { name: "Menu utama" })).toBeNull();
    fireEvent.click(toggle);
    expect(screen.getByRole("link", { name: "Dashboard" })).toBeTruthy();
    const close = screen.getByRole("button", { name: "Tutup sidebar" });
    close.focus();
    fireEvent.keyDown(close, { key: "Escape" });
    expect(screen.queryByRole("navigation", { name: "Menu utama" })).toBeNull();
    expect(document.activeElement).toBe(toggle);
  });

  it("keeps desktop navigation accessible when mobile state is closed", () => {
    render(<MemoryRouter><Sidebar isDesktop isSidebarOpen={false} onClose={() => {}} /></MemoryRouter>);
    expect(screen.getByRole("navigation", { name: "Menu utama" })).toBeTruthy();
    expect(screen.getByRole("link", { name: "Dashboard" })).toBeTruthy();
  });
});
