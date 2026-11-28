> **SNAPSHOT R10, NON STATO ATTUALE:** i dati di questo documento precedono le PR26–28. Solo la [Roadmap unica](ROADMAP.md) e la [fonte canonica](../contracts/canonical-roadmap.json) governano le priorità. M1_ENGINEERING e M2_LOCAL sono provati in CI; i vecchi limiti 2025-06-18 riguardano il server legacy, non il gateway M2 2026-07-28. Nessuna OAuth reale o connessione ChatGPT attestata.

# MCP release readiness and reticular boundary audit (R10)

**Source baseline:** `Luke883i/iKant-EDU/main@26b3a86c35ab4bff5354811a6203de6290fadfab`, tree `87098d37f04a2ea26bfba88499cb3c42ecc55b15` (W4 merged). **State:** proposed release contract, not remote deployment or ChatGPT connection. This document inventories the current source; test receipts identify their actual candidate tree separately. The canonical user/Host owners remain `project/PROMPT.md` and `project/ONESHELL_PRESENTATION.md`.

## The actual user goal

A new developer should be able to understand what iKant-EDU **is**, obtain an attributable answer in a real authorized local process, and then connect the **same bounded cognition** through a remote MCP adapter without silently changing the privacy, identity, receipt, or admission semantics. A repository clone, an SBOM, a live URL, and an installed ChatGPT plugin prove **different things**. No layer may borrow authority from another.

**Abstract AND-DoD:** A user can invoke an authorized, privacy-scoped, reproducible MCP turn against a deployed service, see the exact locally accepted answer, verify source/build/runtime identities and handle failures safely, while cognitive output and user consent obey the same core rules as session-chat. Human value and product utility are separately assessed, not inferred from connectivity.

## Inventory across abstraction levels

| Level | Owner / actual code | Current claim ceiling | Necessary gate |
| --- | --- | --- | --- |
| User / product | user, client, `project/PROMPT.md` | Host instructions only; no implicit tool invocation | real ChatGPT plugin UI witness |
| SDK protocol | `src/server.mjs#handle`, protocol constant `2025-06-18` | custom JSON-RPC subset, not SDK-certified full MCP | test with official SDK, negotiated versions |
| Tool discovery | `TOOLS`, `resources/list`, `resources/read` | **11** declared tools; one `ikant://ontology` resource | contract/schema and refusal tests |
| Transport | `runStdio`, `runHttp` | stdio and loopback bearer HTTP; HTTP POST `/mcp` only | remote Streamable HTTP conformance |
| Network / Render | `runHttp` localhost-only; `/healthz` behind auth | **cannot** bind public Render endpoint as-is | HTTPS reverse proxy trust, `PORT`, readiness |
| Identity | HTTP operator-pinned bearer/principal; stdio operator principal | token isolation is not human OAuth authorization | OAuth user binding, token audience/expiry, tenancy |
| Permissions | runtime flags, `TOOLS` input schemas | model arguments never authorize memory or material writes | least-privilege per principal; default deny |
| Session + replay | requestId mandatory in both for ikant_turn; shared text fingerprint in M1 | advanced modes remain different | M1 common-turn parity and separate negative advanced-mode permissions |
| State | `src/store.mjs#StateVault` (one writer) | SQLite/ephemeral locally, limited user scope | multi-instance, persistence, backups and TTL |
| Cognition | `src/core.mjs#cognitiveTurn`, `src/faculties.mjs` | one accepted answer, no independently verified world truth | cross-adapter semantic parity oracle |
| Provider | `src/openai-responses.mjs`, injected adapters | optional replaceable provider, privacy opt-in | secret handling, failure and outbound policy |
| Admission | `verifyLocalTurnReceipt`; pre/post commit | local self-issued receipt, not signed attestation | identical receipts/invariants and failure semantics |
| Presentation | `src/oneshell.mjs`, `src/oneshell-visual.mjs` | six slots, exact A, optional HTML; Host distinct | exact answer, reject impersonation |
| Repository / build | Git tree + CI + npm lockfile | exact source version; tests are not deployment | reproducible build + version-linked SBOM |
| Deployment | candidate Render service | **NOT_DEPLOYED / NOT_ATTESTED** | signed artifact identity, live health, rollback |
| Connection | ChatGPT workspace plugin | **NOT_CONNECTED / NOT_ATTESTED** | actual tool scan + successful authenticated call |
| External value | independent participants | cognition/UX benefit unmeasured | independent blind same-model studies |

