import React from 'react';
import { useCallback, lazy, Suspense } from "react";
import { useProfile } from "../contexts";
import { useTheme } from "../../../contexts/ThemeContext";
import { useKeyboardShortcuts } from "../../../hooks/useKeyboardShortcuts";
import { useNavigate, useLocation } from "react-router-dom";
import { useLayoutState } from "../../../hooks/useLayoutState";
import { usePageConfig } from "../../../hooks/usePageConfig";

import Header from "./Header";
import Sidebar from "./Sidebar";
import Footer from "./Footer";
import EnhancedErrorBoundary from "../../ui/EnhancedErrorBoundary";
import { DashboardSkeleton } from "../../ui/AdvancedSkeleton";
import PageTitle from "./PageTitle";
import { CSS_CLASSES, ACCESSIBILITY_LABELS } from "../../../constants/layout";
import { jwtEncode } from "../../../utils/helpers";

// Lazy load NotificationPrompt untuk mengurangi bundle size initial
const NotificationPrompt = lazy(() => import("../../ui/NotificationPrompt"));

// Extracted Component for cleaner code
const UnauthorizedState = ({ error, isTransitioning, handleLogout, retryProfile }) => (
  <div className="py-5 text-center">
    <div className="error-access-card animate-error-shake">
      <div className="error-icon-wrapper mb-3">
        <i className="fa fa-exclamation-triangle text-danger fa-3x animate-pulse"></i>
      </div>
      <h4 className="text-danger mb-3">Akses Terbatas</h4>
      <p className="text-muted mb-4">
        {error || "Sesi Anda telah berakhir. Silakan login kembali."}
      </p>
      {error && sessionStorage.getItem("token") && (
        <button className="btn btn-outline-primary w-100" onClick={retryProfile}>
          Coba Lagi
        </button>
      )}
      <button
        className="btn btn-primary w-100 mt-3 fw-bold btn-hover-lift"
        onClick={handleLogout}
        disabled={isTransitioning}
      >
        {isTransitioning ? (
          <>
            <span
              className="spinner-border spinner-border-sm me-2"
              role="status"
              aria-hidden="true"
            ></span>
            Memproses...
          </>
        ) : (
          "Kembali ke Beranda"
        )}
      </button>
    </div>
  </div>
);

const LayoutGlobal = ({ children, pageName: propPageName, title }) => {
  const navigate = useNavigate();
  const location = useLocation();
  const { userData, loading, error, logout, retryProfile } = useProfile();

  const { dataTheme } = useTheme();

  const {
    isSidebarOpen,
    isDesktop,
    isTransitioning,
    handleToggleSidebar,
    handleCloseSidebar,
  } = useLayoutState();

  const { pageConfig, showPageNavigation } = usePageConfig(propPageName, title);

  const effectiveSidebarOpen = isDesktop || isSidebarOpen;

  const wrapperClass = `dashboard-layout-shell fix-header card-no-border${
    effectiveSidebarOpen ? " show-sidebar fix-sidebar" : ""
  }${isTransitioning ? " sidebar-transitioning" : ""}`;

  const memberId =
    userData?.member_id || userData?.registration_id || userData?.id;

  // Handlers
  const handleLogout = useCallback(() => {
    logout();
    navigate("/", { replace: true });
  }, [logout, navigate]);

  const handleBack = useCallback(() => {
    try {
      if (window.history.length > 1 && location.key !== "default") {
        navigate(-1);
      } else {
        navigate(`/${jwtEncode({ page: "dashboard" })}`);
      }
    } catch (err) {
      console.error("Navigation error:", err);
      navigate(`/${jwtEncode({ page: "dashboard" })}`);
    }
  }, [location.key, navigate]);

  // Keyboard shortcuts
  useKeyboardShortcuts({
    onToggleSidebar: handleToggleSidebar,
    onLogout: handleLogout,
  });

  return (
    <div id="main-wrapper" className={wrapperClass}>
      <a href="#main-content" className="skip-link">
        Lewati ke konten utama
      </a>
      <Header
        user={userData}
        logout={handleLogout}
        handleToggleSidebar={handleToggleSidebar}
        isSidebarShown={isSidebarOpen}
        isDesktop={isDesktop}
      />

      <Sidebar
        user={userData}
        onNavigate={handleCloseSidebar}
        onClose={handleCloseSidebar}
        isDesktop={isDesktop}
        isSidebarOpen={isSidebarOpen}
      />

      {/* Backdrop Mobile */}
      {!isDesktop && isSidebarOpen && (
        <div
          className={`${CSS_CLASSES.SIDEBAR_BACKDROP} ${CSS_CLASSES.SIDEBAR_OPEN} ${isTransitioning ? "backdrop-transitioning" : ""}`}
          onClick={handleCloseSidebar}
          aria-label={ACCESSIBILITY_LABELS.SIDEBAR_BACKDROP}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              handleCloseSidebar();
            }
          }}
        />
      )}

      <div
        className="page-wrapper dashboard-page-wrapper d-flex flex-column"
        style={{
          paddingTop: isDesktop
            ? "calc(var(--topbar-height, 64px) + var(--app-nav-height, 48px) + env(safe-area-inset-top, 0px))"
            : "calc(var(--topbar-height, 56px) + env(safe-area-inset-top, 0px))",
          marginLeft: "0px",
          transition: "padding-top 0.3s ease",
        }}
      >
        <main
          id="main-content"
          className={`container-fluid flex-grow-1 dashboard-main-content fade-in px-2 px-md-3 ${isTransitioning ? "page-transitioning" : ""}`}
          data-theme={dataTheme}
          tabIndex={-1}
          aria-label={ACCESSIBILITY_LABELS.MAIN_CONTENT}
        >
          {showPageNavigation && (
            <PageTitle
              title={pageConfig.title}
              subtitle={pageConfig.subtitle}
              icon={pageConfig.icon}
              breadcrumbs={pageConfig.breadcrumbs}
              breadcrumbsOnly={pageConfig.breadcrumbsOnly}
              customBackAction={handleBack}
              aria-label={ACCESSIBILITY_LABELS.PAGE_NAVIGATION}
            />
          )}

          {loading ? (
            <DashboardSkeleton />
          ) : error || !userData ? (
            <UnauthorizedState 
              error={error} 
              isTransitioning={isTransitioning} 
              handleLogout={handleLogout} 
              retryProfile={retryProfile}
            />
          ) : (
            <EnhancedErrorBoundary>
              {children}
              <Suspense fallback={null}>
                <NotificationPrompt memberId={memberId} />
              </Suspense>
            </EnhancedErrorBoundary>
          )}
        </main>
        <Footer />
      </div>
    </div>
  );
};

export default React.memo(LayoutGlobal);
