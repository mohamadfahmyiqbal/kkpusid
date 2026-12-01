// B1: Env guard — pastikan VITE_API_ORIGIN tersedia di produksi
if (import.meta.env.PROD && !import.meta.env.VITE_API_ORIGIN) {
  console.error(
    "[ENV ERROR] VITE_API_ORIGIN is required in production. " +
    "Set it via .env.production or deployment environment."
  );
  document.body.innerHTML = `
    <div style="display:flex;align-items:center;justify-content:center;min-height:100vh;font-family:system-ui">
      <div style="text-align:center;padding:2rem">
        <h1 style="color:#dc3545">⚠️ Konfigurasi Error</h1>
        <p>VITE_API_ORIGIN belum diset. Hubungi administrator sistem.</p>
      </div>
    </div>`;
  throw new Error("VITE_API_ORIGIN is required in production");
}

import React from "react";
import ReactDOM from "react-dom/client";
import "./index.css";
import App from "./App";
import reportWebVitals from "./reportWebVitals";
import "bootstrap/dist/css/bootstrap.min.css";

const APP_VERSION = import.meta.env.VITE_APP_VERSION || "1.0.3"; // Otomatis dari build timestamp

if (localStorage.getItem("appVersion") !== APP_VERSION) {
  const clearAndReload = () => {
    localStorage.removeItem("app_version");
    localStorage.removeItem("push_vapid_used");
    localStorage.setItem("appVersion", APP_VERSION);
    window.location.reload(true);
  };
  if ("caches" in window) {
    caches.keys()
      .then((names) => Promise.all(names.map(name => caches.delete(name))))
      .then(clearAndReload, clearAndReload);
  } else {
    clearAndReload();
  }
}

// ── 1. VERSI APLIKASI (satu sumber kebenaran) ────────────────────────────
// APP_VERSION di src/index.jsx adalah master. Nilai ini disimpan di localStorage
// dengan kunci "appVersion" dan dibandingkan setiap kali app dimuat.
// Jika berubah → hapus semua cache SW + localStorage (kecuali token sesi) → reload.
// Komponen lain (SplashPage, dll) TIDAK BOLEH mengelola versi sendiri.

// ── 2. REGISTRASI SERVICE WORKER ─────────────────────────────────────────
if ("serviceWorker" in navigator) {
  if (import.meta.env.MODE === "production") {
    window.addEventListener("load", () => {
      navigator.serviceWorker
        .register("/sw.js")
        .then((reg) => {
          // Cek update SW secara berkala (setiap navigasi)
          reg.update();
          // Saat SW baru tersedia, minta skipWaiting lalu reload
          reg.addEventListener("updatefound", () => {
            const installing = reg.installing;
            if (!installing) return;
            installing.addEventListener("statechange", () => {
              if (installing.state === "installed" && navigator.serviceWorker.controller) {
                // SW baru menunggu → minta skipWaiting
                installing.postMessage({ type: "SKIP_WAITING" });
              }
            });
          });
        })
        .catch((err) => {
          console.error("Registrasi Service Worker gagal:", err);
        });
    });
  } else {
    // Development: hapus cache lama, tapi tetap daftarkan SW untuk testing push
    if (window.caches) {
      window.caches.keys().then((names) => {
        Promise.all(names.map(name => window.caches.delete(name)));
      });
    }
    window.addEventListener("load", () => {
      navigator.serviceWorker
        .register("/sw.js")
        .then((reg) => {
          reg.update();
        })
        .catch((err) => {
          console.error("Registrasi Service Worker gagal di development:", err);
        });
    });
  }
}

// Reload otomatis saat SW baru mengambil alih kontrol
if ("serviceWorker" in navigator) {
  navigator.serviceWorker.addEventListener("controllerchange", () => {
    window.location.reload();
  });
}

const root = ReactDOM.createRoot(document.getElementById("root"));
root.render(
  // <React.StrictMode> dihapus agar socket/sw tidak trigger dua kali saat dev
  <App />
);

reportWebVitals();