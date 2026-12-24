// 📁 services/profileService.js

import axios from "axios";

// Base URL untuk API
const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || process.env.REACT_APP_API_BASE_URL || "https://localhost:3445/api";

// Create axios instance dengan default config
const apiClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: 10000,
  withCredentials: true,
  headers: {
    "Content-Type": "application/json",
  },
});

// Request interceptor untuk menambahkan token
apiClient.interceptors.request.use(
  (config) => {
    const token = sessionStorage.getItem("authToken") || sessionStorage.getItem("token");
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Response interceptor untuk handle error
apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401 && error.response?.data?.code !== "CURRENT_PASSWORD_INCORRECT") {
      // Token expired atau invalid, redirect ke login
      sessionStorage.removeItem("authToken");
      sessionStorage.removeItem("token");
      window.location.href = "/login";
    }
    return Promise.reject(error);
  }
);

/**
 * Profile Service untuk mengelola data profil anggota
 */
export const profileService = {
  /**
   * Mendapatkan data profil anggota
   * @returns {Promise} Promise yang resolve dengan data profil
   */
  getProfile: async () => {
    try {
      const response = await apiClient.get("/anggota/profil");
      return response.data;
    } catch (error) {
      console.error("Error fetching profile:", error);
      if (error.response?.status === 404) {
        throw new Error("Data anggota tidak ditemukan. Anda belum terdaftar sebagai anggota penuh atau data tidak ada.");
      }
      if (error.response?.data?.message) {
        throw new Error(error.response.data.message);
      }
      throw new Error("Terjadi kesalahan saat memuat data profil.");
    }
  },

  /**
   * Update data profil anggota
   * @param {Object} profileData - Data profil yang akan diupdate
   * @param {string} profileData.full_name - Nama lengkap
   * @param {string} profileData.phone_number - Nomor telepon
   * @param {string} profileData.address - Alamat
   * @returns {Promise} Promise yang resolve dengan data yang diupdate
   */
  changePassword: async (passwordData) => {
    try {
      const response = await apiClient.put("/anggota/profil/password", passwordData);
      return response.data;
    } catch (error) {
      throw new Error(error.response?.data?.message || "Gagal mengubah password. Silakan coba lagi.");
    }
  },

  updateProfile: async (profileData) => {
    try {
      const response = await apiClient.put("/anggota/profil", profileData);
      return response.data;
    } catch (error) {
      console.error("Error updating profile:", error);
      
      // Handle specific error cases
      if (error.response?.status === 400) {
        const errorMessage = error.response.data.message;
        if (errorMessage.includes("wajib diisi")) {
          throw new Error("Semua field wajib diisi dengan benar");
        } else if (errorMessage.includes("telepon")) {
          throw new Error("Format nomor telepon tidak valid");
        } else if (errorMessage.includes("digunakan oleh anggota lain")) {
          throw new Error("Nomor telepon sudah digunakan oleh anggota lain");
        } else {
          throw new Error(errorMessage);
        }
      } else if (error.response?.status === 404) {
        throw new Error("Data anggota tidak ditemukan");
      } else if (error.code === "ECONNABORTED") {
        throw new Error("Timeout - Server tidak merespon");
      } else {
        throw new Error("Terjadi kesalahan saat memperbarui profil");
      }
    }
  },

  /**
   * Update foto profil (avatar) anggota.
   * @param {string} foto - data URL gambar (data:image/jpeg;base64,...) hasil resize
   * @returns {Promise} Promise yang resolve dengan data yang diupdate
   */
  updateProfilePhoto: async (foto) => {
    try {
      const response = await apiClient.put("/anggota/profil/foto", { foto });
      return response.data;
    } catch (error) {
      console.error("Error updating profile photo:", error);
      if (error.response?.status === 400) {
        throw new Error(error.response.data.message || "Foto tidak valid.");
      }
      if (error.response?.status === 404) {
        throw new Error("Data anggota tidak ditemukan");
      }
      if (error.code === "ECONNABORTED") {
        throw new Error("Timeout - Server tidak merespon");
      }
      throw new Error("Terjadi kesalahan saat memperbarui foto profil");
    }
  },

  /**
   * Mapping data dari backend ke frontend format
   * @param {Object} backendData - Data dari backend API
   * @returns {Object} Data dalam format frontend
   */
  mapBackendToFrontend: (backendData) => {
    return {
      nama: backendData.full_name || "",
      email: backendData.email || "",
      telepon: backendData.phone_number || "",
      no_anggota: backendData.member_no || "",
      jabatan: backendData.member_type || "Anggota",
      alamat: backendData.address || "",
      nik_ktp: backendData.nik_ktp || "",
      province_id: backendData.province_id || "",
      city_id: backendData.city_id || "",
      district_id: backendData.district_id || "",
      subdistrict_id: backendData.subdistrict_id || "",
      province_name: backendData.province_name || "",
      city_name: backendData.city_name || "",
      district_name: backendData.district_name || "",
      subdistrict_name: backendData.subdistrict_name || "",
      rt: backendData.rt || "",
      rw: backendData.rw || "",
      // Foto profil (avatar) — utamakan profile_photo_path, fallback selfie lalu KTP
      profile_photo_path: backendData.profile_photo_path || "",
      fotoImg:
        backendData.profile_photo_path ||
        backendData.selfie_photo_path ||
        backendData.ktp_photo_path ||
        "",
      foto_ktp: backendData.ktp_photo_path || "",
      foto_swafoto: backendData.selfie_photo_path || "",
      status_id: backendData.status_id || 1,
      member_type: backendData.member_type || "Anggota Aktif",
      gender: backendData.gender || "-",
      join_date: backendData.join_date || "-",
      // Data Rekening Bank
      bank_account_no: backendData.bank_info?.bank_account_no || "-",
      bank_name: backendData.bank_info?.bank_name || "-",
      account_holder: backendData.bank_info?.account_holder || "-",
      bank_info: backendData.bank_info || null,
      // Data Pekerjaan
      occupation: backendData.employment_info?.occupation || "",
      employer_name: backendData.employment_info?.employer_name || "",
      employer_address: backendData.employment_info?.employer_address || "",
      employment_info: backendData.employment_info || null,
      // Data Kontak Darurat
      contact_name: backendData.emergency_contact_info?.contact_name || "",
      phone_number_emergency: backendData.emergency_contact_info?.phone_number || "",
      relation: backendData.emergency_contact_info?.relation || "",
      emergency_contact_info: backendData.emergency_contact_info || null,
      updated_at: backendData.updated_at || "-",
    };
  },

  /**
   * Mapping data dari frontend ke backend format
   * @param {Object} frontendData - Data dari frontend form
   * @returns {Object} Data dalam format backend API
   */
  mapFrontendToBackend: (frontendData) => {
    return {
      full_name: frontendData.nama?.trim() || "",
      phone_number: frontendData.telepon?.trim() || "",
      address: frontendData.alamat?.trim() || "",
      nik_ktp: frontendData.nik_ktp?.trim() || "",
      province_id: frontendData.province_id || null,
      city_id: frontendData.city_id || null,
      district_id: frontendData.district_id || null,
      subdistrict_id: frontendData.subdistrict_id || null,
      rt: frontendData.rt?.trim() || "",
      rw: frontendData.rw?.trim() || "",
      // Nama wilayah (untuk update ke tabel members)
      province_name: frontendData.province_name?.trim() || "",
      city_name: frontendData.city_name?.trim() || "",
      district_name: frontendData.district_name?.trim() || "",
      subdistrict_name: frontendData.subdistrict_name?.trim() || "",
      // Bank
      bank_name: frontendData.bank_name?.trim() || "",
      bank_account_no: frontendData.bank_account_no?.trim() || "",
      account_holder: frontendData.account_holder?.trim() || "",
      // Pekerjaan
      occupation: frontendData.occupation?.trim() || "",
      employer_name: frontendData.employer_name?.trim() || "",
      employer_address: frontendData.employer_address?.trim() || "",
      // Kontak Darurat
      contact_name: frontendData.contact_name?.trim() || "",
      phone_number_emergency: frontendData.phone_number_emergency?.trim() || "",
      relation: frontendData.relation?.trim() || "",
    };
  },
};

export default profileService;
