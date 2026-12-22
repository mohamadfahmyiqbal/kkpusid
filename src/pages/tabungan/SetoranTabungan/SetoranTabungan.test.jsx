import React from 'react';
import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import SetoranTabungan from "./SetoranTabungan";
import TabunganService from "../../../services/tabungan.service";
import UBilling from "../../../utils/api/UBilling";
import { jwtEncode } from "../../../utils/helpers";

const navigate = vi.fn();
vi.mock("react-router-dom", () => ({ useNavigate: () => navigate }));
vi.mock("../../../utils/helpers", () => ({ jwtDecodePage: () => ({}), jwtEncode: vi.fn(() => "invoice-token") }));
vi.mock("../../../services/tabungan.service", () => ({ default: {
  checkAccountStatus: vi.fn(), getTabunganBills: vi.fn(), processPayment: vi.fn(),
} }));
vi.mock("../../../utils/api/UBilling", () => ({ default: {
  getPaymentFeeConfigs: vi.fn(),
} }));

const feeMaster = {
  success: true,
  data: [
    { id: 1, payment_type: "bca", payment_name: "Bank BCA", fee_type: "FLAT", flat_fee: "2500.00", percentage_fee: "0.0000" },
    { id: 2, payment_type: "qris", payment_name: "QRIS", fee_type: "PERCENTAGE", flat_fee: "0.00", percentage_fee: "0.7000" },
  ],
};

const mockAccount = (billAmount = 10000) => {
  TabunganService.checkAccountStatus.mockResolvedValue({
    data: { hasAccount: true, member_saving_target_id: 42, current_balance: 0, target_amount: 100000 },
  });
  TabunganService.getTabunganBills.mockResolvedValue({
    data: [{ bill_item_id: 7, description: "Test bill", due_date: "2026-01-01", amount: billAmount, status: "UNPAID" }],
  });
};

const renderAndSelectBill = async () => {
  render(<SetoranTabungan />);
  fireEvent.click(await screen.findByText("Test bill"));
  return screen.getByRole("button", { name: /bayar sekarang/i });
};

beforeEach(() => {
  navigate.mockReset();
  jwtEncode.mockClear();
  TabunganService.checkAccountStatus.mockReset();
  TabunganService.getTabunganBills.mockReset();
  TabunganService.processPayment.mockReset();
  UBilling.getPaymentFeeConfigs.mockReset();
  mockAccount();
  TabunganService.processPayment.mockResolvedValue({ data: { billId: "bill-1" } });
  UBilling.getPaymentFeeConfigs.mockResolvedValue({ data: feeMaster });
});

describe("setoran invoice navigation", () => {
  it("sends the selected master payment type and navigates with the savings account id", async () => {
    const payButton = await renderAndSelectBill();

    fireEvent.change(screen.getByLabelText("Metode Pembayaran"), { target: { value: "bca" } });
    fireEvent.click(payButton);

    await waitFor(() => expect(jwtEncode).toHaveBeenCalledWith(expect.objectContaining({ page: "invoicePage", billId: "bill-1", id: 42 })));
    expect(navigate).toHaveBeenCalledWith("/invoice-token");

    expect(TabunganService.processPayment).toHaveBeenCalledTimes(1);
    const payload = TabunganService.processPayment.mock.calls[0][0];
    expect(payload).toMatchObject({
      bill_item_ids: [7],
      amount: 10000,
      tx_category: "TABUNGAN_DEPOSIT",
      payment_type: "bca",
    });
    expect(payload).not.toHaveProperty("payment_method");
  });
});

describe("setoran payment method master", () => {
  it("requires a selection when master options are available", async () => {
    const payButton = await renderAndSelectBill();

    await waitFor(() => expect(UBilling.getPaymentFeeConfigs).toHaveBeenCalledTimes(1));
    expect(payButton).toBeDisabled();
    expect(screen.getByText(/pilih metode pembayaran untuk melanjutkan/i)).toBeInTheDocument();
    expect(TabunganService.processPayment).not.toHaveBeenCalled();
  });

  it("shows the configured admin fee and recomputes the total", async () => {
    await renderAndSelectBill();

    await screen.findByRole("option", { name: /bank bca/i });
    expect(screen.getAllByText(/Rp 10\.000/).length).toBeGreaterThan(0);

    fireEvent.change(screen.getByLabelText("Metode Pembayaran"), { target: { value: "bca" } });

    expect(await screen.findByText("Biaya admin")).toBeInTheDocument();
    expect(screen.getByText(/Rp 12\.500/)).toBeInTheDocument();
  });

  it("shows a non-editable nominal and computes the fee from the bill amount", async () => {
    await renderAndSelectBill();

    expect(screen.queryByRole("spinbutton")).not.toBeInTheDocument();
    expect(screen.getByTestId("setoran-nominal")).toHaveTextContent("10.000");

    await screen.findByRole("option", { name: /qris/i });
    fireEvent.change(screen.getByLabelText("Metode Pembayaran"), { target: { value: "qris" } });

    expect(await screen.findByText("Biaya admin")).toBeInTheDocument();
    expect(screen.getByText(/Rp 10\.070/)).toBeInTheDocument();
  });

  it("notes that a backend fee may still apply when the master fails", async () => {
    UBilling.getPaymentFeeConfigs.mockRejectedValue(new Error("offline"));
    await renderAndSelectBill();

    await screen.findByRole("alert");
    expect(
      screen.getByText(/biaya admin, jika ada, mengikuti konfigurasi backend/i),
    ).toBeInTheDocument();
  });

  it("offers retry when the fee master cannot be loaded", async () => {
    UBilling.getPaymentFeeConfigs
      .mockRejectedValueOnce(new Error("offline"))
      .mockResolvedValueOnce({ data: feeMaster });
    await renderAndSelectBill();

    expect(await screen.findByRole("alert")).toHaveTextContent(/gagal memuat metode pembayaran/i);
    fireEvent.click(screen.getByRole("button", { name: /coba lagi/i }));

    expect(await screen.findByRole("option", { name: /bank bca/i })).toBeInTheDocument();
  });

  it("falls back to the manual transfer channel when master loading fails", async () => {
    UBilling.getPaymentFeeConfigs.mockRejectedValue(new Error("offline"));
    const payButton = await renderAndSelectBill();

    await screen.findByRole("alert");
    fireEvent.click(payButton);

    await waitFor(() => expect(TabunganService.processPayment).toHaveBeenCalledTimes(1));
    expect(TabunganService.processPayment.mock.calls[0][0]).toMatchObject({
      payment_type: "transfer_manual",
    });
  });

  it("falls back to the manual transfer channel when master is empty", async () => {
    UBilling.getPaymentFeeConfigs.mockResolvedValue({ data: { success: true, data: [] } });
    const payButton = await renderAndSelectBill();

    expect(await screen.findByText(/belum ada metode pembayaran terkonfigurasi/i)).toBeInTheDocument();
    fireEvent.click(payButton);

    await waitFor(() => expect(TabunganService.processPayment).toHaveBeenCalledTimes(1));
    expect(TabunganService.processPayment.mock.calls[0][0]).toMatchObject({
      payment_type: "transfer_manual",
    });
  });
});
