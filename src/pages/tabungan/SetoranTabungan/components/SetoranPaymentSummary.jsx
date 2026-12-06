import React, { useMemo } from "react";
import { Card, Form, Button, Spinner } from "react-bootstrap";
import { motion, AnimatePresence } from "framer-motion";
import { FaReceipt } from "react-icons/fa";
import {
  calculatePaymentFeeAmount,
  formatPaymentFeeLabel,
} from "../../../../utils/paymentFee";

const SetoranPaymentSummary = ({
  selectedTagihan,
  flexibleAmount,
  setFlexibleAmount,
  handleProsesSetoran,
  submitting,
  paymentMethods = [],
  paymentMethodsLoading = false,
  paymentMethodsError = false,
  selectedPaymentType = "",
  setSelectedPaymentType,
  onRetryPaymentMethods,
  formatCurrency,
  formatDate,
}) => {
  // Dasar biaya mengikuti kontrak backend: `prepareBillItems` menjumlahkan amount
  // BillItem terpilih, bukan `amount` kiriman, untuk tx_category TABUNGAN_DEPOSIT.
  const billAmount = useMemo(() => {
    if (!selectedTagihan) return 0;
    const parsed = Number.parseFloat(selectedTagihan.amount);
    return Number.isFinite(parsed) ? parsed : 0;
  }, [selectedTagihan]);

  const enteredAmount = useMemo(() => {
    const parsed = Number.parseFloat(flexibleAmount);
    return Number.isFinite(parsed) && parsed > 0 ? parsed : null;
  }, [flexibleAmount]);

  const enteredDiffersFromBill =
    enteredAmount !== null && enteredAmount !== billAmount;

  const selectedMethod = useMemo(
    () => paymentMethods.find((method) => method.paymentType === selectedPaymentType) || null,
    [paymentMethods, selectedPaymentType]
  );

  const adminFee = selectedMethod
    ? calculatePaymentFeeAmount(selectedMethod, billAmount)
    : 0;
  const totalAmount = billAmount + adminFee;
  const requiresSelection = paymentMethods.length > 0 && !selectedPaymentType;

  return (
    <Card className="border-0 shadow-sm rounded-4 overflow-hidden">
      <div className="bg-primary bg-opacity-10 p-4 border-bottom border-primary border-opacity-10">
        <h5 className="fw-bold text-primary mb-0">Ringkasan Pembayaran</h5>
      </div>

      <Card.Body className="p-4">
        {!selectedTagihan ? (
          <div className="text-center py-4 text-muted">
            <FaReceipt size={32} className="opacity-25 mb-3" />
            <p className="mb-0 small">
              Pilih tagihan di samping untuk melihat detail dan melakukan
              pembayaran.
            </p>
          </div>
        ) : (
          <AnimatePresence mode="wait">
            <motion.div
              key={selectedTagihan.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
            >
              <div className="d-flex justify-content-between align-items-center mb-3">
                <span className="text-muted small">Periode</span>
                <span className="fw-bold text-dark">
                  {selectedTagihan.period}
                </span>
              </div>
              <div className="d-flex justify-content-between align-items-center mb-3 pb-3 border-bottom">
                <span className="text-muted small">Jatuh Tempo</span>
                <span className="fw-medium text-dark">
                  {formatDate(selectedTagihan.dueDate)}
                </span>
              </div>

              <Form.Group className="mb-4">
                <Form.Label className="fw-bold text-dark small d-flex justify-content-between">
                  Nominal Setoran
                  <span className="text-primary fw-medium">
                    Min. Rp {formatCurrency(selectedTagihan.amount)}
                  </span>
                </Form.Label>
                <div className="input-group input-group-lg shadow-sm rounded-3 overflow-hidden border">
                  <span className="input-group-text bg-light border-0 fw-bold text-secondary">
                    Rp
                  </span>
                  <Form.Control
                    type="number"
                    value={flexibleAmount}
                    onChange={(e) => setFlexibleAmount(e.target.value)}
                    min={selectedTagihan.amount}
                    className="border-0 fw-bold text-dark fs-5 shadow-none"
                    style={{ paddingLeft: "10px" }}
                  />
                </div>
                <Form.Text className="text-muted small mt-2 d-block">
                  Tagihan akan dibuat sebesar nominal tagihan yang dipilih.
                </Form.Text>
              </Form.Group>

              <Form.Group className="mb-4" controlId="setoranPaymentMethod">
                <Form.Label className="fw-bold text-dark small">
                  Metode Pembayaran
                </Form.Label>

                {paymentMethodsLoading ? (
                  <div className="d-flex align-items-center gap-2 text-muted small" role="status">
                    <Spinner animation="border" size="sm" />
                    Memuat metode pembayaran...
                  </div>
                ) : paymentMethodsError ? (
                  <div role="alert" className="small text-danger">
                    <div className="d-flex align-items-center justify-content-between gap-2">
                      <span>Gagal memuat metode pembayaran.</span>
                      <Button
                        variant="link"
                        size="sm"
                        className="p-0 fw-semibold"
                        onClick={onRetryPaymentMethods}
                      >
                        Coba lagi
                      </Button>
                    </div>
                    <div className="text-muted mt-1">
                      Setoran tetap dapat diproses sebagai transfer manual.
                    </div>
                  </div>
                ) : paymentMethods.length === 0 ? (
                  <div role="status" className="small text-muted">
                    Belum ada metode pembayaran terkonfigurasi. Setoran diproses
                    sebagai transfer manual.
                  </div>
                ) : (
                  <>
                    <Form.Select
                      aria-label="Metode Pembayaran"
                      value={selectedPaymentType}
                      onChange={(e) => setSelectedPaymentType(e.target.value)}
                    >
                      <option value="">Pilih metode pembayaran</option>
                      {paymentMethods.map((method) => (
                        <option key={method.paymentType} value={method.paymentType}>
                          {method.name} — {formatPaymentFeeLabel(method, formatCurrency)}
                        </option>
                      ))}
                    </Form.Select>
                    {requiresSelection && (
                      <Form.Text className="text-muted small mt-2 d-block">
                        Pilih metode pembayaran untuk melanjutkan.
                      </Form.Text>
                    )}
                  </>
                )}
              </Form.Group>

              <div className="p-3 bg-light rounded-3 mb-4">
                <div className="d-flex justify-content-between align-items-center small text-muted mb-1">
                  <span>Nominal tagihan</span>
                  <span>Rp {formatCurrency(billAmount)}</span>
                </div>
                {adminFee > 0 && (
                  <div className="d-flex justify-content-between align-items-center small text-muted mb-1">
                    <span>Biaya admin</span>
                    <span>Rp {formatCurrency(adminFee)}</span>
                  </div>
                )}
                <div className="d-flex justify-content-between align-items-center mt-2 pt-2 border-top">
                  <span className="fw-bold text-secondary">Total Bayar</span>
                  <h4 className="fw-bold text-primary mb-0">
                    Rp {formatCurrency(totalAmount)}
                  </h4>
                </div>
                {enteredDiffersFromBill && (
                  <div className="small text-muted mt-2">
                    Total dihitung dari nominal tagihan.
                  </div>
                )}
              </div>

              <Button
                variant="primary"
                size="lg"
                className="w-100 rounded-pill fw-bold shadow position-relative overflow-hidden"
                onClick={handleProsesSetoran}
                disabled={submitting || requiresSelection}
                style={{ transition: "all 0.3s" }}
              >
                {submitting ? (
                  <span className="d-flex align-items-center justify-content-center gap-2">
                    <Spinner animation="border" size="sm" /> Memproses...
                  </span>
                ) : (
                  "Bayar Sekarang"
                )}
              </Button>
            </motion.div>
          </AnimatePresence>
        )}
      </Card.Body>
    </Card>
  );
};

export default SetoranPaymentSummary;
