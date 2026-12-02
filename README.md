# iKant-EDU

**Make the governance of generated answers inspectable, contestable and corrigible.**

**A fluent AI answer is not necessarily a justified one.** Imagine a bank auditor finding a document that contradicts an earlier conclusion. iKant gives the software a way to record attributed evidence, retain the conflict and decide whether to answer, verify or abstain on a later turn. This is **epistemic-semantic governance** of a local **admission boundary**: control over which answer the system permits, not visibility inside the language model.

## Two black boxes, one bounded advance

**The neural black box remains.** iKant does not expose model weights, latent representations, microscopic causal pathways or faithful internal reasoning; it leaves **internal representations opaque**. A verbal explanation cannot prove neural causality.

**The admission black box can shrink.** A replaceable LLM supplies language; a Node core checks attributed sources, contradictions, permitted memory and conditions for revision. Code, tests and scoped receipts make some admission and state-change rules inspectable. Contested sources are not facts. **Local auditability is more than a log, but less than complete semantic explainability.**

## The value proposition — and its price

Compared with the **same unwrapped LLM** on the same requests, iKant makes a **qualified claim of local epistemic-semantic superiority** where executable admission rules, provenance, refusals and revision boundaries matter. This is a structural advantage over an otherwise ungoverned model call, **not** a claim that iKant is generally smarter, more truthful or uniquely capable. Another system with equivalent orchestration and enforcement could achieve similar benefits.

The testable hypothesis is **fewer unjustified admissions and more reconstructible challenges at a known cost**. Control incurs latency, compute, audit storage, maintenance and false refusals; it can reduce flexibility. A net benefit has **not** been measured independently. An **independent evaluation** must pair the same model and inputs, compare with a competent memory/RAG baseline, count unsupported claims, missed conflicts, false refusals and costs; then ablate each control. Local tests do **not** certify external truth or answer quality.

## Product, software, repository

| Object | Meaning | iKant-EDU | Limit |
| --- | --- | --- | --- |
| **Product** | A human-facing result. | Challenge and revise AI-assisted claims. | Human benefit unverified. |
| **Software** | Executable rules and state. | One Node.js core, 17 functional responsibilities, one StateVault writer, optional LLM and receipts. | No truth guarantee. |
| **Repository** | Source, contracts, history. | Ontology, tests and evidence records. | CI is not deployment. |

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

**Read without the diagram:** attributed information enters bounded checks; an optional model generates words; iKant's local rules govern the decision and record a trace. **Example:** a bank control seems verified; a later source disputes it. iKant can preserve the discrepancy, apply a source-bound `CognitiveDelta`, and choose **VERIFY** next time. A same-state ablation can test whether the revision changed that choice; it cannot prove the source true.

**Three levels of assurance:** **SOURCE** — rules and owners can be inspected; **TARGET_RUNTIME** — named tests and mutations pass on a pinned SHA; **EXTERNAL** — real-world benefit and regulated use require independent review. A correction can affect later choices **without retraining the LLM**: bounded adaptation, not neural learning. [Cognitive model and source map](docs/COGNITIVE_RESPONSIBILITIES.md); [regulated-sector scenarios](docs/INDUSTRIAL_ASSURANCE.md).

The 17 Gold in [`ontology.json`](ontology.json) are **functional responsibilities**, not autonomous minds. Host, language provider and Node core have distinct authority.

## How iKant changes a later choice

A memory alone is not evidence of learning. iKant's bounded cognitive cycle connects **five different software operations**:

| Step | Everyday meaning | Source-owned operation |
| --- | --- | --- |
| **1. Attribute** | Record *who says what* and whether sources conflict. | `addEvidence` |
| **2. Commit** | Preserve a forecast before its outcome is reported. | `precommitClaimForecast` |
| **3. Compare** | Match a later caller-attributed outcome to the original forecast, without silently rewriting it. | `reconcileClaimOutcome` |
| **4. Revise** | Apply a permitted, claim-bound change to operational state. | `deriveCognitiveDelta`, `applyCognitiveDelta` |
| **5. Test the effect** | Ask whether the next local decision differs *with vs. without* that revision. | `evaluateCognitiveDeltaAblation` |

