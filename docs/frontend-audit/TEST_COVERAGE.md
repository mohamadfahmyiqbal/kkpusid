# Frontend audit — observation and regression coverage

Status: static inspection only. No project scripts, browser sessions, network inspection, screenshots, or tests were run. The current Node runtime is outside the project engine range; browser workflows may mutate real accounts and financial records. No safe isolated backend has been established. Existing screenshots and reports are historical, not evidence of current behavior.

## Coverage matrix

| Area | Static observation | Runtime / evidence | Next verification |
|---|---|---|---|
| Routes, navigation, session, auth | Route registration and selected authentication paths inspected; see findings | BLOCKED: supported runtime and authorized test environment not established | Public and protected deep links, refresh, login/logout, expiry, history, invalid route |
| Registration and transactions | Existing test definitions inspected | BLOCKED: suite creates accounts, approvals and payments | Disposable data; exercise validation, upload, duplicate submits, failures and full mutation flows |
| Savings, financing, arisan, trading, investment, training, notifications and account | Existing workflow inventory inspected | NOT TESTED | Test each role, primary action, state and return navigation against isolated API |
| Search, filter, sorting, pagination, download and popovers | No exhaustive interactive review | NOT TESTED | Exercise each implemented control, boundary and empty/error state |
| Responsiveness | Selected static styles/components inspected; see findings | NOT TESTED at every requested width | Capture each representative page at 320, 360, 390, 430, 768, 1024, 1366 and 1920 CSS px; inspect overflow, controls, dialogs and navigation |
| Accessibility | Selected static markup inspected; see findings | NOT TESTED | Keyboard, focus, accessible names, contrast, zoom/reflow, touch and screen reader; verify actual rendered controls |
| Stability | Selected failure and lifecycle paths inspected | NOT TESTED | Inspect console/network; repeated interactions, offline/recovery, pending requests, stale responses and unmount |
| Performance | No timings or profiler traces collected | NOT TESTED | Baseline load/navigation and network request counts with representative data and throttling; compare only after targeted change |
| Browser compatibility | Playwright configuration inspected | NOT TESTED | Chromium, Firefox and WebKit where supported, plus real mobile keyboard/camera where feasible |
| Unit and E2E tests | Definitions inspected | NOT RUN | Run scoped tests after approved compatible setup, then relevant full regression on isolated data |

## Browser and iOS compatibility matrix

No engine or device below was run during this audit. Product owners must agree minimum OS/browser versions; record exact versions rather than treating these broad categories as a support promise. Run only on an approved isolated backend and sanitized fixtures.

| Platform / context | Coverage | Required checks |
|---|---|---|
| Physical iPhone and iPad, Safari | BLOCKED: device and safe environment not established | Initial load, login, refresh/deep link, keyboard and dynamic viewport, safe areas, camera permission/capture/retake, file selection, clipboard, PDF open/download, print/share, interrupted network, storage |
| iOS/iPadOS installed Home Screen app | BLOCKED | Install metadata, standalone launch, auth persistence and service worker, push capability/permission/subscription where platform supports it, offline and upgrade |
| Desktop Safari on macOS | NOT TESTED | Public/protected navigation, form validation, clipboard, download/print, service worker and error states |
| Desktop Chromium and Firefox | NOT TESTED | Equivalent primary workflows, media/permissions, file handling, popup restrictions, clipboard and print |
| Android Chrome | NOT TESTED | Real camera and file picker, permissions, dynamic viewport/keyboard, PDF/download, install and notification flows |
| WebKit / Firefox / Chromium automation | NOT TESTED | Use existing installed tooling if usable; report engine and version. WebKit automation is an additional check, not proof of iOS device behavior. Do not install browsers or dependencies without approval. |

For each combination, record exact OS, browser and engine versions, mode (tab/installed), HTTPS origin, account role, viewport, evidence and pass/fail/blocked result. Include missing Notification/PushManager, denied permissions, popup blocking, missing/rejected clipboard, absent camera, PDF and image viewing, HEIC where applicable, storage denial, reload and service worker transitions. Confirm actual clipboard contents and PDF access rather than relying on success messages. Browser policy, iOS version, secure context and user activation affect capabilities; do not assume all browsers expose identical APIs.

## Existing test infrastructure and safety

- `vite.config.js:38-45` limits Vitest to `src` with jsdom; existing tests cover registration helpers and views, photo rendering, money helpers and approval placeholder. `package.json:39-40` identifies interactive Vitest and non-watch `test:ci`.
- `playwright.config.mjs:89-91,111-140` selects only the consolidated user-workflow directory and one 375px mobile Chrome project; desktop is disabled. It does not cover the requested viewport matrix by itself.
- `e2e/modules/user-workflow/user-workflow.spec.mjs:65-118,301-328,378-514` includes account creation, approval and payment operations. Do not run against an unknown or production backend. Even `e2e:public` selects Flow 1, which includes mutations (`package.json:49`; workflow lines above).
- Several module checks only require nonempty page text (`e2e/helpers.mjs:375-383`); a returning-member test returns on failed login (`user-workflow.spec.mjs:919-952`), so passing alone does not prove coverage. The inspected CI workflow runs lint and Vitest, not Playwright (`.github/workflows/deploy.yml:16-40`).
- Test results, screenshots, traces and videos can include sensitive data (`playwright.config.mjs:100-106`, `e2e/helpers.mjs:215-226`); use sanitized fixtures, controlled storage and redaction.
- `vite.config.js:34` defaults to port 3000; Playwright defaults to 5173 (`playwright.config.mjs:4`). Confirm actual frontend and API targets explicitly before running anything.

## Regression exit criteria after approval

1. Record exact Node/npm and installed dependency versions and demonstrate the complete dependency engine intersection; no package or lock changes.
2. Establish approved isolated frontend/API, accounts and seeded data; explicitly prohibit production writes. Inventory scripts and output paths before use.
3. For each accepted finding, add or update the narrowest deterministic existing-stack test where useful; test successful, invalid, failed, repeated and pending interactions as applicable.
4. Exercise affected workflows and direct URLs, reload, session expiration, network interruption and state synchronization; distinguish backend failures from frontend defects.
5. Capture the eight requested viewports before/after for affected screens, keyboard/focus and assistive-technology checks, plus desktop and supported browser regression.
6. Measure any proposed performance work with repeatable representative workloads; do not call unmeasured opportunities verified bottlenecks.
7. Record command, environment, outcome, route/role, viewport, date and sanitized artifact path; do not declare production readiness without sufficient evidence.
