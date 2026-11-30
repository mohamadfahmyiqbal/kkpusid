import React from "react";

/**
 * Native PWA splash screen - meniru tampilan splash bawaan browser saat PWA dibuka.
 * Menampilkan logo dengan background biru + teks "Paguyuban Usaha Sukses"
 * agar transisi dari native launch screen ke React app terasa mulus.
 */
function PWASplashScreen() {
  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        background: "#0d47a1",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        zIndex: 9999,
      }}
    >
      <img
        src="/assets/icons/PUSlogo.png"
        alt="PUS"
        style={{
          width: "120px",
          height: "120px",
          objectFit: "contain",
          marginBottom: "24px",
        }}
      />
      <h1
        style={{
          color: "white",
          fontSize: "28px",
          fontWeight: 600,
          margin: 0,
          textAlign: "center",
        }}
      >
        Paguyuban Usaha Sukses
      </h1>
      <p
        style={{
          color: "rgba(255,255,255,0.8)",
          fontSize: "16px",
          margin: "8px 0 0",
          textAlign: "center",
        }}
      >
        Koperasi & Layanan Pembiayaan Syariah
      </p>
    </div>
  );
}

export default PWASplashScreen;