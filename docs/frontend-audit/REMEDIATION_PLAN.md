# Frontend remediation roadmap — planning approved; implementation approval required

## Primary goal

Members can use existing workflows reliably and accessibly on mobile and desktop without losing data or receiving misleading status. Achieve this incrementally with the current stack and versions; observed behavior still needs safe runtime verification.

## Phase 0 — Establish compatible, safe observation

**How this serves the primary goal:** reliable evidence prevents fixing symptoms and avoids production data changes.

- **T00 — F01; P2; S plus approval.** Scope: runtime and test environment, not application files. Check the engine requirements of the entire installed dependency graph, then obtain approval for an isolated compatible Node/npm without altering global tools, package metadata or lockfiles. Vite's engine is in `node_modules/vite/package.json:178-180`; the root engine is in `package.json:59-62`. The candidate intersection identified in the observation report is not a complete dependency compatibility proof. Configure a disposable frontend, backend, accounts and payment data through approved environment controls; inspect effective target and command side effects. Risk: E2E writes and test artifacts may contain sensitive data. Acceptance: recorded versions, engine compatibility, authorized targets and isolated data. Test: safe read-only baseline followed by narrowly scoped existing checks where authorized. Do not install or modify dependencies as a workaround.
- **T01 — F02–F08; P1; M.** Scope: reproduce and prioritize in the isolated environment, using references in the register; record viewport, role, request/response, console, date and sanitized screenshots. Dependencies: T00 and business confirmation of expected flows. Risk: false positives or data mutation. Acceptance: distinguish frontend, backend and network causes, and document unreproducible or blocked cases. Test: scenarios in the register and coverage matrix; all eight requested widths. Preserve brand; do not claim complete coverage until actually performed.
- **T12 — F15; P1; M–L.** Define supported browser/OS minimums with product owners; on an approved isolated backend reproduce reported failures using physical iPhone/iPad Safari and installed mode, desktop Safari/Firefox/Chromium and Android. Inspect emitted build compatibility and API/feature availability; record exact versions and artifacts as specified in `TEST_COVERAGE.md`. Dependency: T00, device access and approved test data. Risk: WebKit emulation or mobile Chrome mistaken for actual iOS. Acceptance: a versioned support matrix with pass/fail/blocked results and reproducible prioritized defects, including launch, authentication, camera, clipboard, PDF, push and keyboard. Do not change package versions or introduce polyfills/dependencies without separate approval.

## Phase 1 — Correct critical functional paths

**How this serves the primary goal:** accurate termination status and feedback prevent incorrect decisions or repeated actions.

- **T02 — F02; P1; M.** Scope: termination API client, session storage convention and route/error handling (`src/utils/api.js`, `TerminationProgressPage.jsx`, router conventions). Use the existing supported session and navigation pattern; distinguish fetch failure from no active record. Dependency: T00/T01 and verified backend contract. Risk: other client callers and expiry behavior. Outcome/acceptance: correct authenticated request, meaningful empty/error/401 states and valid redirect; verify with isolated authorized, unauthorized and network-failure tests and all affected callers.
- **T03 — F03; P1; S–M.** Scope: termination confirmation and existing profile-context refresh contract. Replace the invalid context call with an actually exposed operation; distinguish a successful commit from a subsequent refresh failure. Dependency: T02 and backend confirmation contract. Risk: duplicate confirmation, stale profile. Acceptance: success remains success even if refresh fails and user is not induced to repeat; verify success, rejected POST, refresh failure and repeated click with deterministic isolated tests.

- **T13 — F09, F10, F11, F12, F14; P1–P2; M–L.** Scope: registration notification prompt and camera, invoice copy, receipt PDF and training document download; follow each finding's conditional scenarios and existing API contracts. Dependency: T12 and approved device/identity/document policies. Risk: identity verification, mistaken payment details, popup/download differences and authorization. Acceptance: feature-detected APIs fail visibly with actionable recovery; permitted camera alternatives preserve identity checks; documents open securely; copy reports success only after completion. Verify controlled unsupported/denied states plus real target browsers and devices.
## Phase 2 — Stabilize state and lifecycle

**How this serves the primary goal:** persistent session and authoritative portfolio state reduce misleading results and accidental data loss.

- **T04 — F04; P2; M.** Scope: `TransactionContext` and portfolio consumers; confirm server snapshot/event and authentication contracts, then synchronize through existing stack. Dependency: T02/T01. Risk: reconnect duplicates, stale portfolio. Acceptance: correct populated/empty states after login and reconnect; test controlled socket/API responses and offline recovery.
- **T05 — F05; P2; M.** Scope: `src/index.jsx` version transition and app-owned storage/cache policy. Establish ownership and expected session behavior before replacing broad clears with scoped migration. Dependency: approved policy. Risk: stale assets and incompatible persisted state. Acceptance: unrelated origin data preserved, obsolete owned state correctly migrated, no reload loop; verify fresh, same and changed versions with disposable storage.
- **T14 — F05, F13, F15; P2; M.** Scope: startup/splash service-worker and cache lifecycle and manifest metadata, only after product establishes install and push requirements. Coordinate with T05: two independent version cleaners can race and unregister workers. Dependency: T12, explicit session and cache-ownership policy. Risk: existing installs, sessions and notification subscriptions. Acceptance: app-owned cleanup preserves unrelated state; installation and push states accurately reflect capability; verify upgrade, fresh launch, Safari tab and iOS Home Screen mode on real devices without promising unsupported platform capabilities.
- **T06 — F06; P2; S–M.** Scope: `src/components/ui/ProtectedImage.jsx`. Guard or cancel obsolete asynchronous work and revoke object URLs across all completion orders. Risk: valid images revoked too early. Acceptance: late completion after unmount or source switch does not retain an object URL or override current image; test normal, failed and delayed request cases.

