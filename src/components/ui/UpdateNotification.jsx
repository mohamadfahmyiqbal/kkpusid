import { useEffect, useState } from "react";

/** User-controlled service-worker activation, independent of the current route. */
export default function UpdateNotification() {
  const [registration, setRegistration] = useState(null);
  const [available, setAvailable] = useState(false);
  const [updating, setUpdating] = useState(false);
  const [error, setError] = useState("");
  const [deferred, setDeferred] = useState(false);

  useEffect(() => {
    const inspect = () => setDeferred(Boolean(
      window.__swReloadBlocked || document.querySelector('.modal.show, [role="dialog"][aria-modal="true"]')
    ));
    inspect();
    const observer = new MutationObserver(inspect);
    observer.observe(document.body, { subtree: true, childList: true, attributes: true, attributeFilter: ["class", "role", "aria-modal"] });
    const timer = setInterval(inspect, 250);
    return () => { observer.disconnect(); clearInterval(timer); };
  }, []);

  useEffect(() => {
    if (!("serviceWorker" in navigator)) return;
    let disposed = false;
    let reg;
    let worker;
    const inspect = () => {
      if (!disposed && navigator.serviceWorker.controller && reg?.waiting) setAvailable(true);
    };
    const watch = () => {
      worker?.removeEventListener("statechange", inspect);
      worker = reg.installing;
      worker?.addEventListener("statechange", inspect);
    };
    navigator.serviceWorker.ready.then((value) => {
      if (disposed) return;
      reg = value;
      setRegistration(reg);
      reg.addEventListener("updatefound", watch);
      watch();
      inspect();
    }).catch(() => { if (!disposed) setError("Pembaruan tidak dapat diperiksa. Muat ulang halaman untuk mencoba lagi."); });
    return () => {
      disposed = true;
      reg?.removeEventListener("updatefound", watch);
      worker?.removeEventListener("statechange", inspect);
    };
  }, []);

  useEffect(() => {
    if (!updating) return;
    const timer = setTimeout(() => {
      setUpdating(false);
      setError("Pembaruan belum selesai. Coba lagi atau muat ulang halaman saat aman.");
    }, 15000);
    return () => clearTimeout(timer);
  }, [updating]);

  const applyUpdate = () => {
    if (window.__swReloadBlocked) {
      setError("Selesaikan proses yang sedang berlangsung sebelum memperbarui.");
      return;
    }
    if (!registration?.waiting) {
      setError("Pembaruan tidak lagi menunggu. Muat ulang halaman saat aman.");
      return;
    }
    try {
      setError("");
      setUpdating(true);
      registration.waiting.postMessage({ type: "SKIP_WAITING" });
    } catch {
      setUpdating(false);
      setError("Pembaruan gagal dimulai. Coba lagi atau muat ulang halaman saat aman.");
    }
  };

  if (deferred || (!available && !error)) return null;
  return (
    <section role="status" aria-live="polite" style={{ position: "fixed", zIndex: 11000, inset: "auto 12px 12px", margin: "auto", maxWidth: 440, background: "white", color: "#14213d", borderRadius: 12, padding: 16, boxShadow: "0 4px 24px #0004" }}>
      <strong>Versi baru tersedia</strong>
      <p style={{ margin: "8px 0" }}>{error || "Muat ulang untuk menerapkan pembaruan aplikasi."}</p>
      <button type="button" onClick={applyUpdate} disabled={updating} style={{ minHeight: 44, padding: "8px 16px" }}>
        {updating ? "Memperbarui…" : "Muat Ulang"}
      </button>
    </section>
  );
}
