/* Run against a local development server: node scripts/check-form-controls.cjs */
const { chromium } = require("playwright");
const assert = require("node:assert/strict");
const origin = process.env.FORM_TEST_ORIGIN || "http://127.0.0.1:5001";

const encode = (value) => Buffer.from(encodeURIComponent(JSON.stringify(value))).toString("base64url");
const route = (page) => `${encode({ alg: "none", typ: "JWT", ver: "1.0" })}.${encode({ page, _v: "1.0", _ts: Date.now(), _exp: Date.now() + 86400000 })}.`;

(async () => {
  const browser = await chromium.launch();
  try {
    for (const width of [375, 1440]) {
      const page = await browser.newPage({ viewport: { width, height: 900 }, reducedMotion: "reduce" });
      for (const name of ["authLogin", "accountRegisterPage"]) {
        await page.goto(`${origin}/${route(name)}`);
        const inputs = page.locator("input.form-control");
        await inputs.first().waitFor();
        const measurements = await inputs.evaluateAll((elements) => elements.map((element) => {
          const rect = element.getBoundingClientRect();
          return { type: element.type, width: rect.width, height: rect.height };
        }));
        assert.ok(measurements.every((item) => item.width > 0 && item.height >= 44));
        const eyes = page.locator(".pbs-password-eye-btn");
        for (let i = 0; i < await eyes.count(); i++) {
          const eye = eyes.nth(i);
          const box = await eye.boundingBox();
          assert.ok(box.width >= 44 && box.height >= 44, `eye target: ${JSON.stringify(box)}`);
          const group = eye.locator("..");
          const password = group.locator("input");
          const inputBox = await password.boundingBox();
          assert.ok(Math.abs(inputBox.right - box.x) <= 2 || Math.abs(inputBox.x + inputBox.width - box.x) <= 2);
          await eye.click();
          assert.equal(await password.getAttribute("type"), "text");
          await eye.click();
          assert.equal(await password.getAttribute("type"), "password");
        }
        console.log(JSON.stringify({ width, route: name, measurements }));
      }
      await page.route("**/*", (request) => {
        if (request.request().url().startsWith(`${origin}/`)) return request.continue();
        if (request.request().url().includes("/anggota/profil")) {
          return request.fulfill({ json: { success: true, data: { id: 1, member_id: 1, full_name: "Synthetic Member" } } });
        }
        return request.fulfill({ json: { success: true, data: [] } });
      });
      await page.addInitScript(() => {
        sessionStorage.setItem("token", "synthetic");
        sessionStorage.setItem("authToken", "synthetic");
      });
      await page.goto(`${origin}/${route("formPengajuanPinjaman")}`);
      const currency = page.getByPlaceholder("Contoh: 5.000.000");
      await currency.waitFor();
      await currency.fill("5000000");
      assert.ok((await currency.inputValue()).includes("5"));
      const controls = page.locator("input.form-control:not([type=file]), select.form-select, textarea.form-control");
      const dimensions = await controls.evaluateAll((elements) => elements.map((element) => {
        const rect = element.getBoundingClientRect();
        return { type: element.type, width: rect.width, height: rect.height };
      }));
      assert.ok(dimensions.length >= 3 && dimensions.every((item) => item.width > 0 && item.height >= 44));
      const iconAlignment = await currency.evaluate((element) => {
        const input = element.getBoundingClientRect();
        const icon = element.parentElement.querySelector("svg").getBoundingClientRect();
        return { gap: input.x + parseFloat(getComputedStyle(element).paddingLeft) - icon.right, vertical: Math.abs((input.top + input.bottom - icon.top - icon.bottom) / 2) };
      });
      assert.ok(iconAlignment.gap >= 0 && iconAlignment.vertical < 3, JSON.stringify(iconAlignment));
      await currency.evaluate((element) => {
        element.style.setProperty("transition", "none", "important");
        element.classList.add("is-invalid");
      });
      await currency.focus();
      assert.equal(await currency.evaluate((element) => getComputedStyle(element).borderColor), "rgb(220, 53, 69)");
      await currency.evaluate((element) => { element.disabled = true; });
      assert.equal(await currency.evaluate((element) => getComputedStyle(element).backgroundColor), "rgb(241, 245, 249)");
      await currency.evaluate((element) => { element.disabled = false; });
      await page.getByText("Pencairan Tunai", { exact: true }).click();
      const date = page.locator('input[type="date"]');
      await date.waitFor();
      await date.fill("2026-12-15");
      assert.equal(await date.inputValue(), "2026-12-15");
      assert.ok((await date.boundingBox()).height >= 44);
      console.log(JSON.stringify({ width, route: "formPengajuanPinjaman", dimensions }));
      await page.goto(`${origin}/${route("formPendanaanSyariah")}`);
      const area = page.locator("textarea.form-control").first();
      await area.waitFor();
      await area.fill("Alamat uji sintetis");
      assert.equal(await area.inputValue(), "Alamat uji sintetis");
      const areaBox = await area.boundingBox();
      assert.ok(areaBox.height >= 88 && areaBox.width > 0);
      console.log(JSON.stringify({ width, route: "formPendanaanSyariah", textarea: areaBox }));
      await page.close();
    }
  } finally {
    await browser.close();
  }
})().catch((error) => { console.error(error); process.exitCode = 1; });
