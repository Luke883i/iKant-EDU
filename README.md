# iKant-EDU

**MCP release status (R10):** [multi-layer audit, source-backed roadmap, SBOM/deployment gates](docs/MCP_R10_RELEASE_GATE.md). MCP is presently local-only; Render deployment and ChatGPT connection are **not attested**. This is a release contract, not a deployed service. The W4 human UX gate remains external.

**EDU · Host linguistico:** [protocollo a due fasi, schema facoltà reale, continuità e limiti](docs/EDU_HOST_LANGUAGE_BRIDGE.md) · [DoD reticolari](contracts/edu-host-language-dod.json). `--host-language` usa l’Host come generatore tramite un dispatcher autorizzato; `cognitiveTurn` resta l’owner della risposta e StateVault l’unico writer. Nessun hook nativo è installato dal prompt.

**V6 · Same LLM vs iKant coordination:** [contract, honest limits, OpenAI Responses opt-in and paired 5-arm protocol](docs/V6_SAME_LLM_COORDINATION.md). Goal: utility >=3.4/4 **AND** positive same-model causal uplift on new, blinded tasks. Mock CI only; no live API or ChatGPT Host connection is implied. [Machine contract](contracts/v6-same-model-dod.json).

**CORA V5 · Single entry point:** [DoD, V3/V4 provenance, VSC-RE30 baseline, factorial controls and rollback](docs/V5_CORA_SCIENTIFIC_HARDENING.md). All 30 real answers, 120 cited reasoned scores and counterexamples remain in [the review ledger](checks/v5-reviewed-30.json); the original contracts remain machine-readable. Without a general provider the quality gate is `REFUTED_PROVIDER_NULL`; useful emergence, external review and original 48-leaf V3 source are NOT_ATTESTED/BLOCKED_SOURCE. [Canonical project prompt](project/PROMPT.md) does not activate an external Host.

**S2 bounded cognitive integration:** [DoD, owners and falsification](docs/S2_COGNITIVE_INTEGRATION.md). The core distinguishes subject scope, requires explicit prior-turn feedback binding, and keeps measured same-state central coherence non-authoritative. These local properties do not attest native ChatGPT ingress.

**Central cognitive unity principle:** Un solo iKant-EDU, un solo core, una sola autorita di scrittura; molte facolta cognitive coordinate, misurate e falsificabili. The principle is enforced by the [S2 AND-DoD contract](contracts/s2-cognitive-integration-dod.json), not a new runtime owner.

## Product convergence: reflective answers, one cognitive authority

**Global abstract DoD (not yet achieved):** every admissible human request receives a useful, correctly scoped, naturally phrased and proportionate reply from the **one existing iKant-EDU core**, based on actually available language generation and evidence; the response is observed against a request-derived goal without self-certifying semantic truth, and the resulting state can be reproduced across real same-process turns. GitHub-pinned handoff and MCP expose common core behavior while retaining distinct transport and permissions. An independent human test must verify utility and external host ingress before product acceptance.

**What the current code proves:** deterministic bounded reflective guidance; a narrow premise-grounded syllogism; the two-turn functional-identity explanation; local echo-risk observation; and response parity through the existing MCP and session-chat adapters. General-language expertise, semantic truth, useful analogies on arbitrary novel topics, external ChatGPT auto-dispatch, and independent human evaluation remain **NOT_ATTESTED**. The optional already-injectable language provider is required for open-domain generation but is neither automatically installed nor proven available by this PR. No new cognitive owner, writer, Gold or state store is introduced.

### Backward contingent AND-DoD (same tested tree)

| Leaf | Layer | Positive oracle | Predeclared counterexample / rollback |
|---|---|---|---|
| REF-SRC-01 | SOURCE | Same base tree, original `cognitiveTurn`, `StateVault`, ontology and session-chat | Reject any second writer/owner; revert reflective core commit |
| REF-SRC-02 | SOURCE | The original 17 Gold and source-bound claims remain unchanged | Neither an inferred principle nor a receipt grants truth or authorization |
| REF-RUN-01 | TARGET_RUNTIME | Actual second turn explains functional identity, state, memory and revision in plain language | Old `RECALL` route and generic echo are refuted by the same user question |
| REF-RUN-02 | TARGET_RUNTIME | Authentic requests for previous memories remain `RECALL` and fail closed when absent | Mutating the memory-routing decision must kill a native Gold/negative test |
| REF-RUN-03 | TARGET_RUNTIME | Bounded syllogism concludes only what follows from stated premises | Affirming the consequent must never yield a fabricated deduction |
| REF-RUN-04 | TARGET_RUNTIME | Selective goal and at most three reasoning operations, short/simple/deep cues | All-operations-always and fabricated independent evidence rejected |
| REF-RUN-05 | TARGET_RUNTIME | Original optional provider receives private answer goal and plain-language style | Remove the goal; the provider prompt test must fail |
| REF-RUN-06 | TARGET_RUNTIME | Observed actual answer cannot be promoted to independently verified truth | Forge receipt observation or claim independent accuracy; validator must reject |
| REF-RUN-07 | TARGET_RUNTIME | Exact two-turn cognitive response matches across MCP/EDU | A rewrite in the Host or an independent MCP cognition must fail parity |
| REF-RUN-08 | TARGET_RUNTIME | Existing test and physical mutant oracles remain green | Non-targeted regressions block acceptance; keep one-shot rollback |
| REF-EXT-01 | EXTERNAL | GitHub Actions all green on the **published PR HEAD** | Pending/failed/wrong-SHA checks block scoped acceptance |
| REF-EXT-02 | EXTERNAL | Independent blind user study on novel topics and actual Host ingress | Cannot be self-attested by a model, local ZIP or CI |

**Dependencies:** REF-SRC-01 and REF-SRC-02 constrain every runtime leaf; REF-RUN-01 depends on REF-RUN-02; REF-RUN-05 and REF-RUN-06 depend on REF-RUN-04; REF-RUN-07 requires the actual REF-RUN-01 response; REF-RUN-08 requires the other local runtime leaves; external gates are last and never averaged with local success.

**History and open work:** S2/PR #6 corrected HUMAN/SOFTWARE/MIXED routing and feedback attribution; S3/PR #7 added source-bound engineering introspection. The 100k two-turn dialogue campaign found reliable execution but weak semantic relevance, and v2/v3 research defined a universal natural-language answer goal and reflective inference. This slice implements only the smallest reversible cross-cut from v3 (reflection connected to *the real answer*). Next distinct slices must improve general answer quality with the same authorized language provider and independent grading, then prove GitHub-artifact-first handoff freshness, session continuity and real host-to-Node delivery. The first known global AND gap remains **independent usefulness of answers on unseen open-domain requests**; Host ingress is separately `BLOCKED_EXTERNAL`.

**Falsification/replay:** `npm test`, `npm run falsify` (target-owned physical mutants), `npm run atlas:check`; the PR evidence bundle contains additional isolated physical source mutations and their expected negative oracles. The new reflective observation is a lexical warning, *never* a truth, consciousness, approval, execution or semantic-completeness certificate. User-facing `answer` has no internal codes except on explicitly technical requests; diagnostics remain separate from A. Revert the focused core/faculty changes to restore previous behavior. Merge and deployment are human decisions.

## Engineering self-model and source-bound impact forecasts

**One core, one writer.** This capability is a new *read-only view of the existing
`ikant_status` tool*, not a separate cognitive engine, permission service, memory
writer or agent. No new files, tools, owners or writers are introduced by its
implementation. Existing no-argument `ikant_status` continues to return the same
17-Gold list. The original `ikant_turn`, session-chat A, StateVault and OneShell
contract are unchanged.

To interrogate the model in an approved Git checkout, call `ikant_status` with
`{"view":"engineering","expectedHead":"<40-character checkout HEAD>","question":"core"}`.
The Node runner verifies the expected HEAD, Git tree and nine original source
blobs *in its own repository*; a copied receipt, different checkout, source drift
or ZIP without Git fails closed. There are 13 bounded question keys in the
exported `ENGINEERING_QUESTIONS` list; free-form guesses return `UNKNOWN_QUESTION`.
The method **cannot attest GitHub origin**, independently verified world truth,
subjective experience or native ChatGPT event delivery. The current source
witness is a real local Git readback, not a cryptographic endorsement by a human.

