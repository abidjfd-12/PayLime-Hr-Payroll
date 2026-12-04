# Postgres-ready schema
All tables use id, version, created_at, updated_at, created_by, updated_by and deleted_at unless noted. Monetary values are integer PKR; foreign keys use *_id. Tables: users, roles, role_permissions, employees, employee_documents, employee_bank_accounts, departments, designations, shifts, shift_assignments, attendance_records, attendance_corrections, holidays, leave_types, leave_policies, leave_balances, leave_requests, salary_structures, salary_revisions, payroll_runs, payroll_items, payroll_adjustments, loans, loan_installments, final_settlements, salary_slips, employee_records, clearance_items, notifications, audit_logs, login_history, settings, announcements, profile_update_requests, recruitment_candidates, kpis, assets, asset_assignments, expense_claims, files.

```mermaid
erDiagram
users }o--|| roles : role_id
employees }o--|| departments : department_id
employees ||--o{ attendance_records : employee_id
employees ||--o{ leave_requests : employee_id
leave_types ||--o{ leave_requests : leave_type_id
payroll_runs ||--o{ payroll_items : payroll_run_id
employees ||--o{ payroll_items : employee_id
employees ||--o{ loans : employee_id
loans ||--o{ loan_installments : loan_id
roles ||--o{ role_permissions : role_id
```
Dexie does not enforce foreign keys; validate relationships in services before migration to SQL constraints.