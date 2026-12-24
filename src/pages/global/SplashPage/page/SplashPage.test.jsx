import React from 'react';
import { afterEach, expect, it } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import SplashPage from './SplashPage';

afterEach(() => {
  cleanup();
  localStorage.removeItem('splash-test-session');
  localStorage.removeItem('app_version');
  sessionStorage.removeItem('splash-test-draft');
  document.cookie = 'splash_test_session=; Max-Age=0; path=/';
});

it('preserves session data, drafts and cookies when opening the splash page after a version change', () => {
  localStorage.setItem('app_version', 'outdated-test-version');
  localStorage.setItem('splash-test-session', 'member-session');
  sessionStorage.setItem('splash-test-draft', 'unfinished-draft');
  document.cookie = 'splash_test_session=member-cookie; path=/';

  render(<MemoryRouter><SplashPage /></MemoryRouter>);

  expect(screen.getByRole('button', { name: /lewati halaman pembuka/i })).toBeInTheDocument();
  expect(localStorage.getItem('splash-test-session')).toBe('member-session');
  expect(sessionStorage.getItem('splash-test-draft')).toBe('unfinished-draft');
  expect(document.cookie).toContain('splash_test_session=member-cookie');
});
