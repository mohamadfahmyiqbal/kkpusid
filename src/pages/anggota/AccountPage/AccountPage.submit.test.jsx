import React from "react";
import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, expect, test, vi } from "vitest";
import AccountPage from "./AccountPage";
import { profileService } from "../../../services/profileService";

vi.mock("react-router-dom", () => ({ useNavigate: () => vi.fn() }));
vi.mock("../../../services/profileService", () => ({ profileService: { getProfile: vi.fn(), mapBackendToFrontend: vi.fn(), mapFrontendToBackend: vi.fn(), updateProfile: vi.fn() } }));
vi.mock("../../../utils/socket", () => ({ getSocket: () => null }));
vi.mock("../../../utils/helpers", () => ({ jwtEncode: vi.fn() }));
vi.mock("sweetalert2", () => ({ default: { fire: vi.fn() } }));
vi.mock("./components/ProfileHeaderCard", () => ({ default: () => null }));
vi.mock("./components/ProfileInfoCards", () => ({ default: ({ onOpenEditModal }) => <button onClick={() => onOpenEditModal()}>Edit</button> }));
vi.mock("./components/SecurityAndActivitySection", () => ({ default: () => null }));
vi.mock("./components/EditProfileModal", () => ({ default: ({ show, onSubmit, isSubmitting }) => show && <form onSubmit={onSubmit} aria-label="edit"><button type="submit" disabled={isSubmitting}>Save</button></form> }));

beforeEach(() => {
  vi.clearAllMocks();
  profileService.getProfile.mockResolvedValue({ success: true, data: {} });
  profileService.mapBackendToFrontend.mockReturnValue({ nama: "Test", telepon: "123", alamat: "Test" });
  profileService.mapFrontendToBackend.mockReturnValue({});
});

test("suppresses concurrent profile submissions and permits retry after failure", async () => {
  let reject;
  profileService.updateProfile.mockReturnValueOnce(new Promise((_, r) => { reject = r; })).mockResolvedValue({ success: false });
  render(<AccountPage />);
  fireEvent.click(await screen.findByText("Edit"));
  const form = screen.getByRole("form", { name: "edit" });
  act(() => { fireEvent.submit(form); fireEvent.submit(form); });
  expect(profileService.updateProfile).toHaveBeenCalledTimes(1);
  await act(async () => reject(new Error("offline")));
  await waitFor(() => expect(screen.getByText("Save").disabled).toBe(false));
  fireEvent.submit(form);
  await waitFor(() => expect(profileService.updateProfile).toHaveBeenCalledTimes(2));
});
