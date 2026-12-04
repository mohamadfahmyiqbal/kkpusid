# Findings register

Static evidence only; no browser reproduction. Steps describe conditions to verify, not tests already performed. Estimates are engineering effort ranges, excluding environment provisioning, backend changes and regression execution. All remediation proposals preserve dependency versions and stack.

## F01 — Unsupported current Node runtime
- **Category / priority / status:** ENVIRONMENT / P2 / CONFIRMED.
- **Scope:** local development and verification; all viewports. Files: `package.json:59-63`, `node_modules/vite/package.json:178-180`.
- **Problem and preconditions:** observed `node --version` = v25.1.0; project requires `>=18 <23`. `npm --version` = 11.21.2 meets `>=9`. Installed Vite requires `^20.19.0 || >=22.12.0`; all dependency engines have not been checked.
- **Steps:** compare the observed version with the project and installed tool engine metadata. **Expected:** runtime satisfies project and installed dependencies. **Actual:** Node violates root range; prior EBADENGINE reported by user. No claim is made that this alone breaks the app.
- **Cause / impact:** environment mismatch; unreliable build/test interpretation. **Remedy:** with approval, use isolated compatible Node, first verifying complete installed-engine intersection and npm compatibility. No global or package changes.
- **Effort / dependencies:** S (under half-day), plus provisioning approval. **Risks:** transitive packages may narrow the intersection; avoid assuming Node 18 works.
- **Acceptance / verification:** record runtime and engine intersection; run approved scoped checks with no engine mismatch and unchanged dependency metadata.

## F02 — Termination client reads a different login credential
- **Category / priority / status:** BUG / P1 / CONFIRMED (credential mismatch); backend outcome SUSPECTED.
- **Scope:** termination status and confirmation, all viewports; `src/utils/api.js:33-36,49-55`, `src/pages/global/termination/TerminationProgressPage.jsx:14-25,40-53`, `src/features/auth/login/hooks/useLoginForm.js:75`, `src/routes/RouterConfig.jsx:6-35`.
- **Preconditions / steps:** sign in by a normal flow that stores `token`, with no separately set `authToken`; open termination progress. Inspect request authorization and behavior on failure in a disposable environment.
- **Expected / actual:** the page should use the established session and distinguish request failure from an empty status. Static code shows its client reads only `authToken`; an error leaves `termination` empty and renders the no-active-request message. A 401 handler points at `/landingPage`, while the router defines only `/` and `/:token`; final redirect behavior has not been tested. Backend response to a missing bearer is unknown.
- **Root cause / impact:** inconsistent storage key and failure state; possible inability to view or confirm termination and misleading status. **Remedy:** align this client with established authentication and route conventions and expose a recoverable error, without assuming backend contract changes.
- **Effort / dependencies:** M (half to two days); confirm API auth and route behavior, coordinate F04. **Risks:** other callers of the alternate client, session expiry and redirects.
- **Acceptance / verification:** normal session sends the correct credential; distinguish no record from network/401; successful, unauthorized and offline cases show appropriate state; test affected client callers and termination in an isolated environment.

## F03 — Successful termination confirmation calls a missing context function
- **Category / priority / status:** BUG / P1 / CONFIRMED by code inspection, conditional on successful POST.
- **Scope:** termination confirmation; `src/pages/global/termination/TerminationProgressPage.jsx:7-8,48-59`; `src/components/layout/contexts/ProfileContext.jsx:248-260`.
- **Preconditions / steps:** arrange a disposable termination awaiting confirmation; allow confirmation POST to succeed. Inspect the subsequent profile refresh and displayed result.
- **Expected / actual:** confirmation should report success and synchronize profile. The page invokes `fetchUserProfile`, which the provider does not expose; the call throws and is caught as a failure after the POST has succeeded. No live confirmation was performed.
- **Cause / impact:** consumer/provider contract mismatch; user may retry an already committed action and see stale profile. **Remedy:** use the existing supported profile refresh contract, and separate post-commit refresh failure from confirmation failure.
- **Effort / dependencies:** S–M; F02 must permit authorized confirmation. **Risks:** duplicate irreversible operations and profile consumers.
- **Acceptance / verification:** one successful server confirmation gives accurate feedback; refresh failure does not misreport the commit; exercise successful POST, rejected POST and post-success refresh failure with isolated deterministic tests.

