# iKant-EDU

**Make the governance of generated answers inspectable, contestable and corrigible.**

*Cognition beyond the model.*

**A fluent AI answer is not necessarily a justified one.** iKant-EDU is experimental cognitive software for epistemic-semantic governance: it makes selected rules for accepting, challenging and revising AI-assisted claims inspectable and testable. It separates evidence, language, the admission boundary and authorized state change.

## Two black boxes, one bounded advance

iKant does not expose model weights or neural causality; it keeps internal representations opaque. The local admission rules are inspectable. The 17 Gold in [ontology.json](ontology.json) are functional responsibilities, not autonomous minds. [Architecture and owner map](docs/COGNITIVE_RESPONSIBILITIES.md).

**LLM without external epistemic controls:** question → candidate answer. **LLM governed by iKant:** attributed claims → checks → optional model → local admission → receipt and permitted state change.

```mermaid
flowchart LR
    Q["Attributed sources and question"] --> C["Core: evidence, memory, constraints"]
    C --> L["Optional language provider"]
    L --> D["Local answer / verify / abstain"]
    C --> D
    D --> R["Receipt and permitted state"]
    R -. "later permitted turn" .-> C
```

Read without the diagram: the core governs the candidate answer and records the local decision, not external truth.

## The value proposition — and its price

Compared with the **same unwrapped LLM** on the same requests, the historical qualified claim of local epistemic-semantic superiority concerns explicit executable admission rules, provenance, refusal and revision—not measured general answer quality or truth. A net benefit has **not** been measured independently. Control incurs latency, compute, audit storage, maintenance and false refusals; flexibility may decrease. An independent evaluation must compare competent memory/RAG, missed contradictions, quality and total cost, then ablate each control. Another system with equivalent orchestration and enforcement could achieve similar benefits.

## Product, software, repository

| Object | Identity |
| --- | --- |
| **Product** | Govern AI-assisted knowledge and decisions; not a guarantee of truth. |
| **Software** | One Node.js cognitive core, one StateVault writer, 17 functional responsibilities, optional language provider, scoped receipts. |
| **Repository** | The code, constitution, maintenance tools, tests, build and research memory needed to understand and qualify that realization. |

**Cognitive sovereignty.** The functional constitution and authorized state are distinct from the language provider. Session Chat and MCP are access surfaces, not iKant's identity. Provider, host and infrastructure replaceability are design objectives with scoped local evidence, not universal equivalence or secure migration guarantees. The operator retains authority; persistence and effects require authorization. The development archive is not the cognitive diary.

## Run the actual software

Requires **Node.js 22.13+** and an authorized matching source. No third-party npm dependency is declared. Start locally (ephemeral state, no external provider enabled by these commands):

```sh
npm run demo
npm run session-chat
```

Send one JSON line; repeat its request ID to exercise the replay boundary:

```json
{"text":"Which evidence is contested?","requestId":"example-001","session":"local"}
```

For MCP stdio use `npm run mcp` with a separately configured client. For ChatGPT use the [authorized Project handoff](project/INSTALL_SESSION_CHAT.md) and [ChatGPT Project instructions](project/PROMPT.md); install each Project Source separately. The [Host-language bridge](docs/EDU_HOST_LANGUAGE_BRIDGE.md) is **not** automatically connected to ChatGPT. [MCP integration](docs/K4_CHATGPT_PLUGIN_PROJECT_PARITY.md) requires its own client and deployment evidence. Without a provider, fallback is narrow.

For an authorized full maintenance checkout (including historical archive and authentic Git):

```sh
npm ci
npm test
npm run demo
```

For scoped current runtime assurance use `npm run test:current`; for explicit historical replay use `npm run test:history`. Neither replaces the full voting suite. These are different from first use. Follow the [developer/change guide](docs/MCP_FIRST_DEVELOPER.md) for scoped current tests, historical replay, build and rollback.

## Candidate uses

**Bank ICT audit**: challenge duplicated or withdrawn evidence. **Healthcare document governance**: compare superseded guidelines, not diagnose. **Public procurement review**: expose missing annexes, not award contracts. Candidate uses also include financial statement audit, enterprise risk and accounting, highly regulated systems, critical infrastructure, cyber and national security (unclassified documentary review only). [Thirty sector hypotheses, falsifiers and external gates](docs/INDUSTRIAL_ASSURANCE.md). No sector certification, autonomous decision authority or deployed vertical product.

