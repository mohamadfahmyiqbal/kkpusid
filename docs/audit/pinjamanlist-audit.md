# Laporan Audit PinjamanList.jsx + Komponen (Multi-skill)

**Files:** `kkpusid/src/pages/pinjaman/PinjamanList.jsx`, `comp/pinjaman/table/TAnggotaPinjaman` (missing), `utils/UPinjaman.jsx`
**Branch:** `rollback/2026-11-02`
**Tanggal:** 2026-12-10
**Auditor:** OMP Trusted Coding Assistant (sub-agent per skill)

Skills: `ui-ux-pro-max`, `qa-senior-uiux-designer`, `impeccable`.

---

## 1. Audit — ui-ux-pro-max

### Hierarchy

- **Medium** `PinjamanList.jsx:109` — Page title `Pinjaman Lunak` (h3) mixed with breadcrumb row; no semantic sectioning (h1/h2).
- **High** `PinjamanList.jsx:106-117` — Title and breadcrumb on same row, breadcrumb uses placeholder `href="#"` (dead links).
- **Low** `PinjamanList.jsx:120-174` — Filter card and results card not visually grouped by heading; relies on emoji comments only.

### Layout

- **Medium** `PinjamanList.jsx:97-100` — Inline flex column style duplicates layout; `page-wrapper` has `overflowY: auto` while outer has minHeight, potential double scroll.
- **High** `PinjamanList.jsx:121` — `Card` rendered directly inside `Row` without `Col` wrapper → Bootstrap grid invalid (card not column).
- **Medium** `PinjamanList.jsx:177-197` — Results `Col xs={12}` ok but table container lacks horizontal scroll wrapper for wide tables.
- **Low** `PinjamanList.jsx:165` — Button `width: 100%` inline; inconsistent with grid; touch target ok (44px+).

### Typography

- **Low** `PinjamanList.jsx:109` — Title uses `text-themecolor` (raw theme class), no token; base font size unspecified.
- **Medium** `PinjamanList.jsx:127,138,149` — Labels `Start Date`, `End Date`, `Status` (English) in Indonesian UI; inconsistent copy.
- **Low** `PinjamanList.jsx:184` — Empty state `Tidak ada data pinjaman.` centered muted; ok but no icon/CTA.

### Color

- **Low** `PinjamanList.jsx:121,179` — `shadow-sm` cards; no semantic color tokens; raw bootstrap variants.
- **Medium** `PinjamanList.jsx:163` — `variant="primary"` button; ensure contrast 4.5:1 on theme primary.
- **Low** Status options `Aktif`/`Nonaktif` use text only; no color coding; accessibility relies on text (ok).

### Motion

- **Medium** `PinjamanList.jsx:58-66` — Loading state toggles instantly; no skeleton/spinner; text "Memuat data..." (line 182).
- **Low** No reduced-motion consideration; CSS animations not present in this file.
- **Low** `PinjamanList.jsx:82` — `handleSearch()` refresh after feedback; no loading indicator during refresh.

### Accessibility

- **None** `PinjamanList.jsx:126,137,148` — Form.Group has controlId, labels present (good).
- **High** `PinjamanList.jsx:128-133` — Date input no `aria-required` / validation messaging; errors only via toast (top-level), not near field.
- **Low** `PinjamanList.jsx:150-158` — Select has placeholder option `-- Pilih Status --`; ok but no empty-state guidance.
- **High** `PinjamanList.jsx:110-114` — Breadcrumb items are `href="#"` anchors; keyboard focusable but no real navigation; should be non-link or real routes.
- **Medium** `PinjamanList.jsx:181-186` — Loading/empty states lack `aria-live` region.
- **Low** `PinjamanList.jsx:20` — `user` state unused in render except passed to table; no guard for null user.
- **Medium** Touch targets: button width 100% height default ~38px (<44px).

### Responsive

