# EXECUTION STATE

## Objective
Application-wide page layout and visual consistency across all 9 route groups.

## Active Scope
- Fix unintended half-width rows/containers
- Fix incorrect Bootstrap columns, flex-basis, grid sizing, max-width, shrink behavior
- Ensure content reaches intended parent edges with consistent padding
- Standardize breadcrumb, back button, top bar, cards, tables, forms, dialogs, page containers
- Standardize typography, colors, spacing, borders, radius, buttons, reusable visual elements
- Remove unintended horizontal overflow
- Preserve intentional multi-column desktop layouts and responsive mobile stacking
- Stage unstaged layout-wrapper changes in utilities.css

## Branch / HEAD
- Branch: rollback/2026-11-02
- HEAD: 36957f6 (docs: update changelog and dev log)

## Route-by-Route Coverage Checklist

### GROUP 1: Global / Public
| Page | File | Issues Found | Status |
|------|------|-------------|--------|
| Splash | SplashPage.jsx | - | TODO |
| Landing | LandingPage.jsx | - | TODO |
| Login | LoginPage.jsx | - | TODO |
| Account Register | AccountRegisterPage.jsx | - | TODO |
| Forgot Password | ForgotPasswordPage.jsx | maxWidth 400px on body text (decorative ok) | TODO |
| Forgot OTP | ForgotOtpPage.jsx | - | TODO |
| Reset Password | ResetPasswordPage.jsx | maxWidth 420px (card wrapper — needs review) | TODO |
| Privacy Policy | PrivacyPolicyPage.jsx | - | TODO |
| Terms & Conditions | TermsConditionsPage.jsx | - | TODO |
| Notification | NotificationPage.jsx | Row without Container ancestor → gutter overflow; fixed via `Container fluid` | DONE |
| Notification Detail | NotificationDetailPage | - | TODO |
| Billing | BillingPage.jsx | grid layout intentional | TODO |
| Invoice | InvoicePage.jsx | InvoiceFooter has max-width:100% override (print) | TODO |
| Transaction Detail | TransactionDetailPage.jsx | - | TODO |
| Receipt | ReceiptPage.jsx | ReceiptDetailsTable maxWidth 300px (label col ok) | TODO |
| Article Detail | ArticleDetailPage.jsx | - | TODO |
| Termination Progress | TerminationProgressPage.jsx | - | TODO |

### GROUP 2: Auth
| Page | File | Issues Found | Status |
|------|------|-------------|--------|
| Dashboard | DashboardPage.jsx | WelcomeGreeting is orphaned dead code (not imported); main dashboard uses `Container fluid` — no action | DONE |

### GROUP 3: Anggota
| Page | File | Issues Found | Status |
|------|------|-------------|--------|
| Account/Profile | AccountPage.jsx | - | TODO |
| Registration Status | RegistrationPage.jsx | - | TODO |
| Registration Form | RegistrationFormDetail.jsx | - | TODO |
| Registration Summary | RegistrationSummary.jsx | InfoRow width:40% (intentional label col) | TODO |
| Resignation Check | ResignationCheckPage.jsx | Page wrapper used fixed Bootstrap `Container`; switched to `div` + centred 900px card | DONE |
| Detail Pendaftaran | DetailPendaftaranAnggota.jsx | - | TODO |

### GROUP 4: Simpanan
| Page | File | Issues Found | Status |
|------|------|-------------|--------|
| Simpanan | SimpananPage.jsx | - | TODO |
| Detail Saldo | DetailSaldoPage.jsx | - | TODO |
| Penarikan Simpanan | PenarikanSimpananPage.jsx | - | TODO |

### GROUP 5: Tabungan
| Page | File | Issues Found | Status |
|------|------|-------------|--------|
| Tabungan | TabunganPage.jsx | - | TODO |
| Form Pengajuan Tabungan | FormPengajuanTabungan.jsx | Loading state used fixed `Container`; now `Container fluid` | DONE |
| Detail Tabungan | DetailTabungan.jsx | Removed `maxWidth: 900` wrapper on main content | DONE |
| Setoran Tabungan | SetoranTabungan.jsx | - | TODO |
| Penarikan Tabungan | PenarikanTabunganPage.jsx | - | TODO |

