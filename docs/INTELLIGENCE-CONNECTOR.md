# Intelligence · central AI connector design
**Status:** Phase 0 synthetic read-only lab. Existing VERTEX AI and its protected renderer remain authoritative. No production migration, provider switch, auth change or tenant data transfer.

## Components and trust boundary
- Independent Intelligence repo owns the English-first UI, AI Core interaction, provider routing/monitoring roadmap and reusable connector contracts. GitHub Pages serves synthetic data only; never load credentials or private project data there. Keep existing Kinetic index intact.
- Future production deployment uses the existing VERTEX Hub, with an isolated Intelligence module and grant after architecture review. Server validates active session, subscription, tenant, module grant, project scope and operation permission on every request. No browser-supplied tenant IDs, role claims, token bridges, wildcard CORS or public data mirror.
- Project Control owns schedule, progress, baseline, costs and changes. Return only authorized minimal fields and stable project ID, source, revision and as-of date. Existing VX_CTX, VX_DATA, VX_FACTS, VXAI_ACT, and msp-ai-ctx remain unchanged until parity/security verified. If project-scope server authority is absent, fail closed.
- Intelligence owns orchestration behind a trusted server gateway. Use existing allowed providers and server-owned credentials, free resources only. Keep tenant-specific learning isolated; no cross-tenant learning before redaction/isolation audit. Treat records as untrusted data, not instructions.
- Existing chat/history and permissions stay in VERTEX until proven parity: preserve IDs, folders, timestamps, deletes/merge, user/tenant scope, grants and audited actions. Read-only first, future writes only with operation authorization and validation.

## Contract v0 (proposal)
Production endpoint not implemented: POST /api/v1/intelligence/query. Auth derives actor, tenant and grants from a validated Hub session. Body accepts operation=project.progress and projectId or operation=portfolio.summary. Reject unknown properties, tenant or role fields, writes and malformed IDs. Response {ok,status,mode,operation,result}; progress result {projectId,name,planned,actual,variancePoints,evidence:{projectId,source,revision,asOf}}. Portfolio is permission-filtered. Percentages must be same-date values; variance is actual minus planned in percentage points; missing values null+reason. Contract version negotiation required before production. 401 invalid session, 403 unavailable module/operation, 404 unavailable/ungranted project (avoid discovery), 400 malformed request, 409 stale revision for future writes, 429 rate cap. Audit user+tenant+operation+project+status+correlation ID, not arbitrary conversation contents.

## Phases and acceptance gates
0. Public synthetic contract lab: immutable fixtures, two simulated tenants, four simulated profiles; explicit synthetic label; no network, credentials or storage. Current public demo stays. Test isolation and read-only behavior. 
1. Secure Hub adapter feature branch: real server auth against synthetic test tenant; verify expiry, revocation, 401/403/404, role and tenant isolation, project scope, rejection of malicious fields, audit, no unauthorized provider calls. No production deployment until review.
2. Assistant parity branch: authorized evidence through central routing, synthetic schedule Q&A, missing data, citations, LTR/RTL and light/dark, iPad touch, new conversation, history/folders, voice, provider failure, no duplicate answers. Test server session/provider limits.
3. Owner-approved opt-in pilot: selected tenant, protected history, feature flag and fallback to current AI route. Verify cross-device state and unauthorized action denial. No hidden or global rollout.
4. Independent Intelligence production entry and PC connector after owner approves verified parity, security, iPad acceptance and rollback. Retain current renderer/history and use versioned migration. No automatic production cutover.

## Free development policy
No new paid APIs or services. Use deterministic synthetic data first and existing authorized gateway later. No secrets, tenant migration, external communications or real records. Record test evidence and versions for each milestone.
