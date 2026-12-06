/**
 * visual-matrix.mjs
 *
 * Synthetic authenticated visual verification across Chromium, Firefox and
 * WebKit at mobile (375x812) and desktop (1440x900) viewports.
 *
 * - Injects a real-shaped (unsigned) JWT into sessionStorage before navigation.
 * - Mocks every API response with page.route so no backend is required.
 * - Measures horizontal overflow, page wrapper widths, duplicate page headings
 *   and leftover loading spinners, then saves a viewport screenshot per
 *   route/viewport/browser.
 * - Diagnostic only: inspect the report and verify interactions separately.
 *
 * Usage:
 *   node e2e/visual-matrix.mjs
 *
 * Optional env:
 *   BASE_URL=http://localhost:5000
 *   VM_BROWSERS=chromium,firefox,webkit
 *   VM_VIEWPORTS=375x812,1440x900
 *   VM_ROUTES=simpananPage,investasiPage
 *   VM_OUT=/path/to/visual-matrix-output
 */

import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import http from "node:http";
import { chromium, firefox, webkit } from "playwright";

const BASE_URL = process.env.BASE_URL || "http://localhost:5000";
const OUT_DIR =
  process.env.VM_OUT ||
  path.join(os.tmpdir(), "kkpusid-visual-matrix");
const SCREENSHOT_DIR = OUT_DIR;
const REPORT_FILE = path.join(OUT_DIR, "report.json");
const RESULTS_FILE = path.join(OUT_DIR, "results.jsonl");

const JWT_HEADER = { alg: "none", typ: "JWT", ver: "1.0" };
const TTL_MS = 24 * 60 * 60 * 1000;

/* -------------------------------------------------------------------------- */
/* JWT helpers (mirror src/utils/helpers.js jwtEncode)                        */
/* -------------------------------------------------------------------------- */

