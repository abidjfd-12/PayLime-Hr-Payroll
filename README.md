# PayLime — HR & Payroll Management System

Pakistan-focused, responsive HR and payroll UI prototype using PKR. This is the UI-only Prompt 1 implementation. All screens use static mock data; no backend, authentication provider, persistence, real payroll calculation, GPS, PDF generation, or external messaging is connected.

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
- `src/Phase2.tsx` — attendance and leave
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
- [ ] Phase 1 — Foundation, shell, auth and mock data (under final build verification)
- [ ] Phase 2 — Existing screens are not approved; awaiting explicit user authorization before further work
- [ ] Phase 3 — Existing screens are not approved; awaiting explicit user authorization before further work

## Build automation
A GitHub Actions workflow at `.github/workflows/build.yml` installs dependencies and runs `npm run build` on pushes and pull requests to `main`. GitHub Actions runs `npm install` and `npm run build` on pushes and pull requests to `main`. The latest run is being checked before Phase 1 approval.

## Prototype limitations
- Role switcher changes navigation preview only; it is not authorization.
- Login and OTP are visual demonstrations, not real authentication.
- Payroll values are sample data, not validated tax/payroll calculations.
- PDF, Excel, bank transfer and WhatsApp actions are UI placeholders.
- Data is local static mock data. No secrets or production credentials are included.
