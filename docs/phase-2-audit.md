# Prompt 3 — Phase 2 audit

Status: **Phase 2 feature scope complete; CI verified**

## People
- Employee list, detail, create, update, archive, reinstate, exit, import and export use the existing People API/service/repository path.
- Employee IDs are generated as EMP-0001-style identifiers; CNIC duplicates return 409; CNIC, phone and employee fields are Zod-validated.
- Bulk import validates every row, reports row/field errors and writes valid rows in a Dexie transaction.
- Employee document/photo uploads are stored as Blob-backed IndexedDB file records. A scoped employee-document listing endpoint and TanStack Query hooks now drive the Documents tab.
- Probation date calculation and manager department scoping are retained in the service layer.

## Departments and designations
- Department create/update/list and org-chart tree are API-backed.
- Department/designation lists are read through TanStack Query. Department and designation mutations invalidate their query keys.
- Department deletion is blocked while active employees remain assigned.
- Designations use the existing generic resource API and departments permission module.

## Attendance
- Attendance, correction and shift data are read through TanStack Query; check-in/out, manual entry, correction request/review and attendance-rule updates use TanStack Query mutations.
- Check-in/out validate date/time, reject duplicate punches, enforce employee/manager scope and reject changes to locked payroll months with 409.
- GPS coordinates and accuracy are validated. Manual entry requires a reason. Correction requests validate fields and reason; correction approval is transactional and blocked for locked periods.
- Existing shared attendance engine remains responsible for late, half-day, absent, overtime, holiday and weekly-off calculations.
- Shift CRUD remains in the scheduling service/repository. Shift assignment now has a validated schema, transactional repository operation and API endpoints (GET/POST /shift-assignments).
- Settings > Working days & shifts now includes an HR/Super Admin-only Run daily job action. It calls the absent-marker endpoint; holidays, weekly offs, approved leave and existing records are skipped.

## Leave
- Leave request, balance, ledger and team-availability data are query-backed. Create, approve, reject and policy updates use TanStack Query mutations.
- Validation covers leave type, date range, overlap, available balance and maximum consecutive days.
- Approval/cancellation remain atomic across requests, balances, ledger and attendance. Approval creates On Leave attendance and stores previous attendance for rollback.
- Working-day calculation and approval now read configured weekly-off days from the attendance settings, and holidays are excluded.

## Tests and verification
- Added service tests for employee create/duplicate CNIC/invalid phone-CNIC/import row errors/manager scope; department create/duplicate/delete protection; attendance check-in duplicate/locked month/manual reason/correction transaction; leave create/approve/overlap/locked month/configured weekly offs; and shift create/assignment/permission.
- Final GitHub Actions run #489 passed npm install, npm run build and npm test after the final code changes. Vitest reported 21 test files and 118 passing tests (0 failures).
- Verified commit: 646bf22a9f72e233237e19c7ee3a04cbc2ad26cb. CI run #489: https://github.com/abidjfd-12/PayLime-Hr-Payroll/actions/runs/47517781720

## Architecture carryover from Phase 1
The existing application still uses its pre-existing MSW + fetch transport for the API routes. The original Prompt 3 architecture says no MSW and no HTTP, but Phase 1's audit recorded that transport conversion as an unresolved foundation gap. Phase 2 preserved the working endpoints and migrated the specified screens to TanStack Query rather than deleting the transport and breaking other screens. This remains a global Prompt 3 architecture gap and is not claimed as completed by this Phase 2 audit.
