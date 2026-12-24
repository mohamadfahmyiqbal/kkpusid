import { describe, expect, test } from "vitest";
import {
  calculatePaymentFeeAmount,
  formatPaymentFeeLabel,
  normalizePaymentMethods,
} from "./paymentFee";

const formatCurrency = (value) => new Intl.NumberFormat("id-ID").format(value);

describe("normalizePaymentMethods", () => {
  test("maps configured fee rows into selectable methods", () => {
    const methods = normalizePaymentMethods({
      success: true,
      data: [
        { id: 1, payment_type: "bca", payment_name: "Bank BCA", fee_type: "FLAT", flat_fee: "2500.00", percentage_fee: "0.0000" },
        { id: 2, payment_type: "qris", payment_name: "QRIS", fee_type: "PERCENTAGE", flat_fee: "0.00", percentage_fee: "0.7000" },
      ],
    });

    expect(methods).toEqual([
      { paymentType: "bca", name: "Bank BCA", feeType: "FLAT", flatFee: 2500, percentageFee: 0 },
      { paymentType: "qris", name: "QRIS", feeType: "PERCENTAGE", flatFee: 0, percentageFee: 0.7 },
    ]);
  });

  test("accepts a bare array and drops rows without a payment type", () => {
    const methods = normalizePaymentMethods([
      { payment_type: "bca", payment_name: "BCA" },
      { payment_type: "   " },
      { payment_name: "No type" },
      null,
    ]);

    expect(methods).toHaveLength(1);
    expect(methods[0].paymentType).toBe("bca");
  });

  test("returns an empty list for unknown payload shapes", () => {
    expect(normalizePaymentMethods(undefined)).toEqual([]);
    expect(normalizePaymentMethods({ data: null })).toEqual([]);
    expect(normalizePaymentMethods({ success: false })).toEqual([]);
  });
});

describe("calculatePaymentFeeAmount", () => {
  test("mirrors FLAT pricing", () => {
    expect(calculatePaymentFeeAmount({ feeType: "FLAT", flatFee: 2500 }, 10000)).toBe(2500);
  });

  test("mirrors PERCENTAGE pricing with integer rounding", () => {
    expect(calculatePaymentFeeAmount({ feeType: "PERCENTAGE", percentageFee: 0.7 }, 10000)).toBe(70);
    expect(calculatePaymentFeeAmount({ feeType: "PERCENTAGE", percentageFee: 0.7 }, 10001)).toBe(70);
  });

  test("mirrors FLAT_AND_PERCENTAGE pricing", () => {
    expect(
      calculatePaymentFeeAmount({ feeType: "FLAT_AND_PERCENTAGE", flatFee: 1000, percentageFee: 0.7 }, 10000)
    ).toBe(1070);
  });

  test("returns zero for unknown fee types or invalid amounts", () => {
    expect(calculatePaymentFeeAmount({ feeType: "UNKNOWN", flatFee: 2500 }, 10000)).toBe(0);
    expect(calculatePaymentFeeAmount({ feeType: "FLAT", flatFee: 2500 }, 0)).toBe(0);
    expect(calculatePaymentFeeAmount(null, 10000)).toBe(0);
  });
});

describe("formatPaymentFeeLabel", () => {
  test("describes flat, percentage and combined fees", () => {
    expect(formatPaymentFeeLabel({ feeType: "FLAT", flatFee: 2500 }, formatCurrency)).toBe("Biaya 2.500");
    expect(formatPaymentFeeLabel({ feeType: "PERCENTAGE", percentageFee: 0.7 }, formatCurrency)).toBe("Biaya 0,7%");
    expect(
      formatPaymentFeeLabel({ feeType: "FLAT_AND_PERCENTAGE", flatFee: 1000, percentageFee: 0.7 }, formatCurrency)
    ).toBe("Biaya 1.000 + 0,7%");
  });

  test("reports zero-fee configurations", () => {
    expect(formatPaymentFeeLabel({ feeType: "FLAT", flatFee: 0 }, formatCurrency)).toBe("Tanpa biaya admin");
    expect(formatPaymentFeeLabel({ feeType: "PERCENTAGE", percentageFee: 0 }, formatCurrency)).toBe("Tanpa biaya admin");
    expect(formatPaymentFeeLabel(null, formatCurrency)).toBe("");
  });
});
