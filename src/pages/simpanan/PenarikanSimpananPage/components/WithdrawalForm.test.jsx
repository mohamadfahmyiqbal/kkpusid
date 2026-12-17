import React from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import { expect, test, vi } from "vitest";
import WithdrawalForm from "./WithdrawalForm";
import USimpanan from "../../../../utils/api/USimpanan";

vi.mock("react-router-dom", () => ({ useNavigate: () => vi.fn() }));
vi.mock("../../../../utils/api/USimpanan", () => ({ default: { requestWithdrawal: vi.fn() } }));

test("unavailable financial data disables and guards withdrawal submission", () => {
  const { container } = render(<WithdrawalForm balance={null} dataAvailable={false} categoryCode="SS_SUKARELA" validate={vi.fn()} onSuccess={vi.fn()} userData={{}} />);
  expect(screen.getByRole("button", { name: /proses pencairan/i }).disabled).toBe(true);
  fireEvent.submit(container.querySelector("form"));
  expect(USimpanan.requestWithdrawal).not.toHaveBeenCalled();
});
