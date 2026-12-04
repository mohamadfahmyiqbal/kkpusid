import http from "./common";

class UNotification {
  /**
   * Mengambil list notifikasi
   * Mengarah ke: GET /notifikasi/list (via notificationRoute.js)
   */
  getNotifications(filter = {}) {
    // Backend Anda menggunakan getNotificationList.js
    return http.get("/notifikasi/list", { params: filter });
  }

  /**
   * Update status baca (SENT -> READ)
   * Mengarah ke: POST /notifikasi/update-status
   */
  markAsRead(idNotifikasi) {
    const payload = {
      // Mengirim array ID agar cocok dengan controller updateNotificationStatus.js
      id: Array.isArray(idNotifikasi) ? idNotifikasi : [idNotifikasi],
    };
    return http.post("/notifikasi/update-status", payload);
  }

  /**
   * Mengambil kunci VAPID publik dari backend
   */
  getVapidPublicKey() {
    return http.get("/push/vapid-public-key");
  }
}

const uNotification = new UNotification();

export default uNotification;
