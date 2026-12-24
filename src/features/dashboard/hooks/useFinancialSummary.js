import React from 'react';
import { useState, useEffect, useCallback } from "react";
import { getDashboardFinancialSummary } from "../service/dashboardService";

/**
 * Menjumlahkan balance detail tabungan yang tipe-nya mengandung keyword.
 * Digunakan oleh useFinancialSummary untuk sub-items haji/umroh/pendidikan/qurban.
 * @param {Array<{type: string, balance: number}>} details
 * @param {string} keyword
 * @returns {number}
 */
export const getSum = (details = [], keyword = "") =>
  (details || [])
    .filter((d) => d.type?.toLowerCase().includes(keyword))
    .reduce((acc, curr) => acc + (curr.balance || 0), 0);

export const useFinancialSummary = (userData) => {
  const [data, setData] = useState({
    balance: 0,
    tabunganDetails: [],
    tabunganBalance: 0,
    tabunganSubItemsData: {
      haji: 0,
      umroh: 0,
      pendidikan: 0,
      qurban: 0,
    },
    simpananPokok: 0,
    simpananWajib: 0,
    simpananSukarela: 0,
    simpananDeposit: 0,
    jualBeliBalance: 0,
    jualBeliSisaCicilan: 0,
    jualBeliBelumDibayar: 0,
    jualBeliTerbayar: 0,
    pinjamanNominal: 0,
    pinjamanNominalCicilan: 0,
    pinjamanTerbayar: 0,
    pinjamanTagihan: 0,
    pinjamanSisaCicilan: 0,
    arisanTagihan: 0,
    arisanDiikutiCount: 0,
    arisanTerbayar: 0,
    arisanSisaCicilan: 0,
    totalPendanaanSyariah: 0,
    totalInvestasi: 0,
    details: [],
    loading: true,
    isRefreshing: false,
  });

  const [loading, setLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);

  const fetchBalance = useCallback(
    async (isRefresh = false) => {
      if (isRefresh) setIsRefreshing(true);
      else setLoading(true);

      try {
        const res = await getDashboardFinancialSummary();
        if (res.data?.status) {
          const fetchedDetails = res.data.data.details || [];

          // Simpanan values langsung dari response API (sudah benar dari DB MemberSavingsAccount)
          // ini menggantikan pengekstraan dari details yang hanya berisi TABUNGAN_ types
          const simpananPokokFromAPI = res.data.data.simpananPokok || 0;
          const simpananWajibFromAPI = res.data.data.simpananWajib || 0;
          const simpananSukarelaFromAPI = res.data.data.simpananSukarela || 0;

          // FALLBACK: Jika API mengembalikan 0 untuk semua tipe simpanan
          // (seperti yang terjadi untuk member tanpa account TABUNGAN_),
          // coba ekstrak nilai dari fetchedDetails berdasarkan type
          const simpananFromDetails =
            simpananPokokFromAPI === 0 &&
            simpananWajibFromAPI === 0 &&
            simpananSukarelaFromAPI === 0
              ? fetchedDetails.reduce(
                  (acc, curr) => {
                    const balance = curr.balance || 0;
                    if (curr.type === "SW_POKOK") acc.pokok += balance;
                    if (curr.type === "SW_WAJIB") acc.wajib += balance;
                    if (curr.type === "SS_SUKARELA") acc.sukarela += balance;
                    return acc;
                  },
                  { pokok: 0, wajib: 0, sukarela: 0 },
                )
              : { pokok: 0, wajib: 0, sukarela: 0 };

          // Gunakan nilai dari API jika ada (>0), fallback ke values dari details
          const simpananPokok =
            simpananPokokFromAPI > 0 ? simpananPokokFromAPI : simpananFromDetails.pokok;
          const simpananWajib =
            simpananWajibFromAPI > 0 ? simpananWajibFromAPI : simpananFromDetails.wajib;
          const simpananSukarela =
            simpananSukarelaFromAPI > 0
              ? simpananSukarelaFromAPI
              : simpananFromDetails.sukarela;

          // Ambil nilai dari fetchedDetails hanya untuk tabungan sub-items (haji, umroh, dsb)
          // dan total tabungan balance (hanya dari TABUNGAN_ accounts)
          const tabunganBalance = fetchedDetails.reduce(
            (acc, curr) => acc + (curr.balance || 0),
            0,
          );
          setData({
            balance: simpananPokok + simpananWajib + simpananSukarela,
            tabunganDetails: fetchedDetails,
            tabunganBalance,
            tabunganSubItemsData: {
              haji: getSum(fetchedDetails, "haji"),
              umroh: getSum(fetchedDetails, "umroh"),
              pendidikan: getSum(fetchedDetails, "pendidikan"),
              qurban: getSum(fetchedDetails, "qurban"),
            },
            simpananPokok,
            simpananWajib,
            simpananSukarela,
            simpananDeposit: 0,
            jualBeliBalance: res.data.data.totalJualBeli || 0,
            jualBeliSisaCicilan: res.data.data.sisaCicilanJualBeli || 0,
            jualBeliBelumDibayar: res.data.data.jumlahCicilanBelumDibayar || 0,
            jualBeliTerbayar: res.data.data.terbayarJualBeli || 0,
            pinjamanNominal: res.data.data.totalNominalPinjaman || 0,
            pinjamanNominalCicilan: res.data.data.totalNominalCicilanPinjaman || 0,
            pinjamanTerbayar: res.data.data.terbayarPinjaman || 0,
            pinjamanTagihan: res.data.data.totalNominalPinjaman || 0,
            pinjamanSisaCicilan: res.data.data.sisaCicilanPinjaman || 0,
            arisanTagihan: res.data.data.totalArisanTagihan || 0,
            arisanDiikutiCount: res.data.data.arisanDiikutiCount || 0,
            arisanTerbayar: res.data.data.terbayarArisan || 0,
            arisanSisaCicilan: res.data.data.sisaCicilanArisan || 0,
            totalPendanaanSyariah: res.data.data.totalPendanaanSyariah || 0,
            totalInvestasi: res.data.data.totalInvestasi || 0,
            details: fetchedDetails,
            loading: false,
            isRefreshing: false,
          });
        }
      } catch (err) {
        console.error("Gagal memuat saldo:", err);
      } finally {
        setLoading(false);
        setIsRefreshing(false);
      }
    },
    [],
  );

  useEffect(() => {
    fetchBalance();
  }, [fetchBalance]);

  return { ...data, loading, isRefreshing, refresh: () => fetchBalance(true) };
};
