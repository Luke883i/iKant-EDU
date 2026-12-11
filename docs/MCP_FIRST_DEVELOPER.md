# First developer: use, understand and maintain iKant-EDU

Start here without knowledge of the research history. The 15-minute onboarding goal is a measurement target, not a proven result. The [product README](../README.md) explains the purpose; the [index](INDEX.md) routes questions. All tracked Markdown documents are classified in the [register](DOCUMENTATION_REGISTER.md). The [development history](DEVELOPMENT_TRAJECTORY.md) is optional reading, not an operating instruction. The [development plan](ROADMAP.md) and its [canonical contract](../contracts/canonical-roadmap.json) own open acceptance obligations, not this guide.

## Start with the right three objects

- **Product:** a local way to contest and revise AI-assisted answers, not a guarantee of truth.
- **Software:** one `cognitiveTurn`, one `StateVault` writer, optional replaceable provider, local self-issued receipts and distinct adapters.
- **Repository:** source, executable tests, 17 declared Gold responsibilities, documentation and history. Gold is the historical name for functional obligations. A passed test is not ChatGPT installation, client connection or public deployment.

## Maintain the AS-IS

For a single maintainer using CORA, practical value includes understanding a change, locating the owner, reproducing a counterexample and recovering the previous source. These are engineering goals, not an independently measured onboarding or scientific benefit. Use the existing software before adding mechanisms.

| Need today | Use | Boundary |
| --- | --- | --- |
| Inspect a governed answer or revision | Local demo or Session Chat; cognitive responsibility map | A receipt verifies a software event, not world truth. |
| Run the software distribution | K1 runtime package; demo, Session Chat, MCP or local HTTP as authorized | The package excludes the V6 and K4 research comparators; it is not a maintenance checkout. `npm test` rejects an absent suite. Other maintenance commands may lack their inputs. |
| Use ChatGPT | Separate Project handoff or configured MCP client | Installed Host, OAuth, deployment and real client acceptance require external evidence. |
| Change a feature | Authentic Git checkout, affected owner, current and negative tests | Keep full voting checks for acceptance. Do not equate an isolated green result with all-green CI. |
| Reproduce historical evidence | Historical tests, archived sources and original Git ancestors | A successful historical replay is not current product admission. |

**Current bounded repair.** The local arithmetic check can recognize exact numeric prose in English or Italian as well as a bare number, for its existing bounded addition route. A consented retry is limited; a wrong or extra assertion does not qualify as a verified repair. See [the native positive and negative oracle](../test/complete-cognition.test.mjs). No general arithmetic, factual accuracy or provider-quality guarantee follows. Without the required authorization, no extra provider retry is granted by this change.

**Stop rule:** preserve useful, sufficiently qualified behavior. Acknowledge tolerable limitations and record optional refinements as future work; do not silently retire existing requirements. Fix actual regressions, authority or state violations, false assurance and unmet necessary gates before acceptance. For ordinary maintenance start with the affected native oracle; expand coverage when a consumer or counterexample requires it. Scientific superiority, real Host acceptance and release are separate decisions. The canonical roadmap remains binding; this guide is not a new approval or policy.

## Reproduce one verified turn

Requires Node.js **22.13+** (CI/source pin: [`.node-version`](../.node-version), Node 22.22.0). Use an authorized matching source checkout; do not commit credentials. No third-party npm package is declared. Start with the local demo and session (no provider or persistent state is enabled by these commands):

```sh
node src/server.mjs demo
node src/session-chat.mjs
```

Send a single JSONL line to the session:

```json
{"text":"Quali limiti ha una ricevuta software?","requestId":"developer-001","session":"dev"}
```

Inspect the status, receipt and equality of the returned answer and both OneShell A projections. Send the same line again: an already applied request must not create another write or A. If source verification is unavailable, do not claim a verified source identity. The optional `reader_html` field requires operator opt-in (`IKANT_SESSION_READER_HTML=1 node src/session-chat.mjs`). `ESITO | A | B | PROVA | EDGE | NEXT` is the presentation contract; the Host cannot populate A from a guess.

For ChatGPT Project use the separate [verified manual handoff and bootstrap](../project/INSTALL_SESSION_CHAT.md). The MCP stdio interface (`npm run mcp`) reads JSON-RPC on stdin. The two routes share a core, not authority or installation. A local answer and receipt do not establish native ChatGPT delivery.

## Which contract has authority?

Read only the affected obligation before editing. A JSON filename or historical label does not make the entire document a runtime policy.

| Question | Existing authority or evidence |
| --- | --- |
| What must iKant preserve? | [Ontology](../ontology.json): functional responsibilities, one writer, opt-in persistence, no autonomous authority |
| What may an ordinary turn or recovery do? | [Transaction recovery](../contracts/session-transaction-recovery.json), [decision control](../contracts/decision-control-admission.json), and their native consumers; guarded control remains shadow by default |
| What is the current development plan? | [Canonical roadmap](../contracts/canonical-roadmap.json): the sole plan, not an operator grant |
| What establishes current source or historical continuity? | [Source transition manifest](../contracts/repository-simplification-decisions.json) and [reader contract](../contracts/documentation-reader-dod.json): independently fixed predecessors, declared successors, local tests and open external conditions |
| Which claims remain experiments? | [Scientific validation](../contracts/scientific-validation.json), [same-model comparison](../contracts/v6-same-model-dod.json), and [research backlog](../archive/legacy/research/backlog/README.md): not operating authority or product admission |

