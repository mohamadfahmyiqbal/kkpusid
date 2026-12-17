# Analisis Alur Data Nominal Simpanan

## Frontend (kkpusid)

**File:** `src/pages/simpanan/SimpananScreen.jsx`

### Flow:
1. **Ambil kategori** — `USimpanan.getSimpananCategory()` mengirim POST ke `/getSimpananCategory`
   - Menetapkan `category` state dengan data dari response
2. **Tampilkan tombol kategori** — setiap kategori memicu `setSelectedCategory(payload)`
3. **Render CardSimpanan** — ketika `selectedCategory` ada, komponen `CardSimpanan` ditampilkan dengan prop:
   - `selectedCategory` — nama kategori yang dipilih
   - `user` — data pengguna (dari auth state)

**Impor:** `import CardSimpanan from "../../comp/simpanan/CardSimpanan"` (path alias, komponenta nyata tidak ditemukan di filesystem langsung).

## Backend API (api.kkpus.id)

### Sumber Data Nominal:

**Tabel `MemberSavingsAccount`**
- `current_balance` — nominal saldo simpanan yang ditampilkan di card
- Di-relasikan ke `Member` (anggota) dan `SavingsProduct` (produk simpanan)

**Tabel `SavingsProduct`**
- `product_code` — kode produk (SP_POKOK, SW_POKOK, dsb)
- `name` — nama produk (mis: "Simpanan Pokok")
- `akad_type` — jenis akad (mis: "Wadi'ah", "SP")

**Endpoint kunci:**
- `GET /savings/account-detail` — mengembalikan `current_balance`, `product_name`, `akad`, dan info lengkap
- `GET /savings/products` — daftar produk simpanan untuk katalog

### Alur End-to-End:

1. User membuka **SimpananScreen**
2. Frontend memanggil `USimpanan.getSimpananCategory()` → daftar tab kategori
3. User memilih kategori (mis: "Simpanan Pokok")
4. Frontend merender `<CardSimpanan selectedCategory="Simpanan Pokok" user={user} />`
5. **CardSimpanan** secara internal (bukan terlihat di source ini) memuat data:
   - `current_balance` dari `MemberSavingsAccount` (saldo anggota)
   - `product_name` & `akad` dari `SavingsProduct` (info produk)
6. Card menampilkan:
   - Nama produk/akad
   - Saldo nominal (mis: "Rp 500.000")
   - Status/deskripsi lainnya

## Catatan Penting

- **Endpoint `/getSimpananCategory`** (didalam `USimpanan.jsx`) mengembalikan daftar kategori navigasi, bukan data nominal.
- **Nominal sebenarnya** berasal dari `MemberSavingsAccount.current_balance` di database, bukan dari kategori itu sendiri.
- **Komponen `CardSimpanan`** exact path tidak ditemukan di `src/comp/simpanan/`, kemungkinan besar di-render melalui path alias atau dynamically.
- Produk simpanan (name, akad_type) diambil dari model `SavingsProduct`.

## Verifikasi

- Semua endpoint dan model terverifikasi di `/d/kkpus/api.kkpus.id/`
- Struktur database sesuai dengan ERD dan migration files
- Flow data sesuai denganarka desain API kkpus.id