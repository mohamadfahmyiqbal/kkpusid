import React from 'react';
import { createContext, useContext, useState, useEffect, useCallback, useRef, useMemo } from "react";
import { initSocket } from "../../../utils/socket";
import UBilling from "../../../utils/api/UBilling";
import UNotification from "../../../utils/api/UNotification";
import UAuth from "../../../utils/api/UAuth";
import { jwtDecode } from "jwt-decode";

const ProfileContext = createContext();


/**
 * Normalize notification status from DB string to numeric.
 * DB stores: 'unread' | 'sent' | 'read' | 'archived'
 * Frontend expects: 1 = unread, 2 = read, 3 = archived
 */
const normalizeNotificationStatus = (status) => {
  if (typeof status === "number") return status;
  const map = { unread: 1, sent: 1, read: 2, archived: 3 };
  return map[status] ?? 1;
};

/** Normalize a single notification object from socket/API to frontend format */
const normalizeNotification = (n) => {
  if (!n || typeof n !== "object") return n;
  return {
    id: n.notification_id || n.id,
    title: n.title,
    body: n.content || n.body,
    sent_at: n.sent_datetime || n.sent_at || new Date().toISOString(),
    status: normalizeNotificationStatus(n.status),
    type: n.type || "GENERAL",
    url: n.url || "/",
  };
};

