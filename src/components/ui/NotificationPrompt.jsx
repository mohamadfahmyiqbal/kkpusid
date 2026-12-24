import React from 'react';
import { useState, useEffect } from "react";
import {  Button } from "react-bootstrap";
import { FaBell, FaTimes } from "react-icons/fa";
import { subscribeUser } from "../../utils/helper/pushHelper";
import api from "../../utils/api/common";
import Alert from "./SwalAlert";


export default function NotificationPrompt({ memberId }) {
  const [showPrompt, setShowPrompt] = useState(false);
  const [subscriptionFailed, setSubscriptionFailed] = useState(false);
  const [subscribing, setSubscribing] = useState(false);

  useEffect(() => {
    // Cek apakah browser mendukung notifikasi dan belum pernah meminta izin.
    // PushManager wajib ada (iOS <16.4 / tab non-PWA tidak punya PushManager).
    if (
      "Notification" in window &&
      "serviceWorker" in navigator &&
      typeof window.PushManager !== "undefined" &&
      Notification.permission === "default"
    ) {
      // Tampilkan prompt setelah delay 2 detik agar tidak terlalu intrusif
      const timer = setTimeout(() => {
        setShowPrompt(true);
      }, 2000);
      return () => clearTimeout(timer);
    } else if (
      "Notification" in window &&
      "serviceWorker" in navigator &&
      typeof window.PushManager !== "undefined" &&
      Notification.permission === "granted" &&
      memberId
    ) {
      let cancelled = false;
      Promise.resolve(subscribeUser(memberId)).then((success) => {
        if (!cancelled && !success) {
          setSubscriptionFailed(true);
          setShowPrompt(true);
        }
      });
      return () => { cancelled = true; };
    }
  }, [memberId]);

  const handleEnable = async () => {
    setSubscribing(true);
    try {
      const permission = Notification.permission === "granted"
        ? "granted"
        : await Notification.requestPermission();
      if (permission !== "granted") {
        setShowPrompt(false);
        return;
      }
      if (!(await subscribeUser(memberId))) {
        setSubscriptionFailed(true);
        return;
      }
      setSubscriptionFailed(false);
      setShowPrompt(false);

      // 2. Send test notification
      try {
        await api.post("/push/test-push", {
          member_id: memberId,
          title: "Notifikasi Diaktifkan",
          message:
            "Aktivasi notifikasi real-time berhasil! Anda akan menerima update terkini.",
          url: "/dashboard",
        });
      } catch (error) {
        console.error(
          "❌ [NotificationPrompt] Failed to send test notification:",
          error,
        );
      }
    } catch (error) {
      console.error("❌ [NotificationPrompt] Failed to enable notifications:", error);
      setSubscriptionFailed(true);
    } finally {
      setSubscribing(false);
    }
  };

  if (!showPrompt) return null;

  return (
    <div
      className="fixed-bottom p-3 animate__animated animate__slideInUp"
      style={{ zIndex: 1050 }}
    >
      <Alert
        variant="primary"
        className="shadow-lg border-0 rounded-4 d-flex align-items-center justify-content-between mb-0"
      >
        <div className="d-flex align-items-center">
          <div
            className="bg-primary text-white rounded-circle p-2 me-3 d-flex align-items-center justify-content-center"
            style={{ width: "40px", height: "40px" }}
          >
            <FaBell size={20} />
          </div>
          <div>
            <h6 className="fw-bold mb-1">Aktifkan Notifikasi Real-time</h6>
            <p className="small mb-0 opacity-75">
              {subscriptionFailed
                ? "Notifikasi belum dapat diaktifkan. Periksa koneksi Anda dan coba lagi."
                : "Dapatkan info status persetujuan pendaftaran langsung di perangkat Anda."}
            </p>
          </div>
        </div>
        <div className="d-flex gap-2 ms-3">
          <Button
            variant="primary"
            size="sm"
            className="fw-bold px-4 rounded-pill"
            disabled={subscribing}
            onClick={handleEnable}
          >
            {subscriptionFailed ? "Coba lagi" : "Aktifkan"}
          </Button>
          <Button
            variant="link"
            className="text-secondary p-0 ms-2"
            onClick={() => setShowPrompt(false)}
          >
            <FaTimes />
          </Button>
        </div>
      </Alert>
    </div>
  );
}