- **Low** `PinjamanList.jsx:108` — `flex-column flex-md-row` responsive header; good.
- **Low** `PinjamanList.jsx:124` — Filter row `g-2` with `Col md={3}` x4; on small screens stacks (md breakpoint); okay but no xs sizing; button full width.
- **High** `PinjamanList.jsx:177` — Results card full width; table may overflow horizontally on mobile without scroll container.
- **Medium** Hardcoded date defaults `2024-01-01` / `2025-12-31` (lines 22-23) not responsive to "today"; UX edge case.

### Tokens

- **Medium** No design token usage; colors via Bootstrap theme (`text-themecolor`, `variant="primary"`), spacing via utility classes.
- **Low** Inline styles (`minHeight`, `display`, `flex`, `overflowY`, `width`) should be moved to CSS/tokens.

### UX Copy

- **Medium** Mixed Indonesian/English labels (Start Date/End Date vs Cari, Status).
- **Low** Toast messages generic; no retry affordance.
- **Low** Button label `Cari` (Search) ok.
- **Low** Empty state and loading copy in Indonesian; consistent.

### Edge Cases

- **Medium** `PinjamanList.jsx:53-56` — Validation only checks non-empty dates; no range validation (start <= end).
- **Low** `PinjamanList.jsx:61` — `res?.data` assumed array; fallback `[]` ok.
- **High** `PinjamanList.jsx:72-74` — `handleSearch` in deps; effect runs on every form change? Actually handleSearch recreated when form changes, causing effect re-run and auto-search on every keystroke-ish (date change triggers search). Could cause excessive requests.
- **Low** `PinjamanList.jsx:77-94` — feedback compares status; if status undefined, falls to info branch (ok).
- **Critical** `TAnggotaPinjaman` missing in checkout → runtime import failure; component unverified.
- **Medium** No pagination/virtualization for large data; table render all rows.

### Summary

Critical: missing TAnggotaPinjaman component. High: invalid Card-in-Row grid, dead breadcrumb links, no table horizontal scroll, field-level validation/errors, auto-search effect churn. Medium: mixed language copy, date defaults, loading feedback, touch target, token usage. Low: minor styling/empty states.

---

## 2. Audit — qa-senior-uiux-designer

### Ringkasan temuan

Critical 1, High 2, Medium 6, Low 6, Total 15.

### Critical

| Lokasi                | Isu                             | Bukti                                                                                                        | Dampak                                                  | Rekomendasi                                                              |
| --------------------- | ------------------------------- | ------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------- | ------------------------------------------------------------------------ |
| `PinjamanList.jsx:17` | Import komponen tabel tidak ada | `import TAnggotaPinjaman from "../../comp/pinjaman/table/TAnggotaPinjaman";` namun glob tidak menemukan file | Halaman gagal build/render; pengguna tidak melihat data | Pulihkan/replace komponen tabel atau hapus import + fallback empty state |

### High

| Lokasi                 | Isu                                     | Bukti                                                                                                | Dampak                                                | Rekomendasi                                              |
| ---------------------- | --------------------------------------- | ---------------------------------------------------------------------------------------------------- | ----------------------------------------------------- | -------------------------------------------------------- |
| `PinjamanList.jsx:101` | Tidak ada guard autentikasi di komponen | Render langsung layout tanpa cek session/role                                                        | Pengguna tidak terautentikasi dapat mengakses halaman | Tambahkan route guard / redirect ke login bila user null |
| `PinjamanList.jsx:31`  | Konversi tanggal salah arah             | `toISODate` memecah `str.split("-")` dan menyusun `yyyy-mm-dd`, tetapi input `type="date"` sudah ISO | Nilai tanggal bisa korup; filter salah                | Hapus `toISODate`; gunakan nilai native langsung         |

### Medium

