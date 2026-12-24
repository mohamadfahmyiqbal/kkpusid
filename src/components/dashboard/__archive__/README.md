# Dashboard Legacy Files Archive

## Status
All files in this folder are **legacy** (from July 2024) and are **NOT imported** by any active code in the project. The active dashboard implementation lives in `src/features/dashboard/`.

## Archived Files (with original purpose)

| File | Last Updated | Description |
|------|-------------|-------------|
| `SaldoInfo.jsx` | Nov 28 2024 | Hero/greeting section with "Assalamualaikum" and user name display |
| `VisiSection.jsx` | Nov 28 2024 | Vision/mission section component |
| `TrainingSection.jsx` | Nov 28 2024 | Training/curriculum section |
| `MenuSection.jsx` | Nov 28 2024 | Main navigation menu section |
| `ContactSection.jsx` | Nov 28 2024 | Contact/help section |
| `DetailSaldoPage.jsx` | Jul 23 2024 | Dashboard page wrapper (broken `DashboardLayout` import fixed; now just returns `DashboardContent`) |

## Active Dashboard (Do Not Modify This Folder)

The **active** dashboard implementation is in:

```
src/features/dashboard/
├── page/DashboardPage.jsx      ← Route: /dashboard (protected)
├── components/                 ← All used DashboardPage, MainMenuSection, etc.
├── hooks/                      ← useDashboardRole, useFinancialSummary
├── constants/                  ← dashboardData.js, roles.js, greeting.js
└── styles/                     ← DashboardPage.css
```

## How to Verify Which Dashboard is Active

1. **Route check**: `authRoutes.jsx` defines `dashboard` → imports from `features/dashboard/page/DashboardPage`
2. **Sidebar check**: `Sidebar.jsx` has `href: "dashboard"` → resolves to the above route
3. **No imports from `components/dashboard/`** exist in the active codebase

## Migration Notes

If you need to restore any archived file:
- Move it from `__archive__/` back to `components/dashboard/`
- Update any imports if needed (currently none exist)

**Recommendation**: Do not copy functionality from archived files into active code without reviewing the `features/dashboard/` equivalents first, as the newer implementation has role-based branching (`isCandidate`, `isALB`), loading skeletons, and better structure.

## Project Dashboard Architecture Summary

```
Old (legacy, archived)           New (active)
src/components/dashboard/        src/features/dashboard/
├─ SaldoInfo.jsx                 ├─ DashboardPage.jsx (route + layout)
├─ VisiSection.jsx               ├─ components/ (MainMenuSection, etc.)
├─ TrainingSection.jsx           ├─ hooks/ (useDashboardRole, etc.)
├─ MenuSection.jsx               ├─ constants/ (dashboardData.js, roles.js)
├─ ContactSection.jsx            └─ styles/ (DashboardPage.css)
└─ DetailSaldoPage.jsx           (broken DashboardLayout import — FIXED then archived)
```

All 6 files have been moved to `__archive__/` to eliminate naming ambiguity.
