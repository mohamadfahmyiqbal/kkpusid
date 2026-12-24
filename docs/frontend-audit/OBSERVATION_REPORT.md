# Frontend quality observation report

## Executive summary

This is a **partial, static-only audit**, not a production-readiness assessment. The current Node 25.1.0 does not satisfy the project's Node `>=18 <23` engine; npm 11.21.2 satisfies `>=9`. No supported runtime, authorized disposable backend or test identity was established. Consequently, no project scripts, browser flows, screenshots, viewport measurements, console/network captures or performance measurements were run. Evidence and conditions appear in [FINDINGS_REGISTER.md](FINDINGS_REGISTER.md); gaps and regression scenarios are in [TEST_COVERAGE.md](TEST_COVERAGE.md).

Fifteen root-cause findings are registered: BUG 6, STABILITY 4, ENVIRONMENT 2, RESPONSIVE 1, ACCESSIBILITY 1, UI/UX 1. Priority: P1 3, P2 12. Status: CONFIRMED 9, SUSPECTED 6. CONFIRMED refers to the documented static code condition or observed environment, not a browser reproduction. The user reports unsupported browsers and iOS; exact combinations and causes remain unverified. No P0 or P3 findings were established in the inspected scope.

## Technology and environment

React 18, React Router 7, Vite 8, JavaScript/JSX, Bootstrap/react-bootstrap, shared CSS, Axios, Socket.IO, XState, Vitest/jsdom and Playwright are declared in `package.json:5-32,98-117`. CSS includes `src/App.css`, layout styles and feature styling. `src/index.jsx` mounts the app and registers a service worker; `src/App.jsx` composes theme/profile providers, error boundary, toast and socket setup. Routing is lazy-loaded by page key. `src/routes/EncryptedPage.jsx` chooses protected layouts; the client-side gate is not evidence of server authorization.

`package.json:34-57` defines dev, build, test, lint, formatting and E2E commands. Build writes artifacts; format and lint:fix modify files; E2E creates records and executes approval/payment flows. None were run. `README.md:1-12` still describes Create React App, whereas scripts run Vite. The installed Vite requires Node `^20.19.0 || >=22.12.0` (`node_modules/vite/package.json:178-180`), so a candidate within both that and the root requirement is 20.19+ within Node 20, or 22.12+ within Node 22. This is not proof that all installed dependencies support that candidate; inspect their complete engine intersection before adopting it. Any isolated runtime provisioning requires approval; do not change global tools, dependencies, package metadata or lockfiles.

## Route and feature inventory

The browser router accepts `/` and `/:token` (`src/routes/RouterConfig.jsx:6-35`); `EncryptedPage` decodes the page key and resolves registered routes (`src/routes/EncryptedPage.jsx`). Route families in `src/routes/pages/`: public splash, landing, login, account registration, password recovery, privacy and terms; protected membership/registration, profile, notifications, billing/receipts, savings and withdrawals, target savings, loans/programs, arisan, trading, investment and training. The consolidated workflow lists representative pages in `playwright.config.mjs:14-87`; inclusion there does not establish that the current page loads or the workflow succeeds.

`src/components/layout/` holds header/sidebar, profile and transaction contexts; `src/components/ui/` includes shared table, pagination, image, loading and dialog components. Authentication commonly uses `localStorage.token`; alternate clients read `authToken`. Profile and transaction state use React contexts, and feature-level state also exists. API integrations include multiple Axios clients, services and sockets; see findings for inconsistencies. Registration helpers and components implement validation; this audit does not establish complete form behavior or business rules.

## Responsive, UX and accessibility assessment

Only representative source was inspected. The viewport meta tag exists (`index.html:8`); `LayoutGlobal` includes a skip link and main target (`src/components/layout/components/LayoutGlobal.jsx:105-109,150-155`); the shared data table has a responsive wrapper and keyboard handling (`src/components/ui/DataTable.jsx:13-18,43-51`). These are positive patterns, not proof of accessibility. Sidebar keyboard exposure and pagination reflow are documented findings. All eight requested widths, touch targets, clipping, mobile keyboard, dialogs, screen readers, contrast and zoom remain untested. Preserve branding and use existing components; avoid redesign until actual failures demand it.

## Browser and iOS compatibility

The user reports that several browsers and iOS are not supported; this is a reported issue, not a verified diagnosis. The current Playwright project uses mobile-sized Chrome, not iOS Safari or WebKit (`playwright.config.mjs:111-140`). A Chromium iPhone-sized viewport is not evidence of iOS compatibility. Static inspection found conditional notification, camera, PDF, clipboard, installation and mobile viewport risks, plus a no-op training download. See F09–F15. `package.json:86-96` declares Browserslist, but no explicit build target is present in `vite.config.js:67-106`; neither establishes actual compatibility with a particular browser. Define minimum versions, inspect the generated build and test real devices before claiming support. Physical iOS Safari and Home Screen mode, desktop Safari/Firefox/Chromium and Android require verification; WebKit emulation does not replace real iOS hardware.

## Performance and maintainability

No measured performance bottleneck or load baseline exists. Object URL lifecycle is a conditional stability concern, not a measured leak rate. Shared authentication conventions and current documentation drift merit localized attention; do not undertake broad migration or speculative optimization. Historical reports, screenshots and plans in the repository were not treated as current observations; for example the historical training-navigation plan describes an issue whose four references now use the registered `trainingPage` key.

## Blockers and final assessment

A supported isolated runtime and expressly authorized disposable API/data are prerequisites to reliable dynamic observation. Playwright's active workflow can create accounts, approvals and payment records; existing artifacts may contain sensitive data. See coverage report for safety and scope. Current evidence is insufficient to declare the application stable, responsive, accessible or production-ready. The roadmap is a proposal only; implementation must not begin without explicit approval.
