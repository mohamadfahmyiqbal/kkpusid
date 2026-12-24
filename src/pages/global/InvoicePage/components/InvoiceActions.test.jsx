import React from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import InvoiceActions from "./InvoiceActions";
import UBilling from "../../../../utils/api/UBilling";
import Swal from "sweetalert2";

vi.mock("../../../../utils/api/UBilling", () => ({
default: { getCooperativeBanks: vi.fn(), submitManualPayment: vi.fn() },
}));
vi.mock("sweetalert2", () => ({
  default: { fire: vi.fn(), getInput: vi.fn() },
}));

const accountNumber = "1234567890";
let clipboardDescriptor;

beforeEach(() => {
  clipboardDescriptor = Object.getOwnPropertyDescriptor(navigator, "clipboard");
  UBilling.getCooperativeBanks.mockReset();
  UBilling.submitManualPayment.mockReset();
  UBilling.getCooperativeBanks.mockResolvedValue({
    data: {
      status: true,
      data: [{ id: 1, bank_code: "TEST", bank_name: "Test Bank", account_number: accountNumber, account_holder: "Cooperative" }],
    },
  });
});

it("offers retry when destination accounts cannot be loaded", async () => {
  UBilling.getCooperativeBanks.mockReset();
  UBilling.getCooperativeBanks.mockRejectedValueOnce(new Error("offline")).mockResolvedValueOnce({
    data: { status: true, data: [{ id: 2, bank_name: "Bank Test", account_number: "987654", account_holder: "Koperasi" }] },
  });
  render(<InvoiceActions isPaid={false} billData={{}} totalAmount={1000} />);
  fireEvent.click(await screen.findByRole("button", { name: /coba lagi/i }));
  expect(await screen.findByText("Bank Test")).toBeInTheDocument();
});

it("selects a cooperative destination by keyboard and submits its bank_id", async () => {
  UBilling.getCooperativeBanks.mockResolvedValueOnce({ data: { status: true, data: [
    { id: 1, bank_name: "First Bank", account_number: "1111", account_holder: "Cooperative" },
    { id: 2, bank_name: "Second Bank", account_number: "2222", account_holder: "Cooperative" },
  ] } });
  UBilling.submitManualPayment.mockResolvedValueOnce({ data: { status: true, data: {} } });
  render(<InvoiceActions isPaid={false} billData={{ bill_id: "bill-1" }} totalAmount={1000} />);
  const second = (await screen.findAllByRole("radio"))[1];
  fireEvent.keyDown(second, { key: " " });
  expect(second).toHaveAttribute("aria-checked", "true");
  fireEvent.change(screen.getByLabelText(/nama pengirim/i), { target: { value: "Member" } });
  fireEvent.change(screen.getByLabelText(/unggah bukti struk/i), { target: { files: [new File(["proof"], "proof.pdf", { type: "application/pdf" })] } });
  fireEvent.submit(screen.getByLabelText(/unggah bukti struk/i).closest("form"));
  await waitFor(() => expect(UBilling.submitManualPayment).toHaveBeenCalled());
  expect(UBilling.submitManualPayment.mock.calls[0][0].get("bank_id")).toBe("2");
});

it("requires an explicit cooperative rekening selection", async () => {
  render(<InvoiceActions isPaid={false} billData={{ bill_id: "bill-1" }} totalAmount={1000} />);
  const radios = await screen.findAllByRole("radio");
  expect(radios.every((radio) => radio.getAttribute("aria-checked") === "false")).toBe(true);

  fireEvent.change(screen.getByLabelText(/nama pengirim/i), { target: { value: "Member" } });
  fireEvent.change(screen.getByLabelText(/unggah bukti struk/i), {
    target: { files: [new File(["proof"], "proof.pdf", { type: "application/pdf" })] },
  });
  fireEvent.submit(screen.getByLabelText(/unggah bukti struk/i).closest("form"));

  expect(UBilling.submitManualPayment).not.toHaveBeenCalled();
  expect(Swal.fire).toHaveBeenCalledWith(expect.objectContaining({ title: "Rekening Tujuan Diperlukan" }));
});