## F04 — Financing portfolio depends on a different credential and socket event
- **Category / priority / status:** STABILITY / P2 / SUSPECTED user impact, confirmed code mismatch.
- **Scope:** dashboard portfolio; `src/components/layout/contexts/TransactionContext.jsx:17-40`, `src/features/dashboard/components/PortofolioSection.jsx:13-22`, normal login cited in F02.
- **Preconditions / steps:** sign in with `token` only as a member with existing financing; inspect socket connection and portfolio contents. Repeat with a known server snapshot/event.
- **Expected / actual:** portfolio should reflect authoritative financing. Code reads `authToken` before connecting and initializes the list empty, updating it from socket events; actual server event behavior and real accounts were not checked.
- **Cause / impact:** inconsistent credential and event-dependent initialization may produce an incorrect empty portfolio. **Remedy:** first establish backend snapshot/event contract; align authentication and initialize/synchronize from the existing supported source.
- **Effort / dependencies:** M; F02 and backend event contract. **Risks:** duplicate records, stale state, reconnect behavior.
- **Acceptance / verification:** an existing financing record appears after normal login and remains accurate across reconnect; verify empty, populated and offline scenarios with controlled API/socket data.

## F05 — Version mismatch clears all origin storage
- **Category / priority / status:** STABILITY / P2 / CONFIRMED by code inspection.
- **Scope:** startup on first visit or changed app version; `src/index.jsx:24-35`; auth token consumption `src/App.jsx:30-32`.
- **Preconditions / steps:** in disposable browser storage, set an old or missing `appVersion` alongside a session token and unrelated origin data; load the app.
- **Expected / actual:** version maintenance should avoid removing unrelated data and should have an intentional session policy. Code deletes all origin cache entries, calls `localStorage.clear()` and `sessionStorage.clear()`, then reloads. Runtime effects on specific workflows were not measured.
- **Cause / impact:** broad cleanup rather than scoped ownership; session loss and loss of other same-origin state are possible. **Remedy:** define version migration and session policy, scope cleanup to app-owned keys/caches, preserve data not explicitly invalidated.
- **Effort / dependencies:** M; agree ownership and migration rules. **Risks:** stale cache, incompatible stored formats, authentication persistence.
- **Acceptance / verification:** version transition cleans only explicitly owned obsolete data, preserves unrelated keys, and terminates without reload loops; test first visit, matching and changed version with disposable storage.

## F06 — Protected image can allocate an object URL after cleanup
- **Category / priority / status:** STABILITY / P2 / SUSPECTED user impact; allocation race confirmed statically.
- **Scope:** shared protected image consumers; `src/components/ui/ProtectedImage.jsx:79-83,97-100`.
- **Preconditions / steps:** delay an image request, unmount the component or change its source, then let the request resolve; inspect active object URLs and rendered image.
- **Expected / actual:** obsolete work should not leak resources or update a newer image. Cleanup revokes a URL only if already created; a late response may create one after cleanup. Leak frequency and stale rendering have not been measured.
- **Cause / impact:** async lifecycle race; potential memory growth during repeated navigation. **Remedy:** use the component's existing fetch pattern with cancellation or an obsolete-result guard and revoke every created URL.
- **Effort / dependencies:** S–M; none. **Risks:** broken image loading and valid cached URLs.
- **Acceptance / verification:** late completion after unmount/source change cannot retain a URL or replace current image; test delayed success, failure and normal image display.

## F07 — Closed sidebar retains navigable controls
- **Category / priority / status:** ACCESSIBILITY / P2 / CONFIRMED static structure; focus behavior untested.
- **Scope:** mobile navigation; `src/components/layout/components/Sidebar.jsx:43-50,97-106,246-263,303-305`.
- **Preconditions / steps:** at a mobile width close the sidebar, then tab through navigation with a keyboard and screen reader.
- **Expected / actual:** closed navigation should not receive focus; visible navigation should communicate appropriate semantics. Code keeps controls mounted and moves the sidebar offscreen without a closed-state focus exclusion; list declares `role=menu` while descendants use ordinary links/buttons. Browser focus order and screen-reader output remain unverified.
- **Cause / impact:** visual hiding and accessibility state diverge; menu role may suggest an unsupported keyboard model. **Remedy:** use appropriate navigation semantics and ensure closed content is excluded from keyboard and accessibility navigation; restore focus on close.
- **Effort / dependencies:** M; test existing responsive layout. **Risks:** focus trapped or lost, desktop navigation regression.
- **Acceptance / verification:** keyboard and screen-reader navigation skip closed mobile sidebar, opening and closing retains logical focus; desktop links and navigation work at all requested widths.

