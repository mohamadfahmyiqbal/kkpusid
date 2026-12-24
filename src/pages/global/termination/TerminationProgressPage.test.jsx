import React from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import axios from 'axios';
import TerminationProgressPage from './TerminationProgressPage';

vi.mock('axios', () => ({
  default: { get: vi.fn(), post: vi.fn() },
}));

const status = { data: { data: { status: 'WAITING_CONFIRMATION', approvals: [] } } };
const buttonName = /Konfirmasi Dana Diterima/i;

beforeEach(() => {
  vi.resetAllMocks();
  sessionStorage.setItem('token', 'member-token');
  vi.stubEnv('VITE_API_URL', 'https://example.test/custom-api');
  axios.get.mockResolvedValue(status);
});

afterEach(() => {
  cleanup();
  sessionStorage.removeItem('token');
  vi.unstubAllEnvs();
});

describe('TerminationProgressPage', () => {
  it('uses the configured original base URL and member token for both requests', async () => {
    axios.post.mockResolvedValue({ data: { success: true } });
    render(<TerminationProgressPage />);
    fireEvent.click(await screen.findByRole('button', { name: buttonName }));
    expect(await screen.findByText(/Konfirmasi dana diterima berhasil dikirim/i)).toBeInTheDocument();
    const config = expect.objectContaining({
      baseURL: 'https://example.test/custom-api',
      headers: { Authorization: 'Bearer member-token' },
    });
    expect(axios.get).toHaveBeenCalledWith('/anggota/berhenti-keanggotaan/status', config);
    expect(axios.post).toHaveBeenCalledWith('/anggota/berhenti-keanggotaan/konfirmasi', undefined, config);
  });

  it('uses the configured API base URL when the termination URL is absent', async () => {
    vi.stubEnv('VITE_API_URL', '');
    vi.stubEnv('VITE_API_BASE_URL', 'https://example.test/api');
    render(<TerminationProgressPage />);
    await screen.findByRole('button', { name: buttonName });
    expect(axios.get).toHaveBeenCalledWith(expect.any(String), expect.objectContaining({ baseURL: 'https://example.test/api' }));
  });

  it('uses the local API fallback when neither URL is configured', async () => {
    vi.stubEnv('VITE_API_URL', '');
    vi.stubEnv('VITE_API_BASE_URL', '');
    render(<TerminationProgressPage />);
    await screen.findByRole('button', { name: buttonName });
    expect(axios.get).toHaveBeenCalledWith(expect.any(String), expect.objectContaining({ baseURL: 'https://localhost:3445/api' }));
  });

  it('distinguishes a failed status request from no active application', async () => {
    axios.get.mockRejectedValue({ response: { data: { message: 'Status tidak tersedia' } } });
    render(<TerminationProgressPage />);
    expect(await screen.findByText('Status tidak tersedia')).toBeInTheDocument();
    expect(screen.queryByText(/tidak memiliki pengajuan/i)).not.toBeInTheDocument();
  });

  it('shows the backend error rather than an empty state when status is false', async () => {
    axios.get.mockResolvedValue({ data: { status: false, message: 'Status tidak tersedia' } });
    render(<TerminationProgressPage />);
    expect(await screen.findByText('Status tidak tersedia')).toBeInTheDocument();
    expect(screen.queryByText(/tidak memiliki pengajuan/i)).not.toBeInTheDocument();
  });

  it('shows no active application when the status request returns no record', async () => {
    axios.get.mockResolvedValue({ data: { data: null } });
    render(<TerminationProgressPage />);
    expect(await screen.findByText(/tidak memiliki pengajuan/i)).toBeInTheDocument();
  });

  it('prevents duplicate confirmation while the request is pending', async () => {
    let resolve;
    axios.post.mockReturnValue(new Promise((done) => { resolve = done; }));
    render(<TerminationProgressPage />);
    const button = await screen.findByRole('button', { name: buttonName });
    fireEvent.click(button);
    fireEvent.click(button);
    expect(button).toBeDisabled();
    expect(axios.post).toHaveBeenCalledTimes(1);
    await act(async () => resolve({ data: { success: true } }));
    expect(await screen.findByText(/Konfirmasi dana diterima berhasil dikirim/i)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: buttonName })).not.toBeInTheDocument();
    expect(screen.getByText(/Status akun belum diperbarui/i)).toBeInTheDocument();
  });

  it('shows confirmation failure and allows retry', async () => {
    axios.post.mockRejectedValueOnce({ response: { data: { message: 'Konfirmasi gagal' } } });
    axios.post.mockResolvedValueOnce({ data: { success: true } });
    render(<TerminationProgressPage />);
    fireEvent.click(await screen.findByRole('button', { name: buttonName }));
    expect(await screen.findByText('Konfirmasi gagal')).toBeInTheDocument();
    const button = screen.getByRole('button', { name: buttonName });
    expect(button).toBeEnabled();
    fireEvent.click(button);
    expect(await screen.findByText(/Konfirmasi dana diterima berhasil dikirim/i)).toBeInTheDocument();
    expect(axios.post).toHaveBeenCalledTimes(2);
  });

  it('treats an unsuccessful response as a failure', async () => {
    axios.post.mockResolvedValue({ data: { success: false, message: 'Dana belum dapat dikonfirmasi' } });
    render(<TerminationProgressPage />);
    fireEvent.click(await screen.findByRole('button', { name: buttonName }));
    expect(await screen.findByText('Dana belum dapat dikonfirmasi')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: buttonName })).toBeEnabled();
  });
});
