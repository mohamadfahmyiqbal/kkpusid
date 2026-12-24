/**
 * Authentication regression tests — useLoginForm password handling
 *
 * Regression coverage for fix(auth): jangan trim password saat login (a9b35405)
 * Verifies:
 *   - Password without whitespace is passed exactly as entered.
 *   - Password with leading/trailing whitespace is NOT trimmed.
 *   - Whitespace-only passwords pass the existing non-empty check unchanged.
 *   - Empty password is rejected with the expected validation error.
 *   - Exact payload sent to loginService contains the unmodified password.
 */
import { renderHook, act } from "@testing-library/react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { useLoginForm } from "./useLoginForm";

// --- Module mocks -----------------------------------------------------------
vi.mock("react-router-dom", () => ({
  useNavigate: () => vi.fn(),
}));

vi.mock("../../../../utils/helpers", () => ({
  jwtEncode: (payload) => `mock-jwt-${JSON.stringify(payload)}`,
}));

const mockLogin = vi.fn();
vi.mock("../service/loginService", () => ({
  default: {
    login: (...args) => mockLogin(...args),
  },
}));

// ---------------------------------------------------------------------------

function makeEvent() {
  return { preventDefault: vi.fn() };
}

/** Shortcut: set both fields then fire handleLogin */
async function submitForm(result, emailHp, password) {
  act(() => { result.current.setEmailHp(emailHp); });
  act(() => { result.current.setPassword(password); });
  await act(async () => { await result.current.handleLogin(makeEvent()); });
}

beforeEach(() => {
  vi.clearAllMocks();
  mockLogin.mockResolvedValue({
    status: 200,
    data: { success: true, data: { token: "tok", user: { name: "u" } } },
  });
  try { sessionStorage.clear(); } catch { /* no-op */ }
  try { localStorage.clear(); } catch { /* no-op */ }
});

describe("useLoginForm — password payload preservation", () => {
  it("passes a plain password without whitespace exactly as entered", async () => {
    const { result } = renderHook(() => useLoginForm());
    await submitForm(result, "user@example.com", "Secret123");

    expect(mockLogin).toHaveBeenCalledOnce();
    expect(mockLogin.mock.calls[0][0].password).toBe("Secret123");
  });

  it("does NOT trim leading whitespace from the password", async () => {
    const { result } = renderHook(() => useLoginForm());
    await submitForm(result, "user@example.com", "  LeadingSpace1");

    expect(mockLogin).toHaveBeenCalledOnce();
    expect(mockLogin.mock.calls[0][0].password).toBe("  LeadingSpace1");
  });

  it("does NOT trim trailing whitespace from the password", async () => {
    const { result } = renderHook(() => useLoginForm());
    await submitForm(result, "user@example.com", "TrailingSpace1  ");

    expect(mockLogin).toHaveBeenCalledOnce();
    expect(mockLogin.mock.calls[0][0].password).toBe("TrailingSpace1  ");
  });

  it("does NOT trim both leading and trailing whitespace from the password", async () => {
    const { result } = renderHook(() => useLoginForm());
    await submitForm(result, "user@example.com", "  PaddedPassword1  ");

    expect(mockLogin).toHaveBeenCalledOnce();
    expect(mockLogin.mock.calls[0][0].password).toBe("  PaddedPassword1  ");
  });

  it("trims the email/phone identifier (not the password)", async () => {
    const { result } = renderHook(() => useLoginForm());
    await submitForm(result, "  user@example.com  ", "NoTrim1");

    expect(mockLogin).toHaveBeenCalledOnce();
    const call = mockLogin.mock.calls[0][0];
    expect(call.emailHp).toBe("user@example.com");
    expect(call.password).toBe("NoTrim1");
  });
});

describe("useLoginForm — empty / blank password validation", () => {
  it("rejects an empty string password without calling the API", async () => {
    const { result } = renderHook(() => useLoginForm());
    await submitForm(result, "user@example.com", "");

    expect(mockLogin).not.toHaveBeenCalled();
    expect(result.current.passwordInvalid).toBe(true);
    expect(result.current.error).toBe(
      "Email/Nomor Handphone dan Password wajib diisi",
    );
  });

  it("sends a whitespace-only password unchanged", async () => {
    // A string of spaces is truthy in JS — however the app uses `!normalizedPassword`
    // which is false for '   ' (truthy). This test documents the current behaviour:
    // whitespace-only IS accepted as non-empty by the validation guard and IS sent.
    const { result } = renderHook(() => useLoginForm());
    await submitForm(result, "user@example.com", "   ");

    // '   ' is truthy so it passes the !normalizedPassword guard.
    // The client sends it unchanged; backend acceptance is not tested.
    expect(mockLogin).toHaveBeenCalledOnce();
    expect(mockLogin.mock.calls[0][0].password).toBe("   ");
  });
});

describe("useLoginForm — empty email/phone validation", () => {
  it("rejects empty email without calling the API", async () => {
    const { result } = renderHook(() => useLoginForm());
    await submitForm(result, "", "Password123");

    expect(mockLogin).not.toHaveBeenCalled();
    expect(result.current.emailHpInvalid).toBe(true);
  });
});