## F08 — Pagination may not reflow on small screens
- **Category / priority / status:** RESPONSIVE / P2 / SUSPECTED.
- **Scope:** shared pagination and billing history; `src/components/ui/Pagination.jsx:12-36`, `src/pages/global/BillingPage/components/PaymentHistoryTab.jsx:119-132`.
- **Preconditions / steps:** show a multi-page table with long labels/counts at 320 and 360 CSS px and inspect overflow and touch interaction.
- **Expected / actual:** controls remain readable and operable without page overflow. The component uses a single non-wrapping flex row; actual layout depends on container and text, and no viewport measurement was made.
- **Cause / impact:** possible inflexible row; users may have clipped or crowded controls. **Remedy:** only if reproduced, use wrapping or a compact accessible mobile layout, retaining desktop controls and labels.
- **Effort / dependencies:** S–M; runtime viewport verification first. **Risks:** pagination ordering and touch target changes.
- **Acceptance / verification:** all controls remain visible, operable and labeled at requested widths and long counts, with desktop unchanged; capture screenshots and test keyboard/touch.

## F09 — Notification API absence can break registration summary
- **Category / priority / status:** STABILITY / P2 / CONFIRMED by code inspection; browser reproduction pending.
- **Scope:** non-approved registration summary; `src/components/ui/NotificationPrompt.jsx:12-27`, `src/pages/anggota/RegistrationPage/pages/RegistrationPage.jsx:62-68`.
- **Preconditions / steps:** with `window.Notification` unavailable, open a registration summary that renders the prompt; inspect the console and page. Expected: page works without push capability. Actual by inspection: the fallback branch accesses `Notification.permission` despite its absence, causing a reference error. Exact impact depends on error boundary behavior.
- **Cause / impact:** incomplete capability check; unsupported browsers may lose registration content. **Remedy:** guard each API access and degrade gracefully, including service-worker and push support. **Effort:** S–M; dependency: F15 browser matrix. **Compatibility:** no dependency changes. **Risk:** push permission behavior may regress. **Acceptance / verification:** summary works with missing Notification, denied/default/granted permissions; test in controlled browser and actual supported iOS contexts.

## F10 — Invoice copy can report success without copying
- **Category / priority / status:** BUG / P2 / CONFIRMED by code inspection.
- **Scope:** invoice bank account copy, browser-dependent; `src/pages/global/InvoicePage/components/InvoiceActions.jsx:90-94`.
- **Preconditions / steps:** invoke copy with unavailable clipboard API or a rejected write. Expected: successful copy only reported on completion, with a usable fallback otherwise. Actual: the code calls `writeText` without checking or awaiting it and immediately sets success; a rejected promise can therefore show success and an absent API throws.
- **Cause / impact:** assumed clipboard availability and success; users may transfer to an incorrectly copied account. **Remedy:** await capability-checked writes and show a manual-copy fallback. **Effort:** S; dependency: browser validation. **Compatibility:** retain existing stack. **Risk:** clipboard permissions and formatting. **Acceptance / verification:** verify actual clipboard contents and accurate success/failure states for allowed, rejected and missing API on target browsers.

## F11 — Receipt PDF may be blocked after asynchronous generation
- **Category / priority / status:** BUG / P2 / SUSPECTED.
- **Scope:** receipt download/open; `src/pages/global/ReceiptPage/ReceiptPage.jsx:108-145`, `src/pages/global/ReceiptPage/components/ReceiptHeaderActions.jsx:26-28`.
- **Preconditions / steps:** generate a receipt with popup restrictions, including on iOS Safari; inspect whether a PDF opens or a failure appears. Expected: document is accessible or a clear fallback is offered. Actual by inspection: `window.open` follows asynchronous generation and its return value is not checked; blocking and user impact have not been reproduced.
- **Cause / impact:** possible loss of user activation; user may receive no document. **Remedy:** verify on target engines, then offer a user-activated open/download fallback, detect blocking, and manage blob lifetime. **Effort:** M; dependency: approved test receipts and F15. **Compatibility:** existing PDF library. **Risk:** browser-specific preview/download semantics. **Acceptance / verification:** successful access or actionable fallback with popup allowed/blocked, generation failure, slow generation and real iOS Safari.

## F12 — Registration camera lacks explicit failure recovery
- **Category / priority / status:** BUG / P2 / SUSPECTED user impact; missing explicit callback confirmed in inspected component.
- **Scope:** identity and selfie capture; `src/components/ui/WebcamCaptureField.jsx:33-67,105-123`, `src/pages/anggota/RegistrationFormDetail/components/steps/Step3CaptureKTP.jsx:38-44`, `Step4Swafoto.jsx:37-43`.
- **Preconditions / steps:** use physical iPhone and Android with camera denied, absent or not yet ready; attempt capture. Expected: understandable error and an approved recovery route. Actual by inspection: webcam props lack an explicit media-error callback and null capture can return without feedback; device behavior is untested.
- **Cause / impact:** limited capability/error handling may block onboarding. **Remedy:** report readiness and permission errors; evaluate file-picker fallback only if business and identity-verification policy permit. **Effort:** M; dependency: product security policy and device access. **Compatibility:** existing camera and processing libraries. **Risk:** identity/photo validation and privacy. **Acceptance / verification:** denied/no camera, switching, early capture, retake and processing failure are handled on real iOS and Android, with no relaxation of identity requirements.

