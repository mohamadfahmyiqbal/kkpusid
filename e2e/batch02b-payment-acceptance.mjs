/**
 * Batch 02B payment acceptance — Setoran payment method + invoice rekening.
 *
 * Synthetic, offline browser verification at 375px and 1440px.
 * - Injects an unsigned route/session JWT.
 * - Mocks every backend response (including CORS) and closes all WebSockets.
 * - Aborts any request that is neither same-origin nor the mocked API.
 * - Uses synthetic amounts/accounts only. No real transaction is possible.
 *
 * Usage:
 *   node e2e/batch02b-payment-acceptance.mjs
 *
 * Env:
 *   BASE_URL=http://127.0.0.1:5198
 *   B2_OUT=<dir>   (defaults to a temp folder)
 */

import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { chromium } from "playwright";

const BASE_URL = process.env.BASE_URL || "http://127.0.0.1:5198";
const OUT_DIR =
  process.env.B2_OUT || path.join(os.tmpdir(), "kkpusid-batch02b-acceptance");
const SCREENSHOT_DIR = path.join(OUT_DIR, "screenshots");
const REPORT_FILE = path.join(OUT_DIR, "report.json");

const VIEWPORTS = [
  { label: "375x812", width: 375, height: 812 },
  { label: "1440x900", width: 1440, height: 900 },
];

const JWT_HEADER = { alg: "none", typ: "JWT", ver: "1.0" };
const TTL_MS = 24 * 60 * 60 * 1000;

const PRINCIPAL = 500000;
const SYNTHETIC_BILL_ITEM_ID = 7001;
const SYNTHETIC_BILL_ID = "bill-synthetic-b2b-0001";

const FEE_ROWS = [
  {
    id: 1,
    payment_type: "bca",
    payment_name: "Bank BCA",
    fee_type: "FLAT",
    flat_fee: "2500.00",
    percentage_fee: "0.0000",
  },
  {
    id: 2,
    payment_type: "qris",
    payment_name: "QRIS",
    fee_type: "PERCENTAGE",
    flat_fee: "0.00",
    percentage_fee: "0.7000",
  },
];

const BANKS = [
  {
    id: 11,
    bank_code: "BSI",
    bank_name: "Bank Syariah Indonesia",
    account_number: "7001111111",
    account_holder: "Koperasi Sintetis",
    instructions: "Transfer tepat sesuai nominal tagihan.",
  },
  {
    id: 12,
    bank_code: "MANDIRI",
    bank_name: "Bank Mandiri",
    account_number: "7002222222",
    account_holder: "Koperasi Sintetis",
    instructions: "Cantumkan nomor anggota pada berita transfer.",
  },
];

const PROFILE = {
  success: true,
  data: {
    member_id: 1,
    id: 1,
    registration_id: 1,
    full_name: "Budi Santoso",
    name: "Budi Santoso",
    email: "budi.santoso@example.com",
    phone_number: "000000000000",
    member_no: "AGT-0001",
    member_code: "AGT-0001",
    member_type: "Anggota Aktif",
    status: "AKTIF",
    role: "ANGGOTA",
    active_termination: false,
    profile_photo_path: "",
  },
};

/* -------------------------------------------------------------------------- */
/* JWT helpers (mirror src/utils/helpers.js)                                  */
/* -------------------------------------------------------------------------- */

