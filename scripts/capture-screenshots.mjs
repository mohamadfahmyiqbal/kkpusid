/**
 * Playwright screenshot script for @kkpusid training documentation.
 * Captures public-facing pages.
 */

import pkg from "file:///C:/Users/User/AppData/Local/npm-cache/_npx/fd3bca3c548369c0/node_modules/playwright/index.js";
const { chromium } = pkg;
import fs from "fs";
import path from "path";

const BASE_URL = "http://127.0.0.1:5173";
const OUT_DIR = path.resolve("docs/screenshots");
fs.mkdirSync(OUT_DIR, { recursive: true });

function encodeToBase64URL(obj) {
  const base64 = Buffer.from(JSON.stringify(obj), "utf-8").toString("base64");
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
  return `${encodeToBase64URL(HEADER)}.${encodeToBase64URL(enhanced)}.`;
}

const pages = [
  { name: "globalSplash", file: "01-global-splash.png", wait: 1200 },
  { name: "landingPage", file: "02-landing-page.png", wait: 2500 },
  { name: "authLogin", file: "03-login-page.png", wait: 1500 },
  { name: "accountRegisterPage", file: "04-register-page.png", wait: 1500 },
  { name: "authForgotPassword", file: "05-forgot-password.png", wait: 1500 },
  { name: "authForgotOtp", file: "06-forgot-otp.png", wait: 1200 },
  { name: "authResetPassword", file: "07-reset-password.png", wait: 1200 },
  { name: "privacyPolicy", file: "08-privacy-policy.png", wait: 1500 },
  { name: "termsConditions", file: "09-terms-conditions.png", wait: 1500 },
];

const browser = await chromium.launch({ headless: true });
const context = await browser.newContext({
  viewport: { width: 1440, height: 900 },
  deviceScaleFactor: 1,
});
const page = await context.newPage();

const results = [];
for (const p of pages) {
  const token = jwtEncode({ page: p.name });
  const url = `${BASE_URL}/${token}`;
  try {
    await page.goto(url, { waitUntil: "domcontentloaded", timeout: 20000 });
    await page.waitForTimeout(p.wait);
    // wait for network idle-ish
    await page.waitForTimeout(800);
    const outPath = path.join(OUT_DIR, p.file);
    await page.screenshot({ path: outPath, fullPage: false });
    results.push({ page: p.name, status: "OK", file: p.file });
    console.log(`[OK] ${p.name} -> ${p.file}`);
  } catch (err) {
    results.push({ page: p.name, status: "ERROR", error: String(err) });
    console.log(`[ERROR] ${p.name}: ${err}`);
  }
}

await browser.close();

fs.writeFileSync(
  path.join(OUT_DIR, "capture-results.json"),
  JSON.stringify(results, null, 2),
  "utf-8",
);

console.log("\nDone. Results:");
console.table(results);