## Phase 3 — Mobile-first and accessible interaction

**How this serves the primary goal:** shared controls remain operable at small widths without compromising desktop.

- **T07 — F07; P2; M.** Scope: shared sidebar and associated layout styles. Use appropriate navigation semantics, exclude closed mobile navigation from focus/accessibility tree and restore trigger focus as appropriate; preserve desktop behavior. Dependency: T01 keyboard and screen-reader reproduction. Risk: trapped or lost focus, navigation regressions. Acceptance: closed sidebar is skipped, open navigation is usable, focus returns logically, desktop unchanged; test keyboard, screen reader and requested viewports.
- **T08 — F08; P2; S–M.** Scope: shared pagination only if observed. Use existing styling primitives for responsive wrapping or compact layout; preserve accessible names and paging behavior. Dependency: T01 overflow reproduction. Risk: ordering and table layout. Acceptance: long labels/counts and all controls usable at 320–1920px; keyboard/touch and desktop checks plus screenshots.

## Phase 4 — UI/UX and accessibility follow-through

**How this serves the primary goal:** validated shared interaction defects can be corrected consistently without a redesign.

- **T09 — no current finding; priority/effort determined by T01.** Scope: only additional evidence-backed loading, empty, error, contrast, touch and form interaction defects. Reuse existing shared controls and preserve visual language. Dependency: runtime assessment and stakeholder review. Risk: inconsistent behavior across consumers. Acceptance: each new issue has a finding, measurable criterion and affected-consumer regression; verify keyboard, accessibility and affected viewports. Do not create speculative redesign work.

## Phase 5 — Measured performance and localized maintainability

**How this serves the primary goal:** validated bottlenecks can be addressed without unnecessary complexity or dependency changes.

- **T10 — no measured performance finding; priority/effort TBD.** Scope: measure representative page load, navigation, request counts, large data and constrained networks before selecting work. Dependency: T00/T01. Risk: optimizing theoretical issues or changing business behavior. Acceptance: baseline and repeatable target recorded for each proposed fix; verify comparable before/after measurements and relevant regression tests. Localized fixes only; no framework migration or dependency changes.

## Phase 6 — Regression and release decision

**How this serves the primary goal:** evidence demonstrates whether each accepted fix works and whether shared behavior regressed.

- **T11 — F01–F08 and approved subsequent findings; P1; M–L (two or more days depending on coverage).** Scope: affected routes, callers, browsers, role workflows and all eight viewports using `TEST_COVERAGE.md`. Dependencies: accepted changes and authorized isolated environment. Risk: test accounts, payment operations and sensitive artifacts. Acceptance: each criterion has recorded result, blockers documented, no new critical regressions, dependency/engine constraints preserved; test unit and relevant workflow cases, direct URL/refresh, errors, repeated interactions, assistive technology and supported browsers. Production readiness requires an explicit separate decision backed by sufficient evidence.

## Boundaries

The user approved further remediation planning, not application implementation. No application source, CSS, configuration, API contract, schema, dependency, package or lockfile changes are authorized by that approval. No fixes, commits, pushes or merges until explicit implementation approval. Isolated runtime provisioning, test accounts, backend access, device use and any mutating test require appropriate separate authorization. Estimates are rough engineering ranges, not promises; revise after reproduction.

## Implementation-ready execution sequence

The following work packages refine the backlog without asserting that the reported browser failures have been reproduced. Each package stops at its stated gate; production data must never be used for mutating scenarios.

### W0 — Establish facts and safe test targets (T00, T01, T12; F01, F15)

1. Inventory engine constraints of the installed dependency tree without installing or updating packages; identify a Node/npm combination satisfying the root and installed tools. If no intersection exists, document exact conflicting packages and stop; do not override engine warnings or change package versions. Obtain separate approval before provisioning an isolated runtime.
2. Obtain an explicitly authorized disposable API, non-production data, roles and frontend origin. Verify actual API targets, including the separate `VITE_API_URL` client and the common client, without recording secrets. Do not run the existing workflow suite until its account creation, approvals and payments are explicitly authorized for this target. Route screenshots and traces to controlled storage and redact sensitive data.
3. Agree minimum browser and OS versions with the product owner; until then, treat the combinations in `TEST_COVERAGE.md` as candidates, not a support promise. Record device model, iOS/iPadOS and browser versions, tab versus Home Screen, origin, role, console/network evidence and symptoms. Test real iPhone/iPad Safari separately from desktop WebKit and Chrome emulation.
4. Confirm initial load, login, direct links and reload before feature-specific flows. If the app cannot start on a targeted browser, capture the first error and build/asset response before attributing the failure to an API, stylesheet or dependency. Inspect emitted assets only after approved compatible build execution; never infer browser support from Browserslist alone.

