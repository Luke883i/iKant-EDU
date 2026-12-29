> **Orientamento:** [Roadmap unica](ROADMAP.md) / [contratto canonico](../contracts/canonical-roadmap.json). Il percorso `src/server.mjs` è legacy 2025-06-18, mentre `src/m2-loopback.mjs` è un gateway separato 2026-07-28, locale, già testato con SDK v2. Il tutorial non autorizza deployment o installazione ChatGPT.

# First developer: iKant-EDU in 15 minutes (measurement target, not a proven result)

This is a **local** software smoke test, not ChatGPT installation and not proof of cognitive benefit. Source changes are gated by GitHub commit/tree and native tests, not by the prompt. The canonical navigation is [`README.md`](../README.md), [documentation index](INDEX.md), and the [merged PR1–46 architecture history](DEVELOPMENT_TRAJECTORY.md). All tracked Markdown documents are classified in the [register](DOCUMENTATION_REGISTER.md); the inventory is verified by `test/documentation-reticulum.test.mjs`; historical PR dossiers are not fresh release decisions.

## Start with the right three objects

1. **Product:** a proposed educational way to contest an accepted answer, with explicit provenance limits.
2. **Software:** one `cognitiveTurn`, `StateVault` writer, optional replaceable provider, local self-issued receipts, multiple adapters.
3. **Repository:** source, executable tests, 17 declared Gold responsibilities, documentation and history. A passed test is neither a public MCP deployment nor a ChatGPT connection.

## Maintain the AS-IS

For a single maintainer using CORA, practical value includes understanding a change, locating the owner, reproducing a counterexample and recovering the previous source. These are engineering goals, not an independently measured onboarding or scientific benefit. Use the existing software before adding mechanisms.

| Need today | Use | Boundary |
| --- | --- | --- |
| Inspect a governed answer or revision | Local demo or Session Chat; cognitive responsibility map | A receipt verifies a software event, not world truth. |
| Run the software distribution | K1 runtime package; demo, Session Chat, MCP or local HTTP as authorized | The current K1 inventory includes the V6 and K4 comparator modules; it is not a maintenance checkout. `npm test` rejects an absent suite. Other maintenance commands may lack their inputs. |
| Use ChatGPT | Separate Project handoff or configured MCP client | Installed Host, OAuth, deployment and real client acceptance require external evidence. |
| Change a feature | Authentic Git checkout, affected owner, current and negative tests | Keep full voting checks for acceptance. Do not equate an isolated green result with all-green CI. |
| Reproduce historical evidence | Historical tests, archived sources and original Git ancestors | A successful historical replay is not current product admission. |

**Stop rule:** preserve useful, sufficiently qualified behavior. Acknowledge tolerable limitations and record optional refinements as future work; do not silently retire existing requirements. Fix actual regressions, authority or state violations, false assurance and unmet necessary gates before acceptance. For ordinary maintenance start with the affected native oracle; expand coverage when a consumer or counterexample requires it. Scientific superiority, real Host acceptance and release are separate decisions. The canonical roadmap remains binding; this guide is not a new approval or policy.

## Reproduce one verified turn

Requires Node.js **22.13+** (CI/source pin: [`.node-version`](../.node-version), Node 22.24.0), npm and an authorized complete repository checkout. **Do not commit credentials**.

```sh
npm ci
npm run demo
```

The MCP stdio transport is started via `npm run mcp`. It reads JSON-RPC lines on stdin. For a local JSONL session use `npm run session-chat` and send a line:

```json
{"text":"Quali limiti ha una ricevuta software?","requestId":"developer-001","session":"dev"}
```

The `reader_html` field is **optional operator opt-in** using `IKANT_SESSION_READER_HTML=1 node src/session-chat.mjs`; it is not installed in ChatGPT. The ordinary result includes an accepted answer and local receipt. `ESITO | A | B | PROVA | EDGE | NEXT` are a presentation contract; `A` must not be populated from an unverified Host guess.

## Assurance quick-start

**Build, inspect, verify and challenge.** Use an authorized clean **full Git checkout** (not the runtime tar or Project ZIP), the pinned Node version, npm, Git, Python 3 and the native build tools (GNU tar/gzip). The following POSIX shell commands work from the repository root; the aliases call the existing K1 owners directly. No provider, deployment, release or legal approval is required or granted for local verification.

```sh
npm ci
HEAD_SHA=$(git rev-parse HEAD)
TREE_SHA=$(git rev-parse 'HEAD^{tree}')
npm run assurance:build -- --expected-head="$HEAD_SHA" --expected-tree="$TREE_SHA"
npm run assurance:verify -- --expected-head="$HEAD_SHA" --expected-tree="$TREE_SHA"
```

