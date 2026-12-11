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

## Repository map

The root separates the running product from the workshop that maintains and qualifies it. Open only the relevant owner; the size of the test or contract inventory does not imply a second runtime. Each row explains why the object remains and what to do with it. The list describes tracked root items, not ignored local state or the Git database.

| Root item | Why it exists | How to use it |
| --- | --- | --- |
| [`src/`](../src/) | The single cognitive software and access adapters; includes research comparators excluded from K1 | Start with the owner map below; run the affected native oracle. |
| [`ontology.json`](../ontology.json) | Functional constitution and authority boundaries | Read before changing cognition, state or permission; do not treat it as an approval. |
| [`project/`](../project/) | ChatGPT Project instructions, installation and presentation | Follow INSTALL_SESSION_CHAT; verify actual Host installation separately. |
| [`integrations/`](../integrations/) | Optional MCP client/plugin configuration | Use only for the selected client; not a second core. |
| [`assets/`](../assets/) | Branding and presentation/export resources | Preserve consumers and verify real delivery; do not move by appearance. |
| [`contracts/`](../contracts/) | Current and historical machine-readable engineering obligations | Read the affected contract and its native consumer; canonical roadmap owns current development order. |
| [`docs/`](../docs/) | Human reference, generated views and runbooks | Start with INDEX and this guide, not every specialist dossier. |
| [`scripts/`](../scripts/) | Build, audit, recovery, scientific and mutation tools | Run only the purpose-specific command from a complete checkout. |
| [`test/`](../test/) | Native positive and negative oracles, including historical replay | Start with test:current or an affected test; full suite remains a gate. |
| [`checks/`](../checks/) | Specialist independent corpora and controls with existing path consumers | Follow the named study or CI step; separate from the default test glob. |
| [`archive/`](../archive/) | Scientific memory and superseded contracts/tools, some needed by historical replay | Use the archive indexes and exact Git ancestry; not ordinary cognitive input. |
| [`.github/`](../.github/) | GitHub Actions workflow definitions | Use the workflow-by-workflow table below and actual Actions results. |
| [`.codex/`](../.codex/) | Optional coding-agent WorkOS MCP configuration | Only the authorized agent/identity setup uses it; no implicit grant. |
| [`README.md`](../README.md) | Human landing page | Start here; select product use, maintenance or evidence. |
| [`AGENTS.md`](../AGENTS.md) | Raccordo con CORA: agent governance and reconciliation | Before editing, pin BASE/HEAD, derive obligations and replay evidence. |
| [`package.json`](../package.json) | Node entry points and maintenance commands | Use npm run to choose a command; runtime archives do not include every maintenance input. |
| [`package-lock.json`](../package-lock.json) | Reproducible dependency resolution | Use npm ci in the matching authorized checkout. |
| [`.node-version`](../.node-version) | Runner version pin | Match the CI version before qualifying a successor. |
| [`render.yaml`](../render.yaml) | Conditional hosting blueprint | Read the sealed staging runbook; this file is not a deployment authorization. |
| [`.gitignore`](../.gitignore) | Excludes local state, credentials and generated output from Git | Keep secrets and temporary artifacts outside commits. |

## Raccordo con CORA

