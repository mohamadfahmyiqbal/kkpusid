import { useState, useEffect, useCallback } from "react";
import Swal from "sweetalert2";

/**
 * UpdateNotification - menampilkan SweetAlert saat SW versi baru tersedia.
 * User tinggal klik "Muat Ulang" untuk menerapkan update.
 */
function UpdateNotification() {
  const [registration, setRegistration] = useState(null);

  const applyUpdate = useCallback(() => {
    if (registration?.waiting) {
      registration.waiting.postMessage({ type: "SKIP_WAITING" });
    }
  }, [registration]);

  const showUpdateSwal = useCallback(() => {
    Swal.fire({
      title: "Versi Baru Tersedia",
      text: "Aplikasi memiliki update terbaru. Klik Muat Ulang untuk menerapkan.",
      icon: "info",
      showCancelButton: true,
      confirmButtonText: "Muat Ulang",
      cancelButtonText: "Nanti",
      confirmButtonColor: "#2563eb",
      cancelButtonColor: "#6c757d",
      allowOutsideClick: false,
    }).then((result) => {
      if (result.isConfirmed) {
        applyUpdate();
      }
    });
  }, [applyUpdate]);

  useEffect(() => {
    if (!("serviceWorker" in navigator)) return;

    navigator.serviceWorker.ready.then((reg) => {
      setRegistration(reg);

      // Cek apakah sudah ada SW menunggu saat mount
      if (reg.waiting) {
        showUpdateSwal();
      }

      // Listen untuk SW baru yang siap
      reg.addEventListener("updatefound", () => {
        const installing = reg.installing;
        if (!installing) return;

        installing.addEventListener("statechange", () => {
          if (installing.state === "installed" && navigator.serviceWorker.controller) {
            showUpdateSwal();
          }
        });
      });
    });
  }, [showUpdateSwal]);

  return null;
}

export default UpdateNotification;