# PayLime — HR & Payroll Management System

Pakistan-focused, responsive HR and payroll UI prototype using PKR. Prompt 1 established the existing interface and demo data. Prompt 2 Phase 1 added persisted client-side state, demo authentication, role permissions, validation and shared workflow utilities. Prompt 2 Phase 2 connects People, Departments, Attendance and Leave to persisted demo stores. Payroll and reporting screens remain demo workflows; no backend or production integrations are connected.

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
- Dashboard: three workforce KPIs, payroll methods, attendance area chart, department headcount bars, pending request tabs, new joiners, payroll cost and turnover trends; employee role has a separate net-pay home
- People: 40-person searchable/filterable directory, responsive master-detail profiles, Profile / Employment / Documents / Bank / History tabs, salary breakdown, add/edit employee modal and visual CSV/Excel import dialog
- Departments & roles: department cards, reporting org chart, role member counts and permission summaries
- Attendance: monthly heatmap with icon-labelled legend, department-filtered attendance register, daily summary, shift roster, correction approval queue and mobile check-in/GPS preview
- Leave: annual/casual/sick leave balance rings, team availability calendar, pending/approved/declined approval queue and apply-leave form
- Payroll: Preview / Approve / Lock stepper, payroll register, employee detail, bank export entry point, loans and settlements
- Salary slips: payslip preview, earnings, deductions, net pay, PDF and WhatsApp action placeholders
- Reports: payroll, attendance, headcount and leave metrics with export placeholders
- Employee portal: net pay, leave balance, documents and announcements
- System: company, working days, tax/currency, notifications, audit, login history, backup, assets, recruitment and expenses entry points
- Auth: login, forgot-password and six-digit OTP visual flows
- Responsive desktop pill navigation and role-preview mobile bottom navigation

## Phase checklist
- [x] Prompt 1 — Existing UI, theme, routes, components and seed datasets retained.
- [x] Prompt 2 Phase 1 — State, demo auth, guards, forms and shared engine (GitHub Actions production build passed).
- [x] Prompt 2 Phase 2 — Persisted People CRUD/import/export, department hierarchy/designations/org chart, attendance rules/check-in/manual entry/corrections, and leave policies/applications/approvals with linked balances and attendance.
- [ ] Prompt 2 Phase 3 — Payroll, slips, records, reports, portal and system.

## Build automation
A GitHub Actions workflow at `.github/workflows/build.yml` installs dependencies and runs `npm run build` on pushes and pull requests to `main`. Phase 1 build: run #28. Phase 2 build: run #50 for commit `e83eacb9bb9c278a712add25883e69b1c06aa83e` (npm install ✓, npm run build ✓). Phase 3 build: run #53 for commit `cc2306848942c7b64ee455bc34f086116cec5261` (npm install ✓, npm run build ✓).

## Phase gate
Prompt 2 Phase 1 and Phase 2 are implemented. Prompt 2 Phase 3 remains pending. This remains a UI-only prototype; do not treat mock actions or sample payroll amounts as production processing.

## Phase 3 interaction notes
Payroll period selection, employee search/filtering, individual approval state, payroll stepper, local lock state, payslip employee/period selection, report filters and report selection, employee portal tabs, and settings dialogs are interactive local UI states. PDF/CSV/bank export/WhatsApp/print controls show prototype feedback only; no files, transfers or messages are generated or sent. Tax, salary and payroll figures are illustrative mock data, not validated Pakistan payroll calculations.

## Phase 2 interaction notes
Employee create/edit, directory filters, leave application/approval, attendance correction review, check-in/out, shift rules and dashboard request approvals update persisted client-side Zustand stores. Employee check-in requests browser geolocation and saves latitude, longitude, accuracy and GPS status with the attendance record; if permission is denied, times out or geolocation is unavailable, attendance still records with the explicit status “Location unavailable”. Browser geolocation requires a secure context (HTTPS or localhost) and user permission. It is a demo signal only, not server-verified GPS, geofencing or anti-spoofing. Responsive layouts are implemented for desktop, tablet and mobile; no backend or production data service is connected.

## Final UI completion pass
- Recruitment now has candidate creation, search, stage filters and editable pipeline stages.
- Audit log now has module filtering and activity history sample rows.
- Notifications now support All / Unread / Read views and mark-read actions.
- All modules page links directly to the implemented workspace areas.
- These are interactive local demo states backed by mock records; they do not persist to a server.

## Prototype limitations
- Role switcher changes navigation preview only; it is not authorization.
- Login and OTP are visual demonstrations, not real authentication.
- Payroll values are sample data, not validated tax/payroll calculations.
- PDF, Excel, bank transfer and WhatsApp actions are UI placeholders.
- Data is persisted in browser localStorage for this demo. No secrets or production credentials are included.
- Attendance geolocation is captured client-side only when an employee checks in. It is not independently verified by a server.

## Prompt 2 — Phase 1 foundation
- Added Zustand persisted client stores using the `paylime:` key prefix for auth, employees, departments, attendance, leave, payroll, loans, records, notifications, audit, settings and UI state.
- Added seeded demo identities. Password for all seeded accounts: `demo1234`. Accounts: `admin@paylime.pk` (Super Admin), `hr@paylime.pk` (HR), `manager@paylime.pk` (Manager), `accounts@paylime.pk` (Accountant), and `employee@paylime.pk` (Employee).
- Optional demo 2FA can be toggled from the avatar menu. OTP: `123456`.
- Added role/module/action permission map, protected routes, access-denied state, session inactivity timeout (30 minutes by default), warning, login history, role preview and logout.
- Added Zod schemas, React Hook Form adapter, URL-synced table hook, PKR/date/ID/CNIC/phone helpers, XLSX/CSV export utilities and browser print-to-PDF helper.
- Added shared toast, confirmation dialog, modal manager, form error, submit button, permission gate and 400ms route loading skeleton primitives.
- Store mutations append audit records with before/after snapshots and relevant in-app notifications. Notifications are scoped to the active demo identity and support mark-read and mark-all-read.
- Reset demo data is available from Settings and restores every persisted demo store; the current session is signed out afterward.
- This is a client-only demonstration. It is not production authentication or authorization; users can edit localStorage in their browser. No backend, database or real email delivery is connected.

### Phase 1 role access summary
| Module | Super Admin | HR | Manager | Accountant | Employee |
|---|---|---|---|---|---|
| Dashboard | Full | View | Department scope | View | Own workspace |
| People | Full | Full | Department read-only | Read-only | No access |
| Departments | Full | Full | Own department | No access | No access |
| Attendance | Full | Full | Department approve/view | No access | Own records |
| Leave | Full | Full | Department approve/view | No access | Own requests |
| Payroll | Full | No access | No access | Full | No access |
| Salary slips | Full | View | View | View | Own slips |
| Reports | Full | View | Department scope | View | No access |
| Settings | Full | Edit | No access | No access | No access |
| Audit | Full | View | No access | No access | No access |
| Notifications | Full | View | View | View | Own inbox |

Role switching is a demo preview feature and swaps to that role's seeded demo identity. Login history is available under Settings. This permission matrix is client-side demonstration logic only, not a security boundary.
