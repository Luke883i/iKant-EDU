# iKant-EDU

**Make the governance of generated answers inspectable, contestable and corrigible.**

*Cognition beyond the model.*

**A fluent AI answer is not necessarily a justified one.** iKant-EDU is experimental cognitive software for epistemic-semantic governance: inspectable admission boundary, attribution, challenge and authorized revision, distinct from neural language generation.

## Anatomy and size

| Open | Files | Size (kB) | What is inside — and why |
| --- | ---: | ---: | --- |
| [`src/`](src/) | 21 | 551.179 | Core, state, access, presentation, comparators. |
| [`contracts/`](contracts/) | 88 | 1184.773 | Rules, qualification, historical evidence. |
| [`project/`](project/) | 5 | 115.134 | ChatGPT Project instructions and presentation. |
| [`assets/`](assets/) | 4 | 12.873 | Branding, export and [client inputs](assets/ikant-cognitive-gateway/). |
| [`test/`](test/) | 171 | 2160.618 | Native tests and experimental fixtures. |
| [`checks/`](checks/) | 8 | 131.333 | Specialist oracles and falsifiers. |
| [`scripts/`](scripts/) | 142 | 937.653 | Build, verify, maintain and recover. |
| [`.github/`](.github/) | 19 | 144.590 | [CI workflows](.github/workflows/). |
| [`docs/`](docs/) | 51 | 749.313 | Explanations, runbooks, evidence. |
| [`archive/`](archive/) | 18 | 107.463 | Scientific memory and historical replay. |
| [`.codex/`](.codex/) | 1 | 0.056 | Optional agent configuration. |
| Root files | 8 | 69.661 | [Constitution](ontology.json), entry points, configuration. |
| **Total** | **536** | **6164.646** | Complete tracked repository. |

Snapshot tree `fc54c6fe86ae2e70d9244ff328aa8fd452d60d98` (before this table); decimal kB, all Git blobs including hidden files; excludes history, output, RAM, compression. Reproduce: `git ls-tree -r -l 31bbf1491dee5ae630dd36f00027b59fd5964355`.