| Task | Owner and output | Boundary |
| --- | --- | --- |
| `npm run assurance:build` | [K1 builder](../scripts/k1-build.mjs): `dist/ikant-edu-runtime.tar.gz`, `ikant-edu-sbom.cdx.json`, `ikant-edu-release-manifest.json`, `ikant-edu-build-evidence.json` | Tracked source/npm only, not installed software. |
| `npm run assurance:verify` | [K1 verifier](../scripts/k1-verify-build.mjs): requires both exact Git pins as above; success `PASS_SCOPED_LOCAL_DIGEST_NOT_SIGNATURE` | Local integrity, not a trusted signature. Use `--out=...` on both commands for an alternative output directory. |
| `npm run assurance:test` | [K1 native tests](../test/k1-build.test.mjs): positive, negative and evidence-index cases | Does not replace full CI. |
| `npm run assurance:falsify` | [K1 physical build mutants](../scripts/k1-build-mutants.mjs): named lesions and survivor result | Existing physical build campaign, not every mutation campaign in the repository. |
| `npm run assurance:evidence` | [K1 evidence verifier](../scripts/k1-verify-build.mjs): current-main index, live replay and optional capture | Requires authenticated read-only GitHub CLI access, a clean exact official main checkout, current successful hosted witnesses and unexpired artifacts for capture. Not available on a candidate as official evidence. |

For machine-readable output, use npm's silent mode. On an authorized exact **official main** checkout after integration, not on a candidate branch:

```sh
npm run --silent assurance:evidence -- --head="$(git rev-parse HEAD)" > /tmp/ikant-index.json
npm run --silent assurance:evidence -- --head="$(git rev-parse HEAD)" --verify=/tmp/ikant-index.json
```

