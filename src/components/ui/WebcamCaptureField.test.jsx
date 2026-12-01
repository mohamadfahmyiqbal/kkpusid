import React from "react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import WebcamCaptureField from "./WebcamCaptureField";
import { compressDataUrl } from "../../utils/fotoHelper";

const camera = vi.hoisted(() => ({ screenshot: vi.fn() }));

vi.mock("../../utils/fotoHelper", () => ({ compressDataUrl: vi.fn() }));
vi.mock("react-webcam", async () => {
  const { forwardRef, useImperativeHandle } = await import("react");
  return {
  default: forwardRef(function MockWebcam({ onUserMedia, onUserMediaError }, ref) {
    useImperativeHandle(ref, () => ({ getScreenshot: camera.screenshot }));
    return (
      <div>
        <button onClick={() => onUserMedia()}>Camera ready</button>
        <button onClick={() => onUserMediaError({ name: "NotAllowedError" })}>Deny camera</button>
        <button onClick={() => onUserMediaError({ name: "NotFoundError" })}>Camera unavailable</button>
      </div>
    );
  }),
  };
});

beforeEach(() => {
  camera.screenshot.mockReset();
  vi.mocked(compressDataUrl).mockReset();
});
afterEach(cleanup);

function renderField(setCapturedImage = vi.fn()) {
  render(<WebcamCaptureField fieldName="identity" label="Identitas" capturedImage={null} setCapturedImage={setCapturedImage} isInvalid errorText="Foto wajib diisi" />);
  fireEvent.click(screen.getByRole("button", { name: /buka kamera/i }));
  return setCapturedImage;
}

it.each([
  ["Deny camera", /izin kamera ditolak/i],
  ["Camera unavailable", /kamera tidak tersedia/i],
])("shows a recoverable camera error for %s", (action, message) => {
  const save = renderField();
  expect(screen.getByRole("button", { name: /ambil foto/i })).toBeDisabled();
  fireEvent.click(screen.getByRole("button", { name: action }));
  expect(screen.getByRole("alert")).toHaveTextContent(message);
  expect(screen.getByText("Foto wajib diisi")).toBeInTheDocument();
  expect(save).not.toHaveBeenCalled();
  fireEvent.click(screen.getByRole("button", { name: /tutup kamera/i }));
  fireEvent.click(screen.getByRole("button", { name: /buka kamera/i }));
  expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  fireEvent.click(screen.getByRole("button", { name: "Camera ready" }));
  expect(screen.getByRole("button", { name: /ambil foto/i })).toBeEnabled();
});

it("reports an unavailable screenshot without replacing the identity photo", async () => {
  const save = renderField();
  camera.screenshot.mockReturnValue(null);
  fireEvent.click(screen.getByRole("button", { name: "Camera ready" }));
  fireEvent.click(screen.getByRole("button", { name: /ambil foto/i }));
  expect(await screen.findByRole("alert")).toHaveTextContent(/foto belum tersedia/i);
  expect(compressDataUrl).not.toHaveBeenCalled();
  expect(save).not.toHaveBeenCalled();
  camera.screenshot.mockReturnValue("data:image/jpeg;base64,raw");
  vi.mocked(compressDataUrl).mockResolvedValue("data:image/jpeg;base64,compressed");
  fireEvent.click(screen.getByRole("button", { name: /ambil foto/i }));
  await waitFor(() => expect(save).toHaveBeenCalledWith("identity", "data:image/jpeg;base64,compressed"));
});

it("reports a photo processing failure and permits another attempt", async () => {
  const save = renderField();
  camera.screenshot.mockReturnValue("data:image/jpeg;base64,raw");
  vi.mocked(compressDataUrl).mockResolvedValueOnce(null).mockResolvedValueOnce("data:image/jpeg;base64,compressed");
  fireEvent.click(screen.getByRole("button", { name: "Camera ready" }));
  fireEvent.click(screen.getByRole("button", { name: /ambil foto/i }));
  expect(await screen.findByRole("alert")).toHaveTextContent(/foto gagal diproses/i);
  expect(save).not.toHaveBeenCalled();
  fireEvent.click(screen.getByRole("button", { name: /ambil foto/i }));
  await waitFor(() => expect(save).toHaveBeenCalledWith("identity", "data:image/jpeg;base64,compressed"));
});

it("does not save a photo if the camera is closed while processing", async () => {
  const save = renderField();
  let resolvePhoto;
  camera.screenshot.mockReturnValue("data:image/jpeg;base64,raw");
  vi.mocked(compressDataUrl).mockReturnValue(new Promise((resolve) => { resolvePhoto = resolve; }));
  fireEvent.click(screen.getByRole("button", { name: "Camera ready" }));
  fireEvent.click(screen.getByRole("button", { name: /ambil foto/i }));
  fireEvent.click(screen.getByRole("button", { name: /tutup kamera/i }));
  await waitFor(() => expect(screen.getByRole("button", { name: /buka kamera/i })).toBeEnabled());
  await act(async () => { resolvePhoto("data:image/jpeg;base64,compressed"); });
  expect(save).not.toHaveBeenCalled();
});