| Lokasi                         | Isu                                 | Bukti                                                                  | Dampak                                       | Rekomendasi                                                |
| ------------------------------ | ----------------------------------- | ---------------------------------------------------------------------- | -------------------------------------------- | ---------------------------------------------------------- |
| `PinjamanList.jsx:51-56`       | Validasi hanya cek kekosongan       | `if (!startDate                                                        |                                              | !endDate)` tanpa urutan                                    | Query dengan rentang terbalik lolos | Tambahkan `startDate <= endDate` dan pesan error spesifik |
| `PinjamanList.jsx:72-74`       | Auto-search berulang                | `useEffect` bergantung `handleSearch` yang berubah saat `form` berubah | Request berulang, flicker, beban server      | Jalankan sekali saat mount atau debounce                   |
| `PinjamanList.jsx:77-94`       | `feedback` klasifikasi status lemah | inferensi dari `res`/`res.response`; `handleSearch()` tidak di-await   | Status salah, refresh race                   | Normalisasi response dan `await handleSearch()`            |
| `PinjamanList.jsx:126,137,148` | Label form tidak terhubung error    | `Form.Label` tanpa `required`/`aria-required`; error tidak terasosiasi | Screen reader tidak memberi konteks validasi | Tambah `aria-required`, `aria-invalid`, `aria-describedby` |
| `PinjamanList.jsx:181-185`     | State loading/empty tanpa ARIA      | `<div className="text-center py-4">Memuat data...</div>`               | Status tidak diumumkan ke AT                 | Tambah `role="status"`/`aria-live="polite"`                |
| `PinjamanList.jsx:124-170`     | Layout filter kaku                  | `Col md={3}` tetap; tombol `width:100%` semua breakpoint               | UX sempit di mobile                          | Gunakan responsive cols + tombol full-width hanya xs       |

### Low

| Lokasi                   | Isu                                 | Bukti                                                    | Dampak                             | Rekomendasi                              |
| ------------------------ | ----------------------------------- | -------------------------------------------------------- | ---------------------------------- | ---------------------------------------- |
| `PinjamanList.jsx:20`    | State `user` tidak dipakai          | `setUser` hanya diteruskan; tidak ada conditional render | Dead state, noise                  | Hapus atau gunakan untuk guard/audit     |
| `PinjamanList.jsx:29-35` | `toISODate` dead/incorrect          | Fungsi konversi tidak diperlukan untuk date input native | Kode membingungkan                 | Hapus fungsi                             |
| `PinjamanList.jsx:61`    | Payload non-array diam-diam dibuang | `Array.isArray(res?.data) ? res.data : []`               | Pengguna tidak tahu error          | Tampilkan toast/peringatan               |
| `PinjamanList.jsx:60`    | Kirim `form` utuh                   | `UPinjaman.getAnggotaPinjamanLunak(form)`                | Field tak terduga ke backend       | Allowlist payload                        |
| `PinjamanList.jsx:109`   | Judul vs breadcrumb tidak konsisten | `h3` "Pinjaman Lunak" vs breadcrumb "List"               | Kebingungan konteks                | Samakan label                            |
| `PinjamanList.jsx:155`   | Opsi status belum diverifikasi      | `Aktif/Nonaktif` hardcoded                               | Filter mungkin tidak match backend | Verifikasi nilai backend / gunakan token |

### Rekomendasi prioritas

1. Pulihkan komponen tabel yang hilang (Critical).
2. Tambahkan auth guard dan perbaiki konversi tanggal (High).
3. Stabilkan effect pencarian dan validasi rentang tanggal (Medium).
4. Lengkapi ARIA pada form dan state loading/empty (Medium).
5. Bersihkan dead state dan konsistensi label (Low).

---

## 3. Audit — impeccable

### Dead code / broken import

- **Critical** `PinjamanList.jsx:17` — imports `TAnggotaPinjaman` from `../../comp/pinjaman/table/TAnggotaPinjaman`, but file is absent; build/runtime import failure.
- **Medium** `PinjamanList.jsx:20` — `user` state set via `Header onUserReady` but only passed down; no conditional rendering/authorization use (dead-ish).
- **Low** `PinjamanList.jsx:29-35` — `toISODate` only used for date inputs that are already `type="date"` (native ISO), making conversion dead/incorrect path.

