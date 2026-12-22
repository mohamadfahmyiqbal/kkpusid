import React from 'react';
import { useState, useEffect, useMemo, useCallback, useRef } from "react";
import moment from "moment";
import USimpanan from "../../../../utils/api/USimpanan";
import { sumAmounts, toNumber } from "../../../../utils/money";

export const useDetailSaldo = (decodedToken) => {
  const abortControllerRef = useRef(new AbortController());

  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [balanceSummary, setBalanceSummary] = useState(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [dateRange, setDateRange] = useState({
    start: moment().subtract(1, "month").format("YYYY-MM-DD"),
    end: moment().format("YYYY-MM-DD"),
  });
  const [transactionType, setTransactionType] = useState("ALL");

  // Use category from token; default to SS_SUKARELA only if token has no category
  const tokenCategory = decodedToken?.category;
  const categoryCode = tokenCategory || "SS_SUKARELA";
  // Warn if falling back to default category (helps diagnose balance=0 issues)
  if (!tokenCategory) {
    // In production this could go to a monitoring service
    // console.warn("useDetailSaldo: decodedToken missing category, defaulting to SS_SUKARELA");
  }
  return {
    categoryCode,
    displayName: decodedToken?.displayName || "Simpanan Sukarela",
    returnPage: decodedToken?.return || "simpananPage",
  };

  const fetchData = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      const signal = abortControllerRef.current.signal;

      const [balanceRes, historyRes] = await Promise.all([
        USimpanan.getAccountDetail({ category: categoryCode }, { signal }),
        USimpanan.getSavingsHistory(
          {
            category: categoryCode,
            start_date: dateRange.start,
            end_date: dateRange.end,
          },
          { signal },
        ),
      ]);

      if (balanceRes.data?.status) {
        setBalanceSummary(balanceRes.data.data);
      }

      if (historyRes.data?.status) {
        setTransactions(historyRes.data.data || []);
      }
    } catch (err) {
      if (err.name !== "AbortError") {
        console.error("Error fetching detail saldo:", err);
        setError(err.response?.data?.message || "Gagal memuat data transaksi");
      }
    } finally {
      setLoading(false);
    }
  }, [categoryCode, dateRange]);

  useEffect(() => {
    const controller = abortControllerRef.current;
    fetchData();

    return () => {
      controller.abort();
    };
  }, [fetchData]);

  const filteredTransactions = useMemo(() => {
    return transactions.filter((transaction) => {
      if (transactionType !== "ALL" && transaction.type !== transactionType) {
        return false;
      }

      if (searchTerm) {
        const searchLower = searchTerm.toLowerCase();
        return (
          transaction.description?.toLowerCase().includes(searchLower) ||
          transaction.reference_no?.toLowerCase().includes(searchLower) ||
          transaction.amount?.toString().includes(searchTerm)
        );
      }

      return true;
    });
  }, [transactions, searchTerm, transactionType]);

  const summary = useMemo(() => {
    const deposit = sumAmounts(
      transactions.filter((t) => t.type === "DEPOSIT").map((t) => t.amount),
    );
    const withdrawal = sumAmounts(
      transactions.filter((t) => t.type === "WITHDRAWAL").map((t) => t.amount),
    );
    return {
      totalDeposit: toNumber(deposit),
      totalWithdrawal: toNumber(withdrawal),
    };
  }, [transactions]);

  return {
    loading,
    error,
    balanceSummary,
    transactions,
    filteredTransactions,
    summary,
    dateRange,
    setDateRange,
    searchTerm,
    setSearchTerm,
    transactionType,
    setTransactionType,
    categoryCode,
    displayName,
    returnPage,
    fetchData,
  };
};

export default useDetailSaldo;
