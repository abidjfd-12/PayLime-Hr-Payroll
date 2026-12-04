# PayLime browser DB schema — Postgres migration contract
All business tables carry `id text primary key`, `version integer not null default 1`, `created_at timestamptz not null`, `updated_at timestamptz not null`, `created_by text`, `updated_by text`, and nullable `deleted_at timestamptz`. IDs referenced by other rows are foreign-key candidates. Money uses integer PKR; dates use date; instants use timestamptz; structured payloads use jsonb. Dexie uses camelCase keys; convert them to the snake_case names below in Prompt 6.

Dexie schema version 5 adds the compound `[payrollRunId+employeeId]` index on `payroll_items`, used by payroll approvals, adjustments and payment-method updates. The relational contract enforces the corresponding unique `(payroll_run_id, employee_id)` pair.

| Table | Domain columns and SQL types | Relations / constraints |
|---|---|---|
| users | name text, email citext, password_hash text, role_id text, employee_id text, department_id text, active boolean, two_factor_enabled boolean | email unique; role_id → roles; employee_id → employees |
| sessions | user_id text, expires_at timestamptz, revoked_at timestamptz | user_id → users; active session index(user_id,expires_at) |
| roles | name text, description text | name unique |
| role_permissions | role_id text, module text, action text | role_id → roles; unique(role_id,module,action) |
| employees | employee_code text, name text, email citext, phone text, cnic char(15), department_id text, designation_id text, manager_id text, status text, join_date date, exit_date date | employee_code and cnic unique; department/designation/manager FKs |
| employee_documents | employee_id text, file_id text, kind text, issue_date date, expiry_date date | employee_id → employees; file_id → files |
| employee_bank_accounts | employee_id text, bank_name text, account_title text, iban text, is_primary boolean | employee_id → employees; IBAN format check |
| departments | name text, parent_id text, head_employee_id text | parent_id → departments; head_employee_id → employees |
| designations | name text, department_id text, level integer | department_id → departments |
| shifts | name text, start_time time, end_time time, grace_minutes integer, half_day_hours numeric | grace_minutes ≥ 0 |
| shift_assignments | employee_id text, shift_id text, effective_date date, end_date date | employee_id → employees; shift_id → shifts |
| attendance_records | employee_id text, date date, status text, check_in timestamptz, check_out timestamptz, late_minutes integer, overtime_minutes integer, gps_payload jsonb, source text | employee_id → employees; unique(employee_id,date) |
| attendance_corrections | employee_id text, attendance_record_id text, reason text, requested_values jsonb, status text, reviewer_id text, reviewed_at timestamptz | FKs to employees, attendance_records and users |
| holidays | date date, name text, scope text | unique(date,scope) |
| leave_types | name text, paid boolean, annual_allowance numeric | name unique |
| leave_policies | leave_type_id text, accrual_rate numeric, carry_forward_limit numeric, max_consecutive_days integer | leave_type_id → leave_types |
| leave_balances | employee_id text, leave_type_id text, opening numeric, accrued numeric, used numeric, adjusted numeric | employee/type FKs; unique(employee_id,leave_type_id) |
| leave_balance_ledger | employee_id text, leave_type_id text, amount numeric, kind text, reference_id text | employee/type FKs; append-only balance changes |
| leave_requests | employee_id text, leave_type_id text, start_date date, end_date date, days numeric, reason text, status text, reviewer_id text, comments text | FKs to employees, leave_types, users |
| salary_structures | employee_id text, basic integer, house_rent integer, medical integer, transport integer, other_allowances integer, effective_from date | employee_id → employees |
| salary_revisions | employee_id text, salary_structure_id text, effective_date date, reason text, change_payload jsonb | employee/structure FKs |
| payroll_runs | period text, status text, approved_by text, locked_at timestamptz, idempotency_key text | period unique |
| payroll_items | payroll_run_id text, employee_id text, earnings_json jsonb, deductions_json jsonb, gross integer, deductions integer, net integer, status text | run/employee FKs; unique(run_id,employee_id) |
| payroll_adjustments | payroll_run_id text, employee_id text, kind text, amount integer, reason text | run/employee FKs |
| loans | employee_id text, principal integer, outstanding integer, installment_amount integer, status text, start_date date | employee FK |
| loan_installments | loan_id text, payroll_run_id text, amount integer, paid_at timestamptz | loan/run FKs |
| final_settlements | employee_id text, pending_salary integer, leave_encashment integer, loan_recovery integer, notice_shortfall integer, status text, approved_by text | employee FK |
| salary_slips | employee_id text, payroll_run_id text, file_id text, gross integer, deductions integer, net integer | employee/run/file FKs; unique(employee_id,payroll_run_id) |
| employee_records | employee_id text, type text, effective_date date, reason text, details_json jsonb | employee FK |
| clearance_items | settlement_id text, department text, status text, notes text | settlement_id → final_settlements |
| notifications | recipient_user_id text, title text, body text, module text, read_at timestamptz | recipient_user_id → users |
| audit_logs | actor_id text, role text, action text, module text, entity text, entity_id text, before_json jsonb, after_json jsonb, ip inet, timestamp timestamptz | actor_id → users |
| login_history | user_id text, email citext, at timestamptz, ip inet, result text | user_id → users |
| settings | key text, value_json jsonb, expires_at timestamptz | key unique |
| announcements | title text, body text, status text, published_at timestamptz | indexed by status/published_at |
| profile_update_requests | employee_id text, requested_json jsonb, status text, reviewed_by text | employee/user FKs |
| recruitment_candidates | name text, email citext, phone text, stage text, applied_for text | email indexed |
| kpis | employee_id text, period text, metric text, target numeric, actual numeric | employee FK |
| assets | asset_tag text, name text, category text, status text | asset_tag unique |
| asset_assignments | asset_id text, employee_id text, assigned_at timestamptz, returned_at timestamptz | asset/employee FKs |
| expense_claims | employee_id text, amount integer, category text, receipt_file_id text, status text | employee/file FKs |
| files | owner_id text, kind text, filename text, mime_type text, size bigint, blob bytea | owner_id → users or employees |

## Entity relationship diagram
```mermaid
erDiagram
 users }o--|| roles : role_id\n users ||--o{ sessions : user_id
 roles ||--o{ role_permissions : role_id
 users }o--o| employees : employee_id
 departments ||--o{ employees : department_id
 departments ||--o{ departments : parent_id
 designations ||--o{ employees : designation_id
 employees ||--o{ attendance_records : employee_id
 employees ||--o{ attendance_corrections : employee_id
 employees ||--o{ leave_requests : employee_id
 leave_types ||--o{ leave_requests : leave_type_id
 employees ||--o{ leave_balances : employee_id
 employees ||--o{ salary_structures : employee_id
 payroll_runs ||--o{ payroll_items : payroll_run_id
 employees ||--o{ payroll_items : employee_id
 payroll_runs ||--o{ payroll_adjustments : payroll_run_id
 employees ||--o{ loans : employee_id
 loans ||--o{ loan_installments : loan_id
 employees ||--o{ final_settlements : employee_id
 final_settlements ||--o{ clearance_items : settlement_id
 employees ||--o{ salary_slips : employee_id
 employees ||--o{ employee_records : employee_id
 employees ||--o{ employee_documents : employee_id
 files ||--o{ employee_documents : file_id
 users ||--o{ notifications : recipient_user_id
 users ||--o{ audit_logs : actor_id
```

Dexie does not enforce foreign keys or SQL constraints. Services validate references now; Prompt 6 migrations must add actual FK, unique and check constraints. Soft-deleted rows remain in storage and are excluded from normal repository queries.
