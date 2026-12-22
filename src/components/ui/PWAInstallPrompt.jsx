import React from 'react';
import { useState, useEffect, useRef, useCallback } from "react";
import Swal from "sweetalert2";

/**
 * PWAInstallPrompt - menangani event beforeinstallprompt (Android/Chrome)
 * dan menampilkan panduan manual untuk iOS Safari.
 *
 * iOS Safari tidak mendukung beforeinstallprompt API, jadi install di iOS
 * hanya bisa dilakukan manual: Share → Add to Home Screen.
 */
function PWAInstallPrompt() {
  const deferredPromptRef = useRef(null);
  const [isInstalled, setIsInstalled] = useState(false);

  const showInstallSwal = useCallback(() => {
    if (isInstalled || deferredPromptRef.current === null) return;

    Swal.fire({
      title: "Pasang Aplikasi",
      text: 'Pasang "Paguyuban Usaha Sukses" di layar utama untuk akses cepat.',
      icon: "info",
      showCancelButton: true,
      confirmButtonText: "Pasang",
      cancelButtonText: "Nanti",
      confirmButtonColor: "#2563eb",
      cancelButtonColor: "#6c757d",
      allowOutsideClick: false,
    }).then((result) => {
      if (result.isConfirmed) {
        handleInstall();
      }
    });
  }, [isInstalled]);

  const handleInstall = async () => {
    const prompt = deferredPromptRef.current;
    if (!prompt) return;

    try {
      await prompt.prompt();
      const { outcome } = await prompt.userChoice;
      if (outcome === "accepted") {
        Swal.fire({
          title: "Berhasil!",
          text: "Aplikasi berhasil dipasang di perangkat Anda.",
          icon: "success",
          confirmButtonColor: "#2563eb",
          timer: 3000,
          timerProgressBar: true,
        });
      }
    } catch (err) {
      console.warn("Install prompt gagal:", err);
    } finally {
      deferredPromptRef.current = null;
    }
  };

  const showIOSInstallGuide = useCallback(() => {
    if (isInstalled) return;

    Swal.fire({
      title: "Pasang di Layar Utama",
      html: `
        <div style="text-align:left; font-size:14px; line-height:1.6;">
          <p style="margin-bottom:8px;">Untuk memasang aplikasi di iPhone/iPad:</p>
          <ol style="padding-left:20px;">
            <li>Ketuk ikon <strong>Bagikan</strong> <span style="font-size:20px; vertical-align:middle;">⬆️</span> di baris bawah layar Safari</li>
            <li>Gulir ke bawah, lalu ketuk <strong>"Tambahkan ke Layar Utama"</strong></li>
            <li>Ketuk <strong>"Tambah"</strong> di pojok kanan atas</li>
          </ol>
          <p style="margin-top:8px; color:#666; font-size:12px;">
            Setelah dipasang, aplikasi akan muncul di layar utama seperti aplikasi native.
          </p>
        </div>
      `,
      icon: "info",
      confirmButtonText: "Mengerti",
      confirmButtonColor: "#2563eb",
      allowOutsideClick: true,
    });
  }, [isInstalled]);

  useEffect(() => {
    // Cek sudah terpasang (standalone mode)
    if (window.matchMedia("(display-mode: standalone)").matches ||
        window.navigator.standalone === true) {
      setIsInstalled(true);
      return;
    }

    // Deteksi iOS Safari
    const isIOS = /iPhone|iPad|iPod/.test(navigator.userAgent) &&
                  !navigator.userAgent.includes("CriOS") &&
                  !navigator.userAgent.includes("FxiOS");
    const isSafari = /Safari/.test(navigator.userAgent) && !/Chrome/.test(navigator.userAgent);

    if (isIOS && isSafari) {
      // iOS Safari tidak mendukung beforeinstallprompt → tampilkan panduan manual
      const timer = setTimeout(showIOSInstallGuide, 5000);
      return () => clearTimeout(timer);
    }

    // Handle beforeinstallprompt (Android/Chrome/Edge/Samsung)
    const handleBeforeInstallPrompt = (e) => {
      e.preventDefault();
      deferredPromptRef.current = e;
      setTimeout(showInstallSwal, 3000);
    };

    // Handle appinstalled event
    const handleAppInstalled = () => {
      setIsInstalled(true);
      Swal.fire({
        title: "Terpasang!",
        text: "Aplikasi berhasil dipasang di perangkat Anda.",
        icon: "success",
        confirmButtonColor: "#2563eb",
        timer: 3000,
        timerProgressBar: true,
      });
    };

    window.addEventListener("beforeinstallprompt", handleBeforeInstallPrompt);
    window.addEventListener("appinstalled", handleAppInstalled);

    return () => {
      window.removeEventListener("beforeinstallprompt", handleBeforeInstallPrompt);
      window.removeEventListener("appinstalled", handleAppInstalled);
    };
  }, [showInstallSwal, showIOSInstallGuide]);

  return null;
}

export default PWAInstallPrompt;