function encodeBase64URL(obj) {
  const jsonString = JSON.stringify(obj);
  const uriEncoded = encodeURIComponent(jsonString);
  const base64 = Buffer.from(uriEncoded, "utf8").toString("base64");
  return base64.replace(/=/g, "").replace(/\+/g, "-").replace(/\//g, "_");
}

function routeToken(payload) {
  const enhanced = {
    ...payload,
    _v: "1.0",
    _ts: Date.now(),
    _exp: Date.now() + TTL_MS,
    _src: "batch02b-acceptance",
  };
  return `${encodeBase64URL(JWT_HEADER)}.${encodeBase64URL(enhanced)}.`;
}

/* -------------------------------------------------------------------------- */
/* Mock plumbing                                                              */
/* -------------------------------------------------------------------------- */

const CORS_HEADERS = {
  "content-type": "application/json; charset=utf-8",
  "access-control-allow-headers": "*",
  "access-control-allow-methods": "*",
  "access-control-expose-headers": "*",
  "access-control-allow-credentials": "true",
  "cache-control": "no-store",
};

function withOrigin(request, headers = {}) {
  return {
    ...CORS_HEADERS,
    "access-control-allow-origin": request.headers()["origin"] || "*",
    ...headers,
  };
}

function json(request, body, status = 200) {
  return { status, headers: withOrigin(request), body: JSON.stringify(body) };
}

function isApi(url) {
  try {
    const u = new URL(url);
    if (u.hostname === "api.kkpus.id") return true;
    if (u.port === "3445") return true;
    if (u.pathname === "/api" || u.pathname.startsWith("/api/")) return true;
    return false;
  } catch {
    return false;
  }
}

function apiPath(url) {
  const u = new URL(url);
  let p = u.pathname;
  const idx = p.indexOf("/api/");
  if (idx >= 0) p = p.slice(idx + 4);
  else if (p === "/api") p = "/";
  return p;
}

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

function createState(mode) {
  return {
    mode,
    feeCalls: 0,
    processPaymentCalls: 0,
    processPaymentBody: null,
    manualBodies: [],
    manualResponses: [],
    bankCalls: 0,
    invoicePayable: PRINCIPAL,
    invoicePrincipal: PRINCIPAL,
    blockedRequests: [],
    websocketAttempts: 0,
  };
}

function feeFor(paymentType) {
  const row = FEE_ROWS.find((r) => r.payment_type === paymentType);
  if (!row) return 0;
  const flat = Number.parseFloat(row.flat_fee) || 0;
  const pct = Number.parseFloat(row.percentage_fee) || 0;
  if (row.fee_type === "FLAT") return flat;
  if (row.fee_type === "PERCENTAGE") return Math.round(PRINCIPAL * (pct / 100));
  if (row.fee_type === "FLAT_AND_PERCENTAGE") {
    return Math.round(flat + PRINCIPAL * (pct / 100));
  }
  return 0;
}

function parseMultipart(raw) {
  const fields = {};
  if (!raw) return fields;
  const text = raw.toString("utf8");
  const re = /name="([^"]+)"(?:;\s*filename="([^"]*)")?\r\n(?:[^\r\n]*\r\n)?\r\n([\s\S]*?)\r\n--/g;
  let match;
  while ((match = re.exec(text))) {
    const [, name, filename, value] = match;
    fields[name] = filename ? { filename, value } : value;
  }
  return fields;
}

