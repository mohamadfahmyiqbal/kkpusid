# Dashboard Struktur Ambigu dan Penamaan Analysis

## Problem Statement

The kkpusid project has ambiguous dashboard structure with two conflicting implementations, making tracing and maintenance difficult.

## Findings

### 1. Two Dashboard Directories Exist

| Path | Last Updated | Contents | Status |
|------|-------------|----------|--------|
| `src/components/dashboard/` | Jul 23 2024 (old) | - SaldoInfo.jsx<br>- VisiSection.jsx<br>- TrainingSection.jsx<br>- MenuSection.jsx<br>- ContactSection.jsx<br>- DetailSaldoPage.jsx | **Legacy** |
| `src/features/dashboard/` | Dec 17 2025 (current) | - DashboardPage.jsx (main page)<br>- components/: MainMenuSection, FinancialSection, TagihanSection, TrainingCardSection, ArticleCardSection, NextStepsCard, DateTimeCard, CandidateStepsCard<br>- hooks/: useDashboardRole, useFinancialSummary<br>- constants/: dashboardData.js, roles.js, greeting.js<br>- page/: DashboardPage.jsx | **Active** |

### 2. Routing Uses `features/dashboard`

- `src/routes/pages/authRoutes.jsx:34-38` defines:
  ```jsx
  dashboard: {
    component: lazy(() => import("../../features/dashboard/page/DashboardPage")),
    isProtected: true,
  }
  ```
- Sidebar references `href: "dashboard"` (line 147-148 in Sidebar.jsx)
- This confirms `features/dashboard` is the **active** implementation

### 3. Broken Import in Legacy Code

- `src/components/dashboard/DetailSaldoPage.jsx` imports:
  ```jsx
  import DashboardLayout from "../../../components/dashboard/DashboardLayout";
  ```
- **`DashboardLayout` does NOT exist** in `src/components/dashboard/`
- This will cause a **runtime error** when DetailSaldoPage is accessed

### 4. Functional Redundancy

| Feature | `components/dashboard/` | `features/dashboard/` |
|---------|----------------------|----------------------|
| Hero/greeting section | ✅ SaldoInfo.jsx | ✅ DashboardPage.jsx (Card with greeting) |
| Menu navigation | ✅ MenuSection.jsx | ✅ MainMenuSection.jsx |
- Both have menu sections, but `features/dashboard/MainMenuSection` is used in the active route

### 5. Naming Ambiguity

- `components/dashboard/` - generic "dashboard" label, no clear purpose
- `features/dashboard/` - feature-specific dashboard with role-based content
- No clear migration path or documentation on which to use

## Root Cause

The project started with a basic dashboard in `components/dashboard/` (July 2024), then later developed a comprehensive role-based dashboard in `features/dashboard/` (December 2025). The two implementations were never consolidated, resulting in:

1. Duplicate code patterns
2. Confusing folder structure
3. Potential runtime errors (broken imports)
4. Unclear which dashboard is the "source of truth"

## Recommendation

### Immediate Actions

1. **Fix DetailSaldoPage import** - Either:
   - Create a `DashboardLayout` component in `components/dashboard/`, OR
   - Update DetailSaldoPage to not use DashboardLayout (remove the import/layout wrapper), OR
   - Move DetailSaldoPage to `features/dashboard/`

2. **Consolidate or deprecate** `components/dashboard/`:
   - If keeping as legacy: add deprecation notice, ensure no broken imports
   - If removing: update all references, redirect routes

3. **Clarify routing** - Ensure all dashboard-related routes consistently point to `features/dashboard/page/DashboardPage`

4. **Update Sidebar** - Verify sidebar dashboard link resolves correctly to the active dashboard

### Long-term

- Merge the two dashboard implementations into `features/dashboard/` since it's more comprehensive and is the one used in routing
- Remove or heavily document `components/dashboard/` as legacy
- Add clear documentation on dashboard architecture and role-based configuration

## Files Affected

- `src/components/dashboard/DetailSaldoPage.jsx` - broken DashboardLayout import
- `src/components/dashboard/` - may need cleanup/deprecation
- `src/features/dashboard/` - active implementation, may need consolidation
- `src/routes/pages/authRoutes.jsx` - dashboard route definition (already correct)
- `src/components/layout/components/Sidebar.jsx` - dashboard menu item (already correct)