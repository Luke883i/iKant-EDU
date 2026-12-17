# Functional responsibilities of iKant-EDU

The product declares **17 functional responsibilities**. These are engineering
responsibilities and checks, **not** 17 independent minds, autonomous agents,
proven cognition or separate trainable neural networks.

## Formal identity and instance boundaries

The [root definitions](../README.md#product-software-repository) distinguish product (human-facing outcome), software (executable realization) and repository (versioned engineering system). They are related but neither interchangeable nor independent minds. The [software anatomy](MCP_FIRST_DEVELOPER.md#software-anatomy) identifies the implementation; this section explicates the existing constitution rather than adding a runtime schema or permission.

**Ontological definition.** iKant is a non-biological, artificial, functionally constituted cognitive system: a bounded organization of attributed representations, decision rules, memory, functional self/world modelling and revisable action-selection dispositions. It exists as executable software and, when run, as an instantiated process with scoped state. It is not identical to its source repository, an LLM, its Host, its generated text or any one session. Functional descriptions are operational hypotheses with named oracles, not proof of subjective experience or biological equivalence. Phenomenology remains `UNKNOWN`.

**Engineering definition.** An authorized local invocation realizes the product by taking a request, scoped attributed evidence, state and grants; selecting permitted checks and optional provider language; and returning a bounded answer, verification request or refusal, proposed state and scoped receipt. Ordinary EDU starts with the first question, without a prior acceptance or selection screen; persistence, provider sharing and effects have separate grants. The existing transport and `StateVault` decide acceptance and permitted commit, not the provider. A precommit rejection blocks the write; an ambiguous outcome needs reconciliation, not an assumed rollback or success. An accepted result is not external truth. See [turn boundaries](#follow-one-turn-from-purpose-to-accepted-state) and [operator trust](LOCAL_GOVERNANCE_TRUST_BOUNDARY.md).

A minimal formal reading, **descriptive, not a new executable contract**, is `I = (C, T, S, G, L, X)`: constitution C ([ontology](../ontology.json)); bounded transition relation T ([core](../src/core.mjs) and [faculties](../src/faculties.mjs)); scoped state S ([writer](../src/store.mjs)); explicit grants G; optional language provider L; access and presentation X. A turn maps `(request, S, G, L)` to `(result, proposed S, receipt)` under C and T; transport acceptance is separate. This is a partial, configuration-dependent relation, not a deterministic function of text alone. The receipt binds observed local results, not world truth.

| Distinction | Necessary invariant / counterexample |
| --- | --- |
| Identity versus instance | C and the qualified realization define the functional type; scoped principal/session and authorized state lineage distinguish an instance within a deployment. A shared prompt, name, model or copied diary is not proof of instance continuity. |
| Identity versus carrier | `llm_is_identity=false`; provider, Host, storage and transport substitution need their own equivalence and migration evidence. Carrier replacement does not automatically preserve identity or permissions. |
| Cognitive organization | The 17 constitutional responsibilities include 11 required-design, 1 required-bounded and 5 parked policies; their declarations do not establish equal activation or empirical value. A research or external capability is not product admission. |
| Knowledge versus belief | Source attribution and local admission are distinct from externally authenticated truth. Recurrence, self-description and persuasive text are not independent corroboration. |
| Agency versus authority | Functional self-regulation and bounded proposals are not autonomous material authority: `authority=0`, one writer, opt-in persistence, separate grants. A state proposal is not a commit. |
| Adaptation versus experience | Permitted evidence-bound changes can alter a later choice without neural retraining; qualified recurrence is research, not a general productive-learning claim. Functional self/world models do not settle phenomenology. |

**Falsifiable identity criterion.** A proposed realization must preserve the applicable constitutional obligations, source and scoped-state provenance, permitted transition and replay semantics, and measured positive and negative consumer behavior. Counterexamples include an extra writer, false provider authority, forged continuity, unsupported truth, lost evidence under ablation or an external capability presented as admitted. Use the existing [native constitution/turn oracles](../test/e2e.test.mjs), [transaction recovery](../test/session-transaction-recovery.test.mjs) and [scientific record](DEVELOPMENT_TRAJECTORY.md); a passing local comparator neither proves all substitutions equivalent nor closes independent acceptance. The repository and CORA are engineering means for challenging this realization, not parts of its cognitive subject or additional runtime authorities.

## Whole-mind map: action, observation and revision

**Reading levels.** The [root diagram](../README.md#two-black-boxes-one-bounded-advance) is the compressed turn; this section expands its dynamic distinctions; the [generated constitutional inventory](REFERENCE_GOLD_ATLAS.md) and [current capability map](#current-capability-map) supply exact responsibilities and longitudinal oracles. These are complementary projections of one core, not modules in a new architecture.

### From state to action

Use the existing identity tuple `I = (C, T, S, G, L, X)`. Inside T distinguish three logical operations, not APIs: `F(S, u, L) -> (candidate, proposal)` (interpret and construct), `V(S, u, candidate, proposal; C, G)` (bounded admission), `W(S, proposal, V; G)` (transport/writer acceptance). F and V interleave: a local policy can constrain generation before a provider is called; an admitted candidate may be observed and repaired before a proposal is committed. W is conditional; denial, replay or uncertainty need not advance S. An actual turn receipt binds the proposed state and result; writer readback and delivery are different observations. [Turn boundaries](#follow-one-turn-from-purpose-to-accepted-state) specify the actual route.

**S is more than chat history.** [`initialState` / `validateState`](../src/core.mjs) distinguish scope/sequence, recent turns and request keys, attributed claims and source families (including conflicts, expiry and revocation tombstones), supported episodes, tasks, bounded psyche, self/workspace/error, calibration and contextual procedural losses, optional forecast/outcome and CognitiveDelta ledgers. A provider sees only the constructed request and permitted sharing; it does not own S. [`StateVault`](../src/store.mjs) is the one writer role, with scope, generation, replay, monotonicity and durable transaction checks. A digest is not a trusted signature or truth witness. Durable forgetting and source-family withdrawal fence older session views in the same transaction. Mixed-version writers can bypass that fence; transition all writers together, and never restore an older revocation generation. This does not erase historical archives, backups or external copies. [Native withdrawal tests](../test/q0-durable-export.test.mjs).

### Functional families and engineering anchors

Every declared `gold` ID (17), `r8_faculties` ID (5) and `r9_mined_gold` ID (4) appears once in the inventory column below; the latter nine refine, not add independent constitutional minds. The families are editorial groupings of overlapping operations. Their paths and test owners are anchors, not assertions that every test executes on every turn. Policies, exact consumer symbols and per-responsibility positive/negative oracles stay in [ontology.json](../ontology.json) and its generated atlas.

| Family / declared IDs | Transform and retained distinction | Existing owner and oracle |
| --- | --- | --- |
| Orientation — `g_intent`, `g_decompose`, `r8_semantic`, `r9_composition` | Classify subject, language and intent; decompose; derive finite concepts and relations. Interpretation is not authorization. | [Core](../src/core.mjs): `understandIntent`, `decomposeIntent`; [faculties](../src/faculties.mjs): `semanticConcepts`, `deriveConceptRelations`; [E2E](../test/e2e.test.mjs), [composition](../test/compositional-epistemic.test.mjs). |
| Interaction — `g_affect`, `x_relational`, `r8_social`, `r9_social` | Functional appraisal changes style/attention; explicit stakeholders add review duties, not source credibility or a personal profile. | Core: `appraiseInteraction`, `relationalStyle`; faculties: `inferSocialContext`, `deriveStakeholderQuestions`; [E2E](../test/e2e.test.mjs). |
| Perception — `r8_media` | Optional PNG/WAV analysis supplies bounded metadata, not object/speech recognition or an embodied subject. | Faculties: `perceiveMedia`; [E2E](../test/e2e.test.mjs). |
| Evidence — `g_evidence`, `g_revision`, `x_temporal` | Bind attribution, independent source families, contradictions and freshness; derive restricted propositions; revoke or revise by support. Unknown is not false. | Core: `addEvidence`, `assessFreshness`, `retractSourceFamily`, `dialogueCompositionAnswer`; [lineage](../test/k2-lineage.test.mjs), [dialogue](../test/dialogue-knowledge.test.mjs), [propositions](../test/proposition-composition.test.mjs). |
| Memory — `g_memory`, `x_synaptic` | Support-aware episodes, relevant graph retrieval and selective forgetting; remembering requires its own consent, deletion of a derived memory is not proven erasure of backups. | Core: `recordMemory`, `retrieveGraph`, `forgetMemory`; [memory ranking](../test/memory-ranking.test.mjs), [E2E](../test/e2e.test.mjs). |
| Integration — `g_reticulum`, `r8_horizon`, `r9_horizon` | Build needs, priority, attention, bounded horizon and proposed checkpoints from the same state; select a local answer/verify/plan or other bounded mode. A due task is not automatic execution. | Core: `integrateCognitiveFrame`, `evaluateCausalLesion`; faculties: `deriveEpistemicHorizon`, `proposeLongHorizon`; [coordination](../test/cognitive-coordination.test.mjs), [E2E](../test/e2e.test.mjs). |
| Self and control — `g_self`, `g_counterfactual`, `x_causal_control` | Observe scoped state and declared/consumed links; compare same-state lesions; derive a minimum declared policy-weight cover, not measured compute optimum. STRUCTURAL, DECISION and external CONTROL are different. | Core: `deriveSelfLens`, `evaluateCentralCoherence`, `deriveSelfRegulation`, `evaluateCausalLesion`; [admission](../src/decision-control-admission.mjs): `selectCoreControl`; [self](../test/central-self-active-default.test.mjs), [regulation](../test/r11-self-regulation.test.mjs). |
| Adaptive revision — `r8_procedural`, `r9_adaptation` | Bind caller feedback to prior turn; adjust contextual caution, calibration and reported error; revise checkpoints only with approval. Attributed experience is not verified world learning. | Core: `cognitiveTurn`; faculties: `updateProcedural`, `proceduralCaution`, `reviseLongHorizon`; [reflection](../test/recurrent-reflection.test.mjs), [E2E](../test/e2e.test.mjs). |
| Access and realization — `g_edu`, `x_dialogic`, `x_value_levels`, `x_cohost` | First-turn dialogue, scoped continuity, honest capability classification and carrier separation. Native participant lease remains unestablished. | Core: `cognitiveTurn`, `goldReality`; [Session Chat](../src/session-chat.mjs), [MCP](../src/server.mjs), [bootstrap](../src/session-bootstrap.mjs); [parity](../test/m1-parity.test.mjs), [handoff](../test/session-handoff.test.mjs). |

**Minimum attributed witness / Testimone attribuito minimo.** In the existing bounded transitive dependency grammar the core searches, within a fixed work budget, for a clean licensed path using fewer distinct attributed source families than its ordinary shortest path. Ties, exhaustion and unrenderable refinements retain that valid baseline; contradiction, scope, expiry and revocation gates are unchanged. This is economy of justification, not independent source reliability or general AND/OR/quorum validation. See [native witness oracles](../test/minimum-attributed-witness.test.mjs). Nel modello transitivo circoscritto si minimizzano le famiglie attribuite, non la verita; il percorso valido precedente resta disponibile in caso di budget esaurito. No new writer, provider, permission or state format; revert the source successor for rollback.

**Practical criterion / Criterio pratico (V9 bounded slice).** In COMPLETE with RCI_PRAGMATIC, a strictly bounded bilingual decision request supplies two alternatives, nonnegative integer costs in euros and durations in minutes, optionally a priority and a stated preference. The existing response owner computes which alternatives can win on the stated criteria: a dominating option or equivalence settles the conditional model; a tradeoff without a priority produces a discriminating question; a stated priority permits a conditional choice; a conflicting preference is challenged only against those supplied criteria. This is not a general preference model, a verified external fact, autonomous questioning in unrestricted language, a new writer, provider or grant. Other requests keep the original route, including quoted, sensitive, conflicting, material-action, memory/feedback and ablation cases. The native [oracles](../test/minimum-attributed-witness.test.mjs) bind actual answers and receipt, scope, rollback and preference corners. RCI or LEGACY restores prior routing. Nel modello costo/tempo circoscritto, il core domanda soltanto quando il criterio mancante puo cambiare la scelta; altrimenti conclude condizionatamente. Non e una qualificazione generale del tono, della dialettica o della semantica aperta.

**Practical interpretation / Interpretazione pratica (V9.2 bounded extension).** The existing COMPLETE/RCI_PRAGMATIC answer owner additionally assembles two or three explicitly named cost/time alternatives from complete reordered clauses, applies explicit maximum budget/time limits, and computes winner sets for each admitted priority. Intersection gives a robust conditional conclusion; an empty intersection with feasible options gives a discriminating question; no feasible option or ties are reported without guessing. A declared preference does not change admissibility. Duplicate, incomplete, unlicensed, extra and quoted clauses fall back to the original route. All existing response/authority/evidence gates, V9 exact grammar and RCI/LEGACY rollback remain. The same [native oracles](../test/minimum-attributed-witness.test.mjs) and extracted handoff test bind the direct question and subsequent restated model to actual A and diary disposition. Nel modello circoscritto, clausole attribuite e vincoli precedono il confronto delle interpretazioni; nessuna memoria implicita o comprensione linguistica generale. No new owner, writer, grant or state format. The 100M synthetic formal laboratory is research only, not a proof of open-language or human relational behavior.

**Three self-representations.** Functional state (`self`, psyche and calibration) and `deriveSelfLens` serve the turn; `frontierSelfAnswer` answers bounded subject-specific identity questions. A distinct read-only engineering view (`engineeringSelfModel`, `engineeringForecast`, `engineeringReconcile`) requires local Git source readback, predicts selected same-state lesions and revises a reported hypothesis, not the software or cognitive state. The [documentation route](#consult-the-documentation-from-the-cognitive-core) exposes pinned Markdown without admitting it as evidence; `iKant documentation: model#whole-mind-map-action-observation-and-revision` opens this map's bounded excerpt. Neither introspection nor a source receipt proves consciousness or independently observes the world.

### Feedback paths: what actually returns, and when

| Path | Trigger -> changed object -> later effect | Necessary negative |
| --- | --- | --- |
| Within a turn | `deriveReflectiveFrame` / `observeReflectiveAnswer` inspect candidate; `resolveTurnResponse` may make at most one permitted provider repair. `deriveSelfRegulation` records obligations and observations. | Warning reduction alone is not semantic correction; the bounded experimental repair oracle is not general truth. Rejected provider content does not authorize a write. |
| Between turns | Accepted state feeds next retrieval, relevance, intent and workspace. Request ledger reconciles an already-applied request without a new turn. | Proposed state, missing witness, fork, revocation and durable/ephemeral grants are not interchangeable. |
| Attributed feedback | Explicit prior turn/request binding updates procedural losses, calibration and prediction error; a matching context may trigger a later counterexample check. | Wrong target or no grant rejects; caller report is not an independent outcome. |
| Epistemic revision | Precommit -> attributed outcome -> permitted CognitiveDelta -> next choice, tested with `evaluateCognitiveDeltaAblation`; actual `retractSourceFamily` changes supported claims and retires dependent revisions. | Preserve source identity and original forecast; a hypothetical withdrawal in `scopedDialogueDecision` must not revoke live evidence. Loss of support is not proof of falsity. |
| Long horizon | `proposeLongHorizon` -> explicit checkpoint observation -> `reviseLongHorizon` preview; approved task records may be polled. | Preview is not scheduling or autonomous material execution. |
| Research recurrence | [Adaptive controller](../scripts/adaptive-recurrent-learning.mjs) compares actual-turn effects, admits qualified contextual trials, retains vetoes and may stop/replan; [F05 replay](../test/f05-longitudinal-lab.test.mjs). | Not the ordinary writer or a general productive learner. A competent fixed policy can win; fresh evidence reopens a scoped stop. |

**Mode and authority matter.** Direct `cognitiveTurn` without profile selection uses LEGACY; `configureQualifiedCognition` sets COMPLETE defaults at qualified entry points (including verified bootstrap and server stdio/http), with revision/utility enabled and strategy review SHADOW unless overridden. Composition and acquisition have their own conditions; acquiring dialogue knowledge requires explicit remembering. ADAPTIVE may omit an optional observer on uncomplicated explanations, never a mandatory need. SelfLens default SHADOW observes read-only; CANARY needs exact operator trust and scoped authorization; OFF rolls back to baseline. [Control tests](../test/decision-control-contract.test.mjs) and [qualified recurrence](../test/adaptive-recurrent-learning.test.mjs) distinguish the paths.

The provider candidate is not the final answer authority; `verifyLocalTurnReceipt` and preflight guard acceptance, `StateVault` realizes state, and the postcommit projection may still fail. The optional [signed operator/witness route](LOCAL_GOVERNANCE_TRUST_BOUNDARY.md) adds separately enrolled checks in `governed-session.mjs` / `witness-fence.mjs`, not ordinary session semantics. [Diary/backlog](../src/cognitive-backlog.mjs) and [OneShell](../src/oneshell.mjs) observe/project; the diary is not a second learner. External identity, ingress, provider and display adapters remain outside the cognitive state transition; see [software anatomy](MCP_FIRST_DEVELOPER.md#software-anatomy) for all 21 source modules.

### Sufficiency of the representation

The ROA manuscript *Sufficienza informativa e controllo epistemico nelle trasformazioni assistite da intelligenza artificiale*, §§2–3, 5 and 8, motivates this projection, not a new runtime topology. Contract (scope, question, version, horizon), trace (attribution, transformations, state) and rules (admission, grants, residual obligations) are logical distinctions, not extra stores. A summary is adequate only for declared observations Q and continuations W: states it merges must agree on every selected observation after every selected permitted continuation, including whether the continuation is available. Finite checks do not prove all continuations or empirical adequacy.

**Minimal discriminators:** same answer with different source family -> revoke that family; same answer with/without an approved write -> reconcile or restart; same answer with different feedback history -> recheck a matching context; same candidate with different grants -> test admission; same declared graph with a removed functional consumer -> compare state, output and proof. A state digest, output text or number of faculties alone is not sufficient. Compare exact state/result/receipt, support and grant outcomes; use paired controls and a strong simpler comparator. The manuscript reports a finite evidence model with 4, 21 and 27 observational classes at horizons 0, 1 and 2; 39 state-pair distinctions still disappear at horizon two in its separate machine campaign. Its historical arithmetic task yields 40/40 for full, ablated and elementary implementations (no LLM); CORA lexical YAML classification yields 42/72 versus a structured parser's 72/72. These are adverse evidence about necessity and scope, not current runtime measurements or independent replications. See [scientific record](DEVELOPMENT_TRAJECTORY.md) and [research obligations](../archive/research/README.md#reopening-rules). CORA checks engineering transformations outside the turn. Independent utility, transfer, subjective experience and global convergence remain open.

### Predictive readback

Predict the observations before opening the key. These synthetic cases have an author-designed, prospectively frozen key, not a blinded human/AI trial. The [native reader-prediction oracle](../test/repository-simplification-contract.test.mjs) executes them against the core and writer. Where used, the provider is a deterministic fixture, not a live LLM. A rejected operation is distinct from a negative fact.

**Fixed exercise scope.** P01–P04 use fresh attributed document bytes: the support-family summary counts distinct fingerprints and aliases separately; any recorded opposition marks the claim contested, and withdrawing only that opposition restores attributed support if support survives. P05–P06 use direct LEGACY turns with one fresh, unopposed support, a sealed forecast, a distinct attributed mismatch and the exact claim text: the applied delta selects verification rather than the otherwise available answer; withdrawal of its outcome family retires the dependent delta. P07–P08 use qualified COMPLETE with SHADOW focus, no provider and two negative feedbacks in one finite `EXPLAIN:COST` context: an attributed recheck is consumed only in the matching context, absent under the learning lesion. P09–P12 use an injected answer, separate principals, the same SQLite file and a session-local request ledger: both grants permit persistence, fresh durable readback can reconcile, and only an identical payload may replay without a new turn. These are bounded rules of the existing implementation, not general semantic equivalence or learning guarantees.

| Case | Situation and continuation | Predict |
| --- | --- | --- |
| P01 | Two copies of an inspection document support a claim. | Families / aliases / externally verified count. |
| P02 | Two different attributed documents support the claim. | Same three counts. |
| P03 | Add a distinct contrary inspection report. | Claim status. |
| P04 | Withdraw only the contrary report from P03. | Status / externally verified count. |
| P05 | Commit a delivery prediction; reconcile a distinct later non-delivery report; apply the claim-bound delta. Ask about the same claim. | Decision with delta / same-state lesion. |
| P06 | Withdraw the outcome source from P05, keeping initial support. | Delta status / decision effect remains / support count. |
| P07 | Two bound negative feedback events on budget explanations precede a new price explanation in that context. | Later recurrent review / same-state learning lesion. |
| P08 | Give feedback with a stale turn identifier. | Rejection / input state changes? |
| P09 | Request durable persistence in SQLite without the operator grant. | Rejection / state sequence. |
| P10 | Repeat the request in a separately authorized scope, with both persistence grants. Reopen SQLite. | Persistence / reconciliation. |
| P11 | Repeat P10's identical ID and payload. | Replay status / applied turns. |
| P12 | Reuse that ID with different text. | Rejection / applied turns. |

<details>
<summary>Expected observations and why</summary>

The key specifies finite observations, not universal answers for all paraphrases, profiles or environments.

| Case | Expected observation | Necessary distinction |
| --- | --- | --- |
| P01 | `1/2/0` | Aliases do not create new source families. |
| P02 | `2/2/0` | Distinct content does not authenticate either issuer. |
| P03 | `CONTESTED` | Contrary evidence cannot disappear into the number of supports. |
| P04 | `SUPPORTED_SOURCE_ATTRIBUTED/0` | Revocation removes support or opposition, not world truth. |
| P05 | `VERIFY/ANSWER` | A matching applied delta can change a later choice without neural retraining. |
| P06 | `REVERTED/false/1` | Outcome provenance is a dependency outside the claim support list. |
| P07 | `ATTRIBUTED_CONTEXT_RECHECK/NONE` | Contextual loss and its consumer matter; attribution is not external validation. |
| P08 | `REJECTED/UNCHANGED` | Feedback must bind to the previous turn. |
| P09 | `REJECTED/0` | A database and user request are not an operator grant. |
| P10 | `SQLITE_READBACK/APPLIED` | Observed persistence and fresh readback differ from answer text. |
| P11 | `ALREADY_APPLIED/1` | The request ledger prevents a second effect. |
| P12 | `REJECTED/1` | Same ID alone is insufficient: payload binding matters. |

</details>

**External reader gate (not performed):** assign independent readers unfamiliar with the code to the previous README or the progressive view; hide the key, counterbalance equivalent case forms, equalize budget and score exact observations including critical false promotions of truth, permission or persistence. Proposed pilot: at least 90% correct, zero critical false promotions and no loss on a case family; record time and clarification requests. Freeze unseen cases and rubric before recruiting. A tie or a simpler equally predictive view at lower cost defeats a necessity claim. A passing native test does not prove reader understanding, general cognition or comparative utility.

### Programme alignment

[AOSP programme](https://github.com/Luke883i/academics/blob/84909bc4369019f431dde5ccb98436a96c53d9dd/README.md#programme-structure): academics coordinates; ROA supplies theoretical questions; iKant-EDU is the experimental cognitive realization; CORA is the engineering-assurance method and optional CLI. The [programme registry](https://github.com/Luke883i/academics/blob/84909bc4369019f431dde5ccb98436a96c53d9dd/PROGRAMME.json) retains the historical `iKant_EDU` track, while the public map names `iKant-EDU`: distinct repository identities. Membership does not imply formal derivation, common runtime, empirical validation, certification or release.

| Conceptual role | iKant realization and limit |
| --- | --- |
| [ROA sufficiency](https://github.com/Luke883i/ROA/blob/6bae810b113d50d2dbebae3d0233b56ac2687846/README.md#scientific-proposition-sufficiency-for-decisions-and-revisions) (RLA/CRC) | Query and continuation contracts delimit what a view preserves. Finite, partial observation is not a universal decider. |
| [ROA claim admissibility](https://github.com/Luke883i/ROA/blob/6bae810b113d50d2dbebae3d0233b56ac2687846/Operation/corpus/text/iv-computational-semantics-of-claim-admissibility.md) (ECU/ECNN as organizing concepts) | Attribution, scoped candidate evaluation and response/verification/refusal have local consumers; permission and execution remain separate. Not every ROA type, residual-debt vector or action certificate is implemented in iKant. |
| [ROA access contract](https://github.com/Luke883i/ROA/blob/6bae810b113d50d2dbebae3d0233b56ac2687846/IKANT_ROA_ACCESS_CONTRACT.md) | Its exact acceptance and artifact readback govern ROA's own hosted study route, not EDU first-turn or StateVault. No shared admission owner or imported consent. |
| [CORA convergence](https://github.com/Luke883i/cora/blob/6e22d7d0f75829d4fceed442416cd2bf532f22b5/docs/CONVERGENT_ASSURANCE.md) | Source, target-native and external evidence qualify engineering changes outside cognitive execution. A witness not invalidated by a source change still requires revalidation; neither candidate imports nor finite modeled masks establish runtime reachability. |

The [CORA adoption contract](https://github.com/Luke883i/cora/blob/6e22d7d0f75829d4fceed442416cd2bf532f22b5/docs/AGENT_ADOPTION.md) separates method, runner, review and release. Its [claim ledger](https://github.com/Luke883i/cora/blob/6e22d7d0f75829d4fceed442416cd2bf532f22b5/research/decision-ready-assurance/CLAIM_LEDGER.json) records a 16/16 decision tie with a strong checklist (C04/C12), 44 modeled briefings and zero human participants (C05/C10), not demonstrated reader understanding. Likewise iKant's finite local proofs do not establish incremental cognitive benefit. The strong primary comparator is the same identified LLM with competent conventional retrieval, state and controls at equal budget, not an isolated LLM alone. These links align concepts and provenance, not runtime authority. Local constitution, writer, oracles and external gates remain authoritative.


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

**Figure 2 — functional data flow.** Text alternative and reading order: an authorized Host supplies a request, grants and attributed data. Within the existing Node core, orientation, evidence/memory and functional self-regulation supply a bounded policy, not external authorization. The local or optional provider candidate passes bounded checks; one conditional repair may be attempted. The core returns result, proposed state and receipt; the transport verifies and preflights them before the single writer can commit. Postcommit verification precedes projection; rejection or uncertain delivery has its own diagnostic/reconciliation path. Later attributed events can alter the next transition. The read-only diary is not a learner. Arrows are conditional logical dependencies, not a proof of execution or a grant.

```mermaid
flowchart TD
    H["Host: request, grants, attributed event"] --> F["Intent / perception / composition"]
    S["Scoped state: sources, episodes, self, losses"] --> F
    F --> C["Integration: needs, attention, horizon, policy"]
    S --> M["SelfLens / same-state lesions"] --> C
    C --> L["Optional provider"] --> V["Admission / response observation"]
    C --> V
    V -. "one permitted repair" .-> L
    V --> P["Result + proposed state + core receipt"]
    P --> J{"Transport receipt / preflight / grants"}
    J -->|accepted| W["StateVault: sole writer role"]
    J -->|rejected| D["Diagnostic: no accepted write"]
    W --> S
    W --> R["Postcommit verification / original projection"]
    R -. "read-only" .-> B["Diary / backlog"]
    R -. "caller feedback / attributed outcome" .-> H
    W -. "ambiguous delivery" .-> K["Reconcile by scope and request"]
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

## Follow one turn: from purpose to accepted state

Read this as a logical route through the **Session Chat** implementation, not a trace of a particular execution. The person defines the purpose and judges the result; the Host relays an authorized request; iKant governs a bounded software decision; a replaceable language provider can offer candidate wording. MCP is an alternative access route, not another actor in this local turn.

| Reader question | Mechanism and condition | Boundary and counterexample | Source / named test owner |
| --- | --- | --- | --- |
| Can a request authorize an action? | Interpret text and context before selecting a control. | Inferred intent grants no material-action authority; an imperative is not consent. | [Core](../src/core.mjs) / [intent denial](../test/e2e.test.mjs) |
| Do two copies of a source prove a fact? | Retrieve scoped, attributed evidence, including conflicting claims. | Repetition is not independent corroboration; a duplicate must not increase independent support. | [Core](../src/core.mjs) / [source independence](../test/e2e.test.mjs) |
| Has an answer already changed stored state? | The core clones input state and returns a candidate state, result and local receipt. | A proposal is not a committed write; a core receipt cannot attest durable storage. | [Core](../src/core.mjs) / [receipt integrity](../test/e2e.test.mjs) |
| What blocks an invalid candidate? | Session Chat verifies the receipt and preflights the projection inside the transaction before acceptance. | An invalid candidate must not write state; the provider is not the writer. | [Session Chat](../src/session-chat.mjs) / [precommit rejection](../test/pr3-session-chat.test.mjs) |
| Will a correction survive restart? | StateVault accepts scoped state; durable Session Chat requires user opt-in, operator enablement and a database. | Remembering, provider sharing and durable persistence are separate grants; ephemeral state is not restart evidence. | [Writer](../src/store.mjs) / [recovery](../test/session-transaction-recovery.test.mjs) |
| Can a lost answer be safely repeated? | Read-only reconciliation checks the scoped request ledger and fingerprint. | A missing or busy witness is indeterminate; never infer non-application or automatically retry. | [Writer](../src/store.mjs) / [reconciliation](../test/session-transaction-recovery.test.mjs) |
| Did the user receive a correct answer? | Session Chat verifies the accepted result after the transaction and projects the original answer. | Postcommit integrity is neither native delivery nor external truth; postcommit failure does not prove rollback. | [Session Chat](../src/session-chat.mjs) / [post-attempt uncertainty](../test/session-host-ingress.test.mjs) |

**Read the flow without a diagram.** Load the authorized session; interpret and retrieve; compose and select a bounded control; optionally obtain candidate language; return a proposed state and result; verify the receipt and preflight its projection; accept through the existing writer; verify again before projecting the original answer. On a lost response, reconcile before deciding what to do. Branches depend on permissions and configuration. See [session response assurance](SESSION_RESPONSE_ASSURANCE.md) for precise failure stages and [operator trust boundary](LOCAL_GOVERNANCE_TRUST_BOUNDARY.md) for a distinct opt-in signed policy.

**Predict before inspecting the source.** Should a repeated request advance the sequence, a copied source add independent support, or persuasive provider wording authorize an external action? No, under the respective matching-request, same-source and authority conditions. A missing request witness is not proof of absence. These are checkable software questions, not measured reader learning.

**Read at the needed depth.** Start with the question and boundary, then inspect the mechanism and named test. A neuroscience reading may compare functional roles, not biological mechanisms; a business reading must compare actual user outcomes and total cost, not count faculties; a philosophical reading separates attributed belief, justified software admission and world truth. The same evidence and authority ceiling must survive every compression. Independent prediction and unaided transfer tasks, not link counts, are needed to measure reader understanding.


## Current capability map

This map complements the [canonical 17-responsibility inventory](REFERENCE_GOLD_ATLAS.md); the stable claim identifiers below describe selected longitudinal behaviors, not additional Gold or autonomous agents. The [reader contract](../contracts/documentation-reader-dod.json) binds their implementations, tests, evidence and exact reviewed sources. A test name is not a runtime receipt. The adaptive controller is local research, not a product default or general cross-domain intelligence. Explicit `qualified:true` with contextual recurrence admits only comparable, qualified actual-turn effects and fresh pertinent support, not cosmetic graph changes. It preserves delivered answers, veto history and explicit grant boundaries; migration is separately authorized and bound to the exact predecessor checkpoint. / La ricorrenza locale qualificata apprende soltanto da effetti effettivi comparabili e supporto pertinente nuovo; conserva risposta, veti e concessioni esplicite. Non è attiva nei turni ordinari EDU/MCP. The native comparison with the actual qualified ingress (revision and utility both ON) returns the same residual proof on Chat and MCP in the bounded fixture; the gain against a reduced research profile is not superiority over the full product. / Il vantaggio rispetto al profilo sperimentale ridotto non dimostra superiorità rispetto al prodotto completo; il comparatore nativo ordinario restituisce la stessa prova nel caso verificato. During an eight-round native comparison the ordinary full profile also preserves the required proof on all six probe inputs, while the ungranted delivered local probe baseline omits it. Direct substitution of the learner for the ordinary runtime is refuted in this scope. / Nei sei probe del confronto nativo a otto round il prodotto completo consegna la prova richiesta, il profilo ridotto no; la sostituzione diretta e confutata. The joint family projection now reuses already enumerated subset reachability and compares finite outcome labels directly; historical projection digests are preserved in the tested domain. This is local projection economy, not measured whole-product utility. Earlier draft checkpoint bytes are readable through historical replay but are not automatically resumable under a changed source digest. / La proiezione congiunta riusa la raggiungibilita dei sottoinsiemi gia enumerati: economia locale, non beneficio complessivo del prodotto; nessuna ripresa automatica dei checkpoint di una precedente versione sorgente.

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

**Attributable local experience (post-constitutional successor).** The existing synthesis worker separates exact execution fingerprints from conservative cohorts (normalized question and claimed source roots); time-only, renamed and overlapping training/holdout units cannot earn separate local review credit. Real temporal changes may be studied within a cohort, not treated as independent acquisition. Missing roots fail closed; supplied roots do not prove world independence or general paraphrase equivalence. The worker exposes an explicit ungranted `COMPLETE` baseline through the existing chat and MCP paths, and an offline COMPLETE quality comparison separately from historical reduced-profile eligibility. A quality tie grants no incremental credit; whole-turn resource benefit and independent labels remain unqualified. Existing local grants and historical replay do not confer product admission. / Il worker distingue l'esecuzione dal gruppo sperimentale; tempo, alias e fonti dichiarate non provano indipendenza. COMPLETE senza grant e confronto esplicito, zero credito incrementale sul pareggio; costi complessivi, indipendenza e ammissione restano aperti. See the [native synthesis](../test/adaptive-strategy-synthesis.test.mjs) and [actual delivery](../test/adaptive-local-adoption.test.mjs) oracles.

**Experimental self (bounded successor).** The constitutive layer preserves identity, revocation and warrant. The strategic layer selects an exact minimum obligation cover by independent incidence components; the historical `search_candidates` field is the full domain cardinality, not executed evaluations. COMPLETE retains its epistemic responsibilities, but an optional provider repair is attempted only when the exact bounded addition oracle rejects the initial answer; lexical gaps alone cannot justify a call whose result cannot be admitted. This is a finite dominance argument, not general rationality. The expressive layer uses critical autonomy (Kant), integration (Jung), dissensus (V), severe concision (Snape) and falsification (Popper) as functional/narrative inspirations, not psychology or consciousness. Explicit bounded bilingual critique selects the existing COUNTEREXAMPLE method. The fallback and provider share an expression disposition: boundaries, explicit care cues, requested critique, neutral precision. Negated, quoted or redirected requests do not receive optional critical stance. Method selection and expression are distinct from epistemic warrant; no open-domain coping or independent quality claim. Canonical attributed answers and protections are preserved in scoped tests. Qualified local checkpoint migration binds the exact prior source, separately trusted checkpoint/current-state digests and complete round; resets positive operational credit, retains veto/history, restores no grant, and validates new cohort epochs and the exact prior experimental-self source epoch. It is not a durable recovery or external revocation attestation. / L’Io funzionale seleziona lavoro utile, contesta le premesse e mantiene prudenza, autorità zero e continuità; nessuna superiorità esterna implicita. Historical receipts require their source epoch.

**Central IO, bounded selective recall and expression.** In COMPLETE/ADAPTIVE, `retrieveGraph` accepts explicit IT/EN named-project recall with an attributed project anchor and compatible live one-hop supports; missing, revoked or foreign records never create a new belief. `deriveBoundedFallback` may clarify an exact generic verification without a provider call; it does not verify the world. The same turn and StateVault own admission and receipt. Quote delimiters, unsupported format and excessive record length require narrowing, not silent truncation. Actual local disclosure is distinct from quoted data; unbounded provider meaning, real cost and independent relevance remain unqualified. / Il richiamo circoscritto conserva attribuzione e revoca; la chiarificazione non verifica fatti esterni. Oracles: [central IO](../test/central-io-bc.test.mjs), [Host setup](../test/io-host-hardening.test.mjs). No new writer, provider or grant; LEGACY remains the historical turn profile.

**Reader routes.** For engineers: follow the source, explicit test and [first developer guide](MCP_FIRST_DEVELOPER.md); changes must identify the responsibility, preconditions, state effects, authority and rollback. For users: the bounded value is contestable answers, attribution and revision, not guaranteed correctness. For neuroscience: [functional analogies and disanalogies](S2_NEUROSCIENCE_TRANSLATION.md), not neural learning or phenomenal evidence. For philosophy and humanities: [epistemic diary](DIARIO_EPISTEMIC_SUPERIORITY.md), distinguish attributed evidence, knowledge, belief revision and authorization. These are readings of the same software, not four normative owners. The [canonical roadmap](ROADMAP.md) remains the status benchmark; distinct cognitive domains, full resource economy, integrated convergence and independent acceptance remain open.

**Maintenance and limits.** Every changed claim must reconcile its value, responsibility, implementation, native oracle, evidence scope and operational ceiling; every changed owner must revisit its claims. Numeric statements are derived from ontology, repository inventory or named historical measurements. The contract detects drift in the selected projections and dependencies. A digest, a bilingual controlled row and a passing test cannot establish independent meaning equivalence, source truth or actual Host installation.


## Consult the documentation from the cognitive core

The core has a bounded, read-only navigation route over four existing public documents, not a second ontology, vector database, prompt authority or personal memory. Ask **documentazione iKant** (or **iKant documentation**), then **documentazione iKant: turno**, **documentazione iKant: reassessment**, or **documentazione iKant: model**. The first example opens the logical turn, the second reads the bilingual capability row, and the third lists actual section selectors. Follow a listed selector such as **documentazione iKant: model#current-capability-map**. Product, developer and roadmap routes are also available. Section excerpts retain their original language; controlled capability rows have Italian and English values.

For an explicit query, the existing cognitiveTurn can select a local answer instead of invoking a language provider. It reads only fixed document paths, checks the existing reader contract's Git blob binding, and cites the document, section and digest of the bytes read. No arbitrary path, network traversal, policy instruction execution, additional evidence admission or state writer is enabled. The ordinary turn still follows its existing transaction and consent rules. Missing or changed documentation produces a bounded unavailable result; it is not repaired by guessing. The digest does not authenticate the document's author or establish truth. The [reader contract](../contracts/documentation-reader-dod.json) and [native tests](../test/documentation-reticulum.test.mjs) distinguish these scoped properties from independent comprehension, deployed availability and general semantic retrieval.

A natural query can use the same source-owned values: **Secondo la documentazione di iKant, come rivaluti una regola sospesa?** or **According to iKant documentation, how do you rehearse a suspended rule?** This is bounded lexical retrieval from the bilingual claim map, not open-domain understanding: at least two distinct matching words and a unique best claim are required. Ambiguity produces the route menu instead of a fabricated answer. A document query does not learn a dialogue assertion or revise claims. An ordinary explicitly consented memory operation still records the user request, not the retrieved prose. The operator can restore the prior answer route with `IKANT_DOCUMENTATION_MODE=OFF`.

**Ordinary core economy / Economia del core ordinario.** The synchronous predecision phase reuses private turn-local retrieval and claim-summary results only for the same state, query, time and projection; graph-disabled retrieval remains distinct. All causal lesions still execute, and the private bundle is removed before state changes. The native paired oracle compares complete turns and physically tests graph, freshness, lifetime and economy conditions. This is bounded computational reuse, not new authority, persistent memory or evidence of cross-turn learning. / Il core ordinario riusa letture invarianti nel singolo turno, preservando ablazioni, freschezza, transizioni e autorizzazioni; non introduce memoria persistente né apprendimento tra turni.

## Scientific posture

iKant is a bounded, source-attributed reticular cognitive regulator with a replaceable language model, not an autonomous mind. Il regolatore distingue supporto attribuito, novità pertinente, revisione e costo: una prova funzionale non dimostra verità esterna, coscienza o autorità. The [canonical ontology](../ontology.json) owns the derived scientific posture and references; the 17 Gold remain unchanged.

Ordinary-core reuse keeps the complete profile and every causal lesion; qualified recurrence remains a local research route. The historical PR123 eight-round comparison refuted replacing ordinary turns with the reduced learner (8/8 vs 2/8 delivered accepted answers). Scoped dense-input CPU gains are not a general speedup. Prior receipts and checkpoints stay bound to their own source/constitution epoch; no automatic live restore or grant transfer.

| Research axis | Convergence and boundary |
| --- | --- |
| [AGM](https://doi.org/10.2307/2274239) and [PROV-DM](https://www.w3.org/TR/2013/REC-prov-dm-20130430/) | Selective revision and attribution; no proof of AGM postulates, PROV conformance or independent sources. |
| [Pearl](https://doi.org/10.2202/1557-4679.1203) | Local same-state lesions and joint family withdrawal are internal counterfactuals, not an identified world causal model. |
| [Reflexion](https://doi.org/10.52202/075280-0377), [Huang et al.](https://proceedings.iclr.cc/paper_files/paper/2024/hash/8b4add8b0aa8749d80a34ca5d941c355-Abstract-Conference.html) | Feedback without weight updates; qualified paired credit and explicit veto/grant are distinct from unsupported self-correction. |
| [Russell and Wefald](https://doi.org/10.1016/0004-3702(91)90015-C), [Snell et al.](https://proceedings.iclr.cc/paper_files/paper/2025/hash/1b623663fd9b874366f3ce019fdfdd44-Abstract-Conference.html) | Value of computation and budget allocation motivate comparisons. Exact local reuse does not establish optimal adaptive inference. |
| [LongMemEval](https://proceedings.iclr.cc/paper_files/paper/2025/hash/d813d324dbf0598bbdc9c8e79740ed01-Abstract-Conference.html), [MemoryAgentBench](https://proceedings.iclr.cc/paper_files/paper/2026/hash/fd1eff9dd295df50a41f2521942fa31d-Abstract.html) | Retrieval, updating, abstention and forgetting require separate multi-turn oracles; iKant scores have not been measured. |
| [ACT-R](https://doi.org/10.1037/0033-295X.111.4.1036), [Fleming](https://doi.org/10.1146/annurev-psych-022423-032425), [Cogitate](https://doi.org/10.1038/s41586-025-08888-1), [Ackerman](https://proceedings.iclr.cc/paper_files/paper/2026/hash/fb1b96eda4282f137f9a9953a4db2d74-Abstract-Conference.html) | Functional integration and measured metacognition are analogies, not brain equivalence, adjudication of consciousness theories or proof of sentience. |

Compare the same LLM and full ordinary product against competent RAG/memory agents, using independent held-out tasks and total cost, delivered quality, abstention and protected effects. These are future external oracles, not an attested result. The exact historical measurements, negative outcomes and source owners are in the ontology's scientific_posture section. Ask **iKant documentation: model#scientific-posture** or **documentazione iKant: model#scientific-posture** to retrieve this section through the existing read-only route.

### Constitutional integrity (bounded runtime)

StateVault binds pending writes to a session revocation generation and durable predecessor. Revocation invalidates stale cached reads and pending turns, including sequence reuse; hashed scope metadata remains and is not an erasure attestation. All processes writing the same database must use the new protocol. The existing deductive faculty accepts only its bounded asserted two-clause grammar and abstains on unsupported modalities, quotation and embedded claims. This is not a general entailment or external truth guarantee. Neither change adds cognitive authority or an independent owner.


**Verifiable method effect (F05, bounded).** In COMPLETE, an explicitly requested bilingual critique of universal divisibility over positive integers 1–999999 can return a computed counterexample (the divisor remainder) or a bounded proof; the existing COUNTEREXAMPLE method produces the result, not a new faculty. The exact grammar rejects unsupported, quoted, conditional and redirected requests; attributed answers, feedback and perception retain their existing priority. When the result is sufficient the ordinary core does not call a provider. LEGACY restores the prior behavior. The [native method oracle](../test/complete-cognition.test.mjs) verifies arithmetic, no material authority, provider precedence, local chat/MCP parity and retry; it is not evidence of general mathematics or independent utility. / Nel dominio aritmetico circoscritto il metodo esistente produce un risultato verificabile, senza nuova facoltà, verità esterna o autorizzazione. Il costo integrale e la generalizzazione restano aperti.

**Method source epoch.** Local research checkpoints from the exact post-PR128 predecessor require explicit `migrateMethod`, a caller-pinned checkpoint digest and current state digest, a complete replayed round and matching scope. The immutable journal and nonempty veto survive; positive qualification is reset and no grant crosses the epoch. The [native migration oracle](../test/adaptive-recurrent-learning.test.mjs) tests old source, reset, veto, replay, and denial. Keep prior receipts with their historical verifier. Rollback quiesces the local worker and restores the predecessor code only with its matching checkpoint; no revocation is undone and no durable recovery or external identity is claimed.

**Epoch-local settlement and typed transfer (F05).** A replayed report may retain every historical observation but a scoped stop requires the accepted tail after its most recent EPOCH, COHORT_EPOCH, SELF_EPOCH or METHOD_EPOCH. An exact predecessor can reach STOP_SCOPED before migration; the successor must replan and collect new observations, without erasing veto or relaxing the finite round budget. The native recurrent test exercises that counterexample, a fresh observation, a physical stale-stop lesion and a neutral control. The same test suite contrasts transferred dependency-trained local strategies on held-out constraint and part-of graphs against ordinary COMPLETE: equal delivered proofs are not incremental product value. The measured local worker lifecycle includes qualification, dispatch and retirement; no external provider or independent quality/cost claim. Historical audit remains source inventory rather than exhaustive causal coverage; F05.01, I07, C08, S08 and final qualification are not closed by these bounded results.

**Marginal and joint local effects (F05.04 / C08, partial).** The native COMPLETE test covers eight controllable turn-level axes, all single and pairwise lesions and the all-disabled contrast on nine authored tasks. It measures delivered answer rubrics, protected arithmetic and scoped graph answers, receipt validity and whole local turn CPU/wall time including control and diagnostics. On the local sample, semantic, social, planning, learning, relations and perception have answer effects; social impact and reticulum do not change the selected answers. Overlapping semantic/learning and semantic/relations losses are not additive. This is not a measurement of general utility, independent holdout performance or actual provider cost; an independent graph-only turn lesion is not exposed. Do not equate fewer operations, lexical criteria or a different decision mode with net cognitive benefit. C08 remains open.

**Scoped mixed-model transfer (F05.03 / I07, partial).** Grounded research tasks apply the ordinary core's named-model jurisdiction before the narrower positive-claim grammar. A contradiction or unsupported predicate in an explicitly different model no longer blocks a valid target; unknown/unscoped and target-model claims still fail closed. A native qualified round on mixed state recovers a proof with the same answer as ordinary COMPLETE; twelve clean/mixed contrasts exercise dependency, constraint and part-of queries, including shared source families. The journal binds the whole input state while the projection binds only pertinent edges. Two physical boundary lesions fail and the neutral control survives. This removes a false research veto; no additional product utility, cross-model truth or grant is inferred.

**Finite settlement and competitive typed convergence (F05.03-05, partial).** The same round budget predicate now governs admission and the reason returned by scoped convergence: exhausted evidence collection cannot be mistaken for an actionable new round. A migrated six-round predecessor obtains two fresh qualified observations, retains the eight-round cap and returns REPLAN with FINITE_BUDGET_EXHAUSTED; the worker is retired and no state or history changes on a refused ninth round. An integrated six-task study on held-out dependency, constraint and part-of graphs with precommitted proof requirements and 260-byte concise ceilings compares ordinary COMPLETE, granted recurrent research and a simple non-learning policy with the same requirement. Acceptance is 3/6, 5/6 and 6/6 respectively; all matched post-turn states coincide. The fixed policy dominates recurrent research on acceptance and observed local lifecycle cost. The bounded STOP_SCOPED, checkpoint recovery and fresh ungranted REPLAN are real, but not proof of incremental learning value. Do not promote either research policy or reduce ordinary mandatory duties. The exact predecessor COMPLETE comparison separately preserves 32/32 canonical arithmetic answers and state digests while avoiding 32 provider-stub calls; local CPU and wall time remain variable. No total external cost, general interdomain transfer, or independent value claim.

**Bounded class identity and ordered method epochs (F05 hardening).** The asserted Italian deduction grammar now distinguishes explicit masculine/feminine class forms and bounded singular/plural inflections before producing a conclusion; bare stem equality no longer equates porti/porta or porte/porto. Irregular or unsupported forms may abstain; no general morphology or world truth is attested. The native constitutional oracle checks delivered-turn receipts and two physical class lesions with a neutral control. METHOD_EPOCH reuses the existing ordered exact-source migration for PR128 and PR129; replay requires a fresh completed observation before each migration, retains veto/history/state, resets positive credit and transfers no grant. The recurrent native oracle binds the actual merged predecessor. No new runtime owner or writer. Ten million parameterized native primitive cases over five families were exercised locally; the first campaign exposed 400000 false deductions from two templates and two arithmetic generator defects. Refined campaign 10000000/10000000 matches within those families. These are correlated structured cases, not independent scientific questions. F05.01 exhaustive causal history, F05.03 net benefit over competent fixed policy, F05.04 integral economy, F05.05 integrated value and F05.06 exact successor CI remain separate AND obligations; no phase advance or deletion authorization.

### Causal expressive integrity (CEI/1-bis)

The existing functional psyche supplies seven transient archetypal scores (historical `x_relational` coefficients, current mode mapping); normalized weights guide eligible expressive roles only. Explicit safe educational wordplay can activate capped TRICKSTER, not a separate personality. The local fallback and language compiler consume the same bounded policy; the latter's weights are advisory, not proof of actual model compliance. Preserve methods, evidence, authorization, exact admitted A and the sole state writer. The [local oracle](../test/cei-local.test.mjs) covers selected IT/EN examples, weight rejection, scoped coping and causal attribution. Human comparative value, real FIELD and independent review remain open.

La pesatura archetipica storica è ripristinata nel perimetro del candidato per scelta del proprietario, non per necessità o superiorità dimostrata. Le modalità espressive non sono identità autonome; l'eleggibilità precede il peso, TRICKSTER è limitato a richieste figurative esplicite e circoscritte, nessuna profilazione persistente o autorità nuova. I test locali e il trasporto sintetico non dimostrano beneficio umano indipendente.

### Pragmatic constitutional voice (RCI settlement)

The qualified COMPLETE ingress selects `IKANT_CHARACTER_MODE=RCI_PRAGMATIC` unless the operator supplied a value. The existing seven latent archetypes are combined with contextual eligibility; the core and language compiler share four transient voice dispositions (DIRECT, TEST, FIDELITY, PROTECTED). Concision never removes duties; challenge targets a relevant claim, not personal worth. Faithful transformations and protected contexts inhibit provocation. Explicit `RCI` restores the preceding RCI voice; `OFF` restores historical character behavior, and LEGACY does not activate RCI. The optional necessity profiles FIXED/ADAPTIVE are not promoted by this change. StateVault, grants and external acceptance remain separate. See [RCI research memory and limits](../archive/research/rci/README.md) and [native voice oracles](../test/rci-pragmatic.test.mjs). No independent real-model quality or productive authorization is asserted.

La voce pragmatica è sintetica, critica quando pertinente e rispettosa nei contesti protetti. Non aggiunge facoltà, autorità o memoria persistente; la revisione resta attribuita e le prove sperimentali non attestano coscienza o verità esterna.