**Exit gate:** a documented compatible environment and authorized target, prioritized reproducible failures, or an explicit blocked status for each unavailable runtime, backend, browser or device. Do not silently skip missing iOS hardware.

### W1 — Protect irreversible and financial workflows (T02, T03, T13; F02, F03, F10, F14)

1. Trace all consumers of `src/utils/api.js` and the established `token` login flow before changing shared behavior. Verify the termination endpoint's authorization, no-record response, 401 behavior and redirect contract on disposable fixtures. Use existing routing and authentication conventions, without changing API contracts.
2. Treat a successful confirmation as committed before attempting profile synchronization: distinguish confirmation failure from refresh failure and prevent misleading retry or duplicate submission. `ProfileContext.jsx:214-225` currently responds to `profileUpdated` and `REFRESH_REGISTRATION_STATUS`, but its handler may leave loading active if the socket is disconnected; do not assume either event provides a reliable awaited refresh. Establish the actual completion/failure contract before selecting a targeted implementation.
3. For invoice clipboard, show success only after a successful write and provide an accessible manual fallback on missing or rejected access. Verify real clipboard contents, not the toast alone. For training download, establish whether `documentUrl` requires credentials and how errors are returned; avoid exposing protected URLs or asserting a file is safe without validating the existing contract.

**Exit gate:** isolated tests cover success, unauthorized, no record, offline/error, post-commit refresh failure and repeated confirmation; clipboard succeeds/fails accurately; authorized and denied downloads behave correctly on relevant browsers. Roll back the affected localized change if a shared client regression is found; do not roll back unrelated user work.

### W2 — Browser-dependent capabilities (T13, T14; F09, F11, F12, F13, F15)

1. Verify both notification prompt/subscription paths. Test API absent, permission denied/default/granted, missing PushManager and failed subscription. Preserve ordinary application use when push is unavailable; describe capability accurately rather than promising notification delivery. Validate real iOS Safari and installed Home Screen contexts separately on explicitly supported versions.
2. Exercise identity and selfie capture on actual devices: denied permission, unavailable camera, not-yet-ready capture, switching and retake. Only add a file-picker route if the identity-verification owner approves it; preserve existing security and validation requirements. Do not assume `capture` forces a specific camera.
3. Test receipt PDF on delayed generation, popup blocked and rejected generation. Offer a user-driven fallback only after confirming existing document and authorization behavior; manage object URL lifetime and distinguish preview from download. Validate authenticated document viewing, print and share separately.
4. Confirm whether installation and standalone push are product requirements before changing manifest or worker behavior. Inspect existing scopes, cache ownership, upgrade behavior and installed-app identity; coordinate all changes with W3 to avoid competing startup migrations.

**Exit gate:** unsupported capabilities do not crash a primary flow; errors communicate a usable next step; receipt and camera acceptance scenarios pass on available target browsers. Record all unsupported and untested versions explicitly, especially physical iOS limitations.

### W3 — State and shared UI stability (T04–T08, T14; F04–F08)

1. Verify the financing server's initial snapshot and socket-event contracts before changing credentials or state; test populated/empty state, reconnect and no duplicate records.
2. Inventory `appVersion` and `app_version`, service-worker registrations, cache prefixes and stored session/draft keys. Establish ownership and migration policy before scoping cleanup; preserve unrelated origin data and do not unregister unrelated workers. Test first launch, same-version reload, version transition and interrupted worker installation on disposable data.
3. Exercise protected-image source changes and unmount during delayed requests; ensure every created object URL is revoked without prematurely revoking the current image.
4. Check the closed sidebar with keyboard and screen reader before selecting focus and semantics changes. Verify pagination at 320/360px with representative long text; implement responsive changes only if observed, then preserve desktop behavior.

**Exit gate:** existing session and unrelated origin state survive approved migrations; socket reconnection and async image cases pass; keyboard navigation and affected responsive layouts pass without desktop regression.

### W4 — Regression, acceptance and release decision (T09–T11)

For every accepted fix, map its finding to test cases, actual commands, target/browser/device versions and sanitized evidence. Run the narrow existing tests and relevant caller tests after each implementation package, then approved integration regression in the isolated environment. Cover 320, 360, 390, 430, 768, 1024, 1366 and 1920 CSS px; physical iOS Safari, Android, desktop Safari, Firefox and Chromium where available; direct URL and reload; role/authorization; keyboard, focus, zoom and screen reader; network interruption; and duplicate interactions. Measure performance only after selecting repeatable representative workloads. Document failures and blocked checks rather than substituting emulation for physical-device coverage. Release readiness is a separate decision, not an automatic outcome of this plan.