## F13 — Manifest not linked from Vite entry
- **Category / priority / status:** UI/UX / P2 / CONFIRMED by code inspection; install impact SUSPECTED.
- **Scope:** installability and installed-app context; `index.html:4-28`, `public/manifest.json`, `public/index.html:11`.
- **Preconditions / steps:** load the Vite-served entry and inspect manifest discovery, then test installation on target browsers. Expected: if installability is intended, entry advertises the correct manifest and assets. Actual: root `index.html` has no manifest link; a link exists in the separate public HTML. Whether this prevents any specific iOS installation or push flow is untested.
- **Cause / impact:** entry-point metadata mismatch; install experience may lack intended metadata. **Remedy:** confirm product intent and browser behavior, then link existing manifest if appropriate and verify assets. **Effort:** S; dependency: installation requirements. **Compatibility:** no new library. **Risk:** changing installed-app identity or scope. **Acceptance / verification:** inspect manifest and test add-to-home-screen and standalone launch on actual iOS and Android devices.

## F14 — Training material download button has an empty handler
- **Category / priority / status:** BUG / P2 / CONFIRMED by code inspection, not browser-reproduced.
- **Scope:** training material PDF tab; `src/pages/training/DetailMateri/DetailMateri.jsx:122-124,257-278`.
- **Preconditions / steps:** open material with a module and select Download. Expected: obtain the intended document or receive a meaningful error. Actual: the button calls an empty function; no download action is implemented in that handler.
- **Cause / impact:** incomplete action; members cannot access documents through this control. **Remedy:** confirm document URL/auth contract and implement existing-stack compatible download/error flow. **Effort:** M; dependency: authorized training fixture and backend contract. **Compatibility:** existing libraries only. **Risk:** access controls, exposed URLs, unsupported file types. **Acceptance / verification:** valid authorized PDF is accessible, missing/unauthorized document shows error, and repeated clicks behave safely on target browsers.

## F15 — Browser and iOS support baseline is not established
- **Category / priority / status:** ENVIRONMENT / P1 / SUSPECTED user impact; coverage limitation confirmed.
- **Scope:** all routes and iOS/browser versions; `playwright.config.mjs:111-140`, `vite.config.js:36-45,67-106`, `package.json:86-96`.
- **Preconditions / steps:** establish product-supported browser and iOS versions, then exercise public and protected routes on those real engines/devices. Expected: documented supported combinations work for critical workflows. Actual: user reports failures across several browsers and iOS; exact versions and symptoms have not been independently reproduced. Existing automation uses Chrome mobile emulation only, not Safari or real iOS; the build has no explicit target, and Browserslist is not proof of emitted bundle compatibility.
- **Cause / impact:** unknown; potential missing browser capabilities, build targets, device behavior or deployment issues. **Remedy:** establish a product support matrix, collect reproducible device/version-specific evidence, inspect built output and address verified causes without changing dependency versions. **Effort:** M–L; dependency: approved compatible runtime, isolated backend, physical iOS hardware and browser availability. **Compatibility:** no dependency upgrades, replacements or warning bypasses. **Risk:** narrow emulation mistaken for real-device support, older engines unable to run current dependencies. **Acceptance / verification:** document exact tested browser/OS versions, failures and limitations; verify primary workflows, camera, clipboard, PDF, installation, notifications and refresh on real iOS Safari, installed app where relevant, desktop Chromium/Firefox/Safari and Android; record blocked combinations rather than claiming support.

### Additional related hypotheses

`src/pages/global/SplashPage/page/SplashPage.jsx:29-76` independently clears storage/caches and unregisters service workers on its own version mismatch. This shares F05's root cause and may race with registration in `src/index.jsx:39-68`; verify fresh install, upgrade and push readiness before changing cleanup. Push helper code assumes `registration.pushManager` (`src/utils/helper/pushHelper.js:25-28`) and catches failures; verify unsupported and denied contexts and user-facing status. `100vh`, mobile browser chrome/keyboard, safe-area handling, inline PDF viewers, printing and HEIC input are cross-browser risks, not established failures. WebKit automation is useful but does not substitute for real iOS Safari and device APIs.