CORA is the complementary development method used with iKant, not a second cognitive runtime. The [separate CORA repository](https://github.com/Luke883i/cora) owns its method and optional CLI; [AGENTS.md](../AGENTS.md) owns the local adoption contract. The canonical roadmap and target-native tests remain iKant's authorities. An agent can help a single non-specialist maintainer navigate this bridge without having to reconstruct every historical experiment.

1. State the observable product outcome and what must never change. Read the actual target BASE, HEAD, CI and affected owner; derive the necessary AND obligations backwards.
2. Select a reversible slice. Record positive and negative tests, effects, surviving counterexamples and rollback. Run only on an authorized runner; distinguish local source, target execution and external evidence.
3. Reconcile the existing roadmap packet and source census, read back the real commit, and report ESITO / A / B / PROVA / EDGE / NEXT. A chat instruction does not install CORA-ENGINE or prove execution. The optional CLI must be pinned and actually run before claiming its receipt.
4. Stop at sufficient engineering adequacy: maintain useful AS-IS, explain limits and optional refinements, correct actual regressions. Independent review, merge, release and operator consent remain separate.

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

| Workflow | When it runs | Why it exists / what to inspect |
| --- | --- | --- |
| [`ci.yml`](../.github/workflows/ci.yml) | Push + PR | Main voting native suite, roadmap reconciliation, scientific/historical mutants and official SDK; start here for the first failing oracle. |
| [`product-delivery.yml`](../.github/workflows/product-delivery.yml) | Push + PR | Delivery-specific native AND and physical falsification; not deployment approval. |
| [`k1-provenance.yml`](../.github/workflows/k1-provenance.yml) | Push + PR | Deterministic build, denials, OIDC signed artifact and independent downloaded verification. |
| [`session-handoff.yml`](../.github/workflows/session-handoff.yml) | Selected branch pushes, schedule, manual | Offline ZIP build and received artifact verification; actual Host setup is separate. |
| [`k3-s0-operator-probe.yml`](../.github/workflows/k3-s0-operator-probe.yml) | Manual | Sealed HTTP staging probe; operator-only readiness, no deployment grant. |
| [`central-cognition.yml`](../.github/workflows/central-cognition.yml) | PR | Native central cognition, duty contrasts and physical lesions; inspect answer changes and witnesses. |
| [`cognitive-relevance.yml`](../.github/workflows/cognitive-relevance.yml) | PR | Paired decision, memory and revision studies; inspect oracle, shard aggregate and uncertainty. |
| [`cognitive-utility.yml`](../.github/workflows/cognitive-utility.yml) | PR | Frozen native paired utility and physical falsification; not independent benefit. |
| [`dialogue-composition-adoption.yml`](../.github/workflows/dialogue-composition-adoption.yml) | PR | Exact predecessor dialogue adoption and answer contrasts; historical bytes matter. |
| [`dialogue-knowledge.yml`](../.github/workflows/dialogue-knowledge.yml) | PR | Dialogue knowledge assurance and diagnostic witness; inspect knowledge effects. |
| [`functional-access.yml`](../.github/workflows/functional-access.yml) | PR | Paired local access, actual offline ZIP, authority and historical contracts. |
| [`knowledge-triangle.yml`](../.github/workflows/knowledge-triangle.yml) | PR | Reciprocal knowledge trajectories, native provenance, finite campaigns and physical lesions. |
| [`memory-ranking.yml`](../.github/workflows/memory-ranking.yml) | PR | Ranking, membership and ablation boundaries against the pinned predecessor. |
| [`proposition-composition.yml`](../.github/workflows/proposition-composition.yml) | PR | Frozen proposition composition and runtime/source mutations. |
| [`recurrent-integral.yml`](../.github/workflows/recurrent-integral.yml) | PR | Recurrent reflection, counterfactual revision, exact successor and historical handoff. |
| [`surface-unification.yml`](../.github/workflows/surface-unification.yml) | PR | Shared local command, K2 parity, offline ZIP and source/authority boundaries. |
| [`response-assurance-mutations.yml`](../.github/workflows/response-assurance-mutations.yml) | Path-filtered PR, manual | Response, transaction, semantic, coordination and qualification mutants; read-only diagnostics distinguish failure from proof. |
| [`scientific-validation.yml`](../.github/workflows/scientific-validation.yml) | Path-filtered PR, manual | Protocol oracles, sharded semantic mutation executions, aggregated evidence; synthetic coverage is not general superiority. |

**How to read Actions:** open the PR Checks tab, confirm the exact HEAD SHA and event, then read the failing voting step and its diagnostic witness. A skipped diagnostic is not a passed voting test. Use the existing local command from the YAML to reproduce that counterexample before changing code. Do not retry an identical failure without a new hypothesis.

**Economy, not cosmetic grouping.** The current definitions retain 18 workflow files and 89 declared jobs, before matrix expansion. The earlier reference `bf5f7b2b2cf8b35945c17ba8bf0361eb7aaf44e2` measured the same counts. Eleven PR-only workflows share read-only repository permissions and contain 53 jobs; grouping them into one would yield eight workflow files but still 89 jobs. A physical grouping prototype was rejected by the source verifier. Seven specialist workflows repeat an equivalent census body: cognitive relevance, cognitive utility, dialogue composition adoption, functional access, memory ranking, proposition composition and surface unification. Seven local replays produced the same receipt. Removing six census/witness pairs would yield 77 declared jobs, but the prototype failed source-transition qualification. Push and PR also trigger some of the same voting workflows; those executions are distinct events, not automatically interchangeable.

**Disposition:** retain all workflow identities for now, including diagnostic witnesses. Their readable failure summaries are useful to a single maintainer. Consolidate only after matching triggers, dependencies, permissions, artifacts, failure propagation, required check identities and actual cost. The branch-protection readback is unavailable through the current integration; no check is certified redundant or disabled. This navigation is not a second CI configuration or an independent acceptance claim.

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
