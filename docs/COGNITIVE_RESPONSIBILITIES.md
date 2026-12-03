# Functional responsibilities of iKant-EDU

The product declares **17 functional responsibilities**. These are engineering
responsibilities and checks, **not** 17 independent minds, autonomous agents,
proven cognition or separate trainable neural networks.

## Business-facing interpretation

- **Evidence and memory:** keep source family, provenance, freshness and
  selective withdrawal separate from unsupported factual claims.
- **Forecast commitment:** record a local prediction before a subsequently
  caller-attributed outcome is available; preserve the original forecast.
- **Belief-revision record:** represent an evidenced, reversible correction
  without rewriting the original statement or claiming objective world truth.
- **Decision impact:** test whether a permitted subsequent answer, refusal or
  request for verification actually changes after the revision.
- **Intent, social context and self-description:** apply scoped behavioral rules,
  not claims of subjective consciousness or authority.

The authoritative machine-readable source remains [`ontology.json`](../ontology.json).
The generated, version-bound technical view remains the
[17-responsibility reference (historical Gold Atlas)](REFERENCE_GOLD_ATLAS.md).
`gold`, `goldId`, `GOLD_IDS`, the `g_*` identifiers and the K2 source contracts are
**compatibility identifiers**, not a recommended naming scheme for people.
Renaming the wire schema without aliases requires a distinct producer/consumer
migration and native product acceptance.

## Two views of the same cognitive model

A language model can formulate an answer. Its isolated call does not ensure a persistent register of **which source supported which claim**, **what contradicted it**, or **why a later software decision changed**. iKant adds explicit, bounded rules and state **outside neural weights**. A revision can affect a subsequent decision without retraining the LLM: state-based adaptation, **not neural learning** or proof of world knowledge.

| Reader's question | Same unwrapped LLM | Same LLM with iKant controls |
| --- | --- | --- |
| Where did this statement come from? | Provenance requires additional software. | The core can represent source attribution and conflicts. |
| What if a forecast proves wrong? | Prompt correction alone need not persist. | An attributed result can produce a bounded CognitiveDelta. |
| Can we challenge a correction? | A comparator and logs need to be added. | A same-state ablation can expose a change to a later decision. |
| Is the claim true? | **Not guaranteed.** | **Not guaranteed:** receipt integrity is not external truth. |

**Figure 1 — human comparison.** Text alternative: an unwrapped model maps a question to candidate text; governed iKant additionally considers attributed data, bounded checks, an optional provider, a local admission decision and recorded state.

```mermaid
flowchart LR
    Q["Human question"] --> L["Unwrapped LLM"] --> R["Candidate answer"]
    Q --> E["Attributed evidence and state"]
    E --> C["Cognitive checks"]
    C --> P["Optional same LLM"]
    P --> D["Local decision"]
    C --> D
    D --> O["Response and scoped receipt"]
    D --> S["Permitted state update"]
```

The contrast is **architectural, not an empirical accuracy result**. A competent RAG or memory-based system with equivalent controls may achieve the same benefits. Additional constraints cost latency, compute, audit storage, maintenance, false refusals and reduced flexibility.

### A worked example without neural retraining

A person asks whether **control A was verified**. The system can register an attributed source and a precommitted forecast. A later *caller-attributed*, possibly false outcome can be reconciled with the preserved forecast. A permitted `CognitiveDelta` can alter the local response policy for that claim; a subsequent request may lead to **VERIFY** or **ABSTAIN** instead of an unqualified answer. `evaluateCognitiveDeltaAblation` compares the choice with and without that delta on a matched state. The decision consumer uses bounded matching rules; paraphrases and unrelated claims do not automatically generalize. The source is not authenticated as real-world truth.

### Reading the five-step cycle: observation is not omniscience