### Eleven MCP tools (real discovery, not Gold count)

| Tool | Effects | Relative session-chat capability | Public-default decision |
| --- | --- | --- | --- |
| `ikant_turn` | state-changing, optional durable archive | `turn`; **M1 requestId mandatory**, common ephemeral/archive-only text parity; legacy memory/media/feedback outside M1 | **BLOCK until idempotency + identity + policy parity** |
| `ikant_evidence` | adds caller-attributed claim | no JSONL equivalent | **withhold** from first remote slice |
| `ikant_export` | reads private durable backlog, operator-only authorizer | session export via separate operator approval | **withhold** |
| `ikant_memory_view` | reads private user memory | no user JSONL read endpoint | **withhold** |
| `ikant_forget_preview` | read-only preview | no user JSONL equivalent | **withhold** |
| `ikant_schedule_preview` | read-only preview, no timer | no user JSONL equivalent | **withhold** |
| `ikant_due` | reads pending tasks without execution | no user JSONL equivalent | **withhold** |
| `ikant_perceive` | bounded PNG/WAV signal measurements | JSONL text-only | **withhold** initially |
| `ikant_long_plan` | pure proposal | core's bounded planning; not scheduler | allow only after schema review |
| `ikant_replan_preview` | read-only hypothetical replanning | no JSONL endpoint | withhold initially |
| `ikant_status` | Gold/engineering read-only source model | status appears indirectly in session-chat | candidate for dev-only discovery |

**Do not expose all declared tools merely to claim feature parity.** A safe minimal remote consumer sees only an explicitly allow-listed capability with its original guardrails. Public exposure is a distinct authorization decision from local declaration.

### Non-interchangeable interfaces

- `src/session-chat.mjs` is a JSONL Node runner with a mandatory requestId, explicit principal and a single vault, preflight and post-commit readback, optional operator-generated `reader_html`; the Host still needs a real dispatcher.
- `src/server.mjs` MCP supports stdio and **loopback** HTTP, not a public Render entrypoint. It has additional tools, model-advertised schemas and per-principal bearer binding. Its private memory, export and write paths have different permissions from session-chat. This is **not full transport equivalence**.
- `src/oneshell.mjs` and `src/oneshell-visual.mjs` are projections, not language-model authors, tool executors, independent identity witnesses or renderers inside ChatGPT.
- The optional LLM is replaceable and cannot attest runtime, Git source, human comprehension or its own private reasoning.

## Four concrete deployment blockers (observed in source)

1. `runHttp` rejects any host other than `127.0.0.1` / `::1`. Render's public service must bind `0.0.0.0:$PORT`; changing a hostname alone would widen the attack surface without authorization, rate limiting and trusted-proxy rules.
2. `/healthz` is **behind** bearer authentication. Render needs a simple readiness route that does not reveal private memory or admit an MCP invocation; it must not be conflated with an authenticated tool.
3. The hand-written server declares MCP `2025-06-18` with a limited HTTP method set. Current MCP supports newer protocol eras. **Official client interoperability and version negotiation have not been demonstrated**. Do not blindly change the version string.
4. The current bearer is operator-pinned, not browser/workspace OAuth with per-user identity, session revocation and expiry. Shared public bearer plus memory/expose-all-tools is **not** an acceptable shortcut.

## Render scenario (conditional design, not a deployment manifest)