**Audit example:** a report initially supports a bank's ICT control. Another file later challenges that source. The system can retain both records, flag the conflict and decide to verify rather than issue an unqualified conclusion. An auditor must still authenticate the original files and decide whether the control truly passes. **A reported outcome may be false**, and narrow claim matching does not imply general human-like understanding. This is state-based adaptation, not a neural-weight update. [See the owner-level cognitive explanation](docs/COGNITIVE_RESPONSIBILITIES.md).

**Research candidate — not enabled:** a [read-only SelfLens and causal-focus experiment](docs/SELF_LENS_FOCUS_EXPERIMENT.md) measures whether contradictions from unrelated cases drive excessive verification. It does **not** change live decisions or grant authority; scientific benefit remains unmeasured.

**Slice 2A research:** a [signed focus-ticket shadow study](docs/FOCUS_SHADOW_ASSURANCE.md) compares 100,000 synthetic multi-layer scenarios and 20 physical mutants against the current core and a simple signed baseline. **No production focus authorization or cognitive benefit is asserted.**

**S2A+ comparison:** [an annotated, reproducible competitive trial](docs/S2APLUS_COMPETITIVE_EVALUATION.md) challenges SelfLens against a cheaper deterministic filter over one million synthetic variations. **The experimental focus is not activated; external semantic and ChatGPT benefit remain unverified.**

## What is guaranteed — and what is not

| Evidence level | Auditable claim | Boundary |
| --- | --- | --- |
| **SOURCE** | Code defines limited source attribution, admission rules, revision and one authorized state writer. | Reading source cannot establish truth, security or execution. |
| **TARGET_RUNTIME** | Named tests, physical mutations and GitHub checks can demonstrate those local rules on an **exact commit SHA**. | A passing suite is neither a third-party audit nor a production guarantee. |
| **EXTERNAL** | A future independent study can determine whether outcomes improve relative to the same LLM and a capable RAG/memory system, including latency and false refusals. | **NOT_ATTESTED** until independent results and appropriate sector approvals exist. |

A local cryptographic hash can connect particular bytes and a receipt under its stated trust assumptions; it cannot authenticate a bank's assertion, prove that a neural explanation is faithful, or sign off a regulated workflow. **No automatic approval, bank audit opinion, medical decision, procurement award or deployed ChatGPT integration is implied.**

## Where the mechanism might help

| Proposed sector | Human question | What iKant could make contestable |
| --- | --- | --- |
| **Bank ICT audit** | Is a control really supported by independent evidence? | Duplicated attestations, withdrawn sources and unresolved findings. |
| **Healthcare document governance** | Is this procedure based on current guidance? | Superseded documents, reported revisions and missing source authority. |
| **Public procurement review** | Which submitted file supports this requirement? | Missing annexes and unsupported completeness conclusions. |

These are **test scenarios, not validated installations**. [Sector risk, positive/negative oracles and external gates](docs/INDUSTRIAL_ASSURANCE.md) and [the same-model experimental protocol](docs/V6_SAME_LLM_COORDINATION.md) specify what must be checked before stronger claims are made.

## MCP staging on Render Free

