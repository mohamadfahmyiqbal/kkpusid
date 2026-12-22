import React from 'react';
import { useMemo } from "react";
import { useNavigate } from "react-router-dom";
import {
  FaArrowLeft,
  FaUserPlus,
  FaBell,
  FaFileInvoiceDollar,
  FaUserCog,
  FaPiggyBank,
  FaHandHoldingUsd,
  FaExchangeAlt,
  FaFileSignature,
  FaChartLine,
  FaGraduationCap,
  FaHome,
  FaQuestionCircle,
  FaUsers,
  FaClipboardList,
  FaCheckCircle,
} from "react-icons/fa";
import { MdShoppingCart } from "react-icons/md";
import "./PageHeader.css";

/** Map of icon name strings → React components */
const ICON_MAP = {
  FaUserPlus,
  FaBell,
  FaFileInvoiceDollar,
  FaUserCog,
  FaPiggyBank,
  FaHandHoldingUsd,
  FaExchangeAlt,
  FaFileSignature,
  FaChartLine,
  FaGraduationCap,
  FaHome,
  FaUsers,
  FaClipboardList,
  FaCheckCircle,
  MdShoppingCart,
};

/**
 * Resolve icon prop: if it's a string, look up in ICON_MAP;
 * if it's already a React element, use it directly.
 */
const resolveIcon = (icon, size = 18) => {
  if (!icon) return null;
  if (React.isValidElement(icon)) return icon;
  if (typeof icon === "string") {
    const Component = ICON_MAP[icon];
    if (Component) return <Component size={size} aria-hidden="true" />;
    console.warn(`[PageTitle] Unknown icon name: "${icon}"`);
    return <FaQuestionCircle size={size} aria-hidden="true" />;
  }
  return null;
};

const BackButton = ({ onClick }) => (
  <button
    type="button"
    className="app-page-header__back"
    onClick={onClick}
    aria-label="Kembali"
  >
    <FaArrowLeft size={15} aria-hidden="true" />
  </button>
);

const Breadcrumbs = ({ breadcrumbs, onNavigate }) => (
  <nav aria-label="breadcrumb" className="app-page-header__crumbs">
    <ol>
      {breadcrumbs.map((crumb, index) => {
        const isCurrent = index === breadcrumbs.length - 1;
        const isLink = !isCurrent && Boolean(crumb.path);
        return (
          <li
            key={`${crumb.label}-${index}`}
            className={`app-page-header__crumb${isCurrent ? " is-current" : ""}`}
            aria-current={isCurrent ? "page" : undefined}
          >
            {isLink ? (
              <button
                type="button"
                className="app-page-header__crumb-link"
                onClick={() => onNavigate(crumb.path)}
              >
                {crumb.label}
              </button>
            ) : (
              <span className="app-page-header__crumb-text">{crumb.label}</span>
            )}
          </li>
        );
      })}
    </ol>
  </nav>
);

const PageTitle = ({
  title,
  subtitle,
  icon,
  showBackButton = true,
  customBackAction,
  className = "",
  breadcrumbs = [],
  breadcrumbsOnly = false,
  ...rest
}) => {
  const navigate = useNavigate();

  const handleBack = () => {
    if (customBackAction) {
      customBackAction();
    } else {
      navigate(-1);
    }
  };

  const resolvedIcon = useMemo(() => resolveIcon(icon), [icon]);
  const hasCrumbs = breadcrumbs.length > 0;

  const headerClass = [
    "page-header",
    "app-page-header",
    breadcrumbsOnly ? "app-page-header--crumbs-only" : "",
    className,
  ]
    .filter(Boolean)
    .join(" ");

  if (breadcrumbsOnly) {
    return (
      <div className={headerClass} {...rest}>
        <div className="app-page-header__row">
          {showBackButton && <BackButton onClick={handleBack} />}
          {hasCrumbs ? (
            <Breadcrumbs breadcrumbs={breadcrumbs} onNavigate={navigate} />
          ) : (
            <span className="app-page-header__eyebrow">{title}</span>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className={headerClass} {...rest}>
      {hasCrumbs && (
        <Breadcrumbs breadcrumbs={breadcrumbs} onNavigate={navigate} />
      )}

      <div className="app-page-header__row">
        {showBackButton && <BackButton onClick={handleBack} />}

        {resolvedIcon && (
          <span className="app-page-header__icon" aria-hidden="true">
            {resolvedIcon}
          </span>
        )}

        <div className="app-page-header__text">
          <h1 className="app-page-header__title">{title}</h1>
          {subtitle && (
            <p className="app-page-header__subtitle">{subtitle}</p>
          )}
        </div>

        <div className="app-page-header__actions" />
      </div>
    </div>
  );
};

export default PageTitle;
