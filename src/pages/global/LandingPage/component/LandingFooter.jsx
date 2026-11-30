import React, { useCallback } from "react";
import { Container, Row, Col } from "react-bootstrap";
import { FaPhoneAlt, FaEnvelope, FaMapMarkedAlt } from "react-icons/fa";
const LandingFooter = ({ contact = null }) => {

  const handlePhoneClick = useCallback(() => {
    const phone = (contact?.phone || "").replace(/[-\s]/g, "");
    if (phone) window.location.href = `tel:${phone}`;
  }, [contact]);

  const handleEmailClick = useCallback(() => {
    if (contact?.email) window.location.href = `mailto:${contact.email}`;
  }, [contact]);

  const handleMapClick = useCallback(() => {
    if (contact?.address) {
      window.open(
        `https://maps.google.com/?q=${encodeURIComponent(contact.address)}`,
        "_blank",
        "noopener,noreferrer",
      );
    }
  }, [contact]);

  const handleScrollToSection = useCallback((sectionId) => {
    const element = document.getElementById(sectionId);
    if (element) {
      element.scrollIntoView({ behavior: "smooth" });
    }
  }, []);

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
              onClick={() => handleScrollToSection("layanan")}
            >
              Pinjaman Lunak
            </p>
            <p
              style={{ cursor: "pointer" }}
              onClick={() => handleScrollToSection("layanan")}
            >
              Pelatihan Usaha
            </p>
            <p
              style={{ cursor: "pointer" }}
              onClick={() => handleScrollToSection("layanan")}
            >
              Kemitraan Produk
            </p>
          </Col>

          <Col xs={12} md={6} lg={4}>
            <h6 className="text-white">Hubungi Kami</h6>
            <button
              type="button"
              className="btn btn-link text-white p-0 text-start"
              onClick={handlePhoneClick}
            >
              <FaPhoneAlt className="me-2" /> {contact.phone || "-"}
            </button>
            <button
              type="button"
              className="btn btn-link text-white p-0 text-start"
              onClick={handleEmailClick}
            >
              <FaEnvelope className="me-2" /> {contact.email || "-"}
            </button>
            <button
              type="button"
              className="btn btn-link text-white p-0 text-start"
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

export default React.memo(LandingFooter);
