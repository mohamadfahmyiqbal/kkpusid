import React from 'react';
import { useState, useEffect, Suspense, lazy } from "react";
import LandingHeader from "./component/LandingHeader";
import HeroSection from "./component/HeroSection";
import SectionErrorBoundary from "./component/SectionErrorBoundary";
import api from "../../../utils/api/common";
import "./LandingPage.css";

const ServicesSection = lazy(() => import("./component/ServicesSection"));
const StatsSection = lazy(() => import("./component/StatsSection"));
const AboutUsSection = lazy(() => import("./component/AboutUsSection"));
const HowItWorksSection = lazy(() => import("./component/HowItWorksSection"));
const ArticleSection = lazy(() => import("./component/ArticleSection"));
const CallToActionSection = lazy(() => import("./component/CallToActionSection"));
const LandingFooter = lazy(() => import("./component/LandingFooter"));

export default function LandingPage() {
  const [services, setServices] = useState([]);
  const [stats, setStats] = useState(null);
  const [about, setAbout] = useState(null);
  const [contact, setContact] = useState(null);
  const [hero, setHero] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const controller = new AbortController();

    const load = async () => {
      try {
        const [
          servicesRes,
          statsRes,
          aboutRes,
          contactRes,
          contentRes,
        ] = await Promise.all([
          api.get("/landing/services", { signal: controller.signal }),
          api.get("/landing/stats", { signal: controller.signal }),
          api.get("/landing/about", { signal: controller.signal }),
          api.get("/landing/contact", { signal: controller.signal }),
          api.get("/landing/content", { signal: controller.signal }),
        ]);

        setServices(
          Array.isArray(servicesRes?.data?.data)
            ? servicesRes.data.data
            : []
        );
        setStats(statsRes?.data?.data || null);
        setAbout(aboutRes?.data?.data || null);
        setContact(contactRes?.data?.data || null);
        setHero(contentRes?.data?.data?.hero || null);
      } catch (err) {
        if (err.name === "CanceledError" || err.name === "AbortError") return;
        console.error("Error fetching landing data:", err);
        setServices([
          {
            id: 1,
            title: "Pinjaman Lunak",
            description: "Pembiayaan sesuai syariah.",
            icon: "FaHandHoldingUsd",
            color: "#2F80ED",
          },
          {
            id: 2,
            title: "Pelatihan Usaha",
            description: "Tingkatkan kapasitas bisnis.",
            icon: "FaChalkboardTeacher",
            color: "#00B894",
          },
        ]);
        setStats({
          active_members: 1250,
          financed_businesses: 850,
          satisfaction_rate: 98,
          cities: 25,
        });
        setAbout({
          title: "Membangun Ekonomi Umat",
          description:
            "Paguyuban Usaha Sukses hadir sebagai wadah koperasi modern.",
          vision: "Menjadi koperasi syariah terpercaya.",
          mission: "Memberdayakan usaha anggota.",
        });
        setContact({
          phone: "0812-3456-7890",
          email: "info@pbs.co.id",
          address: "Jakarta",
        });
      } finally {
        setLoading(false);
      }
    };

    load();
    return () => controller.abort();
  }, []);

  return (
    <div className="pbs-page">
      <a href="#main-content" className="pbs-skip-link">
        Langsung ke konten utama
      </a>

      <LandingHeader />

      <main id="main-content">
        <HeroSection hero={hero} />

        {loading ? (
          <div className="text-center py-5 text-white-50">
            <div className="spinner-border text-light mb-3" role="status" aria-label="Memuat halaman">
              <span className="visually-hidden">Memuat...</span>
            </div>
            <p className="mb-0">Memuat data...</p>
          </div>
        ) : (
          <Suspense fallback={<div className="text-center py-5 text-white-50">Memuat bagian...</div>}>
            <SectionErrorBoundary>
              <ServicesSection services={services} />
            </SectionErrorBoundary>
            <SectionErrorBoundary>
              <StatsSection stats={stats} />
            </SectionErrorBoundary>
            <SectionErrorBoundary>
              <AboutUsSection about={about} />
            </SectionErrorBoundary>
            <SectionErrorBoundary>
              <HowItWorksSection />
            </SectionErrorBoundary>
            <SectionErrorBoundary>
              <ArticleSection />
            </SectionErrorBoundary>
            <SectionErrorBoundary>
              <CallToActionSection />
            </SectionErrorBoundary>
            <SectionErrorBoundary>
              <LandingFooter contact={contact} />
            </SectionErrorBoundary>
          </Suspense>
        )}
      </main>
    </div>
  );
}