**Operator-reported staging; live operation not independently attested:** [iKant-EDU MCP staging](https://ikant-edu-mcp-staging.onrender.com/) has been deployed by the service owner. The [Render Blueprint](render.yaml) specifies Frankfurt, a **Free** web service and manual deployment. This URL alone does **not** prove which Git SHA is running, OAuth consent, or a connected ChatGPT MCP tool.

**First-request cold start:** Render Free spins down after about **15 minutes without inbound traffic**; the next request wakes it, usually taking about **one minute**. A first MCP call may **time out or fail while waking**. Check `/healthz` and retry a new request only after the service becomes ready; retry does not guarantee success. Render Free also loses ephemeral local filesystem changes on spin-down/restart, so cross-restart state and replay are **not guaranteed**. [Render Free limitations](https://render.com/docs/free).

**Cold start is not a security gate:** the iKant ingress defaults to **`sealed`**; `/healthz` may return 200 while `/mcp` intentionally returns **503 `MCP_NOT_ADMITTED`**. Waiting will not unlock it. Actual `gated` use requires independently verified OAuth, consent, client tests and operator authorization. See the [Render runbook](docs/MCP_RENDER_GATES.md), [K3 acceptance](docs/K3_POST44_RENDER_PILOT.md) and [K4 plugin boundary](docs/K4_CHATGPT_PLUGIN_PROJECT_PARITY.md).

## Run the actual software

Requires **Node.js 22.13+** and an authorized local checkout.

```sh
npm ci
npm test
npm run demo
npm run session-chat
```

Local session input:

```json
{"text":"Which evidence is contested?","requestId":"example-001","session":"local"}
```

Without a language provider, the fallback is narrow. **Two ChatGPT routes share the core, not their installation:** [Project](project/INSTALL_SESSION_CHAT.md) requires [ChatGPT Project instructions](project/PROMPT.md), a verified manual ZIP and an authorized Node runner; [MCP plugin](docs/K4_CHATGPT_PLUGIN_PROJECT_PARITY.md) requires a separately deployed, authenticated server. The [bidirectional Host-language bridge](docs/EDU_HOST_LANGUAGE_BRIDGE.md) is **not** automatically connected to ChatGPT. Install every Project Source separately. Local [M1 parity](docs/M1_TURN_PARITY.md) does not prove native ChatGPT UX.

## Evidence, limitations and further reading

Local receipts establish scoped admission, refusal and state, **not** independent truth, neural causality or product benefit. An accepted response is **not automatically *correct***. Consciousness, durable autobiographical memory, native ChatGPT dispatch and independently measured value remain unestablished.

| Question | Authoritative place |
| --- | --- |
| **Cognitive mechanism, industrial uses and falsifiers** | [Functional responsibilities](docs/COGNITIVE_RESPONSIBILITIES.md), [industry assurance](docs/INDUSTRIAL_ASSURANCE.md), [V6 independent study](docs/V6_SAME_LLM_COORDINATION.md). |
| **Canonical roadmap and scope** | [Generated roadmap](docs/ROADMAP.md), [source contract](contracts/canonical-roadmap.json), [agent governance](AGENTS.md), [K1 evidence](docs/K1_ASSURANCE.md), [AUDIT4](docs/AUDIT4_ABSORPTION.md). |
| **History and documentation** | [Trajectory](docs/DEVELOPMENT_TRAJECTORY.md), [complete Markdown register](docs/DOCUMENTATION_REGISTER.md), [documentation index](docs/INDEX.md). |
| **Inspect source and runtime** | [Core](src/core.mjs), [ontology](ontology.json), [Gold Atlas](docs/REFERENCE_GOLD_ATLAS.md), [engineering assurance](docs/SELF_MODEL_ASSURANCE.md). |
| **Trust and sovereignty** | [Operator signature boundary](docs/LOCAL_GOVERNANCE_TRUST_BOUNDARY.md), [sovereignty](docs/SOVEREIGNTY_ENGINEERING_PROTOCOL.md). |
| **Integration and development** | [First developer](docs/MCP_FIRST_DEVELOPER.md), [OneShell presentation](project/ONESHELL_PRESENTATION.md), [MCP release dossier](docs/MCP_R10_RELEASE_GATE.md), [Render runbook](docs/MCP_RENDER_GATES.md), [Blueprint](render.yaml). |
| **Tests and limits** | [Tests](test/), [V5 review](docs/V5_CORA_SCIENTIFIC_HARDENING.md), [V6 protocol](docs/V6_SAME_LLM_COORDINATION.md). |

[Diario cognitivo: contratto e limiti](docs/DIARIO_EPISTEMIC_SUPERIORITY.md).

**Help and contributions:** [repository owner](https://github.com/Luke883i), [issues](https://github.com/Luke883i/iKant-EDU/issues), [developer/change guide](docs/MCP_FIRST_DEVELOPER.md). **License:** no `LICENSE` is committed; do not assume permission to redistribute. 

**In short:** opaque language generation, partly auditable admission; user benefit remains unverified.
