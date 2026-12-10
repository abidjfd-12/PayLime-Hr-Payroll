# Contributing to PayLime

Thank you for helping improve PayLime. This repository is a browser-based HR/payroll demo, so contributions should preserve that boundary and avoid presenting demo behavior as production security or payroll compliance.

## Before you start

1. Check the existing [issues](https://github.com/abidjfd-12/PayLime-Hr-Payroll/issues) to avoid duplicating work.
2. For a substantial change, open an issue first and describe the problem and proposed approach.
3. Work on a focused branch rather than committing directly to `main`.

## Development setup

- Use Node.js 22 or a compatible current LTS release.
- Install dependencies with `npm install`.
- Start the app with `npm run dev`.

## Quality checks

Before opening a pull request, run:

```bash
npm test
npm run build
```

Include or update tests when changing calculations, validation, permissions, persistence, or workflow behavior. For UI changes, describe the affected screen sizes and include screenshots when practical.

## Pull request guidelines

- Keep each pull request focused and reasonably small.
- Explain the user-visible change and why it is needed.
- List the main files or modules changed.
- Record the commands you ran and their results.
- Call out any known limitations or follow-up work.
- Do not include real employee information, credentials, API keys, or private environment files.

## Important project constraints

- Preserve the existing application and avoid creating duplicate screens or data stores.
- Keep domain data access in the established API/service/repository layers.
- Treat browser IndexedDB, demo accounts, role switching and local tokens as demonstration mechanisms only.
- Do not claim production security, statutory tax accuracy, bank integration, or server-side authorization without a separately reviewed implementation.
