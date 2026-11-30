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
| **Repository** | Version-controlled source, contracts, tests and history. | This source tree, ontology, reproducible checks and research records. | A green test is not a deployed product or proof of user benefit. |

## How a turn is governed

```text
Human request + attributed evidence
                 |
                 v
Intent / contradictions / allowed memory / constraints
                 |
                 v
Replaceable language provider (optional) -> candidate text
                 |
                 v
Existing cognitive core -> accept / refuse / revise within local rules
                 |
                 v
StateVault (one writer) + receipt -> OneShell: ESITO | A | B | PROVA | EDGE | NEXT
```

The 17 Gold in [`ontology.json`](ontology.json) are **functional responsibilities**, not autonomous minds. Host, language provider and Node core have distinct authority. The acceptance boundary does not reconstruct hidden model reasoning.

## Run the actual software

Requires **Node.js 22.13+** and an authorized local checkout.

```sh
npm ci
npm test
npm run demo
npm run session-chat
```

The local session reads one JSON object per line:

```json
{"text":"Which evidence is contested?","requestId":"example-001","session":"local"}
```

Without a language provider, the fallback is narrow. **Two ChatGPT routes share the core, not their installation:** [Project](project/INSTALL_SESSION_CHAT.md) requires [ChatGPT Project instructions](project/PROMPT.md), a verified manual ZIP and an authorized Node runner; [MCP plugin](docs/K4_CHATGPT_PLUGIN_PROJECT_PARITY.md) requires a separately deployed, authenticated server. The [bidirectional Host-language bridge](docs/EDU_HOST_LANGUAGE_BRIDGE.md) is **not** automatically connected to ChatGPT. Install every Project Source separately. Local [M1 parity](docs/M1_TURN_PARITY.md) does not prove native ChatGPT UX.

## Evidence, limitations and further reading

Local receipts establish scoped admission, refusal and state, **not** independent truth, neural causality or product benefit. An accepted response is **not automatically *correct***. Consciousness, durable autobiographical memory, native ChatGPT dispatch and independently measured value remain unestablished.

| Question | Authoritative place |
| --- | --- |
| **Unica roadmap attiva, primo AND aperto** | [Roadmap unica generata](docs/ROADMAP.md), [contratto canonico](contracts/canonical-roadmap.json) — R10/M1/M2 sono snapshot storici. |
| **Development history and document map** | [Trajectory of PR1–46](docs/DEVELOPMENT_TRAJECTORY.md), [complete Markdown register](docs/DOCUMENTATION_REGISTER.md), [first developer](docs/MCP_FIRST_DEVELOPER.md). |
| **K1 — ricevute pubbliche e build attestata** | [Dossier con oracoli e limiti](docs/K1_ASSURANCE.md), [contratto AND](contracts/k1-global-dod.json). K1 ancora OPEN fino alla verifica firmata e alla revisione indipendente. |
| **Reticolo cognitivo AUDIT4** | [Annex integrale](docs/AUDIT4_ABSORPTION.md), [42 DoD e 39 finding](contracts/audit4-reflection2-source.json) — subordinati alla roadmap unica; nessun esito esterno automaticamente acquisito. |
| Cognitive responsibilities and generated reference | [Functional responsibilities](docs/COGNITIVE_RESPONSIBILITIES.md), [Ontology](ontology.json), [Gold Atlas](docs/REFERENCE_GOLD_ATLAS.md) |
| Runtime and source-scoped assurance | [Core](src/core.mjs), [engineering assurance](docs/SELF_MODEL_ASSURANCE.md) |
| Operator-signed local admission, independent review and its limits | [Scoped governance experiment](docs/LOCAL_GOVERNANCE_TRUST_BOUNDARY.md) |
| Local independence engineering: keys, source, recovery, ingress | [Four-gate sovereignty protocol](docs/SOVEREIGNTY_ENGINEERING_PROTOCOL.md) |
| Answer presentation and source qualification | [OneShell presentation](project/ONESHELL_PRESENTATION.md), [offline handoff](project/INSTALL_SESSION_CHAT.md) |
| Studies, falsifiers and limits | [V5 scientific dossier](docs/V5_CORA_SCIENTIFIC_HARDENING.md), [V6 same-model protocol](docs/V6_SAME_LLM_COORDINATION.md), [tests](test/) |
| Integration-specific design and constraints | [Documentation index](docs/INDEX.md), [MCP technical release contract](docs/MCP_R10_RELEASE_GATE.md) |
| Render (sealed, manual) | [Runbook](docs/MCP_RENDER_GATES.md) · [Blueprint](render.yaml) |

[Diario cognitivo: contratto e limiti](docs/DIARIO_EPISTEMIC_SUPERIORITY.md).

**Help and contributions:** [repository owner](https://github.com/Luke883i), [issues](https://github.com/Luke883i/iKant-EDU/issues), [developer/change guide](docs/MCP_FIRST_DEVELOPER.md). **License:** no `LICENSE` is committed; do not assume permission to redistribute. 

**In short:** opaque language generation, partly auditable admission; user benefit remains unverified.
