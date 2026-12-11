# iKant-EDU

**Make the governance of generated answers inspectable, contestable and corrigible.**

**A fluent AI answer is not necessarily a justified one.** A bank auditor may find evidence contradicting an earlier conclusion. iKant records attributed evidence, preserves conflicts and governs whether to answer, verify or abstain. This is **epistemic-semantic governance** of a local **admission boundary**, not visibility into the language model.

## Two black boxes, one bounded advance

**The neural black box remains.** iKant does not expose model weights, latent representations, microscopic causal pathways or faithful internal reasoning; it keeps internal representations opaque. Verbal explanations do not prove neural causality.

**The admission black box can shrink.** A replaceable LLM supplies language; a Node core checks attributed sources, contradictions, permitted memory and revision. Code, tests and scoped receipts expose some admission and state-change rules. Contested sources are not facts; local auditability is more than logging, less than complete semantic explainability.

## The value proposition — and its price

Compared with the **same unwrapped LLM** on the same requests, iKant makes a **qualified claim of local epistemic-semantic superiority** for executable admission rules, provenance, refusal and revision, not general intelligence or truthfulness. Another system with equivalent orchestration and enforcement could achieve similar benefits.

The testable hypothesis is **fewer unjustified admissions and more reconstructible challenges at a known cost**. Control incurs latency, compute, audit storage, maintenance and false refusals; flexibility may decrease. A net benefit has **not** been measured independently. An **independent evaluation** must pair the same model and inputs, compare with competent memory/RAG, measure unsupported claims, missed conflicts, false refusals and costs; then ablate each control. Local tests do not certify truth or answer quality.

## Product, software, repository

| Object | Meaning | iKant-EDU | Limit |
| --- | --- | --- | --- |
| **Product** | A human-facing result. | Challenge and revise AI-assisted claims. | Human benefit unverified. |
| **Software** | Executable rules and state. | One Node.js core, 17 functional responsibilities, one StateVault writer, optional LLM and receipts. | No truth guarantee. |
| **Repository** | Source, contracts, history. | Ontology, tests and evidence records. | CI is not deployment. |

## Local quickstart

Requires **Node.js 22.13+** and an authorized local checkout.

```sh
npm ci
npm run demo
npm run session-chat
```

For maintenance run `npm run test:current`, `npm test` and the [developer/change guide](docs/MCP_FIRST_DEVELOPER.md).

Local session input:

```json
{"text":"Which evidence is contested?","requestId":"example-001","session":"local"}
```

## How a turn is governed

| Same language model, two architectures | What happens |
| --- | --- |
| **LLM without external epistemic controls** | Request → model → plausible answer; source checks and durable revisions need extra software. |
| **LLM governed by iKant** | Request + attributed evidence → cognitive checks → optional model → local admission decision → scoped receipt and permitted state update. |

**Figure 1 — same LLM, different governance (logical view):**

```mermaid
flowchart LR
    Q["Question and attributed sources"] --> C["iKant: evidence, memory, constraints"]
    C --> L["Optional LLM: candidate words"]
    L --> D["Local decision: answer / verify / abstain"]
    C --> D
    D --> R["Receipt and permitted state change"]
    R -. "later permitted turn" .-> C
```

**Read without the diagram:** attributed information enters bounded checks; the optional model supplies words; local rules govern the decision and record a trace. Disputed bank evidence can trigger a source-bound `CognitiveDelta` and **VERIFY**; same-state ablation tests the decision effect, not source truth.

A correction can affect later choices **without retraining the LLM**: bounded adaptation, not neural learning. The assurance levels below distinguish source, runtime and independent evidence. [Cognitive model and source map](docs/COGNITIVE_RESPONSIBILITIES.md); [regulated-sector scenarios](docs/INDUSTRIAL_ASSURANCE.md).

The 17 Gold in [`ontology.json`](ontology.json) are **functional responsibilities**, not autonomous minds. Host, language provider and Node core have distinct authority.

## How iKant changes a later choice

Memory alone is not learning. The bounded cycle has five operations:

