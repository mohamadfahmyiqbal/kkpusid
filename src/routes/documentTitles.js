import { PAGE_TITLES } from "../components/layout/constants/pageTitles";

export const DOCUMENT_TITLES = {
  globalSplash: "Selamat Datang", landingPage: "Beranda", dashboard: "Beranda",
  accountRegisterPage: "Daftar Akun", authLogin: "Masuk", authForgotPassword: "Lupa Kata Sandi",
  authForgotOtp: "Verifikasi OTP", authResetPassword: "Atur Ulang Kata Sandi",
  notificationPage: "Notifikasi", notificationDetailPage: "Detail Notifikasi",
  billingPage: "Tagihan Saya", invoicePage: "Detail Invoice", accountPage: "Profil Saya",
  transactionDetailPage: "Detail Transaksi", receiptPage: "Bukti Transaksi", articleDetail: "Artikel",
  privacyPolicy: "Kebijakan Privasi", termsConditions: "Syarat dan Ketentuan", termination_progress: "Proses Pengunduran Diri",
  registrationPage: "Pendaftaran Anggota", registrationFormDetail: "Detail Pendaftaran",
  registrationSummary: "Ringkasan Pendaftaran", resignationCheck: "Pengunduran Diri", detailPendaftaranAnggota: "Detail Pendaftaran Anggota",
  simpananPage: "Simpanan", simpananDetailSaldo: "Detail Saldo Simpanan", penarikanSimpananPage: "Penarikan Simpanan",
  jualBeliPage: "Jual Beli", formPengajuanTransaksi: "Pengajuan Transaksi", pelunasanPage: "Pelunasan",
  programPage: "Program", formPengajuanPinjaman: "Pengajuan Pinjaman", arisanPage: "Arisan",
  arisanJoinPage: "Pendaftaran Arisan", arisanConfirmationPage: "Konfirmasi Arisan", formPengajuanArisan: "Pengajuan Arisan",
  tabunganPage: "Tabungan", formPengajuanTabungan: "Pengajuan Tabungan", detailTabungan: "Detail Tabungan",
  setoranTabungan: "Setoran Tabungan", penarikanTabunganPage: "Penarikan Tabungan",
  investasiPage: "Investasi", investasiHalal: "Investasi Halal", detailSukuk: "Detail Sukuk",
  pendanaanSyariah: "Pendanaan Syariah", formPendanaanSyariah: "Pengajuan Pendanaan Syariah",
  trainingPage: "Pelatihan", detailMateri: "Detail Materi", evaluasi: "Evaluasi", ranking: "Peringkat", bacaMateri: "Baca Materi",
};

export function getDocumentTitle(pageName) {
  const title = DOCUMENT_TITLES[pageName] || PAGE_TITLES[pageName]?.title;
  return title ? `${title} | Paguyuban Usaha Sukses` : "Paguyuban Usaha Sukses";
}