function encodeBase64URL(obj) {
  const jsonString = JSON.stringify(obj);
  const uriEncoded = encodeURIComponent(jsonString);
  const base64 = Buffer.from(uriEncoded, "utf8").toString("base64");
  return base64.replace(/=/g, "").replace(/\+/g, "-").replace(/\//g, "_");
}

function routeToken(payload) {
  const enhanced = {
    ...payload,
    _v: "1.0",
    _ts: Date.now(),
    _exp: Date.now() + TTL_MS,
    _src: "visual-matrix",
  };
  // Unsigned JWT with empty signature, exactly like jwtEncode().
  return `${encodeBase64URL(JWT_HEADER)}.${encodeBase64URL(enhanced)}.`;
}

function authToken() {
  // Standard base64url JWT so jwt-decode can parse it in ProfileContext/App.
  const header = Buffer.from(
    JSON.stringify({ alg: "HS256", typ: "JWT" }),
  ).toString("base64url");
  const payload = Buffer.from(
    JSON.stringify({
      sub: "1",
      id: 1,
      member_id: 1,
      registration_id: 1,
      role: "ANGGOTA",
      full_name: "Budi Santoso",
      exp: Math.floor(Date.now() / 1000) + 24 * 60 * 60,
    }),
  ).toString("base64url");
  return `${header}.${payload}.synthetic-signature`;
}

/* -------------------------------------------------------------------------- */
/* Fixtures                                                                   */
/* -------------------------------------------------------------------------- */

const PROFILE = {
  success: true,
  data: {
    member_id: 1,
    id: 1,
    registration_id: 1,
    full_name: "Budi Santoso",
    name: "Budi Santoso",
    email: "budi.santoso@example.com",
    phone_number: "000000000000",
    nik_ktp: "0000000000000000",
    nik: "0000000000000000",
    address: "Synthetic test address",
    member_no: "AGT-0001",
    member_code: "AGT-0001",
    member_type: "Anggota Aktif",
    status: "AKTIF",
    status_id: 1,
    role: "ANGGOTA",
    active_termination: false,
    join_date: "2024-01-15",
    gender: "Laki-laki",
    profile_photo_path: "",
    selfie_photo_path: "",
    ktp_photo_path: "",
    province_name: "Jawa Barat",
    city_name: "Kota Bandung",
    district_name: "Coblong",
    subdistrict_name: "Dago",
    rt: "001",
    rw: "002",
    bank_info: {
      bank_name: "Bank Syariah Indonesia",
      bank_account_no: "1234567890",
      account_holder: "Budi Santoso",
    },
    employment_info: {
      occupation: "Wiraswasta",
      employer_name: "CV Berkah Mandiri",
      employer_address: "Jl. Soekarno Hatta No. 1, Bandung",
    },
    emergency_contact_info: {
      contact_name: "Siti Aminah",
      phone_number: "000000000000",
      relation: "Istri",
    },
    updated_at: "2026-11-01T08:00:00.000Z",
  },
};

const SIMPANAN_PRODUCTS = {
  status: true,
  data: [
    {
      product_code: "SS_POKOK",
      product_name: "Simpanan Pokok",
      description: "Simpanan wajib pertama saat menjadi anggota",
      min_amount: 100000,
    },
    {
      product_code: "SS_WAJIB",
      product_name: "Simpanan Wajib",
      description: "Simpanan rutin bulanan anggota",
      min_amount: 50000,
    },
    {
      product_code: "SS_SUKARELA",
      product_name: "Simpanan Sukarela",
      description: "Simpanan fleksibel yang dapat ditarik kapan saja",
      min_amount: 10000,
    },
  ],
};

const ACCOUNT_DETAIL = {
  status: true,
  data: {
    member_name: "Budi Santoso",
    product_name: "Simpanan Sukarela",
    balance: 2750000,
    account_no: "SS-0001-0001",
    billItemIds: [],
  },
};

const SIMPANAN_RIWAYAT = {
  status: true,
  data: [
    {
      id: 1,
      type: "DEPOSIT",
      amount: 500000,
      description: "Setoran Simpanan Sukarela",
      notes: "Setoran via transfer bank",
      reference_no: "TRX-20261101-001",
      status: "SUCCESS",
      created_at: "2026-11-01T09:15:00.000Z",
    },
    {
      id: 2,
      type: "WITHDRAWAL",
      amount: 250000,
      description: "Penarikan Simpanan Sukarela",
      notes: "Pencairan ke rekening bank",
      reference_no: "TRX-20261020-004",
      status: "SUCCESS",
      created_at: "2026-10-20T11:30:00.000Z",
    },
    {
      id: 3,
      type: "DEPOSIT",
      amount: 1000000,
      description: "Setoran Awal Simpanan",
      notes: "",
      reference_no: "TRX-20261001-002",
      status: "SUCCESS",
      created_at: "2026-10-01T08:00:00.000Z",
    },
  ],
};

const WITHDRAWAL_HISTORY = {
  status: true,
  data: [
    {
      withdrawal_id: 11,
      amount: 250000,
      status: "COMPLETED",
      method: "TRANSFER",
      created_at: "2026-10-20T11:30:00.000Z",
    },
    {
      withdrawal_id: 12,
      amount: 150000,
      status: "PENDING",
      method: "TRANSFER",
      created_at: "2026-11-02T09:00:00.000Z",
    },
  ],
};

const WITHDRAWAL_DETAIL = {
  status: true,
  data: {
    id: 11,
    withdrawal_id: 11,
    amount: 250000,
    amount_requested: 250000,
    status: "WITHDRAWN",
    method: "TRANSFER",
    category: "Simpanan Sukarela",
    account: { product: { name: "Simpanan Sukarela" } },
    member: {
      id: 1,
      full_name: "Budi Santoso",
      name: "Budi Santoso",
      member_no: "AGT-0001",
      member_code: "AGT-0001",
      email: "budi.santoso@example.com",
      member_type: "Anggota Aktif",
    },
    bank_name: "Bank Syariah Indonesia",
    bank_account_no: "1234567890",
    bank_account_name: "Budi Santoso",
    no_rekening: "1234567890",
    notes: "Pencairan disetujui",
    createdAt: "2026-10-20T11:30:00.000Z",
    created_at: "2026-10-20T11:30:00.000Z",
    approval_status: {
      is_approved_pengawas: true,
      is_approved_ketua: true,
      is_approved_bendahara: true,
    },
  },
};

const FINANCING_DETAIL = {
  status: true,
  data: {
    financing_id: "FIN-0001",
    id: "FIN-0001",
    amount_requested: 5000000,
    amount: 5000000,
    status: "APPROVED",
    category: "Pendanaan Syariah UMKM",
    akad_type: "Murabahah",
    business_name: "CV Berkah Mandiri",
    business_sector: "Perdagangan",
    business_address: "Jl. Soekarno Hatta No. 1, Bandung",
    estimated_yearly_turnover: 240000000,
    estimated_monthly_turnover: 20000000,
    purpose: "Penambahan modal usaha",
    investor_profit_share: 5,
    cooperation_months: 12,
    monthly_installment: 450000,
    metode_pencairan: "Transfer",
    bank_tujuan: "Bank Syariah Indonesia",
    no_rekening: "1234567890",
    member: {
      id: 1,
      full_name: "Budi Santoso",
      name: "Budi Santoso",
      member_no: "AGT-0001",
      member_code: "AGT-0001",
      email: "budi.santoso@example.com",
    },
    member_id: 1,
    createdAt: "2026-10-01T08:00:00.000Z",
    created_at: "2026-10-01T08:00:00.000Z",
    approval_status: {
      is_approved_pengawas: true,
      is_approved_ketua: true,
      is_approved_bendahara: true,
    },
    is_approved_pengawas: true,
    is_approved_ketua: true,
    is_approved_bendahara: true,
  },
};

const INVOICE_DETAIL = {
  status: true,
  data: {
    invoice_no: "INV/2026/0001",
    full_name: "Budi Santoso",
    member_no: "AGT-0001",
    createdAt: "2026-11-01T08:00:00.000Z",
    status: "UNPAID",
    details: [
      { description: "Simpanan Pokok", amount: 100000 },
      { description: "Simpanan Wajib November 2026", amount: 50000 },
    ],
    total_amount: 150000,
    payment_type: null,
    settlement_time: null,
  },
};

const NOTIFICATIONS = {
  list: [
    {
      id: 1,
      notification_id: 1,
      title: "Pengajuan Pembiayaan Disetujui",
      content:
        "Pengajuan pembiayaan Anda telah disetujui dan siap melanjutkan ke tahap akad.",
      sent_at: "2026-11-03T08:00:00.000Z",
      sent_datetime: "2026-11-03T08:00:00.000Z",
      status: "unread",
      type: "transaction",
    },
    {
      id: 2,
      notification_id: 2,
      title: "Pembayaran Angsuran Masuk",
      content:
        "Pembayaran angsuran bulan ini telah berhasil diterima dan tercatat di sistem.",
      sent_at: "2026-11-01T10:30:00.000Z",
      sent_datetime: "2026-11-01T10:30:00.000Z",
      status: "read",
      type: "payment",
    },
    {
      id: 3,
      notification_id: 3,
      title: "Pelatihan Usaha Tersedia",
      content:
        "Modul pelatihan usaha terbaru sudah bisa diakses dari dashboard Anda.",
      sent_at: "2026-10-28T09:00:00.000Z",
      sent_datetime: "2026-10-28T09:00:00.000Z",
      status: "unread",
      type: "announcement",
    },
  ],
};

const CURRICULUMS = {
  WAJIB: [
    {
      curriculum_id: 1,
      curriculum_name: "Literasi Keuangan Syariah",
      description:
        "Memahami prinsip dasar keuangan syariah, akad, dan etika bermuamalah.",
      materials_count: 2,
      progress: 50,
    },
    {
      curriculum_id: 2,
      curriculum_name: "Manajemen Usaha Mikro",
      description:
        "Dasar-dasar pengelolaan usaha mikro: pencatatan, arus kas, dan pemasaran.",
      materials_count: 3,
      progress: 0,
    },
  ],
  REGULER: [
    {
      curriculum_id: 3,
      curriculum_name: "Digital Marketing UMKM",
      description:
        "Strategi pemasaran digital untuk meningkatkan jangkauan pelanggan usaha kecil.",
      materials_count: 4,
      progress: 100,
    },
  ],
};

const MATERIALS = {
  status: true,
  data: [
    {
      material_id: 1,
      material_title: "Prinsip Dasar Keuangan Syariah",
      duration: "15 Menit",
      content_url: "/assets/docs/materi-1.pdf",
      description:
        "<p>Keuangan syariah berlandaskan pada prinsip keadilan, transparansi, dan larangan riba. Materi ini membahas akad-akad dasar seperti murabahah, mudharabah, dan musyarakah.</p><p>Setelah mempelajari materi ini, peserta diharapkan mampu menjelaskan perbedaan antara sistem bunga dan bagi hasil.</p>",
      curriculum: {
        curriculum_name: "Literasi Keuangan Syariah",
        description:
          "Memahami prinsip dasar keuangan syariah, akad, dan etika bermuamalah.",
      },
      evaluations: [{ evaluation_id: 1, passed: true, score: 85 }],
      notes: [{ note_content: "Catatan: pahami perbedaan riba dan bagi hasil." }],
    },
    {
      material_id: 2,
      material_title: "Etika Bermuamalah",
      duration: "20 Menit",
      content_url: "/assets/docs/materi-2.pdf",
      description:
        "<p>Etika bermuamalah mencakup kejujuran, amanah, dan tanggung jawab dalam setiap transaksi.</p>",
      curriculum: {
        curriculum_name: "Literasi Keuangan Syariah",
        description:
          "Memahami prinsip dasar keuangan syariah, akad, dan etika bermuamalah.",
      },
      evaluations: [],
      notes: [],
    },
  ],
};

const MATERIAL_DETAIL = {
  status: true,
  data: {
    material_id: 1,
    material_title: "Prinsip Dasar Keuangan Syariah",
    duration: "15 Menit",
    content_url: "/assets/docs/materi-1.pdf",
    description:
      "<p>Keuangan syariah berlandaskan pada prinsip keadilan, transparansi, dan larangan riba. Materi ini membahas akad-akad dasar seperti murabahah, mudharabah, dan musyarakah.</p><p>Setelah mempelajari materi ini, peserta diharapkan mampu menjelaskan perbedaan antara sistem bunga dan bagi hasil.</p>",
    curriculum: {
      curriculum_name: "Literasi Keuangan Syariah",
      description:
        "Memahami prinsip dasar keuangan syariah, akad, dan etika bermuamalah.",
    },
    quiz_questions: [
      {
        id: 1,
        question: "Apa yang dimaksud dengan riba?",
        options: [
          "Bagi hasil usaha",
          "Tambahan tanpa imbalan yang sah",
          "Pinjaman tanpa jaminan",
        ],
      },
      {
        id: 2,
        question: "Akad bagi hasil disebut?",
        options: ["Murabahah", "Mudharabah", "Ijarah"],
      },
    ],
    evaluations: [],
  },
};

const RANKINGS = {
  status: true,
  data: [
    {
      rank_position: 1,
      total_score: 980,
      completed_materials: 30,
      member: { full_name: "Siti Aminah" },
    },
    {
      rank_position: 2,
      total_score: 940,
      completed_materials: 28,
      member: { full_name: "Ahmad Fauzi" },
    },
    {
      rank_position: 3,
      total_score: 900,
      completed_materials: 26,
      member: { full_name: "Rina Wulandari" },
    },
    {
      rank_position: 4,
      total_score: 860,
      completed_materials: 24,
      member: { full_name: "Budi Santoso" },
    },
  ],
};

const MY_RANKING = {
  status: true,
  data: {
    rank_position: 4,
    total_score: 860,
    completed_materials: 24,
    member: { full_name: "Budi Santoso" },
  },
};

const LANDING = {
  services: {
    success: true,
    data: [
      {
        id: 1,
        title: "Pinjaman Lunak",
        description: "Pembiayaan sesuai syariah untuk usaha Anda.",
        icon: "FaHandHoldingUsd",
        color: "#2F80ED",
      },
      {
        id: 2,
        title: "Pelatihan Usaha",
        description: "Tingkatkan kapasitas bisnis bersama mentor.",
        icon: "FaChalkboardTeacher",
        color: "#00B894",
      },
      {
        id: 3,
        title: "Simpanan Syariah",
        description: "Kelola simpanan dengan aman dan berkah.",
        icon: "FaPiggyBank",
        color: "#F2994A",
      },
    ],
  },
  stats: {
    success: true,
    data: {
      active_members: 1250,
      financed_businesses: 850,
      satisfaction_rate: 98,
      cities: 25,
    },
  },
  about: {
    success: true,
    data: {
      title: "Membangun Ekonomi Umat",
      description:
        "Paguyuban Usaha Sukses hadir sebagai wadah koperasi modern yang berfokus pada pemberdayaan ekonomi umat.",
      vision: "Menjadi koperasi syariah terpercaya.",
      mission: "Memberdayakan usaha anggota secara berkelanjutan.",
    },
  },
  contact: {
    success: true,
    data: {
      phone: "000000000000",
      email: "contact@example.com",
      address: "Bandung, Jawa Barat",
    },
  },
  content: {
    success: true,
    data: {
      hero: {
        badge: "Koperasi & Layanan Pembiayaan Usaha Syariah",
        title: "Paguyuban Usaha",
        subtitle: "Sukses",
        description:
          "Jadikan transaksi usaha Anda sesuai syariat Islam, demi keberkahan dunia dan akhirat.",
        buttons: [
          { label: "Lihat Layanan", action: "layanan", variant: "main" },
          { label: "Tentang Kami", action: "tentang", variant: "outline" },
        ],
        features: [
          { icon: "FaCheckCircle", text: "Sesuai Syariah" },
          { icon: "FaShieldAlt", text: "Aman & Terpercaya" },
          { icon: "FaHandshake", text: "Berkah & Bermanfaat" },
        ],
      },
    },
  },
};

const SUKUK_CATALOG = {
  success: true,
  data: [
    {
      issue_id: 1,
      issue_name: "Sukuk Ritel SR-021",
      issuer: "Pemerintah Republik Indonesia",
      type: "Sukuk Ritel",
      coupon: "6.10%",
      start_date: "2026-11-01",
      end_date: "2029-11-01",
      total_amount: 5000000000,
      min_investment: 1000000,
      price: 100,
      status: "OPEN",
    },
    {
      issue_id: 2,
      issue_name: "Sukuk Korporasi Berkah",
      issuer: "PT Berkah Infrastruktur",
      type: "Sukuk Korporasi",
      coupon: "8.25%",
      start_date: "2026-10-01",
      end_date: "2028-10-01",
      total_amount: 2000000000,
      min_investment: 500000,
      price: 100,
      status: "OPEN",
    },
  ],
};

const SUKUK_PORTFOLIO = {
  success: true,
  data: [
    {
      order_id: 1,
      issue_name: "Sukuk Ritel SR-021",
      nominal: 1000000,
      status: "ACTIVE",
      invested_at: "2026-10-15",
    },
  ],
};

const SUKUK_DETAIL = {
  success: true,
  data: {
    issue_id: 1,
    issue_name: "Sukuk Ritel SR-021",
    issuer: "Pemerintah Republik Indonesia",
    type: "Sukuk Ritel",
    coupon: "6.10%",
    start_date: "2026-11-01",
    end_date: "2029-11-01",
    total_amount: 5000000000,
    min_investment: 1000000,
    price: 100,
    status: "OPEN",
  },
};

/* -------------------------------------------------------------------------- */
/* API mocking                                                                */
/* -------------------------------------------------------------------------- */

const CORS_JSON_HEADERS = {
  "content-type": "application/json; charset=utf-8",
  "access-control-allow-headers": "*",
  "access-control-allow-methods": "*",
  "access-control-expose-headers": "*",
  "access-control-allow-credentials": "true",
  "cache-control": "no-store",
};

function withOrigin(request, headers = {}) {
  const origin = request.headers()["origin"] || "*";
  return {
    ...CORS_JSON_HEADERS,
    // Reflect Origin because the axios clients send withCredentials: true.
    "access-control-allow-origin": origin,
    ...headers,
  };
}

function jsonResponse(request, body, status = 200) {
  return {
    status,
    headers: withOrigin(request),
    body: JSON.stringify(body),
  };
}

function isApiRequest(url) {
  try {
    const u = new URL(url);
    if (u.hostname === "api.kkpus.id") return true;
    // Backend origin used by src/utils/api/common.js.
    if (u.port === "3445") return true;
    // Only the backend's own /api prefix counts. Source modules live under
    // paths like /src/utils/api/... and must never be mocked.
    if (u.pathname === "/api" || u.pathname.startsWith("/api/")) return true;
    return false;
  } catch {
    return false;
  }
}

function apiPath(url) {
  const u = new URL(url);
  let p = u.pathname;
  const idx = p.indexOf("/api/");
  if (idx >= 0) p = p.slice(idx + 4);
  else if (p === "/api") p = "/";
  if (!p.startsWith("/")) p = `/${p}`;
  return p;
}

function genericEmpty() {
  return {
    status: true,
    success: true,
    data: [],
    list: [],
    value: undefined,
    config: {},
  };
}

function fixtureFor(request) {
  const url = request.url();
  const method = request.method();
  const p = apiPath(url);
  const search = new URL(url).searchParams;
  const type = (search.get("type") || "").toUpperCase();

  /* Profile / account ------------------------------------------------------ */
  if (p === "/anggota/profil") return PROFILE;
  if (p.startsWith("/anggota/")) {
    return { status: true, success: true, data: PROFILE.data };
  }

  /* Savings --------------------------------------------------------------- */
  if (p === "/simpanan/products") return SIMPANAN_PRODUCTS;
  if (p === "/simpanan/account-detail") return ACCOUNT_DETAIL;
  if (p === "/simpanan/riwayat") return SIMPANAN_RIWAYAT;
  if (p === "/simpanan/penarikan/history") return WITHDRAWAL_HISTORY;
  if (/^\/simpanan\/penarikan\/detail\//.test(p)) return WITHDRAWAL_DETAIL;
  if (p === "/simpanan/rekening/info") {
    return { status: true, data: ACCOUNT_DETAIL.data };
  }
  if (p === "/simpanan/config") {
    return {
      status: true,
      data: { min_amount: 10000, max_amount: 10000000, fee: 0 },
    };
  }

  /* Billing / invoice ------------------------------------------------------ */
  if (p === "/billing/list/pending") return { status: true, data: [] };
  if (p === "/billing/list/history") return { status: true, data: [] };
  if (p === "/billing/invoice/details") return INVOICE_DETAIL;
  if (p === "/billing/cooperative-banks") {
    return {
      status: true,
      data: [
        {
          bank_name: "Bank Syariah Indonesia",
          bank_account_no: "1234567890",
          account_holder: "Koperasi PUS",
        },
      ],
    };
  }
  if (p === "/billing/payment-fees") {
    return { status: true, data: { admin_fee: 0, payment_fee: 0 } };
  }
  if (p.startsWith("/billing/")) {
    return { status: true, success: true, data: {} };
  }

  /* Notifications ---------------------------------------------------------- */
  if (p.startsWith("/notifikasi/") || p === "/notifikasi") return NOTIFICATIONS;
  if (
    p.startsWith("/notification") ||
    p.startsWith("/push/")
  ) {
    if (p.includes("vapid")) {
      return { success: true, publicKey: "synthetic-vapid-key" };
    }
    return NOTIFICATIONS;
  }

  /* Config ---------------------------------------------------------------- */
  if (p === "/config/config/passing_grade") {
    return { success: true, value: 70 };
  }
  if (p === "/config/config/total_modules") {
    return { success: true, value: 30 };
  }
  if (p === "/config/config") {
    return {
      success: true,
      config: {
        "pendanaan.min_omset_tahunan": 10000000,
        "pendanaan.min_target_dana": 5000000,
      },
      data: {
        min_omset_tahunan: 10000000,
        min_target_dana: 5000000,
      },
    };
  }
  if (p.startsWith("/config/")) return { success: true, value: null };

  /* Training -------------------------------------------------------------- */
  if (p === "/training/curriculums") {
    const list = CURRICULUMS[type] || [...CURRICULUMS.WAJIB, ...CURRICULUMS.REGULER];
    return { status: true, data: list };
  }
  if (/^\/training\/curriculums\/[^/]+\/materials$/.test(p)) return MATERIALS;
  if (/^\/training\/materials\/[^/]+$/.test(p)) return MATERIAL_DETAIL;
  if (p === "/training/rankings") return RANKINGS;
  if (p === "/training/my-ranking") return MY_RANKING;
  if (p === "/training/notes") return { status: true, data: { ok: true } };
  if (p === "/training/evaluations") {
    return { status: true, data: { score: 85, passed: true } };
  }
  if (p.startsWith("/training/")) {
    return { status: true, success: true, data: [] };
  }

  /* Landing -------------------------------------------------------------- */
  if (p === "/landing/services") return LANDING.services;
  if (p === "/landing/stats") return LANDING.stats;
  if (p === "/landing/about") return LANDING.about;
  if (p === "/landing/contact") return LANDING.contact;
  if (p === "/landing/content") return LANDING.content;
  if (p.startsWith("/landing/")) return { success: true, data: {} };

  /* Investment / financing ------------------------------------------------ */
  if (p === "/financing/sukuk/catalog") return SUKUK_CATALOG;
  if (p === "/financing/sukuk/portfolio") return SUKUK_PORTFOLIO;
  if (/^\/financing\/sukuk\/detail\//.test(p)) return SUKUK_DETAIL;
  if (/^\/financing\/sukuk\/order\//.test(p)) {
    return { status: true, success: true, data: { order_id: 1, status: "ACTIVE" } };
  }
  if (p === "/financing/history") return { status: true, data: [] };
  if (/^\/financing\/detail\//.test(p)) return FINANCING_DETAIL;
  if (p.startsWith("/financing/")) {
    return { status: true, success: true, data: {} };
  }
  if (p === "/investasi/portofolio/summary") {
    return {
      status: true,
      data: {
        total_investment: 2500000,
        total_return: 150000,
        active_orders: 2,
        products: [],
      },
    };
  }
  if (p === "/investasi/produk/list") {
    return { status: true, data: SUKUK_CATALOG.data };
  }
  if (p.startsWith("/investasi/")) {
    return { status: true, success: true, data: [] };
  }

  /* Financial / regions --------------------------------------------------- */
  if (p === "/financial/summary") {
    return {
      status: true,
      data: { total_savings: 2750000, total_financing: 5000000 },
    };
  }
  if (p === "/financial/history") return { status: true, data: [] };
  if (p.startsWith("/regions/")) return { status: true, data: [] };
  if (p === "/content/articles") return { success: true, data: Array.from({ length: 6 }, (_, i) => ({ title: `Artikel contoh ${i + 1}`, text: "Konten sintetis untuk pengujian responsif." })) };
  if (p.startsWith("/content/")) return { success: true, data: [] };

  /* Fallback -------------------------------------------------------------- */
  return genericEmpty();
}

async function installApiMock(context) {
  await context.route("**/*", async (route) => {
    const request = route.request();
    const url = request.url();

    if (!isApiRequest(url)) {
      if (new URL(url).origin !== new URL(BASE_URL).origin) {
        await route.abort();
        return;
      }
      await route.continue().catch(() => {});
      return;
    }

    if (request.method() === "OPTIONS") {
      await route
        .fulfill({
          status: 204,
          headers: withOrigin(request),
          body: "",
        })
        .catch(() => {});
      return;
    }

    const body = fixtureFor(request);
    if (process.env.VM_DEBUG) {
      console.error(
        `[mock] ${request.method()} ${url} -> ${JSON.stringify(body).slice(0, 120)}`,
      );
    }
    await route
      .fulfill(jsonResponse(request, body))
      .catch(() => {});
  });
}

async function installIsolation(context) {
  await context.routeWebSocket(/.*/, (socket) => socket.close());
  await installApiMock(context);
}

/* -------------------------------------------------------------------------- */
/* Route definitions                                                          */
/* -------------------------------------------------------------------------- */

const ROUTES = [
  /* GROUP 4 — Simpanan */
  {
    name: "simpananPage",
    payload: { page: "simpananPage" },
    root: ".simpanan-page-container",
  },
  {
    name: "simpananDetailSaldo",
    payload: {
      page: "simpananDetailSaldo",
      category: "SS_SUKARELA",
      displayName: "Simpanan Sukarela",
      return: "simpananPage",
    },
    root: 'input[placeholder="Cari transaksi..."]',
  },
  {
    name: "penarikanSimpananPage",
    payload: {
      page: "penarikanSimpananPage",
      category: "SS_SUKARELA",
      displayName: "Simpanan Sukarela",
      return: "simpananPage",
    },
    root: 'text=Form Pengajuan Pencairan',
  },

  /* GROUP 8 — Investasi */
  {
    name: "investasiPage",
    payload: { page: "investasiPage" },
    root: ".investasi-page-container",
  },
  {
    name: "investasiHalal",
    payload: { page: "investasiHalal" },
    root: ".investasi-halal-container",
  },
  {
    name: "detailSukuk",
    payload: { page: "detailSukuk", sukukId: 1 },
    root: ".sukuk-detail-wrapper",
  },
  {
    name: "pendanaanSyariah",
    payload: { page: "pendanaanSyariah" },
    root: ".investasi-wrapper",
  },
  {
    name: "formPendanaanSyariah",
    payload: { page: "formPendanaanSyariah" },
    root: "#nama-usaha",
  },

  /* GROUP 9 — Training */
  {
    name: "trainingPage",
    payload: { page: "trainingPage" },
    root: ".custom-training-tabs",
  },
  {
    name: "detailMateri",
    payload: { page: "detailMateri", kurikulumId: 1, type: "WAJIB" },
    root: ".detail-materi-container",
  },
  {
    name: "bacaMateri",
    payload: {
      page: "bacaMateri",
      kurikulumId: 1,
      modulId: 1,
      type: "WAJIB",
    },
    root: ".baca-materi-container",
  },
  {
    name: "evaluasi",
    payload: { page: "evaluasi", kurikulumId: 1, modulId: 1, type: "WAJIB" },
    root: ".evaluasi-container",
  },
  {
    name: "ranking",
    payload: { page: "ranking" },
    root: ".ranking-page-container",
  },

  /* GROUP 1 — Global / account */
  {
    name: "notificationPage",
    payload: { page: "notificationPage" },
    root: ".np-container",
  },
  {
    name: "billingPage",
    payload: { page: "billingPage" },
    root: ".bp-hero-title",
  },
  {
    name: "invoicePage",
    payload: {
      page: "invoicePage",
      billItemIds: ["1"],
      return: "billingPage",
    },
    root: 'text=Cetak Invoice',
  },
  {
    name: "receiptPage",
    payload: { page: "receiptPage", withdrawalId: 11 },
    root: 'text=RESI PENARIKAN BERHASIL',
  },
  {
    name: "transactionDetailPage",
    payload: {
      page: "transactionDetailPage",
      withdrawalId: 11,
      return: "simpananPage",
    },
    root: ".accent-header",
  },
  {
    name: "accountPage",
    payload: { page: "accountPage" },
    root: ".ap-container",
  },
  {
    name: "landingPage",
    payload: { page: "landingPage" },
    root: ".pbs-page",
  },
  {
    name: "globalSplash",
    payload: { page: "globalSplash" },
    root: ".splashx-screen",
    splash: true,
  },
  {
    name: "privacyPolicy",
    payload: { page: "privacyPolicy" },
    root: 'h1:has-text("Kebijakan Privasi")',
  },
  {
    name: "termsConditions",
    payload: { page: "termsConditions" },
    root: 'h1:has-text("Syarat & Ketentuan")',
  },
];

// Additional registered authenticated routes, preserving the specialized
// fixtures above when available. A shared layout marker is not proof that a
// page's data-dependent content successfully rendered.
const AUTHENTICATED_ROUTES = [
  "accountPage", "registrationPage", "registrationFormDetail", "registrationSummary",
  "resignationCheck", "detailPendaftaranAnggota", "dashboard", "notificationPage",
  "notificationDetailPage", "billingPage", "invoicePage", "transactionDetailPage",
  "receiptPage", "articleDetail", "termination_progress", "investasiPage",
  "investasiHalal", "detailSukuk", "pendanaanSyariah", "formPendanaanSyariah",
  "jualBeliPage", "formPengajuanTransaksi", "pelunasanPage", "programPage",
  "formPengajuanPinjaman", "arisanPage", "arisanJoinPage", "arisanConfirmationPage",
  "formPengajuanArisan", "simpananDetailSaldo", "simpananPage", "penarikanSimpananPage",
  "tabunganPage", "formPengajuanTabungan", "detailTabungan", "setoranTabungan",
  "penarikanTabunganPage", "trainingPage", "detailMateri", "evaluasi", "ranking", "bacaMateri",
];
for (const name of AUTHENTICATED_ROUTES) {
  if (!ROUTES.some((route) => route.name === name)) {
    const payload = name === "formPengajuanTabungan"
      ? { page: name, program: { id: 1, name: "Tabungan Contoh", category: "Pendidikan" } }
      : name === "penarikanTabunganPage" || name === "detailTabungan"
      ? { page: name, tabunganId: 1, product: "Tabungan Contoh" }
      : { page: name };
    ROUTES.push({ name, payload, root: "#main-content" });
  }
}

const VIEWPORTS = [
  { width: 375, height: 812 },
  { width: 1440, height: 900 },
];

const BROWSERS = [
  { name: "chromium", type: chromium },
  { name: "firefox", type: firefox },
  { name: "webkit", type: webkit },
];

/* -------------------------------------------------------------------------- */
/* Measurement / settling                                                     */
/* -------------------------------------------------------------------------- */

const SPINNER_SELECTOR =
  '.spinner-border, .spinner-grow, [role="status"]:not(.splashx-screen):not(.splashx-loading-container)';

async function settleRoute(page, routeDef) {
  let rootFound = false;
  let spinnerGone = false;

  // Root marker appears once the page's real content is rendered.
  try {
    await page.waitForSelector(routeDef.root, {
      state: "attached",
      timeout: 15000,
    });
    rootFound = true;
  } catch (err) {
    rootFound = false;
    if (process.env.VM_DEBUG) {
      console.error(
        `[root-miss] ${routeDef.name} (${routeDef.root}): ${String(err.message).split("\n")[0]}`,
      );
    }
  }

  if (rootFound) {
    const waitBudget = routeDef.splash ? 1500 : 10000;
    try {
      await page.waitForFunction(
        (selector) => {
          const nodes = Array.from(document.querySelectorAll(selector));
          return nodes.every((el) => {
            if (el.matches(".splashx-screen")) return true;
            const style = window.getComputedStyle(el);
            if (
              style.display === "none" ||
              style.visibility === "hidden" ||
              parseFloat(style.opacity || "1") === 0
            ) {
              return true;
            }
            const rect = el.getBoundingClientRect();
            return rect.width === 0 || rect.height === 0;
          });
        },
        SPINNER_SELECTOR,
        { timeout: waitBudget },
      );
      spinnerGone = true;
    } catch {
      spinnerGone = false;
    }
  }

  await page.waitForTimeout(routeDef.splash ? 250 : 450);
  return { rootFound, spinnerGone };
}

async function measure(page, routeDef, navToken) {
  return page.evaluate(
    ({ routeName, expectedToken, spinnerSelector }) => {
      const isVisible = (el) => {
        if (!el) return false;
        const style = window.getComputedStyle(el);
        if (
          style.display === "none" ||
          style.visibility === "hidden" ||
          parseFloat(style.opacity || "1") === 0
        ) {
          return false;
        }
        const rect = el.getBoundingClientRect();
        return rect.width > 0 && rect.height > 0;
      };

      const de = document.documentElement;
      const body = document.body;

      const wrapper = document.querySelector(".page-wrapper");
      const main = document.querySelector("#main-content");

      const allH1 = Array.from(document.querySelectorAll("h1")).filter(isVisible);
      const h1Texts = allH1
        .map((el) => (el.innerText || el.textContent || "").trim())
        .filter(Boolean);
      const distinctH1 = [...new Set(h1Texts)];

      // Page-level headings inside the routed content (h1/h2/h3). Excludes the
      // global header/footer so header logos are not mistaken for page titles.
      const headingScope = main || body;
      const headings = Array.from(
        headingScope ? headingScope.querySelectorAll("h1, h2, h3, h4, h5, h6") : [],
      ).filter(isVisible);
      const headingCounts = { h1: 0, h2: 0, h3: 0, h4: 0, h5: 0, h6: 0 };
      for (const el of headings) {
        const tag = el.tagName.toLowerCase();
        if (tag in headingCounts) headingCounts[tag] += 1;
      }
      const mainHeadingTexts = [
        ...new Set(
          headings
            .map((el) => (el.innerText || el.textContent || "").trim())
            .filter(Boolean),
        ),
      ];

      const pageHeaders = Array.from(
        document.querySelectorAll(".page-header"),
      ).filter(isVisible);
      const header = pageHeaders[0];
      const rect = (el) => {
        if (!el) return null;
        const r = el.getBoundingClientRect();
        return { x: r.x, y: r.y, width: r.width, height: r.height };
      };
      const nav = header?.querySelector('nav[aria-label="breadcrumb"]');
      const back = header?.querySelector(".back-button");
      const breadcrumbButtons = Array.from(nav?.querySelectorAll("button") || []);
      const sibling = header?.nextElementSibling;
      const headerGeometry = {
        header: rect(header), breadcrumb: rect(nav), back: rect(back),
        breadcrumbButtons: breadcrumbButtons.map((button) => ({ text: button.innerText, ...rect(button) })),
        main: rect(main), content: rect(sibling),
        title: rect(main?.querySelector("h1")),
      };

      const spinners = Array.from(
        document.querySelectorAll(spinnerSelector),
      ).filter(isVisible);

      const mainText = (main?.innerText || body?.innerText || "")
        .replace(/\s+/g, " ")
        .trim();

      const swalVisible = !!document.querySelector(".swal2-container");
      const errorMarkers =
        /Akses Terbatas|Gagal memuat|Gagal mengambil|Gagal menyimpan|URL tidak valid|tidak ditemukan pada URL|belum disetujui sepenuhnya|Error Memuat Data/i;
      const emptyMarkers =
        /Tidak ada|Belum ada|belum memiliki pengajuan|Belum memiliki pengajuan|tidak memiliki|kosong/i;

      const hasError = swalVisible || errorMarkers.test(mainText);
      // A data-empty page is short and has at most a title-level heading. A
      // fully rendered page (e.g. a receipt) can still contain the words
      // "Tidak ada" in a notes cell, so heading depth disambiguates it.
      const looksEmpty =
        emptyMarkers.test(mainText) &&
        mainText.length < 1200 &&
        headings.length <= 2;
      const loading = spinners.length > 0;

      let state;
      if (loading && mainText.length < 400) state = "loading";
      else if (hasError) state = "error";
      else if (looksEmpty) state = "empty";
      else state = "content";

      const urlToken = window.location.pathname.split("/").filter(Boolean).pop();
      const bodyScrollWidth = body ? body.scrollWidth : 0;
      const clientWidth = de.clientWidth;
      const scrollWidth = de.scrollWidth;
      // Classic horizontal-overflow check on the document element. A negative
      // value means the document is narrower than the viewport (no overflow).
      const horizontalOverflow = scrollWidth - clientWidth;
      const overflowOffenders = [];
      const scopeEl = main || body;
      if (scopeEl && (scrollWidth > clientWidth + 1 || bodyScrollWidth > clientWidth + 1)) {
        for (const el of scopeEl.querySelectorAll("*")) {
          const r = el.getBoundingClientRect();
          if (r.width === 0 || r.height === 0) continue;
          const right = r.right + window.scrollX;
          const left = r.left + window.scrollX;
          if (right > clientWidth + 1 || left < -1) {
            overflowOffenders.push({
              tag: el.tagName.toLowerCase(),
              cls: String(el.className || "").slice(0, 120),
              right: Math.round(right),
              left: Math.round(left),
              width: Math.round(r.width),
            });
          }
          if (overflowOffenders.length >= 8) break;
        }
      }

      return {
        headerGeometry,
        route: routeName,
        url: window.location.href,
        routeTokenMatched: urlToken === expectedToken,
        redirected: urlToken !== expectedToken,
        scrollWidth,
        bodyScrollWidth,
        clientWidth,
        innerWidth: window.innerWidth,
        scrollHeight: Math.max(de.scrollHeight, body ? body.scrollHeight : 0),
        innerHeight: window.innerHeight,
        horizontalOverflow,
        overflowOffenders,
        pageWrapperWidth: wrapper
          ? Math.round(wrapper.getBoundingClientRect().width * 100) / 100
          : null,
        mainContentWidth: main
          ? Math.round(main.getBoundingClientRect().width * 100) / 100
          : null,
        headerCount: allH1.length,
        uniqueHeaderCount: distinctH1.length,
        headerTexts: distinctH1.slice(0, 6),
        duplicateHeader: distinctH1.length > 1,
        headingCounts,
        headingCount: headings.length,
        headingTexts: mainHeadingTexts.slice(0, 8),
        pageHeaderCount: pageHeaders.length,
        duplicatePageHeaderClass: pageHeaders.length > 1,
        spinnerVisible: loading,
        spinnerCount: spinners.length,
        state,
        mainTextLength: mainText.length,
        textSample: mainText.slice(0, 400),
        swalVisible,
      };
    },
    {
      routeName: routeDef.name,
      expectedToken: navToken,
      spinnerSelector: SPINNER_SELECTOR,
    },
  );
}

/* -------------------------------------------------------------------------- */
/* Main                                                                       */
/* -------------------------------------------------------------------------- */

function parseList(value, fallback) {
  if (!value) return fallback;
  return value
    .split(",")
    .map((v) => v.trim())
    .filter(Boolean);
}

async function launchBrowser(engine) {
  try {
    return await engine.type.launch({ headless: true });
  } catch (err) {
    if (engine.name === "chromium") {
      // eslint-disable-next-line no-console
      console.warn(
        `[warn] Bundled chromium failed (${err.message}); retrying with channel:chrome`,
      );
      return engine.type.launch({ headless: true, channel: "chrome" });
    }
    throw err;
  }
}

async function main() {
  const base = new URL(BASE_URL);
  if (!["localhost", "127.0.0.1", "[::1]"].includes(base.hostname)) {
    throw new Error("BASE_URL must point to a local test server");
  }
  if (process.env.VM_ISOLATION_TEST === "1") {
    let hits = 0;
    const server = http.createServer((_req, res) => { hits++; res.end("unexpected"); });
    server.on("upgrade", (_req, socket) => { hits++; socket.destroy(); });
    await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
    const browser = await launchBrowser(BROWSERS[0]);
    try {
      const context = await browser.newContext({ serviceWorkers: "block" });
      await installIsolation(context);
      const page = await context.newPage();
      const port = server.address().port;
      await page.setContent("<html><body>Isolation test</body></html>");
      const result = await page.evaluate(async (port) => {
        const httpBlocked = await fetch(`http://127.0.0.1:${port}/probe`).then(() => false, () => true);
        const wsBlocked = await new Promise((resolve) => {
          const ws = new WebSocket(`ws://127.0.0.1:${port}/probe`);
          ws.onopen = () => resolve(false);
          ws.onclose = () => resolve(true);
          ws.onerror = () => resolve(true);
        });
        return { httpBlocked, wsBlocked };
      }, port);
      await context.close();
      console.log(JSON.stringify({ ...result, serverHits: hits }));
      if (!result.httpBlocked || !result.wsBlocked || hits !== 0) throw new Error("Isolation self-test failed");
    } finally {
      await browser.close();
      await new Promise((resolve) => server.close(resolve));
    }
    return;
  }
  fs.mkdirSync(SCREENSHOT_DIR, { recursive: true });

  const selectedBrowsers = parseList(
    process.env.VM_BROWSERS,
    BROWSERS.map((b) => b.name),
  );
  const selectedRoutes = parseList(
    process.env.VM_ROUTES,
    ROUTES.map((r) => r.name),
  );
  const selectedViewports = parseList(
    process.env.VM_VIEWPORTS,
    VIEWPORTS.map((v) => `${v.width}x${v.height}`),
  ).map((v) => {
    const [width, height] = v.split("x").map(Number);
    return { width, height };
  });

  const routes = ROUTES.filter((r) => selectedRoutes.includes(r.name));
  const browsers = BROWSERS.filter((b) => selectedBrowsers.includes(b.name));
  if (routes.length !== selectedRoutes.length || browsers.length !== selectedBrowsers.length ||
      selectedViewports.some(({ width, height }) => !Number.isInteger(width) || !Number.isInteger(height) || width <= 0 || height <= 0)) {
    throw new Error("Invalid browser, route, or viewport selection");
  }

  const token = authToken();
  const records = [];
  const recordResult = (record) => {
    records.push(record);
    fs.appendFileSync(RESULTS_FILE, `${JSON.stringify(record)}\n`);
  };
  const startedAt = new Date().toISOString();

  for (const engine of browsers) {
    let browser;
    try {
      browser = await launchBrowser(engine);
    } catch (err) {
      console.error(`[${engine.name}] failed to launch: ${err.message}`);
      for (const routeDef of routes) {
        for (const viewport of selectedViewports) {
          recordResult({
            browser: engine.name,
            width: viewport.width,
            height: viewport.height,
            route: routeDef.name,
            state: "error",
            error: `launch failed: ${err.message}`,
          });
        }
      }
      continue;
    }

    for (const viewport of selectedViewports) {
      const context = await browser.newContext({
        viewport: { width: viewport.width, height: viewport.height },
        deviceScaleFactor: 1,
        ignoreHTTPSErrors: true,
        serviceWorkers: "block",
      });

      await installIsolation(context);

      // Auth/session injection happens before any app script runs.
      await context.addInitScript(
        ({ tokenValue, profile }) => {
          try {
            sessionStorage.setItem("token", tokenValue);
            sessionStorage.setItem("authToken", tokenValue);
            localStorage.setItem("userData", JSON.stringify(profile));
          } catch {
            /* noop */
          }
        },
        { tokenValue: token, profile: PROFILE.data },
      );

      const page = await context.newPage();
      page.setDefaultTimeout(20000);
      page.setDefaultNavigationTimeout(30000);

      page.on("pageerror", (err) => {
        if (process.env.VM_DEBUG) console.error(`[pageerror] ${err.message}`);
      });
      page.on("console", (msg) => {
        if (process.env.VM_DEBUG && msg.type() === "error") {
          console.error(`[console.error] ${msg.text().slice(0, 500)}`);
        }
      });
      page.on("requestfailed", () => {});
      page.on("dialog", (dialog) => dialog.dismiss().catch(() => {}));

      for (const routeDef of routes) {
        const navToken = routeToken(routeDef.payload);
        const url = `${BASE_URL}/${navToken}`;
        const screenshotPath = path.join(
          SCREENSHOT_DIR,
          `${engine.name}-${viewport.width}-${routeDef.name}.png`,
        );

        const record = {
          browser: engine.name,
          width: viewport.width,
          height: viewport.height,
          route: routeDef.name,
          viewportLabel: `${viewport.width}x${viewport.height}`,
          url,
        };

        try {
          await page.goto(url, { waitUntil: "domcontentloaded" });
          const { rootFound, spinnerGone } = await settleRoute(page, routeDef);
          const measured = await measure(page, routeDef, navToken);
          Object.assign(record, measured, { rootFound, spinnerGone });
          if (process.env.VM_ARTICLE_CHECK === "1" && routeDef.name === "landingPage") {
            await page.locator("#artikel .article-card").first().waitFor({ state: "visible" });
            record.articles = await page.locator("#artikel .article-card").evaluateAll((cards) => cards.map((card) => {
              const r = card.getBoundingClientRect();
              return { x: Math.round(r.x), y: Math.round(r.y), width: Math.round(r.width), right: Math.round(r.right) };
            }));
          }
          if (process.env.VM_TITLE_CHECK === "1" && routeDef.name === "accountPage") {
            record.titleNavigation = [{ url: page.url(), title: await page.title() }];
            await page.locator('.page-header nav[aria-label="breadcrumb"] button').first().click();
            await page.waitForTimeout(500);
            record.titleNavigation.push({ url: page.url(), title: await page.title() });
            await page.goBack({ waitUntil: "domcontentloaded" });
            await page.waitForTimeout(500);
            record.titleNavigation.push({ url: page.url(), title: await page.title() });
          }
          if (process.env.VM_NOTIFICATION_CHECK === "1" && routeDef.name === "accountPage") {
            const trigger = page.getByRole("button", { name: "Notifikasi", exact: true });
            await trigger.click();
            const panel = page.getByRole("region", { name: "Daftar notifikasi" });
            await panel.waitFor({ state: "visible" });
            record.notification = await panel.evaluate((el) => {
              const r = el.getBoundingClientRect();
              const list = el.querySelector(".nd-list");
              return { visible: r.width > 0 && r.height > 0, contained: r.left >= 0 && r.right <= innerWidth && r.top >= 0 && r.bottom <= innerHeight, listScrollHeight: list.scrollHeight, listClientHeight: list.clientHeight, overflowY: getComputedStyle(list).overflowY };
            });
            await page.keyboard.press("Escape");
            record.notification.escapeDismissed = !(await panel.isVisible());
            await trigger.click();
            await page.mouse.click(2, viewport.height - 2);
            record.notification.outsideDismissed = !(await panel.isVisible());
          }
          if (AUTHENTICATED_ROUTES.includes(routeDef.name) && routeDef.name !== "dashboard") {
            const back = page.locator(".page-header .back-button");
            if (await back.count()) {
              await back.click({ timeout: 5000 });
              await page.waitForTimeout(300);
              const destination = await page.evaluate(() => location.pathname);
              record.backDestination = destination;
              record.backNavigated = destination !== `/${navToken}`;
              if (!record.backNavigated) {
                record.state = "error";
                record.error = "Back button did not navigate";
              }
              await page.goto(url, { waitUntil: "domcontentloaded" });
              await settleRoute(page, routeDef);
            } else {
              record.state = "error";
              record.error = "Missing back button";
            }
          }
          if (!rootFound && !routeDef.splash) {
            record.state = "error";
            record.error = `Expected content marker not found: ${routeDef.root}`;
          }

          // Treat a redirected token as an error unless this is the splash page
          // (which intentionally redirects to landing after 5s).
          if (record.redirected) {
            if (routeDef.splash) {
              record.state = "content";
              record.redirectedAfterCapture = true;
            } else {
              record.state = "error";
              record.error =
                record.error || "Page redirected away from the requested route";
            }
          }

          try {
            await page.screenshot({
              path: screenshotPath,
              fullPage: false,
              timeout: 8000,
            });
            record.screenshot = screenshotPath;
          } catch (shotErr) {
            record.screenshotError = String(shotErr.message || shotErr);
          }
        } catch (err) {
          record.state = "error";
          record.error = String(err && err.message ? err.message : err);
        }

        recordResult(record);

        const overflow = record.horizontalOverflow ?? "?";
        const h1Flag = record.duplicateHeader ? `h1dup(${record.headerCount})` : `h1=${record.headerCount ?? "?"}`;
        console.log(
          [
            String(record.route).padEnd(24),
            String(record.width).padEnd(5),
            String(record.browser).padEnd(9),
            `ovf=${String(overflow).padEnd(4)}`,
            `state=${String(record.state).padEnd(8)}`,
            h1Flag.padEnd(12),
            `headings=${String(record.headingCount ?? "?").padEnd(3)}`,
            `pageHeader=${String(record.pageHeaderCount ?? "?").padEnd(2)}`,
            `spinner=${record.spinnerVisible ? "VISIBLE" : "gone"}`,
            record.error ? `error=${record.error}` : "",
          ].join(" "),
        );
      }

      await context.close();
    }

    await browser.close();
  }

  const report = {
    generatedAt: new Date().toISOString(),
    startedAt,
    baseUrl: BASE_URL,
    browsers: browsers.map((b) => b.name),
    viewports: selectedViewports,
    routes: routes.map((r) => r.name),
    summary: {
      total: records.length,
      overflow: records.filter((r) => (r.horizontalOverflow ?? 0) > 1).length,
      duplicateHeaders: records.filter((r) => r.duplicateHeader).length,
      duplicatePageHeaderClass: records.filter(
        (r) => r.duplicatePageHeaderClass,
      ).length,
      spinnerVisible: records.filter((r) => r.spinnerVisible).length,
      loadingState: records.filter((r) => r.state === "loading").length,
      errorState: records.filter((r) => r.state === "error").length,
      emptyState: records.filter((r) => r.state === "empty").length,
      contentState: records.filter((r) => r.state === "content").length,
    },
    results: records,
  };

  fs.writeFileSync(REPORT_FILE, JSON.stringify(report, null, 2));

  console.log("\n=== SUMMARY ===");
  console.log(JSON.stringify(report.summary, null, 2));
  console.log(`\nReport: ${REPORT_FILE}`);
  console.log(`Screenshots: ${SCREENSHOT_DIR}`);
  if (report.summary.errorState || report.summary.loadingState || report.summary.spinnerVisible || report.summary.overflow) {
    process.exitCode = 1;
  }
}

main().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