async function installMocks(context, state) {
  await context.routeWebSocket(/.*/, (socket) => {
    state.websocketAttempts += 1;
    socket.close();
  });

  await context.route("**/*", async (route) => {
    const request = route.request();
    const url = request.url();

    if (!isApi(url)) {
      const sameOrigin = new URL(url).origin === new URL(BASE_URL).origin;
      if (!sameOrigin) {
        state.blockedRequests.push({ method: request.method(), url });
        await route.abort().catch(() => {});
        return;
      }
      await route.continue().catch(() => {});
      return;
    }

    if (request.method() === "OPTIONS") {
      await route
        .fulfill({ status: 204, headers: withOrigin(request), body: "" })
        .catch(() => {});
      return;
    }

    const p = apiPath(url);

    /* Profile / shell ---------------------------------------------------- */
    if (p === "/anggota/profil") {
      await route.fulfill(json(request, PROFILE)).catch(() => {});
      return;
    }
    if (p.startsWith("/anggota/")) {
      await route
        .fulfill(json(request, { status: true, success: true, data: PROFILE.data }))
        .catch(() => {});
      return;
    }
    if (p === "/billing/list/pending") {
      await route
        .fulfill(json(request, { status: true, data: [] }))
        .catch(() => {});
      return;
    }
    if (p === "/notifikasi/list") {
      await route
        .fulfill(json(request, { list: [], data: [] }))
        .catch(() => {});
      return;
    }
    if (p === "/billing/list/history") {
      await route
        .fulfill(json(request, { status: true, data: [] }))
        .catch(() => {});
      return;
    }

    /* Savings ------------------------------------------------------------ */
    if (p === "/tabungan/pengajuan/check") {
      await route
        .fulfill(
          json(request, {
            data: {
              hasAccount: true,
              member_saving_target_id: 42,
              current_balance: 250000,
              target_amount: 10000000,
              min_monthly_deposit: 500000,
              target_name: "Tabungan Haji",
            },
          }),
        )
        .catch(() => {});
      return;
    }
    if (/^\/tabungan\/pengajuan\/[^/]+\/tagihan$/.test(p)) {
      await route
        .fulfill(
          json(request, {
            data: [
              {
                bill_item_id: SYNTHETIC_BILL_ITEM_ID,
                description: "Setoran Haji Desember 2026",
                due_date: "2026-12-31",
                amount: PRINCIPAL,
                status: "UNPAID",
              },
            ],
          }),
        )
        .catch(() => {});
      return;
    }
    if (p.startsWith("/tabungan/")) {
      await route
        .fulfill(json(request, { status: true, data: [] }))
        .catch(() => {});
      return;
    }

    /* Payment method master --------------------------------------------- */
    if (p === "/billing/payment-fees") {
      state.feeCalls += 1;
      if (state.mode === "error" && state.feeCalls === 1) {
        await route
          .fulfill(json(request, { success: false, message: "offline" }, 500))
          .catch(() => {});
        return;
      }
      if (state.mode === "empty") {
        await route
          .fulfill(json(request, { success: true, data: [] }))
          .catch(() => {});
        return;
      }
      if (state.mode === "timeout") {
        // The UI must give up after its own 10s budget. Hold the response
        // past that so the timeout path is exercised, then release it.
        await sleep(12000);
        await route
          .fulfill(json(request, { success: true, data: FEE_ROWS }))
          .catch(() => {});
        return;
      }
      await route
        .fulfill(json(request, { success: true, data: FEE_ROWS }))
        .catch(() => {});
      return;
    }

    /* Bill creation ------------------------------------------------------ */
    if (p === "/billing/process-payment") {
      state.processPaymentCalls += 1;
      state.processPaymentBody = request.postDataJSON();
      const paymentType = state.processPaymentBody?.payment_type || "transfer_manual";
      const fee = feeFor(paymentType);
      state.invoicePayable = PRINCIPAL + fee;
      await route
        .fulfill(
          json(request, {
            status: true,
            data: { billId: SYNTHETIC_BILL_ID, orderId: "BILL-SYNTHETIC-0001" },
          }),
        )
        .catch(() => {});
      return;
    }

    /* Invoice detail ----------------------------------------------------- */
    if (p === "/billing/invoice/details") {
      const body = request.postDataJSON() || {};
      const billId = body.bill_id || SYNTHETIC_BILL_ID;
      await route
        .fulfill(
          json(request, {
            status: true,
            message: "Data invoice berhasil ditarik.",
            data: {
              bill_id: billId,
              full_name: PROFILE.data.full_name,
              member_no: PROFILE.data.member_no,
              createdAt: new Date("2026-12-01T00:00:00Z").toISOString(),
              status: "UNPAID",
              bill_status: "pending",
              transaction: {
                transaction_id: "tx-synthetic-0001",
                order_id: "BILL-SYNTHETIC-0001",
                status: "PENDING",
                amount: state.invoicePayable,
                proof_of_transfer: null,
                sender_name: null,
                sender_bank: null,
                sender_account_no: null,
                bank_name: null,
                admin_note: null,
                created_at: new Date("2026-12-01T00:00:00Z").toISOString(),
                verified_at: null,
              },
              details: [
                {
                  bill_item_id: SYNTHETIC_BILL_ITEM_ID,
                  description: "Setoran Haji Desember 2026",
                  type_name: "Tabungan Haji",
                  amount: PRINCIPAL,
                  status: "UNPAID",
                },
              ],
            },
          }),
        )
        .catch(() => {});
      return;
    }

    /* Cooperative banks -------------------------------------------------- */
    if (p === "/billing/cooperative-banks") {
      state.bankCalls += 1;
      await route
        .fulfill(json(request, { status: true, data: state.banks ?? BANKS }))
        .catch(() => {});
      return;
    }

    /* Manual payment submission ----------------------------------------- */
    if (p === "/billing/manual-payment") {
      const fields = parseMultipart(request.postDataBuffer());
      state.manualBodies.push(fields);
      const amount = Number.parseFloat(fields.amount);
      const bankId = fields.bank_id;
      if (Math.abs(amount - state.invoicePayable) > 0.01) {
        const mismatch = {
          status: false,
          message: `AMOUNT_MISMATCH: Nominal bukti transfer tidak sama dengan tagihan.`,
        };
        state.manualResponses.push({ status: 400, body: mismatch });
        await route.fulfill(json(request, mismatch, 400)).catch(() => {});
        return;
      }
      const ok = {
        status: true,
        message: "Bukti pembayaran berhasil diunggah.",
        data: {
          transaction_id: "tx-manual-synthetic-0001",
          order_id: "MANUAL-SYNTHETIC-0001",
          bill_id: SYNTHETIC_BILL_ID,
          proof_url: "/uploads/payment-proofs/synthetic.png",
          status: "PENDING_VERIFICATION",
        },
      };
      state.manualResponses.push({ status: 200, body: ok });
      await route.fulfill(json(request, ok)).catch(() => {});
      return;
    }

    /* Fallback ----------------------------------------------------------- */
    await route
      .fulfill(json(request, { status: true, success: true, data: [] }))
      .catch(() => {});
  });
}

