/**
 * Generate route tokens for @kkpusid public pages.
 * Replicates the jwtEncode logic from src/utils/helpers.js
 * (base64url of header + payload, no signature, trailing dot).
 */

function encodeToBase64URL(obj) {
  const jsonString = JSON.stringify(obj);
  const uriEncoded = encodeURIComponent(jsonString);
  const base64 = btoa(unescape(encodeURIComponent(jsonString)));
  return base64.replace(/=/g, "").replace(/\+/g, "-").replace(/\//g, "_");
}

const HEADER = { alg: "none", typ: "JWT", ver: "1.0" };

function jwtEncode(payload) {
  const enhanced = {
    ...payload,
    _v: "1.0",
    _ts: Date.now(),
    _exp: Date.now() + 24 * 60 * 60 * 1000,
    _src: "screenshot",
  };
  const h = encodeToBase64URL(HEADER);
  const p = encodeToBase64URL(enhanced);
  return `${h}.${p}.`;
}

const pages = [
  "globalSplash",
  "landingPage",
  "authLogin",
  "accountRegisterPage",
  "authForgotPassword",
  "authForgotOtp",
  "authResetPassword",
  "privacyPolicy",
  "termsConditions",
];

const out = {};
for (const p of pages) {
  out[p] = jwtEncode({ page: p });
}

console.log(JSON.stringify(out, null, 2));
