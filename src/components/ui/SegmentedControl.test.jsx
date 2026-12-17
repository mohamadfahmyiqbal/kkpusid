import React from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import SegmentedControl from "./SegmentedControl";

const OPTIONS = [
  { value: "all", label: "Semua", badge: 4 },
  { value: "active", label: "Berjalan", badge: 2 },
  { value: "completed", label: "Selesai" },
];

describe("SegmentedControl", () => {
  it("exposes tab semantics and a single roving tab stop", () => {
    render(
      <SegmentedControl ariaLabel="Filter status" options={OPTIONS} value="active" onChange={() => {}} />,
    );
    const tabs = screen.getAllByRole("tab");
    expect(tabs).toHaveLength(3);
    expect(tabs[1].getAttribute("aria-selected")).toBe("true");
    expect(tabs[1].getAttribute("tabindex")).toBe("0");
    expect(tabs[0].getAttribute("tabindex")).toBe("-1");
    expect(screen.getByText("4").className).toContain("k-segmented__badge");
  });

  it("changes value on click and with arrow keys", () => {
    const onChange = vi.fn();
    render(
      <SegmentedControl ariaLabel="Filter status" options={OPTIONS} value="all" onChange={onChange} />,
    );
    const tabs = screen.getAllByRole("tab");
    fireEvent.click(tabs[2]);
    expect(onChange).toHaveBeenCalledWith("completed");
    fireEvent.keyDown(tabs[0], { key: "ArrowRight" });
    expect(onChange).toHaveBeenCalledWith("active");
    fireEvent.keyDown(tabs[0], { key: "End" });
    expect(onChange).toHaveBeenCalledWith("completed");
  });

  it("uses pressed-toggle semantics for status segmented filters", () => {
    render(
      <SegmentedControl variant="segmented" ariaLabel="Filter status" options={OPTIONS} value="all" onChange={() => {}} />,
    );
    const group = screen.getByRole("group", { name: "Filter status" });
    expect(group).toBeTruthy();
    const buttons = screen.getAllByRole("button");
    expect(buttons[0].getAttribute("aria-pressed")).toBe("true");
    expect(buttons[1].getAttribute("aria-pressed")).toBe("false");
    expect(screen.queryAllByRole("tab")).toHaveLength(0);
  });
});