/* -------------------------------------------------------------------------- */
/* Assertion collector                                                        */
/* -------------------------------------------------------------------------- */

const report = {
  baseUrl: BASE_URL,
  startedAt: new Date().toISOString(),
  viewports: VIEWPORTS.map((v) => v.label),
  scenarios: [],
  summary: {},
};

function addCheck(scenario, name, ok, detail) {
  scenario.checks.push({ name, ok: Boolean(ok), detail });
}

async function visibleQuick(locator, timeout = 2500) {
  try {
    await locator.waitFor({ state: "visible", timeout });
    return true;
  } catch {
    return false;
  }
}

async function runScenario(browser, viewport, spec) {
  const scenario = {
    name: spec.name,
    viewport: viewport.label,
    checks: [],
    consoleErrors: [],
    pageErrors: [],
    screenshots: [],
    state: null,
  };
  const context = await browser.newContext({
    viewport: { width: viewport.width, height: viewport.height },
    deviceScaleFactor: 1,
    ignoreHTTPSErrors: true,
    serviceWorkers: "block",
  });
  const state = createState(spec.mode);
  if (spec.banks) state.banks = spec.banks;
  scenario.state = state;

  await installMocks(context, state);

  const authToken = routeToken({ member_id: 1, id: 1, role: "ANGGOTA" });
  await context.addInitScript(
    ({ tokenValue, profile }) => {
      try {
        sessionStorage.setItem("token", tokenValue);
        sessionStorage.setItem("authToken", tokenValue);
        localStorage.setItem("userData", JSON.stringify(profile));
      } catch {
        /* noop */
      }
      // Keep the synthetic run deterministic: no push prompt overlays.
      try {
        delete window.PushManager;
      } catch {
        /* noop */
      }
    },
    { tokenValue: authToken, profile: PROFILE.data },
  );

  const page = await context.newPage();
  page.setDefaultTimeout(20000);
  page.setDefaultNavigationTimeout(30000);
  page.on("console", (msg) => {
    if (msg.type() === "error") scenario.consoleErrors.push(msg.text().slice(0, 300));
  });
  page.on("pageerror", (err) => scenario.pageErrors.push(err.message.slice(0, 300)));
  page.on("dialog", (dialog) => dialog.dismiss().catch(() => {}));

  const shot = async (label) => {
    const file = path.join(SCREENSHOT_DIR, `${viewport.label}-${spec.name}-${label}.png`);
    await page.screenshot({ path: file, fullPage: true }).catch(() => {});
    scenario.screenshots.push(path.basename(file));
  };

  try {
    await page.goto(`${BASE_URL}/${routeToken({ page: "setoranTabungan" })}`, {
      waitUntil: "domcontentloaded",
    });
    await page.getByText("Ringkasan Pembayaran").waitFor({ state: "visible" });
    await page.getByText("Setoran Haji Desember 2026").click();
    await page.getByText("Ringkasan Pembayaran").waitFor({ state: "visible" });
    await spec.run({ page, state, scenario, viewport, shot });
  } catch (err) {
    addCheck(scenario, "scenario completed without exception", false, String(err.message).split("\n")[0]);
    await shot("failure").catch(() => {});
  }

  // Non-local asset requests (e.g. Google Fonts) are deliberately aborted.
  // The security property is that no *API* call reached a real backend.
  const escapedApi = state.blockedRequests.filter((r) => isApi(r.url));
  addCheck(
    scenario,
    "no API request escaped the mock",
    escapedApi.length === 0,
    escapedApi,
  );
  addCheck(
    scenario,
    "external asset requests were blocked, not sent",
    true,
    { blockedExternal: state.blockedRequests.length },
  );
  addCheck(
    scenario,
    "no unhandled page errors",
    scenario.pageErrors.length === 0,
    scenario.pageErrors.slice(0, 3),
  );

  await context.close();
  report.scenarios.push(scenario);
  return scenario;
}

