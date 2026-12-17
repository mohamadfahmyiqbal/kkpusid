/**
 * Dashboard E2E Tests - kkpusid
 * Tests for authenticated dashboard functionality
 */

import { test, expect } from '@playwright/test';

test.use({ storageState: 'playwright/.auth/user.json' });

test.describe('Dashboard Page', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/dashboard');
    await expect(page).toHaveURL(/\/dashboard/);
  });

  test('should display user profile header', async ({ page }) => {
    // Check for user avatar or name
    await expect(page.getByRole('button', { name: /user/i, approximate: true })).toBeVisible();
    await expect(page.getByRole('button', { name: /pengguna/i, approximate: true })).toBeVisible();
  });

  test('should display notifications bell icon', async ({ page }) => {
    const notificationBell = page.getByRole('button', { name: /notifikasi/i });
    await expect(notificationBell).toBeVisible();
  });

  test('should display saldo ringkasan', async ({ page }) => {
    // Check for balance/saldo section
    await expect(page.getByText(/simpanan/i, { approximate: true })).toBeVisible();
    await expect(page.getByText(/tabungan/i, { approximate: true })).toBeVisible();
  });

  test('should display pending bills/transactions', async ({ page }) => {
    // Check for bills or tagihan section
    await expect(page.getByText(/tagihan|pending/i, { approximate: true })).toBeVisible();
  });

  test('should display menu items', async ({ page }) => {
    // Check for menu items
    await expect(page.getByRole('link', { name: /simpanan/i })).toBeVisible();
    await expect(page.getByRole('link', { name: /tabungan/i })).toBeVisible();
    await expect(page.getByRole('link', { name: /pinjaman/i })).toBeVisible();
    await expect(page.getByRole('link', { name: /arisan/i })).toBeVisible();
  });
});