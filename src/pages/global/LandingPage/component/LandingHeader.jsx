import React, { useState, useEffect, useCallback } from "react";
import { Container, Navbar, Nav, Button } from "react-bootstrap";
import { jwtEncode } from "../../../../utils/helpers";
import { scrollToSection, scrollToTop } from "../hooks/useScroll";

const NAV_ITEMS = [
  { label: "Beranda", target: "beranda", top: true },
  { label: "Layanan", target: "layanan" },
  { label: "Tentang Kami", target: "tentang" },
  { label: "Cara Kerja", target: "cara-kerja" },
  { label: "Artikel", target: "artikel" },
  { label: "Kontak", target: "kontak" },
];

const LandingHeader = () => {
  const [activeSection, setActiveSection] = useState("beranda");

  // Track which section is in view to highlight the active nav link.
  useEffect(() => {
    const sections = NAV_ITEMS.map((item) =>
      document.getElementById(item.target),
    ).filter(Boolean);

    if (sections.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            setActiveSection(entry.target.id);
          }
        });
      },
      { rootMargin: "-40% 0px -55% 0px", threshold: 0 },
    );

    sections.forEach((section) => observer.observe(section));
    return () => observer.disconnect();
  }, []);

  const handleNavClick = useCallback((e, item) => {
    e.preventDefault();
    if (item.top) {
      scrollToTop();
    } else {
      scrollToSection(item.target);
    }
  }, []);

  const handleRegister = () => {
    window.location.href = "/" + jwtEncode({ page: "accountRegisterPage" });
  };

  const handleLogin = () => {
    window.location.href = "/" + jwtEncode({ page: "authLogin" });
  };

  const [expanded, setExpanded] = useState(false);

  const handleToggle = () => setExpanded((prev) => !prev);
  const handleCollapse = () => setExpanded(false);

  return (
    <Navbar
      expand="lg"
      fixed="top"
      variant="dark"
      className="pbs-navbar py-2"
      expanded={expanded}
      onToggle={handleToggle}
    >
      <Container fluid className="px-3 px-md-5">
        <Navbar.Brand
          className="text-white d-flex align-items-center gap-2"
          href="#"
          onClick={(e) => {
            e.preventDefault();
            scrollToTop();
            handleCollapse();
          }}
          style={{ fontSize: "14px" }}
        >
          <img
            src="/assets/icons/PUSlogo.png"
            alt="PUS Logo"
            style={{ height: "30px", width: "auto" }}
          />
          <div style={{ lineHeight: "1.1", fontWeight: "700" }}>
            Paguyuban Usaha
            <br />
            <span
              style={{
                fontSize: "10px",
                fontWeight: "600",
                color: "#00c6a7",
                textTransform: "uppercase",
                letterSpacing: "0.5px",
              }}
            >
              Sukses
            </span>
          </div>
        </Navbar.Brand>

        <Navbar.Toggle aria-controls="landing-navbar-nav" />
        <Navbar.Collapse id="landing-navbar-nav">
          <Nav className="mx-auto gap-2">
            {NAV_ITEMS.map((item) => (
              <Nav.Link
                key={item.target}
                className={`text-white${activeSection === item.target ? " is-active" : ""}`}
                href={item.top ? "#" : `#${item.target}`}
                onClick={(e) => {
                  handleNavClick(e, item);
                  handleCollapse();
                }}
                style={{ fontSize: "13px", fontWeight: "500" }}
              >
                {item.label}
              </Nav.Link>
            ))}
          </Nav>

          <Button
            variant="light"
            className="rounded-pill px-3 me-2"
            onClick={handleRegister}
            style={{ fontSize: "12.5px", fontWeight: "600", padding: "5px 14px" }}
          >
            Daftar Sekarang
          </Button>
          <Button
            variant="outline-light"
            className="rounded-pill px-3"
            onClick={handleLogin}
            style={{ fontSize: "12.5px", fontWeight: "600", padding: "5px 14px" }}
          >
            Login
          </Button>
        </Navbar.Collapse>
      </Container>
    </Navbar>
  );
};

export default React.memo(LandingHeader);