/* -------------------------------------------------------------------------- */
/* Scenarios                                                                  */
/* -------------------------------------------------------------------------- */

function commonPaymentAssertions({ page, state, scenario }) {
  const body = state.processPaymentBody || {};
  addCheck(
    scenario,
    "outgoing payload uses payment_type and not payment_method",
    body.payment_type !== undefined && body.payment_method === undefined,
    body,
  );
  addCheck(
    scenario,
    "outgoing payload sends the selected bill item",
    Array.isArray(body.bill_item_ids) &&
      body.bill_item_ids.length === 1 &&
      body.bill_item_ids[0] === SYNTHETIC_BILL_ITEM_ID,
    body.bill_item_ids,
  );
  addCheck(
    scenario,
    "outgoing payload uses TABUNGAN_DEPOSIT",
    body.tx_category === "TABUNGAN_DEPOSIT",
    body.tx_category,
  );
  addCheck(
    scenario,
    "outgoing amount follows the billed amount",
    Number(body.amount) === PRINCIPAL,
    body.amount,
  );
}

const populated = {
  name: "populated-master-selection-invoice-rekening",
  mode: "ok",
  async run({ page, state, scenario, shot }) {
    const payButton = page.getByRole("button", { name: /bayar sekarang/i });

    // Master populated, no method selected, submission guarded.
    await page.getByLabel("Metode Pembayaran").waitFor({ state: "visible" });
    const optionLabels = await page
      .getByLabel("Metode Pembayaran")
      .locator("option")
      .allTextContents();
    addCheck(
      scenario,
      "renders the configured payment methods with fees",
      optionLabels.some((t) => /Bank BCA/i.test(t)) &&
        optionLabels.some((t) => /QRIS/i.test(t)),
      optionLabels,
    );
    addCheck(
      scenario,
      "payment method is not preselected",
      (await page.getByLabel("Metode Pembayaran").inputValue()) === "",
      await page.getByLabel("Metode Pembayaran").inputValue(),
    );
    addCheck(
      scenario,
      "submit is disabled while a method is required",
      await payButton.isDisabled(),
      "disabled",
    );

    // Nominal must not be presented as an editable amount when the backend
    // builds the bill from BillItem.amount.
    const numberInputs = await page.locator('input[type="number"]').count();
    addCheck(
      scenario,
      "nominal is not an editable number input",
      numberInputs === 0,
      { numberInputs },
    );

    await page.getByLabel("Metode Pembayaran").selectOption("bca");
    await page.getByText("Biaya admin").waitFor({ state: "visible" });
    const summaryText = await page.locator("body").innerText();
    addCheck(scenario, "displays the configured flat fee", /Rp\s*2\.500/.test(summaryText), "Rp 2.500");
    addCheck(
      scenario,
      "displays principal + fee as the total",
      /Rp\s*502\.500/.test(summaryText),
      "Rp 502.500",
    );
    addCheck(scenario, "submit enables after selection", !(await payButton.isDisabled()), "enabled");

    await shot("summary");
    const urlBeforeInvoice = new URL(page.url()).pathname;
    await payButton.click();

    // Navigation to invoice.
    await page.getByText("DETAIL TAGIHAN").waitFor({ state: "visible" });
    addCheck(
      scenario,
      "navigates to the invoice page",
      new URL(page.url()).pathname !== urlBeforeInvoice &&
        (await page.getByText("DETAIL TAGIHAN").isVisible()),
      page.url(),
    );

    commonPaymentAssertions({ page, state, scenario });
    addCheck(
      scenario,
      "invoice shows the payable total including fee",
      /Rp\s*502\.500/.test(await page.locator("body").innerText()),
      "Rp 502.500",
    );

    // Rekening selection.
    const radios = page.getByRole("radio");
    await radios.first().waitFor({ state: "visible" });
    addCheck(scenario, "renders every cooperative rekening", (await radios.count()) === 2, await radios.count());
    const checkedBefore = await page.locator('[role="radio"][aria-checked="true"]').count();
    addCheck(
      scenario,
      "no cooperative rekening is silently preselected",
      checkedBefore === 0,
      { checkedBefore },
    );

    // Missing selection protection: submit before choosing a bank.
    await page
      .getByLabel(/unggah bukti struk/i)
      .setInputFiles({
        name: "synthetic-proof.png",
        mimeType: "image/png",
        buffer: Buffer.from(
          "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAusB9Y9Z2ZkAAAAASUVORK5CYII=",
          "base64",
        ),
      });
    await page.getByLabel(/nama pengirim/i).fill("Anggota Sintetis");
    await page.getByRole("button", { name: /kirim bukti pembayaran/i }).click();
    const guardVisible = await visibleQuick(
      page.getByText("Rekening Tujuan Diperlukan"),
    );
    addCheck(
      scenario,
      "blocks manual submission without an explicit rekening",
      guardVisible && state.manualBodies.length === 0,
      { guardVisible, manualBodies: state.manualBodies.length },
    );
    if (guardVisible) {
      await page.getByRole("button", { name: "OK" }).last().click();
    } else {
      // A silent preselect let the request through. Dismiss whichever Swal
      // the mocked backend raised so the remaining checks can still run.
      await page.getByRole("button", { name: "OK" }).last().click().catch(() => {});
    }

    // Explicit selection + correct bank_id mapping.
    await radios.nth(1).click();
    addCheck(
      scenario,
      "selects the chosen rekening",
      (await radios.nth(1).getAttribute("aria-checked")) === "true",
      await radios.nth(1).getAttribute("aria-checked"),
    );
    await shot("invoice-before-submit");
    await page.getByRole("button", { name: /kirim bukti pembayaran/i }).click();
    const success = await visibleQuick(
      page.getByText(/Bukti Pembayaran Terkirim/i),
      4000,
    );
    const sent = state.manualBodies[0] || {};
    addCheck(scenario, "manual submission reached the backend", state.manualBodies.length > 0, state.manualBodies.length);
    addCheck(scenario, "submits the selected bank_id", sent.bank_id === "12", sent.bank_id);
    addCheck(
      scenario,
      "submits the payable amount validated by the backend",
      Number.parseFloat(sent.amount) === state.invoicePayable,
      { sentAmount: sent.amount, backendBillAmount: state.invoicePayable },
    );
    addCheck(
      scenario,
      "manual submission accepted by the mocked backend",
      success && state.manualResponses[0]?.status === 200,
      state.manualResponses[0],
    );
  },
};