### GROUP 6: Program / Pinjaman / Arisan
| Page | File | Issues Found | Status |
|------|------|-------------|--------|
| Program | ProgramPage.jsx | - | TODO |
| Form Pinjaman | FormPengajuanPinjaman.jsx | max-width:100% in JSX style (ok) | TODO |
| Pinjaman Report | PinjamanReport.jsx | Card was direct child of Row; replaced single-card Row with `div` | DONE |
| Arisan | ArisanPage.jsx | Content capped at `xl=10 lg=11`; now full width `Col xs=12` | DONE |
| Arisan Join | ArisanJoinPage.jsx | - | TODO |
| Arisan Confirmation | ArisanConfirmationPage.jsx | - | TODO |
| Form Arisan | FormPengajuanArisan.jsx | - | TODO |

### GROUP 7: Jual Beli
| Page | File | Issues Found | Status |
|------|------|-------------|--------|
| Jual Beli Dashboard | JualBeliDashboardPage.jsx | - | TODO |
| Form Transaksi | FormPengajuanJualBeli.jsx | overflow-x @media (intentional responsive) | TODO |
| Pelunasan | PelunasanPage.jsx | Loading/empty states used fixed `Container`; now plain `div` | DONE |

### GROUP 8: Investasi
| Page | File | Issues Found | Status |
|------|------|-------------|--------|
| Investasi Dashboard | InvestasiDashboardPage.jsx | - | TODO |
| Investasi Halal | InvestasiHalal.jsx | maxWidth 800px on a section (content width limiter) | TODO |
| Detail Sukuk | DetailSukuk.jsx | - | TODO |
| Pendanaan Syariah | PendanaanSyariah.jsx | maxWidth 600/650px on decorative hero text paragraphs | TODO |
| Form Pendanaan | FormPendanaanSyariah.jsx | - | TODO |

### GROUP 9: Training
| Page | File | Issues Found | Status |
|------|------|-------------|--------|
| Training Dashboard | TrainingDashboardPage.jsx | overflow-x:auto (table — appropriate) | TODO |
| Detail Materi | DetailMateri.jsx | Error state used fixed `Container`; now `Container fluid`. Main view ok | DONE |
| Baca Materi | BacaMateri.jsx | - | TODO |
| Evaluasi | Evaluasi.jsx | - | TODO |
| Ranking | Ranking.jsx | - | TODO |

## Shared Components
| Component | File | Issues Found | Status |
|-----------|------|-------------|--------|
| Layout Shell | LayoutGlobal.jsx | `container-fluid px-2 px-md-3` (fine) | DONE |
| Page Wrapper | utilities.css | `min-width:0` added on page-wrapper+scroll-content | DONE |
| WelcomeGreeting | WelcomeGreeting.jsx | Orphaned dead code — not imported anywhere; no action | DONE |

## Completed Implementation Commits
| Commit | Description |
|--------|-------------|
| 4b9d7a5 | fix(layout): full-width loading and error states |
| 14fbb4a | fix(layout): remove constrained containers and grid wrappers |
| 1f5bd38 | fix(layout): allow page wrappers to shrink |
| 36957f6 | docs: changelog + dev log for dropdown/submission delivery |
| 6cfea52 | fix(forms): react-select portal props + submission guard |
| f973fd8 | fix: disabled/inactive input states |
| 02b8ea4 | fix: invalid borders on custom inputs |
| 2b5431d | test: input accessories and form controls |
| 2add6f4 | fix: shared input sizing and password controls |

## Next Action
1. Re-enable the 1440px Playwright project (currently commented out in `playwright.config.mjs`) or run with a `--project` override.
2. Run authenticated Playwright layout checks at 375px and 1440px covering: ArisanPage, DetailTabungan, NotificationPage, PinjamanReport, ResignationCheckPage, PelunasanPage, DetailMateri, FormPengajuanTabungan.
3. Capture before/after screenshots into `BACKLOG_STATUS.md`.
4. Continue the deep visual pass on remaining pages (GROUP 1 public pages, GROUP 4 simpanan, GROUP 8 investasi, GROUP 9 training) for typography/colour/spacing/border/radius/button standardisation.
5. Run full gate suite after each further group commit; update `BACKLOG_STATUS.md`.
