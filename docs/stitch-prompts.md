# Prompting Google Stitch via MCP — @kkpusid

File ini berisi **prompt siap pakai** untuk membuat desain di **Google Stitch** melalui MCP (`tools["google-stitch"].stitch_create`), dimulai dari **global style** yang dipakai aplikasi `@kkpusid`.

> Sumber design token: `src/App.css`, `src/index.css`, `src/styles/utilities.css`, `src/styles/animations.css`.

---

## 0. Cara Pakai (MCP)

Tool: `tools["google-stitch"].stitch_create({ resource, body, project?, workspace?, dryRun? })`

| resource        | body (format aktual)                              | Argumen wajib  | Kegunaan                                     |
| --------------- | ------------------------------------------------- | -------------- | -------------------------------------------- |
| `project`       | `{ title: "..." }`                                | —              | Buat project wadah                           |
| `design-system` | `{ designSystem: { displayName, theme: {...} } }` | `project` (ID) | Buat design system (token warna/font/radius) |
| `screen`        | `{ screen: { prompt } }`                          | `project` (ID) | Generate 1 layar dari prompt                 |

> **Catatan format (hasil verifikasi MCP):** `project` memakai `{ title }` (bukan `{ project: { name } }`). `design-system` **wajib** argumen `project` berisi ID project, dan `theme` memakai **enum** (`INTER`, `OUTFIT`, `LIGHT`, `ROUND_TWELVE`, dst) — bukan string bebas. Token global dimasukkan lewat `theme.designMd`.

Urutan yang disarankan:

1. `project` (sekali) → 2. `design-system` (sekali, butuh ID project) → 3. `screen` (per halaman, desktop &/atau mobile).

---

## 1. GLOBAL STYLE REFERENCE (Design Token)

### 1.1 Warna

| Token                | Hex                                           | Pemakaian                                                   |
| -------------------- | --------------------------------------------- | ----------------------------------------------------------- |
| Primary (theme)      | `#3B82F6`                                     | Aksi utama, ring, fokus                                     |
| Primary Brand (navy) | `#0D47A1`                                     | Aksi/heading brand, gradient tombol (`#0D47A1` → `#1565C0`) |
| Landing Gradient     | `#031B5A` → `#05246F` → `#073B78` → `#02113D` | Latar `.pbs-page` (180deg, 4-stop)                          |
| Splash Gradient      | `#0A2566` → `#031238` → `#020B24`             | Latar splash (radial + bintang + orb)                       |
| Accent Blue          | `#1877F2` / `#42A5F5`                         | Link, highlight                                             |
| Secondary (teal)     | `#14B8A6` / `#00C6A7`                         | Aksen sekunder, gradient CTA                                |
| Success              | `#10B981`                                     | Sukses, saldo positif                                       |
| Warning              | `#F59E0B`                                     | Peringatan, pending                                         |
| Destructive          | `#EF4444`                                     | Error, hapus                                                |
| Background           | `#F8FAFC`                                     | Latar halaman                                               |
| Surface              | `#FFFFFF`                                     | Card, input                                                 |
| Foreground / Text    | `#0F172A` / `#1E293B`                         | Teks utama                                                  |
| Muted                | `#F1F5F9`                                     | Latar muted, skeleton                                       |
| Muted Foreground     | `#64748B`                                     | Teks sekunder                                               |
| Border               | `#E2E8F0`                                     | Garis, outline                                              |

### 1.2 Tipografi

| Peran              | Font                       | Catatan                    |
| ------------------ | -------------------------- | -------------------------- |
| Body               | **Inter**                  | 14px, line-height 1.5      |
| Headline / Display | **Outfit**                 | dipakai via `.font-outfit` |
| Alternatif heading | Plus Jakarta Sans          | (opsional)                 |
| Mono               | JetBrains Mono / Fira Code | kode                       |

Skala heading (global): h1 `1.75rem`, h2 `1.45rem`, h3 `1.25rem`, h4 `1.1rem`, h5 `0.95rem`, h6 `0.85rem`.

### 1.3 Spacing, Radius, Shadow

- **Spacing:** xs `0.25` · sm `0.5` · md `1` · lg `1.5` · xl `2` · 2xl `3` (rem)
- **Radius:** sm `2px` · md `6px` · lg `8px` · xl `12px` · 2xl `16px` · card `16–28px` (umum 20–24px; login/register 28px) · pill `9999px`
- **Shadow:** `sm` `0 1px 2px rgba(0,0,0,.05)` → `xl` `0 20px 25px rgba(0,0,0,.1)`
- **Grid:** Bootstrap 12-column; container-fluid untuk landing/dashboard.

### 1.4 Karakter Visual

- Tema **light** (default) + dukungan **dark mode**.
- Nuansa **syariah / koperasi**: navy biru + teal, bersih, terpercaya.
- Elemen dekoratif: lingkaran blur (gradient), glassmorphism pada header/landing.
- Animasi halus: `fadeIn`, `slideIn`, `hover-lift` (translateY -3px), `hover-scale` (scale 1.03).

