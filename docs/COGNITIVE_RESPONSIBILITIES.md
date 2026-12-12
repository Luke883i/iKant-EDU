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
