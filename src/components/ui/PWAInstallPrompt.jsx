import { useState, useEffect, useRef, useCallback } from "react";
import Swal from "sweetalert2";

/**
 * PWAInstallPrompt - menangani event beforeinstallprompt dan menampilkan Swal install.
 * Browser hanya memungkinkan prompt() dipanggil setelah user interaction,
 * jadi kita simpan deferredPrompt dan tampilkan Swal dengan tombol "Pasang".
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
      confirmButtonColor: "#0d47a1",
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
          confirmButtonColor: "#0d47a1",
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

  useEffect(() => {
    // Cek sudah terpasang (standalone mode)
    if (window.matchMedia("(display-mode: standalone)").matches ||
        window.navigator.standalone === true) {
      setIsInstalled(true);
      return;
    }

    // Handle beforeinstallprompt
    const handleBeforeInstallPrompt = (e) => {
      // Prevent default mini-infobar (Chrome Android)
      e.preventDefault();
      deferredPromptRef.current = e;
      // Tampilkan Swal setelah delay singkat agar user sempat melihat UI
      setTimeout(showInstallSwal, 3000);
    };

    // Handle appinstalled event
    const handleAppInstalled = () => {
      setIsInstalled(true);
      Swal.fire({
        title: "Terpasang!",
        text: "Aplikasi berhasil dipasang di perangkat Anda.",
        icon: "success",
        confirmButtonColor: "#0d47a1",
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
  }, [showInstallSwal]);

  return null; // Komponen ini tidak merender UI sendiri
}

export default PWAInstallPrompt;