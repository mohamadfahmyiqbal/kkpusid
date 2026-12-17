/**
 * Shared scroll utility for LandingPage.
 * Accounts for fixed navbar height so section titles aren't hidden.
 */
const NAVBAR_OFFSET = 72;

export function scrollToSection(sectionId) {
  const element = document.getElementById(sectionId);
  if (!element) return;

  const y = element.getBoundingClientRect().top + window.scrollY - NAVBAR_OFFSET;
  window.scrollTo({ top: y, behavior: "smooth" });
}

export function scrollToTop() {
  window.scrollTo({ top: 0, behavior: "smooth" });
}