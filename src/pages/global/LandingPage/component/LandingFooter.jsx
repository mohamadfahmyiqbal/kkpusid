import React from 'react';
import { memo } from "react";
import { Container, Row, Col } from "react-bootstrap";
import { FaPhoneAlt, FaEnvelope, FaMapMarkedAlt } from "react-icons/fa";
import { scrollToSection } from "../hooks/useScroll";

const LandingFooter = ({ contact = null }) => {
  const handlePhoneClick = () => {
    const phone = (contact?.phone || "").replace(/[-\s]/g, "");
    if (phone) window.location.href = `tel:${phone}`;
  };

  const handleEmailClick = () => {
    if (contact?.email) window.location.href = `mailto:${contact.email}`;
  };

  const handleMapClick = () => {
    if (contact?.address) {
      window.open(
        `https://maps.google.com/?q=${encodeURIComponent(contact.address)}`,
        "_blank",
        "noopener,noreferrer",
      );
    }
  };

  if (!contact) return null;

  return (
    <footer className="pbs-footer" id="footer-kontak">
      <Container>
        <Row className="gy-4">
          <Col xs={12} md={6} lg={4}>
            <h5 className="text-white">Paguyuban Usaha Sukses</h5>
            <p>
              Membangun ekonomi umat yang kuat, amanah, dan penuh keberkahan.
            </p>
          </Col>

          <Col xs={12} md={6} lg={4}>
            <h6 className="text-white">Layanan</h6>
            <p
              style={{ cursor: "pointer" }}
              onClick={() => scrollToSection("layanan")}
            >
              Pinjaman Lunak
            </p>
            <p
              style={{ cursor: "pointer" }}
              onClick={() => scrollToSection("layanan")}
            >
              Pelatihan Usaha
            </p>
            <p
              style={{ cursor: "pointer" }}
              onClick={() => scrollToSection("layanan")}
            >
              Kemitraan Produk
            </p>
          </Col>

          <Col xs={12} md={6} lg={4}>
            <h6 className="text-white">Hubungi Kami</h6>
            <button
              type="button"
              className="btn btn-link text-white p-0 text-start d-block mb-2"
              onClick={handlePhoneClick}
            >
              <FaPhoneAlt className="me-2" /> {contact.phone || "-"}
            </button>
            <button
              type="button"
              className="btn btn-link text-white p-0 text-start d-block mb-2"
              onClick={handleEmailClick}
            >
              <FaEnvelope className="me-2" /> {contact.email || "-"}
            </button>
            <button
              type="button"
              className="btn btn-link text-white p-0 text-start d-block"
              onClick={handleMapClick}
            >
              <FaMapMarkedAlt className="me-2" /> {contact.address || "-"}
            </button>
          </Col>
        </Row>

        <hr className="border-light opacity-25" />

        <p className="text-center mb-0">© 2025 Paguyuban Usaha Sukses</p>
      </Container>
    </footer>
  );
};

export default memo(LandingFooter);