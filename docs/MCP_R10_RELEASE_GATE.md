> **DOSSIER R10 STORICO:** baseline, stati e milestone seguenti sono prove della progettazione precedente, non checkpoint attuali. Usare esclusivamente [Roadmap unica](ROADMAP.md) e [contratto canonico](../contracts/canonical-roadmap.json) per stato, primo blocco e prossima slice.

# MCP R10 — Minimal auditable route from W4 to a real connection

**BASE:** `Luke883i/iKant-EDU/main@26b3a86c35ab4bff5354811a6203de6290fadfab` (tree `87098d37f04a2ea26bfba88499cb3c42ecc55b15`). **Status:** release architecture and native negative oracles only. NOT_DEPLOYED, NOT_CONNECTED. W1–W4 source merges do not prove their external UX gates.

## Abstract DoD and non-negotiable chain

> A duly authorized user invokes one scoped, reproducible MCP turn against a service that is independently identified as the intended build, receives precisely the core-accepted answer, can validate its local receipt and build lineage, and cannot read/write another user’s data or gain permissions through a prompt. A real connected ChatGPT workspace and rollback must be witnessed, not inferred.

`D0 = SOURCE ∧ TARGET_NATIVE ∧ ADAPTER_PARITY ∧ PROTOCOL_INTEROP ∧ AUTHZ_ISOLATION ∧ TRANSPORT ∧ BUILD_PROVENANCE ∧ STAGING_RUNTIME ∧ CHATGPT_CONNECTION ∧ OPERATOR_ACCEPTANCE`.

### Actual surfaces across abstraction levels

| Layer | Source/owner | Currently established | Minimum next oracle |
| --- | --- | --- | --- |
| Human / Host | `project/PROMPT.md`, `project/ONESHELL_PRESENTATION.md` | instructions do not start a process | real user/owner consent and invocation trace |
| Core cognition | `src/core.mjs#cognitiveTurn`, `src/faculties.mjs` | single answer admission, optional LLM | same deterministic turn + prompt/state/receipt across adapters |
| State / privacy | `src/store.mjs#StateVault` | one writer, local scoping | replay, tenant crossover, memory opt-in denial |
| Session-chat | `src/session-chat.mjs` | local JSONL; `requestId` mandatory; pre/post receipt | exact client input and outcome parity |
| MCP protocol | `src/server.mjs#handle`, protocol `2025-06-18` | hand-written JSON-RPC subset | official MCP SDK/client, negotiation, negative conformance |
| Tool surface | `src/server.mjs#TOOLS` | 11 tools, 1 `ikant://ontology` resource | explicit minimal public allow-list, no mass exposure |
| Transport | `runStdio`, `runHttp` | local stdio and loopback POST `/mcp` | authenticated Streamable HTTP, Origin/host/body/timeouts |
| Network | `runHttp` + `/healthz` | public bind rejected, health under bearer | Render `0.0.0.0:$PORT`, separate minimal readiness route after auth review |
| Identity | bearer principal and operator flags | local operator key, not per-user OAuth | issuer/audience/expiry/revocation, isolation |
| Provider | `src/openai-responses.mjs` | replaceable, caller opt-ins | secret/logging review and deliberate failures |
| Receipt and shell | `verifyLocalTurnReceipt`, `src/oneshell.mjs` | local self-receipt, six sections; exact `A` | cross-route reader and forged Host denials |
| Source → build | Git SHA, `package-lock.json` | Git and test results | pinned `npm ci`, SBOM, signed artifact attestation |
| Render staging | prospective service | NOT_DEPLOYED | image digest, live health/auth tests, rollback |
| ChatGPT app | prospective workspace connection | NOT_CONNECTED | actual tool discovery, authenticated two-turn/retry, UI witness |
| Human value | W4 reader and W5 V6 study | external studies not observed | independent comprehension + blinded same-LLM comparisons |

**Declared MCP names:** `ikant_turn`, `ikant_evidence`, `ikant_export`, `ikant_memory_view`, `ikant_forget_preview`, `ikant_schedule_preview`, `ikant_due`, `ikant_perceive`, `ikant_long_plan`, `ikant_replan_preview`, `ikant_status`. These are 11 transport tools, **not the 17 cognitive Gold roles**; the ontology is a resource, not an approval.

### First-release allow-list

**Never publish all 11 tools by default.** Candidate M1: `ikant_status` for engineering discovery and one scope-restricted `ikant_turn` only after mandatory authenticated `requestId`, tenant-scoped state, explicit ephemeral mode, no private memory disclosure and opt-in preserving semantics. Withhold `evidence`, `export`, `memory_view`, `forget_preview`, `schedule_preview`, `due`, `perceive`, `replan_preview`, and even `long_plan` until reviewed. Preview/read-only does not imply permission to disclose private state. Formal remote exposure is an owner decision.