### Validation / edge cases

- **Medium** `PinjamanList.jsx:51-56` — validates presence only; no `startDate <= endDate` check.
- **Medium** `PinjamanList.jsx:31` — `str.split("-")` assumes dd-mm-yyyy; native date input yields yyyy-mm-dd, so destructuring mislabels and conversion may corrupt values.
- **Low** `PinjamanList.jsx:61` — `Array.isArray(res?.data)` fallback silently drops non-array payloads without user feedback.
- **Medium** `PinjamanList.jsx:77-94` — `feedback` infers status from `res`/`res.response`; loose and may misclassify; calls `handleSearch()` without awaiting.
- **Medium** `PinjamanList.jsx:72-74` — auto-search effect depends on `handleSearch` identity; `handleSearch` recreates when `form` changes, causing repeated searches.

### Security

- **Medium** `PinjamanList.jsx:60` — sends full `form` (including status) to backend; no client-side sanitization/allowlist.
- **High** `PinjamanList.jsx:101` — no route/auth guard; relies solely on Header/session; unauthenticated may render.
- **Low** `UPinjaman.jsx:25-31` — POST with JSON body for read query; CSRF/token handling not visible in this file.

### Accessibility

- **Medium** `PinjamanList.jsx:126,137,148` — labels present but no `required`/`aria-required`; errors not associated.
- **Medium** `PinjamanList.jsx:181-185` — loading/empty states are plain text; no `role="status"`/`aria-live`.
- **Low** `PinjamanList.jsx:162-168` — submit button full width on all breakpoints; no focus-visible styling.
- **Low** `PinjamanList.jsx:109` — page title not linked to document title.

### Responsive

- **Medium** `PinjamanList.jsx:124-170` — fixed `md={3}` columns; on xs, Bootstrap defaults to 12 but row gap may still feel cramped; button full width always.
- **Low** `PinjamanList.jsx:99,103` — inline flex/min-height may conflict with global layout; potential overflow on mobile.

### UX / hierarchy

- **Low** `PinjamanList.jsx:109` — title "Pinjaman Lunak" but breadcrumb Program/Pinjaman/List; inconsistent naming.
- **Low** `PinjamanList.jsx:155` — status options "Aktif/Nonaktif" vs data likely "Aktif/Nonaktif"? verify backend values.

### Recommended actions

1. Restore or replace missing `TAnggotaPinjaman` component/import.
2. Remove/fix date conversion; validate date range.
3. Add auth guard and loading/empty ARIA roles.
4. Stabilize search effect (run once on mount).
5. Await refresh and handle errors in feedback.

---

## Ringkasan Gabungan

| Severity | Perkiraan | Contoh utama                                                                                                                                  |
| -------- | --------- | --------------------------------------------------------------------------------------------------------------------------------------------- |
| Critical | 1         | Missing `TAnggotaPinjaman` import → build/runtime failure                                                                                     |
| High     | ~4        | Dead breadcrumb links, invalid Card-in-Row grid, no table horizontal scroll, no auth guard, date conversion corrupt                           |
| Medium   | ~12       | Auto-search effect churn, field-level validation, loading/empty ARIA, mixed language copy, hardcoded date defaults, touch target, token usage |
| Low      | ~12+      | Dead state `user`, dead `toISODate`, toast generic, button full width always, page title not linked                                           |

**Prioritas:** Critical (restore TAnggotaPinjaman) → High (auth guard, date conversion fix, breadcrumb links, grid fix, table scroll) → Medium (search effect, validation, ARIA, responsive cols, copy) → Low (dead code cleanup, tokens). Catatan: report ini read-only; tidak ada perubahan kode dilakukan.
