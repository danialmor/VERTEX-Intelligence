# AI Core workspace — synthetic prototype, phase 2

The independent Intelligence project now has a disposable conversation workspace at `ai-core/`. This is not a production assistant, authentication mechanism, migration or provider integration. The existing VERTEX AI remains the active system. This prototype uses the existing static synthetic Connector Lab solely to exercise the presentation and permission outcomes of the planned read-only connector.

- Switch synthetic profiles: Tenant A and B have only their own fixture results. History is scoped to the selected demo profile, survives a new conversation in the same page, and is cleared by reload or explicit reset. No browser storage, user authentication or real credentials.
- New conversation opens a blank conversation immediately. Welcome cards are shown only in that state, and previously used suggestions are removed for the current profile during the session.
- A keyboard control opens/focuses the composer. Only two strict demo command patterns are accepted; arbitrary text is rejected and not retained. The result is a deterministic structured connector response, with same-date planned/actual/variance and evidence, not generated model output. Voice is explicitly unavailable.
- Light/dark and layout direction are independent controls; English text remains English on RTL. The approved project 15 artwork follows the rendered theme. Responsive panels keep the conversation internally scrollable.
- Page CSP permits only same-origin static scripts, styles and images, disallows network connections and form submissions. No provider, production data or real APIs are contacted.

Tests: `node ai-core/core.test.mjs`, `node --test lab/connector.test.mjs`. Real iPad Safari acceptance remains pending. Before migration, validate backend authorization and provisioning, real provider transport, durable tenant-scoped history/settings, authorized operations, parity with the active AI, and rollback. Do not cut over without explicit approval.
