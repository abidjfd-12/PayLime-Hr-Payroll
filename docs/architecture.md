# Backend architecture

```mermaid
flowchart TD
UI[React UI] --> Q[TanStack Query hooks]
Q --> A[Feature API adapters]
A --> S[Domain services]
S --> R[Repository interfaces and adapters]
R --> D[Dexie IndexedDB]
S --> SH[Shared schemas, permissions and calculation engines]
Auth[Auth state and demo session] --> A
```

## Direct service execution
- The browser calls domain services in-process. No HTTP request, fetch transport, service worker or MSW handler is started.
- src/api/phase2.ts and src/api/phase3.ts are typed feature adapters. They preserve the feature-level API contract while invoking People, Department, Attendance, Leave, Scheduling, Payroll, Finance, Reports and System services directly.
- src/api/client.ts is a compatibility facade for authentication and generic resource operations. It dispatches directly to auth and resource services; it does not send network requests.
- Domain services own validation, permission checks, role/row scoping, workflow rules and transaction boundaries. Repository adapters are the only layer that accesses Dexie IndexedDB.
- TanStack Query is the source of truth for asynchronous domain data and mutations. Zustand remains for authentication/session presentation and local UI state or legacy shared caches, not as a mirror of Phase 3 payroll, finance, reports, portal or system records.
- The app seeds the local Dexie database before React mounts. The Backend Health screen checks the active database, schema version and table record counts.

## Phase 3 domain services
- Payroll: PayrollService calculates month previews from salary structures, working days, holidays, attendance, approved unpaid leave and active loan deductions. PayrollRepository transactionally creates runs, records employee approvals, locks approved runs, posts loan repayments and generates salary slips. Unlock is Super Admin-only, requires a reason, reverses the run's loan installments and removes its generated slips.
- Finance: FinanceService manages loans/advances, transactional manual repayment ledger entries, final settlement calculations and clearance, and expense claims. Settlement approval requires every clearance item to be cleared. HR can update only the HR clearance item; finance approvers can complete the remaining checklist.
- Reports: ReportsService computes payroll (locked runs only), attendance, leave, headcount, tax, loans and overtime reports for a month and optional department. Manager queries are restricted to their own department.
- System: SystemService manages workspace settings, user-scoped notifications, audit history, announcements, employee self-service profile requests, employee records, KPI scorecards, recruitment candidates and asset assignment. Employee and manager reads are row/department scoped.
- Backup: the Super Admin-only workspace export includes all demo tables and serializes file blobs, but omits password hashes and live sessions. Restore validates the full table set, row IDs, duplicate IDs and blob payloads; it preserves credentials already present in that browser and revokes all sessions. A backup cannot provision new login credentials on another browser.
- UI: Payroll, Slips, Reports, Portal and System consume TanStack Query results directly. Mutations invalidate the affected domain queries; they do not copy Phase 3 records into Zustand stores. Recruitment uses a stage-based kanban; profile changes go through HR review; notification read state, employee records and KPI scorecards persist through direct services.
- Demo boundary: all persistence remains in browser IndexedDB through Dexie. Bank exports are files only, PDF is browser print, and there are no real bank transfers, tax submissions, email/SMS deliveries or production server authorization.

## API contract reference
docs/openapi.yaml is retained as a historical route/data contract for integrations; it is not a running HTTP server and no endpoint is exposed by this browser-only app.
