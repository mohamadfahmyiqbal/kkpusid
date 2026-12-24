/**
 * Payment-method helpers.
 *
 * Source of truth: `GET /billing/payment-fees`, which returns the configured
 * `payment_fee_configs` rows (`payment_type`, `payment_name`, `fee_type`,
 * `flat_fee`, `percentage_fee`). The same rows are used by the backend
 * `calculatePaymentFee()` when `POST /billing/process-payment` builds a bill,
 * so the fee shown here must mirror that calculation exactly.
 */

/**
 * Backend stores every bill-creation transaction with this channel value
 * (`createPaymentBill.js` sets `payment_type: "transfer_manual"`). It is used
 * only as a fallback when the fee master is unavailable/empty so that bill
 * creation is not blocked; it is never rendered as a hardcoded option.
 */
export const MANUAL_TRANSFER_PAYMENT_TYPE = "transfer_manual";

const toFiniteNumber = (value) => {
  const parsed = Number.parseFloat(value);
  return Number.isFinite(parsed) ? parsed : 0;
};

/**
 * Normalizes the `/billing/payment-fees` payload into selectable options.
 * Accepts `{ success, data }`, `{ status, data }` or a bare array.
 */
export const normalizePaymentMethods = (payload) => {
  const rows = Array.isArray(payload)
    ? payload
    : Array.isArray(payload?.data)
      ? payload.data
      : [];

  return rows
    .filter((row) => row && typeof row.payment_type === "string" && row.payment_type.trim() !== "")
    .map((row) => {
      const paymentType = row.payment_type.trim();
      return {
        paymentType,
        name: typeof row.payment_name === "string" && row.payment_name.trim() !== ""
          ? row.payment_name.trim()
          : paymentType,
        feeType: row.fee_type || "FLAT",
        flatFee: toFiniteNumber(row.flat_fee),
        percentageFee: toFiniteNumber(row.percentage_fee),
      };
    });
};

/**
 * Mirrors `calculatePaymentFee()` in the backend billing helper:
 * - FLAT                 -> flat fee (not rounded)
 * - PERCENTAGE           -> round(gross * pct / 100)
 * - FLAT_AND_PERCENTAGE  -> round(flat + gross * pct / 100)
 * Unknown fee types resolve to 0, matching the backend fallthrough.
 */
export const calculatePaymentFeeAmount = (method, grossAmount) => {
  const gross = toFiniteNumber(grossAmount);
  if (!method || gross <= 0) return 0;

  const flat = toFiniteNumber(method.flatFee);
  const percentage = toFiniteNumber(method.percentageFee);

  if (method.feeType === "FLAT") return flat;
  if (method.feeType === "PERCENTAGE") return Math.round(gross * (percentage / 100));
  if (method.feeType === "FLAT_AND_PERCENTAGE") {
    return Math.round(flat + gross * (percentage / 100));
  }
  return 0;
};

const formatPercentage = (value) =>
  `${new Intl.NumberFormat("id-ID", { maximumFractionDigits: 4 }).format(value)}%`;

/**
 * Human-readable fee summary for a select option or helper text.
 */
export const formatPaymentFeeLabel = (method, formatCurrency = (value) => String(value)) => {
  if (!method) return "";
  const flat = toFiniteNumber(method.flatFee);
  const percentage = toFiniteNumber(method.percentageFee);
  const hasFlat = flat > 0;
  const hasPercentage = percentage > 0;

  if (method.feeType === "PERCENTAGE") {
    return hasPercentage ? `Biaya ${formatPercentage(percentage)}` : "Tanpa biaya admin";
  }

  if (method.feeType === "FLAT_AND_PERCENTAGE") {
    if (hasFlat && hasPercentage) {
      return `Biaya ${formatCurrency(flat)} + ${formatPercentage(percentage)}`;
    }
    if (hasFlat) return `Biaya ${formatCurrency(flat)}`;
    if (hasPercentage) return `Biaya ${formatPercentage(percentage)}`;
    return "Tanpa biaya admin";
  }

  return hasFlat ? `Biaya ${formatCurrency(flat)}` : "Tanpa biaya admin";
};
