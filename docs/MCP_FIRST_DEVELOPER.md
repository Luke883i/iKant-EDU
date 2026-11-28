> **Orientamento:** [Roadmap unica](ROADMAP.md) / [contratto canonico](../contracts/canonical-roadmap.json). Il percorso `src/server.mjs` è legacy 2025-06-18, mentre `src/m2-loopback.mjs` è un gateway separato 2026-07-28, locale, già testato con SDK v2. Il tutorial non autorizza deployment o installazione ChatGPT.

# First developer: iKant-EDU in 15 minutes (measurement target, not a proven result)

This is a **local** software smoke test, not ChatGPT installation and not proof of cognitive benefit. Source changes are gated by GitHub commit/tree and native tests, not by the prompt. The canonical navigation is [`README.md`](../README.md) and [`docs/INDEX.md`](INDEX.md).

## Start with the right three objects

1. **Product:** a proposed educational way to contest an accepted answer, with explicit provenance limits.
2. **Software:** one `cognitiveTurn`, `StateVault` writer, optional replaceable provider, local self-issued receipts, multiple adapters.
3. **Repository:** source, executable tests, 17 declared Gold responsibilities, documentation and history. A passed test is neither a public MCP deployment nor a ChatGPT connection.

## Reproduce one verified turn

Requires Node.js **22.13+**, npm and an authorized complete repository checkout. **Do not commit credentials**.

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
| MCP tools or network | `src/server.mjs` | `test/mcp-release-gate.test.mjs` | public bind, false approval rejected |
| Six-slot presentation | `src/oneshell.mjs`, `src/oneshell-visual.mjs` | `test/w3-cross-boundary-projection.test.mjs` | fake A/forged frame rejected |
| Generated Gold Atlas | `src/core.mjs#atlasText` + `docs/REFERENCE_GOLD_ATLAS.md` | `npm run atlas:check` | missing/duplicated marker rejected |
| Documentation landing | `README.md`, `docs/INDEX.md` | `test/readme-reticular.test.mjs` | stale or broken link rejected |
| Release/attestation | CI and operator infrastructure | this contract + independent attestation | self-issued SHA is not trusted signature |

## Two explicit traps

`npm run http` is **loopback-only**. `IKANT_HOST=0.0.0.0` currently fails intentionally, and the bearer protected health endpoint is not a Render readiness probe. **Do not deploy by changing these variables**. Read [MCP readiness](MCP_RELEASE_READINESS.md) and the [conditional Render plan](MCP_RENDER_GATES.md).

The protocol constant is `2025-06-18`; a real ChatGPT connection is not certified until an independent official MCP client and workspace test succeeds. A mere `tools/list` in a unit test does not establish plugin discovery in ChatGPT.

## New developer benchmark protocol (external)

Two independent developers who have not worked on this project follow only the README and this page. Record starting time, time to successful local verified `A`, errors encountered, number of files consulted, tool calls, questions asked and whether each developer can correctly distinguish (a) core receipt (b) remote deployment (c) ChatGPT installation. Target is **median <=15 minutes, zero critical false authority claims**, but the baseline is **NOT_RUN** until actual external participants complete the trial. Supplement with static metrics from `scripts/mcp-release-audit.mjs`; static checks are not human comprehension.
