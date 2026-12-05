# PayLime HR & Payroll — Prompt 3 Phase 3 audit

**Status: COMPLETE — APPROVED**

Repository: abidjfd-12/PayLime-Hr-Payroll  
Branch: main  
Verified repository snapshot: ffff7aabaff3dcf3a5e74a6f5a3c1958d919b90d  
GitHub Actions: run #573 — SUCCESS (npm install, build, and test all passed)

## Delivered scope

### Payroll
- Direct-service payroll run listing, monthly preview and salary calculation.
- Per-employee approval, run approval, lock/unlock workflow and unlock reason.
- Versioned adjustments and Bank/Cash payment method changes.
- Locking posts loan instalments and generates salary slips; unlocking reverses the generated repayments/slips.
- Payroll screens derive displayed runs and items from TanStack Query data, not Zustand payroll stores.

### Finance
- Loan and advance creation/update, outstanding balances and repayment history.
- Manual repayments now persist transactionally to the loan balance and loan-installment ledger; overpayments and invalid amounts are rejected.
- Final settlement calculation and approval, with clearance items included in settlement reads.
- Settlement approval remains blocked until all required clearance items are complete.
- Expense submission and Accountant/Super Admin review.
- Finance screens use query-backed service results and invalidate affected queries after mutations.

### Reports and employee portal
- Payroll, attendance, leave, headcount, tax, loans and overtime reports.
- Payroll reporting uses locked runs only; Manager reports are department-scoped.
- Employee portal reads salary slips, attendance, leave requests/balances, employee records and announcements from direct service queries.
- Profile changes are submitted for HR review.

### System administration
- Workspace/company/payroll/attendance settings.
- Notifications and read state, audit history, login history and sessions.
- Announcements, employee records, KPI scorecards, recruitment candidates and asset assignment/return.
- Super Admin backup/restore with validation and session revocation.
- Added Settings → Backend Health, showing Dexie availability, schema version, table record counts and last check time.

## Architecture requirement closed
- Removed the MSW worker, route handlers and MSW dependency.
- Removed HTTP fetch transport and mock-worker startup scripts.
- App startup now seeds Dexie directly before React mounts.
- Phase 2 and Phase 3 adapters call People, Department, Attendance, Leave, Scheduling, Payroll, Finance, Reports and System domain services directly.
- Generic resource/auth compatibility calls dispatch directly to services; no HTTP request or service worker is used.
- The direct auth facade enforces normalized-email lockout after five failed attempts, validates signed demo access tokens against persisted sessions, automatically refreshes expired access tokens, and retains sessions on transient refresh errors.
- Direct service requests apply the configured latency simulation and optional injected failure/offline modes.
- TanStack Query is the source of truth for Phase 3 domain data. Zustand is no longer used as a mirror for Payroll, Slips, Reports, Portal or System records.

## Verification

GitHub Actions run #581 on commit ce28e4b6de5dfd17dc8fe389fa8578e518d0946a passed:
- npm install
- npm run build
- npm test
- 20 test files passed
- 116 tests passed

Coverage includes direct-service integration (no fetch transport), employee row scoping, leave creation/approval, automatic access-token refresh, persisted session revocation, direct API login lockout and two-factor verification, report queries, backend health, transactional loan repayments, settlement clearance, locked-run reporting and Manager department scoping.

## Demo boundary
PayLime still persists to browser IndexedDB (Dexie). This is not a production-hosted backend or production authentication boundary. It does not execute bank transfers, tax submissions, or real email/SMS delivery. No Phase 4 work was started.


## Post-audit hardening — missing role scope fails closed

A strict review of the role-scoped read paths found that a Manager actor without a department assignment could receive unfiltered reports, and could potentially read unassigned employee records/KPIs. An Employee actor without a linked employee profile could also match expense rows with a missing employeeId. These were corrected on the existing main branch:
- ReportsService rejects Manager report requests without a department assignment (403 DEPARTMENT_SCOPE_REQUIRED).
- SystemService rejects Manager employee-record and KPI reads without a department assignment.
- FinanceService rejects Employee expense reads when no employee profile is linked (403 ROW_SCOPE_DENIED).
- Regression tests were added for all three fail-closed cases.

The six implementation/test file commits are on main. GitHub Actions run #581 passed on commit `ce28e4b6de5dfd17dc8fe389fa8578e518d0946a`: npm install, production build, and all 116 tests passed across 20 test files. The new regression cases passed. Manual browser interaction testing has not been executed through this GitHub-only workflow; automated service and integration tests remain the available verification path.