- Candidate service: Node web service, `node >=22.13`, launch command `node src/server.mjs http` **only after** the above blockers have passed and the transport is intentionally adapted. Bind `0.0.0.0` and `process.env.PORT` in a separately reviewed public adapter. Current `IKANT_HOST=0.0.0.0` is deliberately rejected: **do not deploy that environment change alone**.
- Separate a liveness/readiness-only `GET /healthz` from authenticated `POST /mcp`; no privileged state or version secrets in health. Strict host/origin allow-list, accepted forwarded headers only from a trusted proxy, body limits, concurrency and rate limits, abort/timeout, explicit CORS and no anonymous private tools.
- State strategy for minimal pilot: **ephemeral and single instance**, no implied durable continuity; for real retention use a secure external store or suitable Render disk after single-instance/rollback analysis. Never assume SQLite on an ephemeral filesystem survives deploys or scale-out. Secret config through Render environment/secret groups, no tokens in logs or Git.
- Build gate: pinned Git commit/tree, Node runtime image digest, clean `npm ci`, full native suite, protocol client tests, verified SBOM, vulnerability inventory, provenance attestation, runtime metadata readback and health route. A digest is integrity, **not** a publisher's signature.
- Rollout: private review deployment first (or Secure MCP Tunnel), then operator-created private ChatGPT plugin, discover tools, real authenticated two-turn with retry and tenant crossover negatives, monitor, explicit human approval to publish; rollback to pinned prior digest and verify endpoint/replay outcomes.

References checked 2026-11-27: https://render.com/docs/web-services ; https://render.com/docs/health-checks ; https://render.com/docs/configure-environment-variables ; https://render.com/docs/free ; https://help.openai.com/en/articles/12584461-connecting-custom-mcp-servers-in-chatgpt ; https://modelcontextprotocol.io/specification/draft/changelog . External service terms and protocol revisions can change; pin tested version at implementation time.

## Evidence ladder, not a single magic badge

1. `SOURCE`: GitHub commit, tree and object SHAs, verified build inputs. A pre-PR ZIP is untrusted until matched to a live base and its patches tested.
2. `SBOM`: run `npm sbom --sbom-format cyclonedx` **against the pinned install**. Record generated document SHA, package-lock SHA, Node/npm versions and package inventory. A self-generated SBOM **is not** a claim that the deployed instance has those exact bytes.
3. `BUILD_PROVENANCE`: attest the image/artifact digest to the verified Git revision with an authorized CI signer/identity (e.g. GitHub artifact attestations). Inspect issuer, audience, subject, materials; a local SHA alone is insufficient.
4. `RUNTIME`: immutable deployed release id, independent endpoint access, health, transport, rate limits, identity isolation, secret handling and receipt readback. Remote verifier must match the artifact it saw, not just a banner.
5. `CONNECTION`: ChatGPT plugin created/discovered by an authorized workspace user or owner; real invocation observed in client and server logs; no tool selected by prompt magic.
6. `USER`: comprehension and cognitive value comparisons remain **external**; the W4 independent UX study is still missing from repository-owned evidence.

## Release gates and rollback

The machine-readable AND graph is `contracts/mcp-release-roadmap-r10.json`; `scripts/mcp-release-audit.mjs` reads actual exported tools and transport source, and `test/mcp-release-gate.test.mjs` challenges important negative boundaries. CI green, SBOM existence, URL reachability, user connection and human value are **separate leaves**. No PR can authorize deployment, workspace publishing, live secret provisioning or final acceptance by itself.


## M2 experimental modern loopback boundary (source only)

An opt-in isolated adapter (`src/m2-loopback.mjs`) now introduces a scoped stateless `2026-07-28` JSON-RPC candidate with one ephemeral text tool and cryptographically checked *local synthetic* identity tokens. The legacy `runHttp`, protocol `2025-06-18`, all eleven declared local tools and M1 safeguards remain unchanged. See [M2 scope, independent evidence and STOP gates](M2_SECURITY_PROTOCOL.md). Source/tests do not establish official SDK certification, external OAuth issuer, PRM, key rotation, staging or connected ChatGPT product. M2_GLOBAL remains BLOCKED_EXTERNAL.