**Software:** 21 modules, 219.748 kB cognitive core; [module anatomy and distribution boundaries](docs/MCP_FIRST_DEVELOPER.md#software-anatomy).

[Every root item explained](docs/MCP_FIRST_DEVELOPER.md#repository-map) · [CI, workflow by workflow](docs/MCP_FIRST_DEVELOPER.md#continuous-integration) · [Raccordo con CORA](docs/MCP_FIRST_DEVELOPER.md#raccordo-con-cora). [Developer guide](docs/MCP_FIRST_DEVELOPER.md) and [register](docs/DOCUMENTATION_REGISTER.md). Historical assurance requires archive and authentic Git. [Earlier anatomy](https://github.com/Luke883i/iKant-EDU/blob/569d44b2e2c5def3ecdf134bb3b72f4bcda33e0d/README.md): reported measurements, NOT_ATTESTED.

## Two black boxes, one bounded advance

**The neural black box remains.** iKant does not expose model weights, latent representations, microscopic causal pathways or faithful internal reasoning; it keeps internal representations opaque. Explanations do not prove neural causality. **The admission black box can shrink.** Local admission rules are inspectable, more than logging, less than complete semantic explainability. The 17 Gold in [ontology.json](ontology.json) are functional responsibilities, not autonomous minds. [Architecture and owner map](docs/COGNITIVE_RESPONSIBILITIES.md).

**LLM without external epistemic controls:** question → candidate. **LLM governed by iKant:**

```mermaid
flowchart LR
    Q["Request / attributed event"] --> F["Interpret, retrieve, compose"]
    S["Scoped evidence, memory, self"] --> F
    F --> C["Integrate, regulate, choose"]
    C --> L["Optional provider"]
    C --> V["Admit / observe"]
    L --> V
    V -. "one permitted repair" .-> L
    V -->|proposal + receipt| W["Transport check / StateVault"]
    W --> R["Accepted response"]
    W -. "permitted state" .-> S
    R -. "attributed feedback" .-> Q
```

Read without the diagram: intent, bounded perception, affect, semantic/social reasoning, memory and planning feed self-observation and control; precommit rejection blocks writes. Attributed feedback and revision affect later choices. Conflicts remain attributed; the auditor authenticates and decides. [Whole-mind map: action, observation and revision](docs/COGNITIVE_RESPONSIBILITIES.md#whole-mind-map-action-observation-and-revision). [Prediction cases](docs/COGNITIVE_RESPONSIBILITIES.md#predictive-readback).

## The value proposition — and its price

Compared with the **same unwrapped LLM** on the same requests, the historical qualified claim of local epistemic-semantic superiority concerns explicit executable admission rules, provenance, refusal and revision—not measured general answer quality or truth. A net benefit has **not** been measured independently. Control incurs latency, compute, audit storage, maintenance and false refusals; flexibility may decrease. An independent evaluation must compare competent memory/RAG, unsupported claims, missed contradictions, quality and total cost, then ablate each control. Another system with equivalent orchestration and enforcement could achieve similar benefits.

## Product, software, repository

| Object | Engineering definition |
| --- | --- |
| **Product** | An experimental, user-facing cognitive product: attributed inputs and a bounded answer, verification request or refusal, with contestable reasons and scoped receipt. Utility needs independent evaluation. |
| **Software** | Executable realization: one Node.js core, 17 functional responsibilities, one StateVault writer, replaceable optional language provider and access adapters; authorized transitions, replay and failure boundaries. |
| **Repository** | Versioned engineering system: constitution, source, delivery, native oracles, maintenance and research history; the means to reproduce, challenge, change and recover software, not its live state. |

**Ontological identity.** iKant is an artificial, non-biological, functionally constituted cognitive system, defined by its [constitution](ontology.json) and operative rules, not model, Host or interface; instance continuity requires authorized state lineage. Its functional self and bounded adaptation do not establish subjective experience; phenomenology is UNKNOWN. **Cognitive sovereignty:** Session Chat and MCP expose one core; substitution and migration require proof. Persistence is opt-in; material authority is zero. [Formal identity and instance boundaries](docs/COGNITIVE_RESPONSIBILITIES.md#formal-identity-and-instance-boundaries).

[AS-IS maintenance guide](docs/MCP_FIRST_DEVELOPER.md#maintain-the-as-is).

## Run the actual software

Requires **Node.js 22.13+**; maintenance CI pins [22.24.0](.node-version). Authorized matching source, ephemeral local state, no external provider or third-party npm dependencies:

```sh
npm ci
npm run demo
npm run session-chat
```

Send one JSON line; repeat its request ID to test replay:

```json
{"text":"Which evidence is contested?","requestId":"example-001","session":"local"}
```

MCP stdio: `npm run mcp`. ChatGPT: [authorized Project handoff](project/INSTALL_SESSION_CHAT.md), [ChatGPT Project instructions](project/PROMPT.md); install each Project Source separately. The [Host-language bridge](docs/EDU_HOST_LANGUAGE_BRIDGE.md) is **not** automatically connected to ChatGPT. [MCP integration](docs/K4_CHATGPT_PLUGIN_PROJECT_PARITY.md) needs separate client/deployment evidence. Fallback without provider is narrow.

Maintenance requires the full Git checkout: `npm test` and `npm run falsify`.

Current: `npm run test:current`; history: `npm run test:history`. Neither replaces full CI. [CI inventory and minimum local checks](docs/MCP_FIRST_DEVELOPER.md#continuous-integration) and [developer/change guide](docs/MCP_FIRST_DEVELOPER.md): verification, build, rollback.

## Candidate uses

**Bank ICT audit**: challenge duplicated or withdrawn evidence. **Healthcare document governance**: compare superseded guidelines, not diagnose. **Public procurement review**: identify missing annexes, not award contracts. Also financial statement audit, enterprise risk/accounting, regulated systems, critical infrastructure, cyber and national security (unclassified documentary review only). [Thirty sector hypotheses, falsifiers and external gates](docs/INDUSTRIAL_ASSURANCE.md). No sector certification, autonomous decision authority or deployed vertical product.

**Enterprise epistemic debt.** Unsupported, stale or contested assumptions propagate into estimates, forecasts and controls. Their attributed register is a management-accounting research hypothesis, not an implemented ledger, balance-sheet item, valuation or demonstrated ROI. [Accounting and other candidate pilots](docs/INDUSTRIAL_ASSURANCE.md#enterprise-epistemic-debt). Professionals own authentication, accounting policy and decisions.

## How iKant changes a later choice

Memory alone is not learning. **Attribute** (`addEvidence`), **commit** a forecast (`precommitClaimForecast`), **compare** a later attributed outcome (`reconcileClaimOutcome`), **revise** permitted state (`deriveCognitiveDelta` / `applyCognitiveDelta`), **test the effect** against the unmodified state (`evaluateCognitiveDeltaAblation`). A reported outcome may be false. Later choices can change without retraining the LLM: bounded state adaptation, not a neural-weight update. [Current capability map](docs/COGNITIVE_RESPONSIBILITIES.md#current-capability-map).

## What is guaranteed — and what is not

**SOURCE**: inspectable rules, not execution. **TARGET_RUNTIME**: bounded tests and physical falsifiers on an exact commit SHA. **EXTERNAL**: independent utility, sector acceptance, secure portability and deployment are **NOT_ATTESTED**. An accepted response is **not automatically *correct***. Local hashes are not trusted signatures or source truth. No phenomenal consciousness, universal AI superiority or autonomous material authority established. Full assurance is separate.

## Scientific record and convergence

[Development trajectory](docs/DEVELOPMENT_TRAJECTORY.md) through PR132: 125 merged PRs, seven unmerged, 1,090 reachable commits. F05 replay: 80 matched pairs, 160 local turns, 48 identical answers, 32 required proof losses under ablation, 80 state matches. Bounded six-round comparison: COMPLETE 3/6, adaptive 5/6, competent fixed policy 6/6 criteria; fresh evidence reopened the stop.

**Raccordo con CORA.** [CORA](https://github.com/Luke883i/cora) derives AND obligations backwards; an AI observer challenges alternatives, pins Git, replays evidence and revises the plan. Native tests, physical mutations, rollback and separately executed CORA receipts qualify evidence; CORA is not a second core. [Programme alignment](docs/COGNITIVE_RESPONSIBILITIES.md#programme-alignment).

**Convergence:** local = scoped oracle closure; intermediate = preserved consumers and inherited duties; global = independent product acceptance AND all required gates. Missing evidence blocks closure; the observer cannot guarantee success, truth or termination. **Open cognition:** transfer, marginal/joint value and cost, qualified recurrence, independent utility and phenomenology. F05/F06 remain open; see [research memory](archive/research/README.md#reopening-rules).

## MCP staging on Render Free

**Operator-reported staging; live operation not independently attested:** [staging endpoint](https://ikant-edu-mcp-staging.onrender.com/). It does **not** prove which Git SHA is running. [Render Free limitations](https://render.com/docs/free): after 15 minutes without inbound traffic the service may sleep; wake can take about one minute. A first MCP call may time out. Ephemeral storage can disappear; cross-restart state and replay are **not guaranteed**. Check `/healthz`; readiness does not unlock sealed ingress (503 `MCP_NOT_ADMITTED`). Gated operation needs independently verified OAuth, client evidence and explicit operator approval. [Runbook](docs/MCP_RENDER_GATES.md), [Blueprint](render.yaml).

## Evidence, limitations and further reading

[Developer/change guide](docs/MCP_FIRST_DEVELOPER.md) · [maintenance](AGENTS.md) · [documentation index](docs/INDEX.md) · [OneShell presentation](project/ONESHELL_PRESENTATION.md). Local research — not product admission. [Research memory](archive/research/README.md) is not active authority; [historical archive index](archive/research/README.md#recovery): recovery and replay.

**Help and contributions:** [repository owner](https://github.com/Luke883i), [issues](https://github.com/Luke883i/iKant-EDU/issues). **License:** no `LICENSE` is committed; do not assume permission to redistribute.

<details>
<summary>Specialist references and historical verification</summary>

[Research obligations](archive/research/README.md#reopening-rules) · [MCP FIRST DEVELOPER](docs/MCP_FIRST_DEVELOPER.md#verification-by-purpose) · [M1 TURN PARITY](docs/M1_TURN_PARITY.md) · [SELF LENS FOCUS EXPERIMENT](docs/SELF_LENS_FOCUS_EXPERIMENT.md) · [FOCUS SHADOW ASSURANCE](docs/FOCUS_SHADOW_ASSURANCE.md) · [S2APLUS COMPETITIVE EVALUATION](docs/S2APLUS_COMPETITIVE_EVALUATION.md) · [COGNITIVE RESPONSIBILITIES](docs/COGNITIVE_RESPONSIBILITIES.md#scientific-posture) · [ROADMAP](docs/ROADMAP.md) · [V6 SAME LLM COORDINATION](docs/V6_SAME_LLM_COORDINATION.md) · [K3 POST44 RENDER PILOT](docs/K3_POST44_RENDER_PILOT.md) · [canonical roadmap.json](contracts/canonical-roadmap.json) · [K1 ASSURANCE](docs/K1_ASSURANCE.md) · [AUDIT4 ABSORPTION](docs/AUDIT4_ABSORPTION.md) · [DEVELOPMENT TRAJECTORY](docs/DEVELOPMENT_TRAJECTORY.md) · [DOCUMENTATION REGISTER](docs/DOCUMENTATION_REGISTER.md) · [core.mjs](src/core.mjs) · [REFERENCE GOLD ATLAS](docs/REFERENCE_GOLD_ATLAS.md) · [SELF MODEL ASSURANCE](docs/SELF_MODEL_ASSURANCE.md) · [LOCAL GOVERNANCE TRUST BOUNDARY](docs/LOCAL_GOVERNANCE_TRUST_BOUNDARY.md) · [SOVEREIGNTY ENGINEERING PROTOCOL](docs/SOVEREIGNTY_ENGINEERING_PROTOCOL.md) · [MCP R10 RELEASE GATE](docs/MCP_R10_RELEASE_GATE.md) · [tests](test/) · [V5 CORA SCIENTIFIC HARDENING](docs/V5_CORA_SCIENTIFIC_HARDENING.md) · [DIARIO EPISTEMIC SUPERIORITY](docs/DIARIO_EPISTEMIC_SUPERIORITY.md)

</details>

## V9.4 candidate: functional identity projection

In the qualified COMPLETE/RCI_PRAGMATIC profile, the existing core derives one immutable projection from its runtime source bytes, ontology and 26 declared responsibility and capability IDs. The first and subsequent turns bind its digest in response observation; relay instructions consume the same canonical text. The 7 structural weights are responsibility counts, not a trained character or evidence of subjective experience. No state schema or authorization change. `IKANT_IDENTITY_PROJECTION_MODE=OFF` restores the previous behavior. Independent quality and full repository qualification remain required.

The projection is fixed for an in-flight turn; a changed active profile before receipt creation rejects the turn. No semantic compliance is inferred from packet delivery.

## V9.5 candidate: bounded identity–behavior coherence

Twelve exact Italian/English constitutional questions (six predicates: phenomenology, body, independent authority, persistence, language model, state writer) can be answered directly from the existing constitution and state under the V9.4 projection. The existing receipt verifier recomputes the typed answer and checks the actual question, state-bound opt-in and media scope; a rehashed contradictory answer or downgraded witness is rejected in tested cases. Other input keeps the inherited route; delegated language is not semantically attested. No new writer or grants, no proof of generalization or subjective experience. OFF before process start restores the predecessor path. Global consumer, migration, governance, CI and live equal-token benefit remain unqualified in the local research subset.
