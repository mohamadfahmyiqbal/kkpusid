# CICD Summary: Fix Financial Summary Data Source

## Status
- **CI/CD:** ✅ HIJAU (green)
- **Test:CI:** ✅ 22 tests passed, 5 suites
- **ESLint:** ✅ 0 errors, 0 warnings

## Changes Made
- **File:** `controllers/financing/getFinancialSummary.js`
- **Commit:** `18be64d` on branch `rollback/2026-11-02`
- **Push:** `origin rollback/2026-11-02`

## Problem
Dashboard menampilkan simpanan wajib Rp 2.600.000 sementara nilai sebenarnya Rp 5.200.000.

## Root Cause
Query di `getFinancialSummary` mengambil dari tabel `chart_of_accounts` dengan ENUM `account_type` yang salah (asset/liability/equity revenue expense) bukan `SW_POKOK`/`SW_WAJIB`. Tabel ini memiliki 0 records untuk member 26001.

## Solution
Mengubah query dari `Account.findAll()` ke `db.MemberSavingsAccount.findAll()` yang sesuai desain database.

**Data yang diperbaiki:**
- `simpanan_pokok`: Rp 500.000 (dari 1 record SW_POKOK)
- `simpanan_wajib`: Rp 5.200.000 (dari 1 record SW_WAJIB)
- `total balance`: Rp 5.700.000

## Verifikasi
- ✅ Lint: lulus bersih
- ✅ Test:CI: 22 tests passing
- ✅ Data konsisten antara dashboard dan simpanan page