| Step | Everyday meaning | Source-owned operation |
| --- | --- | --- |
| **1. Attribute** | Record *who says what* and whether sources conflict. | `addEvidence` |
| **2. Commit** | Preserve a forecast before its outcome is reported. | `precommitClaimForecast` |
| **3. Compare** | Match a later caller-attributed outcome to the original forecast, without silently rewriting it. | `reconcileClaimOutcome` |
| **4. Revise** | Apply a permitted, claim-bound change to operational state. | `deriveCognitiveDelta`, `applyCognitiveDelta` |
| **5. Test the effect** | Ask whether the next local decision differs *with vs. without* that revision. | `evaluateCognitiveDeltaAblation` |

**Audit example:** a later source disputes an ICT control. Both records remain attributed; iKant can flag the conflict and request verification. The auditor authenticates the files and decides. **A reported outcome may be false**; narrow matching is not general understanding. This is state-based adaptation, not a neural-weight update. [See the owner-level cognitive explanation](docs/COGNITIVE_RESPONSIBILITIES.md).

**Local research — not product admission.** [SelfLens](docs/SELF_LENS_FOCUS_EXPERIMENT.md), [focus shadow](docs/FOCUS_SHADOW_ASSURANCE.md) and [competitive evaluation](docs/S2APLUS_COMPETITIVE_EVALUATION.md) preserve earlier synthetic comparisons and physical falsifiers in their specialist owners; none establishes production benefit.