it("rejects submission when the cooperative account list is empty", async () => {
  UBilling.getCooperativeBanks.mockResolvedValueOnce({ data: { status: true, data: [] } });
  render(<InvoiceActions isPaid={false} billData={{}} totalAmount={1000} />);
  expect(await screen.findByText(/belum ada rekening tujuan tersedia/i)).toBeInTheDocument();
  fireEvent.submit(screen.getByLabelText(/unggah bukti struk/i).closest("form"));
  expect(UBilling.submitManualPayment).not.toHaveBeenCalled();
  expect(Swal.fire).toHaveBeenCalledWith(expect.objectContaining({ title: "Rekening Tujuan Diperlukan" }));
});

afterEach(() => {
  cleanup();
  if (clipboardDescriptor) {
    Object.defineProperty(navigator, "clipboard", clipboardDescriptor);
  } else {
    delete navigator.clipboard;
  }
  vi.clearAllMocks();
});

function setClipboard(clipboard) {
  Object.defineProperty(navigator, "clipboard", { configurable: true, value: clipboard });
}

async function renderInvoice() {
  render(<InvoiceActions isPaid={false} billData={{}} totalAmount={1000} />);
  return screen.findByRole("button", { name: "Salin" });
}

function expectManualFallback() {
  expect(Swal.fire).toHaveBeenCalledWith(expect.objectContaining({
    icon: "warning",
    title: "Gagal Menyalin Nomor Rekening",
    input: "text",
    inputValue: accountNumber,
    inputAttributes: expect.objectContaining({ readOnly: true }),
    text: expect.stringMatching(/manual/i),
  }));
  expect(screen.queryByRole("button", { name: "Tersalin!" })).not.toBeInTheDocument();
}

describe("invoice account number clipboard", () => {
  it("shows success only after the clipboard write resolves", async () => {
    let resolveWrite;
    const writeText = vi.fn(() => new Promise((resolve) => { resolveWrite = resolve; }));
    setClipboard({ writeText });
    fireEvent.click(await renderInvoice());

    expect(writeText).toHaveBeenCalledWith(accountNumber);
    expect(screen.queryByRole("button", { name: "Tersalin!" })).not.toBeInTheDocument();
    await act(async () => { resolveWrite(); });
    expect(screen.getByRole("button", { name: "Tersalin!" })).toBeInTheDocument();
    expect(Swal.fire).not.toHaveBeenCalled();
  });

  it("offers the account number for manual copying when the write is rejected", async () => {
    setClipboard({ writeText: vi.fn().mockRejectedValue(new Error("Permission denied")) });
    fireEvent.click(await renderInvoice());
    await waitFor(expectManualFallback);
  });

  it("offers the account number for manual copying when clipboard is unavailable", async () => {
    setClipboard(undefined);
    fireEvent.click(await renderInvoice());
    await waitFor(expectManualFallback);
  });
});

it("releases an image preview when replaced and when the form closes", async () => {
  const create = vi.spyOn(URL, "createObjectURL").mockReturnValueOnce("blob:first").mockReturnValueOnce("blob:second");
  const revoke = vi.spyOn(URL, "revokeObjectURL").mockImplementation(() => {});
  try {
    const { unmount } = render(<InvoiceActions isPaid={false} billData={{}} totalAmount={1000} />);
    const input = await screen.findByLabelText(/unggah bukti struk/i);
    fireEvent.change(input, { target: { files: [new File(["one"], "one.png", { type: "image/png" })] } });
    expect(screen.getByAltText("Preview Bukti Transfer")).toHaveAttribute("src", "blob:first");
    fireEvent.change(input, { target: { files: [new File(["two"], "two.png", { type: "image/png" })] } });
    expect(screen.getByAltText("Preview Bukti Transfer")).toHaveAttribute("src", "blob:second");
    expect(revoke).toHaveBeenCalledWith("blob:first");
    unmount();
    expect(revoke).toHaveBeenCalledWith("blob:second");
  } finally {
    create.mockRestore();
    revoke.mockRestore();
  }
});
