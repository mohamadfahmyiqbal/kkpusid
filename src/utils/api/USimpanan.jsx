// 📁 src/utils/api/USimpanan.js
import http from "./common";

class USimpanan {
  /**
   * Mengambil detail rekening simpanan member berdasarkan kategori (product_code)
   * Digunakan untuk sinkronisasi saldo real-time di halaman penarikan.
   * @param {string} category - Contoh: 'SS_SUKARELA' atau 'SW_POKOK'
   */
  getAccountDetail(params, config = {}) {
    // Menyesuaikan dengan backend yang membutuhkan query params 'category'
    return http.get("/simpanan/account-detail", { ...config, params });
  }

  /**
   * Mengambil riwayat pengajuan penarikan (Withdrawals)
   * Digunakan untuk list riwayat di bagian bawah PenarikanSimpananPage.
   * @param {Object} params - Contoh: { category: 'SS_SUKARELA' }
   */
  getWithdrawalHistory(params, config = {}) {
    return http.get("/simpanan/penarikan/history", { ...config, params });
  }

  /**
   * Mengambil riwayat transaksi simpanan (General/Setoran)
   * @param {Object} params - { category: "Simpanan Pokok" }
   */
  getSavingsHistory(params, config = {}) {
    return http.get("/simpanan/riwayat", { ...config, params });
  }

  /**
   * Mengambil daftar master produk simpanan yang tersedia
   */
  getProducts(config = {}) {
    return http.get("/simpanan/products", config);
  }

  /**
   * Request penarikan / pencairan dana (Transfer atau Tunai)
   * @param {Object} data - Payload berisi amount, method, dan detail tujuan
   */
  requestWithdrawal(data) {
    return http.post("/simpanan/penarikan/request", data);
  }

  /**
   * Mengambil informasi detail rekening simpanan member secara umum
   */
  getSavingsAccountInfo() {
    return http.get("/simpanan/rekening/info");
  }

  /**
   * ==========================
   * DETAIL PENARIKAN SIMPANAN
   * ==========================
   * Digunakan di TransactionDetailPage untuk melihat progres pencairan
   * @param {string|number} withdrawalId
   */
  getWithdrawalDetail(withdrawalId) {
    return http.get(`/simpanan/penarikan/detail/${withdrawalId}`);
  }

  /**
   * Mengambil konfigurasi simpanan (nominal default & minimal)
   */
  getConfig() {
    return http.get("/simpanan/config");
  }
}

const uSimpanan = new USimpanan();

export default uSimpanan;