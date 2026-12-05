// Supply test credentials and route tokens via the environment; never commit them.
import { chromium } from 'playwright';
import fs from 'fs';
import path from 'path';

const required = ['TEST_EMAIL', 'TEST_PASSWORD', 'LOGIN_ROUTE_TOKEN', 'DASHBOARD_ROUTE_TOKEN'];
const missing = required.filter((name) => !process.env[name]?.trim());
if (missing.length) throw new Error(`Missing required configuration: ${missing.join(', ')}`);
const baseUrl = process.env.BASE_URL || 'http://localhost:5173';

const browser = await chromium.launch({ headless: true });
try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  await page.goto(`${baseUrl}/${encodeURIComponent(process.env.LOGIN_ROUTE_TOKEN)}`, { waitUntil: 'domcontentloaded' });
  await page.locator('#login-email-phone, input[name="email"], input[placeholder*="Email"]').fill(process.env.TEST_EMAIL);
  await page.locator('#login-password, input[name="password"], input[type="password"]').fill(process.env.TEST_PASSWORD);
  await page.locator('button:has-text("Masuk Sekarang"), button[type="submit"]').click();
  await page.waitForFunction(() => localStorage.getItem('token'), { timeout: 15000 });
  const storage = await page.evaluate(() => ({ token: localStorage.getItem('token'), userData: localStorage.getItem('userData') }));
  const file = path.join(process.cwd(), 'e2e', '.auth-state.json');
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, JSON.stringify(storage, null, 2), { mode: 0o600 });
  await page.goto(`${baseUrl}/${encodeURIComponent(process.env.DASHBOARD_ROUTE_TOKEN)}`, { waitUntil: 'domcontentloaded' });
  console.log('Test authentication state saved.');
} finally {
  await browser.close();
}
