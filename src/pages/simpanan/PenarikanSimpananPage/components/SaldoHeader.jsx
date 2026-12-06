import React from "react";
import { Spinner } from "react-bootstrap";
import { formatRupiah } from "../../../../utils/helper/formatRupiah";

const SaldoHeader = ({ balance, loading, unavailable }) => (
  <div
    className="p-4 text-white position-relative overflow-hidden"
    style={{
      background: "linear-gradient(135deg, #075985 0%, #0ea5e9 100%)",
      borderRadius: "24px",
      boxShadow: "0 10px 30px rgba(7, 89, 133, 0.25)",
    }}
  >
    {/* Decorative Circle Background */}
    <div
      className="position-absolute"
      style={{
        top: "-20px",
        right: "-20px",
        width: "120px",
        height: "120px",
        borderRadius: "50%",
        background: "rgba(255,255,255,0.1)",
      }}
    />

    <div className="position-relative z-1">
      <p
        className="opacity-75 small fw-medium mb-1 text-uppercase"
        style={{ letterSpacing: "1px" }}
      >
        Saldo Tersedia
      </p>
      {loading ? (
        <Spinner animation="grow" size="sm" variant="light" />
      ) : unavailable ? (
        <p>Saldo tidak tersedia</p>
      ) : (
          <p
          className="fw-bold mb-2"
            style={{ fontSize: "clamp(1.5rem, 6vw, 2.4rem)", letterSpacing: "-1px", overflowWrap: "anywhere" }}
        >
          <span style={{ fontSize: "1.5rem", marginRight: "4px" }}>Rp</span>
          {formatRupiah(balance)}
          </p>
      )}

      {!unavailable && !loading && <div className="d-inline-flex align-items-center px-2 py-1 bg-white bg-opacity-10 rounded-pill mt-2">
        <div
          className="bg-success rounded-circle me-2"
          style={{ width: "6px", height: "6px" }}
        />
        <span style={{ fontSize: "11px", fontWeight: "500" }}>
          Tersinkronisasi Otomatis
        </span>
      </div>}
    </div>
  </div>
);

export default React.memo(SaldoHeader);