export const ProfileProvider = ({ children }) => {
  const [userData, setUserData] = useState(null);
  const [notifications, setNotifications] = useState([]);
  const [bills, setBills] = useState([]);
  const [loading, setLoading] = useState(() => !!sessionStorage.getItem("token"));
  const [socketConnected, setSocketConnected] = useState(false);
  const [error, setError] = useState(null);
  const socketRef = useRef(null);
  const socketTokenRef = useRef(null);
  const requestRef = useRef(null);
  const generationRef = useRef(0);

  const hydrateProfile = useCallback(() => {
    const token = sessionStorage.getItem("token");
    if (!token) {
      setUserData(null);
      setLoading(false);
      return;
    }
    if (requestRef.current?.token === token) return requestRef.current.promise;
    const generation = generationRef.current;
    setLoading(true);
    setError(null);
    const isCurrent = () => generationRef.current === generation && sessionStorage.getItem("token") === token;
    const promise = UAuth.getProfile({ timeout: 10000 }).then((res) => {
      if (!isCurrent()) return;
      if (res.data?.success !== true || !res.data.data) throw new Error("Invalid profile response");
      setUserData(res.data.data);
    }).catch((err) => {
      if (!isCurrent()) return;
      if (err.response?.status === 401 || err.response?.status === 403) {
        sessionStorage.removeItem("token");
        localStorage.removeItem("userData");
        socketRef.current?.disconnect();
        setSocketConnected(false);
        setUserData(null);
      }
      setError("Gagal memuat data profil. Silakan coba lagi.");
    }).finally(() => {
      if (requestRef.current?.promise === promise) requestRef.current = null;
      if (isCurrent()) setLoading(false);
      else if (generationRef.current === generation && !sessionStorage.getItem("token")) setLoading(false);
    });
    requestRef.current = { token, promise };
    return promise;
  }, []);

  const fetchBills = useCallback(async () => {
    try {
      const res = await UBilling.getPendingBills();
      if (res?.data?.status && Array.isArray(res.data.data)) {
        setBills(res.data.data);
        return;
      }
      setBills([]);
    } catch {
      setBills([]);
    }
  }, []);

  const fetchNotifications = useCallback(async () => {
    const token = sessionStorage.getItem("token");
    if (!token) return;

    try {
      const res = await UNotification.getNotifications({ limit: 50 });
      // Backend returns { list: [...] }
      const list = res?.data?.list || res?.data?.data;
      if (Array.isArray(list)) {
        setNotifications(list.map(normalizeNotification));
      }
    } catch (err) {
      console.error("Failed to fetch notifications:", err);
    }
  }, []);

  const markNotificationAsRead = useCallback(async (id) => {
    try {
      await UNotification.markAsRead(id);
      setNotifications((prev) => 
        prev.map((n) => ((n.id || n.notification_id) === id ? { ...n, status: 2 } : n))
      );
    } catch (err) {
      console.error("Failed to mark notification as read:", err);
    }
  }, []);

  const connectSocket = useCallback(() => {
    const token = sessionStorage.getItem("token");

    if (!token) {
      setUserData(null);
      setLoading(false);
      return;
    }

    if (socketRef.current?.connected && socketTokenRef.current === token) {
      socketRef.current.emit("profile:request");
      fetchBills();
      fetchNotifications();
      return;
    }

    if (socketRef.current) {
      socketRef.current.disconnect();
    }

    const socket = initSocket(token);
    socketTokenRef.current = token;

    const registerToSocket = () => {
      try {
        const decoded = jwtDecode(token);
        if (decoded?.member_id) {
          socket.emit("register", decoded.member_id);
        }
      } catch (err) {
        console.error("Gagal register socket:", err);
      }
    };

    const handleConnect = () => {
      setSocketConnected(true);
      registerToSocket();
      socket.emit("profile:request");
      fetchBills();
      fetchNotifications();
    };

    if (socket.connected) {
      handleConnect();
    }

    socket.on("connect", handleConnect);

    socket.on("profile:update", (data) => {
      if (sessionStorage.getItem("token") !== token) return;
      if (requestRef.current) return;
      setUserData(data);
      setError(null);
      setLoading(false);
    });

    // Listener Pasca Approval Ketua: Memicu refresh data akun & tagihan
    socket.on("registration:status_update", () => {
      // Diserahkan ke global event agar tidak double fetch
      window.dispatchEvent(new Event("REFRESH_REGISTRATION_STATUS"));
    });

    socket.on("notifications:update", (data) => {
      if (Array.isArray(data)) {
        setNotifications(data.map(normalizeNotification));
      } else if (data && typeof data === "object") {
        const normalizedNotif = normalizeNotification(data);
        setNotifications((prev) => {
          const safePrev = Array.isArray(prev) ? prev : [];
          const exists = safePrev.some(
            (n) => (n.id || n.notification_id) === normalizedNotif.id,
          );
          if (exists) return safePrev;
          return [normalizedNotif, ...safePrev].slice(0, 50);
        });
      }
    });

    socket.on("bills:update", (data) => {
      if (Array.isArray(data)) {
        setBills(data);
      } else {
        fetchBills();
      }
    });

    // Listener untuk notifikasi baru (termasuk PAYMENT_SUCCESS)
    socket.on("new_notification", (data) => {
      if (data.type === "PAYMENT_SUCCESS") {
        window.dispatchEvent(new Event("REFRESH_REGISTRATION_STATUS"));
      }
      // Semua notifikasi baru (apapun typenya) masukkan ke list
      const normalized = normalizeNotification(data);
      setNotifications((prev) => {
        const safePrev = Array.isArray(prev) ? prev : [];
        const exists = safePrev.some(
          (n) => (n.id || n.notification_id) === normalized.id,
        );
        if (exists) return safePrev;
        return [normalized, ...safePrev].slice(0, 50);
      });
    });

    socket.on("connect_error", () => {
      setSocketConnected(false);
    });

    socket.on("disconnect", () => setSocketConnected(false));

    socket.on("auth:fail", () => {
      if (sessionStorage.getItem("token") !== token) return;
      generationRef.current += 1;
      requestRef.current = null;
      sessionStorage.removeItem("token");
      localStorage.removeItem("userData");
      socket.disconnect();
      setSocketConnected(false);
      setUserData(null);
      setLoading(false);
    });

    socketRef.current = socket;
  }, [fetchBills, fetchNotifications]);

  useEffect(() => {
    const handleLoginSync = () => {
      generationRef.current += 1;
      requestRef.current = null;
      setUserData(null);
      hydrateProfile();
      connectSocket();
    };

    const handleProfileRefresh = () => {
      hydrateProfile();
      if (socketRef.current?.connected) {
        socketRef.current.emit("profile:request");
      }
      fetchBills();
      fetchNotifications();
    };

    window.addEventListener("storage_sync", handleLoginSync);
    window.addEventListener("profileUpdated", handleProfileRefresh);
    window.addEventListener("REFRESH_REGISTRATION_STATUS", handleProfileRefresh);
    hydrateProfile();
    connectSocket();

    return () => {
      window.removeEventListener("storage_sync", handleLoginSync);
      window.removeEventListener("profileUpdated", handleProfileRefresh);
      window.removeEventListener("REFRESH_REGISTRATION_STATUS", handleProfileRefresh);
      generationRef.current += 1;
      requestRef.current = null;
      if (socketRef.current) {
        socketRef.current.disconnect();
      }
    };
  }, [connectSocket, fetchBills, fetchNotifications, hydrateProfile]);

  const logout = useCallback(() => {
    generationRef.current += 1;
    requestRef.current = null;
    sessionStorage.removeItem("token");
    localStorage.removeItem("userData");
    setUserData(null);
    setLoading(false);
    setError(null);
    setSocketConnected(false);
    setBills([]);
    setNotifications([]);
    if (socketRef.current) {
      socketRef.current.disconnect();
      socketRef.current = null;
      socketTokenRef.current = null;
    }
  }, []);

  const value = useMemo(
    () => ({
      userData,
      notifications,
      bills,
      loading,
      error,
      retryProfile: hydrateProfile,
      logout,
      socketConnected,
      socket: socketRef.current,
      markNotificationAsRead,
    }),
    [userData, notifications, bills, loading, error, hydrateProfile, logout, socketConnected, markNotificationAsRead],
  );

  return (
    <ProfileContext.Provider value={value}>{children}</ProfileContext.Provider>
  );
};

export const useProfile = () => useContext(ProfileContext);
