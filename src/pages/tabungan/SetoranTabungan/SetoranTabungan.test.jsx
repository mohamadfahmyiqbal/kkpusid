import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import SetoranTabungan from "./SetoranTabungan";
import TabunganService from "../../../services/tabungan.service";
import { jwtEncode } from "../../../utils/helpers";

const navigate = vi.fn();
vi.mock("react-router-dom", () => ({ useNavigate: () => navigate }));
vi.mock("../../../utils/helpers", () => ({ jwtDecodePage: () => ({}), jwtEncode: vi.fn(() => "invoice-token") }));
vi.mock("../../../services/tabungan.service", () => ({ default: {
  checkAccountStatus: vi.fn(), getTabunganBills: vi.fn(), processPayment: vi.fn(),
} }));

describe("setoran invoice navigation", () => {
  it("retains the savings account id returned by the account API", async () => {
    TabunganService.checkAccountStatus.mockResolvedValue({ data: { hasAccount: true, member_saving_target_id: 42, current_balance: 0, target_amount: 100000 } });
    TabunganService.getTabunganBills.mockResolvedValue({ data: [{ bill_item_id: 7, description: "Test bill", due_date: "2026-01-01", amount: 10000, status: "UNPAID" }] });
    TabunganService.processPayment.mockResolvedValue({ data: { billId: "bill-1" } });
    render(<SetoranTabungan />);
    fireEvent.click(await screen.findByText("Test bill"));
    fireEvent.click(screen.getByRole("button", { name: /bayar sekarang/i }));
    await waitFor(() => expect(jwtEncode).toHaveBeenCalledWith(expect.objectContaining({ page: "invoicePage", billId: "bill-1", id: 42 })));
    expect(navigate).toHaveBeenCalledWith("/invoice-token");
  });
});