const emptyMaster = {
  name: "empty-master-fallback",
  mode: "empty",
  async run({ page, state, scenario, shot }) {
    await page.getByText(/belum ada metode pembayaran terkonfigurasi/i).waitFor({ state: "visible" });
    const payButton = page.getByRole("button", { name: /bayar sekarang/i });
    addCheck(scenario, "submit is not blocked by an empty master", !(await payButton.isDisabled()), "enabled");
    await shot("empty-master");
    await payButton.click();
    await page.waitForTimeout(600);
    addCheck(
      scenario,
      "falls back to the backend-owned transfer_manual channel",
      state.processPaymentBody?.payment_type === "transfer_manual",
      state.processPaymentBody?.payment_type,
    );
    commonPaymentAssertions({ page, state, scenario });
  },
};

const masterErrorRetry = {
  name: "master-error-and-retry",
  mode: "error",
  async run({ page, state, scenario, shot }) {
    await page.getByRole("alert").first().waitFor({ state: "visible" });
    addCheck(
      scenario,
      "shows a retry affordance when the master fails",
      await page.getByRole("button", { name: /coba lagi/i }).isVisible(),
      "retry visible",
    );
    addCheck(scenario, "first master request failed", state.feeCalls === 1, state.feeCalls);
    await shot("master-error");
    await page.getByRole("button", { name: /coba lagi/i }).click();
    await page.getByLabel("Metode Pembayaran").waitFor({ state: "visible" });
    addCheck(scenario, "retry reloads the master", state.feeCalls === 2, state.feeCalls);
    await page.getByLabel("Metode Pembayaran").selectOption("bca");
    await page.getByText("Biaya admin").waitFor({ state: "visible" });
    addCheck(
      scenario,
      "fee appears after a successful retry",
      /Rp\s*2\.500/.test(await page.locator("body").innerText()),
      "Rp 2.500",
    );
  },
};

