# Prompt 3 — Phase 1 audit

Status: **PARTIAL — architecture gate remains open**

## Verified in the existing repository
- The existing application and design system were preserved.
- Dexie database versions 1–5 contain the requested core HR/payroll tables plus the role, file, session and later-phase tables already used by the app.
- Repository interfaces and Dexie adapters provide CRUD, pagination, filtering, sorting, optimistic version checks and soft deletion.
- Shared Zod schemas and the role permission matrix exist; the deterministic seed generator creates 45 Pakistani employee records and the requested demo data.
- The TanStack Query provider/client is installed and mounted.
- Auth services implement password hashing, demo access/refresh/challenge tokens, session persistence/revocation, password reset/change, current-user lookup and login history.
- Auth screens now call typed auth API functions through TanStack Query mutations for login, 2FA verification and forgot-password; auth endpoints validate login, OTP, refresh, reset and change-password inputs with Zod.
- Login failure lockout is keyed by normalized email: five failed password attempts cause a 60-second lock. Successful login clears the counter. Unit tests cover lockout and reset behavior.
- GitHub Actions build and test jobs passed on the schema/auth endpoint changes before the final 2FA local challenge-state adjustment. The final adjustment's CI run must be checked before approval.

## Outstanding Phase 1 requirement
The existing app already had Phase 2/3 screens wired to MSW and fetch. The requested architecture explicitly prohibits MSW and HTTP and requires API functions to call services directly. This repository still uses the MSW/fetch transport for its existing non-auth endpoints. Removing it safely requires migrating those existing endpoints and screens to direct service calls; deleting or bypassing MSW now would break existing People, Attendance, Leave, Payroll, Reports and System workflows. The current Phase 1 work deliberately preserves those workflows and migrates auth only. Therefore Phase 1 must not be represented as fully complete until the transport architecture is reconciled.

## Verification
- Build/test workflow: https://github.com/abidjfd-12/PayLime-Hr-Payroll/actions
- Dedicated lockout tests: src/server/middleware/pipeline.test.ts
- Auth UI: src/features/auth/AuthPage.tsx
- Typed auth functions/hooks: src/api/auth.ts and src/api/hooks/auth.ts
