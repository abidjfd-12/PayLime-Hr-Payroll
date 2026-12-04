# PayLime — HR & Payroll Management System

Pakistan-focused, responsive HR and payroll UI prototype using PKR. This is the UI-only Prompt 1 + Prompt 2 implementation. Phase 2 adds dashboard analytics, employee directory management, department/role views, attendance and leave workflows. All data remains static mock data; no backend or production integrations are connected. All screens use static mock data; no backend, authentication provider, persistence, real payroll calculation, GPS, PDF generation, or external messaging is connected.

## Stack
- React + Vite + TypeScript
- Tailwind CSS configuration and CSS custom properties
- React Router, Recharts dependency, lucide-react
- Plus Jakarta Sans

## Run locally
```bash
npm install
npm run dev
```
Production build: `npm run build` then `npm run preview`.

## Design tokens
| Token | Value |
|---|---|
| Canvas | #0A0F0B |
| Surface 1 / 2 | #121812 / #1A221A |
| Accent lime / ink | #B6F500 / #0A0F0B |
| Surface light | #FFFFFF |
| Text secondary | #8B948A |
| Warning / danger / info | #FFB020 / #FF5C5C / #6EA8FF |
| Card / inner / pill radius | 28px / 20px / 999px |

Tokens are in `src/styles.css`; Tailwind extensions are in `tailwind.config.ts`. Dark theme is default; the user menu includes a light-theme toggle persisted in browser local storage.

## Folder map
- `src/App.tsx` — routes, app shell, dashboard, people and demo auth
- `src/Phase2.tsx` — attendance and leave screens
- `src/features/dashboard/Dashboard.tsx` — HR and employee dashboards with charts and request review
- `src/features/people/PeoplePage.tsx` — searchable employee directory, employee forms and detail tabs
- `src/features/people/DepartmentsPage.tsx` — department cards, org chart and role overview
- `src/data/attendance.ts`, `src/data/leave.ts`, `src/data/roles.ts`, `src/data/announcements.ts` — module mock datasets
- `src/Phase3.tsx` — payroll, salary slips, reports, employee portal and system settings
- `src/components/ui/index.tsx` — reusable UI primitives (compatibility export remains in `src/components.tsx`)
- `src/layout/AppShell.tsx` — responsive desktop/mobile app shell
- `src/features/auth/AuthPage.tsx` — demo login, password reset and OTP screens
- `src/data/index.ts` — structured mock-data entry point
- `src/styles/index.css` — global styles entry point (buttons, cards, stats, statuses, fields, avatars/stacks, tabs, notched tabs, filters, list/detail rows, progress, currency, charts, modal, toast, skeleton, empty/error states, OTP input)
- `src/Styleguide.tsx` — hidden component showcase at `/styleguide`
- `src/data.ts` — 40 Pakistani employee records, departments and sample requests
- `src/styles.css` — design system and responsive styling
- `src/main.tsx` — application entry point
- `tailwind.config.ts` — Tailwind theme
- `.env.example` — future API URL placeholder

## Included screens
- Dashboard: workforce KPIs, payroll methods, attendance trend, department headcount, pending requests, new joiners and payroll cost
- People: 40-person directory, search, master-detail profile, employment and compensation summary
- Attendance: monthly heatmap, status legend, summary, shift roster, correction queue and check-in preview
- Leave: leave balances, team calendar and approval queue
- Payroll: Preview / Approve / Lock stepper, payroll register, employee detail, bank export entry point, loans and settlements
- Salary slips: payslip preview, earnings, deductions, net pay, PDF and WhatsApp action placeholders
- Reports: payroll, attendance, headcount and leave metrics with export placeholders
- Employee portal: net pay, leave balance, documents and announcements
- System: company, working days, tax/currency, notifications, audit, login history, backup, assets, recruitment and expenses entry points
- Auth: login, forgot-password and six-digit OTP visual flows
- Responsive desktop pill navigation and role-preview mobile bottom navigation

## Phase checklist
- [x] Phase 1 — Foundation, shell, auth UI, design tokens, reusable components, role navigation and mock data (production build verified)
- [ ] Phase 2 — Dashboard, people, attendance and leave (implementation in progress; final build and QA pending)
- [ ] Phase 3 — Existing screens remain unapproved; awaiting explicit user authorization before any Phase 3 work

## Build automation
A GitHub Actions workflow at `.github/workflows/build.yml` installs dependencies and runs `npm run build` on pushes and pull requests to `main`. GitHub Actions runs `npm install` and `npm run build` on pushes and pull requests to `main`. Verified successful production build: run #28 for commit `5e1390446ec69c814535ab4058c51923a01d6f0b`.

## Phase gate
Phase 1 is complete. Phase 2 is now authorized and in progress. Phase 3 remains unapproved and must not begin until the user explicitly authorizes it.

## Prototype limitations
- Role switcher changes navigation preview only; it is not authorization.
- Login and OTP are visual demonstrations, not real authentication.
- Payroll values are sample data, not validated tax/payroll calculations.
- PDF, Excel, bank transfer and WhatsApp actions are UI placeholders.
- Data is local static mock data. No secrets or production credentials are included.
