import React from 'react';
import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import UserDropdown from "./UserDropdown";

const navigateTo = vi.fn();
vi.mock("../../../hooks/useNavigation", () => ({ useNavigation: () => ({ navigateTo }) }));

describe("user dropdown", () => {
  it("opens, restores focus on Escape, and navigates when an item is selected", () => {
    render(<UserDropdown user={{ full_name: "Test Member" }} logout={vi.fn()} />);
    const trigger = screen.getByRole("button", { expanded: false });
    fireEvent.click(trigger);
    expect(trigger).toHaveAttribute("aria-expanded", "true");
    fireEvent.keyDown(document, { key: "Escape" });
    expect(trigger).toHaveFocus();
    expect(trigger).toHaveAttribute("aria-expanded", "false");
    fireEvent.click(trigger);
    fireEvent.click(screen.getByRole("button", { name: "Profil Saya" }));
    expect(navigateTo).toHaveBeenCalledWith("accountPage");
    expect(trigger).toHaveAttribute("aria-expanded", "false");
  });
});