### 1.5 Referensi Mobile / Responsive

Aplikasi memakai breakpoint Bootstrap + tweak kecil. **Mobile = lebar `< 768px`**.

| Breakpoint | Lebar                      | Perilaku                                             |
| ---------- | -------------------------- | ---------------------------------------------------- |
| XS         | `< 480px` (termasuk 360px) | 1 kolom penuh, card menumpuk, font sedikit mengecil  |
| SM         | `576–767px`                | 1–2 kolom, gutter lebih rapat                        |
| MD         | `768–991px`                | mulai 2 kolom, sidebar collapse                      |
| LG+        | `≥ 992px`                  | layout desktop penuh (sidebar tetap, grid 3–4 kolom) |

**Pola mobile yang dipakai aplikasi:**

- **Navbar landing** → hamburger (`.Navbar.Toggle`) yang membuka menu vertikal; tombol "Daftar Sekarang" & "Masuk" tetap terlihat/accessible.
- **Dashboard** → topbar navy tetap; **sidebar jadi drawer/off-canvas** (toggle hamburger), bukan sidebar kiri permanen.
- **Card** → full-width, menumpuk 1 kolom; radius 16–20px; padding lebih kecil.
- **Form** → field full-width, label di atas input; tombol aksi **sticky di bawah** (bottom bar) untuk step form.
- **Tabel** → diubah jadi kartu/list bertumpuk (bukan tabel lebar) atau scroll horizontal.
- **Touch target** → minimal ~44px; spacing antar elemen diperkecil (gap 12–16px).
- **Tipografi mobile** → h1 ~1.5rem, body 14px tetap, line-height 1.5.
- **Grid** → `container-fluid` / padding 12–16px; kolom Bootstrap `col-12` → `col-md-6` → `col-lg-4`.

---

## 2. STEP 1 — CREATE DESIGN SYSTEM

Panggil sekali untuk membuat design system dasar (butuh ID project dari Step 2).

```js
await tools["google-stitch"].stitch_create({
  resource: "design-system",
  project: "<PROJECT_ID>", // ID dari Step 2
  body: {
    designSystem: {
      displayName: "PUS Member Portal",
      theme: {
        bodyFont: "INTER",
        headlineFont: "OUTFIT",
        labelFont: "PLUS_JAKARTA_SANS",
        colorMode: "LIGHT",
        customColor: "#0D47A1",
        roundness: "ROUND_TWELVE",
        overridePrimaryColor: "#0D47A1",
        overrideSecondaryColor: "#14B8A6",
        overrideNeutralColor: "#64748B",
        designMd: "<isi ringkasan token global dari Bagian 1>",
      },
    },
  },
});
```

> Enum valid: `bodyFont`/`headlineFont`/`labelFont` → `INTER`, `OUTFIT`, `PLUS_JAKARTA_SANS`, `MANROPE`, `DM_SANS`, dst. `colorMode` → `LIGHT` / `DARK`. `roundness` → `ROUND_TWO` / `ROUND_FOUR` / `ROUND_EIGHT` / `ROUND_TWELVE` / `ROUND_FULL`.

**Prompt teks (jika pakai mode screen/prompt):**

> Create a clean, trustworthy design system for an Islamic cooperative member portal ("PUS"). Primary brand color navy blue #0D47A1 with accent blue #1877F2 and teal secondary #14B8A6. Background #F8FAFC, surface white, text #0F172A, muted #64748B, border #E2E8F0. Semantic: success #10B981, warning #F59E0B, destructive #EF4444. Body font Inter (14px), headline font Outfit. Rounded corners 12px (cards 16–28px, pills full). Soft shadows, light mode, subtle glassmorphism on headers. Style: modern, Islamic/syariah fintech, calm and professional.

---

## 3. STEP 2 — CREATE PROJECT

```js
await tools["google-stitch"].stitch_create({
  resource: "project",
  body: { title: "PUS Member Portal — Public Website" },
});
// → simpan ID project dari hasil (mis. "17178418684711110436") untuk design-system & screen
```

---

## 4. STEP 3 — SCREEN PROMPTS (per Modul)

Setiap blok = 1 prompt `screen`. Ganti `project` dengan ID hasil Step 2 bila perlu.

### Modul 01 — Splash & Landing

**Splash:**

