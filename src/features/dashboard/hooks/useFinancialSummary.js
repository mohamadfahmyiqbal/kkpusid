import { useState, useEffect, useCallback } from "react";
import { getDashboardFinancialSummary } from "../service/dashboardService";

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
          const getSum = (keyword) =>
            fetchedDetails
              .filter((d) => d.name?.toLowerCase().includes(keyword))
              .reduce((acc, curr) => acc + (curr.balance || 0), 0);

          setData({
            balance: simpananPokok + simpananWajib + simpananSukarela,
            tabunganDetails: fetchedDetails,
            tabunganBalance,
            tabunganSubItemsData: {
              haji: getSum("haji"),
              umroh: getSum("umroh"),
              pendidikan: getSum("pendidikan"),
              qurban: getSum("qurban"),
            },
            simpananPokok,
            simpananWajib,
            simpananSukarela,
            simpananDeposit: 0,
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
