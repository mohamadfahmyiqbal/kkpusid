import { describe, test, expect, vi, beforeEach, afterEach } from "vitest";
import { renderHook, act } from "@testing-library/react";
import { getSum, useFinancialSummary } from "./useFinancialSummary";

// Mock dashboard service agar tidak memanggil API nyata
vi.mock("../service/dashboardService", () => ({
  getDashboardFinancialSummary: vi.fn(),
}));

import { getDashboardFinancialSummary } from "../service/dashboardService";

const buildDetails = (overrides = []) => [
  { type: "TABUNGAN_HAJI", balance: 5000000 },
  { type: "TABUNGAN_UMROH", balance: 3000000 },
  { type: "TABUNGAN_PENDIDIKAN", balance: 2000000 },
  { type: "TABUNGAN_QURBAN", balance: 1000000 },
  ...overrides,
];

const buildApiResponse = (details, jualBeli = {}, pinjaman = {}, arisan = {}, pendanaan = {}) => ({
  data: {
    status: true,
    data: {
      simpananPokok: 10000000,
      simpananWajib: 5000000,
      simpananSukarela: 3000000,
      totalJualBeli: jualBeli.totalJualBeli ?? 0,
      sisaCicilanJualBeli: jualBeli.sisaCicilanJualBeli ?? 0,
      jumlahCicilanBelumDibayar: jualBeli.jumlahCicilanBelumDibayar ?? 0,
      terbayarJualBeli: jualBeli.terbayarJualBeli ?? 0,
      totalNominalPinjaman: pinjaman.totalNominalPinjaman ?? 0,
      totalNominalCicilanPinjaman: pinjaman.totalNominalCicilanPinjaman ?? 0,
      sisaCicilanPinjaman: pinjaman.sisaCicilanPinjaman ?? 0,
      terbayarPinjaman: pinjaman.terbayarPinjaman ?? 0,
      totalArisanTagihan: arisan.totalArisanTagihan ?? 0,
      arisanDiikutiCount: arisan.arisanDiikutiCount ?? 0,
      sisaCicilanArisan: arisan.sisaCicilanArisan ?? 0,
      terbayarArisan: arisan.terbayarArisan ?? 0,
      totalPendanaanSyariah: pendanaan.totalPendanaanSyariah ?? 0,
      totalInvestasi: pendanaan.totalInvestasi ?? 0,
      details,
    },
  },
});

describe("useFinancialSummary – tabungan sub-items", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  test("menghitung sub-item tabungan dari field `type`, bukan `name`", async () => {
    getDashboardFinancialSummary.mockResolvedValue(
      buildApiResponse(buildDetails())
    );

    const { result } = renderHook(() => useFinancialSummary({}));

    // Tunggu efek pemuatan data
    await act(async () => {
      await new Promise((r) => setTimeout(r, 0));
    });

    expect(result.current.tabunganSubItemsData).toEqual({
      haji: 5000000,
      umroh: 3000000,
      pendidikan: 2000000,
      qurban: 1000000,
    });
  });

  test("mengabaikan detail yang tidak memiliki type TABUNGAN_", async () => {
    getDashboardFinancialSummary.mockResolvedValue(
      buildApiResponse([
        ...buildDetails(),
        { type: "SW_POKOK", balance: 10000000 },
        { type: "SW_WAJIB", balance: 5000000 },
      ])
    );

    const { result } = renderHook(() => useFinancialSummary({}));

    await act(async () => {
      await new Promise((r) => setTimeout(r, 0));
    });

    expect(result.current.tabunganSubItemsData.haji).toBe(5000000);
    expect(result.current.tabunganSubItemsData.qurban).toBe(1000000);
  });

  test("mengembalikan 0 untuk sub-item yang tidak ada detailnya", async () => {
    getDashboardFinancialSummary.mockResolvedValue(
      buildApiResponse([{ type: "TABUNGAN_HAJI", balance: 1000000 }])
    );

    const { result } = renderHook(() => useFinancialSummary({}));

    await act(async () => {
      await new Promise((r) => setTimeout(r, 0));
    });

    expect(result.current.tabunganSubItemsData.umroh).toBe(0);
    expect(result.current.tabunganSubItemsData.pendidikan).toBe(0);
    expect(result.current.tabunganSubItemsData.qurban).toBe(0);
  });
});