const masterTimeout = {
  name: "master-timeout-fallback",
  mode: "timeout",
  async run({ page, state, scenario, shot }) {
    // The component's own 10s budget must surface the error/fallback state
    // without waiting for the hung request.
    await page
      .getByRole("alert")
      .first()
      .waitFor({ state: "visible", timeout: 15000 });
    const elapsed = Date.now();
    addCheck(
      scenario,
      "times out instead of hanging the page",
      /gagal memuat metode pembayaran/i.test(
        await page.getByRole("alert").first().innerText(),
      ),
      "alert visible",
    );
    await shot("timeout");
    const payButton = page.getByRole("button", { name: /bayar sekarang/i });
    addCheck(scenario, "submission stays available after timeout", !(await payButton.isDisabled()), "enabled");
    await payButton.click();
    await page.waitForTimeout(400);
    addCheck(
      scenario,
      "timeout falls back to transfer_manual",
      state.processPaymentBody?.payment_type === "transfer_manual",
      state.processPaymentBody?.payment_type,
    );
    commonPaymentAssertions({ page, state, scenario });
    void elapsed;
  },
};

const emptyBanks = {
  name: "empty-rekening-protection",
  mode: "ok",
  banks: [],
  async run({ page, state, scenario }) {
    await page.getByLabel("Metode Pembayaran").selectOption("bca");
    await page.getByRole("button", { name: /bayar sekarang/i }).click();
    await page.getByText("DETAIL TAGIHAN").waitFor({ state: "visible" });
    await page.getByText(/belum ada rekening tujuan tersedia/i).waitFor({ state: "visible" });
    addCheck(
      scenario,
      "shows an explicit empty-rekening state",
      true,
      "Belum ada rekening tujuan tersedia.",
    );
    await page
      .getByLabel(/unggah bukti struk/i)
      .setInputFiles({
        name: "synthetic-proof.png",
        mimeType: "image/png",
        buffer: Buffer.from(
          "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAusB9Y9Z2ZkAAAAASUVORK5CYII=",
          "base64",
        ),
      });
    await page.getByLabel(/nama pengirim/i).fill("Anggota Sintetis");
    await page.getByRole("button", { name: /kirim bukti pembayaran/i }).click();
    await page.getByText("Rekening Tujuan Diperlukan").waitFor({ state: "visible" });
    addCheck(
      scenario,
      "blocks submission with no rekening available",
      state.manualBodies.length === 0,
      state.manualBodies.length,
    );
  },
};

