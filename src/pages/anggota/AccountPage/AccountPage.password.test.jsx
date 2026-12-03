import React from "react";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { beforeEach, expect, test, vi } from "vitest";
import AccountPage from "./AccountPage";
import { profileService } from "../../../services/profileService";
import Swal from "sweetalert2";

vi.mock("react-router-dom", () => ({ useNavigate: () => vi.fn() }));
vi.mock("../../../services/profileService", () => ({ profileService: { getProfile: vi.fn(), mapBackendToFrontend: vi.fn(), changePassword: vi.fn() } }));
vi.mock("../../../utils/socket", () => ({ getSocket: () => null }));
vi.mock("../../../utils/helpers", () => ({ jwtEncode: vi.fn() }));
vi.mock("sweetalert2", () => ({ default: { fire: vi.fn() } }));
vi.mock("./components/ProfileHeaderCard", () => ({ default: () => null }));
vi.mock("./components/ProfileInfoCards", () => ({ default: () => null }));
vi.mock("./components/EditProfileModal", () => ({ default: () => null }));
vi.mock("./components/SecurityAndActivitySection", () => ({ default: ({ onOpenPasswordModal }) => <button onClick={onOpenPasswordModal}>Open password</button> }));

beforeEach(() => {
  vi.clearAllMocks();
  profileService.getProfile.mockResolvedValue({ success: true, data: {} });
  profileService.mapBackendToFrontend.mockReturnValue({ nama: "Synthetic" });
});

async function openAndFill() {
  render(<AccountPage />);
  fireEvent.click(await screen.findByText("Open password"));
  fireEvent.change(screen.getByLabelText(/Password Saat Ini/), { target: { value: "OldPass1!" } });
  fireEvent.change(screen.getByLabelText(/^Password Baru/), { target: { value: "NewPass2!" } });
  fireEvent.change(screen.getByLabelText(/Konfirmasi Password Baru/), { target: { value: "NewPass2!" } });
  fireEvent.click(screen.getByRole("button", { name: "Ubah Password" }));
}

test("waits for backend confirmation before success and resets submission", async () => {
  let resolve;
  profileService.changePassword.mockReturnValue(new Promise((r) => { resolve = r; }));
  await openAndFill();
  expect(screen.getByText("Mengubah...")).toBeTruthy();
  expect(Swal.fire).not.toHaveBeenCalled();
  resolve({ success: true, message: "Updated" });
  await waitFor(() => expect(Swal.fire).toHaveBeenCalledWith(expect.objectContaining({ title: "Updated", icon: "success" })));
});
test("shows API failure and permits retry", async () => {
  profileService.changePassword.mockRejectedValue(new Error("Password saat ini salah."));
  await openAndFill();
  await waitFor(() => expect(Swal.fire).toHaveBeenCalledWith(expect.objectContaining({ title: "Password saat ini salah.", icon: "error" })));
  expect(screen.getByRole("button", { name: "Ubah Password" }).disabled).toBe(false);
});
