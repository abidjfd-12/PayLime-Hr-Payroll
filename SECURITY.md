# Security Policy

## Scope

PayLime is a public, browser-based demonstration project. Its current authentication, role behavior, tokens, data persistence and payroll calculations are not suitable for production use.

**Do not enter real employee names, CNICs, contact details, bank information, salary data, passwords or other sensitive information.** Demo data is stored in the visitor's browser and demo credentials are intentionally documented in the README.

## Reporting a vulnerability

Please do not publish exploitable security details in a public issue.

If you believe you have found a security vulnerability, contact the repository owner privately through the contact method listed on their GitHub profile. Include:

- A concise description of the issue and its potential impact.
- The affected file, route or workflow, if known.
- Reproduction steps using demo data only.
- Any suggested mitigation.

Do not access, modify, download or disclose another person's data while investigating.

## Supported security expectations

- Never commit secrets, access tokens, passwords, private keys or real personal data.
- Keep sensitive configuration out of `VITE_*` variables because those values are exposed to browser code.
- Treat all client-side permissions and browser-stored records as user-modifiable.
- Production deployment requires a separately designed and independently reviewed server-side authentication, authorization, storage and privacy model.