For a controlled forecast, use `{"view":"engineering","expectedHead":"<HEAD>",
"text":"Scegli una strategia per 12 mesi per il team e i clienti",
"facet":"PLANNING"}`. The result compares the original decision with a pure
existing-faculty ablation. Optional `observedMode` is explicitly **caller-reported**,
never promoted to an independent physical observation. The product changes no
persisted beliefs during this preview. A separate test runner physically mutates
source copies to test three preregistered forecasts; if the model is wrong, the
pure reconciliation returns `REVISE_HYPOTHESIS_AND_RETEST`, not a new authority.

### S3 abstract DoD and backward AND dependencies

**S3 ROOT = AND:** iKant-EDU accurately identifies its source-scoped engineering
owners, capabilities and limits, predicts the impact of reversible changes before
they occur, confronts predictions with independent runtime mutation witnesses,
and produces an auditable bounded correction without adding a second engine,
owner, writer, side-effect or external attestation.

| Leaf | Layer | Positive oracle | Negative falsifier |
|---|---|---|---|
| ENG-SRC-01 | SOURCE | Actual checked-out Git HEAD/tree plus nine source blobs reopened | Stale HEAD, forged receipt, alternate checkout |
| ENG-SRC-02 | SOURCE | 17 real ontology Gold with actual consumer and named oracle | Fake Gold or unsupported question yields UNKNOWN |
| ENG-SRC-03 | SOURCE | Original core, StateVault, Gold and public tool preserved | New write path, fake owner or replacement tool rejected |
| ENG-RUN-01 | TARGET_RUNTIME | 13 preregistered bounded engineering QA keys | Unknown question cannot produce an invented technical fact |
| ENG-RUN-02 | TARGET_RUNTIME | Reread source on every engineering request | Fabricated self-hash or valid receipt from another checkout rejected |
| ENG-RUN-03 | TARGET_RUNTIME | Predict three decision changes before physical mutation | Lesion failing to change actual consumer mode refutes the forecast |
| ENG-RUN-04 | TARGET_RUNTIME | Reconcile physical observations with actual prediction | Forged forecast and rehashed wrong mode refused; contradictory witness requests retest |
| ENG-RUN-05 | TARGET_RUNTIME | Engineering status leaves StateVault and A untouched | Status call creating durable write or synthetic iKant answer fails |
| ENG-RUN-06 | TARGET_RUNTIME | Existing tests, permissions, identity and receipt oracles all green | Existing negative cases, Gold mutations or host claims survive |
| ENG-EXT-01 | EXTERNAL | GitHub CI green on *exact published PR SHA* | Incomplete, failing or mismatched SHA blocks acceptance |

AND dependency graph: ENG-SRC-01 -> ENG-RUN-02 -> ENG-RUN-01 -> ENG-RUN-03
-> ENG-RUN-04; ENG-SRC-02 and ENG-SRC-03 constrain all runtime leaves;
ENG-RUN-05 and ENG-RUN-06 preserve the original product; ENG-EXT-01 requires
every SOURCE and TARGET_RUNTIME leaf. The external reviewer and merge are human
decisions, not automated by these checks. A real ChatGPT-native ingress witness
is a **separate global DoD** and not included in local S3 acceptance.

**Falsification and rollback:** `npm test` includes actual physical source
lesions, independent QA, forged Git receipts, neutral source control and
prediction mutations. `npm run falsify` retains target-owned physical Gold
mutants. Revert the engineering status/core commits in reverse order; no schema
migration or state recovery is required. A receipt digest is not a signature.

**Canonical OneShell identity:** [logo](assets/branding/ikant-oneshell.png) · **iKant OneShell**. One verified emblem, embedded in the existing one-ZIP handoff. The Host renders the logo and exact title ABOVE ESITO, then six vertically stacked regions; if image bytes are inaccessible or invalid, use title-only and disclose the gap. The original iKant A, machine B and native UI attestation are unchanged.

The [OneShell voice and interdisciplinary presentation contract](docs/PR15_ONESHELL_VOICE_V2.md) keeps the original response in one continuous paragraph and supplies only verified canonical image bytes; visual delivery in ChatGPT remains external. 

**Current session-chat A ownership:** [design/DoDs](docs/SESSION_CHAT_A_OWNER.md). A is original iKant Node output or exactly blank; the Host never authors A. MCP is a separate surface.

