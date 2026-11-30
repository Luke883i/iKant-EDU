# iKant-EDU

**Make the governance of generated answers inspectable, contestable and corrigible.**

A language model can produce a plausible sentence without revealing the internal process that produced it. iKant-EDU addresses a different, more tractable question: **under which observable rules did a software system admit that sentence, attach evidence, preserve a conflict, revise a claim or change its local state?** It is experimental software for **epistemic-semantic governance** of this local admission boundary.

## Two black boxes, one bounded advance

**The neural black box remains.** iKant does not expose model weights, latent representations, microscopic causal pathways or faithful chains of internal reasoning. A verbal explanation is not automatically a causal explanation and leaves **internal representations opaque** to the surrounding software.

**The admission black box can shrink.** Around a replaceable LLM, the existing Node core coordinates bounded intent, attributed sources, contradictions, permitted memory, constraints and revision conditions. Its code and tests expose some of the rules; scoped receipts connect the actual request, accepted answer and state of a turn. That changes part of the interaction from an outcome merely observed to a procedure that can be inspected, challenged and corrected.

Contested sources are not established facts; contradictions remain visible. Receipts audit *which bytes and state local rules accepted*, not whether assertions are true or why the neural network chose its words. **Local auditability is more than a log, but less than complete semantic explainability.**

## The value proposition — and its price

Compared with the **same unwrapped LLM** on the same requests, iKant makes a **qualified claim of local epistemic-semantic superiority** where executable admission rules, provenance, refusals and revision boundaries matter. This is a structural advantage over an otherwise ungoverned model call, **not** a claim that iKant is generally smarter, more truthful or uniquely capable. Another system with equivalent orchestration and enforcement could achieve similar benefits.

The hypothesis to test is **fewer unjustified admissions and more reconstructible challenges at a known cost**. Control incurs latency, compute, audit storage, maintenance and false refusals; greater restriction can also reduce flexibility. A net benefit has **not** been measured independently. An **independent evaluation** should compare paired requests with the same model, inputs and evaluators; measure unsupported admissions, hidden conflicts, attribution errors, false refusals and operating cost; then ablate each control. Source-level tests establish bounded mechanisms, **not** independent world truth or improved answer quality.

## Product, software, repository

| Object | Meaning | iKant-EDU | Limit |
| --- | --- | --- | --- |
| **Product** | A human-facing outcome and its acceptance criteria. | A proposed interaction in which accepted claims can be inspected, contested and revised. | Human comprehension and value remain externally unverified. |
| **Software** | Executable rules, interfaces and state in an actual runtime. | One Node.js cognitive core, 17 declared functional responsibilities, one StateVault writer, optional language provider and scoped receipts. | Rules inspect local transitions; they do not certify truth. |
| **Repository** | Version-controlled source, contracts, tests and history. | This source tree, ontology, reproducible checks and research records. | Tests do not prove user benefit. |

## How a turn is governed

| Same language model, two architectures | What happens |
| --- | --- |
| **LLM without external epistemic controls** | Request → model → plausible answer; source checks and durable revisions need extra software. |
| **LLM governed by iKant** | Request + attributed evidence → cognitive checks → optional model → local admission decision → scoped receipt and permitted state update. |

```text
QUESTION + SOURCES
       |             Control is outside neural weights.
       v
INTENT / EVIDENCE / CONTRADICTIONS / PERMITTED MEMORY
       |                 ^
       v                 | next permitted turn
OPTIONAL LLM -> CANDIDATE  |
       |                 |
       v                 |
ADMISSION / REFUSAL / REVISION
       |                 |
       +--> StateVault --+
       +--> RECEIPT -> OneShell: ESITO | A | B | PROVA | EDGE | NEXT
```

**Accessible reading:** iKant does not reveal why the model chose its words; it exposes selected rules governing whether a candidate can be admitted, challenged or revised. A correction can affect later choices without retraining the LLM: bounded adaptation, not neural learning. [Cognitive model and source map](docs/COGNITIVE_RESPONSIBILITIES.md); [regulated-sector scenarios](docs/INDUSTRIAL_ASSURANCE.md).

The 17 Gold in [`ontology.json`](ontology.json) are **functional responsibilities**, not autonomous minds. Host, language provider and Node core have distinct authority.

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
| **Canonical roadmap and scope** | [Generated roadmap](docs/ROADMAP.md), [source contract](contracts/canonical-roadmap.json), [K1 evidence](docs/K1_ASSURANCE.md), [AUDIT4](docs/AUDIT4_ABSORPTION.md). |
| **History and documentation** | [Trajectory](docs/DEVELOPMENT_TRAJECTORY.md), [complete Markdown register](docs/DOCUMENTATION_REGISTER.md), [documentation index](docs/INDEX.md). |
| **Inspect source and runtime** | [Core](src/core.mjs), [ontology](ontology.json), [Gold Atlas](docs/REFERENCE_GOLD_ATLAS.md), [engineering assurance](docs/SELF_MODEL_ASSURANCE.md). |
| **Trust and sovereignty** | [Operator signature boundary](docs/LOCAL_GOVERNANCE_TRUST_BOUNDARY.md), [sovereignty](docs/SOVEREIGNTY_ENGINEERING_PROTOCOL.md). |
| **Integration and development** | [First developer](docs/MCP_FIRST_DEVELOPER.md), [OneShell presentation](project/ONESHELL_PRESENTATION.md), [MCP release dossier](docs/MCP_R10_RELEASE_GATE.md), [Render runbook](docs/MCP_RENDER_GATES.md), [Blueprint](render.yaml). |
| **Tests and limits** | [Tests](test/), [V5 review](docs/V5_CORA_SCIENTIFIC_HARDENING.md), [V6 protocol](docs/V6_SAME_LLM_COORDINATION.md). |

[Diario cognitivo: contratto e limiti](docs/DIARIO_EPISTEMIC_SUPERIORITY.md).

**Help and contributions:** [repository owner](https://github.com/Luke883i), [issues](https://github.com/Luke883i/iKant-EDU/issues), [developer/change guide](docs/MCP_FIRST_DEVELOPER.md). **License:** no `LICENSE` is committed; do not assume permission to redistribute. 

**In short:** opaque language generation, partly auditable admission; user benefit remains unverified.
