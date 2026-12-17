# Pertanyaan: Dari mana nominal simpanan di card di dapatkan?

## Ringkasan

Nominal di card simpanan (**SimpananScreen**) diambil dari **`MemberSavingsAccount.current_balance`** di database `api.kkpus.id`, bukan dari kategori yang dipilih.

## Detail

- **Kategori** hanya digunakan untuk filter tab navigasi (Pokok/Wajib/SP), bukan sumber nominal
- **Sumber nominal:** tabel `MemberSavingsAccount`, field `current_balance`
- **Dikemas bersama:** info produk dari `SavingsProduct` (name, akad_type, product_code)
- **Endpoint terkait:** `GET /savings/account-detail` (dengan member_id dari auth JWT)

## Flow

1. User membuka SimpananScreen → panggil `USimpanan.getSimpananCategory()` → daftar tab
2. User memilih kategori → `selectedCategory` di-state
3. Card `CardSimpanan` dirender dengan `selectedCategory` + `user`
4. Card mengambil `current_balance` dari `MemberSavingsAccount` per anggota
5. Menampilkan: nama produk, akad type, dan nominal saldo

## Verifikasi

- Dibangun dari kode: `src/pages/simpanan/SimpananScreen.jsx`
- Source backend: `api.kkpus.id/controllers/savings/getAccountDetail.js`
- Model: `api.kkpus.id/models/savings/savings.js` & `savings_products.js`