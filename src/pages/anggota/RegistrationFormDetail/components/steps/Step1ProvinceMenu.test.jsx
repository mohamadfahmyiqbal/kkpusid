import React from 'react';
import { useState, useEffect, useCallback } from "react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

vi.mock("../../../../../utils/api/UGlobal", () => ({
  default: {
    getProvinces: vi.fn(() =>
      Promise.resolve({
        data: [
          { id: "p1", name: "Provinsi Alpha" },
          { id: "p2", name: "Provinsi Beta" },
        ],
      }),
    ),
    getRegencies: vi.fn(() => Promise.resolve({ data: [] })),
    getDistricts: vi.fn(() => Promise.resolve({ data: [] })),
    getVillages: vi.fn(() => Promise.resolve({ data: [] })),
  },
}));

import Step1PersonalData from "./Step1PersonalData";
import { validateStep, FIELD_STEP_MAP } from "../registrationFormHelpers";

// Mirrors the real parent (RegistrationFormDetail) state + auto-focus effect.
function Harness({ initialErrors = {} }) {
  const [formData, setFormData] = useState({});
  const [errors, setErrors] = useState(initialErrors);

  const handleChange = useCallback((e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    setErrors((prev) => {
      const next = { ...prev };
      delete next[name];
      return next;
    });
  }, []);

  const handleFieldChange = useCallback((name, value) => {
    const updates = typeof name === "object" ? name : { [name]: value };
    setFormData((prev) => ({ ...prev, ...updates }));
    setErrors((prev) => {
      const next = { ...prev };
      Object.keys(updates).forEach((f) => delete next[f]);
      return next;
    });
  }, []);

  const handleFieldBlur = useCallback(
    (name) => {
      const fieldStep = FIELD_STEP_MAP[name];
      if (!fieldStep) return;
      const fieldError = validateStep(fieldStep, formData)[name];
      setErrors((prev) => ({ ...prev, [name]: fieldError }));
    },
    [formData],
  );

  useEffect(() => {
    const firstErrorField = Object.keys(errors)[0];
    if (!firstErrorField) return undefined;
    const timer = window.setTimeout(() => {
      document.getElementById(`registration-${firstErrorField}`)?.focus();
    }, 0);
    return () => window.clearTimeout(timer);
  }, [errors]);

  return (
    <Step1PersonalData
      formData={formData}
      handleChange={handleChange}
      errors={errors}
      handleFieldChange={handleFieldChange}
      handleFieldBlur={handleFieldBlur}
    />
  );
}

describe("Step1 province select (stateful parent)", () => {
  beforeEach(() => vi.clearAllMocks());

  it("menu stays closed after selecting a province (no errors)", async () => {
    render(<Harness />);
    userEvent.click(await screen.findByText("Pilih Provinsi..."));
    userEvent.click(await screen.findByText("Provinsi Alpha"));

    await waitFor(() =>
      expect(screen.queryByText("Provinsi Beta")).not.toBeInTheDocument(),
    );
    await new Promise((r) => setTimeout(r, 60));
    expect(screen.queryByText("Provinsi Beta")).not.toBeInTheDocument();
  });

  it("menu stays closed after selecting a province (with a pending error elsewhere)", async () => {
    render(<Harness initialErrors={{ nik_ktp: "NIK harus 16 digit." }} />);
    userEvent.click(await screen.findByText("Pilih Provinsi..."));
    userEvent.click(await screen.findByText("Provinsi Alpha"));

    await waitFor(() =>
      expect(screen.queryByText("Provinsi Beta")).not.toBeInTheDocument(),
    );
    await new Promise((r) => setTimeout(r, 60));
    expect(screen.queryByText("Provinsi Beta")).not.toBeInTheDocument();
  });

  it("does not show a province error right after selecting a province", async () => {
    render(<Harness />);
    userEvent.click(await screen.findByText("Pilih Provinsi..."));
    userEvent.click(await screen.findByText("Provinsi Alpha"));

    await new Promise((r) => setTimeout(r, 60));
    expect(
      screen.queryByText("Provinsi wajib dipilih."),
    ).not.toBeInTheDocument();
  });
});
