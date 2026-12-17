/**
 * Simpanan Pokok & Sukarela E2E Tests - kkpusid
 * Tests for savings account management, deposits, and withdrawals
 */

import { test, expect } from '@playwright/test';

test.use({ storageState: 'playwright/.auth/user.json' });

test.describe('Simpanan Pokok Page', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/simpanan/pokok');
    await expect(page).toHaveURL(/\/simpanan\/pokok\/?/);
  });

  test('should display savings products', async ({ page }) => {
    await expect(page.getByRole('link', { name: /simpanan pokok/i })).toBeVisible();
    await expect(page.getByRole('link', { name: /simpanan sukarela/i })).toBeVisible();
  });

  test('should navigate to setoran pokok page', async ({ page }) => {
    const setoranLink = page.getByRole('link', { name: /setoran pokok/ });
    await expect(setoranLink).toBeVisible();
  });

  test('should navigate to penarikan pokok page', async ({ page }) => {
    const setoranLink = page.getByRole('link', { name: /setoran pokok/ });
    await expect(setoranLink).toBeVisible();
    await setoranLink.click();
    await expect(page).toHaveURL(/\/simpanan\/pokok\/penarikan\/?/);
  });
});

test.describe('Simpanan Sukarela Page', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/simpanan/sukarela');
    await expect(page).toHaveURL(/\/simpanan\/sukarela\/?/);
  });

  test('should display savings programs', async ({ page }) => {
    await expect(page.getByRole('link', { name: /simpanan pokok/i })).toBeVisible();
    await expect(page.getByRole('link', { name: /simpanan sukarela/i })).toBeVisible();
  });

  test('should navigate to setoran sukarela page', async ({ page }) => {
    const setoranLink = page.getByRole('link', { name: /setoran sukarela/ });
    await expect(setoranLink).toBeVisible();
    await setoranLink.click();
    await expect(page).toHaveURL(/\/simpanan\/sukarela\/setoran\/?/);
  });

  test('should show deposit amount field', async ({ page }) => {
    await expect(page.getByLabel(/nominal setoran/)).toBeVisible();
  });
});