Use a new authorized destination outside the checkout for `--capture=/absolute/new-directory`; its `evidence/` contains the original K1/FIELD archives, index, capture receipt, attestation JSONL and SHA256SUMS. Exit 2 means the index has unresolved evidence; exit 1 means verification or acquisition failed. Do not treat either as success or retain an unqualified index as an accepted fascicle. See the [K1 dossier](K1_ASSURANCE.md#continuous-evidence-index-post-pr182) for capture, signature verification, expiry and custody. No token, private state or logs containing secrets belong in the repository.

**Continuous SBOM Assurance (CSBOMA / Living SBOM):** use the same verifier to create a fresh, exclusive generation directory (never overwrite an earlier observation):

```sh
npm run --silent assurance:verify -- --living-sbom --head="$HEAD_SHA" --tree="$TREE_SHA" --out=/absolute/new-generation --previous=/absolute/older-generation/generation
```

Omit `--previous` on the first observation. Exit 0 = current **local** source generation, exit 2 = alert (including successfully repaired stale evidence) or requalification required, exit 1 = invalid input or unavailable acquisition. Inspect `receipt.json`; a successful rebuild is under `generation/`. A newly declared npm dependency outside the existing zero-NPM policy creates an unqualified lock-only candidate using `npm sbom`, when available, under `unqualified-npm-sbom.cdx.json`; never install or admit it automatically. Do not publish that private file without review. The daily K1 observation checks current-main push evidence, expiry, original signed bytes and npm advisories; it does not sign, deploy or renew legal authority. See [Living SBOM](K1_ASSURANCE.md#living-sbom-continuous-assurance).

**Official evidence:** [K1 workflow](../.github/workflows/k1-provenance.yml), [FIELD workflow](../.github/workflows/session-handoff.yml), [K1 contract](../contracts/k1-global-dod.json), [current GitHub Actions](https://github.com/Luke883i/iKant-EDU/actions). Verify exact SHA/ref, successful steps, subject and signature, not a green icon alone. A CycloneDX source BOM and a scoped npm audit are not complete runtime inventory or legal conformity. The existing independent 15-minute developer benchmark remains NOT_RUN.

## Repository map

The root separates the running product from the workshop that maintains and qualifies it. Open only the relevant owner; the size of the test or contract inventory does not imply a second runtime. Each row explains why the object remains and what to do with it. The list describes tracked root items, not ignored local state or the Git database.

| Root item | Why it exists | How to use it |
| --- | --- | --- |
| [`src/`](../src/) | The single cognitive software and access adapters; includes research comparators currently packaged by K1 | Start with the owner map below; run the affected native oracle. |
| [`ontology.json`](../ontology.json) | Functional constitution and authority boundaries | Read before changing cognition, state or permission; do not treat it as an approval. |
| [`project/`](../project/) | ChatGPT Project instructions, installation and presentation | Follow INSTALL_SESSION_CHAT; verify actual Host installation separately. |
| [`assets/`](../assets/) | Branding, presentation/export resources and optional client package inputs | The two [plugin inputs](../assets/ikant-cognitive-gateway/) are not a second core; the preparer generates the distribution layout. |
| [`contracts/`](../contracts/) | Current and historical machine-readable engineering obligations | Read the affected contract and its native consumer; canonical roadmap owns current development order. |
| [`docs/`](../docs/) | Human reference, generated views and runbooks | Start with INDEX and this guide, not every specialist dossier. |
| [`scripts/`](../scripts/) | Build, audit, recovery, scientific and mutation tools | Run only the purpose-specific command from a complete checkout. |
| [`test/`](../test/) | Native positive and negative oracles, including historical replay and experimental fixtures | Start with an affected test; full suite remains a gate. |
| [`checks/`](../checks/) | Specialist independent corpora and controls with existing path consumers | Follow the named study or CI step; separate from the default test glob. |
| [`archive/`](../archive/) | Scientific memory and superseded contracts/tools, some needed by historical replay | Use archived documents and exact Git ancestry; not ordinary cognitive input. [Research memory](../archive/research/README.md) is a historical report recovered from PR131; named external archive originals remain unverified. |
| [`.github/`](../.github/) | GitHub Actions workflow definitions | Use the matching workflow file and actual Actions results. |
| [`.codex/`](../.codex/) | Optional coding-agent WorkOS MCP configuration | Only the authorized agent/identity setup uses it; no implicit grant. |
| [`README.md`](../README.md) | Human landing page | Start here; select product use, maintenance or evidence. |
| [`AGENTS.md`](../AGENTS.md) | Raccordo con CORA: agent governance and reconciliation | Before editing, pin BASE/HEAD, derive obligations and replay evidence. |
| [`package.json`](../package.json) | Node entry points and maintenance commands | Use npm run to choose a command; runtime archives do not include every maintenance input. |
| [`package-lock.json`](../package-lock.json) | Reproducible dependency resolution | Use npm ci in the matching authorized checkout. |
| [`.node-version`](../.node-version) | Runner version pin | Match the CI version before qualifying a successor. |
| [`render.yaml`](../render.yaml) | Conditional hosting blueprint | Read the sealed staging runbook; this file is not a deployment authorization. |
| [`.gitignore`](../.gitignore) | Excludes local state, credentials and generated output from Git | Keep secrets and temporary artifacts outside commits. |

## Verification by purpose

| Purpose | Command | Boundary |
| --- | --- | --- |
| First local smoke | `npm run demo` | Not a deployment or external evaluation. |
| Selected current runtime | `npm run test:current` | A scoped fast feedback suite; not complete coverage. |
| Historical source and research replay | `npm run test:history` | Authentic Git ancestry and the declared history inputs. |
| Full native gate | `npm test` | Complete checkout; all default native tests remain required. |
| Physical falsification | `npm run falsify` | Complete checkout; inspect the named negative oracles. |
| Reference and release integrity | `npm run atlas:check`, `node --test test/mcp-release-gate.test.mjs`, `node scripts/mcp-release-audit.mjs --check` | Source and local runtime evidence, not release authority. |

Historical experiments and the pinned pre-PR65 migration aid are in [`archive/legacy/research/`](../archive/legacy/research/); the current test glob still executes their retained oracles. Do not run that migration aid on current main. Archived documents may cite original Git paths. The composition models now live in `test/fixtures/compositional-epistemic/`; historical paths remain in Git evidence, not in the active root. The historical source manifest is recovered from its exact pinned Git blob, not copied into a second active register. Missing history fails closed; ordinary runtime does not read it. The current and history commands are subsets, not independent votes and not substitutes for the full gate. Run the affected tests first, then the full required checks before review.

## Raccordo con CORA

CORA is the complementary development method used with iKant, not a second cognitive runtime. The [separate CORA repository](https://github.com/Luke883i/cora) owns its method and optional CLI; [AGENTS.md](../AGENTS.md) owns the local adoption contract. The canonical roadmap and target-native tests remain iKant's authorities. An agent can help a single non-specialist maintainer navigate this bridge without having to reconstruct every historical experiment.

1. State the observable product outcome and what must never change. Read the actual target BASE, HEAD, CI and affected owner; derive the necessary AND obligations backwards.
2. Select a reversible slice. Record positive and negative tests, effects, surviving counterexamples and rollback. Run only on an authorized runner; distinguish local source, target execution and external evidence.
3. Reconcile the existing roadmap packet and source census, read back the real commit, and report ESITO / A / B / PROVA / EDGE / NEXT. A chat instruction does not install CORA-ENGINE or prove execution. The optional CLI must be pinned and actually run before claiming its receipt.
4. Stop at sufficient engineering adequacy: maintain useful AS-IS, explain limits and optional refinements, correct actual regressions. Independent review, merge, release and operator consent remain separate.

## Which contract has authority?

Read only the affected obligation before editing. A JSON filename or historical label does not make the entire document a runtime policy.

| Question | Existing authority or evidence |
| --- | --- |
| What must iKant preserve? | [Ontology](../ontology.json): functional responsibilities, one writer, opt-in persistence, no autonomous authority |
| What may an ordinary turn or recovery do? | [Transaction recovery](../contracts/session-transaction-recovery.json), [decision control](../contracts/decision-control-admission.json), and their native consumers; guarded control remains shadow by default |
| What is the current development plan? | [Canonical roadmap](../contracts/canonical-roadmap.json): the sole plan, not an operator grant |
| What establishes current source or historical continuity? | [Source transition manifest](../contracts/repository-simplification-decisions.json) and [reader contract](../contracts/documentation-reader-dod.json): independently fixed predecessors, declared successors, local tests and open external conditions |
| Which claims remain experiments? | [Scientific validation](../contracts/scientific-validation.json), [same-model comparison](../contracts/v6-same-model-dod.json), and [research backlog](../archive/research/README.md#reopening-rules): not operating authority or product admission |

Mixed contracts can contain a present invariant and historical measurements. Preserve both, but do not infer a live obligation or a new permission from a historical result. The cognitive diary is a product responsibility with its own consent boundary; it is not the research backlog.

## Continuous integration

The **minimum local entry point**, not a substitute for the voting suite, is `npm run test:current`. Run `npm test` and `npm run falsify` before proposing a change; `npm run test:history` explicitly replays archived witnesses. Build/receipt, deployment and external acceptance remain separate. Use the actual workflow files as execution authority; this table is their role-based navigation, not a second CI configuration.

| Workflow | When it runs | Why it exists / what to inspect |
| --- | --- | --- |
| [`ci.yml`](../.github/workflows/ci.yml) | Push + PR | Main voting native suite, roadmap reconciliation, scientific/historical mutants and official SDK; start here for the first failing oracle. |
| [`product-delivery.yml`](../.github/workflows/product-delivery.yml) | Push + PR | Delivery-specific native AND and physical falsification; not deployment approval. |
| [`k1-provenance.yml`](../.github/workflows/k1-provenance.yml) | Push + PR; daily main-only read-only monitor | Deterministic build, CycloneDX schema, bounded npm audit, physical denials, OIDC signed artifact and independent downloaded verification; periodic freshness and custody alerts. |
| [`session-handoff.yml`](../.github/workflows/session-handoff.yml) | Selected branch pushes, schedule, manual | Offline ZIP build, received artifact verification and K1/FIELD join; actual Host setup is separate. |
| [`k3-s0-operator-probe.yml`](../.github/workflows/k3-s0-operator-probe.yml) | Manual | Sealed HTTP staging probe; operator-only readiness, no deployment grant. |
| [`central-cognition.yml`](../.github/workflows/central-cognition.yml) | PR | Native central cognition, duty contrasts and physical lesions; inspect answer changes and witnesses. |
| [`cognitive-relevance.yml`](../.github/workflows/cognitive-relevance.yml) | PR | Paired decision, memory and revision studies; inspect oracle, shard aggregate and uncertainty. |
| [`cognitive-utility.yml`](../.github/workflows/cognitive-utility.yml) | PR | Frozen native paired utility and physical falsification; not independent benefit. |
| [`dialogue-composition-adoption.yml`](../.github/workflows/dialogue-composition-adoption.yml) | PR | Exact predecessor dialogue adoption and answer contrasts; historical bytes matter. |
| [`dialogue-knowledge.yml`](../.github/workflows/dialogue-knowledge.yml) | PR | Dialogue knowledge assurance and diagnostic witness; inspect knowledge effects. |
| [`knowledge-triangle.yml`](../.github/workflows/knowledge-triangle.yml) | PR | Cognitive and Surface Assurance: knowledge triangle, functional access, memory ranking, proposition composition and surface unification; five independent domain recipes, one common historical source job and explicit scheduler-result AND. |
| [`recurrent-integral.yml`](../.github/workflows/recurrent-integral.yml) | PR | Recurrent reflection, counterfactual revision, exact successor and historical handoff. |
| [`response-assurance-mutations.yml`](../.github/workflows/response-assurance-mutations.yml) | Path-filtered PR, manual | Response, transaction, semantic, coordination and qualification mutants; read-only diagnostics distinguish failure from proof. |
| [`compositional-epistemic.yml`](../.github/workflows/compositional-epistemic.yml) | PR | Bounded composition models and physical counterexamples. |
| [`scientific-validation.yml`](../.github/workflows/scientific-validation.yml) | Path-filtered PR, manual | Protocol oracles, sharded semantic mutation executions, aggregated evidence; synthetic coverage is not general superiority. |

**How to read Actions:** open the PR Checks tab, confirm the exact HEAD SHA and event, then read the failing voting step and its diagnostic witness. A skipped diagnostic is not a passed voting test. Use the existing local command from the YAML to reproduce that counterexample before changing code. Do not retry an identical failure without a new hypothesis.

**Economy, not cosmetic grouping.** This candidate contains 15 workflow definitions. Four former PR-only paths (`functional-access.yml`, `memory-ranking.yml`, `proposition-composition.yml`, `surface-unification.yml`) are retained in Git history, not active configuration. The existing knowledge-triangle owner now runs their distinct native and physical oracles. The repository-simplification and decision-control tests execute in `Historical Source Assurance` once per grouped PR run, independently of the unchanged full Product Integrity suite. Four identical current-tree census producers and their echo witnesses are represented by one; the separate verified knowledge receipt, explicit candidate proposal and committed-receipt check remain. The `Cognitive and Surface AND` job must observe success for all eleven native producers; skipped, failed or cancelled producers cannot substitute for success. Diagnostic witnesses are not votes. Check names/run identities change: before accepting this candidate, the repository owner must qualify the effective required checks, replacing retired checks with this AND and retaining Product Integrity and the other independent gates. No permission, merge, or release approval follows from grouping. A shared producer is not independently authenticated by its result; the separate native suite remains necessary. The historical source files and test semantics remain intact.

## Software anatomy

The [historical repository inventory](#historical-repository-inventory) identifies 21 modules at the named source tree. These disjoint engineering groups classify source ownership, not independent minds or measured execution costs. Each module is listed once; the same module may serve several responsibilities.

| Module family | Modules in `src/` | Files | Size (kB) | Responsibility |
| --- | --- | ---: | ---: | --- |
| Cognition and policy | `core.mjs`, `faculties.mjs`, `decision-control-admission.mjs`, `focus-trust-policy.mjs`, `cognitive-backlog.mjs` | 5 | 360.398 | Admission, reasoning, bounded revision and evidence controls. |
| State and transactions | `store.mjs`, `governed-session.mjs`, `witness-fence.mjs` | 3 | 51.514 | Authorized writer, replay, consent, optional witnesses. |
| Session and presentation | `session-chat.mjs`, `session-bootstrap.mjs`, `oneshell.mjs`, `oneshell-visual.mjs`, `shared-ux-projection.mjs` | 5 | 98.176 | Local session, verified source acquisition, six-slot projection and parity. |
| Transport and identity | `server.mjs`, `m2-loopback.mjs`, `m2-identity.mjs`, `m2-workos-identity.mjs`, `render-ingress.mjs`, `k3-release-candidate.mjs` | 6 | 76.169 | Legacy and modern transport, authentication and release boundaries. |
| Language and comparison | `openai-responses.mjs`, `paired-llm.mjs` | 2 | 26.592 | Optional language provider and local research comparator; not a second cognitive core. |
| **Total** | | **21** | **612.849** | Tracked software, not a deployment. |

**Distribution is a different perimeter.** At the historical source snapshot, [K1 builder](../scripts/k1-build.mjs) selects 40 source files (1304.363 kB uncompressed) plus two generated manifest/SBOM files. The [Project handoff builder](../scripts/build-session-handoff.mjs) selects 26 tracked inputs (1179.137 kB) plus a generated source lock, for 27 ZIP objects; At the same authentic snapshot, OneShell 1.0.134 FIELD3_HOST_EXTENSION/3 selects 35 tracked inputs (1561.633 kB) plus the lock, for 36 ZIP objects. Historical /2 selects 33 tracked inputs (34 ZIP objects), and /1 selects 29 tracked inputs (30 ZIP objects); their historical measurements remain in Git. The legacy profile remains supported; the Atlas is separate. The two inventories overlap. Neither is the complete maintenance checkout. These source measurements exclude archive headers and compression; regenerate the respective builds for exact-HEAD artifact sizes. A package does not prove installation, deployment, independent utility or permission.

The product is the governed answer and permitted revision experienced by the user; the core and its adapters realize that behavior. Research comparators and assurance fixtures are not additional product capabilities.

## Historical repository inventory

> MCP Apps measurement at the exact PR198 predecessor tree before this table. The [PC/1 historical measurement (606 files)](https://github.com/Luke883i/iKant-EDU/blob/6ec85f74ab14620f4ab4b910c470138d5bc1696b/docs/MCP_FIRST_DEVELOPER.md#historical-repository-inventory) remains preserved. The [DPI/1 historical measurement (605 files)](https://github.com/Luke883i/iKant-EDU/blob/1a67d13712aaaa77781c2981036dc70cc99b9dc5/docs/MCP_FIRST_DEVELOPER.md#historical-repository-inventory) remains available. The [MES historical measurement (603 files)](https://github.com/Luke883i/iKant-EDU/blob/552cb99ca6df25c49b30b3e7882e51336d3b9fe7/docs/MCP_FIRST_DEVELOPER.md#historical-repository-inventory) and the [R4 historical measurement (607 files)](https://github.com/Luke883i/iKant-EDU/blob/1eeed69cec8917083bd9ee71cc866abb0ccd68ed/docs/MCP_FIRST_DEVELOPER.md#historical-repository-inventory) remain unchanged at their own sources. The table describes the named tree, not the live byte count of a later checkout. Regenerate the census for current evidence.

| Open | Files | Size (kB) | Purpose |
| --- | ---: | ---: | --- |
| [`src/`](../src/) | 21 | 612.849 | Core, state, access, presentation, comparators. |
| [`contracts/`](../contracts/) | 90 | 1460.947 | Rules, qualification, historical evidence. |
| [`project/`](../project/) | 5 | 362.650 | ChatGPT Project instructions and presentation. |
| [`assets/`](../assets/) | 6 | 50.760 | Branding, export and [client inputs](../assets/ikant-cognitive-gateway/). |
| [`test/`](../test/) | 224 | 3003.267 | Native tests and experimental fixtures. |
| [`checks/`](../checks/) | 8 | 134.814 | Specialist oracles and falsifiers. |
| [`scripts/`](../scripts/) | 155 | 1395.829 | Build, verify, maintain and recover. |
| [`.github/`](../.github/) | 15 | 167.551 | [CI workflows](../.github/workflows/). |
| [`docs/`](../docs/) | 53 | 829.534 | Explanations, runbooks, evidence. |
| [`archive/`](../archive/) | 21 | 138.701 | Scientific memory and historical replay. |
| [`.codex/`](../.codex/) | 1 | 0.056 | Optional agent configuration. |
| Root files | 8 | 67.915 | [Constitution](../ontology.json), entry points, configuration. |
| **Total** | **607** | **8224.873** | Complete tracked repository. |

Snapshot tree `b8c5dd7c07aa728e60efdbc8b922f0e1c2728d82` (before this table); decimal kB, all Git blobs including hidden files; excludes history, output, RAM, compression. Reproduce: `git ls-tree -r -l b8c5dd7c07aa728e60efdbc8b922f0e1c2728d82`.

**Software:** 21 modules, 247.827 kB cognitive core; [module anatomy and distribution boundaries](MCP_FIRST_DEVELOPER.md#software-anatomy).

[Every root item explained](MCP_FIRST_DEVELOPER.md#repository-map) · [CI, workflow by workflow](MCP_FIRST_DEVELOPER.md#continuous-integration) · [Raccordo con CORA](MCP_FIRST_DEVELOPER.md#raccordo-con-cora). [Developer guide](MCP_FIRST_DEVELOPER.md) · [register](DOCUMENTATION_REGISTER.md) · [Assurance quick-start](MCP_FIRST_DEVELOPER.md#assurance-quick-start) · [Living SBOM/CSBOMA](K1_ASSURANCE.md). Historical assurance requires archive and authentic Git. [Earlier anatomy](https://github.com/Luke883i/iKant-EDU/blob/569d44b2e2c5def3ecdf134bb3b72f4bcda33e0d/README.md): reported, NOT_ATTESTED.

## What to change and who owns it

| Task | Owner source | Regression oracle | Required anti-example |
| --- | --- | --- | --- |
| Cognitive language/plan | `src/core.mjs`, `src/faculties.mjs` | `test/e2e.test.mjs` and W2 golden tests | unchanged receipt/permissions |
| Memory, replay, consent | `src/store.mjs` + caller adapter | `test/pr3-session-chat.test.mjs` | duplicate request no new A |
| JSONL endpoint | `src/session-chat.mjs` | `test/w4-reader-provenance.test.mjs` | untrusted client cannot enable opt-in |
| Legacy 11-tool MCP | `src/server.mjs` | `test/mcp-release-gate.test.mjs` | public bind, false approval rejected |
| Modern M2 one-cognitive-tool boundary | `src/m2-loopback.mjs`, `src/m2-identity.mjs`, `src/render-ingress.mjs` | `test/m2-loopback.test.mjs`, `test/render-oauth-resource.test.mjs` | forged bearer, wrong audience or extra tool rejected |
| Private plugin + shared six-slot parity | `assets/ikant-cognitive-gateway/`, `src/shared-ux-projection.mjs` | `test/k4-plugin-project-shared-ux.test.mjs`, `test/prepare-ikant-plugin.test.mjs` | replay/forged A cannot create a second answer or installation claim |
| Six-slot presentation | `src/oneshell.mjs`, `src/oneshell-visual.mjs` | `test/w3-cross-boundary-projection.test.mjs` | fake A/forged frame rejected |
| Generated Gold Atlas | `src/core.mjs#atlasText` + `docs/REFERENCE_GOLD_ATLAS.md` | `npm run atlas:check` | missing/duplicated marker rejected |
| Documentation landing | `README.md`, `docs/INDEX.md` | `test/readme-reticular.test.mjs` | stale or broken link rejected |
| Release/attestation | CI and operator infrastructure | this contract + independent attestation | self-issued SHA is not trusted signature |

## Two explicit traps

`npm run http` is **loopback-only**. `IKANT_HOST=0.0.0.0` currently fails intentionally, and the bearer protected health endpoint is not a Render readiness probe. **Do not deploy by changing these variables**. Read [MCP readiness](MCP_RELEASE_READINESS.md) and the [conditional Render plan](MCP_RENDER_GATES.md).

The **legacy** protocol constant is `2025-06-18`; the **modern M2 loopback** declares `2026-07-28` and headless `ikant_turn`; negotiated MCP Apps adds the presentation-only `ikant_render` and one canonical resource. The [PR46 scaffold and parity tests](K4_CHATGPT_PLUGIN_PROJECT_PARITY.md) reuse this core but do not install ChatGPT or activate the sealed [Render staging](MCP_RENDER_GATES.md). A real external OAuth issuer, consent/revocation, signed deployed artifact and client trace are still required; a local `tools/list` is not native ChatGPT discovery.

## New developer benchmark protocol (external)

Two independent developers who have not worked on this project follow only the README and this page. Record starting time, time to successful local verified `A`, errors encountered, number of files consulted, tool calls, questions asked and whether each developer can correctly distinguish (a) core receipt (b) remote deployment (c) ChatGPT installation. Target is **median <=15 minutes, zero critical false authority claims**, but the baseline is **NOT_RUN** until actual external participants complete the trial. Supplement with static metrics from `scripts/mcp-release-audit.mjs`; static checks are not human comprehension.

## From a requested change to evidence

A product outcome is not a source or runtime receipt. Begin with the actor, observable result, forbidden effect, state/restart behavior and acceptable cost. For example, a correction must remain contestable in the authorized session; a matched duplicate request must not create another write. Follow [the turn's mechanisms and counterexamples](COGNITIVE_RESPONSIBILITIES.md#follow-one-turn-from-purpose-to-accepted-state) to locate the source owner and native test.

Before changing an owner, pin BASE and HEAD, inspect callers, readers, writers and historical tests, then choose a reversible slice. Read back blob, tree and commit; record the exact tested SHA. Record runner, command, exit, oracle, surviving counterexample and exact revision. Distinguish finite in-memory models, physical source mutations, native execution and human outcomes. A green check closes only its own gate. A digest identifies bytes; verified signatures require a trusted identity, policy and subject. Build artifacts, dependency inventory, provenance, independent review and deployed smoke/recovery evidence are separate obligations where applicable. Do not infer branch protection, release authority or certified compliance from repository content.

For the next maintainer, record what must stay true, how to disprove it, what remains unknown and rollback. A prompt or ZIP alone cannot execute Node; an external coding agent needs the actual task packet and independently granted tools. The developer benchmark above remains external: assisted execution does not establish unaided comprehension or transfer.


### Consult the actual documentation in a local turn

Send **documentazione iKant: turno** or **iKant documentation: reassessment** to an authorized local Session Chat or MCP turn. Use **iKant documentation: model** to list actual section selectors, including **iKant documentation: model#scientific-posture** for the current scoped scientific comparison. These are explicit repository-reference requests, not permission to browse arbitrary files. A complete, matching installation must contain the selected Markdown and reader contract; the core reports unavailable rather than fabricating a citation if they are missing or drifted. See [the bounded navigation mechanism](COGNITIVE_RESPONSIBILITIES.md#consult-the-documentation-from-the-cognitive-core). The result is a local answer with the ordinary receipt, not a new tool, external proof or deployed feature attestation.

For bounded natural retrieval, try **According to iKant documentation, how do you rehearse a suspended rule?** The core searches the existing bilingual capability descriptions and declines ambiguous matches. Run `node --test test/documentation-reticulum.test.mjs` for the targeted local oracles, and `npm test` and `npm run falsify` for inherited behavior. The reproducible runtime build must include the same five selected reference files, not a copied corpus. `IKANT_DOCUMENTATION_MODE=OFF` is the operator rollback; it is not a request argument.

## V9.4 candidate identity qualification

A single core-owned immutable projection is initialized before first qualified turn. The response observation and existing receipt bind the same digest, and the language bridge rejects a changed packet before rendering instructions. Existing StateVault, grants, A ownership and route boundaries are preserved. `IKANT_IDENTITY_PROJECTION_MODE=OFF` rolls back the slice; old and new receipts must be verified in the appropriate exact source/profile epoch. Test fresh and next turns, provider and direct outputs, omitted or forged witnesses, and offline handoff.

The drift regression covers both ON-to-OFF and OFF-to-ON during an asynchronous provider call; reject `IDENTITY_PROFILE_DRIFT` before commit. Restart or requalification requires the correct source/profile epoch; do not silently replay.

## V9.5 candidate falsification and release boundary

Native test `test/identity-behavior-coherence.test.mjs`: twelve exact queries, two adverse fixture completions, witness substitution and downgrade, rehashed subject and memory opt-in spoof, scope preservation and recurrence. Use the existing owner and source/profile epoch; do not make a historical receipt valid under a new epoch by accepting caller-selected metadata. Reconcile all receipt consumers, exact predecessor migration and historical tests in an authentic Git checkout, then native roadmap prepare/verify, census, official handoff and CI. A fixed synthetic provider cannot qualify same-model token-matched benefit. Keep the candidate distinct from installed Project sources and live sessions until all mandatory gates have witnesses.

### OneShell 3.1 Host presentation successor

Use the existing FIELD/3 projection and public RAW planner, now composed through `prepare_v31_frame`. See [the presentation owner](../project/ONESHELL_PRESENTATION.md#os31--active-presentation-successor-compatible-field3-release-qualification-open) and [the verified installation guide](../project/INSTALL_SESSION_CHAT.md). Permanent visual identity is not cognitive admission; the machine ABI, CANARY, state and diary boundaries stay unchanged; the /3 handoff adds the two Host components. `test/oneshell-v31-adoption-test.py` exercises the received package with a synthetic isolated Node session and typed recipe capture, not native ChatGPT. Preserve the inherited full voting checks and source lineage; actual installed Project, compact pixel placement, accessibility and independent review remain open.

OneShell /3 now exposes a read-only `oneshell_reference` operation on the verified private carrier socket. It composes canonical local HTML with the original PNGs without selecting RAW or enabling network, verifies the live pin and locked helpers, and rejects stale/unbound A. Native ChatGPT composition, private diary delivery and independent CANARY grants remain separate external acceptance leaves. The same 36-entry handoff distributes the implementation; no additional Core responsibility or installation authority is introduced.

## Assurance Evidence Bridge (AEB/1) — CORA development adapter

AEB is a passive maintenance boundary, not a cognitive responsibility, new runner, or source of approval. The existing Product Integrity job prepares a partial expected registry from the exact checkout's `ontology.json` and literal Gold declarations in `test/e2e.test.mjs`, and the selected IDs from the original `test/falsify.mjs`. Public IDs hash the exact declared title and path; a rename requires reconciliation. Neither a source declaration nor a matching title establishes execution identity or Gold acceptance. The full native suite still votes once through the original pipeline; the physical campaign still votes once through the original npm command. The existing report owner retains its exact JSON from that invocation; diagnostics never rerun it. Exit capture records the original command and tee statuses separately and returns the original voting status. Missing physical execution stays unobserved, invalid physical capture does not erase the native trace.

Use `python3 -I -B scripts/aoa-retain.py prepare --root PRIVATE_DIR --run-id N --run-attempt N` before the native invocation, and the same options with `finish` afterward. PRIVATE_DIR must be an operator-controlled existing private directory. The native pipeline writes `ikant-native-test.log` and `ikant-native-exit` (two decimal codes: npm and tee). The original physical owner writes `ikant-falsify.log` only with IKANT_AEB_CAPTURE=1 and RUNNER_TEMP=PRIVATE_DIR; the shell records `ikant-falsify-exit` (npm code and zero). No partial selected mutation campaign is qualified. AEB checks the prepared declaration against current committed Git, retains fixed filenames exclusively, and writes manifest and READY plus a separate pin file. Failure, missing input, changed declaration or bounds produce UNAVAILABLE; there is no overwrite, parser duplication, rerun or substitute vote. The job_id=1 is a declared slot for the existing test job, not an authenticated GitHub numeric job ID; the commit is actual checkout HEAD (a PR merge checkout need not be its branch tip).

The output directory `aeb-capture` and `aeb-pins.json` match CORA PR126's candidate Bound Capture contract. Keep the original pins independently (the producer's copy alone is not independent authentication); use the original Git checkout and CORA `workflow-audit REPO --revision COMMIT --observation-contract aeb-pins.json --observation-log aeb-capture`, then `verify-workflows` or the existing portable One-Run with a target-owned profile. CORA adoption is conditional on the compatible runtime being available; PR126 is not a merged dependency. AEB does not install CORA. TAP /1 is limited to 256,000 bytes and a flat profile; the Gold registry is intentionally partial. Retain original TAP and physical JSON up to 4 MiB each; a TAP trace beyond the 256,000-byte /1 consumer limit is raw-only, explicitly CORA_FLAT_LIMIT_EXCEEDED. It is not a replay claim. Larger transport inputs are unavailable. Nested, unknown and dynamic cases are not silently truncated or upgraded; structured capture/partitioning require separately qualified need. No new Gold registry or external claim is added.

Raw export is disabled by default; only the repository owner's explicit IKANT_AEB_EXPORT=1 variable on a main push permits the existing pinned upload action to publish the retained files for seven days. Review raw logs and data exposure before enabling it, especially on a public repository. Capture is non-voting; explicitly enabled artifact delivery uses the ordinary upload action and may fail the workflow on delivery error, without altering the recorded native exit or original test step. No continue-on-error exception is added. Artifact delivery does not authenticate the producer. Keep private inputs and separately observed pins for replay. To roll back, revert the adapter slice (including the two scoped historical CI oracle updates); disable export by removing the variable. Existing source and cognitive acceptance, K0-K5, handoff, diary and OneShell are unchanged in behavior. No release or independent approval follows.

DoD (AND): pre-run source identity and expected IDs; original byte/exit retention; no physical diagnostic rerun; fail closed on changed/missing/oversized input; producer/consumer replay and no new authority; 10,000 finite adverse context combinations plus native voting controls; inherited native and received-package CI, source census, independent review and external consumer proof. The finite matrix is not 10,000 physical code lesions or an authenticity claim.

## MCP Apps profile — scoped candidate

The headless M2 catalog remains one tool. A negotiated MCP Apps profile adds only `ikant_render` (presentation, not cognition) and one canonical HTML resource. See [K4 profile](K4_CHATGPT_PLUGIN_PROJECT_PARITY.md).
