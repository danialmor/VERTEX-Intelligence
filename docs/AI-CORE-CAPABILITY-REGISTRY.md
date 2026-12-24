# AI Core capability registry

The synthetic preview now exposes a read-only capability catalog at `ai-core/registry/`. This is not a live service monitor, provider gateway or credential manager. No login, provider, microphone, production system or tenant data is accessed. No credentials, persistent state or network calls are implemented; the page CSP blocks all connect requests and form submissions.

The catalog derives **Demo available** only when deterministic local read-only fixture probes match expected same-date metrics/evidence and safe cross-tenant/no-grant denials. Missing or incorrect fixture results fail closed as **Demo check failed** for the affected capabilities. The production Project Control connector stays **Not connected**; its linked milestone is historical evidence of a separate isolated Hub fixture (32 tests including 10 loopback HTTP tests), not evidence of deployment. External model/provider is **Not configured** and voice is **Unavailable**.

Use category, readiness, operation scope and local text search filters. Recheck runs only the local immutable fixture and does not contact any service; no fake uptime or API performance figures are shown. The Kinetic AI Core tab now links to the synthetic workspace and the existing Connector Lab; the workspace links to this catalog. Project identity 15 is preserved, matching page theme and explicit layout direction.

Run `node ai-core/registry/catalog.test.mjs`, `node ai-core/core.test.mjs` and `node --test lab/connector.test.mjs`. Real provider authorization and configuration, security/tenant isolation, protected production history, capability parity and rollback remain prerequisites for any future migration. No cutover without explicit approval.
