# PayLime — HR & Payroll Management System

[![Build](https://github.com/abidjfd-12/PayLime-Hr-Payroll/actions/workflows/build.yml/badge.svg)](https://github.com/abidjfd-12/PayLime-Hr-Payroll/actions/workflows/build.yml)
[![License: Not licensed](https://img.shields.io/badge/license-not%20specified-lightgrey.svg)](#project-status)

PayLime is a Pakistan-focused HR and payroll **demo application**. It brings common workforce workflows into one responsive interface, with Pakistani employee sample data and PKR-based payroll examples.

> **Important:** PayLime is a browser-based demonstration, not a production HR/payroll service. Its data is stored locally in the browser using IndexedDB. Authentication, roles, tokens and payroll calculations are demo implementations. Do not enter real employee, CNIC, bank, salary or other sensitive information.

## Project status

- Existing application UI and core workflows are implemented.
- The demo backend runs in the browser through domain services and Dexie/IndexedDB; it is not a hosted API or shared database.
- Automated build and test checks run through GitHub Actions on pushes and pull requests targeting `main`.
- Production authentication, server-side authorization, shared persistence, bank transfers and statutory tax filing are **not** provided.

See the [Phase 1 audit](docs/phase-1-audit.md), [Phase 2 audit](docs/phase-2-audit.md), [Phase 3 audit](docs/phase-3-audit.md) and [demo backend migration guide](docs/prompt-3-migration.md) for implementation details and known acceptance gaps.

## Features

| Area | Included demo workflows |
|---|---|
| Dashboard | Workforce KPIs, attendance and payroll summaries, department charts |
| People | Employee directory, profiles, create/edit, archive/reinstate, import/export |
| Departments | Department hierarchy, designations and organisation chart |
| Attendance | Attendance register, check-in/out, corrections, shifts and holidays |
| Leave | Leave balances, applications, approvals and team availability |
| Payroll | Monthly preview, employee adjustments, approvals, locking, loans and settlements |
| Salary slips | Payslip views, salary/tax summaries and browser print |
| Reports | Payroll, attendance, leave, headcount and related exports |
| Employee portal | Employee-specific pay, leave, records and announcements |
| System | Settings, audit history, notifications, backup/restore, recruitment, assets and expenses |

All workflows operate on demo data in the current browser. Exporting a bank file does not transfer money; print/share actions do not send messages automatically.

## Technology

- React, TypeScript and Vite
- React Router
- TanStack Query
- Dexie (IndexedDB) and Zustand
- Zod and React Hook Form
- Recharts and lucide-react
- Vitest and fake-indexeddb

## Run locally

**Requirements:** Node.js 22 or a compatible current LTS release, plus npm.

```bash
git clone https://github.com/abidjfd-12/PayLime-Hr-Payroll.git
cd PayLime-Hr-Payroll
npm install
npm run dev
```

Vite prints the local development URL in the terminal.

### Verify before submitting changes

```bash
npm test
npm run build
```

To preview the production build locally:

```bash
npm run preview
```

The production files are generated in `dist/`.

## Demo access

The following seeded accounts are intended only for trying the public demo. The password is `demo1234` for each account.

| Demo role | Email |
|---|---|
| Super Admin | `admin@paylime.pk` |
| HR | `hr@paylime.pk` |
| Manager | `manager@paylime.pk` |
| Accountant | `accounts@paylime.pk` |
| Employee | `employee@paylime.pk` |

If the optional demo two-factor flow is enabled, its sample code is `123456`. These are public demo credentials, not private accounts.

## Architecture overview

The current runtime is intentionally browser-only:

```text
React screens
    |
    v
Typed API adapters (src/api)
    |
    v
Domain services (src/server/services)
    |
    v
Repository interfaces and Dexie adapters
    |
    v
IndexedDB in the user's browser
```

- `src/App.tsx`, `src/Phase2.tsx`, `src/Phase3.tsx` — application routes and feature screens.
- `src/features/` and `src/components/` — feature modules and reusable UI.
- `src/api/` — typed service adapters and query hooks.
- `src/server/` — demo services, repositories, middleware, auth and seed data.
- `src/shared/` — shared types, schemas, permissions and calculation logic.
- `src/data/` — sample data.
- `docs/` — architecture, schema and phase audit documents.

For more detail, read [docs/prompt-3-migration.md](docs/prompt-3-migration.md).

## Configuration

Copy `.env.example` to `.env` only if you need to change the optional demo fault controls. No remote API URL or production secret is required.

| Variable | Purpose |
|---|---|
| `VITE_MOCK_LATENCY_MIN` | Minimum simulated service delay in milliseconds |
| `VITE_MOCK_LATENCY_MAX` | Maximum simulated service delay in milliseconds |
| `VITE_MOCK_FAILURES` | Enable occasional simulated service failures |
| `VITE_MOCK_OFFLINE` | Force the demo service layer into an offline state |

Do not put secrets in `VITE_*` variables: Vite exposes them to browser code.

## Deploy a demo build to Cloudflare Pages

1. Run `npm install` and `npm run build`.
2. Confirm the `dist/` folder was generated.
3. Deploy the contents of `dist/` to a Cloudflare Pages project using the direct-upload workflow.
4. Open the deployed URL and test the demo flows in the target browsers.

The repository includes `public/_redirects` for single-page-app route fallback. A successful static deployment does not turn the browser demo into a production backend.

## Contributing

Please read [CONTRIBUTING.md](CONTRIBUTING.md) before opening a pull request. Bug reports and feature proposals can be submitted through the repository's issue templates.

## Security and privacy

Read [SECURITY.md](SECURITY.md). Because this is a public demo with browser-side storage and demo credentials, never use it for real employee or payroll records.

## Project status and licensing

This repository currently has no license file. Unless a license is added by the project owner, no permission to reuse, distribute or modify this code should be assumed. See GitHub's [licensing guidance](https://docs.github.com/en/repositories/managing-your-repositorys-settings-and-features/customizing-your-repository/licensing-a-repository).

---

Built as a portfolio/demo project. For verified scope and limitations, use the audit documents linked above rather than treating a feature checklist as production-readiness approval.
