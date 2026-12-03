// src/utils/api/UAuth.jsx
import http from "./common"; 

class UAuth {
  accountRegister(data) {
    return http.post("/auth/register", data);
  }

  accountLogin(data) {
    // Memanggil https://api.kkpus.id/api/auth/accountLogin
    return http.post("/auth/accountLogin", data);
  }

  getProfile(config) {
    return http.get("/anggota/profil", config);
  }

  logout() {
    sessionStorage.removeItem("token");
    localStorage.removeItem("userData");
    window.location.href = "/";
  }
}

const uAuth = new UAuth();

export default uAuth;