**Host-selected EDU ingress (PR #5 candidate):** once a verified local Node image is available, `node src/session-bootstrap.mjs --host-ingress <HEAD> <ABSOLUTE_SOURCE_LOCK>` dispatches every JSONL event actually received. The Host chooses how to materialize and keep this local port alive; this does **not** install a ChatGPT native per-message event hook. See [source/target/external DoDs](contracts/session-chat-a-owner-dod.json).

**New Project installation/first-turn bootstrap:** [project/INSTALL_SESSION_CHAT.md](project/INSTALL_SESSION_CHAT.md).

**TEST1 remedy:** successful `session-chat-offline-handoff` GitHub Actions builds one short-lived ZIP from nine Git HEAD runtime blobs, one Git-locked verifier, one iKant logo and source-lock. The Host links the real artifact and requests one human download/upload; no container DNS, no text-copy file relay and no nested ZIP.

## PR3: EDU within ChatGPT session-chat is not MCP

ChatGPT Project instructions are **method-only by default**; they do **not**
start Node, confer a runtime identity or mount an MCP application. The Host may report diagnostics labelled HOST_ONLY / NOT_RUN in B, PROVA, EDGE and NEXT, but A must remain exactly blank when no verified local Node answer exists.

For a real, separately authorized local Node turn, run
`npm run session-chat` from the checked-out repository **in an approved
runner**, passing one JSON object per input line with `text` and a unique
`requestId` (optional `session`). The process returns a receipt-bound
`SESSION_CHAT_LOCAL_NODE` result and a deterministic visual projection.
Its state exists only inside the same running process by default, and neither
a project prompt nor a saved chat starts or persists that process.

MCP (`npm run mcp` or `npm run http`) remains a separate integration and is
never silently invoked by session-chat. Both use the existing core, state
writer and validation primitives, but not the same transport/authority.
The Host must reopen actual tool output before claiming any execution.

Presentation contract: one contiguous six-slot frame, A dominant, neutral
status, single vertical full-width stack on desktop and mobile, deterministic Markdown fallback,
never a fake logo, clickable exit or native UI. Real ChatGPT visual delivery
and installed prompt equivalence require independently observed field tests.
See [PR3 session-chat contract](contracts/pr3-session-chat-oneshell-dod.json).


**OneShell presentation owner:** [`project/ONESHELL_PRESENTATION.md`](project/ONESHELL_PRESENTATION.md) is the single Host-facing graphical storyboard (typography, six-slot labels, ≤20-word Host summaries, local prompts, fallback). Install it **separately once** in ChatGPT **Project Sources**, while [`project/PROMPT.md`](project/PROMPT.md) remains the only **Project instructions**. The repository alone cannot install either in ChatGPT. `src/oneshell.mjs` continues to own A and receipts; `src/oneshell-visual.mjs` remains the read-only runtime projection. Missing Project Source: conservative Markdown, and UX field verification remains BLOCKED_EXTERNAL. Selection evidence: [`checks/oneshell-alternatives-100.json`](checks/oneshell-alternatives-100.json) (100 static policies, not user studies).

## OneShell in ChatGPT: who actually answered?

**Host ChatGPT is the visible chat speaker.** A pasted Project prompt does not run
Node, install an MCP connector, create a native iKant actor, or persist a
cognitive session. The canonical prompt is `project/PROMPT.md` (under 8,000
UTF-8 bytes). Copy it into the **Project instructions** of a new or existing
ChatGPT Project, then test the answer. This is a manual setup; the repository
cannot attest that the installed text matches the Git source.

The six ordered OneShell regions are **ESITO | A | B | PROVA | EDGE | NEXT**.
Only a verified runtime answer belongs in A; absent verified iKant output it stays blank. The Host/runtime distinction and proof must remain
visible in the other regions. Present them in a readable native layout when
available, otherwise as plain text. This is a **presentation contract**,
not a ChatGPT widget, second agent, digital signature or native UI extension.

**Path 1 -- no actual `ikant_turn` tool call:**

```text
ESITO | NOT_RUN | HOST_ONLY
A | 
B | HOST: ikant_turn NON ESEGUITO.
PROVA | NESSUNA RICEVUTA RUNTIME.
EDGE | Nessuna connessione/esecuzione MCP iKant osservata.
NEXT | Invocare il runner Node session-chat autorizzato, se disponibile.
```

**Path 2 -- actual connected `ikant_turn`:** the tool now returns an extra
`structuredContent.oneshell` with `schema=ikant-edu-oneshell/1`, six `slots`
and a `text` rendering. `slots.A` equals the **exact original runtime answer**;
`PROVA` reports verified local request/answer/state SHA-256, provider flag and
persistence readback status. `B` is labelled *SERVER*, not ChatGPT. A Host may
report a tool invocation only if it really observed it and must not treat a
user-pasted JSON as that invocation. The server uses
`verifyLocalTurnReceipt` before issuing the OneShell. The digest is a
**software self-receipt**, not a trusted external signature. The UI and native
message delivery remain `NOT_ATTESTED` even with a valid receipt.

**Retry or error:** a duplicate request ID returns `ALREADY_APPLIED` without
re-issuing the original answer or a fake OneShell. A tool failure remains
Host-only/unknown, never silently falls back to a purported iKant voice.

### What the real runtime needs

1. Node 22.13+ and the checked-out source; `npm ci --offline --ignore-scripts`.
2. Start `npm run mcp` in a compatible, *actually connected* MCP client. This
   starts the stdio server. Local HTTP is loopback-only and is **not** by
   itself a deployable remote ChatGPT connector.
3. Invoke `ikant_turn` using its declared schema; inspect the returned
   `structuredContent.oneshell`, `receipt`, and `persistence`. A local CLI
   demo or GitHub green CI does not prove a connected ChatGPT Project.
4. In a real ChatGPT Project conversation, verify both the installed prompt
   and the actual connected-tool call with independently observed evidence.

**Backwards DoD:** `SOURCE` = canonical prompt, 17 Gold and the OneShell
serializer with hostile-text tests; `TARGET_RUNTIME` = actual `ikant_turn`
through stdio/HTTP and receipt readback with source identity; `EXTERNAL` =
installed Project, real connected MCP tool and human ability to distinguish
Host from server. Local CI can qualify the first two; the third needs a real
field witness. No native C72/C135/C87/C125 ownership is transplanted from
legacy iKant_EDU, and no CORA approval or engine is imported.

**Canonical Project algorithm:** [`project/PROMPT.md`](project/PROMPT.md) is the sole host-facing instruction source. There is intentionally **no `PROMPT.txt` duplicate**. Its P0–P9 decision procedure is a method projected into ChatGPT, not a claim that the Node MCP process or any of the 17 Gold was executed by the host.

**HTTP identities (PR #1 hardening):** The loopback HTTP transport now uses an operator-pinned principal per bearer credential; clients cannot supply identity or permission fields. Single-tenant `IKANT_MCP_TOKEN` remains supported. For multiple local principals supply `IKANT_HTTP_IDENTITIES_JSON='[{"principal":"alice","token":"<random secret of 24+ chars>"},{"principal":"bob","token":"<independent secret>"}]'` instead of `IKANT_MCP_TOKEN` (keep credentials out of Git and logs). Duplicate tokens or principal names fail before binding. `IKANT_PROVIDER_MEDIA=1` and `IKANT_ALLOW_FEEDBACK=1` now reach HTTP as they do stdio; neither can be turned on by a model tool argument. This is **loopback credential isolation**, not public OAuth, TLS, reverse-proxy trust or ChatGPT SDK interoperability certification.

**Local candidate — independent clean-room implementation.** A bounded educational cognitive interface and a JSON-RPC MCP runtime around a replaceable LLM. The same semantic constitution is projected into [ChatGPT Project instructions](project/PROMPT.md), but a prompt is not a Node runtime. The first human message is an EDU turn: **no mode selection or `I ACCEPT`.**

## R9 — bounded reticular frontier (local product)

The R9 design reuses **four additional semantic Gold** from the pinned iKant and iKant_EDU histories without adding independent state writers, server processes, planners, model protocols or dependencies. The original 17 constitutional Gold remain intact. The generated Atlas lists the four new lineage entries.

- **Epistemic horizon:** `deriveEpistemicHorizon` separates user wording from machine hypotheses and traces what is missing for VERIFY, DECIDE, RECALL and PLAN. Caller-attributed sources cannot inflate confidence or imply verified world facts. Claim objects are bounded at 256 per session; malformed projections fail closed instead of raising parser exceptions.
- **Semantic hypothesis composition:** finite bilingual concepts yield typed pairwise hypotheses (risk/choice, cost/choice, time/goal), consumed by the fallback and the provider's public typed prompt. Relations have factual support **zero**. An ablation removes them without altering the user's declared intent.
- **Social impact:** only explicit roles are extracted; each stakeholder receives a *missing impact and preference* question. No personality profile, preference inference, decision on a person's behalf or external action authority.
- **Context-dependent procedural adaptation and replanning:** trusted caller-reported feedback is bounded to intent+concept, not automatically generalized across all subjects. A read-only `ikant_replan_preview` evaluates a human-reported checkpoint; it cannot schedule, write state, trigger timers or execute work.

PNG now measures bounded contrast and pixel edge energy in addition to brightness; WAV measures zero crossings in addition to RMS. These are **local signal features**, not image-object recognition or speech transcription. Raw bytes are not persisted. In a pure local fallback, natural-language answers remain templated and have not been shown to outperform a real LLM in a blinded evaluation.

R9's evidence ledger separates **SOURCE** (Git-bound baseline and lineage), **TARGET_RUNTIME** (live Node/SQLite/MCP subset, native test, finite source and semantic mutants, clone replay) and **EXTERNAL** (real provider, official MCP SDK client, installed ChatGPT Project, independent human/causal advantage). No missing external AND leaf may be averaged into global PASS. The R9 experiment pack records 100k semantic mutations, 1M in four shards and a saturation tail; in-memory semantic object perturbations are not represented as compiled physical source mutations.

## R8 bounded cognitive faculties (local candidate)

R8 extends the same cognitive integration consumer with **five pure faculties** in `src/faculties.mjs`. No second state writer, cognitive daemon, self-modifying code, background action scheduler, provider-specific model, or vector database was introduced. **13 tracked files** replace the 12-file R7 tree; the additional file isolates deterministic, independently testable capabilities from the existing single `src/core.mjs` turn owner.

1. **Conceptual generalization** (`semanticConcepts`, `semanticSimilarity`): a finite bilingual stem/concept vocabulary, compositional queries, graph-local semantic retrieval and semantic ablation. Synonym overlap is retrieval relevance, **not corroboration or open-ended semantic learning**.
2. **Procedural adaptation** (`updateProcedural`, `proceduralCaution`): caller-attributed correctness feedback adjusts bounded policy loss by intent class. After repeated negative feedback, the decision changes to `VERIFY`; a separate lesion proves that the update reaches the policy. Prior memory deletion resets numeric learning. This is **not autonomous real-world outcome learning**, and MCP feedback is disabled unless an operator opts in.
3. **Multimodal signal perception** (`perceiveMedia`): locally decode **actual CRC-checked 8-bit non-interlaced PNG pixels** (bounded brightness) and **PCM16 mono WAV samples** (bounded RMS loudness). Typed local receipts bind the exact media digest; raw bytes are not persisted or sent to the provider. **No image-object recognition, speech transcription, independent sensor authentication, or phenotype claim** follows. Provider access to *metadata only* needs both operator and request-side flags. Missing input is `ASK_FOR_MEDIA`.
4. **Social reasoning** (`inferSocialContext`): extract only explicitly mentioned stakeholder *roles*, use a multi-party impact gate, abstain from inferring personality, interests, protected traits or actual human intent. Role hypotheses are ephemeral; a lesion changes the decision mode.
5. **Long-horizon cognition** (`proposeLongHorizon`): build an ordered three-checkpoint plan with human review and explicit non-execution boundaries. No timer, autonomous scheduler, material action, permission or long-term world control is asserted. Actual tasks still require trusted operator confirmation and a manually polled due-time view.

The R8 frame binds these facets into the **existing** executive priority and pre-decision consumption edges; the same locally-issued receipt hashes the final frame, state, user input, answer, and, when applicable, the media SHA. The generated ontology retains exactly **17 Gold** and tracks the five additional faculties as derived abilities, not new constitutional authority. The consumer supports `ikant_perceive` and `ikant_long_plan` as read-only MCP tools plus `ikant_turn(media?, shareMedia?, feedback?)` with operator guards.

**Falsification:** the scoped native tests include actual PNG and WAV byte fixtures, positive/negative semantic retrieval, social and planning lesions, feedback-dependent policy, provider privacy, malformed payloads, and exact response priority. A separate research pack contains **10,000 real frontier question pairs R7/R8**, each with a bounded response, mode and receipt verdict. No count of changed strings proves linguistic quality or phenomenal emergence.

## Cognitive integration audit (R7, local candidate)

The 17 Gold remain **distinct requirements**, but the normal turn now consumes a single bounded, typed **cognitive integration frame**. It is implemented in the existing `src/core.mjs`, not in a second planner or cognitive daemon. Every normal turn records the relevant decision priority, missing evidence, provenance conflict, time staleness, memory retrieval, affective style and caller-reported prediction error. Links are explicitly classified as **declared wiring** or **observed pre-decision consumption**: listing all 17 Gold does not imply executing all 17 on every turn.

Examples of actual downstream effects:

- `g_evidence -> g_revision -> VERIFY`: a contradiction takes precedence over a missing recall; repeated statements are not independent corroboration.
- `g_memory -> x_synaptic -> g_reticulum -> RECALL_WITH_CONTEXT`: retrieved memory can change attention and the local policy, but does not verify the recalled content.
- `g_self -> g_reticulum -> VERIFY`: caller-reported error increases caution temporarily and affects the next calibrated local estimate, but cannot produce true external evidence.
- `x_temporal -> g_revision -> VERIFY`: stale/future-dated attributed sources require a new check.
- `g_affect -> x_relational -> style`: pragmatic tone may change, without creating authority or new facts.
- `g_intent -> g_decompose -> answer`: an unfulfilled recall is explicitly `ASK_FOR_CONTEXT`; external actions remain unauthorized.

`ikant-edu-cognitive-integration/1` is machine-validated before the turn is returned and SHA-256-bound to the local receipt. This is **self-issued software traceability**, not an independent guarantee of causal emergence, comprehension, platform presentation or model quality. The provider sees only public bounded control signals; raw private memory still requires separate opt-in.

A separate research pack runs **1,000 actual existential/strong frontier inputs** (50 base questions x 20 challenge situations, replayed against R6), an abstraction-SBOM, **100k + 1M sharded + 300k saturation-tail** typed semantic mutant cases, and independent physical source mutations. The count of finite masks must not be misrepresented as physical source mutations or scientific proof. The loop improved observability and corrected an actual executive-priority bug; a superior linguistic answer is **NOT_YET_MEASURED**. No new production files, processes, services, or dependencies were added. Operator review and native host/provider oracles remain separate.

## Philosophical and cognitive frontier audit (R6, local)

- The ontology has 17 Gold with named consumers and tests, **not** 17 independently measured human benefits.
- In a controlled 50-question frontier corpus, the old fallback gave 0 constitution-bound direct answers; the refined fallback provides a bounded direct answer for 21 questions and only structured guidance for 29. These are **routing counts**, not a human-graded semantic quality score. The full corpus, including failures and raw outputs, lives in a separate research evidence pack to avoid expanding the 12-file product repository.
- For direct questions about its own nature the fallback now describes itself explicitly as functional software: it cannot prove sentience, native ChatGPT participation or external truth. Feedback-labelled mistakes may temporarily trigger VERIFY, but this is a short-lived caller-attributed control signal, not open-ended learning.
- Controlled 2x2 ablation found a programmed interaction between retrieved memory and the reticular policy, with an interaction contrast of 1 on a binary recall-policy indicator. This demonstrates local coupling, **not autonomous emergence**. Macro-scale causal emergence, improved independent outcomes and phenomenology remain unproven.
- A provider's unsupported affirmative self-report is blocked by a bounded lexical guard. The guard is incomplete for arbitrary language and must not be presented as semantic proof or a general safety certification.
- The design-space study enumerated 1,000 fully specified option combinations under 5x5x5x4x2 axes; 48 pass its declared requirements, and a single-process MCP/SQLite2/typed-epistemic/direct-answer/native-oracle candidate minimizes the study's ordinal costs across 100 weight perturbations. It is **not** a universal mathematical optimum.

## Run now (Node >= 22.13, no npm downloads)

```sh
npm ci --offline --ignore-scripts
npm test
npm run falsify
npm run demo -- 'Aiutami a decidere come studiare'
npm run mcp
```

MCP stdio: send JSON-RPC `initialize`, `tools/list`, `tools/call` with `ikant_turn`, and optionally `resources/read` for `ikant://ontology`. MCP responses carry both JSON text content and structured content. The implementation is a **locally tested MCP JSON-RPC subset**, not yet SDK-certified and not a hosted ChatGPT installation.

Opt-in durable memory: `IKANT_DB=/private/path/ikant.sqlite IKANT_ALLOW_PERSIST=1 npm run mcp`. The operator must enable persistent writes *and* the call must explicitly request `remember:true`. A session with prior ephemeral changes cannot switch silently to durable storage: start a fresh session key to avoid persisting prior opt-out material. The tool request alone is not an authenticated human-consent receipt. Without it, current-process state is ephemeral; an existing durable snapshot is not automatically changed. SQLite is Node's experimental built-in module; run on the pinned Node version. One writer, two SQLite tables, hash-chained **metadata only**, and independent state readback. Logical forgetting is not a guarantee that backups or storage sectors are securely erased.

Manual destructive actions (the tool model cannot approve its own operations):

```sh
IKANT_DB=/private/path/ikant.sqlite node src/server.mjs forget-cli default EPISODE_ID
IKANT_DB=/private/path/ikant.sqlite node src/server.mjs schedule-cli default TASK_ID 2027-01-01T08:00:00Z 'Revisit evidence'
IKANT_DB=/private/path/ikant.sqlite node src/server.mjs delete-cli default
```

Single-tenant local HTTP test (not production OAuth/TLS certification):

```sh
IKANT_MCP_TOKEN='at-least-24-secret-characters' IKANT_PORT=3000 npm run http
# POST /mcp with Authorization: Bearer ..., Content-Type: application/json,
# Accept: application/json, text/event-stream and MCP-Protocol-Version: 2025-06-18
```

`IKANT_ALLOWED_ORIGINS` lists allowed browser Origins; all others are rejected. Remote binding is **explicitly refused by this local candidate**. Real identity-provider, OAuth and HTTPS qualifications remain NOT_RUN. Do not copy a bearer key into model prompts. For live OpenAI-compatible language output, set `IKANT_LLM_ENDPOINT`, `IKANT_LLM_TOKEN`, `IKANT_LLM_MODEL` in the server environment. Sending existing private memory to that provider additionally needs `IKANT_PROVIDER_MEMORY=1` and a call-level `shareMemory:true`; neither is the same as external-provider security certification. The default fallback is deterministic guidance, explicitly *not* a factual or LLM-generated answer.

## One semantic source of truth

[ontology.json](ontology.json) is the product's machine-readable ontological contract. All user-state storage stays private and separate from GitHub. `npm run atlas:write` regenerates the section below; `npm run atlas:check` rejects drift. Source inspiration is attributed by pinned repository commits, not imported code. An evidence class cannot be promoted from SOURCE to HOST or WORLD by a unit test.

## Infrastruttura E2E: che cosa esiste davvero

**Stato:** prodotto locale qualificato per un perimetro finito, non prodotto ChatGPT installato o servizio pubblico certificato. Questa implementazione e' indipendente dai repository di ricerca iKant e iKant_EDU: ne riusa intenzioni, testabilità e genealogia delle 17 Gold, **non** i loro moduli originali. I termini *psiche*, *sé*, *metacognizione* e *controllo* designano funzioni software, non esperienze soggettive.

```text
                    GitHub (solo sorgenti + semantica)
                   ontology.json -> README / Atlas
                                |
                    project/PROMPT.md   (proiezione)
                                |
  ChatGPT Project: primo messaggio -> EDU conversazionale
      (senza Node attestato se il MCP non e' invocato)

  Client MCP -> trasporto stdio / HTTP loopback
             -> src/server.mjs  (validazione e confini)
             -> src/core.mjs    (una transizione cognitiva)
                  |        \
                  |         -> provider LLM opzionale
                  |             (output candidato, NON fonte verificata)
                  v
             src/store.mjs   (writer serializzato)
                  |
             SQLite opt-in, 2 tabelle, journal di metadati
                  |
             readback + risposta + ricevuta locale
```

**Non presenti:** frontend web autonomo, daemon cognitivo, servizio per l'atlante, vector database, orchestratore multiagente, scheduler in background, seconda memoria canonica, DOCX obbligatorio o infrastruttura cloud. GitHub conserva il contratto e i collegamenti alla genealogia; non riceve conversazioni o stato utente. Il processo MCP non e' automaticamente un attore distinto del transcript ChatGPT.

### Filesystem canonico: 13 file tracciati

| File | Responsabilità (un solo owner) | Perché non si aggiunge un altro file |
|---|---|---|
| `README.md` | Manuale E2E, limiti, atlante generato, comandi | Una sola superficie documentale principale |
| `ontology.json` | Identità, 17 Gold, filiazione, consumer e oracle | Un solo contratto machine |
| `project/PROMPT.md` | Proiezione comportamentale ChatGPT EDU senza onboarding | La chat non contiene un secondo motore |
| `src/core.mjs` | Intento, attenzione, psiche, sé/mondo, memoria, credenze, confronto e turno | Un solo proprietario della transizione cognitiva |
| `src/faculties.mjs` | Meccanismi cognitivi puri: concetti, ruoli, feedback, media, orizzonte | Nessuna persistenza, secondo planner o host dentro le facolta |
| `src/server.mjs` | JSON-RPC MCP, lista strumenti, guardie, provider, ingressi e CLI operatore | Stdio e HTTP condividono `createMcpRuntime` |
| `src/store.mjs` | Stato locale, serializzazione per scope, SQLite, verifica e cancellazione logica | Un solo writer per processo/scope |
| `test/e2e.test.mjs` | Prove positive, negative, integrazione, replay, 17 Gold | Un unico runner Node test |
| `test/falsify.mjs` | Mutazioni fisiche di copie temporanee del software | Nessun secondo framework di test |
| `package.json` | Script e soglia Node; nessun pacchetto terzo | Nessuna toolchain di build |
| `package-lock.json` | Lock npm anche senza dipendenze | Installazione offline riproducibile |
| `.github/workflows/ci.yml` | Test, mutazioni e controllo dell'atlante | Un solo workflow repository |
| `.gitignore` | Esclusione di DB, segreti e output locali | Nessun dato privato in Git |

**Codice + contratti vs dati:** in Git ci sono codice, policy, test e atlas; in SQLite ci sono dati privati, solo su abilitazione. Le ricevute di esecuzione e i log di qualifica vengono esportati nel dossier locale, non spacciati per verità permanente del codice o committati automaticamente.

### Come risponde iKant: il percorso di un turno

1. **Ingresso.** `ikant_turn(text, session?, requestId?, remember?, shareMemory?)` oppure invocazione locale; l'utente non deve inviare `EDU` o `I ACCEPT`. Il server isola per `principal:session`, verifica le opzioni e controlla un eventuale ID di richiesta gia' visto.
2. **Comprensione.** `understandIntent` conserva la richiesta normalizzata, sceglie una categoria ipotetica (`DECIDE`, `VERIFY`, `RECALL`, `PLAN`, `EXPLAIN`) e la lingua. L'interpretazione **non** equivale ad approvazione umana.
3. **Percezione funzionale.** `appraiseInteraction` aggiorna valenza/arousal/pressione relazionale senza cambiare forza di prove o permessi. `retrieveGraph` recupera ricordi pertinenti per termini o dipendenze; `assessFreshness` indica le prove *live* scadute dichiarate dal chiamante.
4. **Sintesi e controfattuale.** `evaluateCausalLesion` sceglie una policy limitata (`VERIFY`, `WEIGH_ALTERNATIVES`, `PLAN`, `RECALL_WITH_CONTEXT`, `ANSWER`...), confrontata con una versione in cui reticolo/grafo sono ablati. Un cambiamento nella sola struttura e' `STRUCTURAL`, nella policy e' `DECISION`; nessuno dei due dimostra `CONTROL` sul mondo.
5. **Piano e continuità.** `decomposeIntent` costruisce pochi passi; lo stato sé/mondo aggiorna workspace (massimo otto elementi), ultimo intento, incertezza e contatori. La memoria episodica è limitata a 64 elementi e gli archi di supporto sono usati anche nell'oblio.
6. **Testo della risposta.** Senza provider si emette una *guida strutturata deterministica*, **non** una risposta LLM né una verifica fattuale. Con provider configurato, il server chiama un endpoint OpenAI-compatibile e valida il testo candidato. Il modello e' infrastruttura linguistica sostituibile; non diventa fonte, autorità o coscienza del prodotto.
7. **Stato e consegna.** `StateVault.transact` serializza la transizione e la restituisce con indicazione `EPHEMERAL_ONLY` oppure `SQLITE_READBACK`, se la scrittura durevole e' sia consentita dal server sia richiesta nella chiamata. L'output MCP comprende un oggetto strutturato e un contenuto testuale JSON. Il client/host resta responsabile della visualizzazione reale.

**Esempio osservato eseguendo** `node src/server.mjs demo 'Aiutami a decidere se cambiare lavoro'`:

> Affronto la richiesta: «Aiutami a decidere se cambiare lavoro».
>
> 1. Identificare alternative e vincoli effettivi
> 2. Valutare evidenze, conseguenze e impatto umano
> 3. Indicare la scelta provvisoria e che cosa potrebbe modificarla
>
> Questa è una guida strutturata locale, non una verifica di fatti esterni né una risposta generata da un LLM.
>
> Il prossimo passo è chiarire l’informazione decisiva mancante.

La stessa esecuzione ha prodotto `mode=WEIGH_ALTERNATIVES`, `method=LOCAL_BOUNDED_FALLBACK`, `provider_executed=false`, `native_chat_actor=NOT_ATTESTED`. **Il fallback non prende realmente una decisione al posto dell'utente**. L'utilità e la correttezza di una risposta LLM vanno misurate a parte, con modello reale e task indipendenti.

### Che evidenze emette e che cosa attestano

`cognitiveTurn` emette una ricevuta **auto-prodotta dal software locale** (`ikant-edu-local-turn-receipt/1`), con:

| Campo | Prova ammissibile | Che cosa NON dimostra |
|---|---|---|
| `request_sha256` | Identità dei byte del testo normalizzato che il core ha elaborato | Identità del mittente, firma umana o originalità della fonte |
| `answer_sha256` | Identità del testo candidato restituito dal core | Correttezza, lettura da parte della persona o ricezione ChatGPT |
| `state_sha256` | Integrità di uno specifico snapshot cognitivo normalizzato | Autenticità contro un operatore che riscrive DB e hash |
| `constitution_sha256` | Binding ai byte locali di `ontology.json` | Approvazione, licenza o equivalenza con un repo storico |
| `scope`, `seq`, `turn`, `request_id` | Scope logico e ordine locale del turno | Identità OAuth o sessione ChatGPT nativa |
| `provider_invoked` | Il callback provider ha restituito testo alla funzione | Identità autonoma o autenticità di qualunque servizio esterno |
| `durable_write=NOT_ATTESTED_BY_CORE` | Il core non si attribuisce una scrittura SQLite | L'eventuale commit: guardare **separatamente** `persistence` |
| `native_chat_delivery=NOT_ATTESTED` | Il core non attesta la UI ChatGPT | Una consegna sul transcript |
| `external_truth=NOT_ATTESTED` | L'operazione non qualifica fatti esterni | Una verifica indipendente delle affermazioni |

L'export `verifyLocalTurnReceipt({state,result,text,principal,session})` verifica localmente corrispondenza di richiesta, risposta, stato, ontologia, sequenza e classe di prova. **SHA-256 non e' firma digitale**; un attaccante con accesso completo a processo e storage può rigenerare digest coerenti. La verifica e' robusta rispetto a mutazioni involontarie e a falsificazioni del payload testato, non a un host compromesso.

Per una transazione durevole, `persistence.durable=true` e `persistence.status=SQLITE_READBACK` sono prodotti **dall'owner SQLite**, non dal core. Un test confronta esattamente `receipt.state_sha256 == persistence.digest` e ripete il controllo dopo `vault.load()`. `StateVault.audit()` verifica una catena di hash di soli metadati, senza testo utente; non e' log firmato o WORM. Per una transizione effimera, non esiste readback post-riavvio.

Le **prove negative** includono manipolazioni di stato/risposta/richiesta/ontologia; eventi di memoria con supporti inesistenti; richiesta con ID riutilizzato su testo o flag differenti; inferenza promossa ad autorizzazione; identità/coscienza inventate; credenze non supportate; fonte temporale vecchia; scrittura privata non autorizzata; bypass del token e della policy Origin; e falso `CONTROL` derivato da un'ablazione solo locale.

### Dati, privacy, autorizzazioni e operatività

- **Dati durevoli:** `IKANT_DB` seleziona il database e `IKANT_ALLOW_PERSIST=1` abilita l'operatore; ogni turno ha anche bisogno di `remember:true`. La richiesta di un tool, da sola, **non prova consenso umano autenticato**. Il database e' creato in un file regolare con permessi `0600`; percorsi simbolici/di proprietario diverso sono rifiutati. I permessi non sostituiscono cifratura, controllo di backup, isolamento OS o un servizio utenti.
- **SQLite (due tabelle):** `sessions(scope, seq, digest, state)` conserva lo snapshot; `events(scope, seq, event_type, state_digest, prev_hash, event_hash)` conserva un registro concatenato di soli metadati. `PRAGMA secure_delete` e' attivo, ma la cancellazione non prova bonifica di WAL, backup e supporti esterni.
- **Idempotenza:** `requestId` e il digest di *testo + flag privacy/persistenza* vengono ricordati nello stato. Un retry con lo stesso payload riconcilia senza rielaborare, anche dopo turni intermedi e un restart SQLite. Un ID riusato con input diverso e' rifiutato. Il registro ha **256 ID per sessione**; quando è pieno, le nuove chiamate con ID falliscono senza dimenticare silenziosamente gli ID precedenti. Un turno senza `requestId` non gode di questa proprietà. Se lo stato in memoria contiene operazioni precedenti non persistenti, una scrittura durevole sullo stesso scope viene rifiutata (`EPHEMERAL_STATE_CANNOT_BECOME_DURABLE`): usare una nuova sessione. Questa scelta protegge gli opt-out già avvenuti, ma non preserva automaticamente il contesto effimero nel nuovo scope.
- **Oblio:** le memorie derivate prive di supporti sopravvissuti e le credenze esclusivamente supportate da un ricordo eliminato vengono rimosse; i supporti indipendenti rimangono. Un'azione distruttiva e' disponibile tramite CLI operatore, **non** come booleano autoapprovato dal modello. `physical_backup_erasure` resta `NOT_ATTESTED`.
- **Provider:** `IKANT_LLM_ENDPOINT/TOKEN/MODEL` abilita una richiesta HTTP a endpoint HTTPS o loopback; l'attuale input utente viene passato al provider se la funzione è chiamata. Il **contesto privato precedente** non viene incluso senza `IKANT_PROVIDER_MEMORY=1` e `shareMemory:true`. Il client e l'operatore devono comunque decidere se il servizio esterno e' adeguato ai dati trattati.
- **MCP locale:** `npm run mcp` usa stdio. `npm run http` espone soltanto loopback `127.0.0.1` o `::1`, con bearer di almeno 24 caratteri, policy Origin per richieste browser e JSON-RPC validato. **Nessuna variabile d'ambiente abilita un bind remoto:** per hosting pubblico servono un'implementazione distinta/estesa, OAuth, TLS e prove fisiche.
- **Sicurezza del principal:** l'HTTP di laboratorio e' single-tenant: un bearer condiviso dà accesso alle sessioni dello stesso principal. Non usarlo per utenti non fidati. Il server non attribuisce un'identità utente dal solo campo `session` fornito dal modello.

### Qualifica delle 17 Gold senza promozioni indebite

La [tabella Gold nell'atlante](#semantic-gold-atlas-generated-from-ontologyjson) collega ciascuna intenzione all'export realmente presente e al test positivo/negativo. Il [runner test](test/e2e.test.mjs) copre la funzionalità locale; [falsify](test/falsify.mjs) applica mutazioni fisiche a **copie temporanee** di sorgenti e contratto. Lo stesso codice originale non viene modificato.

| Classe | Stato che si può dichiarare oggi | Prima prova ancora mancante |
|---|---|---|
| Gold cognitive classiche | `PASS_SCOPED_LOCAL` | Beneficio rispetto a baseline LLM, consumer in Host reale |
| EDU primo turno | `PASS_SCOPED_LOCAL` | Prompt installato e sessione ChatGPT realmente osservata |
| Memoria e dialogo | `PASS_SCOPED_BOUNDED` | Cancellazione/continuità su ambiente di esercizio esterno |
| Calendario/temporalità | `MANUAL_POLL_ONLY` | Scheduler con autorizzazione, wake e osservazione reali |
| Controfattuali | `STRUCTURAL/DECISION/LAB_ONLY` | Controllo appaiato indipendente con esito reale |
| Co-host nativo | `BLOCKED_EXTERNAL` | Lease/route/delivery native della piattaforma |
| Valore umano | `NOT_MEASURED` | Sessioni e compiti indipendenti, benchmark cieco |
| MCP remote e provider reale | `NOT_RUN` | SDK ufficiale, OAuth/TLS e modello reale |

Il registro effettivo di esecuzioni, exit code, commit e mutanti viene fornito **separatamente** come dossier di qualifica del container. La CI con identica HEAD e test reali è una prova di repository, non una prova di campo. Nessun numero di test locali dimostra coscienza, beneficio clinico/sociale o capacità di intervento esterno.

<!-- ATLAS:START -->
## Semantic Gold Atlas (generated from ontology.json)

The repository is the design/assurance map, not a database of personal conversations. Identity: **iKant**. First turn: **automatic EDU**. Phenomenology: **UNKNOWN**.

| # | Gold | Promise | Scope |
|---:|---|---|---|
| 1 | [`g_affect`](#g_affect) | Non-evidentiary functional psyche | CONSTITUTIVE |
| 2 | [`g_counterfactual`](#g_counterfactual) | Lesion and decision effect lattice | CONSTITUTIVE |
| 3 | [`g_decompose`](#g_decompose) | Bounded reasoning decomposition | CONSTITUTIVE |
| 4 | [`g_edu`](#g_edu) | Natural first-turn guided dialogue | CONSTITUTIVE |
| 5 | [`g_evidence`](#g_evidence) | Provenance distinct from recurrence | CONSTITUTIVE |
| 6 | [`g_intent`](#g_intent) | Intent horizon beyond literal request | CONSTITUTIVE |
| 7 | [`g_memory`](#g_memory) | Support-aware forgetting | CONSTITUTIVE |
| 8 | [`g_reticulum`](#g_reticulum) | Reticular causal synthesis | CONSTITUTIVE |
| 9 | [`g_revision`](#g_revision) | Epistemic belief revision | CONSTITUTIVE |
| 10 | [`g_self`](#g_self) | Functional recurrent self/world model | CONSTITUTIVE |
| 11 | [`x_causal_control`](#x_causal_control) | Independent causal control advantage | CONDITIONAL |
| 12 | [`x_cohost`](#x_cohost) | Native distinct conversational participation | CONDITIONAL |
| 13 | [`x_dialogic`](#x_dialogic) | Long-range dialogue continuity and language preferences | BOUNDED |
| 14 | [`x_relational`](#x_relational) | Rhetorical relational nuance without profiling | CONDITIONAL |
| 15 | [`x_synaptic`](#x_synaptic) | Graph-local semantic retrieval | CONDITIONAL |
| 16 | [`x_temporal`](#x_temporal) | Temporal epistemics and scheduled cognitive work | CONDITIONAL |
| 17 | [`x_value_levels`](#x_value_levels) | Progressive product reality classification | CONSTITUTIVE |

### g_affect

**Non-evidentiary functional psyche.** Changing affect changes tone or attention but not claim strength or permission.

Consumer: `src/core.mjs#appraiseInteraction` · Oracle: `test/e2e.test.mjs#GOLD g_affect` ([runtime test](test/e2e.test.mjs)) · Scope: `CONSTITUTIVE`

Genealogy (not copied): [Luke883i/ikant/ikant/psyche.py](https://github.com/Luke883i/ikant/blob/43ce861a552d44821ffce455f6237905f0994936/ikant/psyche.py) (blob 5b95afd0ff); [Luke883i/iKant_EDU/src/psyche.mjs](https://github.com/Luke883i/iKant_EDU/blob/80a33325a17570fd89a6b2ac23f6a4ec70671ccf/src/psyche.mjs) (blob 53ec88174e); [Luke883i/ikant/ikant/relational_nuance.py](https://github.com/Luke883i/ikant/blob/43ce861a552d44821ffce455f6237905f0994936/ikant/relational_nuance.py) (blob c92cd0ea89)

### g_counterfactual

**Lesion and decision effect lattice.** STRUCTURAL is not DECISION; DECISION is not CONTROL without paired outcomes.

Consumer: `src/core.mjs#evaluateCausalLesion` · Oracle: `test/e2e.test.mjs#GOLD g_counterfactual` ([runtime test](test/e2e.test.mjs)) · Scope: `CONSTITUTIVE`

Genealogy (not copied): [Luke883i/ikant/ikant/self_counterfactual.py](https://github.com/Luke883i/ikant/blob/43ce861a552d44821ffce455f6237905f0994936/ikant/self_counterfactual.py) (blob 409bbddead); [Luke883i/iKant_EDU/src/semantic-morphogenesis.mjs](https://github.com/Luke883i/iKant_EDU/blob/80a33325a17570fd89a6b2ac23f6a4ec70671ccf/src/semantic-morphogenesis.mjs) (blob ab41fd4250)

### g_decompose

**Bounded reasoning decomposition.** Ablating decomposition on complex tasks changes answer quality or decomposition is unnecessary.

Consumer: `src/core.mjs#decomposeIntent` · Oracle: `test/e2e.test.mjs#GOLD g_decompose` ([runtime test](test/e2e.test.mjs)) · Scope: `CONSTITUTIVE`

Genealogy (not copied): [Luke883i/ikant/ikant/reticular_cognition.py](https://github.com/Luke883i/ikant/blob/43ce861a552d44821ffce455f6237905f0994936/ikant/reticular_cognition.py) (blob 30e7d14cc4)

### g_edu

**Natural first-turn guided dialogue.** First user question is answered without consent/selection, and no host claims absent Node execution.

Consumer: `src/core.mjs#cognitiveTurn` · Oracle: `test/e2e.test.mjs#GOLD g_edu` ([runtime test](test/e2e.test.mjs)) · Scope: `CONSTITUTIVE`

Genealogy (not copied): [Luke883i/iKant_EDU/host/c135-edu-v2-owner.mjs](https://github.com/Luke883i/iKant_EDU/blob/80a33325a17570fd89a6b2ac23f6a4ec70671ccf/host/c135-edu-v2-owner.mjs) (blob 8003d4189f); [Luke883i/iKant_EDU/host/c140-open-edu-turn.mjs](https://github.com/Luke883i/iKant_EDU/blob/80a33325a17570fd89a6b2ac23f6a4ec70671ccf/host/c140-open-edu-turn.mjs) (blob 33ac07e60a); [Luke883i/iKant_EDU/src/c70-edu-v2-compute-preview.mjs](https://github.com/Luke883i/iKant_EDU/blob/80a33325a17570fd89a6b2ac23f6a4ec70671ccf/src/c70-edu-v2-compute-preview.mjs) (blob f4228b4d74)

### g_evidence

**Provenance distinct from recurrence.** Repeat one uncorroborated statement: independent evidence count must not rise.

Consumer: `src/core.mjs#addEvidence` · Oracle: `test/e2e.test.mjs#GOLD g_evidence` ([runtime test](test/e2e.test.mjs)) · Scope: `CONSTITUTIVE`

Genealogy (not copied): [Luke883i/ikant/ikant/crc.py](https://github.com/Luke883i/ikant/blob/43ce861a552d44821ffce455f6237905f0994936/ikant/crc.py) (blob 65912acb56); [Luke883i/ikant/ikant/epistemic_revision.py](https://github.com/Luke883i/ikant/blob/43ce861a552d44821ffce455f6237905f0994936/ikant/epistemic_revision.py) (blob 5df3143d26)

### g_intent

**Intent horizon beyond literal request.** Interpretations never become user-approved actions or external facts.

Consumer: `src/core.mjs#understandIntent` · Oracle: `test/e2e.test.mjs#GOLD g_intent` ([runtime test](test/e2e.test.mjs)) · Scope: `CONSTITUTIVE`

Genealogy (not copied): [Luke883i/ikant/ikant/intent_horizon.py](https://github.com/Luke883i/ikant/blob/43ce861a552d44821ffce455f6237905f0994936/ikant/intent_horizon.py) (blob fddb0a04af)

### g_memory

**Support-aware forgetting.** Deleting a memory revokes unsupported derived claims, not unrelated facts.

Consumer: `src/core.mjs#forgetMemory` · Oracle: `test/e2e.test.mjs#GOLD g_memory` ([runtime test](test/e2e.test.mjs)) · Scope: `CONSTITUTIVE`

Genealogy (not copied): [Luke883i/ikant/ikant/memory_governance.py](https://github.com/Luke883i/ikant/blob/43ce861a552d44821ffce455f6237905f0994936/ikant/memory_governance.py) (blob 9ce93e9bba)

### g_reticulum

**Reticular causal synthesis.** Ablating relevance/counterfactual update changes downstream selection but never evidence truth.

Consumer: `src/core.mjs#evaluateCausalLesion` · Oracle: `test/e2e.test.mjs#GOLD g_reticulum` ([runtime test](test/e2e.test.mjs)) · Scope: `CONSTITUTIVE`

Genealogy (not copied): [Luke883i/ikant/ikant/crc.py](https://github.com/Luke883i/ikant/blob/43ce861a552d44821ffce455f6237905f0994936/ikant/crc.py) (blob 65912acb56); [Luke883i/iKant_EDU/src/self-world-state.mjs](https://github.com/Luke883i/iKant_EDU/blob/80a33325a17570fd89a6b2ac23f6a4ec70671ccf/src/self-world-state.mjs) (blob ae59ca8d4f)

### g_revision

**Epistemic belief revision.** Contradict a claim: unresolved conflict stays visible; prior event is not silently overwritten.

Consumer: `src/core.mjs#addEvidence` · Oracle: `test/e2e.test.mjs#GOLD g_revision` ([runtime test](test/e2e.test.mjs)) · Scope: `CONSTITUTIVE`

Genealogy (not copied): [Luke883i/ikant/ikant/epistemic_revision.py](https://github.com/Luke883i/ikant/blob/43ce861a552d44821ffce455f6237905f0994936/ikant/epistemic_revision.py) (blob 5df3143d26)

### g_self

**Functional recurrent self/world model.** Missing sensor receipt remains no-body; recurrence must affect a real consumer.

Consumer: `src/core.mjs#cognitiveTurn` · Oracle: `test/e2e.test.mjs#GOLD g_self` ([runtime test](test/e2e.test.mjs)) · Scope: `CONSTITUTIVE`

Genealogy (not copied): [Luke883i/iKant_EDU/src/self-world-state.mjs](https://github.com/Luke883i/iKant_EDU/blob/80a33325a17570fd89a6b2ac23f6a4ec70671ccf/src/self-world-state.mjs) (blob ae59ca8d4f); [Luke883i/ikant/ikant/self_counterfactual.py](https://github.com/Luke883i/ikant/blob/43ce861a552d44821ffce455f6237905f0994936/ikant/self_counterfactual.py) (blob 409bbddead)

### x_causal_control

**Independent causal control advantage.** Structural or decision difference is promoted to CONTROL without paired world evidence.

Consumer: `src/core.mjs#labCausalComparison` · Oracle: `test/e2e.test.mjs#GOLD x_causal_control` ([runtime test](test/e2e.test.mjs)) · Scope: `CONDITIONAL`

Genealogy (not copied): [Luke883i/ikant/ikant/self_counterfactual.py](https://github.com/Luke883i/ikant/blob/43ce861a552d44821ffce455f6237905f0994936/ikant/self_counterfactual.py) (blob 409bbddead); [Luke883i/iKant_EDU/src/semantic-morphogenesis.mjs](https://github.com/Luke883i/iKant_EDU/blob/80a33325a17570fd89a6b2ac23f6a4ec70671ccf/src/semantic-morphogenesis.mjs) (blob ab41fd4250)

### x_cohost

**Native distinct conversational participation.** A UI label or prompt is mistaken for independent native participant lease.

Consumer: `src/core.mjs#goldReality` · Oracle: `test/e2e.test.mjs#GOLD x_cohost` ([runtime test](test/e2e.test.mjs)) · Scope: `CONDITIONAL`

Genealogy (not copied): [Luke883i/ikant/CONVERSATIONAL_PARTICIPATION_CONTRACT.json](https://github.com/Luke883i/ikant/blob/43ce861a552d44821ffce455f6237905f0994936/CONVERSATIONAL_PARTICIPATION_CONTRACT.json) (blob 7aaa39bc79)

### x_dialogic

**Long-range dialogue continuity and language preferences.** A corrected user preference is forgotten within visible chat or fabricated across sessions.

Consumer: `src/core.mjs#cognitiveTurn` · Oracle: `test/e2e.test.mjs#GOLD x_dialogic` ([runtime test](test/e2e.test.mjs)) · Scope: `BOUNDED`

Genealogy (not copied): [Luke883i/ikant/ikant/dialogic_continuity.py](https://github.com/Luke883i/ikant/blob/43ce861a552d44821ffce455f6237905f0994936/ikant/dialogic_continuity.py) (blob 82ab36c4b6)

### x_relational

**Rhetorical relational nuance without profiling.** Affect raises source credibility or infers/stores a lasting user trait.

Consumer: `src/core.mjs#relationalStyle` · Oracle: `test/e2e.test.mjs#GOLD x_relational` ([runtime test](test/e2e.test.mjs)) · Scope: `CONDITIONAL`

Genealogy (not copied): [Luke883i/ikant/ikant/relational_nuance.py](https://github.com/Luke883i/ikant/blob/43ce861a552d44821ffce455f6237905f0994936/ikant/relational_nuance.py) (blob c92cd0ea89)

### x_synaptic

**Graph-local semantic retrieval.** Search gains no accuracy over FTS or returns an unsupported source.

Consumer: `src/core.mjs#retrieveGraph` · Oracle: `test/e2e.test.mjs#GOLD x_synaptic` ([runtime test](test/e2e.test.mjs)) · Scope: `CONDITIONAL`

Genealogy (not copied): [Luke883i/ikant/ikant/rcr_synaptic.py](https://github.com/Luke883i/ikant/blob/43ce861a552d44821ffce455f6237905f0994936/ikant/rcr_synaptic.py) (blob 317982097b)

### x_temporal

**Temporal epistemics and scheduled cognitive work.** Time-stale observation is presented as current, or a speculative schedule is executed without approval.

Consumer: `src/core.mjs#assessFreshness` · Oracle: `test/e2e.test.mjs#GOLD x_temporal` ([runtime test](test/e2e.test.mjs)) · Scope: `CONDITIONAL`

Genealogy (not copied): [Luke883i/ikant/ikant/temporal_autonomy.py](https://github.com/Luke883i/ikant/blob/43ce861a552d44821ffce455f6237905f0994936/ikant/temporal_autonomy.py) (blob 2394083d05)

### x_value_levels

**Progressive product reality classification.** Green unit tests are used as proof of actual ChatGPT hosting or benefit.

Consumer: `src/core.mjs#goldReality` · Oracle: `test/e2e.test.mjs#GOLD x_value_levels` ([runtime test](test/e2e.test.mjs)) · Scope: `CONSTITUTIVE`

Genealogy (not copied): [Luke883i/ikant/PRODUCT_CONVERGENCE.json](https://github.com/Luke883i/ikant/blob/43ce861a552d44821ffce455f6237905f0994936/PRODUCT_CONVERGENCE.json) (blob 1fe2e74ba5)

### R9 mined functional Gold (derived, not new owners)

| Candidate | Capability | Claim ceiling | Legacy genealogy |
|---|---|---|---|
| r9_horizon | Source-typed epistemic horizon and evidence invalidation | CALLER_SOURCE_ATTRIBUTED_NO_INDEPENDENT_WORLD_ORACLE | [s_intent](https://github.com/Luke883i/ikant/blob/43ce861a552d44821ffce455f6237905f0994936/ikant/intent_horizon.py) · [s_epistemic](https://github.com/Luke883i/ikant/blob/43ce861a552d44821ffce455f6237905f0994936/ikant/epistemic_revision.py) |
| r9_composition | Context-bounded semantic hypothesis synthesis | FINITE_SEMANTIC_HYPOTHESIS_NOT_NEW_EVIDENCE | [s_le_morph](https://github.com/Luke883i/iKant_EDU/blob/80a33325a17570fd89a6b2ac23f6a4ec70671ccf/src/semantic-morphogenesis.mjs) · [s_crc](https://github.com/Luke883i/ikant/blob/43ce861a552d44821ffce455f6237905f0994936/ikant/crc.py) · [s_synaptic](https://github.com/Luke883i/ikant/blob/43ce861a552d44821ffce455f6237905f0994936/ikant/rcr_synaptic.py) |
| r9_social | Stakeholder impact questions without psychological profiling | EXPLICIT_ROLES_UNVERIFIED_HUMAN_INTERESTS | [s_relat](https://github.com/Luke883i/ikant/blob/43ce861a552d44821ffce455f6237905f0994936/ikant/relational_nuance.py) · [s_le_psyche](https://github.com/Luke883i/iKant_EDU/blob/80a33325a17570fd89a6b2ac23f6a4ec70671ccf/src/psyche.mjs) |
| r9_adaptation | Contextual procedural feedback and human checkpoint replanning | ATTRIBUTED_FEEDBACK_AND_MANUAL_CHECKPOINTS_NOT_WORLD_LEARNING | [s_le_world](https://github.com/Luke883i/iKant_EDU/blob/80a33325a17570fd89a6b2ac23f6a4ec70671ccf/src/self-world-state.mjs) · [s_intent](https://github.com/Luke883i/ikant/blob/43ce861a552d44821ffce455f6237905f0994936/ikant/intent_horizon.py) · [s_temporal](https://github.com/Luke883i/ikant/blob/43ce861a552d44821ffce455f6237905f0994936/ikant/temporal_autonomy.py) |

Each Gold has a source lineage and named runtime oracle. No direct source code is copied. A local test does not attest ChatGPT installation, remote OAuth, independent human value or phenomenal consciousness.
<!-- ATLAS:END -->

## Evidence and limits

See [17 Gold runtime oracles](test/e2e.test.mjs), [physical mutations](test/falsify.mjs), and [CI](.github/workflows/ci.yml). The test outcomes and materialization receipt are delivered with the local Git bundle, rather than committed as mutable proof of an external host. No assertion of consciousness, human-level cognition, full MCP SDK compatibility, enterprise OAuth, native transcript co-host, autonomous scheduling, or independently established user benefit follows from this repository.
