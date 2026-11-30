import { useState, useEffect, useCallback } from "react";
import { ToastContainer, toast } from "react-toastify";

/**
 * UpdateNotification - menampilkan toast saat SW versi baru tersedia.
 * User tinggal klik "Muat Ulang" untuk menerapkan update.
 */
function UpdateNotification() {
  const [registration, setRegistration] = useState(null);

  const applyUpdate = useCallback(() => {
    if (registration?.waiting) {
      registration.waiting.postMessage({ type: "SKIP_WAITING" });
    }
  }, [registration]);

  const showUpdateToast = useCallback(() => {
    toast("Versi baru tersedia", {
      type: "info",
      autoClose: false,
      closeOnClick: false,
      draggable: false,
      toastId: "sw-update",
      render: () => (
        <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
          <span style={{ flex: 1 }}>Aplikasi memiliki update terbaru. Klik untuk memuat ulang.</span>
          <button
            onClick={applyUpdate}
            style={{
              padding: "6px 12px",
              background: "#0d47a1",
              color: "white",
              border: "none",
              borderRadius: "4px",
              cursor: "pointer",
              fontWeight: 500,
            }}
          >
            Muat Ulang
          </button>
          <button
            onClick={() => toast.dismiss("sw-update")}
            style={{
              padding: "6px 12px",
              background: "transparent",
              color: "#666",
              border: "1px solid #ddd",
              borderRadius: "4px",
              cursor: "pointer",
            }}
          >
            Nanti
          </button>
        </div>
      ),
    });
  }, [applyUpdate]);

  useEffect(() => {
    if (!("serviceWorker" in navigator)) return;

    navigator.serviceWorker.ready.then((reg) => {
      setRegistration(reg);

      // Cek apakah sudah ada SW menunggu saat mount
      if (reg.waiting) {
        showUpdateToast();
      }

      // Listen untuk SW baru yang siap
      reg.addEventListener("updatefound", () => {
        const installing = reg.installing;
        if (!installing) return;

        installing.addEventListener("statechange", () => {
          if (installing.state === "installed" && navigator.serviceWorker.controller) {
            showUpdateToast();
          }
        });
      });
    });
  }, [showUpdateToast]);

  return <ToastContainer position="bottom-right" newestOnTop={false} />;
}

export default UpdateNotification;