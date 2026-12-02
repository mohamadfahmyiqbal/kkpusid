import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import InvoiceActions from "./InvoiceActions";
import UBilling from "../../../../utils/api/UBilling";
import Swal from "sweetalert2";

vi.mock("../../../../utils/api/UBilling", () => ({
  default: { getCooperativeBanks: vi.fn() },
}));
vi.mock("sweetalert2", () => ({
  default: { fire: vi.fn(), getInput: vi.fn() },
}));

const accountNumber = "1234567890";
let clipboardDescriptor;

beforeEach(() => {
  clipboardDescriptor = Object.getOwnPropertyDescriptor(navigator, "clipboard");
  UBilling.getCooperativeBanks.mockResolvedValue({
    data: {
      status: true,
      data: [{ id: 1, bank_code: "TEST", bank_name: "Test Bank", account_number: accountNumber, account_holder: "Cooperative" }],
    },
  });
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
