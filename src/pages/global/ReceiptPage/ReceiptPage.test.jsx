import React from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import html2pdf from "html2pdf.js";
import Swal from "sweetalert2";
import ReceiptPage from "./ReceiptPage";

vi.mock("html2pdf.js", () => ({ default: vi.fn() }));
vi.mock("sweetalert2", () => ({
  default: { fire: vi.fn(), close: vi.fn(), showLoading: vi.fn() },
}));
vi.mock("./components/ReceiptBanner", () => ({ default: () => null }));
vi.mock("./components/ReceiptMemberInfo", () => ({ default: () => null }));
vi.mock("./components/ReceiptDetailsTable", () => ({ default: () => null }));
vi.mock("./components/ReceiptLegalDocuments", () => ({ default: () => null }));
vi.mock("./components/ReceiptApprovalChain", () => ({ default: () => null }));
vi.mock("./components/ReceiptTransferProof", () => ({ default: () => null }));
vi.mock("./components/ReceiptTotalSummary", () => ({ default: () => null }));

const pdfUrl = "blob:receipt-pdf";
let outputPdf;
let revokeObjectURL;

beforeEach(() => {
  sessionStorage.setItem("token", "test-token");
  vi.stubGlobal("fetch", vi.fn().mockResolvedValue({
    ok: true,
    json: async () => ({ data: {
      financing_id: 42,
      is_approved_pengawas: true,
      is_approved_ketua: true,
      is_approved_bendahara: true,
    } }),
  }));
  outputPdf = vi.fn().mockResolvedValue(pdfUrl);
  const worker = { set: vi.fn().mockReturnThis(), from: vi.fn().mockReturnThis(), outputPdf };
  html2pdf.mockReturnValue(worker);
  vi.spyOn(window, "open").mockReturnValue({});
  revokeObjectURL = vi.fn();
  vi.stubGlobal("URL", class extends URL { static revokeObjectURL = revokeObjectURL; });
});
afterEach(() => {
  cleanup();
  sessionStorage.removeItem("token");
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

async function renderReceipt() {
  const view = render(<MemoryRouter><ReceiptPage decodedToken={{ financingId: 42 }} /></MemoryRouter>);
  fireEvent.click(await screen.findByRole("button", { name: /download pdf/i }));
  return view;
}

describe("receipt PDF", () => {
  it("opens the generated PDF and releases its URL on unmount", async () => {
    const { unmount } = await renderReceipt();
    await waitFor(() => expect(window.open).toHaveBeenCalledWith(pdfUrl, "_blank"));
    expect(outputPdf).toHaveBeenCalledWith("bloburl");
    expect(screen.queryByRole("link", { name: /buka pdf resi/i })).not.toBeInTheDocument();
    expect(revokeObjectURL).not.toHaveBeenCalled();
    unmount();
    expect(revokeObjectURL).toHaveBeenCalledWith(pdfUrl);
  });

  it("offers an accessible link when the popup is blocked", async () => {
    window.open.mockReturnValue(null);
    const { unmount } = await renderReceipt();
    const link = await screen.findByRole("link", { name: /buka pdf resi/i });
    expect(link).toHaveAttribute("href", pdfUrl);
    expect(link).toHaveAttribute("target", "_blank");
    expect(revokeObjectURL).not.toHaveBeenCalled();
    unmount();
    expect(revokeObjectURL).toHaveBeenCalledWith(pdfUrl);
  });

  it("reports generation failure without opening a PDF", async () => {
    outputPdf.mockRejectedValue(new Error("PDF generation failed"));
    vi.spyOn(console, "error").mockImplementation(() => {});
    await renderReceipt();
    await waitFor(() => expect(Swal.fire).toHaveBeenCalledWith("Error", "Gagal memproses PDF", "error"));
    expect(Swal.close).toHaveBeenCalled();
    expect(window.open).not.toHaveBeenCalled();
    expect(screen.queryByRole("link", { name: /buka pdf resi/i })).not.toBeInTheDocument();
  });
});