Mixed contracts can contain a present invariant and historical measurements. Preserve both, but do not infer a live obligation or a new permission from a historical result. The cognitive diary is a product responsibility with its own consent boundary; it is not the research backlog.

## Verification by purpose

| Purpose | Command from the matching repository | Required context |
| --- | --- | --- |
| Scoped current runtime assurance | `npm run test:current` | Local source; no development archive required. Not the complete voting suite. |
| Current cognition, transaction and reader regression | `node --test test/e2e.test.mjs test/pr3-session-chat.test.mjs test/documentation-reticulum.test.mjs` | Full checkout; some reader oracles use authentic historical source |
| Gold inventory | `npm run atlas:check` | Full checkout with reference Atlas |
| All default tests and falsification | `npm test` and `npm run falsify` | Full checkout and authentic Git history; not just runtime archive |
| Historical research oracles (explicit archive replay) | `npm run test:history` (includes source completeness and both archive tests) | Research present; voting CI still runs them |
| Source completeness and historical transitions | `node --test test/repository-simplification-contract.test.mjs` | Authentic genealogy and all declared files |
| Build and release audit | `node --test test/mcp-release-gate.test.mjs` and `node scripts/mcp-release-audit.mjs --check` | Full checkout; not deployment |

`npm ci` is the conventional lockfile installation step when authorized; a local smoke test does not require it. The [runtime package integrity guide](K1_ASSURANCE.md) explains deterministic distribution, source witnesses and why a digest is not a trusted signature. Do not treat the absence of Git in a runtime archive as failure of cognition, or an executable archive as a complete maintenance checkout.

## Continuous integration

The **minimum local entry point**, not a substitute for the voting suite, is `npm run test:current`. Run `npm test` and `npm run falsify` before proposing a change; `npm run test:history` explicitly replays archived witnesses. Build/receipt, deployment and external acceptance remain separate. Use the actual workflow files as execution authority; this table is their role-based navigation, not a second CI configuration.

| Role | Workflow files under `.github/workflows/` | Trigger / scope |
| --- | --- | --- |
| Product integrity and delivery | `ci.yml`, `product-delivery.yml` | Push and PR; current tests plus inherited historical and scientific gates |
| Specialized cognitive assurance | `central-cognition.yml`, `cognitive-relevance.yml`, `cognitive-utility.yml`, `dialogue-composition-adoption.yml`, `dialogue-knowledge.yml`, `functional-access.yml`, `knowledge-triangle.yml`, `memory-ranking.yml`, `proposition-composition.yml`, `recurrent-integral.yml`, `surface-unification.yml` | PR; native and synthetic campaigns, mutation witnesses and source inventory |
| Scientific and response assurance | `scientific-validation.yml`, `response-assurance-mutations.yml` | Path-filtered PR; experimental and safety counterexamples, not independent value |
| Build provenance and session distribution | `k1-provenance.yml`, `session-handoff.yml` | Push/PR or scheduled/manual handoff as declared; packaging, provenance, received archive verification |
| Operator staging probe | `k3-s0-operator-probe.yml` | Manual only; no deployment grant |

Measured at `bf5f7b2b2cf8b35945c17ba8bf0361eb7aaf44e2`: 18 workflow files, 89 job definitions (matrix expansions excluded). Eleven PR-only workflows share read-only repository permissions and contain 53 jobs; grouping them into one would yield eight workflow files but still 89 jobs. A physical grouping prototype was rejected by the existing source verifier. A reduction requires explicit source-transition qualification, matching check names, triggers, dependencies, permissions, artifacts, failure propagation and branch protection readback. Do not equate fewer YAML files with fewer obligations or lower execution cost. Required remote checks and independent acceptance are not attested; no voting workflow is disabled by this documentation change.

## What to change and who owns it

| Task | Owner source | Regression oracle | Required anti-example |
| --- | --- | --- | --- |
| Cognitive language/plan | `src/core.mjs`, `src/faculties.mjs` | `test/e2e.test.mjs` and W2 golden tests | unchanged receipt/permissions |
| Memory, replay, consent | `src/store.mjs` + caller adapter | `test/pr3-session-chat.test.mjs` | duplicate request no new A |
| JSONL endpoint | `src/session-chat.mjs` | `test/w4-reader-provenance.test.mjs` | untrusted client cannot enable opt-in |
| Local 11-tool MCP (legacy protocol) | `src/server.mjs` | `test/mcp-release-gate.test.mjs` | public bind, false approval rejected |
| Local single-tool gateway (modern protocol) | `src/m2-loopback.mjs`, `src/m2-identity.mjs`, `src/render-ingress.mjs` | `test/m2-loopback.test.mjs`, `test/render-oauth-resource.test.mjs` | forged bearer, wrong audience or extra tool rejected |
| Private plugin and shared presentation | `integrations/ikant-cognitive-gateway/`, `src/shared-ux-projection.mjs` | `test/k4-plugin-project-shared-ux.test.mjs`, `test/prepare-ikant-plugin.test.mjs` | replay/forged A cannot create a second answer or installation claim |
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