## What is broken for Render today (do not bypass)

1. The current `runHttp` rejects hosts other than `127.0.0.1` / `::1` with `EXTERNAL_BIND_UNSUPPORTED_IN_LOCAL_CANDIDATE`. Render needs `0.0.0.0:$PORT`; merely changing `IKANT_HOST` is an unsafe shortcut.
2. `/healthz` is protected by a bearer. A minimal unauthenticated readiness route must reveal no personal data, private tools, internals or secrets.
3. `MCP_PROTOCOL_VERSION='2025-06-18'` is an implementation declaration, **not proof of interoperability with a current ChatGPT MCP client**. Verify the official SDK and negotiated HTTP semantics; do not blindly edit the version string.
4. An operator bearer is **not** individually authorized ChatGPT OAuth. Require strict scopes, issuer/audience/expiry/revocation, replay/tenant tests, TLS, CORS/origin controls, rate/body limits.
5. Render storage may be ephemeral and multi-instance rollouts may replay writes. Start with deliberately ephemeral single-instance mode; retention requires a separate owner-approved persistence design and backup/erase semantics.

## Minimum critical path, not all 11 tools at once

| Gate | Scoped checkpoint | Required proof | Exit condition |
| --- | --- | --- | --- |
| **M0 · Document/baseline** | audit P0→W4, absorb/rebase README pre-PR, dev onboarding | actual Git tree, target-native suite, source/failure inventory, maintained links | owner approves scoped roadmap |
| **M1 · Core parity** | text-only turn: session-chat vs MCP | identical answer, core receipt/prompt semantics, mandatory `requestId`, shared fingerprint, negative replay/permission | no new writer, no false parity |
| **M2 · Protocol/security** | one minimal remote adapter under independent auth | official client conformance, authentic issuer/audience, cross-tenant/refusal checks | transport SAFE; no public auth bypass |
| **M3 · Attested staging** | pinned build, SBOM, private Render staging | SBOM tied to lock SHA, signed build/image provenance, deployed digest, independent health and rollback | operator verifies live digest and negative requests |
| **M4 · Real ChatGPT link** | private workspace custom MCP registration | actual URL or Secure MCP Tunnel, user-granted connection, tool discovery, two distinct accepted turns + retry witness | client, server and receipt evidence agree |

**Shortcut option:** a *private, authorized Secure MCP Tunnel* can test a workspace connection before public Render. It does **not** eliminate OAuth/isolation/permission and independent client acceptance. A tunnel is neither a ChatGPT plugin install nor Render deployment.

## Exact evidence ladder

`Git source SHA/tree → npm lock SHA and clean install → CycloneDX SBOM document digest → CI-signed build provenance / image subject digest → Render deployed digest and live probes → authorized ChatGPT workspace discovery and invocation → external human UX/cognitive study`.

An SBOM is **an inventory**, not an attested supply-chain statement; a SHA is **integrity**, not a signature; a live URL is **reachability**, not a connected client. Record build subject, issuer, materials, tool versions, secrets-exclusion evidence, negative tenant and anonymous tests, release approver and revert digest. A process description cannot claim deployment.

## Hardening and developer benchmarks

Independent two-person newcomer exercise (NOT_RUN): use only the README and contract, measure time to a verified local `A`, ability to locate source owners, setup errors and correct identification of source vs runtime vs Host. Preregister `≤15 min` median and **zero critical false authority claims**; do not replace volunteers with simulated agents. Structural baseline: measure README words and Atlas duplication, imports/owners, runtime tool surface, native test count, change surface, CI time and failed-oracle coverage on the same HEAD. Repeat after M1 and before M3.

**W4 external UX:** ChatGPT delivery and real participant comprehension remain BLOCKED_EXTERNAL even though W4 is merged. **W5 cognitive reassessment:** take a source-only regression checkpoint after M1; run full preregistered V6 same-provider blinded/paired study after M3/M4 secure runtime stabilizes, before broad release. Do not let a weak cognitive result silently expand permissions.

## Complete stopping rule and rollback

Missing any necessary AND leaf → `BLOCKED_EXTERNAL`, `NOT_RUN`, or `REFUTED`; never average. No deployment from this R10 document and no permission to expose private data. Review/test/merge/publish are separate owner decisions. Rollback each slice by closing its PR or reverting the pinned commit; staging rollback requires prior image digest and token revocation check.

External references to reverify at release time: [Render web services](https://render.com/docs/web-services), [health checks](https://render.com/docs/health-checks), [secrets](https://render.com/docs/configure-environment-variables), [ChatGPT custom MCP connections](https://help.openai.com/en/articles/12584461-connecting-custom-mcp-servers-in-chatgpt), [MCP specification](https://modelcontextprotocol.io/specification).
