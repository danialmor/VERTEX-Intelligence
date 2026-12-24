# AI Core preview v0.3.0 — parity and recovery

Source review reference: VERTEX main b7ec9d289736a72677159f7c758a7ea616053bbd,
`ai/PLATFORM.md`, dedicated entry architecture, and Intelligence main
2e65f94cb9d6128346db73b1c3f019e0b82a7c64. This is a source review and
synthetic preview, not acceptance of an authenticated production migration.

| Capability | Current protected VERTEX AI | Independent Intelligence acceptance state |
|---|---|---|
| Entry / adaptive identity | Dedicated 03 route, shared protected renderer | Independent 15 preview, tested desktop; real device acceptance pending |
| Theme, direction, keyboard | Adaptive toolbar, locale direction, voice/text composer | Explicit light/dark, layout direction and text; translations and iPad/phone acceptance pending |
| New chat and navigation | Visible draft, existing cloud archive, generation-safe navigation | Immediate draft, profile-local in-memory history; no real generation or durable account history |
| Suggestions | Welcome-only and repeat suppression | Synthetic commands only, per-profile suppression |
| Backup and recovery | Existing shared chat archive; real export/migration not verified | Versioned command-only backup, preview then explicit same-profile restore; no real transcript import |
| Version/history | Clickable AI-only release history | Clickable preview-only version/history |
| Project context | VX_CTX/VX_DATA/VX_FACTS and dashboard context | Synthetic same-date read-only evidence only |
| Actions and shared knowledge | VXAI_ACT and existing configured engine/knowledge | Not implemented; no real write or shared learning |
| Model, voice, provider settings, usage, compare, prompts | Shared engine and services/configuration tabs | Catalog reports not configured/unavailable; no actual model, voice or provider call |
| Permissions / connector | Existing protected Hub and cloud dependencies | Isolated test fixtures validate HMAC, grants, audit, quota; no production transport or provisioning |

## Archive v1
The export contains only a fixed format marker, schema version, synthetic
profile identifier, selected conversation index, and arrays of canonical
synthetic commands. It excludes all connector responses, arbitrary user text,
custom titles, IDs, timestamps, account claims, data, credentials and model
output. No automatic storage or network access exists. The user can download a
backup or review a pasted/selected JSON file, see the conversation/turn count,
and explicitly replace only the currently matching synthetic profile.
Validation rejects unknown fields, malformed or oversized input, incompatible
versions, wrong profiles and noncanonical commands. Restore regenerates new
local IDs and replays every command through the current synthetic connector
before replacing history, so a backup cannot fabricate evidence or grants.
Profile switches, successful sends, conversation navigation, reset or cancellation
invalidate a reviewed restore. Limits: 64 KiB, 50 conversations, 500 turns.
Other profiles remain untouched. This is not a production backup format.

Run node ai-core/core.test.mjs, node ai-core/archive.test.mjs and
node lab/connector.test.mjs. Test registry separately with its existing suite.
Next: agree real storage/export/restore format and private connector staging
design; evaluate current protected AI feature parity under authorized real-device
testing, then plan migration with intact legacy history and rollback. No actual
migration, provider, credentials, or company data are authorized here.