**Enterprise epistemic debt.** Stale, unsupported or contested assumptions can propagate into accounting estimates, forecasts, controls and resource allocation. An attributed register of such exposures is a management-accounting research hypothesis, not an implemented enterprise ledger, recognized balance-sheet item, monetary valuation or demonstrated ROI. [Accounting and other candidate pilots](docs/INDUSTRIAL_ASSURANCE.md#enterprise-epistemic-debt). A qualified professional owns authentication, accounting policy and decisions.

## How iKant changes a later choice

Memory alone is not learning. The bounded cycle: `addEvidence` → `precommitClaimForecast` → `reconcileClaimOutcome` → `deriveCognitiveDelta` / `applyCognitiveDelta` → `evaluateCognitiveDeltaAblation`. A reported outcome may be false. Later choices can change without retraining the LLM: bounded state adaptation, not a neural-weight update. [Current capability map](docs/COGNITIVE_RESPONSIBILITIES.md#current-capability-map).

## Anatomy and size

One repository, conventional `main` branch, no `main/` directory. `src/` implements, `project/` configures access, `contracts/` specifies, `test/` falsifies, `scripts/` builds and verifies, `docs/` explains, `.github/workflows/` runs engineering checks. `archive/` holds research memory and historical replay, not an ordinary runtime input. Full historical assurance still consumes it.

Measured reference `3344f64654e05831d605314eb1f1e8136582c8b6` (local v5 predecessor, not a live size claim). Decimal bytes; overlapping perimeters are not additive. The current commit's exact logical inventory is `git ls-tree -r -l HEAD`; regenerate the native build and handoff builder for current distribution sizes. Embedded compressed sizes are snapshot references because the README itself is in the distribution.

| Perimeter | Files / commits | Logical bytes | Distribution bytes |
| --- | ---: | ---: | ---: |
| Session Chat | 28 | — | 255706 |
| Runtime distribution | 36 source + 2 metadata | — | 261960 |
| Runtime software (`src/`) | 21 | 486585 | — |
| Active repository (outside archive) | 498 | 5348524 | — |
| Tests (`test/`) | 153 | 1791688 | — |
| Archive | 10 | 50166 | — |
| Scientific memory (within archive) | 3 | 23493 | — |
| Full repository | 508 | 5398690 | 2033397 |
| Git genealogy | 1164 | — | 3737875 |

## What is guaranteed — and what is not

**SOURCE**: inspectable rules, not execution. **TARGET_RUNTIME**: bounded tests and physical falsifiers on an exact commit SHA. **EXTERNAL**: independent utility, sector acceptance, secure portability and deployment are **NOT_ATTESTED**. An accepted response is **not automatically *correct***. Local hashes are not trusted signatures or source truth. No phenomenal consciousness, universal AI superiority or autonomous material authority established. Full test and falsification closure remains a separate gate.

**CORA** ([separate repository](https://github.com/Luke883i/cora)) is the complementary engineering method: derive obligations backwards, falsify alternatives, verify changes and rollback. Neither product's identity is intended to be owned by a particular AI platform; actual substitution and CORA engine execution require their own evidence. CORA is not a second core or mandatory runtime service.

## MCP staging on Render Free

**Operator-reported staging; live operation not independently attested:** [staging endpoint](https://ikant-edu-mcp-staging.onrender.com/). It does **not** prove which Git SHA is running. [Render Free limitations](https://render.com/docs/free): after 15 minutes without inbound traffic the service may sleep; wake can take about one minute. A first MCP call may time out. Ephemeral storage can disappear; cross-restart state and replay are **not guaranteed**. Default sealed ingress can return 503 `MCP_NOT_ADMITTED`; waiting cannot unlock it. Gated operation needs independently verified OAuth, client evidence and explicit operator approval. [Runbook](docs/MCP_RENDER_GATES.md), [Blueprint](render.yaml).

## Evidence, limitations and further reading

Start with [developer/change guide](docs/MCP_FIRST_DEVELOPER.md), [maintenance](AGENTS.md), [documentation index](docs/INDEX.md) and [OneShell presentation](project/ONESHELL_PRESENTATION.md). [Local research — not product admission](archive/research/README.md). Local research — not product admission. Open scientific questions remain open; the archived snapshot is not the active authority. The [historical archive index](archive/legacy/research/README.md) lists explicit recovery and replay paths.

**Help and contributions:** [repository owner](https://github.com/Luke883i), [issues](https://github.com/Luke883i/iKant-EDU/issues). **License:** no `LICENSE` is committed; do not assume permission to redistribute.

<details>
<summary>Specialist references and historical verification</summary>

[README](archive/legacy/research/backlog/README.md) · [MCP FIRST DEVELOPER](docs/MCP_FIRST_DEVELOPER.md#verification-by-purpose) · [M1 TURN PARITY](docs/M1_TURN_PARITY.md) · [SELF LENS FOCUS EXPERIMENT](docs/SELF_LENS_FOCUS_EXPERIMENT.md) · [FOCUS SHADOW ASSURANCE](docs/FOCUS_SHADOW_ASSURANCE.md) · [S2APLUS COMPETITIVE EVALUATION](docs/S2APLUS_COMPETITIVE_EVALUATION.md) · [COGNITIVE RESPONSIBILITIES](docs/COGNITIVE_RESPONSIBILITIES.md#scientific-posture) · [ROADMAP](docs/ROADMAP.md) · [V6 SAME LLM COORDINATION](docs/V6_SAME_LLM_COORDINATION.md) · [K3 POST44 RENDER PILOT](docs/K3_POST44_RENDER_PILOT.md) · [canonical roadmap.json](contracts/canonical-roadmap.json) · [K1 ASSURANCE](docs/K1_ASSURANCE.md) · [AUDIT4 ABSORPTION](docs/AUDIT4_ABSORPTION.md) · [DEVELOPMENT TRAJECTORY](docs/DEVELOPMENT_TRAJECTORY.md) · [DOCUMENTATION REGISTER](docs/DOCUMENTATION_REGISTER.md) · [core.mjs](src/core.mjs) · [REFERENCE GOLD ATLAS](docs/REFERENCE_GOLD_ATLAS.md) · [SELF MODEL ASSURANCE](docs/SELF_MODEL_ASSURANCE.md) · [LOCAL GOVERNANCE TRUST BOUNDARY](docs/LOCAL_GOVERNANCE_TRUST_BOUNDARY.md) · [SOVEREIGNTY ENGINEERING PROTOCOL](docs/SOVEREIGNTY_ENGINEERING_PROTOCOL.md) · [MCP R10 RELEASE GATE](docs/MCP_R10_RELEASE_GATE.md) · [tests](test/) · [V5 CORA SCIENTIFIC HARDENING](docs/V5_CORA_SCIENTIFIC_HARDENING.md) · [DIARIO EPISTEMIC SUPERIORITY](docs/DIARIO_EPISTEMIC_SUPERIORITY.md)

</details>
