# BACKLOG STATUS — Page Layout & Visual Consistency

**Objective:** application-wide page layout and visual consistency across all 9 route groups (~51 pages).
**Branch:** `rollback/2026-11-02`
**Last updated:** 2026-12-05

---

## Coverage Summary

| Group | Pages | Audited | Fixed | Status |
|-------|-------|---------|-------|--------|
| 1. Global / Public | 17 | Yes | 1 (Notification) | PARTIAL — public pages largely fine; visual pass pending |
| 2. Auth / Dashboard | 1 | Yes | 0 (dead code removed from scope) | DONE (no defects) |
| 3. Anggota | 6 | Yes | 1 (ResignationCheck) | PARTIAL — visual pass pending |
| 4. Simpanan | 3 | Yes | 0 | AUDITED — no layout defects |
| 5. Tabungan | 5 | Yes | 2 (DetailTabungan, FormPengajuanTabungan) | PARTIAL |
| 6. Program / Pinjaman / Arisan | 7 | Yes | 2 (PinjamanReport, ArisanPage) | PARTIAL |
| 7. Jual Beli | 3 | Yes | 1 (Pelunasan) | PARTIAL |
| 8. Investasi | 5 | Yes | 0 (intentional widths confirmed) | AUDITED |
| 9. Training | 5 | Yes | 1 (DetailMateri error state) | PARTIAL |

---

## Defects Fixed (this batch)

| Page | Defect | Fix |
|------|--------|-----|
| `.page-wrapper` / `.page-scroll-content` | Flex children could not shrink below content width → horizontal overflow risk | Added `min-width: 0` (`utilities.css`) |
| ArisanPage | Content capped at `xl=10 / lg=11` (83% / 92% wide, left-aligned dead space) | Full-width `Col xs=12` |
| DetailTabungan | `maxWidth: 900` wrapper narrowed main content on desktop | Removed wrapper |
| NotificationPage | `<Row>` had no Bootstrap container ancestor → negative gutter margins (~24px overflow) | Wrapped in `Container fluid` |
| PinjamanReport | `<Card>` was a direct child of `<Row>` (invalid grid usage, gutter ignored) | Replaced single-card `Row` with `div` |
| ResignationCheckPage | Fixed-width Bootstrap `Container` as page wrapper | `div` + `margin-inline: auto` on 900px card |
| PelunasanPage | Loading / empty states inside fixed `Container` | Plain `div` |
| DetailMateri | Error state inside fixed `Container` | `Container fluid` |
| FormPengajuanTabungan | Loading state inside fixed `Container` | `Container fluid` |

### Confirmed intentional (left unchanged)
- `LoginPage` — `Container fluid="lg"` auth layout
- `SetoranTabungan` — `Col lg=10 xl=9` payment form
- `FormPendanaanSyariah` — `Col xl=10` investment form
- `Evaluasi` — `Col lg=8 xl=7` celebration/result card
- `BillingPage` — custom CSS grid (`minmax(0,1fr) 340px`)

---

## Commits

| Commit | Description |
|--------|-------------|
| `1f5bd38` | fix(layout): allow page wrappers to shrink (`min-width: 0`) |
| `14fbb4a` | fix(layout): remove constrained containers and grid wrappers (5 pages) |
| `4b9d7a5` | fix(layout): full-width loading and error states (3 pages) |

---

## Verification

| Check | Command | Result |
|-------|---------|--------|
| Lint | `npm run lint` | 0 errors; 457 warnings (baseline 458) |
| Build | `npm run build` | Clean; PWA precache 148 entries |
| Tests | `npm run test:ci` | 32 files, 152 tests PASS |
| Secret scan (staged) | `gitleaks protect --staged` | No leaks found |
| npm audit | `npm audit --audit-level=high` | 0 high/critical; 9 moderate pre-existing |

### Browser verification (Playwright) — DONE
- Probe: `e2e/layout-probe.mjs` (Chromium, `channel: chrome`), run against the Vite dev server on `http://localhost:5000` (no backend; data pages render empty/error states, shell + wrappers still lay out).
- Viewports: **375×812** (mobile) and **1440×900** (desktop).
- Result: **14/14 checks pass — 0 horizontal overflow, 0 errors.**
  - `.page-wrapper` measures 1430px inside a 1440px viewport and 365px inside a 375px viewport (10px difference = scrollbar) → content reaches parent edges with consistent padding.
  - `documentElement.scrollWidth − clientWidth` ≤ 0 on every page/viewport (no horizontal scrollbar).
- Pages verified: `arisanPage`, `detailTabungan`, `notificationPage`, `resignationCheck`, `pelunasanPage`, `detailMateri`, `formPengajuanTabungan`.
- Screenshots: `e2e/screenshots/layout-probe/{mobile-375,desktop-1440}__*.png` (14 files).
- Note: `PinjamanReport.jsx` is **not imported by any route** (dead code, like `WelcomeGreeting`); its fix is harmless cleanup but cannot be browser-verified. A route-wired equivalent would need wiring first.
- Not covered here: dropdown-portal and submission-interaction checks require the backend API (`localhost:3000`) and an authenticated fixture; tracked as outstanding.

---

## Outstanding Work

1. Authenticated dropdown-portal + submission-interaction checks — require backend API (`localhost:3000`) and an authenticated fixture (not available in this environment).
2. Deep visual pass on remaining pages: typography, colours, spacing, borders, radius, buttons, reusable visual elements — GROUP 1 (public), GROUP 4 (simpanan), GROUP 8 (investasi), GROUP 9 (training).
3. Standardise breadcrumb / back button / top bar / cards / tables / forms / dialogs across route groups where inconsistent.
