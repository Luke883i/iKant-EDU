> **Orientamento:** [Roadmap unica](ROADMAP.md) / [contratto canonico](../contracts/canonical-roadmap.json). Il percorso `src/server.mjs` è legacy 2025-06-18, mentre `src/m2-loopback.mjs` è un gateway separato 2026-07-28, locale, già testato con SDK v2. Il tutorial non autorizza deployment o installazione ChatGPT.

# First developer: iKant-EDU in 15 minutes (measurement target, not a proven result)

This is a **local** software smoke test, not ChatGPT installation and not proof of cognitive benefit. Source changes are gated by GitHub commit/tree and native tests, not by the prompt. The canonical navigation is [`README.md`](../README.md), [documentation index](INDEX.md), and the [merged PR1–46 architecture history](DEVELOPMENT_TRAJECTORY.md). All tracked Markdown documents are classified in the [register](DOCUMENTATION_REGISTER.md); the inventory is verified by `test/documentation-reticulum.test.mjs`; historical PR dossiers are not fresh release decisions.

## Start with the right three objects

1. **Product:** a proposed educational way to contest an accepted answer, with explicit provenance limits.
2. **Software:** one `cognitiveTurn`, `StateVault` writer, optional replaceable provider, local self-issued receipts, multiple adapters.
3. **Repository:** source, executable tests, 17 declared Gold responsibilities, documentation and history. A passed test is neither a public MCP deployment nor a ChatGPT connection.

## Reproduce one verified turn

Requires Node.js **22.13+** (CI/source pin: [`.node-version`](../.node-version), Node 22.22.0), npm and an authorized complete repository checkout. **Do not commit credentials**.

```sh
npm ci
node --test test/mcp-release-gate.test.mjs
npm run atlas:check
node scripts/mcp-release-audit.mjs --check
npm run demo
```

The MCP stdio transport is started via `npm run mcp`. It reads JSON-RPC lines on stdin. For a local JSONL session use `npm run session-chat` and send a line:

```json
{"text":"Quali limiti ha una ricevuta software?","requestId":"developer-001","session":"dev"}
```

The `reader_html` field is **optional operator opt-in** using `IKANT_SESSION_READER_HTML=1 node src/session-chat.mjs`; it is not installed in ChatGPT. The ordinary result includes an accepted answer and local receipt. `ESITO | A | B | PROVA | EDGE | NEXT` are a presentation contract; `A` must not be populated from an unverified Host guess.

## What to change and who owns it

| Task | Owner source | Regression oracle | Required anti-example |
| --- | --- | --- | --- |
| Cognitive language/plan | `src/core.mjs`, `src/faculties.mjs` | `test/e2e.test.mjs` and W2 golden tests | unchanged receipt/permissions |
| Memory, replay, consent | `src/store.mjs` + caller adapter | `test/pr3-session-chat.test.mjs` | duplicate request no new A |
| JSONL endpoint | `src/session-chat.mjs` | `test/w4-reader-provenance.test.mjs` | untrusted client cannot enable opt-in |
| Legacy 11-tool MCP | `src/server.mjs` | `test/mcp-release-gate.test.mjs` | public bind, false approval rejected |
| Modern M2 one-tool boundary | `src/m2-loopback.mjs`, `src/m2-identity.mjs`, `src/render-ingress.mjs` | `test/m2-loopback.test.mjs`, `test/render-oauth-resource.test.mjs` | forged bearer, wrong audience or extra tool rejected |
| Private plugin + shared six-slot parity | `integrations/ikant-cognitive-gateway/`, `src/shared-ux-projection.mjs` | `test/k4-plugin-project-shared-ux.test.mjs`, `test/prepare-ikant-plugin.test.mjs` | replay/forged A cannot create a second answer or installation claim |
| Six-slot presentation | `src/oneshell.mjs`, `src/oneshell-visual.mjs` | `test/w3-cross-boundary-projection.test.mjs` | fake A/forged frame rejected |
| Generated Gold Atlas | `src/core.mjs#atlasText` + `docs/REFERENCE_GOLD_ATLAS.md` | `npm run atlas:check` | missing/duplicated marker rejected |
| Documentation landing | `README.md`, `docs/INDEX.md` | `test/readme-reticular.test.mjs` | stale or broken link rejected |
| Release/attestation | CI and operator infrastructure | this contract + independent attestation | self-issued SHA is not trusted signature |

