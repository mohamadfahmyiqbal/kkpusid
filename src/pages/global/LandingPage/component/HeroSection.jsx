import React from 'react';
import { useState, useRef, useEffect } from "react";
import { Container, Row, Col, Button } from "react-bootstrap";
import { FaCheckCircle, FaShieldAlt, FaHandshake } from "react-icons/fa";
import masjidWebp from "/assets/images/masjid.webp";
import masjidPng from "/assets/images/masjid-800.png";
import { scrollToSection } from "../hooks/useScroll";

const ICONS = {
  FaCheckCircle,
  FaShieldAlt,
  FaHandshake,
};

const DEFAULT_FEATURES = [
  { icon: "FaCheckCircle", text: "Sesuai Syariah" },
  { icon: "FaShieldAlt", text: "Aman & Terpercaya" },
  { icon: "FaHandshake", text: "Berkah & Bermanfaat" },
];

const DEFAULT_BUTTONS = [
  { label: "Lihat Layanan", action: "layanan", variant: "main" },
  { label: "Tentang Kami", action: "tentang", variant: "outline" },
];

const HeroSection = ({ hero = null }) => {
  const [imageLoaded, setImageLoaded] = useState(false);
  const imgRef = useRef(null);

  useEffect(() => {
    if (!imgRef.current) return;
    const img = imgRef.current;
    if (img.complete) {
      setImageLoaded(true);
      return;
    }
    img.onload = () => setImageLoaded(true);
  }, []);

  const badge = hero?.badge || "Koperasi & Layanan Pembiayaan Usaha Syariah";
  const title = hero?.title || "Paguyuban Usaha Sukses";
  const subtitle = hero?.subtitle || "Kekal & Berkah";
  const description =
    hero?.description ||
    "Jadikan transaksi usaha Anda sesuai syariat Islam, demi keberkahan dunia dan akhirat.";

  const buttons =
    hero?.buttons && hero.buttons.length > 0 ? hero.buttons : DEFAULT_BUTTONS;

  const features =
    hero?.features && hero.features.length > 0 ? hero.features : DEFAULT_FEATURES;

  return (
    <section className="pbs-hero" id="beranda">
      <Container>
        <Row className="align-items-center gy-5">
          <Col xs={{ span: 12, order: 2 }} lg={{ span: 6, order: 1 }}>
            <span className="pbs-badge">{badge}</span>

            <h1 className="pbs-title mt-4">
              {title}
              <br />
              {subtitle}
            </h1>

            <p className="pbs-desc mt-3">{description}</p>

            <div className="d-flex gap-3 mt-4 flex-wrap">
              {buttons.map((btn, idx) => (
                <Button
                  key={idx}
                  className={`pbs-btn-${btn.variant || "main"} rounded-pill px-4`}
                  onClick={() => btn.action && scrollToSection(btn.action)}
                >
                  {btn.label}
                </Button>
              ))}
            </div>

            <Row className="mt-5 g-4">
              {features.map((feat, idx) => {
                const Icon = ICONS[feat.icon] || FaCheckCircle;
                return (
                  <Col xs={12} sm={4} key={idx}>
                    <div className="pbs-feature">
                      <Icon />
                      <span>{feat.text}</span>
                    </div>
                  </Col>
                );
              })}
            </Row>
          </Col>

          <Col
            xs={{ span: 12, order: 1 }}
            lg={{ span: 6, order: 2 }}
            className="text-center text-lg-end d-none d-lg-block"
          >
            <div className="pbs-hero-img-wrapper">
              <picture>
                <source srcSet={masjidWebp} type="image/webp" />
                <img
                  ref={imgRef}
                  src={masjidPng}
                  alt="Masjid Paguyuban Usaha Sukses"
                  className={`pbs-hero-img ${imageLoaded ? "is-loaded" : ""}`}
                  width="600"
                  height="500"
                  decoding="async"
                />
              </picture>
            </div>
          </Col>
        </Row>
      </Container>
    </section>
  );
};

export default HeroSection;