The [root's five-step map](../README.md#how-ikant-changes-a-later-choice) is a simplified route through existing software, not five autonomous brains or a promise to alter the LLM's parameters.

| Step and actor | What the software can record | Required counterexample |
| --- | --- | --- |
| **Source attribution — Host and core** | A claim associated with caller-provided source identity, family and potential contradiction. | Same-source duplicates must not count as two independent confirmations; forged source identity is not magically authenticated. |
| **Forecast — core** | A commitment before the later outcome is supplied. | An outcome cannot secretly rewrite the original precommitment. |
| **Reconciliation — caller and core** | A subsequent reported outcome and discrepancy, retaining its attribution. | A caller's unverified report must never be upgraded to verified world truth. |
| **Revision — core and StateVault** | A permitted claim-bound CognitiveDelta, without rewriting the past. | Missing authorization, revoked evidence or invalid scope must block the change. |
| **Decision consumer — core** | A subsequent local choice influenced by the revision, checked against a same-state ablation. | A change elsewhere in the state must not be credited to CognitiveDelta; lexical matching does not imply semantic generalization. |

**For a nontechnical reader:** a good audit trail tells *what was said and what changed*; a cognitive control must additionally affect a later *choice*. An independent evaluation must still determine whether the choice is better, safer and worth its cost. A source receipt is about local bytes and rules, **not an external certificate of fact**. [Sector examples](INDUSTRIAL_ASSURANCE.md) and [the proposed comparative study](V6_SAME_LLM_COORDINATION.md) keep these boundaries separate.

### Engineering component and trust view

**Figure 2 — functional data flow.** Text alternative and reading order: an authorized Host supplies a request and untrusted data; the existing Node core evaluates intent, evidence, contradictions, allowed memory and constraints; the optional language provider offers candidate language; the existing core makes the scoped admission decision; `StateVault` handles authorized writes and the turn emits a receipt. Diagram arrows do not authorize deployment, data export or an additional writer.

```mermaid
flowchart TD
    H["Host: request, grants and attributed data"] --> C["Node cognitive core"]
    S["Permitted state"] --> C
    C --> V["Intent, provenance, conflicts, revision conditions"]
    V --> L["Optional language provider"] --> A["Candidate text"]
    A --> J["Local admission in core"]
    V --> J
    J --> O["Response, verification or refusal"]
    J --> W["StateVault: sole authorized writer"]
    W --> S
    J --> R["Scoped local receipt"]
```

These are logical architecture views, **not** an executable sequence diagram or proof every route invokes the provider. The Host, core and provider have separate authorities. The core cannot reveal hidden model representations.

| Responsibility | Canonical code owner | Target-specific positive and negative oracle |
| --- | --- | --- |
| Source provenance | [`addEvidence`](../src/core.mjs), [K2 lineage](K2_LINEAGE_ASSURANCE.md) | [Source tests](../test/source-provenance-contract.test.mjs); caller attribution is not authenticated truth. |
| Forecast commitment | [`precommitClaimForecast`](../src/core.mjs), [K2 precommit](K2_PRECOMMIT_ASSURANCE.md) | [Forecast tests](../test/forecast-commitment-contract.test.mjs); reported outcomes can be false. |
| Bounded revision | [`deriveCognitiveDelta`, `applyCognitiveDelta`](../src/core.mjs), [K2 delta](K2_COGNITIVE_DELTA_ASSURANCE.md) | [Revision tests](../test/evidence-based-belief-revision-contract.test.mjs); no general semantic learning claim. |
| Effect of revision | [`evaluateCognitiveDeltaAblation`](../src/core.mjs), [K2 consumer](K2_COGNITIVE_CONSUMER_ASSURANCE.md) | [Consumer tests](../test/revision-impact-on-decisions-contract.test.mjs); local software causality only. |
| Authority and persistence | [`StateVault`](../src/store.mjs), [self-model](SELF_MODEL_ASSURANCE.md) | One existing writer; subjectivity unestablished. |
| Independent superiority | [V6 same-model protocol](V6_SAME_LLM_COORDINATION.md) | Independent holdout and blinded reviewers remain **NOT_ATTESTED**. |

### Evidence levels (AND, not an average)

- **SOURCE:** source functions, contracts, diagrams' owners and native tests are inspectable; this says nothing about a particular fresh test run.
- **TARGET_RUNTIME:** run named positive/negative and physical mutation tests on a pinned Git SHA with recorded exit codes, actual counterexample kills and neutral survivors.
- **EXTERNAL:** independent sector and human review compares the same model with matched evidence against both an unwrapped call and a competent RAG/memory baseline. Evaluate unsupported admissions, contradictions missed, false refusals, calibration, latency and marginal cost. **Net epistemic superiority = NOT_ATTESTED** until these results exist.

This model does not demonstrate general intelligence, consciousness, sector compliance or automatic ChatGPT ingress. Application proposals and their trust boundaries are in [industrial assurance](INDUSTRIAL_ASSURANCE.md). Historical detail and additional research limits: [cognitive diary](DIARIO_EPISTEMIC_SUPERIORITY.md).

## Verified entry points

| Business responsibility | Source-only check | Legacy CLI (compatible) |
| --- | --- | --- |
| Source provenance | `node scripts/source-provenance-check.mjs` | `node scripts/k2-lineage-check.mjs` |
| Forecast commitments | `node scripts/forecast-commitment-check.mjs` | `node scripts/k2-precommit-check.mjs` |
| Evidence-based belief revision | `node scripts/evidence-based-belief-revision-check.mjs` | `node scripts/k2-cognitive-delta-check.mjs` |
| Revision impact on decisions | `node scripts/revision-impact-on-decisions-check.mjs` | `node scripts/k2-cognitive-consumer-check.mjs` |

These checks attest only their declared source contracts. They do not prove
external epistemic superiority, independent human acceptance or deployment.

## Current capability map

This map complements the [canonical 17-responsibility inventory](REFERENCE_GOLD_ATLAS.md); the stable claim identifiers below describe selected longitudinal behaviors, not additional Gold or autonomous agents. The [reader contract](../contracts/documentation-reader-dod.json) binds their implementations, tests, evidence and exact reviewed sources. A test name is not a runtime receipt. The adaptive controller is local research, not a product default or general cross-domain intelligence.

| Claim | Observable value (EN) | Valore osservabile (IT) | Source owner | Scope | Evidence | Native oracle |
| --- | --- | --- | --- | --- | --- | --- |
| `DIALOGUE` | Use attributed dialogue knowledge across turns | Riutilizzare conoscenza attribuita fra turni | `src/core.mjs` | `BOUNDED_LOCAL` | [contract](../contracts/cognitive-foundations-qualification.json) | [oracle](../test/cognitive-foundations.test.mjs) |
| `REVISION` | Preserve conflicts and selective revision in attributed dependency dialogue | Preservare conflitti e revisione selettiva nel dialogo sulle dipendenze | `src/core.mjs` | `BOUNDED_LOCAL` | [contract](../contracts/cognitive-foundations-qualification.json) | [oracle](../test/cognitive-foundations.test.mjs) |
| `ADOPTION` | Select a qualified strategy only with an explicit local grant | Selezionare una strategia qualificata solo con concessione locale esplicita | `scripts/adaptive-local-adoption.mjs` | `LOCAL_RESEARCH_NO_PRODUCT_ADMISSION` | [contract](../contracts/adaptive-local-adoption.json) | [oracle](../test/adaptive-local-adoption.test.mjs) |
| `RECURRENCE` | Retain strategy observations and a contextual veto | Conservare osservazioni strategiche e veto contestuale | `scripts/adaptive-recurrent-learning.mjs` | `LOCAL_RESEARCH_NO_PRODUCT_ADMISSION` | [contract](../contracts/adaptive-recurrent-learning.json) | [oracle](../test/adaptive-recurrent-learning.test.mjs) |
| `CRITERION` | Derive an expected criterion from attributed state before the trial | Derivare il criterio atteso dallo stato attribuito prima della prova | `scripts/adaptive-recurrent-learning.mjs` | `LOCAL_RESEARCH_NO_PRODUCT_ADMISSION` | [contract](../contracts/adaptive-convergence-qualification.json) | [oracle](../test/adaptive-recurrent-learning.test.mjs) |
| `ECONOMY` | Skip a redundant comparator only in an already vetoed context | Omettere un comparatore ridondante solo in un contesto già vietato | `scripts/adaptive-recurrent-learning.mjs` | `LOCAL_RESEARCH_NO_PRODUCT_ADMISSION` | [contract](../contracts/adaptive-convergence-qualification.json) | [oracle](../test/adaptive-recurrent-learning.test.mjs) |
| `CONVERGENCE` | Assess bounded stop or replan; not general convergence | Valutare arresto o ripianificazione circoscritti, non convergenza generale | `scripts/adaptive-recurrent-learning.mjs` | `LOCAL_RESEARCH_NO_PRODUCT_ADMISSION` | [contract](../contracts/adaptive-convergence-qualification.json) | [oracle](../test/adaptive-recurrent-learning.test.mjs) |
| `REASSESSMENT` | Rehearse a suspended rule in isolation; reopen eligibility, never permission | Rivalutare una regola sospesa in isolamento; riaprire l’eleggibilità, mai il permesso | `scripts/adaptive-recurrent-learning.mjs` | `LOCAL_RESEARCH_NO_PRODUCT_ADMISSION` | [contract](../contracts/adaptive-strategy-reassessment.json) | [oracle](../test/adaptive-recurrent-learning.test.mjs) |

**Reader routes.** For engineers: follow the source, explicit test and [first developer guide](MCP_FIRST_DEVELOPER.md); changes must identify the responsibility, preconditions, state effects, authority and rollback. For users: the bounded value is contestable answers, attribution and revision, not guaranteed correctness. For neuroscience: [functional analogies and disanalogies](S2_NEUROSCIENCE_TRANSLATION.md), not neural learning or phenomenal evidence. For philosophy and humanities: [epistemic diary](DIARIO_EPISTEMIC_SUPERIORITY.md), distinguish attributed evidence, knowledge, belief revision and authorization. These are readings of the same software, not four normative owners. The [canonical roadmap](ROADMAP.md) remains the status benchmark; distinct cognitive domains, full resource economy, integrated convergence and independent acceptance remain open.

**Maintenance and limits.** Every changed claim must reconcile its value, responsibility, implementation, native oracle, evidence scope and operational ceiling; every changed owner must revisit its claims. Numeric statements are derived from ontology, repository inventory or named historical measurements. The contract detects drift in the selected projections and dependencies. A digest, a bilingual controlled row and a passing test cannot establish independent meaning equivalence, source truth or actual Host installation.
