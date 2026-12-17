# DOKUMENTASI TRAINING — FLOW PROSES E2E SISI PENGGUNA

**Aplikasi:** Paguyuban Usaha Sukses (PUS) — Member Portal  
**Repo:** `@kkpusid`  
**Branch:** `rollback/2026-11-02`  
**Aktor:** Anggota / Member  
**Screenshot:** `docs/screenshots/`

---

## DAFTAR ISI

1. [Arsitektur Navigasi](#1-arsitektur-navigasi)
2. [Flow 1 — Splash & Landing](#2-flow-1--splash--landing)
3. [Flow 2 — Registrasi Anggota](#3-flow-2--registrasi-anggota)
4. [Flow 3 — Login](#4-flow-3--login)
5. [Flow 4 — Lupa Password](#5-flow-4--lupa-password)
6. [Flow 5 — Dashboard](#6-flow-5--dashboard)
7. [Flow 6 — Simpanan (Setoran & Penarikan)](#7-flow-6--simpanan-setoran--penarikan)
8. [Flow 7 — Tabungan Target](#8-flow-7--tabungan-target)
9. [Flow 8 — Pinjaman / Pembiayaan](#9-flow-8--pinjaman--pembiayaan)
10. [Flow 9 — Arisan](#10-flow-9--arisan)
11. [Flow 10 — Jual Beli](#11-flow-10--jual-beli)
12. [Flow 11 — Investasi](#12-flow-11--investasi)
13. [Flow 12 — Training & Evaluasi](#13-flow-12--training--evaluasi)
14. [Flow 13 — Notifikasi & Transaksi](#14-flow-13--notifikasi--transaksi)
15. [Flow 14 — Akun & Profil](#15-flow-14--akun--profil)
16. [Flow 15 — Logout](#16-flow-15--logout)
17. [Glosarium Istilah](#17-glosarium-istilah)
18. [Troubleshooting](#18-troubleshooting)

---

## 1. ARSITEKTUR NAVIGASI

Semua halaman di PUS Mobile menggunakan **URL bertoken** untuk navigasi:

```
https://kkpus.id/{routeToken}
```

Token bersifat **unsigned** (hanya encoding, bukan keamanan). Setiap token berisi:

- `page` — nama halaman tujuan
- `_exp` — kedaluwarsa (default 24 jam)
- `_ts` — waktu dibuat

| Tipe        | Halaman                                                                                           | Butuh Login? |
| ----------- | ------------------------------------------------------------------------------------------------- | :----------: |
| Publik      | Splash, Landing, Login, Registrasi, Lupa Password, Privasi, S&K                                   |      ❌      |
| Terproteksi | Dashboard, Simpanan, Tabungan, Pinjaman, Arisan, Jual Beli, Investasi, Training, Notifikasi, Akun |      ✅      |

> **Untuk instruktur:** Halaman terproteksi hanya bisa diakses setelah login berhasil. Jika token expired, pengguna akan diarahkan ke Landing Page.

---

## 2. FLOW 1 — SPLASH & LANDING

### 2.1 Splash Screen

![Splash Screen](screenshots/01-global-splash.png)

**Tujuan:** Halaman pembuka yang menampilkan branding PUS.

| Langkah | Aksi Pengguna             | Aksi Sistem                       | Hasil                               |
| ------- | ------------------------- | --------------------------------- | ----------------------------------- |
| 1       | Buka aplikasi / website   | Auto-redirect ke splash           | Logo PUS + progress bar ditampilkan |
| 2       | (Opsional) Klik "Lewati"  | `skip()` dari `useSplashRedirect` | Langsung ke Landing Page            |
| 3       | Tunggu (default ~3 detik) | Auto-redirect ke Landing          | Navigasi ke Landing Page otomatis   |

**Catatan:**

- Jika `VITE_APP_VERSION` berubah, localStorage & cache di-clear otomatis.
- Teks loading berputar: "Memuat pengalaman terbaik...", "Menyiapkan antarmuka syariah...", dll.

---

### 2.2 Landing Page

![Landing Page](screenshots/02-landing-page.png)

**Tujuan:** Halaman utama publik dengan informasi produk dan CTA.

| Langkah | Aksi Pengguna              | Aksi Sistem                                  | Hasil                                 |
| ------- | -------------------------- | -------------------------------------------- | ------------------------------------- |
| 1       | Tiba di Landing Page       | Render hero, artikel, fitur                  | Konten informasi PUS ditampilkan      |
| 2       | Scroll untuk lihat fitur   | Lazy load artikel via `GET /api/landing/...` | Artikel & berita koperasi ditampilkan |
| 3       | Klik "Daftar" atau "Masuk" | Navigasi ke halaman auth                     | Ke halaman Registrasi atau Login      |

**Catatan:**

- Jika backend API tidak terhubung, section artikel menampilkan error silently (halaman tetap berfungsi).
- Tombol utama di topbar: **Daftar** (kanan atas).

---

## 3. FLOW 2 — REGISTRASI ANGGOTA

**Catatan Penting:** Proses registrasi terdiri dari **2 tahap**:

1. **Buat Akun Login** (`accountRegisterPage`) — Publik, hanya email & password
2. **Isi Formulir Keanggotaan** (`registrationFormDetail`) — Terproteksi, 8 step lengkap

---

### 3.1 Tahap 1 — Buat Akun Login

**Route:** `accountRegisterPage` (publik)

![Buat Akun Login](screenshots/04-register-page.png)

**Tujuan:** Calon anggota membuat kredensial login (email & password).

| Langkah | Aksi Pengguna           | Halaman               | Aksi Sistem                                           | Hasil                                           |
| ------- | ----------------------- | --------------------- | ----------------------------------------------------- | ----------------------------------------------- |
| 1       | Buka halaman registrasi | `accountRegisterPage` | Render formulir sederhana                             | Form nama, email, password, konfirmasi password |
| 2       | Isi nama lengkap        | `accountRegisterPage` | Validasi: tidak kosong                                | —                                               |
| 3       | Isi email aktif         | `accountRegisterPage` | Validasi: format email                                | —                                               |
| 4       | Buat password           | `accountRegisterPage` | Validasi: minimal 8 karakter                          | —                                               |
| 5       | Konfirmasi password     | `accountRegisterPage` | Validasi: harus sama                                  | —                                               |
| 6       | Klik "Daftar Sekarang"  | `accountRegisterPage` | `POST /api/auth/register` via `UAuth.accountRegister` | Akun dibuat, status **pending**                 |
| 7       | Redirect otomatis       | → `authLogin`         | —                                                     | Pengguna login dengan akun baru                 |

**Field yang Diminta:**

- Nama Lengkap
- Email Aktif
- Password (min. 8 karakter)
- Konfirmasi Password

> **Catatan:** Setelah akun dibuat, pengguna **otomatis login** dan diarahkan untuk melengkapi formulir keanggotaan.

---

### 3.2 Tahap 2 — Formulir Keanggotaan (8 Step)

**Route:** `registrationFormDetail` (terproteksi, hanya bisa diakses setelah login)

**Tujuan:** Anggota melengkapi data keanggotaan lengkap untuk verifikasi pengurus.

| Langkah | Aksi Pengguna                  | Halaman                   | Aksi Sistem                                                 | Hasil                                    |
| ------- | ------------------------------ | ------------------------- | ----------------------------------------------------------- | ---------------------------------------- |
| 1       | Login dengan akun baru         | `authLogin` → `dashboard` | Auto-redirect ke `registrationFormDetail`                   | Formulir 8 step ditampilkan              |
| 2       | **Step 1:** Isi data pribadi   | `registrationFormDetail`  | Validasi: NIK 16 digit, nama, alamat, provinsi/kota/kec/kel | Data tersimpan sementara di localStorage |
| 3       | **Step 2:** Isi akun & kontak  | `registrationFormDetail`  | Validasi: tipe anggota, HP, email                           | Data tersimpan sementara                 |
| 4       | **Step 3:** Foto KTP           | `registrationFormDetail`  | Upload/capture foto KTP                                     | Base64 image tersimpan                   |
| 5       | **Step 4:** Swafoto            | `registrationFormDetail`  | Upload/capture swafoto dengan KTP                           | Base64 image tersimpan                   |
| 6       | **Step 5:** Data pekerjaan     | `registrationFormDetail`  | Validasi: pekerjaan, nama employer, alamat employer         | Data tersimpan                           |
| 7       | **Step 6:** Kontak darurat     | `registrationFormDetail`  | Validasi: nama, HP, hubungan                                | Data tersimpan                           |
| 8       | **Step 7:** Rekening bank      | `registrationFormDetail`  | Validasi: bank, nomor rekening, nama pemegang               | Data tersimpan                           |
| 9       | **Step 8:** Ringkasan & submit | `registrationFormDetail`  | Checklist komitmen, `POST /api/anggota/pendaftaran`         | Pengajuan dikirim, status `pending`      |
| 10      | Lihat status pendaftaran       | `registrationPage`        | Socket `registration:status_update`                         | Real-time update status verifikasi       |

**8 Step Formulir Pendaftaran:**

| Step | Nama           | Field Utama                                                                        |
| ---- | -------------- | ---------------------------------------------------------------------------------- |
| 1    | Data Pribadi   | NIK (16 digit), Nama Lengkap, Alamat KTP, Provinsi, Kota/Kab, Kecamatan, Kelurahan |
| 2    | Akun & Kontak  | Tipe Anggota, Nomor HP, Email                                                      |
| 3    | Foto KTP       | Upload/capture foto KTP (validasi wajib)                                           |
| 4    | Swafoto        | Upload/capture selfie memegang KTP (validasi wajib)                                |
| 5    | Pekerjaan      | Pekerjaan, Nama Tempat Bekerja, Alamat Tempat Bekerja                              |
| 6    | Kontak Darurat | Nama, Nomor HP, Hubungan dengan calon anggota                                      |
| 7    | Rekening Bank  | Nama Bank, Nomor Rekening, Nama Pemilik Rekening                                   |
| 8    | Ringkasan      | Review semua data + checkbox komitmen                                              |

---

### 3.3 Tahap 3 — Status Pendaftaran (Registration Summary)

**Route:** `registrationPage` (terproteksi)

Setelah submit, calon anggota melihat status verifikasi di halaman Registration Summary:

| Komponen               | Konten                                              | Status                                                                              |
| ---------------------- | --------------------------------------------------- | ----------------------------------------------------------------------------------- |
| **Data Pendaftar**     | Nama, NIK, status anggota                           | "Calon Anggota" → "Anggota"                                                         |
| **Verifikasi Dokumen** | Foto KTP + Swafoto                                  | Ditampilkan untuk review                                                            |
| **Detail Domisili**    | Provinsi, Kota, Kecamatan, Kelurahan, RT/RW, Alamat | Sesuai KTP                                                                          |
| **Status Persetujuan** | Stepper: Pengawas → Ketua                           | `pending` → `approved_pengawas` → `approved_ketua`                                  |
| **Posisi Berkas**      | Badge status                                        | "DI VERIFIKASI PENGAWAS" → "DI APPROVAL KETUA" → "MENUNGGU PEMBAYARAN" → "APPROVED" |

**Alur Verifikasi:**

```
[Calon Anggota Submit]
    ↓
[Verifikasi Pengawas] → Ditolak / Disetujui
    ↓
[Verifikasi Ketua] → Ditolak / Disetujui
    ↓
[Menunggu Pembayaran Simpanan Pokok] → Invoice ditampilkan
    ↓
[Bayar Simpanan] → Verifikasi Bendahara
    ↓
[APPROVED] → Status: Anggota Aktif
```

**Edge Cases:**
| Kondisi | Perilaku Sistem |
|---------|----------------|
| NIK sudah terdaftar | Error `400` — "NIK sudah terdaftar sebagai anggota" |
| Foto KTP tidak terbaca | Admin menolak, notifikasi ke anggota untuk upload ulang |
| Swafoto tidak jelas | Admin menolak, notifikasi ke anggota untuk upload ulang |
| Data tidak lengkap | Validasi client-side mencegah submit |
| Offline saat submit | Toast "Tidak ada koneksi internet" — request diblokir |

> **Catatan Training:**
>
> - Data formulir disimpan di `localStorage` dengan key `temp_reg_data` — bisa dilanjutkan jika terputus.
> - Setelah submit berhasil, anggota **tidak bisa edit** — harus hubungi admin untuk koreksi.
> - Setelah Pengawas + Ketua menyetujui, tombol **"BAYAR SIMPANAN SEKARANG"** muncul untuk pembayaran simpanan pokok.
>
> **Screenshot:**
>
> - `04-register-page.png` — Halaman buat akun login (nama, email, password)
> - Formulir 8 step (Tahap 2) belum di-capture karena memerlukan sesi login. Gunakan skrip `scripts/capture-screenshots.mjs` dengan kredensial valid untuk menambahkan screenshot step-by-step.
> - Halaman Registration Summary (status verifikasi) juga memerlukan sesi login.

---

## 4. FLOW 3 — LOGIN

### 4.1 Halaman Login

![Login](screenshots/03-login-page.png)

**Tujuan:** Anggota masuk ke akun untuk mengakses fitur.

| Langkah | Aksi Pengguna                | Halaman       | Aksi Sistem                                            | Hasil                               |
| ------- | ---------------------------- | ------------- | ------------------------------------------------------ | ----------------------------------- |
| 1       | Buka halaman login           | `authLogin`   | Render form                                            | Form email + password ditampilkan   |
| 2       | Masukkan Email atau Nomor HP | `authLogin`   | —                                                      | —                                   |
| 3       | Masukkan Password            | `authLogin`   | Toggle visibility via icon mata                        | Password bisa dilihat/disembunyikan |
| 4       | Klik "Masuk Sekarang"        | `authLogin`   | `POST /api/auth/accountLogin` via `UAuth.accountLogin` | JWT token diterima                  |
| 5       | Redirect otomatis            | → `dashboard` | `initSocket(token)` + `registerMember(memberId)`       | WebSocket aktif, data profil dimuat |

**Edge Cases:**
| Kondisi | Perilaku Sistem |
|---------|----------------|
| Email/HP tidak terdaftar | Error — "Kredensial tidak valid" |
| Password salah | Error — "Kredensial tidak valid" |
| Akun belum diverifikasi admin | Error — "Akun belum aktif" |
| Token expired di halaman lain | Hapus token → redirect ke Landing |
| Offline | Toast "Tidak ada koneksi internet. Transaksi tidak dapat diproses saat offline." |

**Catatan:**

- Login menerima **email ATAU nomor WhatsApp** (field gabungan).
- Setelah login, socket.io terhubung dan member menerima notifikasi real-time.
- Token disimpan di `localStorage` dengan key `token`.

---

## 5. FLOW 4 — LUPA PASSWORD

### 5.1 Halaman Lupa Password

![Lupa Password](screenshots/05-forgot-password.png)

**Tujuan:** Anggota yang lupa password dapat mereset via OTP.

| Langkah | Aksi Pengguna                          | Halaman              | Aksi Sistem                      | Hasil                                   |
| ------- | -------------------------------------- | -------------------- | -------------------------------- | --------------------------------------- |
| 1       | Klik "Lupa Password?" di halaman Login | `authForgotPassword` | Render form                      | Form input email/HP ditampilkan         |
| 2       | Masukkan Email atau Nomor HP           | `authForgotPassword` | `POST /api/auth/forgot-password` | OTP dikirim ke email/WhatsApp           |
| 3       | Menerima OTP                           | —                    | Email/SMS/WhatsApp               | OTP 6 digit diterima                    |
| 4       | Masukkan OTP                           | `authForgotOtp`      | Validasi OTP                     | Jika valid → redirect ke Reset Password |
| 5       | Masukkan password baru                 | `authResetPassword`  | `POST /api/auth/reset-password`  | Password berhasil direset               |
| 6       | Login dengan password baru             | `authLogin`          | —                                | Login berhasil                          |

**Edge Cases:**
| Kondisi | Perilaku Sistem |
|---------|----------------|
| OTP salah | Error — "OTP tidak valid" |
| OTP expired (10 menit) | Error — "OTP kedaluwarsa, silakan minta ulang" |
| Email/HP tidak terdaftar | Error — "Akun tidak ditemukan" |

### 5.2 Halaman Input OTP

![Input OTP](screenshots/06-forgot-otp.png)

### 5.3 Halaman Reset Password

![Reset Password](screenshots/07-reset-password.png)

---

## 6. FLOW 5 — DASHBOARD

**Route:** `dashboard` (terproteksi)

**Tujuan:** Halaman utama setelah login — ringkasan profil, saldo, tagihan, dan akses menu.

| Area            | Konten                                                               | Interaksi                       |
| --------------- | -------------------------------------------------------------------- | ------------------------------- |
| Header          | Nama anggota, avatar, notifikasi (bell icon)                         | Klik bell → ke Notifikasi Page  |
| Saldo Ringkasan | Total simpanan, tabungan, pinjaman aktif                             | —                               |
| Tagihan Pending | Daftar tagihan yang perlu dibayar                                    | Klik → ke Billing Page          |
| Menu Utama      | Simpanan, Tabungan, Pinjaman, Arisan, Jual Beli, Investasi, Training | Klik → ke halaman masing-masing |
| Profil Singkat  | NIK, status keanggotaan, wilayah                                     | Klik → ke Account Page          |

**Sumber Data:**

- `UAuth.getProfile()` → profil anggota
- `UBilling.getPendingBills()` → tagihan pending
- `UNotification.getNotifications({ limit: 50 })` → notifikasi terbaru
- Socket `profile:update` → update profil real-time

> **Catatan Training:** Dashboard menampilkan **bills pending** dari ProfileContext. Jika anggota memiliki tagihan belum bayar, akan terlihat di area billing.

---

## 7. FLOW 6 — SIMPANAN (SETORAN & PENARIKAN)

### 7.1 Halaman Simpanan

**Route:** `simpananPage`

| Langkah | Aksi Pengguna                            | Aksi Sistem                                 | Hasil                                        |
| ------- | ---------------------------------------- | ------------------------------------------- | -------------------------------------------- |
| 1       | Buka menu Simpanan dari Dashboard        | `USimpanan.getProducts()`                   | Daftar produk simpanan ditampilkan           |
| 2       | Pilih produk (Simpanan Sukarela / Pokok) | `USimpanan.getAccountDetail({ category })`  | Saldo rekening kategori terpilih ditampilkan |
| 3       | Lihat riwayat setoran                    | `USimpanan.getSavingsHistory({ category })` | Tabel riwayat transaksi setoran              |

### 7.2 Setoran Simpanan

| Langkah | Aksi Pengguna                      | Aksi Sistem                                 | Hasil                                         |
| ------- | ---------------------------------- | ------------------------------------------- | --------------------------------------------- |
| 1       | Klik "Setor" pada produk terpilih  | —                                           | Form setoran muncul                           |
| 2       | Masukkan nominal setoran           | Validasi client (min/max)                   | —                                             |
| 3       | Upload bukti transfer / konfirmasi | `POST /billing/process-payment`             | Tagihan dibuat, status `pending_verification` |
| 4       | Tunggu verifikasi bendahara        | Socket `new_notification` (PAYMENT_SUCCESS) | Saldo bertambah setelah diverifikasi admin    |

### 7.3 Penarikan Simpanan

**Route:** `penarikanSimpananPage`

| Langkah | Aksi Pengguna                   | Aksi Sistem                                                          | Hasil                                               |
| ------- | ------------------------------- | -------------------------------------------------------------------- | --------------------------------------------------- |
| 1       | Buka halaman Penarikan          | `USimpanan.getAccountDetail()`                                       | Saldo tersedia ditampilkan                          |
| 2       | Masukkan jumlah penarikan       | Validasi ≤ saldo tersedia                                            | —                                                   |
| 3       | Pilih metode (Transfer / Tunai) | —                                                                    | —                                                   |
| 4       | Isi rekening tujuan / detail    | —                                                                    | —                                                   |
| 5       | Konfirmasi pengajuan            | `POST /simpanan/penarikan/request` via `USimpanan.requestWithdrawal` | Pengajuan dibuat, status `pending`                  |
| 6       | Tunggu persetujuan pengurus     | Socket `withdrawals:update`                                          | Notifikasi via SweetAlert2: "Disetujui" / "Ditolak" |
| 7       | Lihat detail pencairan          | `USimpanan.getWithdrawalDetail(id)` → `transactionDetailPage`        | Status & timeline pencairan                         |

**Edge Cases:**
| Kondisi | Perilaku |
|---------|----------|
| Jumlah > saldo | Error validasi — "Saldo tidak mencukupi" |
| Offline | Toast "Tidak ada koneksi internet" — request diblokir |
| Penarikan ditolak | Swal error dengan alasan penolakan |

---

## 8. FLOW 7 — TABUNGAN TARGET

**Route:** `tabunganPage` → `formPengajuanTabungan` → `detailTabungan` → `setoranTabungan`

### 8.1 Ajukan Target Tabungan

| Langkah | Aksi Pengguna                        | Aksi Sistem                                                        | Hasil                                          |
| ------- | ------------------------------------ | ------------------------------------------------------------------ | ---------------------------------------------- |
| 1       | Buka menu Tabungan                   | `TabunganService.getAvailablePrograms()`                           | Daftar program (Haji, Umrah, Pendidikan, dll.) |
| 2       | Pilih program                        | `TabunganService.checkAccountStatus(programId)`                    | Cek apakah sudah punya target aktif            |
| 3       | Isi formulir (nominal target, tenor) | —                                                                  | Form `formPengajuanTabungan`                   |
| 4       | Konfirmasi pengajuan                 | `POST /tabungan/pengajuan` via `TabunganService.submitApplication` | Pengajuan dibuat, tagihan awal digenerate      |
| 5       | Lihat detail                         | `TabunganService.getTabunganDetail(id)`                            | Detail target & progres ditampilkan            |

### 8.2 Bayar Tagihan Tabungan

| Langkah | Aksi Pengguna                 | Aksi Sistem                                                          | Hasil                      |
| ------- | ----------------------------- | -------------------------------------------------------------------- | -------------------------- |
| 1       | Buka halaman Setoran Tabungan | `TabunganService.getTabunganBills(id)`                               | Daftar tagihan bulanan     |
| 2       | Pilih tagihan & bayar         | `POST /billing/process-payment` via `TabunganService.processPayment` | Tagihan dibayar            |
| 3       | Progres terupdate             | Socket `savings:update`                                              | Progres tabungan bertambah |

> **Catatan Training:** Jika target tercapai (total setoran ≥ nominal target), sistem akan mengirim notifikasi "Target tercapai".

---

## 9. FLOW 8 — PINJAMAN / PEMBIAYAAN

**Route:** `programPage` → `formPengajuanPinjaman`

### 9.1 Ajukan Pinjaman

| Langkah | Aksi Pengguna                  | Aksi Sistem                                             | Hasil                                       |
| ------- | ------------------------------ | ------------------------------------------------------- | ------------------------------------------- |
| 1       | Buka menu Program / Pinjaman   | `UProgram.getLoanProducts()`                            | Daftar produk pinjaman ditampilkan          |
| 2       | Pilih produk pinjaman          | —                                                       | Detail produk (limit, tenor, bunga)         |
| 3       | Isi formulir pengajuan         | —                                                       | Nominal, tenor, keperluan                   |
| 4       | Konfirmasi pengajuan           | `POST /program/pinjaman/apply` via `UProgram.applyLoan` | Pengajuan dibuat, status `pending_approval` |
| 5       | Tunggu verifikasi admin        | Socket `financing_applications:update`                  | Notifikasi "Disetujui" / "Ditolak"          |
| 6       | Lihat detail & jadwal angsuran | `transactionDetailPage`                                 | Detail pinjaman + tagihan angsuran bulanan  |

**Edge Cases:**
| Kondisi | Perilaku |
|---------|----------|
| Tidak punya simpanan pokok | Tidak bisa ajukan pinjaman (business rule) |
| Nominal > limit | Error validasi |
| Ada pinjaman aktif | Error — "Anda masih memiliki pinjaman berjalan" |

---

## 10. FLOW 9 — ARISAN

**Route:** `arisanPage` → `arisanJoinPage` → `arisanConfirmationPage` → `formPengajuanArisan`

### 10.1 Gabung Arisan

| Langkah | Aksi Pengguna                 | Aksi Sistem                                                 | Hasil                                          |
| ------- | ----------------------------- | ----------------------------------------------------------- | ---------------------------------------------- |
| 1       | Buka menu Arisan              | `UArisan.getAllBatch()`                                     | Daftar batch arisan terbuka                    |
| 2       | Pilih batch untuk digabung    | `program/arisan/detail/{id}` via `UProgram.getArisanDetail` | Detail batch (nominal, jumlah anggota, jadwal) |
| 3       | Konfirmasi keikutsertaan      | `arisanJoinPage` → `arisanConfirmationPage`                 | Anggota terdaftar dalam batch                  |
| 4       | Isi formulir pengajuan arisan | `formPengajuanArisan`                                       | Data pengajuan arisan                          |
| 5       | Tunggu undian                 | Admin menentukan pemenang per siklus                        | Notifikasi pemenang via socket                 |
| 6       | Klaim hadiah (jika menang)    | Transfer dana dari koperasi                                 | Hadiah masuk ke rekening anggota               |

> **Catatan Training:** Anggota yang menang arisan tidak perlu setor pada bulan tersebut. Pemenang diumumkan oleh pengurus melalui Admin Portal.

---

## 11. FLOW 10 — JUAL BELI

**Route:** `jualBeliPage` → `formPengajuanTransaksi` → `pelunasanPage` → `receiptPage`

### 11.1 Ajukan Transaksi Jual Beli

| Langkah | Aksi Pengguna                              | Aksi Sistem                                            | Hasil                              |
| ------- | ------------------------------------------ | ------------------------------------------------------ | ---------------------------------- |
| 1       | Buka menu Jual Beli                        | `UJualBeli.getJualBeliOptions()`                       | Opsi transaksi ditampilkan         |
| 2       | Isi formulir (barang, harga, metode bayar) | —                                                      | Form `formPengajuanTransaksi`      |
| 3       | Konfirmasi pengajuan                       | `POST /jualbeli/create` via `UJualBeli.createJualBeli` | Pengajuan dibuat, status `pending` |
| 4       | Tunggu verifikasi admin                    | Notifikasi socket                                      | Disetujui / Ditolak                |
| 5       | Lihat riwayat                              | `UJualBeli.getJualBeliHistory()`                       | Tabel transaksi jual beli          |

### 11.2 Pelunasan & Nota

| Langkah | Aksi Pengguna           | Aksi Sistem                                     | Hasil                         |
| ------- | ----------------------- | ----------------------------------------------- | ----------------------------- |
| 1       | Buka halaman Pelunasan  | `UJualBeli.getPelunasanBillItems(id)`           | Tagihan pelunasan ditampilkan |
| 2       | Bayar tagihan pelunasan | `POST /billing/process-payment`                 | Pembayaran dicatat            |
| 3       | Unduh nota              | `UJualBeli.downloadReceipt(id)` → `receiptPage` | File PDF nota diunduh         |

> **Catatan Training:** Nota pembayaran (receipt) tersedia setelah pelunasan diverifikasi. Anggota dapat mengunduhnya dari halaman `receiptPage`.

---

## 12. FLOW 11 — INVESTASI

**Route:** `investasiPage` → `investasiHalal` / `detailSukuk` → `pendanaanSyariah` → `formPendanaanSyariah`

### 12.1 Order Investasi

| Langkah | Aksi Pengguna           | Aksi Sistem                                                 | Hasil                                              |
| ------- | ----------------------- | ----------------------------------------------------------- | -------------------------------------------------- |
| 1       | Buka menu Investasi     | `UInvestasi.getAvailableProducts()`                         | Daftar produk investasi (Sukuk, Pendanaan Syariah) |
| 2       | Lihat detail produk     | `investasiHalal` / `detailSukuk`                            | Informasi produk (yield, tenor, risiko)            |
| 3       | Ajukan order            | `POST /investasi/order/submit` via `UInvestasi.submitOrder` | Order dibuat, status `pending`                     |
| 4       | Tunggu verifikasi admin | Notifikasi socket                                           | Disetujui / Ditolak                                |
| 5       | Lihat portofolio        | `UInvestasi.getPortofolioSummary()`                         | Ringkasan portofolio investasi                     |

---

## 13. FLOW 12 — TRAINING & EVALUASI

**Route:** `trainingPage` → `bacaMateri` / `detailMateri` → `evaluasi` → `ranking`

| Langkah | Aksi Pengguna       | Aksi Sistem                   | Hasil                         |
| ------- | ------------------- | ----------------------------- | ----------------------------- |
| 1       | Buka menu Training  | —                             | Daftar materi training        |
| 2       | Pilih materi & baca | `bacaMateri` / `detailMateri` | Konten materi ditampilkan     |
| 3       | Ikuti kuis/evaluasi | `evaluasi`                    | Nilai evaluasi disimpan       |
| 4       | Lihat ranking       | `ranking`                     | Peringkat anggota ditampilkan |

---

## 14. FLOW 13 — NOTIFIKASI & TRANSAKSI

**Route:** `notificationPage` → `notificationDetailPage` → `transactionDetailPage` → `receiptPage`

### 14.1 Notifikasi

| Langkah | Aksi Pengguna               | Aksi Sistem                                     | Hasil                           |
| ------- | --------------------------- | ----------------------------------------------- | ------------------------------- |
| 1       | Klik icon bell di header    | `UNotification.getNotifications({ limit: 50 })` | Daftar notifikasi (50 terbaru)  |
| 2       | Klik notifikasi             | `notificationDetailPage`                        | Detail notifikasi + status read |
| 3       | Klik "Buka" (jika ada link) | Redirect ke halaman terkait                     | Navigasi ke halaman tujuan      |

### 14.2 Detail Transaksi

| Langkah | Aksi Pengguna          | Aksi Sistem             | Hasil                        |
| ------- | ---------------------- | ----------------------- | ---------------------------- |
| 1       | Buka detail transaksi  | `transactionDetailPage` | Timeline status transaksi    |
| 2       | Lihat bukti pembayaran | —                       | Gambar/PDF bukti ditampilkan |
| 3       | Unduh receipt          | `receiptPage`           | PDF diunduh                  |

### 14.3 Real-Time (Socket.io)

| Event                                | Diterima Saat               | Tampilan UI                                     |
| ------------------------------------ | --------------------------- | ----------------------------------------------- |
| `registration:status_update`         | Admin verifikasi anggota    | Swal "Status Pendaftaran Diperbarui" + redirect |
| `new_notification` (PAYMENT_SUCCESS) | Pembayaran diverifikasi     | Refresh data + Swal "Pembayaran Berhasil"       |
| `new_notification` (APPROVAL)        | Pengajuan disetujui         | Swal "Persetujuan Berhasil" + link ke detail    |
| `withdrawals:update`                 | Penarikan disetujui/ditolak | Swal "Pencairan Disetujui/Ditolak"              |
| `financing_applications:update`      | Pinjaman diperbarui         | Swal "Pembaruan Pembiayaan" + link ke detail    |
| `savings:update`                     | Saldo berubah               | Refresh data silently (tanpa toast)             |
| `profile:update`                     | Profil berubah              | Update data profil di context                   |

---

## 15. FLOW 14 — AKUN & PROFIL

**Route:** `accountPage` / `registrationPage` / `detailPendaftaranAnggota` / `resignationCheck` / `termination_progress`

| Langkah | Aksi Pengguna            | Aksi Sistem              | Hasil                                     |
| ------- | ------------------------ | ------------------------ | ----------------------------------------- |
| 1       | Buka halaman Akun        | `UAuth.getProfile()`     | Data profil lengkap (NIK, alamat, foto)   |
| 2       | Edit data diri           | Update via API           | Perubahan profil tersimpan                |
| 3       | Lihat detail pendaftaran | `registrationPage`       | Form pendaftaran awal + status verifikasi |
| 4       | Lihat form detail        | `registrationFormDetail` | Detail semua field pendaftaran            |
| 5       | Cek resignasi            | `resignationCheck`       | Status pengajuan keluar (jika ada)        |
| 6       | Lihat progres terminasi  | `termination_progress`   | Timeline proses keluar anggota            |

> **Catatan:** Jika anggota dalam proses terminasi (`active_termination`), **semua halaman** diintercept dan diarahkan ke `termination_progress` (lihat `EncryptedPage.jsx`).

---

## 16. FLOW 15 — LOGOUT

| Langkah | Aksi Pengguna                            | Aksi Sistem                             | Hasil                           |
| ------- | ---------------------------------------- | --------------------------------------- | ------------------------------- |
| 1       | Klik "Keluar" / "Logout" di Account Page | `authService.logout()`                  | Token dihapus dari localStorage |
| 2       | Socket disconnect                        | `disconnectSocket()`                    | Koneksi WebSocket ditutup       |
| 3       | Redirect ke Landing                      | `window.location.href = "/landingPage"` | Halaman Landing ditampilkan     |
| 4       | Akses halaman terproteksi                | `requiresAuth()` = true                 | Redirect paksa ke Login         |

---

## 17. GLOSARIUM ISTILAH

| Istilah               | Keterangan                                                       |
| --------------------- | ---------------------------------------------------------------- |
| **PUS**               | Paguyuban Usaha Sukses — nama koperasi                           |
| **Simpanan Pokok**    | Setoran wajib pertama saat menjadi anggota                       |
| **Simpanan Sukarela** | Setoran tambahan tanpa batas waktu                               |
| **Tabungan Target**   | Program tabungan untuk tujuan spesifik (Haji, Umrah, Pendidikan) |
| **Arisan**            | Tabungan berkelompok dengan undian pemenang                      |
| **Pinjaman**          | Pembiayaan syariah dengan akad mudharabah/musyarakah             |
| **Jual Beli**         | Transaksi aset/barang melalui koperasi (financing)               |
| **Sukuk**             | Obligasi syariah — produk investasi PUS                          |
| **Pelunasan**         | Pembayaran sisa tagihan/jatuh tempo                              |
| **Bendahaara**        | Pengurus yang memverifikasi pembayaran                           |
| **Pengurus**          | Manajemen koperasi yang menyetujui/menolak pengajuan             |
| **OTP**               | One-Time Password — kode verifikasi sekali pakai                 |
| **Token**             | JWT untuk autentikasi sesi & navigasi halaman                    |
| **Socket**            | Koneksi real-time WebSocket untuk notifikasi                     |

---

## 18. TROUBLESHOOTING

| Masalah                             | Penyebab                           | Solusi                                             |
| ----------------------------------- | ---------------------------------- | -------------------------------------------------- |
| "Kredensial tidak valid" saat login | Email/HP atau password salah       | Cek kembali, atau gunakan "Lupa Password"          |
| "Akun belum aktif"                  | Pengurus belum verifikasi          | Hubungi pengurus untuk verifikasi                  |
| Halaman blank / redirect ke landing | Token route expired (>24 jam)      | Login ulang, navigasi akan regenerate token        |
| "Tidak ada koneksi internet"        | Offline / koneksi putus            | Cek koneksi, coba lagi saat online                 |
| Saldo tidak terupdate               | Backend lambat / socket disconnect | Refresh halaman, atau tunggu auto-reconnect socket |
| Bukti pembayaran tidak muncul       | Upload gagal (file terlalu besar)  | Gunakan file < 5MB, format JPG/PNG                 |
| Halaman error 500                   | Bug / maintenance backend          | Hubungi support, coba lagi nanti                   |

---

## LAMPIRAN: DAFTAR FILE SCREENSHOT

| No  | File                      | Halaman            | Path                                       |
| --- | ------------------------- | ------------------ | ------------------------------------------ |
| 01  | `01-global-splash.png`    | Splash Screen      | `docs/screenshots/01-global-splash.png`    |
| 02  | `02-landing-page.png`     | Landing Page       | `docs/screenshots/02-landing-page.png`     |
| 03  | `03-login-page.png`       | Login              | `docs/screenshots/03-login-page.png`       |
| 04  | `04-register-page.png`    | Registrasi         | `docs/screenshots/04-register-page.png`    |
| 05  | `05-forgot-password.png`  | Lupa Password      | `docs/screenshots/05-forgot-password.png`  |
| 06  | `06-forgot-otp.png`       | Input OTP          | `docs/screenshots/06-forgot-otp.png`       |
| 07  | `07-reset-password.png`   | Reset Password     | `docs/screenshots/07-reset-password.png`   |
| 08  | `08-privacy-policy.png`   | Kebijakan Privasi  | `docs/screenshots/08-privacy-policy.png`   |
| 09  | `09-terms-conditions.png` | Syarat & Ketentuan | `docs/screenshots/09-terms-conditions.png` |

> **Catatan:** Halaman terproteksi (Dashboard, Simpanan, Tabungan, Pinjaman, dll.) belum memiliki screenshot karena membutuhkan sesi login dengan kredensial valid. Screenshot dapat diambil setelah login berhasil menggunakan skrip `scripts/capture-screenshots.mjs`.

---

_Dokumen ini terakhir diperbarui: 2025-11-22_  
_Dibuat untuk keperluan training internal anggota PUS._