> A full-screen splash screen for "PUS" Islamic cooperative. Deep navy radial gradient background (#0A2566 center → #031238 → #020B24 edges) with a subtle starry pattern and blurred blue/teal decorative orbs. Centered white logo, app name "PUS", a thin gradient progress bar (teal → blue) and loading text. Minimal, elegant, auto-redirect feel.

**Landing:**

> A modern landing page for an Islamic cooperative member portal. Sticky glass navbar (navy #0D47A1, blur) with logo, menu (Beranda, Layanan, Tentang Kami, Cara Kerja, Artikel, Kontak) and a white "Daftar Sekarang" pill button plus an outline "Masuk" button. Hero section with large Outfit headline, gradient text, subtitle, two CTA buttons (primary white "Daftar Sekarang", secondary outline "Masuk"), and a mosque illustration on the right. Below: feature cards (white, radius 22px, soft shadow, teal icons), stats panel (glass), and article cards grid. Background deep navy gradient with blurred blue/teal decorative circles.

### Modul 02 — Registrasi

**Buat Akun (Tahap 1):**

> A two-column registration page. Left: navy panel (#0D47A1) with benefits list and customer-support info. Right: white card (radius 22px) with fields Nama Lengkap, Email, Password (with eye toggle), Konfirmasi Password, a full-width primary "Daftar Sekarang" button, and terms text. Inter font, clean, Islamic cooperative branding.

**Formulir Keanggotaan 8 Step (Tahap 2):**

> A multi-step membership registration form with a horizontal progress bar (8 steps). Step 1 "Data Pribadi": NIK, Nama Lengkap, Alamat, and cascading selects (Provinsi/Kota/Kecamatan/Kelurahan). Steps include Akun & Kontak, Foto KTP (camera capture), Swafoto, Pekerjaan, Kontak Darurat, Rekening Bank, and Ringkasan with a commitment checkbox. Bottom sticky footer with "Selanjutnya" button. White cards on light background, navy accents.

**Status Pendaftaran (Tahap 3):**

> A registration status page with a horizontal 2-step approval stepper (Pengawas → Ketua) plus a status badge that progresses through "DI VERIFIKASI PENGAWAS" → "DI APPROVAL KETUA" → "MENUNGGU PEMBAYARAN" → "APPROVED" (or "DITOLAK"), an applicant data card, document previews (KTP + swafoto), and domisili details. Success/warning color coding.

### Modul 03 — Login

> A centered login card on a soft light background with subtle navy gradient. Logo, "Masuk" heading (Outfit), combined field "Email atau Nomor HP", password field with eye toggle, primary "Masuk Sekarang" button, and "Lupa Password?" link. Clean, minimal, Inter font.

### Modul 04 — Lupa Password

**Forgot + OTP + Reset (3 layar):**

> (1) Forgot password: email/phone input + "Kirim OTP". (2) OTP: six single-digit input boxes with resend timer. (3) Reset password: new password + confirm with strength indicator. Consistent navy/white theme, card layout, Inter font.

### Modul 05 — Dashboard

Dashboard punya **3 tipe** sesuai `member_type`/`status_id` (`src/features/dashboard/constants/roles.js`): **Calon Anggota** (`1`), **Anggota Reguler/Penuh** (`5`), **Anggota Luar Biasa/ALB** (`6`). Layout dasar sama (topbar navy + sidebar kiri + hero greeting + konten), yang membedakan adalah **isi panel utama**.

**5A — Dashboard Calon Anggota (`status_id=1`, `isCandidate`):**

> A member dashboard for a "Calon Anggota" (prospective member) of an Islamic cooperative. Fixed navy topbar (logo, notification bell with badge, user dropdown showing "Calon Anggota") and a left sidebar menu. Main area: greeting hero card ("Assalamu'alaikum, {nama}!" + "Selamat datang di Paguyuban Usaha Sukses." + "Lengkapi data dan mulai perjalanan usaha bersama kami.") with navy gradient, plus a date/time card on the right. Below the hero, a prominent **registration status card** titled "Status Pendaftaran Anggota" with a horizontal 4-step stepper: (1) Buat Akun [done, green check], (2) Daftar Menjadi Anggota [active, with a "Daftar Sekarang" button], (3) Approval [pending, "Lihat Detail"], (4) Menjadi Anggota Koperasi [pending]; a small info box citing "UU No 4 Tahun 2023 & Permenkop UKM No 8 Tahun 2023". Then a "Menu Utama" grid where the icons are **disabled/greyed out** (Simpanan, Program, Tabungan, Investasi, Training, Jual Beli, Riwayat). A "Langkah Selanjutnya" card (Lengkapi Data Usaha, Unggah Dokumen, Ajukan Pembiayaan, Konsultasi Dengan Kami) and a "Butuh Bantuan?" support card on the right. Training & article cards below. No balance/financial cards, no bills. White cards, soft shadows, light background, navy #0D47A1 + teal #14B8A6, Inter/Outfit.

**5B — Dashboard Anggota Reguler / Penuh (`status_id=5`, `isFullMember`):**

> A full member dashboard for an Islamic cooperative. Fixed navy topbar (logo, notification bell with badge, user dropdown showing "Anggota Reguler") and a left sidebar menu (Dashboard, Simpanan, Tabungan, Pinjaman, Arisan, Jual Beli, Investasi, Training, Notifikasi, Akun). Main area: greeting hero ("Assalamu'alaikum, {nama}!" + "Kelola tabungan, pembiayaan, dan ikuti kurikulum usaha syariah secara mandiri.") with navy gradient + date/time card. Below: a **horizontally scrollable row of financial summary cards** — TOTAL SIMPANAN, TOTAL JUAL BELI, TOTAL PINJAMAN, TOTAL TABUNGAN, TOTAL ARISAN, TOTAL PENDANAAN SYARIAH, TOTAL INVESTASI (each with icon, large number, sub-items, eye toggle). Then a "Menu Utama" grid (all enabled: Simpanan, Program, Tabungan, Investasi, Training, Jual Beli, Riwayat) with colorful gradient icon tiles. A "Tagihan" (pending bills) section, "Langkah Selanjutnya" card, and "Butuh Bantuan?" support card on the right. Training & article cards below. White cards, soft shadows, light background, navy + teal, Inter/Outfit.

**5C — Dashboard Anggota Luar Biasa / ALB (`status_id=6`, `isALB`):**

> A dashboard for an "Anggota Luar Biasa" (ALB) member of an Islamic cooperative — visually identical to the full-member dashboard (navy topbar + sidebar, greeting hero, financial summary cards row, Tagihan section, Langkah Selanjutnya, support card, training/article cards) **but the "Menu Utama" grid is filtered**: it shows ONLY Simpanan, Tabungan, Training, and Jual Beli — the Riwayat, Program, and Investasi tiles are **hidden**. User dropdown shows "Anggota Luar Biasa". Keep the same navy #0D47A1 + teal, white cards, soft shadows, Inter/Outfit.

### Modul 06 — Simpanan

> A savings page with a top tab bar (Pokok / Wajib / Sukarela). Selected tab shows a balance card (large number, navy gradient), account info card, and a riwayat transaksi table. A primary "Setoran" button and a "Pencairan" button (for Sukarela). Below, a withdrawal form with amount input and transfer method. Clean fintech cards.

### Modul 07 — Tabungan Target

> A goal-based savings page. Grid of program cards (Haji, Umrah, Pendidikan) with icon, target nominal, and a progress bar. A target form (target nominal + monthly deposit + duration) with an "Ajukan Sekarang" button. Detail page with progress ring, monthly bills table, and "Setoran" button. Encouraging, teal accents.

### Modul 08 — Pinjaman / Pembiayaan

> A loan/financing page listing products as cards (limit, tenor, bunga/akad). An "Ajukan" button per product opens a form (nominal, tenor, keperluan textarea). Status badge "Menunggu Approval". Professional, trustworthy, navy/white.

### Modul 09 — Arisan

> An arisan (group savings) page. Cards of open batches (nominal, jumlah anggota, jadwal, sisa slot). "Gabung" button, a confirmation screen, and a pengajuan form. Community feel, teal + navy, rounded cards.

### Modul 10 — Jual Beli

> A buy-sell/financing page with transaction option cards. A form (barang, harga, metode bayar). A pelunasan page with bill items and total, "Bayar" button. A receipt/nota page (PDF-style, printable) with cooperative header and transaction details.

### Modul 11 — Investasi

> An investment dashboard. Product cards (Sukuk, Pendanaan Syariah) with imbal hasil/tenor/risiko. Tabs for "Halal". Detail sukuk page with info cards. A pendanaan form (nominal + tenor). Portfolio summary card. Elegant, gold/navy accent for syariah feel.

### Modul 12 — Training & Evaluasi

> An e-learning page. Material list cards (title, progress). A reading page (article content, scroll). A quiz/evaluasi page with question cards and answer options. A ranking/leaderboard page with podium top-3 and list. Friendly, motivating, teal accents.

### Modul 13 — Notifikasi & Transaksi

> A notifications page (list with read/unread dots, filter tabs, date groups). A notification detail. A transaction detail with a vertical timeline. A billing page (pending bills) and an invoice page (printable). Receipt page. Consistent list/card layout, navy accents.

### Modul 14 — Akun & Profil

> An account/profile page: avatar, name, NIK, status keanggotaan, editable fields. Sub-sections: status pendaftaran, detail pendaftaran, and a "Zona Berbahaya" danger-zone card with a "Berhenti Keanggotaan" button. A termination progress timeline page. Clean, white cards, navy header.

### Modul 15 — Logout

> Logout is triggered directly from the user dropdown menu item "Keluar Aplikasi" (no confirmation modal): it clears the session and redirects to the landing page. Simple and direct.

### Modul 16 — Alur Penggunaan (Journey)

> A complete user-journey flow set for a new member: Splash → Landing → Register → Login → Dashboard → Simpanan (product tabs) → Setoran → Penarikan → Tabungan → Akun → Logout. And a returning-member flow: Login → Dashboard → Simpanan → Penarikan. Keep visual language consistent (navy #0D47A1, white, teal, Inter/Outfit, 12px radius).

---

## 5. SCREEN PROMPTS — MOBILE (per Modul)

Gunakan blok ini untuk versi **mobile (`< 768px`)**. Tambahkan `project` (ID) + `design-system` (ID) seperti desktop. Pola umum: 1 kolom, card menumpuk, navbar hamburger / sidebar drawer, tombol aksi sticky bawah, touch target ≥44px.

### Modul 01 — Splash & Landing (Mobile)

**Splash:**

> A full-screen mobile splash screen for "PUS" Islamic cooperative (portrait 9:16). Deep navy radial gradient (#0A2566 center → #031238 → #020B24 edges) with subtle starry pattern and blurred blue/teal orbs. Centered white logo, app name "PUS", a thin gradient progress bar (teal → blue) and loading text. Minimal, auto-redirect feel.

**Landing:**

> A mobile landing page (portrait) for an Islamic cooperative member portal. Top: navy (#0D47A1) header with logo, a hamburger menu button, and a small "Daftar" pill. Hero: large Outfit headline, gradient text, subtitle, full-width primary "Daftar Sekarang" button and outline "Masuk" button, mosque illustration below the text. Then stacked full-width feature cards (white, radius 18px, teal icons), a stats panel, and a single-column article list. Deep navy gradient background with blurred blue/teal circles. Single column, 16px padding.

### Modul 02 — Registrasi (Mobile)

**Buat Akun (Tahap 1):**

> A single-column mobile registration page. Top navy (#0D47A1) header with logo and short benefits text. Below: a white card (radius 20px) with full-width fields Nama Lengkap, Email, Password (eye toggle), Konfirmasi Password, a full-width primary "Daftar Sekarang" button, and terms text. Inter font, clean.

**Formulir Keanggotaan 8 Step (Tahap 2):**

> A mobile multi-step membership form with a compact horizontal progress bar (8 steps, scrollable/step dots). Step 1 "Data Pribadi": NIK, Nama Lengkap, Alamat, and full-width cascading selects (Provinsi/Kota/Kecamatan/Kelurahan). Other steps: Akun & Kontak, Foto KTP (camera capture), Swafoto, Pekerjaan, Kontak Darurat, Rekening Bank, Ringkasan with commitment checkbox. Sticky bottom bar with "Selanjutnya" button. White cards, navy accents, single column.

**Status Pendaftaran (Tahap 3):**

> A mobile registration status page. A horizontal 2-step approval stepper (Pengawas → Ketua) that fits the narrow width, a status badge ("DI VERIFIKASI PENGAWAS" → "DI APPROVAL KETUA" → "MENUNGGU PEMBAYARAN" → "APPROVED"/"DITOLAK"), an applicant data card, KTP + swafoto previews, and domisili details stacked in one column.

### Modul 03 — Login (Mobile)

> A single-column mobile login page. Navy gradient background, centered white card (radius 20px) with logo, "Masuk" heading (Outfit), full-width field "Email atau Nomor HP", password field with eye toggle, full-width primary "Masuk Sekarang" button, and "Lupa Password?" link. Clean, minimal, Inter font.

### Modul 04 — Lupa Password (Mobile)

**Forgot + OTP + Reset (3 layar mobile):**

> (1) Forgot: email/phone input + full-width "Kirim OTP". (2) OTP: six single-digit boxes in one row (fit to width) with resend timer. (3) Reset: new password + confirm with strength indicator. Single column, navy/white cards, Inter font.

### Modul 05 — Dashboard (Mobile)

Dashboard mobile punya **3 tipe** anggota (sama seperti desktop): **Calon Anggota**, **Anggota Reguler/Penuh**, **Anggota Luar Biasa/ALB**. Pola mobile: topbar navy + drawer sidebar (hamburger), 1 kolom, card menumpuk.

**5A — Dashboard Calon Anggota (Mobile, `status_id=1`):**

> A mobile dashboard for a "Calon Anggota" (prospective member). Fixed navy topbar with logo, notification bell (badge), and a hamburger that opens a left **drawer sidebar**. Main (single column): greeting hero ("Assalamu'alaikum, {nama}!" + "Lengkapi data dan mulai perjalanan usaha bersama kami.") with navy gradient, then a **registration status card** "Status Pendaftaran Anggota" with a compact 4-step stepper (Buat Akun ✓ → Daftar Menjadi Anggota [Daftar Sekarang] → Approval [Lihat Detail] → Menjadi Anggota Koperasi) and an info box, then a "Menu Utama" grid with **disabled/greyed icons**, a "Langkah Selanjutnya" card, and a "Butuh Bantuan?" card. No balance cards, no bills. White cards, radius 18px, navy + teal.

**5B — Dashboard Anggota Reguler / Penuh (Mobile, `status_id=5`):**

> A mobile full-member dashboard. Fixed navy topbar + hamburger drawer sidebar (Dashboard, Simpanan, Tabungan, Pinjaman, Arisan, Jual Beli, Investasi, Training, Notifikasi, Akun). Main (single column): greeting hero ("Assalamu'alaikum, {nama}!" + "Kelola tabungan, pembiayaan, dan ikuti kurikulum usaha syariah secara mandiri."), then a **horizontally scrollable row of financial summary cards** (TOTAL SIMPANAN, JUAL BELI, PINJAMAN, TABUNGAN, ARISAN, PENDANAAN SYARIAH, INVESTASI — large number + eye toggle), a "Menu Utama" grid (all enabled, colorful gradient icons), a "Tagihan" list, "Langkah Selanjutnya", and a support card. White cards, soft shadows.

**5C — Dashboard Anggota Luar Biasa / ALB (Mobile, `status_id=6`):**

> A mobile "Anggota Luar Biasa" (ALB) dashboard — same layout as the full-member mobile dashboard (topbar + drawer, greeting hero, financial cards row, Tagihan, Langkah Selanjutnya, support) **but the "Menu Utama" grid shows ONLY Simpanan, Tabungan, Training, and Jual Beli** (Riwayat, Program, Investasi hidden). User dropdown shows "Anggota Luar Biasa". Navy + teal, white cards.

### Modul 06 — Simpanan (Mobile)

> A mobile savings page. A horizontally scrollable top tab bar (Pokok / Wajib / Sukarela). Selected tab shows a full-width balance card (large number, navy gradient), an account info card, and a riwayat transaksi list (stacked rows, not a wide table). Full-width "Setoran" button and a "Pencairan" button (Sukarela). Below, a withdrawal form (amount input + method) with a sticky "Ajukan" bottom button. Clean fintech cards, single column.

### Modul 07 — Tabungan Target (Mobile)

> A mobile goal-based savings page. Single-column stack of program cards (Haji, Umrah, Pendidikan) each with icon, target nominal, and a progress bar. A target form (target nominal + monthly deposit + duration) with a sticky "Ajukan Sekarang" bottom button. Detail view with a progress ring, a monthly bills list, and a "Setoran" button. Encouraging, teal accents.

### Modul 08 — Pinjaman / Pembiayaan (Mobile)

> A mobile loan/financing page. Single-column product cards (limit, tenor, bunga/akad) each with a full-width "Ajukan" button that opens a form (nominal, tenor, keperluan textarea) with a sticky submit bar. Status badge "Menunggu Approval". Professional, navy/white.

### Modul 09 — Arisan (Mobile)

> A mobile arisan (group savings) page. Single-column cards of open batches (nominal, jumlah anggota, jadwal, sisa slot) with a full-width "Gabung" button, a confirmation screen, and a pengajuan form. Community feel, teal + navy, rounded cards.

### Modul 10 — Jual Beli (Mobile)

> A mobile buy-sell/financing page. Stacked transaction option cards, a form (barang, harga, metode bayar) full-width, a pelunasan page with bill items and total plus a sticky "Bayar" button, and a receipt/nota page (printable) with cooperative header and details. Single column.

### Modul 11 — Investasi (Mobile)

> A mobile investment page. Single-column product cards (Sukuk, Pendanaan Syariah) showing imbal hasil/tenor/risiko, a "Halal" tab, a detail sukuk view with stacked info cards, a pendanaan form (nominal + tenor) with sticky submit, and a portfolio summary card. Elegant gold/navy accent.

### Modul 12 — Training & Evaluasi (Mobile)

> A mobile e-learning page. Single-column material list cards (title, progress), a reading page (article content, scroll), a quiz/evaluasi page with question cards and tappable answer options, and a ranking page with a compact top-3 podium and a stacked list. Friendly, teal accents.

### Modul 13 — Notifikasi & Transaksi (Mobile)

> A mobile notifications page (list with read/unread dots, filter chips, grouped by date). A notification detail. A transaction detail with a vertical timeline. A billing page (pending bills) and a printable invoice page. Receipt page. Single-column list/card layout, navy accents.

### Modul 14 — Akun & Profil (Mobile)

> A mobile account/profile page: avatar, name, NIK, status keanggotaan, and full-width editable fields. Sub-sections: status pendaftaran, detail pendaftaran, and a "Zona Berbahaya" danger-zone card with a full-width "Berhenti Keanggotaan" button. A termination progress timeline page. Single column, white cards, navy header.

### Modul 15 — Logout (Mobile)

> Mobile logout: a bottom-sheet / centered dialog is NOT used; logout is triggered from the drawer sidebar's "Keluar Aplikasi" item, then redirects to the landing page. Simple and direct.

### Modul 16 — Alur Penggunaan (Journey, Mobile)

> A mobile user-journey flow set (portrait 9:16): Splash → Landing → Register → Login → Dashboard → Simpanan (tabs) → Setoran → Penarikan → Tabungan → Akun → Logout. Returning member: Login → Dashboard → Simpanan → Penarikan. Keep consistent mobile language (navy #0D47A1, white, teal, Inter/Outfit, 16–20px radius, single column, hamburger/drawer).

---

## 6. ALUR PENDAFTARAN ANGGOTA (Section Khusus)

Section ini menggabungkan **3 layar inti** yang membentuk perjalanan seorang **Calon Anggota** (`status_id=1`, `isCandidate`) dari masuk sampai mengisi formulir keanggotaan. Urutan alur:

> **Modul 03 — Login** → **5A — Dashboard Calon Anggota** → **Formulir Keanggotaan 8 Step (Tahap 2)**

Setelah login, `isCandidate` = `true` sehingga dashboard menampilkan stepper status & menu yang **disabled**; tombol "Daftar Sekarang" pada stepper mengarah ke formulir 8 langkah. Sumber: `src/features/dashboard/`, `src/pages/anggota/RegistrationFormDetail/`.

### 6.1 Modul 03 — Login (titik masuk calon anggota)

**Desktop:**

> A centered login card on a soft light background with subtle navy gradient. Logo, "Masuk" heading (Outfit), combined field "Email atau Nomor HP", password field with eye toggle, primary "Masuk Sekarang" button, and "Lupa Password?" link. Clean, minimal, Inter font.

**Mobile:**

> A single-column mobile login page. Navy gradient background, centered white card (radius 20px) with logo, "Masuk" heading (Outfit), full-width field "Email atau Nomor HP", password field with eye toggle, full-width primary "Masuk Sekarang" button, and "Lupa Password?" link. Clean, minimal, Inter font.

### 6.2 5A — Dashboard Calon Anggota (`status_id=1`, `isCandidate`)

**Desktop:**

> A member dashboard for a "Calon Anggota" (prospective member) of an Islamic cooperative. Fixed navy topbar (logo, notification bell with badge, user dropdown showing "Calon Anggota") and a left sidebar menu. Main area: greeting hero card ("Assalamu'alaikum, {nama}!" + "Selamat datang di Paguyuban Usaha Sukses." + "Lengkapi data dan mulai perjalanan usaha bersama kami.") with navy gradient, plus a date/time card on the right. Below the hero, a prominent **registration status card** titled "Status Pendaftaran Anggota" with a horizontal 4-step stepper: (1) Buat Akun [done, green check], (2) Daftar Menjadi Anggota [active, with a "Daftar Sekarang" button], (3) Approval [pending, "Lihat Detail"], (4) Menjadi Anggota Koperasi [pending]; a small info box citing "UU No 4 Tahun 2023 & Permenkop UKM No 8 Tahun 2023". Then a "Menu Utama" grid where the icons are **disabled/greyed out** (Simpanan, Program, Tabungan, Investasi, Training, Jual Beli, Riwayat). A "Langkah Selanjutnya" card (Lengkapi Data Usaha, Unggah Dokumen, Ajukan Pembiayaan, Konsultasi Dengan Kami) and a "Butuh Bantuan?" support card on the right. Training & article cards below. No balance/financial cards, no bills. White cards, soft shadows, light background, navy #0D47A1 + teal #14B8A6, Inter/Outfit.

**Mobile:**

> A mobile dashboard for a "Calon Anggota" (prospective member). Fixed navy topbar with logo, notification bell (badge), and a hamburger that opens a left **drawer sidebar**. Main (single column): greeting hero ("Assalamu'alaikum, {nama}!" + "Lengkapi data dan mulai perjalanan usaha bersama kami.") with navy gradient, then a **registration status card** "Status Pendaftaran Anggota" with a compact 4-step stepper (Buat Akun ✓ → Daftar Menjadi Anggota [Daftar Sekarang] → Approval [Lihat Detail] → Menjadi Anggota Koperasi) and an info box, then a "Menu Utama" grid with **disabled/greyed icons**, a "Langkah Selanjutnya" card, and a "Butuh Bantuan?" card. No balance cards, no bills. White cards, radius 18px, navy + teal.

### 6.3 Formulir Keanggotaan 8 Step (Tahap 2)

Formulir multi-langkah dengan **progress bar 6px** (persentase di kanan atas), badge counter angka langkah, judul langkah + "Langkah X dari 8", badge "Calon Anggota", dan **8 dot indikator**. Label step: `1 Data Pribadi · 2 Akun & Kontak · 3 Foto KTP · 4 Swafoto · 5 Pekerjaan · 6 Kontak Darurat · 7 Rekening Bank · 8 Ringkasan`. Footer: "Sebelumnya" / "Selanjutnya" (step 8 → "Kirim" dengan checkbox komitmen).

**Desktop:**

> A multi-step membership registration form with a thin (6px) progress bar at the top showing a percentage, a header with a numbered step badge, the step title (e.g., "Data Pribadi"), "Langkah 1 dari 8", a "Calon Anggota" pill badge, and 8 step-indicator dots. Step 1 "Data Pribadi": NIK (16 digit), Nama Lengkap, Alamat, Gender, Tanggal Lahir, and cascading selects (Provinsi/Kota/Kecamatan/Kelurahan) plus RT/RW. Subsequent steps: "Akun & Kontak" (email, no HP), "Foto KTP" (camera capture), "Swafoto" (camera capture), "Pekerjaan" (pekerjaan, alamat pekerjaan), "Kontak Darurat" (nama, no HP, hubungan), "Rekening Bank" (nama bank, no rekening, nama pemilik), and "Ringkasan" with a commitment checkbox. Bottom sticky footer with "Sebelumnya" and "Selanjutnya" buttons (last step shows "Kirim"). White cards on light background, navy accents, Inter font.

**Mobile:**

> A mobile multi-step membership form with a thin 6px top progress bar (percentage top-right), a header with a numbered step badge, step title, "Langkah X dari 8", a "Calon Anggota" pill, and 8 step dots. Step 1 "Data Pribadi": NIK, Nama Lengkap, Alamat, Gender, Tanggal Lahir, and full-width cascading selects (Provinsi/Kota/Kecamatan/Kelurahan) + RT/RW. Other steps: Akun & Kontak, Foto KTP (camera capture), Swafoto (camera capture), Pekerjaan, Kontak Darurat, Rekening Bank, Ringkasan with commitment checkbox. Sticky bottom bar with "Sebelumnya" / "Selanjutnya" buttons. White cards, navy accents, single column, radius 18px.

### 6.4 Prompt gabungan (satu komposisi alur)

**Desktop (3 panel sejajar):**

> A wide landscape canvas showing THREE desktop screens side by side depicting the prospective-member (Calon Anggota) onboarding flow of an Islamic cooperative, consistent navy #0D47A1 + teal + white, Inter/Outfit. Panel 1 — Login: centered white card with logo, "Masuk" heading, "Email atau Nomor HP" field, password with eye toggle, "Masuk Sekarang" button, "Lupa Password?" link. Panel 2 — Dashboard Calon Anggota: navy topbar + left sidebar, greeting hero, a "Status Pendaftaran Anggota" card with a 4-step stepper (Buat Akun done → Daftar Menjadi Anggota active → Approval → Menjadi Anggota Koperasi), and a greyed-out Menu Utama grid. Panel 3 — Formulir Keanggotaan 8 Step: a form with a 6px progress bar, step badge "1", title "Data Pribadi", "Langkah 1 dari 8", a "Calon Anggota" pill, 8 step dots, fields (NIK, Nama, Alamat, cascading region selects), and a sticky "Selanjutnya" footer.

**Mobile (3 phone frames sejajar):**

> A wide canvas showing THREE portrait mobile screens side by side (9:16) for the Calon Anggota onboarding flow, navy #0D47A1 + teal + white, Inter/Outfit. Phone 1 — Login: white card, logo, "Masuk", "Email atau Nomor HP", password eye toggle, "Masuk Sekarang", "Lupa Password?". Phone 2 — Dashboard Calon Anggota: navy topbar + hamburger drawer, greeting hero, "Status Pendaftaran Anggota" 4-step stepper, greyed Menu Utama grid. Phone 3 — Formulir 8 Step: 6px progress bar, step badge "1", "Data Pribadi", "Langkah 1 dari 8", "Calon Anggota" pill, 8 dots, full-width fields + region selects, sticky "Selanjutnya" bar.

---

## 7. Tips

- **Konsistensi:** selalu sebut "navy #0D47A1, white, teal #14B8A6, Inter/Outfit, 12px radius" di tiap prompt agar seragam.
- **Komponen berulang:** header navy + sidebar + card putih adalah pola dominan — sebutkan eksplisit.
- **Mobile (`< 768px`):** 1 kolom, card menumpuk (radius 16–20px), navbar hamburger / sidebar drawer, tombol aksi sticky bawah, touch target ≥44px, tabel → list bertumpuk. Gunakan prompt di Bagian 5.
- **Mode:** gunakan `colorMode: "light"`; untuk varian gelap buat screen terpisah dengan "dark mode, background #0F172A".
- **Iterasi:** buat 1 screen dulu, review, lalu lanjut; gunakan `dryRun: true` untuk validasi payload sebelum kirim.
- **Bahasa UI:** gunakan Bahasa Indonesia (label: "Masuk", "Daftar Sekarang", "Selanjutnya", "Kirim Sekarang").

---

_Dibuat: 2026-11-25 — Sumber token: `src/App.css`, `src/index.css`, `src/styles/_`@kkpusid. Skema MCP diverifikasi via`stitch_create`(project`title`; design-system butuh `project`+ enum +`designMd`).\*
