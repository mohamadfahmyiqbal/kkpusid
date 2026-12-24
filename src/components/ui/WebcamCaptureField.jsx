// src/components/ui/WebcamCaptureField.jsx (PERBAIKAN FINAL - Menggunakan react-webcam)

import React from 'react';
import { useState, useCallback, useEffect, useRef } from "react";
import { Card, Button, Form, Spinner } from "react-bootstrap";
import {
  FaCamera,
  FaTimes,
  FaUndo,
  FaCheckCircle,
  FaSyncAlt,
} from "react-icons/fa";
// 💡 IMPORT UTAMA: Komponen dari library react-webcam
import Webcam from "react-webcam";
import { compressDataUrl } from "../../utils/fotoHelper";

// Helper lokal
const getPhotoStatus = (photoData) => {
  return photoData ? "Foto Telah Diambil" : "Belum Diambil";
};

// =======================================================
// KOMPONEN UTAMA
// =======================================================
export default function WebcamCaptureField({
  fieldName,
  label,
  capturedImage,
  setCapturedImage,
  isInvalid,
  errorText,
  defaultFacingMode = "user",
}) {
  const webcamRef = useRef(null);
  const captureVersion = useRef(0);
  useEffect(() => () => { captureVersion.current += 1; }, []);
  const [isCameraActive, setIsCameraActive] = useState(false);
  const [loading, setLoading] = useState(false);
  const [cameraReady, setCameraReady] = useState(false);
  const [cameraError, setCameraError] = useState("");
  const [facingMode, setFacingMode] = useState(defaultFacingMode);

  // 1. Mengaktifkan/Menonaktifkan Kamera
  const handleToggleCamera = useCallback(() => {
    captureVersion.current += 1;
    setCameraReady(false);
    setCameraError("");
    setLoading(false);
    setIsCameraActive((prev) => !prev);
  }, []);

  // 2. Mengambil Foto (Capture)
  const handleCapture = useCallback(async () => {
    const version = ++captureVersion.current;
    if (webcamRef.current) {
      setLoading(true);
      try {
        // Ambil gambar dalam format Base64 lalu kompres agar hemat kuota
        // localStorage dan ringan saat dirender di ringkasan.
        const rawImage = webcamRef.current.getScreenshot();
        if (!rawImage) {
          setCameraError("Foto belum tersedia. Pastikan kamera siap lalu coba lagi.");
          return;
        }
        const imageSrc = await compressDataUrl(rawImage);
        if (version !== captureVersion.current) return;

        if (!imageSrc) {
          setCameraError("Foto gagal diproses. Silakan coba lagi.");
          return;
        }

        // Simpan gambar ke state parent
        setCapturedImage(fieldName, imageSrc);

        // Setelah berhasil mengambil, MATIKAN KAMERA
        setIsCameraActive(false);
      } catch {
        if (version === captureVersion.current) setCameraError("Foto gagal diambil. Silakan coba lagi.");
      } finally {
        if (version === captureVersion.current) setLoading(false);
      }
    }
  }, [fieldName, setCapturedImage]);

  // 3. Mengambil Ulang Foto (Retake)
  const handleRetake = useCallback(() => {
    captureVersion.current += 1;
    // 1. Mereset gambar di state parent menjadi null
    setCapturedImage(fieldName, null);
    setCameraReady(false);
    setCameraError("");
    // 2. Mengaktifkan kamera kembali
    setIsCameraActive(true);
  }, [fieldName, setCapturedImage]);

  // 4. Switch Kamera Depan/Belakang
  const handleSwitchCamera = useCallback(() => {
    captureVersion.current += 1;
    setLoading(false);
    setCameraReady(false);
    setCameraError("");
    setFacingMode((prev) => (prev === "user" ? "environment" : "user"));
  }, []);

  // --------------------------------------------------
  // --- Rendering ---
  // --------------------------------------------------

  return (
    <div className="mb-4">
      <div className="d-flex justify-content-between align-items-center mb-2">
        <h6 className="mb-0">{label}</h6>
        <span
          className={`badge bg-${
            capturedImage ? "success" : "secondary"
          } text-white`}
        >
          {getPhotoStatus(capturedImage)}
        </span>
      </div>

      {/* RENDER KONDISIONAL: FOTO SUDAH DIAMBIL atau BELUM DIAMBIL */}
      {!capturedImage ? (
        // TAMPILAN KAMERA/PLACEHOLDER
        <Card
          className={`mb-3 text-center ${
            isInvalid ? "border-danger" : "border"
          }`}
        >
          <Card.Body>
            {/* Tampilan Webcam atau Placeholder */}
            {isCameraActive ? (
              <Webcam
                audio={false}
                ref={webcamRef}
                onUserMedia={() => {
                  setCameraReady(true);
                  setCameraError("");
                }}
                onUserMediaError={(error) => {
                  setCameraReady(false);
                  setCameraError(
                    error?.name === "NotAllowedError" || error?.name === "PermissionDeniedError"
                      ? "Izin kamera ditolak. Izinkan akses kamera di pengaturan browser lalu coba lagi."
                      : "Kamera tidak tersedia. Periksa kamera dan izin browser lalu coba lagi."
                  );
                }}
                screenshotFormat="image/jpeg"
                videoConstraints={{
                  facingMode: facingMode,
                }}
                className="w-100 mb-3"
                style={{
                  maxWidth: "100%",
                  maxHeight: "300px",
                  objectFit: "cover",
                }}
              />
            ) : (
              <div
                className="mx-auto border rounded d-flex align-items-center justify-content-center bg-light text-secondary mb-3"
                style={{
                  height: "200px",
                  width: "100%",
                  border: "2px dashed #6c757d",
                }}
              >
                <FaCamera size={50} />
              </div>
            )}

            {/* Tombol Aksi */}
            {isCameraActive ? (
              // Tombol saat kamera aktif
              <div className="d-flex justify-content-center">
                <Button
                  variant="primary"
                  onClick={handleCapture}
                  disabled={loading || !cameraReady}
                  className="me-2"
                >
                  {loading ? (
                    <>
                      <Spinner animation="border" size="sm" className="me-2" />{" "}
                      Mengambil...
                    </>
                  ) : (
                    <>
                      <FaCamera className="me-2" /> Ambil Foto
                    </>
                  )}
                </Button>
                <Button
                  variant="secondary"
                  onClick={handleSwitchCamera}
                  className="me-2"
                  title="Ganti Kamera"
                >
                  <FaSyncAlt className="me-2" /> Ganti Kamera
                </Button>
                <Button variant="danger" onClick={handleToggleCamera}>
                  <FaTimes className="me-2" /> Tutup Kamera
                </Button>
              </div>
            ) : (
              // Tombol saat kamera tidak aktif
              <Button
                variant="info"
                onClick={handleToggleCamera}
                disabled={loading}
              >
                <FaCamera className="me-2" /> Buka Kamera
              </Button>
            )}

            {cameraError && (
              <small className="d-block text-danger mt-2" role="alert">
                {cameraError}
              </small>
            )}
            {/* Display Error */}
            {isInvalid && errorText && (
              <small className="d-block text-danger mt-2">{errorText}</small>
            )}
          </Card.Body>
        </Card>
      ) : (
        // TAMPILAN FOTO BERHASIL DIAMBIL
        <Card className="mb-3 text-center border-success">
          <Card.Body>
            <img
              src={capturedImage}
              alt={`Foto ${label} Preview`}
              style={{
                maxWidth: "100%",
                maxHeight: "250px",
                objectFit: "contain",
                border: "1px solid #ddd",
              }}
              className="mb-3 rounded"
            />
            <p className="fw-bold text-success mb-2">
              <FaCheckCircle className="me-2" /> Foto berhasil diambil!
            </p>
            {/* Tombol Ambil Ulang Foto yang Memanggil handleRetake */}
            <Button variant="warning" onClick={handleRetake}>
              <FaUndo className="me-2" /> Ambil Ulang Foto
            </Button>
          </Card.Body>
        </Card>
      )}

      <Form.Text className="text-muted">
        Pastikan wajah atau dokumen terlihat jelas dan tidak blur.
      </Form.Text>
    </div>
  );
}
