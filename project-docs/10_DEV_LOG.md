# Development Log

**Project:** [PROJECT NAME]

## Rules

- Add verified entries directly below this section; newest first.
- Do not rewrite past entries to conceal history. Correct them with a new entry.
- Log the actual files, decisions, database/API/UI impact, and verification evidence.
- Record `None` where a category does not apply.

---

## [2026-12-05] — page-layout-consistency

**Status:** DONE (first layout batch)
**Branch:** rollback/2026-11-02
**Commits:** `1f5bd38` (page wrapper min-width), `14fbb4a` (constrained containers + grid wrappers), `4b9d7a5` (loading/error states)

### Outcome

Removed unintended half-width containers and grid wrappers that narrowed authenticated pages on desktop, fixed a horizontal-overflow risk in the notification grid, and normalised loading/error states so they no longer inherit fixed Bootstrap container widths. All changes are CSS/JSX structural only — no data, API, auth, or business logic touched.

### Requirements and decisions

- **Requirements:** content should reach intended parent edges with consistent padding; remove unintended horizontal overflow; preserve intentional multi-column layouts and mobile stacking.
- **Decisions:**
  - `utilities.css`: added `min-width: 0` to `.page-wrapper` and `.page-scroll-content` so flex children can shrink below content width.
  - `ArisanPage`: replaced `Col xl=10 lg=11` with `Col xs=12` (content now full width; the tabs/list had no reason to be 83% wide).
  - `DetailTabungan`: dropped `maxWidth: 900` on main content wrapper; loading/error states keep their flex-centred 800px skeleton.
  - `NotificationPage`: wrapped the `Row` in `Container fluid` so the negative gutter margins are offset (removes ~24px horizontal overflow risk on narrow viewports).
  - `PinjamanReport`: replaced a single-card `Row` (with `Card` as a direct child — invalid grid usage) with a plain `div` wrapper.
  - `ResignationCheckPage`: replaced the top-level Bootstrap `Container` with a `div`; the intended 900px card is centred with `margin-inline: auto`.
  - `PelunasanPage`, `DetailMateri` (error), `FormPengajuanTabungan` (loading): full-width states instead of fixed containers.
  - **Deliberately left as-is:** `LoginPage` (`Container fluid="lg"` auth design), `SetoranTabungan` (`Col lg=10 xl=9` payment form), `FormPendanaanSyariah` (`Col xl=10` form), `Evaluasi` result card (`Col lg=8 xl=7` celebration card), `BillingPage` custom CSS grid.

### Implementation impact

- **Files changed:** `src/styles/utilities.css`, `src/pages/program/arisan/ArisanPage.jsx`, `src/pages/tabungan/DetailTabungan/DetailTabungan.jsx`, `src/pages/global/NotificationPage/page/NotificationPage.jsx`, `src/pages/pinjaman/PinjamanReport.jsx`, `src/pages/anggota/ResignationCheckPage/ResignationCheckPage.jsx`, `src/pages/anggota/ResignationCheckPage/ResignationCheckPage.css`, `src/pages/jualBeli/PelunasanPage.jsx`, `src/pages/training/DetailMateri/DetailMateri.jsx`, `src/pages/tabungan/FormPengajuanTabungan/FormPengajuanTabungan.jsx`
- **Database / API / Auth:** None.

### Verification

| Check | Command | Result |
|-------|---------|--------|
| Lint | `npm run lint` | 0 errors; 457 warnings (baseline 458) |
| Build | `npm run build` | Clean; PWA precache 148 entries |
| Full test suite | `npm run test:ci` | 32 files, 152 tests PASS |
| Secret scan (staged) | gitleaks 8.18.4 `protect --staged` | No leaks found |
| npm audit | `npm audit --audit-level=high` | 0 high/critical; 9 moderate pre-existing |

---

## [2026-12-05] — form-dropdown-portal / submission-guard

**Status:** DONE  
**Branch:** rollback/2026-11-02  
**Commits:** `6cfea52` (dropdown portal + submission guard), preceded by `f973fd8` (disabled/inactive input states), `02b8ea4` (invalid borders), `2b5431d` (browser coverage), `2add6f4` (input baseline)

### Outcome

Fixed react-select dropdown clipping inside Bootstrap modals and multi-step form containers by adding portal props across all 9 select instances in the app. Fixed duplicate profile form submission with a ref-based guard. Added cascading region label persistence to `TabPribadiAlamat`.

### Requirements and decisions

- **Requirements:** fix clipping of react-select menus inside Modal; prevent duplicate API calls on rapid Save clicks; persist human-readable region name labels alongside ID fields.
- **Decisions:** used `menuPortalTarget={document.body}` + `menuPosition="fixed"` (react-select built-in) rather than CSS z-index overrides. Used `useRef` for submit guard (not `useState`) to avoid re-render races. Applied label persistence only to `TabPribadiAlamat` (the profile edit modal) where the API payloads actually use name fields; registration form (`Step1PersonalData`) already stores labels via `kelurahan` and similar fields.

### Implementation impact

- **Files changed:** `AccountPage.jsx`, `TabPribadiAlamat.jsx`, `Step1PersonalData.jsx`, `Step2Account.jsx`, `PinjamanReport.jsx`
- **Tests added:** `AccountPage.submit.test.jsx`, `TabPribadiAlamat.dropdown.test.jsx`
- **API/data impact:** `TabPribadiAlamat` onChange now also updates `*_name` fields; downstream submit payload is unchanged (name fields were already in the schema).
- **Backend impact:** None.
- **Auth/security impact:** None.

### Verification

| Check | Command | Result |
|-------|---------|--------|
| Targeted tests (dropdown + submit) | `vitest run ...submit.test.jsx ...dropdown.test.jsx` | 3/3 PASS |
| Full test suite | `npm run test:ci` (candidate d44d6d1) | 32 files, 152 tests PASS |
| Lint | `npm run lint` | 0 errors; 458 warnings (all pre-existing) |
| Build | `npm run build` | Clean, no errors |
| Secret scan | gitleaks 8.18.4 --no-git | No leaks found |
| npm audit | `npm audit --audit-level=high` | 0 high/critical; 9 moderate pre-existing |

---

## [YYYY-MM-DD HH:mm TZ] — [TASK-001] [Feature]

**Status:** [DONE | REVIEW | BLOCKED]  
**Version:** [VERSION]  
**Owner:** [NAME]

### Outcome

[WHAT CHANGED AND THE OBSERVABLE RESULT]

### Requirements and decisions

- **Requirements implemented:** [PRD/FSD/RULE IDS]
- **Decisions / tradeoffs:** [DECISION AND RATIONALE]

### Implementation impact

- **Added:** [FILES OR NONE]
- **Modified:** [FILES OR NONE]
- **Database:** [MIGRATION / TABLE / DATA IMPACT OR NONE]
- **API:** [ENDPOINT / COMPATIBILITY IMPACT OR NONE]
- **UI:** [SCREEN / INTERACTION IMPACT OR NONE]

### Verification

- [COMMAND OR SCENARIO] — [OBSERVED RESULT]

### Risks and follow-up

- **Known issues:** [NONE / ISSUE]
- **Next recommended task:** [ONE TASK ID OR BLOCKER]

---

## Project decisions

| Date   | Decision   | Context / rationale | Consequences | Owner   |
| ------ | ---------- | ------------------- | ------------ | ------- |
| [DATE] | [DECISION] | [WHY]               | [IMPACT]     | [OWNER] |
