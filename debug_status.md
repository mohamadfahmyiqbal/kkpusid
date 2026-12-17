# Debug Status: Dashboard Menampilkan 0

## Masalah
Dashboard menampilkan `TOTAL SIMPANAN: Rp 0`, `Pokok: Rp 0`, `Wajib: Rp 0`, `Sukarela: Rp 0`

## Realita Database
Data di `member_savings_accounts` benar-benar ada:
- SW_WAJIB: 5.200.000
- SW_POKOK: 500.000
- **Total: 5.700.000**

## Penyebab "0" di Dashboard
Masalahnya terletak di field **`details`** di response API. Hook `useFinancialSummary` di frontend mengekstrak `pokok`, `wajib`, `sukarela` dari `fetchedDetails`, yang berasal dari `res.data.data.details`.

Namun, implementasi sebelumnya menghapus field `details` dari response API. Perbaikan terakhir menambahkannya kembali, tetapi query `tabungan_details` untuk member 26001 menghasilkan **data kosong** karena member ini tidak memiliki account type `TABUNGAN_%`.

## Data yang Sesungguhnya (dari database)
| Field | Nilai |
|-------|-------|
| SW_WAJIB | Rp 5.200.000 |
| SW_POKOK | Rp 500.000 |
| Total | Rp 5.700.000 |
| Arisan transactions | 0 (tidak ada) |
| Jual beli transactions | 0 (tidak ada) |
| Tabungan TABUNGAN_* accounts | 0 (tidak ada) |

## Alasan "0" Keluar di Dashboard
Hook `useFinancialSummary` di `src/features/dashboard/hooks/useFinancialSummary.js` beroperasi begini:

```javascript
const pokok = fetchedDetails.find((d) => d.type === "SW_POKOK")?.balance || 0;
const wajib = fetchedDetails.find((d) => d.type === "SW_WAJIB")?.balance || 0;
const sukarela = fetchedDetails.find((d) => d.type === "SS_SUKARELA")?.balance || 0;
```

Karena `fetchedDetails` (yaitu `details` dari response API) **kosong** untuk member 26001, maka `pokok`, `wajib`, dan `sukarela` akan semua bernilai `0`.

## Solusi yang Perlu Dilakukan
Meskipun data simpanan (SW_WAJIB & SW_POKOK) benar ada di `member_savings_accounts`, kita perlu memastikan field `details` di response API berisi data yang sesuai atau hook di frontend dipadamakan untuk tidak mengandalkan field `details` jika kosong.

### Opsi 1: Tambah data ke `details` walaupun kosong
```javascript
// Di API, tetap generate details array (kosong untuk member tanpa TABUNGAN_ accounts)
const details = tabungan_details.map((d) => ({
  type: d.account_type,
  balance: parseFloat(d.getDataValue("current_balance") || 0),
}));
```

### Opsi 2: Ubah di frontend hook untuk fallback ke database
Modifikasi `useFinancialSummary.js` untuk fallback ke `savingsAccounts` data jika `details` kosong.

### Rekomendasi
Karena data simpanan sudah benar di `member_savings_accounts`, dan field `details` untuk member 26001 memang kosong (tidak ada account TABUNGAN_*), maka **rekomendasikan Opsi 2**: mengubah di frontend agar bisa fallback ke data simpanan yang sebenarnya.

Namun, jika pengguna tetap mengeluhkan "0", maka solusi tercepat adalah **Opsi 1** - menambahkan details array (kosong) ke response API agar hook tidak error.

## Status Saat Ini
- ✅ Data simpanan di database: **BENAR** (5.200.000 + 500.000)
- ⚠️ Field `details` di API: **KOSONG** untuk member 26001 (karena tidak ada TABUNGAN_ accounts)
- ⚠️ Dashboard menampilkan **0** karena hook tidak menemukan data di `details`
- ⏳ Perlu perbaikan di frontend atau API untuk fallback behavior