describe("getSum (unit test diekspor)", () => {
  test("menghitung balance Haji = 1000000 untuk detail {type: 'TABUNGAN_HAJI', balance: 1000000}", () => {
    const details = [{ type: "TABUNGAN_HAJI", balance: 1000000 }];
    expect(getSum(details, "haji")).toBe(1000000);
  });

  test("menjumlahkan semua detail Haji dan mengabaikan tipe lain", () => {
    const details = [
      { type: "TABUNGAN_HAJI", balance: 400000 },
      { type: "TABUNGAN_Haji Cadangan", balance: 600000 },
      { type: "TABUNGAN_UMROH", balance: 1000000 },
    ];
    expect(getSum(details, "haji")).toBe(1000000);
  });

  test("mengembalikan 0 bila detail kosong atau tidak ada yang cocok keyword", () => {
    expect(getSum([], "haji")).toBe(0);
    expect(getSum([{ type: "TABUNGAN_UMROH", balance: 500000 }], "haji")).toBe(
      0,
    );
    expect(getSum([{ type: "SW_POKOK", balance: 10000000 }], "haji")).toBe(0);
  });

  test("mengabaikan balance undefined/null/NaN", () => {
    const details = [
      { type: "TABUNGAN_HAJI" },
      { type: "TABUNGAN_HAJI", balance: null },
      { type: "TABUNGAN_HAJI", balance: 1000000 },
    ];
    expect(getSum(details, "haji")).toBe(1000000);
  });

  test("mengembalikan 0 bila details tidak dikirim", () => {
    expect(getSum(undefined, "haji")).toBe(0);
    expect(getSum(null, "haji")).toBe(0);
  });
});

describe("useFinancialSummary – jual beli mapping", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  test("memetakan totalJualBeli dari API response ke jualBeliBalance", async () => {
    getDashboardFinancialSummary.mockResolvedValue(
      buildApiResponse([], { totalJualBeli: 15000000 })
    );

    const { result } = renderHook(() => useFinancialSummary({}));

    await act(async () => {
      await new Promise((r) => setTimeout(r, 0));
    });

    expect(result.current.jualBeliBalance).toBe(15000000);
  });

  test("memetakan sisaCicilanJualBeli dari API response ke jualBeliSisaCicilan", async () => {
    getDashboardFinancialSummary.mockResolvedValue(
      buildApiResponse([], { sisaCicilanJualBeli: 5000000 })
    );

    const { result } = renderHook(() => useFinancialSummary({}));

    await act(async () => {
      await new Promise((r) => setTimeout(r, 0));
    });

    expect(result.current.jualBeliSisaCicilan).toBe(5000000);
  });

  test("memetakan jumlahCicilanBelumDibayar dari API response ke jualBeliBelumDibayar", async () => {
    getDashboardFinancialSummary.mockResolvedValue(
      buildApiResponse([], { jumlahCicilanBelumDibayar: 3 })
    );

    const { result } = renderHook(() => useFinancialSummary({}));

    await act(async () => {
      await new Promise((r) => setTimeout(r, 0));
    });

    expect(result.current.jualBeliBelumDibayar).toBe(3);
  });

  test("memetakan terbayarJualBeli dari API response ke jualBeliTerbayar", async () => {
    getDashboardFinancialSummary.mockResolvedValue(
      buildApiResponse([], { terbayarJualBeli: 10000000 })
    );

    const { result } = renderHook(() => useFinancialSummary({}));

    await act(async () => {
      await new Promise((r) => setTimeout(r, 0));
    });

    expect(result.current.jualBeliTerbayar).toBe(10000000);
  });

  test("mengembalikan 0 untuk semua field jual beli bila API tidak mengembalikan", async () => {
    getDashboardFinancialSummary.mockResolvedValue(
      buildApiResponse([], {})
    );

    const { result } = renderHook(() => useFinancialSummary({}));

    await act(async () => {
      await new Promise((r) => setTimeout(r, 0));
    });

    expect(result.current.jualBeliBalance).toBe(0);
    expect(result.current.jualBeliSisaCicilan).toBe(0);
    expect(result.current.jualBeliBelumDibayar).toBe(0);
    expect(result.current.jualBeliTerbayar).toBe(0);
  });
});

describe("useFinancialSummary – pinjaman mapping", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  test("memetakan totalNominalPinjaman ke pinjamanNominal", async () => {
    getDashboardFinancialSummary.mockResolvedValue(
      buildApiResponse([], {}, { totalNominalPinjaman: 50000000 })
    );

    const { result } = renderHook(() => useFinancialSummary({}));

    await act(async () => {
      await new Promise((r) => setTimeout(r, 0));
    });

    expect(result.current.pinjamanNominal).toBe(50000000);
  });

  test("memetakan totalNominalCicilanPinjaman ke pinjamanNominalCicilan", async () => {
    getDashboardFinancialSummary.mockResolvedValue(
      buildApiResponse([], {}, { totalNominalCicilanPinjaman: 1000000 })
    );

    const { result } = renderHook(() => useFinancialSummary({}));

    await act(async () => {
      await new Promise((r) => setTimeout(r, 0));
    });

    expect(result.current.pinjamanNominalCicilan).toBe(1000000);
  });

  test("memetakan terbayarPinjaman ke pinjamanTerbayar", async () => {
    getDashboardFinancialSummary.mockResolvedValue(
      buildApiResponse([], {}, { terbayarPinjaman: 15000000 })
    );

    const { result } = renderHook(() => useFinancialSummary({}));

    await act(async () => {
      await new Promise((r) => setTimeout(r, 0));
    });

    expect(result.current.pinjamanTerbayar).toBe(15000000);
  });

  test("memetakan sisaCicilanPinjaman ke pinjamanSisaCicilan", async () => {
    getDashboardFinancialSummary.mockResolvedValue(
      buildApiResponse([], {}, { sisaCicilanPinjaman: 2000000 })
    );

    const { result } = renderHook(() => useFinancialSummary({}));

    await act(async () => {
      await new Promise((r) => setTimeout(r, 0));
    });

    expect(result.current.pinjamanSisaCicilan).toBe(2000000);
  });
});

