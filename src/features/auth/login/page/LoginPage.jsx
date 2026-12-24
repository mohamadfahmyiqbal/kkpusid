import React, { useState } from "react";
import { Container, Row, Col, Card, Form, Button, InputGroup } from "react-bootstrap";
import { FaSignInAlt, FaUser, FaEye, FaEyeSlash, FaArrowRight } from "react-icons/fa";
import { motion } from "framer-motion";
import { jwtEncode } from "../../../../utils/helpers";
import { useLoginForm } from "../hooks/useLoginForm";
import { AUTH_CONSTANTS } from "../../constants/authConstants";
import "./LoginPage.css";

const REGISTER_PATH = `/${jwtEncode({ page: "accountRegisterPage" })}`;
const FORGOT_PASSWORD_PATH = `/${jwtEncode({ page: "authForgotPassword" })}`;

export default function LoginPage() {
  const {
    emailHp,
    password,
    loading,
    error,
    emailHpInvalid,
    passwordInvalid,
    setEmailHp,
    setPassword,
    handleLogin,
    handleEmailBlur,
    handlePasswordBlur,
  } = useLoginForm();

  const [showPassword, setShowPassword] = useState(false);

  return (
    <div className="pbs-login-v2">
      <a href="#main-content-area" className="skip-link">
        Langsung ke konten utama
      </a>

      <main className="pbs-login-content py-5" id="main-content-area">
        <Container fluid="lg">
          <Row className="g-5 align-items-center justify-content-center">
            <Col lg={6} md={10} xs={12}>
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5 }}
              >
                <Card className="pbs-login-card-v2">
                  <div className="pbs-login-card-body">
                    <div className="text-center mb-4">
                      <div className="mx-auto mb-3 d-flex align-items-center justify-content-center rounded-circle pbs-card-icon-container">
                        <FaSignInAlt size={30} aria-hidden="true" />
                      </div>
                      <h3 className="fw-bold text-dark mb-1">Masuk ke Akun</h3>
                      <p className="text-muted small">Silakan masukkan detail akun Anda</p>
                    </div>

                    {error && (
                      <motion.div
                        initial={{ opacity: 0, x: -20 }}
                        animate={{ opacity: 1, x: 0 }}
                        className="alert alert-danger mb-4 p-3 d-flex align-items-center gap-3 border-0 rounded-4 pbs-login-error-alert"
                        role="alert"
                        aria-live="assertive"
                        aria-atomic="true"
                      >
                        <div className="bg-danger bg-opacity-10 p-2 rounded-circle d-flex align-items-center justify-content-center pbs-login-error-icon-wrap" aria-hidden="true">
                          <span className="fw-bold">!</span>
                        </div>
                        <span className="small fw-semibold">{error}</span>
                      </motion.div>
                    )}

                    <Form onSubmit={handleLogin} noValidate aria-label="Form masuk akun">
                      <Row className="g-4">
                        <Col md={12}>
                          <Form.Label htmlFor="login-email-phone" className="form-label">
                            Email atau Nomor WhatsApp
                          </Form.Label>
                          <InputGroup>
                            <InputGroup.Text>
                              <FaUser aria-hidden="true" />
                            </InputGroup.Text>
                            <Form.Control
                              id="login-email-phone"
                              value={emailHp}
                              onChange={(e) => setEmailHp(e.target.value)}
                              onBlur={handleEmailBlur}
                              isInvalid={emailHpInvalid}
                              aria-invalid={!!emailHpInvalid}
                              aria-describedby={emailHpInvalid ? "email-error" : undefined}
                              autoComplete="email"
                              placeholder={AUTH_CONSTANTS.PLACEHOLDERS.EMAIL_OR_PHONE}
                              required
                              aria-required="true"
                            />
                            <Form.Control.Feedback type="invalid" id="email-error">
                              {AUTH_CONSTANTS.ERROR_MESSAGES.EMAIL_OR_PHONE_INVALID}
                            </Form.Control.Feedback>
                          </InputGroup>
                        </Col>

                        <Col md={12}>
                          <div className="d-flex justify-content-between align-items-center mb-2">
                            <Form.Label htmlFor="login-password" className="mb-0">
                              Password
                            </Form.Label>
                            <a href={FORGOT_PASSWORD_PATH} className="pbs-forgot-link">
                              Lupa Password?
                            </a>
                          </div>
                          <InputGroup>
                            <Form.Control
                              id="login-password"
                              value={password}
                              onChange={(e) => setPassword(e.target.value)}
                              onBlur={handlePasswordBlur}
                              isInvalid={passwordInvalid}
                              type={showPassword ? "text" : "password"}
                              aria-invalid={!!passwordInvalid}
                              aria-describedby={passwordInvalid ? "password-error" : undefined}
                              autoComplete="current-password"
                              placeholder={AUTH_CONSTANTS.PLACEHOLDERS.LOGIN_PASSWORD}
                              required
                              aria-required="true"
                            />
                            <Button
                              type="button"
                              variant="light"
                              className="border border-start-0 text-muted pbs-password-eye-btn"
                              onClick={() => setShowPassword(!showPassword)}
                              aria-label={showPassword ? "Sembunyikan password" : "Tampilkan password"}
                              aria-pressed={showPassword}
                              aria-controls="login-password"
                            >
                              {showPassword ? <FaEyeSlash aria-hidden="true" /> : <FaEye aria-hidden="true" />}
                            </Button>
                            <Form.Control.Feedback type="invalid" id="password-error">
                              {AUTH_CONSTANTS.ERROR_MESSAGES.PASSWORD_REQUIRED}
                            </Form.Control.Feedback>
                          </InputGroup>
                        </Col>

                        <Col md={12} className="mt-4 pt-2">
                          <Button
                            aria-label="Masuk Sekarang"
                            type="submit"
                            disabled={loading}
                            aria-busy={loading}
                            className="pbs-submit-v2"
                          >
                            {loading ? (
                              <>
                                <span
                                  className="spinner-border spinner-border-sm"
                                  role="status"
                                  aria-hidden="true"
                                ></span>
                                <span aria-live="polite">Memproses...</span>
                              </>
                            ) : (
                              <>
                                Masuk Sekarang <FaArrowRight size={14} aria-hidden="true" />
                              </>
                            )}
                          </Button>
                        </Col>

                        <Col md={12} className="text-center mt-4 pt-2">
                          <p className="text-muted small">
                            Belum memiliki akun anggota?{" "}
                            <a
                              href={REGISTER_PATH}
                              className="text-decoration-none fw-bold text-primary"
                            >
                              Daftar di Sini
                            </a>
                          </p>
                        </Col>
                      </Row>
                    </Form>
                  </div>
                </Card>
              </motion.div>
            </Col>
          </Row>
        </Container>
      </main>
    </div>
  );
}