import React from 'react';
import { useCallback } from "react";
import { subscribeUser } from "../../../utils/helper/pushHelper";
import { logger } from "../utils/logger";

/**
 * Hook untuk mengelola push subscription.
 *
 * Mendelegasikan ke `pushHelper.subscribeUser` sebagai satu-satunya sumber
 * kebenaran. Helper tersebut menangani guard browser (serviceWorker/PushManager),
 * pengambilan VAPID segar dari server, deteksi rotasi VAPID, serta sinkronisasi
 * ke backend — sehingga tidak ada lagi logika subscribe ganda di sini.
 *
 * @param {string} [_vapidPublicKey] - Diabaikan; VAPID diambil segar oleh helper.
 * @returns {Function} handlePushSubscription(memberId)
 */
const usePushSubscription = (_vapidPublicKey) => {
  const handlePushSubscription = useCallback(async (memberId) => {
    try {
      // subscribeUser menelan error internalnya sendiri (fail-safe); cukup delegasi.
      await subscribeUser(memberId);
      logger.log(
        "✅ Sinkronisasi push notification berhasil untuk member:",
        memberId,
      );
    } catch (err) {
      logger.error("⚠️ Gagal sinkronisasi push:", err.message);
    }
  }, []);

  return handlePushSubscription;
};

export default usePushSubscription;
