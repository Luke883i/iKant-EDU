# iKant-EDU

**Make the governance of generated answers inspectable, contestable and corrigible.**

*Cognition beyond the model.*

**A fluent AI answer is not necessarily a justified one.** iKant-EDU is an experimental cognitive system for epistemic-semantic governance: what a response means, what supports it, whether it may be admitted and how it can be challenged or revised. Core governs; people judge.

[Start using iKant](#start-using-ikant) · [Architecture](#two-black-boxes-one-bounded-advance) · [Repository](#anatomy-and-size).

## Product, software, repository

| Object | Engineering definition |
| --- | --- |
| **Product** | Experimental user-facing cognition: attributed inputs, bounded answer, verification request or refusal, contestable reasons and scoped receipt. Utility needs independent evaluation. |
| **Software** | One Node.js core, 17 functional responsibilities, one StateVault writer, replaceable optional language provider and access adapters; authorized transitions, replay and failure boundaries. |
| **Repository** | Versioned constitution, source, delivery, native oracles, maintenance and research history: reproduce, challenge, change and recover software, not its live state. |

**Engineering model.** Bounded transitions integrate intent, attributed evidence, memory, functional affect, self/world modelling, decomposition, reticular synthesis and candidate choice. A replaceable language provider proposes wording; admission can reject, request verification or permit bounded repair. Only StateVault commits admitted state. Request IDs and receipts support scoped replay, not assumed cross-restart continuity.

**Ontological identity.** iKant: artificial, non-biological, functionally constituted cognitive system. Its [constitution](ontology.json) and operative rules define it—not model, Host or interface; continuity requires authorized state lineage. Of the 17 responsibilities, 11 are required-design, one required-bounded, five parked policies; designation is not demonstrated capability. Functional self and bounded adaptation do not establish subjective experience; phenomenology is UNKNOWN. **Cognitive sovereignty:** Session Chat and MCP expose one core; substitution and migration require proof. Persistence is opt-in; material authority is zero. [Identity/instance boundaries](docs/COGNITIVE_RESPONSIBILITIES.md#formal-identity-and-instance-boundaries). [Source-bound identity/bounded constitutional replay](docs/COGNITIVE_RESPONSIBILITIES.md#v95-candidate-bounded-constitutional-answer).

[AS-IS maintenance guide](docs/MCP_FIRST_DEVELOPER.md#maintain-the-as-is).

## Start using iKant

| Surface | User action | Runtime |
| --- | --- | --- |
| **Session Chat · ChatGPT Project (recommended)** | Install instructions, transfer ZIP, talk in Project | Authorized Host Node runner |
| [**MCP staging (experimental)**](#mcp-staging-on-render-free) | Connect an admitted private client | Separately authorized remote service |

### Session Chat: install once, start each session

[Authorized Project handoff](project/INSTALL_SESSION_CHAT.md): source-led welcome, expandable engineering, optional image Project Source, verified storyboard. No terminal on your PC if Host runner is compatible.

> `iKant-EDU/` → [`project/`](project/) → [`PROMPT.md`](project/PROMPT.md) **← copy Raw**
>
> ↳ [`INSTALL_SESSION_CHAT.md`](project/INSTALL_SESSION_CHAT.md) · [`ONESHELL_PRESENTATION.md`](project/ONESHELL_PRESENTATION.md) — references, not uploads.

1. Open **PROMPT.md** above on official `main`; press `y` (pin), select **Raw**, copy all. Save the commit reference; not this README or just a URL.
2. [ChatGPT](https://chatgpt.com/) → New Project (iKant-EDU) → `⋯` → **Project settings** → **Instructions** → paste → save. Not chat text/file upload. If the field is unavailable, stop.
3. New Project chat; send this canonical startup:

```text
Initialize the designated product in this Host through its authenticated bootstrap and handoff.

Before every reply, including pre-runtime: resolve canonical product assets → render the prescribed interface with every eligible logo and avatar in its assigned position → check the actual draft → correct omissions within the contract or report blockers.

Use only authenticated product assets for its presentation. Respect all gates. Startup only; no cognitive turn.
```

Startup-only (no pending turn); `iniziamo` works too. Any first input starts orientation; substantive questions await permitted dispatch unchanged.

```mermaid
flowchart TD
 H0["H0: qualify main artifact metadata"] --> U["Handoff: human transfers one unchanged ZIP"]
 U --> H1["H1: independent digest before extraction"]
 H1 --> H2["H2: Node probe, diary consent/opt-out, authorized bootstrap"]
 H2 --> R["READY: invite/dispatch retained original once"]
 H0 -->|unavailable| E["EDGE / NEXT: stop and recover"]
 H1 -->|blocked| E
 H2 -->|blocked| E
```

**Text path:** Host links ZIP (PROVA); download/upload unchanged; Host: digest before extraction, Node probe, diary choice, bootstrap; READY or EDGE/NEXT. Focus SHADOW default. [`bootstrap`](src/session-bootstrap.mjs) → [`session-chat`](src/session-chat.mjs): Host-local Node, not PC.

### Complete the handoff

4. Find the exact SHA-named ZIP link in PROVA. Sign into GitHub if required; download it, then attach it unchanged in the same chat. Do not unzip or upload the whole repository. If expired, request a fresh verified link.
5. The Host checks the independently obtained digest before extracting or executing. Opt out explicitly (no diary), or request a scoped grant if available. Focus SHADOW is observation, not diary permission. Never send passwords or tokens.
6. Only after READY, send a question such as "What evidence supports this conclusion?" If EDGE reports a missing runner or failed check, follow recovery. Never repeat an uncertain request.

**OneShell:** ESITO (status), A (verified original iKant answer), B (ChatGPT/Host), PROVA (evidence), EDGE (limits), NEXT (safe steps). A stays empty without fresh admission. Ready: questions address iKant; `host: Show session status.` addresses Host for one message only.

**iKCP/0 prototype:** [local carrier](scripts/session-host-carrier.py) if supported; no native ChatGPT hook. WHAT/software → HOW/Host → RESULT/observation. MF/2: discover, choose, check, trace, recover per frame; visibility not guaranteed. ZIP does not install Project instructions. You authorize choices and transfer the archive; Host mediates and renders; verified Node owns A. Host checks both canonical originals even before Node, emits eligible images at their anchors and reports blockers. Draft review is not independent rendering proof.

## MCP staging on Render Free

**Experimental, testable, not guaranteed.** Same core, separate authorized MCP client/state; gated `/mcp` → `ikant_turn`; not Project installation. **Operator-reported staging; live operation not independently attested:** [staging endpoint](https://ikant-edu-mcp-staging.onrender.com/). It does **not** prove which Git SHA is running. [Render Free limitations](https://render.com/docs/free): after 15 minutes without inbound traffic, sleep possible; wake takes about one minute. A first MCP call may time out. Ephemeral storage can disappear; cross-restart state and replay are **not guaranteed**. Check `/healthz`; readiness does not unlock sealed ingress (503 `MCP_NOT_ADMITTED`). Gated operation needs independently verified OAuth, client evidence and explicit operator approval. [Runbook](docs/MCP_RENDER_GATES.md), [Blueprint](render.yaml).

### MCP: check first, connect only when admitted

1. Open [healthz](https://ikant-edu-mcp-staging.onrender.com/healthz). Timeout is inconclusive; 200 means readiness, not access. If sealed, stop and ask the service owner.
2. In an authorized MCP client (e.g. compatible ChatGPT workspace with private plugin creation), connect privately to `https://ikant-edu-mcp-staging.onrender.com/mcp` only after the owner confirms live source, gated service and OAuth setup. Follow [client setup and parity](docs/K4_CHATGPT_PLUGIN_PROJECT_PARITY.md). Do not use the website root as the MCP endpoint.
3. Complete the real provider's consent screen, check that only `ikant_turn` is exposed, and invoke a harmless question. The owner must witness two real turns and a replay for acceptance. Never paste credentials into chat or bypass sealed ingress.

MCP does not use Project instructions or ZIP. Source, client access and consent are separate observations. If gates are absent, use Session Chat; do not infer shared state.

## Two black boxes, one bounded advance

**The neural black box remains.** iKant does not expose model weights, latent representations, microscopic causal pathways or faithful internal reasoning; it keeps internal representations opaque. Explanations do not prove neural causality. **The admission black box can shrink.** Inspectable local admission rules: beyond logging, short of complete semantic explainability. The 17 Gold in [ontology.json](ontology.json) are functional responsibilities, not autonomous minds. [Architecture/owner map](docs/COGNITIVE_RESPONSIBILITIES.md).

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

Read without the diagram: intent, bounded perception, affect, semantic/social reasoning, memory and planning inform self-observation/control; precommit rejection blocks writes. Attributed feedback revises choices; conflicts stay attributed; auditor authenticates and decides. [Whole-mind map: action/observation/revision](docs/COGNITIVE_RESPONSIBILITIES.md#whole-mind-map-action-observation-and-revision). [Prediction cases](docs/COGNITIVE_RESPONSIBILITIES.md#predictive-readback).

**Neuroscience-informed analogies, not equivalences:** perception → bounded input; memory → attributed episodes/retrieval; attention/executive control → integration/inhibition; metacognition → self-monitoring; prediction error/plasticity → attributed outcomes/state revision. Functional mappings, not hippocampus, cortex or synapses. No neural emulation or subjective experience is established. [Scientific limits and falsifiers](docs/S2_NEUROSCIENCE_TRANSLATION.md).

## The value proposition — and its price

Compared with the **same unwrapped LLM** on the same requests, the historical qualified claim of local epistemic-semantic superiority concerns explicit executable admission rules, provenance, refusal and revision—not measured general answer quality or truth. A net benefit has **not** been measured independently. Control incurs latency, compute, audit storage, maintenance and false refusals; flexibility may decrease. An independent evaluation must compare competent memory/RAG, unsupported claims, missed contradictions, quality and total cost, then ablate each control. Another system with equivalent orchestration and enforcement could achieve similar benefits.

## Run the actual software

Requires **Node.js 22.13+**; maintenance CI pins [22.24.0](.node-version). Authorized matching source, ephemeral state, no external provider or third-party npm dependencies:

```sh
npm ci
npm run demo
npm run session-chat
```

Send one JSON line; repeat request ID to test replay:

```json
{"text":"Which evidence is contested?","requestId":"example-001","session":"local"}
```

MCP stdio: `npm run mcp`. [Host-language bridge](docs/EDU_HOST_LANGUAGE_BRIDGE.md) is **not** automatically connected to ChatGPT. [MCP integration](docs/K4_CHATGPT_PLUGIN_PROJECT_PARITY.md) needs separate client/deployment evidence. Fallback without provider is narrow.

Full Git checkout: `npm test` and `npm run falsify`.

Current: `npm run test:current`; history: `npm run test:history`. Neither replaces full CI. [CI inventory/minimum local checks](docs/MCP_FIRST_DEVELOPER.md#continuous-integration) and [developer/change guide](docs/MCP_FIRST_DEVELOPER.md): verify, build, rollback.

## Candidate uses

**Bank ICT audit**: challenge duplicated/withdrawn evidence. **Healthcare document governance**: compare superseded guidelines, not diagnose. **Public procurement review**: identify missing annexes, not award contracts. Also financial statement audit, enterprise risk/accounting, regulated systems, critical infrastructure, cyber and national security (unclassified documentary review only). [30 sector hypotheses, falsifiers, external gates](docs/INDUSTRIAL_ASSURANCE.md). No sector certification, autonomous decision authority or deployed vertical product.

**Enterprise epistemic debt.** Unsupported/stale/contested assumptions propagate into estimates, forecasts and controls. Attributed register: management-accounting research hypothesis, not implemented ledger, balance-sheet item, valuation or demonstrated ROI. [Accounting/other candidate pilots](docs/INDUSTRIAL_ASSURANCE.md#enterprise-epistemic-debt). Professionals own authentication, accounting policy and decisions.

## How iKant changes a later choice

Memory alone is not learning. **Attribute** (`addEvidence`), **commit** a forecast (`precommitClaimForecast`), **compare** a later attributed outcome (`reconcileClaimOutcome`), **revise** permitted state (`deriveCognitiveDelta` / `applyCognitiveDelta`), **test the effect** against unmodified state (`evaluateCognitiveDeltaAblation`). A reported outcome may be false. Later choices can change without retraining the LLM: bounded state adaptation, not a neural-weight update. [Current capability map](docs/COGNITIVE_RESPONSIBILITIES.md#current-capability-map).

## What is guaranteed — and what is not

**SOURCE**: inspectable rules, not execution. **TARGET_RUNTIME**: bounded tests and physical falsifiers on exact commit SHA. **EXTERNAL**: independent utility, sector acceptance, secure portability and deployment are **NOT_ATTESTED**. An accepted response is **not automatically *correct***. Local hashes are not trusted signatures or source truth. No phenomenal consciousness, universal AI superiority or autonomous material authority established. Full assurance is separate.

## Anatomy and size

| Open | Files | Size (kB) | Purpose |
| --- | ---: | ---: | --- |
| [`src/`](src/) | 21 | 603.492 | Core, state, access, presentation, comparators. |
| [`contracts/`](contracts/) | 90 | 1454.434 | Rules, qualification, historical evidence. |
| [`project/`](project/) | 5 | 343.404 | ChatGPT Project instructions and presentation. |
| [`assets/`](assets/) | 5 | 34.364 | Branding, export and [client inputs](assets/ikant-cognitive-gateway/). |
| [`test/`](test/) | 221 | 2874.697 | Native tests and experimental fixtures. |
| [`checks/`](checks/) | 8 | 131.333 | Specialist oracles and falsifiers. |
| [`scripts/`](scripts/) | 155 | 1377.040 | Build, verify, maintain and recover. |
| [`.github/`](.github/) | 19 | 169.233 | [CI workflows](.github/workflows/). |
| [`docs/`](docs/) | 53 | 815.732 | Explanations, runbooks, evidence. |
| [`archive/`](archive/) | 21 | 138.701 | Scientific memory and historical replay. |
| [`.codex/`](.codex/) | 1 | 0.056 | Optional agent configuration. |
| Root files | 8 | 70.166 | [Constitution](ontology.json), entry points, configuration. |
| **Total** | **607** | **8012.652** | Complete tracked repository. |

Snapshot tree `3ee18796c7560c290ca797f2cd8787fc0489af30` (before this table); decimal kB, all Git blobs including hidden files; excludes history, output, RAM, compression. Reproduce: `git ls-tree -r -l 3ee18796c7560c290ca797f2cd8787fc0489af30`.

**Software:** 21 modules, 247.827 kB cognitive core; [Modules/distribution boundaries](docs/MCP_FIRST_DEVELOPER.md#software-anatomy).

[Root inventory](docs/MCP_FIRST_DEVELOPER.md#repository-map) · [CI workflows](docs/MCP_FIRST_DEVELOPER.md#continuous-integration) · [Raccordo con CORA](docs/MCP_FIRST_DEVELOPER.md#raccordo-con-cora). [Developer guide](docs/MCP_FIRST_DEVELOPER.md) · [register](docs/DOCUMENTATION_REGISTER.md) · [Assurance quick-start](docs/MCP_FIRST_DEVELOPER.md#assurance-quick-start) · [Living SBOM/CSBOMA](docs/K1_ASSURANCE.md). Historical assurance requires archive and authentic Git. [Earlier anatomy](https://github.com/Luke883i/iKant-EDU/blob/569d44b2e2c5def3ecdf134bb3b72f4bcda33e0d/README.md): reported, NOT_ATTESTED.

## Scientific record and convergence

[Development trajectory](docs/DEVELOPMENT_TRAJECTORY.md) through PR132: 125 merged PRs, seven unmerged, 1,090 reachable commits. F05 replay: 80 matched pairs, 160 local turns, 48 identical answers, 32 required proof losses under ablation, 80 state matches. Bounded six-round comparison: COMPLETE 3/6, adaptive 5/6, competent fixed policy 6/6 criteria; fresh evidence reopened the stop.

**Raccordo con CORA.** [CORA](https://github.com/Luke883i/cora) derives AND obligations backwards; an AI observer challenges alternatives, pins Git, replays evidence and revises the plan. Native tests, physical mutations, rollback and separately executed CORA receipts qualify evidence; CORA is not a second core. [Programme alignment](docs/COGNITIVE_RESPONSIBILITIES.md#programme-alignment).

**Convergence:** local = scoped oracle closure; intermediate = preserved consumers and inherited duties; global = independent product acceptance AND all required gates. Missing evidence blocks closure; the observer cannot guarantee success, truth or termination. **Open cognition:** transfer, marginal/joint value and cost, qualified recurrence, independent utility and phenomenology. F05/F06 remain open; see [research memory](archive/research/README.md#reopening-rules).

## Evidence, limitations and further reading

[Developer/change guide](docs/MCP_FIRST_DEVELOPER.md) · [maintenance](AGENTS.md) · [documentation index](docs/INDEX.md) · [OneShell presentation](project/ONESHELL_PRESENTATION.md). Local research — not product admission. [Research memory](archive/research/README.md) is not active authority; [historical archive](archive/research/README.md#recovery): recovery/replay.

**Help and contributions:** [repository owner](https://github.com/Luke883i), [issues](https://github.com/Luke883i/iKant-EDU/issues). **License:** no `LICENSE` is committed; do not assume redistribution permission.

<details>
<summary>Specialist references and historical verification</summary>

[Research obligations](archive/research/README.md#reopening-rules) · [MCP FIRST DEVELOPER](docs/MCP_FIRST_DEVELOPER.md#verification-by-purpose) · [M1 TURN PARITY](docs/M1_TURN_PARITY.md) · [SELF LENS FOCUS EXPERIMENT](docs/SELF_LENS_FOCUS_EXPERIMENT.md) · [FOCUS SHADOW ASSURANCE](docs/FOCUS_SHADOW_ASSURANCE.md) · [S2APLUS COMPETITIVE EVALUATION](docs/S2APLUS_COMPETITIVE_EVALUATION.md) · [COGNITIVE RESPONSIBILITIES](docs/COGNITIVE_RESPONSIBILITIES.md#scientific-posture) · [ROADMAP](docs/ROADMAP.md) · [V6 SAME LLM COORDINATION](docs/V6_SAME_LLM_COORDINATION.md) · [K3 POST44 RENDER PILOT](docs/K3_POST44_RENDER_PILOT.md) · [canonical roadmap.json](contracts/canonical-roadmap.json) · [AUDIT4 ABSORPTION](docs/AUDIT4_ABSORPTION.md) · [DEVELOPMENT TRAJECTORY](docs/DEVELOPMENT_TRAJECTORY.md) · [DOCUMENTATION REGISTER](docs/DOCUMENTATION_REGISTER.md) · [core.mjs](src/core.mjs) · [REFERENCE GOLD ATLAS](docs/REFERENCE_GOLD_ATLAS.md) · [SELF MODEL ASSURANCE](docs/SELF_MODEL_ASSURANCE.md) · [LOCAL GOVERNANCE TRUST BOUNDARY](docs/LOCAL_GOVERNANCE_TRUST_BOUNDARY.md) · [SOVEREIGNTY ENGINEERING PROTOCOL](docs/SOVEREIGNTY_ENGINEERING_PROTOCOL.md) · [MCP R10 RELEASE GATE](docs/MCP_R10_RELEASE_GATE.md) · [tests](test/) · [V5 CORA SCIENTIFIC HARDENING](docs/V5_CORA_SCIENTIFIC_HARDENING.md) · [DIARIO EPISTEMIC SUPERIORITY](docs/DIARIO_EPISTEMIC_SUPERIORITY.md)

</details>
