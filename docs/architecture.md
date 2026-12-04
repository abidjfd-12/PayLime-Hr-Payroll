# Backend architecture
```mermaid
flowchart TD
UI[React UI]-->Q[TanStack Query hooks]-->C[API client]-->M[MSW handlers]-->S[Services]-->R[Repository interfaces]-->D[Dexie IndexedDB]
S-->SH[Shared schemas, permissions and engines]
```
Only repository adapters access IndexedDB. MSW and fake JWT operate in the browser and are demo-only, not a production security boundary.
## Request pipeline
The reusable createApiPipeline composes middleware in this order:
requestId → latency/failure injection → rateLimit → auth → authorize → validate → handler → audit → errorMapper.
MSW route handlers keep transport parsing and response shaping separate from service rules and repository data access. The browser worker is started before React mounts; tests use MSW's Node server and fake IndexedDB.

## Phase 3 domain services
- Payroll: `PayrollService` calculates month previews from salary structures, working days, holidays, attendance, approved unpaid leave and active loan deductions. `PayrollRepository` transactionally creates runs, records employee approvals, locks approved runs, posts loan repayments and generates salary slips. Unlock is Super Admin-only, requires a reason, reverses the run's loan installments and removes its generated slips.
- Finance: `FinanceService` manages loans/advances, final settlement calculations and clearance, and expense claims. Settlement approval is transactional and requires every clearance item to be cleared. HR can update only the HR clearance item; finance approvers can complete the remaining checklist.
- Reports: `ReportsService` computes payroll (locked runs only), attendance, leave, headcount, tax, loans and overtime reports for a month and optional department. Manager queries are restricted to their own department.
- System: `SystemService` manages workspace settings, user-scoped notifications, audit history, announcements, employee self-service profile requests, employee records, KPI scorecards, recruitment candidates and asset assignment. Employee and manager reads are row/department scoped.
- Backup: the Super Admin-only workspace export includes all demo tables and serializes file blobs, but omits password hashes and live sessions. Restore validates the full table set, row IDs, duplicate IDs and blob payloads; it preserves credentials already present in that browser and revokes all sessions. A backup cannot provision new login credentials on another browser.
- UI: the existing Payroll, Slips, Reports, Portal and System screens use the typed Phase 3 API and TanStack Query hooks. Recruitment uses a stage-based kanban; profile changes go through HR review; notification read state, employee records and KPI scorecards persist through the API.
- Demo boundary: all persistence remains in browser IndexedDB via MSW. Bank exports are files only, PDF is browser print, and there are no real bank transfers, tax submissions, email/SMS deliveries or production server authorization.
