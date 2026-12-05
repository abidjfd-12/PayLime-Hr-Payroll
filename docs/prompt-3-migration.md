# Prompt 3 — demo backend migration guide

## Runtime architecture

PayLime Prompt 3 is a browser-only backend simulation. React feature screens call typed adapters in `src/api`; adapters call domain services in `src/server/services`; services validate input, enforce permissions and workflow rules, then use repository interfaces and Dexie adapters in `src/server/repositories`. Dexie stores records in the browser's IndexedDB database.

There is no running Express/Node server, HTTP API, MSW worker, service worker, or remote database in this prompt. `docs/openapi.yaml` is retained as a historical integration contract only.

## Data and state

- `seedDemoData()` initializes deterministic Pakistani demo records before React mounts.
- Dexie is the persisted source for domain records. The browser must support IndexedDB.
- TanStack Query is the read/mutation cache for asynchronous domain data.
- Zustand remains for authentication presentation and local UI state; it must not become a second source of truth for backend domain records.
- Repository operations provide paging/filtering/sorting, soft deletion, optimistic version checks, and Dexie transactions where workflows span multiple records.

## Authentication simulation

Seeded demo accounts use the password `demo1234`. Demo access, refresh and 2FA challenge tokens are local simulation tokens, not cryptographically secure production JWTs. The direct API facade validates active sessions, refreshes expired access tokens where possible, records login history and applies a temporary per-email lock after five failed sign-in attempts. The demo 2FA code is `123456`.

Password reset tokens are shown in the UI/toast rather than emailed. No real email, SMS, identity provider or production session security is connected.

## Demo fault controls

Optional Vite environment variables are documented in `.env.example`:

- `VITE_MOCK_LATENCY_MIN` and `VITE_MOCK_LATENCY_MAX` simulate service latency in milliseconds.
- `VITE_MOCK_FAILURES=true` enables occasional simulated service failures.
- `VITE_MOCK_OFFLINE=true` forces the demo service layer into an offline error state.

These controls affect the in-process service facade; they do not enable HTTP or MSW.

## Verify locally

```bash
npm install
npm run build
npm test
npm run dev
```

Use the seeded demo accounts shown in the sign-in screen. Browser storage is local to each browser profile. Clearing site data removes the local IndexedDB demo database.

## Production boundary and Prompt 6 hand-off

This implementation is for demonstration and workflow validation only. It does not provide production-grade token signing, server-side authorization, multi-user shared persistence, bank transfers, statutory tax filing, or outbound email/SMS. Do not store real employee CNIC, bank, salary or other sensitive payroll data in this demo. Prompt 6 is the later integration stage for a real backend/database and must replace the local demo security and persistence boundaries.
