# Changelog

All notable released changes are documented here. Format follows [Keep a Changelog](https://keepachangelog.com/) and [Semantic Versioning](https://semver.org/).

## Unreleased

### Fixed

- **Page layout width/overflow** — removed unintended half-width containers and grid wrappers that narrowed authenticated pages on desktop, and prevented horizontal overflow in the notification grid. `.page-wrapper` / `.page-scroll-content` now allow flex children to shrink (`min-width: 0`); `ArisanPage`, `DetailTabungan`, `NotificationPage`, `PinjamanReport`, and `ResignationCheckPage` now span the intended width; loading/error states (`PelunasanPage`, `DetailMateri`, `FormPengajuanTabungan`) render full-width instead of inside fixed Bootstrap containers.
- Validasi pada tahap 8 (Ringkasan Permohonan) sebelum tombol "Kirim Sekarang" diaktifkan — tombol kini hanya aktif setelah commitment dicentang **dan** seluruh tahap 1–7 valid.
- **react-select dropdown clipping** — added `menuPortalTarget={document.body}` and `menuPosition="fixed"` to all 9 `react-select` instances that render inside Bootstrap Modals or multi-step form containers (`TabPribadiAlamat`, `Step1PersonalData`, `Step2Account`, `PinjamanReport`). Menus now render above overlay backdrop instead of clipping behind it.
- **Cascading region label persistence** — `TabPribadiAlamat` onChange handlers now also persist `province_name`, `city_name`, `district_name`, and `subdistrict_name` alongside their ID fields; downstream cascade resets include the name fields.
- **Duplicate profile form submission** — `AccountPage` now uses a `submittingRef` guard so concurrent clicks on "Save" fire only one API request; the guard resets on success or failure to allow retry.

### Added

- Regression test `AccountPage.submit.test.jsx` — verifies submission guard suppresses concurrent submits and permits retry after failure.
- Regression test `TabPribadiAlamat.dropdown.test.jsx` — verifies portal rendering is configured and that province selection clears and labels dependent cascade fields correctly.

## [0.1.0] - YYYY-MM-DD

### Added

- Initial project documentation baseline.

## Release categories

Use only sections with changes: `Added`, `Changed`, `Deprecated`, `Removed`, `Fixed`, `Security`, `Performance`, `Database`, `API`, `Documentation`.

## Versioning policy

- **MAJOR:** incompatible public API, data, or product behaviour.
- **MINOR:** backward-compatible feature.
- **PATCH:** backward-compatible fix, security patch, or documentation correction.

Record development-only work in `10_DEV_LOG.md`; promote it here when released or when this project’s release policy requires versioning.
