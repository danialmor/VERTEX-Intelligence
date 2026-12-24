# Phase 1 — Hub authorization gap and integration gates

Status: **isolated adapter candidate only**. The GitHub Pages lab remains synthetic; no endpoint is registered with VERTEX Hub, no data is copied, no AI provider is called, and there is no cutover.

## Reviewed source

The source of truth is [VERTEX hub/server.py](https://github.com/danialmor/VERTEX/blob/9c770854b675788397dce130d9992d92b470fc93/hub/server.py), not the demo browser SDK.

| Existing Hub mechanism | What it proves | Connector requirement |
|---|---|---|
| `verify` | HMAC, expiry, active user, token-version validation | Resolve bearer token server-side on every request; deny expired/revoked sessions and do not accept query tokens |
| `sub_ok`, `umods`, `uperms` | Active subscription and allowed module/level rights | Require an active tenant, active subscription, no pending PIN change, and view rights for both source and Intelligence |
| `can`, `grants`, `mod_access` | Site/module grants only; not project ACL | Never use a broad site grant as project authorization |
| `ss`, `snapshot`, `feed`, direct record GET | Tenant-scoped storage, not explicit project ACL | Query only authorized project IDs through a server-owned grant resolver; do not expose raw collections |
| Existing `user()` | Header bearer or query-token fallback | A new protected connector must reject query-token fallback |

No authoritative per-project grant mapping has been established in this review. Client-side visibility is not an authorization boundary. The server must own a tenant-scoped stable project ACL and validate it against the live account and module view rights. Missing or unavailable ACL is a hard denial, not an invitation to use browser state, broad access or public Pages data.

## Required integration tests before deployment

Run against an ephemeral Hub database with two synthetic tenants, one overlapping project ID, scoped and unrestricted fixtures, revoked/expired tokens, disabled users, inactive subscriptions (including owners), pending PIN change and insufficient view level. Assert exact tenant+project lookup before reading the source. The portfolio must contain only explicitly granted projects; an unknown or ungranted project must return the same 404. The server must not return internal errors, raw records, prompts, credentials, or tenant identifiers. Log correlation ID, operation, actor/tenant identifiers and outcome in protected audit storage; no prompt/body logging. Fail closed on resolver, storage or audit failure. Require same-date planned and actual progress, stable revision and source/as-of evidence, null for unavailable figures, and no writes.

Only after these checks and an authoritative ACL are implemented may a controlled Hub route be connected. GitHub Pages must remain a synthetic preview. The existing AI renderer, current chat history and Project Control remain unchanged until a feature-parity and security pilot and Danial's explicit cutover approval.

## Candidate interface

The isolated ES module in `server/connector.mjs` models a trusted principal resolver, a minimal project loader and an audit sink. The server owns the operation grants; client JSON can only select an allowlisted read-only operation. The reserved synthetic tenant and project patterns deliberately prevent real identifiers from being read. This is a testable server-side contract, not actual HMAC verification or persistent audit storage. No runtime route or dependencies are installed. Port the contract to the existing dependency-free Python Hub before integration, with direct database-backed ACL and grants. Run `node server/connector.test.mjs` to exercise the standalone contract.

Validation: 68 synthetic assertions executed using hosted V8 against the candidate source. Existing lab stays unchanged. Production Hub/Python and iPad transport tests are pending; no production route is enabled.
