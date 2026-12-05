/**
 * Layout probe — measures horizontal overflow and page-wrapper width on the
 * pages touched by the page-layout-consistency batch. Runs against the Vite
 * dev server (no backend required; data-dependent pages render empty/error
 * states but the shell + page wrappers still lay out).
 *
 * Usage: node e2e/layout-probe.mjs
 */
import { chromium } from "playwright";

const BASE_URL = process.env.BASE_URL || "http://localhost:5000";
const OUT_DIR = "e2e/screenshots/layout-probe";

const JWT_HEADER = { alg: "none", typ: "JWT", ver: "1.0" };
const TTL_MS = 24 * 60 * 60 * 1000;

function encodeBase64URL(obj) {
  const jsonString = JSON.stringify(obj);
  const uriEncoded = encodeURIComponent(jsonString, "utf8");
  const base64 = Buffer.from(uriEncoded, "utf8").toString("base64");
  return base64.replace(/=/g, "").replace(/\+/g, "-").replace(/\//g, "_");
}

function jwtEncodePage(payload) {
  const enhanced = {
    ...payload,
    _v: "1.0",
    _ts: Date.now(),
    _exp: Date.now() + TTL_MS,
    _src: "layout-probe",
  };
  return `${encodeBase64URL(JWT_HEADER)}.${encodeBase64URL(enhanced)}.`;
}

// Pages fixed in this batch (route token names from PAGE_COMPONENTS).
const PAGES = [
  { name: "arisanPage", label: "Arisan" },
  { name: "detailTabungan", label: "Detail Tabungan" },
  { name: "notificationPage", label: "Notifikasi" },
  { name: "resignationCheck", label: "Resignasi" },
  { name: "pelunasanPage", label: "Pelunasan" },
  { name: "detailMateri", label: "Detail Materi" },
  { name: "formPengajuanTabungan", label: "Form Ajukan Tabungan" },
];

const VIEWPORTS = [
  { label: "mobile-375", width: 375, height: 812 },
  { label: "desktop-1440", width: 1440, height: 900 },
];

async function measure(page) {
  return page.evaluate(() => {
    const de = document.documentElement;
    const body = document.body;
    const wrapper = document.querySelector(".page-wrapper");
    const scrollContent = document.querySelector(".page-scroll-content");
    return {
      innerWidth: window.innerWidth,
      docScrollWidth: de.scrollWidth,
      docClientWidth: de.clientWidth,
      bodyScrollWidth: body.scrollWidth,
      wrapperWidth: wrapper ? Math.round(wrapper.getBoundingClientRect().width) : null,
      scrollContentWidth: scrollContent
        ? Math.round(scrollContent.getBoundingClientRect().width)
        : null,
      overflowX: de.scrollWidth - de.clientWidth,
    };
  });
}

const results = [];

const browser = await chromium.launch({ channel: "chrome" }).catch(() =>
  chromium.launch(),
);

for (const vp of VIEWPORTS) {
  const context = await browser.newContext({
    viewport: { width: vp.width, height: vp.height },
    deviceScaleFactor: 1,
  });
  const page = await context.newPage();
  // Silence backend failures — pages will render empty/error states.
  page.on("pageerror", () => {});
  page.on("console", () => {});

  for (const p of PAGES) {
    const token = jwtEncodePage({ page: p.name });
    const url = `${BASE_URL}/${token}`;
    let rec = {
      viewport: vp.label,
      page: p.name,
      label: p.label,
      ok: false,
      error: null,
    };
    try {
      await page.goto(url, { waitUntil: "domcontentloaded", timeout: 20000 });
      await page.waitForTimeout(2500);
      const m = await measure(page);
      rec = { ...rec, ...m, ok: m.overflowX <= 1 };
      const shot = `${OUT_DIR}/${vp.label}__${p.name}.png`;
      await page.screenshot({ path: shot, fullPage: true }).catch(() => {});
    } catch (e) {
      rec.error = String(e && e.message ? e.message : e);
    }
    results.push(rec);
    const flag = rec.ok ? "OK " : rec.error ? "ERR" : "OVF";
    console.log(
      `${flag} ${vp.label.padEnd(13)} ${p.name.padEnd(22)} ` +
        (rec.error
          ? rec.error
          : `overflowX=${rec.overflowX} wrapper=${rec.wrapperWidth} inner=${rec.innerWidth}`),
    );
  }
  await context.close();
}

await browser.close();

const failures = results.filter((r) => !r.ok && !r.error);
const errors = results.filter((r) => r.error);
console.log(
  `\nSummary: ${results.length} checks, ${failures.length} overflow, ${errors.length} errors`,
);
if (failures.length) {
  console.log("OVERFLOW DETAIL:");
  for (const f of failures) {
    console.log(`  ${f.viewport} ${f.page}: overflowX=${f.overflowX}px`);
  }
}
process.exit(failures.length || errors.length ? 1 : 0);
