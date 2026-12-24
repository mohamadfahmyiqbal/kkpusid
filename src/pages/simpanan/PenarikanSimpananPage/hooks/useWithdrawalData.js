// src/pages/simpanan/PenarikanSimpananPage/hooks/useWithdrawalData.js
import React from 'react';
import { useEffect, useState, useCallback, useMemo } from "react";
import { useProfile, useSocket } from "../../../../components/layout/contexts";
import { profileService } from "../../../../services/profileService";

export const useWithdrawalData = (categoryCode) => {
  const [history, setHistory] = useState([]);
  const [balance, setBalance] = useState(null);
  const [error, setError] = useState(null);
  const [attempt, setAttempt] = useState(0);
  const [loading, setLoading] = useState({
    balance: true,
    history: true,
  });
  const [fallbackBankInfo, setFallbackBankInfo] = useState(null);

  const { userData } = useProfile();
  const { socket } = useSocket();

  // If userData doesn't have bank_info yet, fetch directly from profile API as fallback
  useEffect(() => {
    if (!userData?.bank_info?.bank_account_no && !fallbackBankInfo) {
      profileService
        .getProfile()
        .then((res) => {
          if (res?.data?.bank_info) {
            setFallbackBankInfo(res.data.bank_info);
          }
        })
        .catch((err) => {
          console.warn("Fallback fetch profile in useWithdrawalData:", err.message);
        });
    }
  }, [userData?.bank_info, fallbackBankInfo]);

  const bankInfo = useMemo(() => {
    return userData?.bank_info || fallbackBankInfo || null;
  }, [userData?.bank_info, fallbackBankInfo]);

  const requestWithdrawals = useCallback(() => setAttempt((n) => n + 1), []);

  useEffect(() => {
    let active = true;
    let timer;
    const unavailable = () => {
      if (!active) return;
      setBalance(null);
      setHistory([]);
      setLoading({ balance: false, history: false });
      setError("Data penarikan tidak tersedia. Silakan coba lagi.");
    };
    const start = () => {
      clearTimeout(timer);
      setBalance(null);
      setHistory([]);
      setError(null);
      setLoading({ balance: true, history: true });
      timer = setTimeout(unavailable, 10000);
      if (socket?.connected) socket.emit("withdrawals:request", { category: categoryCode });
    };
    const update = (data) => {
      if (!active || !socket?.connected || data?.category !== categoryCode) return;
      const validBalance = (typeof data.balance === "number" || (typeof data.balance === "string" && data.balance.trim() !== "")) && Number.isFinite(Number(data.balance)) && Number(data.balance) >= 0;
      if (!validBalance || !Array.isArray(data.withdrawals)) { clearTimeout(timer); unavailable(); return; }
      clearTimeout(timer);
      setBalance(Number(data.balance));
      setHistory(data.withdrawals);
      setError(null);
      setLoading({ balance: false, history: false });
    };
    socket?.on("withdrawals:update", update);
    socket?.on("connect", start);
    socket?.on("disconnect", unavailable);
    start();
    return () => {
      active = false;
      clearTimeout(timer);
      socket?.off("withdrawals:update", update);
      socket?.off("connect", start);
      socket?.off("disconnect", unavailable);
    };
  }, [socket, categoryCode, attempt]);

  return {
    balance,
    history,
    loading,
    error,
    userData: {
      ...userData,
      bank_info: bankInfo,
      full_name: userData?.full_name || "",
    },
    refreshHistory: requestWithdrawals,
  };
};

