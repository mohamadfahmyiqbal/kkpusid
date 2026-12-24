import { describe, test, expect, vi, beforeEach } from "vitest";
import { renderHook, act } from "@testing-library/react";
import useAccountRegister from "../useAccountRegister";

// Mock dependencies
vi.mock("react-router-dom", () => ({
  useNavigate: () => vi.fn(),
}));

vi.mock("sweetalert2", () => ({
  default: {
    fire: vi.fn(),
  },
}));

vi.mock("../service/authService", () => ({
  default: {
    register: vi.fn(),
  },
}));

vi.mock("./useNotificationPermission", () => ({
  default: () => ({ notifPermission: "default", vapidPublicKey: "test-key" }),
}));

vi.mock("./usePushSubscription", () => ({
  default: () => vi.fn(),
}));

const typeInto = (result, name, value, type = "text") => {
  act(() => {
    result.current.handleInputChange({ target: { name, value, type } });
  });
};

const submit = async (result) => {
  await act(async () => {
    await result.current.handleRegister({ preventDefault: () => {} });
  });
};

describe("useAccountRegister - validasi form pendaftaran", () => {
  let result;

  beforeEach(() => {
    vi.clearAllMocks();
    ({ result } = renderHook(() => useAccountRegister()));
  });

  describe("Nama (nama)", () => {
    test("kosong → error NAME_REQUIRED", async () => {
      await submit(result);
      expect(result.current.errors.nama).toBeTruthy();
      expect(result.current.errors.nama).toMatch(/wajib diisi/i);
    });

    test("kurang dari 3 karakter → error NAME_MIN_LENGTH", async () => {
      typeInto(result, "nama", "Ab");
      await submit(result);
      expect(result.current.errors.nama).toMatch(/minimal 3 karakter/i);
    });

    test("valid (≥3 karakter) → tidak error", async () => {
      typeInto(result, "nama", "John Doe");
      await submit(result);
      expect(result.current.errors.nama).toBeFalsy();
    });
  });

  describe("Email (email)", () => {
    test("kosong → error EMAIL_REQUIRED", async () => {
      await submit(result);
      expect(result.current.errors.email).toMatch(/wajib diisi/i);
    });

    test("format tidak valid → error EMAIL_INVALID", async () => {
      typeInto(result, "email", "invalid-email", "email");
      await submit(result);
      expect(result.current.errors.email).toMatch(/tidak valid/i);
    });

    test("format valid → tidak error", async () => {
      typeInto(result, "email", "user@example.com", "email");
      await submit(result);
      expect(result.current.errors.email).toBeFalsy();
    });
  });

  describe("Password (password)", () => {
    test("kosong → error PASSWORD_REQUIRED", async () => {
      await submit(result);
      expect(result.current.errors.password).toMatch(/wajib diisi/i);
    });

    test("kurang dari 8 karakter → error PASSWORD_MIN_LENGTH", async () => {
      typeInto(result, "password", "Ab1!", "password");
      await submit(result);
      expect(result.current.errors.password).toMatch(/minimal 8 karakter/i);
    });

    test("tanpa huruf besar → error PASSWORD_STRENGTH", async () => {
      typeInto(result, "password", "password1!", "password");
      await submit(result);
      expect(result.current.errors.password).toMatch(/huruf besar/i);
    });

    test("tanpa huruf kecil → error PASSWORD_STRENGTH", async () => {
      typeInto(result, "password", "PASSWORD1!", "password");
      await submit(result);
      expect(result.current.errors.password).toMatch(/huruf kecil/i);
    });

    test("tanpa angka → error PASSWORD_STRENGTH", async () => {
      typeInto(result, "password", "Password!", "password");
      await submit(result);
      expect(result.current.errors.password).toMatch(/angka/i);
    });

    test("tanpa karakter khusus → error PASSWORD_STRENGTH", async () => {
      typeInto(result, "password", "Password1", "password");
      await submit(result);
      expect(result.current.errors.password).toMatch(/karakter khusus/i);
    });

    // Regresi: karakter khusus yang DULU ditolak sekarang harus diterima.
    // Ini adalah inti bug: regex lama hanya mengizinkan @$!%*?&
    const accepted = [
      ["@", "at"],
      ["#", "hash"],
      [".", "titik"],
      ["_", "underscore"],
      ["-", "strip"],
      ["%", "persen"],
      ["^", "caret"],
      ["~", "tilde"],
      ["+", "plus"],
      ["&", "ampersand"],
      ["/", "slash"],
      ["!", "seru"],
      ["?", "tanya"],
      ["*", "bintang"],
      ["$", "dollar"],
    ];

    test.each(accepted)(
      'valid: karakter khusus "%s" (%s) → tidak error',
      async (special) => {
        typeInto(result, "password", `Password1${special}`, "password");
        typeInto(result, "confirmPassword", `Password1${special}`, "password");
        await submit(result);
        expect(result.current.errors.password).toBeFalsy();
      },
    );
  });

  describe("Konfirmasi Password (confirmPassword)", () => {
    test("kosong → error", async () => {
      typeInto(result, "password", "Password1@", "password");
      await submit(result);
      expect(result.current.errors.confirmPassword).toMatch(/wajib diisi/i);
    });

    test("tidak cocok → error", async () => {
      typeInto(result, "password", "Password1@", "password");
      typeInto(result, "confirmPassword", "Password2@", "password");
      await submit(result);
      expect(result.current.errors.confirmPassword).toMatch(/tidak cocok/i);
    });

    test("cocok → tidak error", async () => {
      typeInto(result, "password", "Password1@", "password");
      typeInto(result, "confirmPassword", "Password1@", "password");
      await submit(result);
      expect(result.current.errors.confirmPassword).toBeFalsy();
    });
  });

  describe("Validasi menyeluruh (semua field valid)", () => {
    test("form lengkap valid → semua error falsy", async () => {
      typeInto(result, "nama", "John Doe");
      typeInto(result, "email", "john@example.com", "email");
      typeInto(result, "password", "Password1@", "password");
      typeInto(result, "confirmPassword", "Password1@", "password");
      await submit(result);
      expect(result.current.errors.nama).toBeFalsy();
      expect(result.current.errors.email).toBeFalsy();
      expect(result.current.errors.password).toBeFalsy();
      expect(result.current.errors.confirmPassword).toBeFalsy();
    });
  });

  describe("Sanitasi nama: karakter khusus dihapus tanpa error", () => {
    test("nama dengan apostrof (O'Brien) → disimpan sebagai OBrien", () => {
      typeInto(result, "nama", "O'Brien");
      expect(result.current.formData.nama).toBe("OBrien");
    });

    test("nama dengan strip (Smith-John) → disimpan sebagai SmithJohn", () => {
      typeInto(result, "nama", "Smith-John");
      expect(result.current.formData.nama).toBe("SmithJohn");
    });

    test("nama dengan titik (Dr. Smith) → disimpan sebagai Dr Smith", () => {
      typeInto(result, "nama", "Dr. Smith");
      expect(result.current.formData.nama).toBe("Dr Smith");
    });
  });
});