## Two explicit traps

`npm run http` is **loopback-only**. `IKANT_HOST=0.0.0.0` currently fails intentionally, and the bearer protected health endpoint is not a Render readiness probe. **Do not deploy by changing these variables**. Read [MCP readiness](MCP_RELEASE_READINESS.md) and the [conditional Render plan](MCP_RENDER_GATES.md).

The **legacy** protocol constant is `2025-06-18`; the **modern M2 loopback** declares `2026-07-28` and only `ikant_turn`. The [PR46 scaffold and parity tests](K4_CHATGPT_PLUGIN_PROJECT_PARITY.md) reuse this core but do not install ChatGPT or activate the sealed [Render staging](MCP_RENDER_GATES.md). A real external OAuth issuer, consent/revocation, signed deployed artifact and client trace are still required; a local `tools/list` is not native ChatGPT discovery.

## New developer benchmark protocol (external)

Two independent developers who have not worked on this project follow only the README and this page. Record starting time, time to successful local verified `A`, errors encountered, number of files consulted, tool calls, questions asked and whether each developer can correctly distinguish (a) core receipt (b) remote deployment (c) ChatGPT installation. Target is **median <=15 minutes, zero critical false authority claims**, but the baseline is **NOT_RUN** until actual external participants complete the trial. Supplement with static metrics from `scripts/mcp-release-audit.mjs`; static checks are not human comprehension.

## From a requested change to evidence

A product outcome is not a source or runtime receipt. Begin with the actor, observable result, forbidden effect, state/restart behavior and acceptable cost. For example, a correction must remain contestable in the authorized session; a matched duplicate request must not create another write. Follow [the turn's mechanisms and counterexamples](COGNITIVE_RESPONSIBILITIES.md#follow-one-turn-from-purpose-to-accepted-state) to locate the source owner and native test.

Before changing an owner, pin BASE and HEAD, inspect callers, readers, writers and historical tests, then choose a reversible slice. Read back blob, tree and commit; record the exact tested SHA. Record runner, command, exit, oracle, surviving counterexample and exact revision. Distinguish finite in-memory models, physical source mutations, native execution and human outcomes. A green check closes only its own gate. A digest identifies bytes; verified signatures require a trusted identity, policy and subject. Build artifacts, dependency inventory, provenance, independent review and deployed smoke/recovery evidence are separate obligations where applicable. Do not infer branch protection, release authority or certified compliance from repository content.

For the next maintainer, record what must stay true, how to disprove it, what remains unknown and rollback. A prompt or ZIP alone cannot execute Node; an external coding agent needs the actual task packet and independently granted tools. The developer benchmark above remains external: assisted execution does not establish unaided comprehension or transfer.


### Consult the actual documentation in a local turn

Send **documentazione iKant: turno** or **iKant documentation: reassessment** to an authorized local Session Chat or MCP turn. Use **iKant documentation: model** to list actual section selectors, including **iKant documentation: model#scientific-posture** for the current scoped scientific comparison. These are explicit repository-reference requests, not permission to browse arbitrary files. A complete, matching installation must contain the selected Markdown and reader contract; the core reports unavailable rather than fabricating a citation if they are missing or drifted. See [the bounded navigation mechanism](COGNITIVE_RESPONSIBILITIES.md#consult-the-documentation-from-the-cognitive-core). The result is a local answer with the ordinary receipt, not a new tool, external proof or deployed feature attestation.

For bounded natural retrieval, try **According to iKant documentation, how do you rehearse a suspended rule?** The core searches the existing bilingual capability descriptions and declines ambiguous matches. Run `node --test test/documentation-reticulum.test.mjs` for the targeted local oracles, and `npm test` and `npm run falsify` for inherited behavior. The reproducible runtime build must include the same five selected reference files, not a copied corpus. `IKANT_DOCUMENTATION_MODE=OFF` is the operator rollback; it is not a request argument.
