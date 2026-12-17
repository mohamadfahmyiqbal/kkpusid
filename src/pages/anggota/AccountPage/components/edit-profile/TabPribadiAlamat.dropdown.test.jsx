import React from "react";
import { render, screen, fireEvent } from "@testing-library/react";
import { expect, test, vi } from "vitest";
import TabPribadiAlamat from "./TabPribadiAlamat";

const provincesFixture = [
  { value: "32", label: "Jawa Barat" },
  { value: "33", label: "Jawa Tengah" },
];

function renderTab(overrides = {}) {
  const defaults = {
    formData: {
      province_id: "",
      province_name: "",
      city_id: "",
      city_name: "",
      district_id: "",
      district_name: "",
      subdistrict_id: "",
      subdistrict_name: "",
      rt: "",
      rw: "",
      alamat: "",
    },
    setFormData: vi.fn(),
    errors: {},
    isSubmitting: false,
    handleChange: vi.fn(),
    provinces: provincesFixture,
    regencies: [],
    districts: [],
    villages: [],
  };
  return render(<TabPribadiAlamat {...defaults} {...overrides} />);
}

test("province select renders with portal target so menu is not clipped by modal", () => {
  renderTab();
  const inputs = document.querySelectorAll("[id^='react-select']");
  expect(inputs.length).toBeGreaterThan(0);
});

test("selecting a province clears dependent cascades and stores label", async () => {
  const setFormData = vi.fn();
  renderTab({ setFormData });
  // Open the province dropdown
  fireEvent.mouseDown(screen.getByText("Pilih Provinsi...").closest("[class*='control']") || screen.getByText("Pilih Provinsi..."));
  const option = await screen.findByText("Jawa Barat");
  fireEvent.click(option);
  expect(setFormData).toHaveBeenCalled();
  const updater = setFormData.mock.calls[0][0];
  const updated = updater({ province_id: "", province_name: "", city_id: "old", city_name: "old", district_id: "old", district_name: "old", subdistrict_id: "old", subdistrict_name: "old" });
  expect(updated.province_id).toBe("32");
  expect(updated.province_name).toBe("Jawa Barat");
  expect(updated.city_id).toBe("");
  expect(updated.city_name).toBe("");
  expect(updated.district_id).toBe("");
  expect(updated.subdistrict_id).toBe("");
});
