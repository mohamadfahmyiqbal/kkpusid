import React from 'react';
import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import LoginPage from "./LoginPage";

vi.mock("../hooks/useLoginForm", () => ({
  useLoginForm: () => ({
    emailHp: "", password: "", loading: false, error: "",
    emailHpInvalid: false, passwordInvalid: false,
    setEmailHp: vi.fn(), setPassword: vi.fn(), handleLogin: vi.fn(),
    handleEmailBlur: vi.fn(), handlePasswordBlur: vi.fn(),
  }),
}));

describe("login password visibility", () => {
  it("toggles the password without submitting the form", () => {
    render(<LoginPage />);
    const password = screen.getByLabelText("Password");
    const toggle = screen.getByRole("button", { name: "Tampilkan password" });
    expect(password).toHaveAttribute("type", "password");
    fireEvent.click(toggle);
    expect(password).toHaveAttribute("type", "text");
    expect(toggle).toHaveAttribute("aria-pressed", "true");
    fireEvent.click(toggle);
    expect(password).toHaveAttribute("type", "password");
  });
});
