import { afterEach, expect, test, vi } from 'vitest';
import { jwtDecodePage, jwtEncode } from './helpers';

afterEach(() => vi.restoreAllMocks());

test('encoding failure falls back to the public landing route', () => {
  vi.spyOn(console, 'error').mockImplementation(() => {});
  vi.spyOn(globalThis, 'btoa').mockImplementation(() => { throw new Error('unavailable'); });
  expect(jwtEncode({ page: 'dashboard' })).toBe('landingPage');
  expect(jwtDecodePage('landingPage')).toEqual({ page: 'landingPage', _error: true });
});

test('normal encoded routes retain their page data', () => {
  expect(jwtDecodePage(jwtEncode({ page: 'dashboard' })).page).toBe('dashboard');
});