Local research covers qualified adoption, recurrence, criterion revision, economical vetoes and isolated reassessment; eligibility is not permission. Ordinary-core read reuse preserves capabilities; reduced probes cannot replace it. [Current capability map](docs/COGNITIVE_RESPONSIBILITIES.md#current-capability-map), [scientific posture](docs/COGNITIVE_RESPONSIBILITIES.md#scientific-posture), [roadmap](docs/ROADMAP.md): cross-domain qualification remains open.

## What is guaranteed — and what is not

| Evidence level | Auditable claim | Boundary |
| --- | --- | --- |
| **SOURCE** | Code defines limited source attribution, admission rules, revision and one authorized state writer. | Reading source cannot establish truth, security or execution. |
| **TARGET_RUNTIME** | Named tests, physical mutations and GitHub checks can demonstrate those local rules on an **exact commit SHA**. | A passing suite is neither a third-party audit nor a production guarantee. |
| **EXTERNAL** | A future independent study can determine whether outcomes improve relative to the same LLM and a capable RAG/memory system, including latency and false refusals. | **NOT_ATTESTED** until independent results and appropriate sector approvals exist. |

A local hash binds bytes and a receipt under stated trust assumptions, not bank claims, neural causality or regulated sign-off. **No automatic approval, bank audit opinion, medical decision, procurement award or deployed ChatGPT integration is implied.**

## Where the mechanism might help

| Proposed sector | Human question | What iKant could make contestable |
| --- | --- | --- |
| **Bank ICT audit** | Is a control really supported by independent evidence? | Duplicated attestations, withdrawn sources and unresolved findings. |
| **Healthcare document governance** | Is this procedure based on current guidance? | Superseded documents, reported revisions and missing source authority. |
| **Public procurement review** | Which submitted file supports this requirement? | Missing annexes and unsupported completeness conclusions. |

These are **test scenarios, not validated installations**. See [sector risks and oracles](docs/INDUSTRIAL_ASSURANCE.md) and [same-model evaluation](docs/V6_SAME_LLM_COORDINATION.md).

## MCP staging on Render Free

**Operator-reported staging; live operation not independently attested:** [iKant-EDU MCP staging](https://ikant-edu-mcp-staging.onrender.com/) is operator-reported deployed. The [Render Blueprint](render.yaml) specifies Frankfurt, Free and manual deployment. This URL does **not** prove which Git SHA is running, OAuth consent or ChatGPT connection.

**First-request cold start:** Render Free may spin down after about 15 minutes without inbound traffic; waking takes about one minute. A first MCP call may time out. Check `/healthz`; retry only after readiness, without guaranteed success. Ephemeral storage can disappear on restart: cross-restart state and replay are **not guaranteed**. [Render Free limitations](https://render.com/docs/free).

**Cold start is not a security gate:** default **`sealed`** ingress can return 200 at `/healthz` and 503 `MCP_NOT_ADMITTED` at `/mcp`; waiting cannot unlock it. `gated` use requires independently verified OAuth, consent, client tests and operator authorization. [Render runbook](docs/MCP_RENDER_GATES.md), [K3 acceptance](docs/K3_POST44_RENDER_PILOT.md), [K4 plugin boundary](docs/K4_CHATGPT_PLUGIN_PROJECT_PARITY.md).

## Run the actual software

Without a provider, fallback is narrow. **Two ChatGPT routes share the core, not installation:** [Project](project/INSTALL_SESSION_CHAT.md) needs [ChatGPT Project instructions](project/PROMPT.md), verified manual ZIP and authorized Node; [MCP plugin](docs/K4_CHATGPT_PLUGIN_PROJECT_PARITY.md) needs authenticated deployment. The [bidirectional Host-language bridge](docs/EDU_HOST_LANGUAGE_BRIDGE.md) is **not** automatically connected to ChatGPT. Install each Project Source separately. [Local M1 parity](docs/M1_TURN_PARITY.md) does not prove native ChatGPT UX.

## Evidence, limitations and further reading

Local receipts establish scoped admission, refusal and state, **not** truth, neural causality or product benefit. An accepted response is **not automatically *correct***. Consciousness, durable autobiographical memory, native ChatGPT dispatch and independently measured value remain unestablished.

| Question | Authoritative place |
| --- | --- |
| **Cognitive mechanism, industrial uses and falsifiers** | [Functional responsibilities](docs/COGNITIVE_RESPONSIBILITIES.md), [industry assurance](docs/INDUSTRIAL_ASSURANCE.md), [V6 independent study](docs/V6_SAME_LLM_COORDINATION.md). |
| **Canonical F-phase roadmap and independent gates** | [Generated roadmap](docs/ROADMAP.md), [source contract](contracts/canonical-roadmap.json), [agent governance](AGENTS.md), [K1 evidence](docs/K1_ASSURANCE.md), [AUDIT4](docs/AUDIT4_ABSORPTION.md). |
| **History and documentation** | [Trajectory](docs/DEVELOPMENT_TRAJECTORY.md), [complete Markdown register](docs/DOCUMENTATION_REGISTER.md), [documentation index](docs/INDEX.md). |
| **Inspect source and runtime** | [Core](src/core.mjs), [ontology](ontology.json), [Gold Atlas](docs/REFERENCE_GOLD_ATLAS.md), [engineering assurance](docs/SELF_MODEL_ASSURANCE.md). |
| **Trust and sovereignty** | [Operator signature boundary](docs/LOCAL_GOVERNANCE_TRUST_BOUNDARY.md), [sovereignty](docs/SOVEREIGNTY_ENGINEERING_PROTOCOL.md). |
| **Integration and development** | [First developer](docs/MCP_FIRST_DEVELOPER.md), [OneShell presentation](project/ONESHELL_PRESENTATION.md), [MCP release dossier](docs/MCP_R10_RELEASE_GATE.md), [Render runbook](docs/MCP_RENDER_GATES.md), [Blueprint](render.yaml). |
| **Tests and limits** | [Tests](test/), [V5 review](docs/V5_CORA_SCIENTIFIC_HARDENING.md), [V6 protocol](docs/V6_SAME_LLM_COORDINATION.md). |

[Diario cognitivo: contratto e limiti](docs/DIARIO_EPISTEMIC_SUPERIORITY.md).

**Help and contributions:** [repository owner](https://github.com/Luke883i), [issues](https://github.com/Luke883i/iKant-EDU/issues), [developer/change guide](docs/MCP_FIRST_DEVELOPER.md). **License:** no `LICENSE` is committed; do not assume permission to redistribute. 

**In short:** opaque language generation, partly auditable admission; user benefit remains unverified.