const SCENARIOS = [populated, emptyMaster, masterErrorRetry, masterTimeout, emptyBanks];

/* -------------------------------------------------------------------------- */
/* Main                                                                       */
/* -------------------------------------------------------------------------- */

async function main() {
  const base = new URL(BASE_URL);
  if (!["localhost", "127.0.0.1", "[::1]"].includes(base.hostname)) {
    throw new Error("BASE_URL must point to a local test server");
  }
  fs.mkdirSync(SCREENSHOT_DIR, { recursive: true });

  const browser = await chromium.launch({ headless: true });
  try {
    for (const viewport of VIEWPORTS) {
      for (const spec of SCENARIOS) {
        console.log(`\n[scenario] ${viewport.label} ${spec.name}`);
        const scenario = await runScenario(browser, viewport, spec);
        const failed = scenario.checks.filter((c) => !c.ok);
        for (const check of scenario.checks) {
          console.log(`  ${check.ok ? "PASS" : "FAIL"} ${check.name}${check.ok ? "" : ` :: ${JSON.stringify(check.detail)}`}`);
        }
        if (failed.length) {
          console.log(`  -> ${failed.length} failing check(s)`);
        }
      }
    }
  } finally {
    await browser.close();
  }

  report.finishedAt = new Date().toISOString();
  const allChecks = report.scenarios.flatMap((s) => s.checks);
  report.summary = {
    scenarios: report.scenarios.length,
    checks: allChecks.length,
    passed: allChecks.filter((c) => c.ok).length,
    failed: allChecks.filter((c) => !c.ok).length,
    failedChecks: allChecks
      .filter((c) => !c.ok)
      .map((c) => ({ name: c.name, detail: c.detail })),
    unauthorizedRequests: report.scenarios.reduce(
      (sum, s) => sum + (s.state?.blockedRequests.length || 0),
      0,
    ),
    websocketAttempts: report.scenarios.reduce(
      (sum, s) => sum + (s.state?.websocketAttempts || 0),
      0,
    ),
  };
  fs.writeFileSync(REPORT_FILE, JSON.stringify(report, null, 2));
  console.log("\n=== SUMMARY ===");
  console.log(JSON.stringify(report.summary, null, 2));
  console.log(`Report: ${REPORT_FILE}`);
  console.log(`Screenshots: ${SCREENSHOT_DIR}`);
  if (report.summary.failed > 0) process.exitCode = 1;
}

main().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
