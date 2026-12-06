# PayLime — HR & Payroll Management System

Pakistan-focused, responsive HR and payroll UI prototype using PKR. Prompt 1 established the existing interface and demo data. Prompt 2 Phase 1 added persisted client-side state, demo authentication, role permissions, validation and shared workflow utilities. Prompt 2 Phase 2 connects People, Departments, Attendance and Leave to persisted demo stores. Prompt 2 Phase 3 now adds a persisted demo payroll calculation engine, approvals and locking, generated salary statements, computed reports, employee self-service, records and system operations. No real server, production database, payment provider or production authentication is connected; Prompt 3 adds a browser-only Dexie-backed service layer with direct domain-service calls.

## Stack
- React + Vite + TypeScript
- Tailwind CSS configuration and CSS custom properties
- React Router, Recharts dependency, lucide-react
- Dexie IndexedDB, TanStack Query, Zod and Vitest for the local direct-service backend
- Plus Jakarta Sans

## Prompt 3 migration guide
See [docs/prompt-3-migration.md](docs/prompt-3-migration.md) for the direct-service architecture, Dexie persistence, demo authentication/fault controls, local verification steps and production-boundary notes.

## Run locally
```bash
npm install
npm run dev
npm test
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
- `src/data.ts` — 45 Pakistani employee records, departments and sample requests
- `src/styles.css` — design system and responsive styling
- `src/server/` — middleware, domain services, repository interfaces/adapters, Dexie schema, job registry, auth and demo seed
- `src/shared/` — backend-safe types, schemas, permissions and shared engines
- `src/api/` — typed API client and TanStack Query client/hooks
- `docs/` — schema, ERD, OpenAPI and architecture
- `src/main.tsx` — application entry point
- `tailwind.config.ts` — Tailwind theme
- `.env.example` — optional direct-service latency and fault-simulation controls

## Included screens
- Dashboard: three workforce KPIs, payroll methods, attendance area chart, department headcount bars, pending request tabs, new joiners, payroll cost and turnover trends; employee role has a separate net-pay home
- People: 45-person searchable/filterable directory, responsive master-detail profiles, Profile / Employment / Documents / Bank / History tabs, salary breakdown, add/edit employee modal and visual CSV/Excel import dialog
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
- [x] Prompt 2 Phase 3 — Payroll calculation/preview/approval/lock, loans and advances, final settlements, salary slips, employee records and expiry tracking, computed reports/exports, self-service portal, system settings, audit/login history, notifications and JSON backup.

## Build automation
A GitHub Actions workflow at `.github/workflows/build.yml` installs dependencies and runs `npm run build` and `npm test` on pushes and pull requests to `main`. Run `npm test` locally for payroll and attendance formula regression tests. Phase 1 build: run #28. Phase 2 build: run #50 for commit `e83eacb9bb9c278a712add25883e69b1c06aa83e` (npm install ✓, npm run build ✓). Phase 3 implementation and build verification are tracked in [pull request #4](https://github.com/abidjfd-12/PayLime-Hr-Payroll/pull/4).

## Phase gate
Prompt 2 Phase 1, Phase 2 and Phase 3 are implemented in the existing app. Prompt 3 adds the browser-only layered demo backend; see `docs/phase-3-audit.md` for verified scope and remaining acceptance limitations. This remains a client-side demo prototype; localStorage and demo calculations are not production payroll processing, authentication or authorization.

## Phase 3 — payroll, records, reports and employee portal
- Payroll is calculated from persisted employee salary data using a transparent PKR engine. Gross includes prorated basic salary, house rent, medical, transport, other allowances, overtime, bonus, commission and arrears. Absence and unpaid leave use the configured basic-salary daily rate (basic / 30); half-days are half a daily rate; late minutes use the daily rate proportionally across an 8-hour shift. Deductions also include progressive annual demo tax slabs, configurable EOBI, provident fund, loan installments and advance recovery. Amounts are rounded to whole PKR.
- Working days are derived from the selected calendar month, configured weekly off-days and saved holidays. The preview derives attendance for the selected period: missing records on elapsed working days count as absent, weekly off-days and holidays are excluded, late time starts after the configured grace period, overtime is time after shift end, and work below the configured four-hour half-day threshold is half-day. Approved unpaid leave is separated from absence. Joiners and resignees are prorated using eligible working days in the period.
- A pay run follows Preview → Approve → Lock. Every employee must be approved before locking. Locked records are read-only; only Super Admin can unlock a run by entering a reason (minimum 8 characters). Unlocking records the reason in the audit log, reverses that period's loan repayments and resets employee approvals.
- Payroll register includes search, status tabs, employee master/detail, totals, payment method split and bank-transfer CSV / Excel register exports. Bank export is available only after lock.
- Salary slips are generated from locked payroll records and include itemised earnings/deductions and tax slab details. Browser print supports PDF save/preview; CSV detail export, WhatsApp share-link and email compose actions are available. An annual salary and tax certificate totals locked monthly earnings, tax, EOBI, provident fund and net pay for the selected employee and year. WhatsApp/email actions open the user's app; they do not send messages automatically.
- Loans and advances include principal, installment, outstanding balance and repayment history. Final settlement calculates illustrative pro-rata salary, leave encashment, outstanding loan reconciliation and notice-period shortfall, with a trackable exit clearance checklist.
- Employee records support documents/certificates, issue/expiry dates, timeline entries and upcoming-expiry reminders. The employee portal shows the signed-in employee's locked salary, leave/attendance, personal documents, announcements and employment history.
- Reports calculate payroll summary, attendance, leave, headcount, tax, loans/advances and overtime datasets from saved records, filtered by selected month and department; payroll totals use locked runs. Excel exports create real .xlsx files; PDF uses browser print.
- System tools include editable company/shift/tax/PF/EOBI settings, persisted in-app notification preferences, audit log, login history, JSON workspace backup and restore, employee workbook export, recruitment pipeline, asset assignment/return and expense claim approvals.
- Zustand stores persist in browser localStorage. This phase intentionally does not add a server, real payment transfer, official tax advice/calculation, real authentication, email delivery or server-side GPS verification. Pakistan tax slabs are editable demo assumptions and must be reviewed by a qualified payroll/tax professional before any real-world use.

## Phase 2 interaction notes
Employee create/edit/archive/reinstate/import/export, directory filters, leave application/approval, attendance correction review, check-in/out, shift rules and dashboard request approvals update persisted client-side Zustand stores. Archived employees can be filtered and reinstated. Payroll derives missing-day absence, late minutes, overtime, half-days and unpaid leave from saved attendance and leave data. Employee check-in requests browser geolocation and saves latitude, longitude, accuracy and GPS status with the attendance record; if permission is denied, times out or geolocation is unavailable, attendance still records with the explicit status “Location unavailable”. Browser geolocation requires a secure context (HTTPS or localhost) and user permission. It is a demo signal only, not server-verified GPS, geofencing or anti-spoofing. Responsive layouts are implemented for desktop, tablet and mobile; no backend or production data service is connected.

## Final UI completion pass
- Recruitment now has candidate creation, search, stage filters and editable pipeline stages.
- Audit log now has module filtering and activity history sample rows.
- Notifications now support All / Unread / Read views and mark-read actions.
- All modules page links directly to the implemented workspace areas.
- These are interactive local demo states backed by mock records; they do not persist to a server.

## Prototype limitations
- Role switcher changes navigation preview only; it is not authorization.
- Login and OTP are visual demonstrations, not real authentication.
- Payroll calculations use editable demo tax slabs and illustrative statutory assumptions; they are not certified Pakistan payroll/tax calculations.
- Bank CSV/Excel exports are generated locally but do not initiate payments. PDF uses browser print; WhatsApp and email open share/compose links but do not send messages automatically.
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


## Prompt 3 — backend demo layer (complete)
The existing UI and Prompt 2 client workflows are retained. A browser-only backend foundation has been added on the existing main branch:
- Direct browser service calls through typed API adapters; no HTTP transport or service worker is started. Domain services call repositories backed by Dexie IndexedDB.
- Dexie IndexedDB schema with versioned stores for the full HR/payroll table catalogue.
- Shared TypeScript types, Zod schemas, role permission matrix, and framework-free payroll, attendance and leave engines under `src/shared` (legacy `src/lib` imports remain compatible).
- Repository interfaces and Dexie CRUD adapter with pagination, filtering, soft-delete metadata, optimistic version checks, and an auth repository interface.
- Purpose-separated fake JWT access/refresh/2FA challenge tokens, revocable IndexedDB sessions, password hashing, login history, login rate limiting, configurable latency and failure injection.
- Seed generator for 45 Pakistani employee names, eight departments, five demo roles and login identities.
- TanStack Query client, direct service API adapters and a hidden `/api-docs` page.
- Schema, ERD, architecture and OpenAPI documentation under `docs/`, including the persistent demo session table.

Prompt 3 is complete: all three phase gates are implemented and verified on the existing `main` branch. This remains a browser-only mock server, not a production security boundary or real payroll processor.


- [x] **Phase 1 — Architecture, database, auth and security.** Five-version Dexie schema for all HR/payroll entities plus revocable sessions and normalized role foreign keys; shared TypeScript types, Zod schemas, permission matrix and framework-free payroll/attendance/leave engines; repository interfaces and Dexie adapters; service base and resource service; auth service/repository; distinct access, refresh and 2FA challenge tokens; password hashing; login history; refresh/logout/session revocation; rate limiting; latency/failure controls; reusable ordered middleware pipeline; row-scope authorization; optimistic concurrency; soft deletion; audit/notification repository; deterministic 45-employee Pakistani seed; OpenAPI viewer; Postgres-ready schema and ERD.
- [x] **Phase 2 — People, attendance and leave services.** Employee CRUD/import/export/exit and file workflows; department hierarchy and org chart; shift and holiday CRUD with validation; scoped attendance check-in/out, GPS validation, team queries, corrections and absent marking; leave policies, applications, approvals, unpaid leave, balance ledger, attendance integration and rollover jobs; direct service adapters, repository/service tests and authorization tests.
- [x] **Phase 3 — Payroll, finance, reports, system and UI migration.** Payroll preview, item approvals, run approval/locking, salary slips and annual tax certificates; versioned bank/cash payment method changes; PKR loans/advances and transactional repayments; final settlement with four-department clearance; expense claims; department-scoped monthly reports and exports; system settings, employee self-service profile requests, employee records, KPI scorecards, recruitment kanban, assets, announcements, notifications, audit/login history and validated backup/restore; existing Phase 3 screens connected to typed API and React Query.

Phase 1 verification: GitHub Actions [run #183](https://github.com/abidjfd-12/PayLime-Hr-Payroll/actions/runs/47291670430) passed `npm install`, `npm run build`, and `npm test` (7 test files, 46 tests passed) on commit `44ba48f91f3dc42f1eebdd2f67ba81f674f1253f`. Coverage includes access/refresh/2FA token separation, session revocation, password flows, login rate limiting, offline failure injection, request middleware ordering/error mapping, v3→v5 Dexie migration, 45-employee seed cardinality, permission rows, pagination, optimistic concurrency and soft deletion. This remains a browser mock backend and is not production authentication or authorization.

## Prompt 3 — Phase 2 implementation (complete)
People, Attendance and Leave service modules now include:
- Employee CRUD foundation, auto EMP identifiers, CNIC uniqueness, server validation, import row errors with atomic valid-row insertion, export, exit workflow and Blob-backed employee documents/photos.
- Department CRUD, parent/child hierarchy, org-chart tree, head assignment validation and delete protection while employees or child departments remain.
- Shift assignment seed, check-in/check-out, late/half-day/overtime calculations, GPS payloads, manual attendance reason, correction workflow, locked-month protection, monthly summary/heatmap and absent-marker job.
- Leave policies, working-day calculation, overlap and balance validation, pending/approve/reject/cancel workflow, transactional attendance and balance updates, append-only balance ledger, team availability, encashment calculation and idempotent year-rollover accrual/carry-forward job.
- Service and repository layers (including the scheduling repository adapter); service regression tests for people, attendance, leave, department and file workflows.

Phase 2 completion QA: added endpoint-level authorization tests; complete shift and holiday create/read/update/delete services with input validation, duplicate protection, optimistic concurrency and protection against deleting assigned shifts; manager attendance queries are filtered to the manager's department; check-in/out validates dates, times, GPS bounds and employee scope; absent marking honors each employee's assigned weekly-off days and refuses locked payroll months; paid and unpaid leave approvals/cancellations now correctly preserve balances; manager leave creation/cancellation is department-scoped. GitHub Actions [run #216](https://github.com/abidjfd-12/PayLime-Hr-Payroll/actions/runs/47296263500) passed `npm install`, `npm run build`, and `npm test` (12 test files, 61 tests passed) on commit `a2684bfb5d5746efceb90c982cb33f82a6d1a8cb`. Phase 3 is complete; see the Phase 3 completion QA below.

## Prompt 3 — Phase 3 implementation (browser demo backend)
- Payroll preview calculates monthly PKR pay from salary structures, attendance, approved leave, working days, holidays, overtime and active loan deductions. It supports idempotent preview creation, per-employee approvals, run approval, transactional locking, loan installment posting, salary slip generation, validated adjustments and versioned Bank/Cash payment-method updates. Super Admin unlock requires a reason and reverses the run's repayments and slips.
- Finance services cover loans and advances, final settlement calculations, loan recovery capped to payable amounts, HR/Finance/IT/Administration clearance, and employee/HR expense submission with Accountant/Super Admin review.
- Reports compute locked payroll, attendance, leave, headcount, tax, loans and overtime, enforce manager department scope, and support browser PDF/print plus backend-data Excel exports.
- System services cover PKR/workday/payroll settings, announcements, user-scoped notifications, audit history, role-scoped login history, employee self-service profile requests and HR review, employee records, KPI scorecards, recruitment candidates, asset assignment/return, and workspace backup/restore.
- The existing Payroll, Slips, Reports, Portal and System screens use the Phase 3 API and React Query. Recruitment is shown as a stage-based kanban; notifications and payroll payment methods persist through the API.
- Dexie schema v5 adds the payroll item compound index used by approvals, adjustments and payment-method updates. Backup export omits password hashes and sessions; restore preserves credentials already present in the same browser and revokes sessions. It cannot create credentials on a different browser.
- Demo boundary: storage remains browser IndexedDB behind direct in-process service calls. No real bank transfers, tax submissions, email/SMS delivery, production database or production authorization are connected.

Phase 3 automated verification: GitHub Actions [run #602](https://github.com/abidjfd-12/PayLime-Hr-Payroll/actions/runs/47611736338) passed `npm install`, `npm run build`, and `npm test` on commit `cbaa49286ed992069251b9190cff0bd49db7ad37` (21 test files, 121 tests passed). This includes the additional finance validation/audit, transactional settlement creation, employee exit, profile approval, asset assignment/return, and associated regression tests. Manual browser acceptance remains a separate outstanding check; see `docs/phase-3-audit.md`.


## Prompt 3 — Additional hardening
- Finance mutations now use Zod input schemas and write audit/notification entries; settlement creation writes the settlement and four clearance rows in one Dexie transaction.
- Employee exit and employee-record creation now commit together and write an audit/notification entry.
- Profile-request approval applies the employee fields and closes the request in one transaction; asset assignment and return update the asset and assignment ledger atomically.
- Regression tests cover invalid finance payloads, audit/notification writes, settlement rollback, employee exit version conflicts, profile approval rollback, and asset assignment/return.
- Demo-only limitation: browser interaction testing is not claimed as complete. Prompt 3 acceptance limitations are tracked in `docs/phase-3-audit.md`.


### Phase 1 follow-up verification
- The login screen now completes the demo API login before entering the application, sends OTP verification to the API, and requests password-reset tokens through the API. Reset tokens are surfaced in the existing demo toast; no email is sent.
- Failed-login lockout is now tracked per normalized account email: five failed password attempts lock that account for 60 seconds; a successful login clears its failure counter. The lockout behavior has focused unit tests.
- Existing Dexie schema, repositories, services, shared permission/schema layer, seeded 45-employee dataset, and QueryClient were retained. No visual design changes were made.
- CI for the auth/lockout implementation passed npm install, npm run build, and npm test on commit ef7078391e22e64181e8738638a50163a1dfee03 before the dedicated lockout test file was added. The follow-up test commit is d5e679a5ffbe45a84dce39aab0624014edf6156d; its CI result is tracked separately.
- Architecture follow-up: the legacy MSW worker, HTTP fetch transport and route handlers have been removed. Phase 2 and Phase 3 API adapters now call domain services directly; TanStack Query is the source of truth for Phase 3 data. See [docs/phase-3-audit.md](docs/phase-3-audit.md). Latest verification: [GitHub Actions run #548](https://github.com/abidjfd-12/PayLime-Hr-Payroll/actions/runs/47527113359) passed on commit 0d9026e (19 test files, 110 tests).


Phase 1 audit: see [docs/phase-1-audit.md](docs/phase-1-audit.md) for the verified scope. The direct-service architecture migration is documented in the Phase 3 audit.


## Prompt 3 — Phase 2
People, Departments/Designations, Attendance and Leave are API/service/repository-backed. The specified screens now use TanStack Query for server state and mutations. See [docs/phase-2-audit.md](docs/phase-2-audit.md) for implemented workflows and test coverage. Its former transport carryover was resolved in Phase 3.