describe("useFinancialSummary – arisan mapping", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  test("memetakan totalArisanTagihan ke arisanTagihan", async () => {
    getDashboardFinancialSummary.mockResolvedValue(
      buildApiResponse([], {}, {}, { totalArisanTagihan: 5000000 })
    );

    const { result } = renderHook(() => useFinancialSummary({}));

    await act(async () => {
      await new Promise((r) => setTimeout(r, 0));
    });

    expect(result.current.arisanTagihan).toBe(5000000);
  });

  test("memetakan arisanDiikutiCount ke arisanDiikutiCount", async () => {
    getDashboardFinancialSummary.mockResolvedValue(
      buildApiResponse([], {}, {}, { arisanDiikutiCount: 2 })
    );

    const { result } = renderHook(() => useFinancialSummary({}));

    await act(async () => {
      await new Promise((r) => setTimeout(r, 0));
    });

    expect(result.current.arisanDiikutiCount).toBe(2);
  });

  test("memetakan terbayarArisan ke arisanTerbayar", async () => {
    getDashboardFinancialSummary.mockResolvedValue(
      buildApiResponse([], {}, {}, { terbayarArisan: 3000000 })
    );

    const { result } = renderHook(() => useFinancialSummary({}));

    await act(async () => {
      await new Promise((r) => setTimeout(r, 0));
    });

    expect(result.current.arisanTerbayar).toBe(3000000);
  });

  test("memetakan sisaCicilanArisan ke arisanSisaCicilan", async () => {
    getDashboardFinancialSummary.mockResolvedValue(
      buildApiResponse([], {}, {}, { sisaCicilanArisan: 1000000 })
    );

    const { result } = renderHook(() => useFinancialSummary({}));

    await act(async () => {
      await new Promise((r) => setTimeout(r, 0));
    });

    expect(result.current.arisanSisaCicilan).toBe(1000000);
  });
});

describe("useFinancialSummary – pendanaan syariah mapping", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  test("memetakan totalPendanaanSyariah dari API response", async () => {
    getDashboardFinancialSummary.mockResolvedValue(
      buildApiResponse([], {}, {}, {}, { totalPendanaanSyariah: 8000000 })
    );

    const { result } = renderHook(() => useFinancialSummary({}));

    await act(async () => {
      await new Promise((r) => setTimeout(r, 0));
    });

    expect(result.current.totalPendanaanSyariah).toBe(8000000);
  });

  test("memetakan totalInvestasi dari API response", async () => {
    getDashboardFinancialSummary.mockResolvedValue(
      buildApiResponse([], {}, {}, {}, { totalInvestasi: 2000000 })
    );

    const { result } = renderHook(() => useFinancialSummary({}));

    await act(async () => {
      await new Promise((r) => setTimeout(r, 0));
    });

    expect(result.current.totalInvestasi).toBe(2000000);
  });

  test("mengembalikan 0 untuk semua field bila API tidak mengembalikan", async () => {
    getDashboardFinancialSummary.mockResolvedValue(
      buildApiResponse([], {}, {}, {}, {})
    );

    const { result } = renderHook(() => useFinancialSummary({}));

    await act(async () => {
      await new Promise((r) => setTimeout(r, 0));
    });

    expect(result.current.pinjamanNominal).toBe(0);
    expect(result.current.pinjamanNominalCicilan).toBe(0);
    expect(result.current.pinjamanTerbayar).toBe(0);
    expect(result.current.pinjamanTagihan).toBe(0);
    expect(result.current.pinjamanSisaCicilan).toBe(0);
    expect(result.current.arisanTagihan).toBe(0);
    expect(result.current.arisanDiikutiCount).toBe(0);
    expect(result.current.arisanTerbayar).toBe(0);
    expect(result.current.arisanSisaCicilan).toBe(0);
    expect(result.current.totalPendanaanSyariah).toBe(0);
    expect(result.current.totalInvestasi).toBe(0);
  });
});
