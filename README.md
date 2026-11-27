# iKant-EDU

**MCP R10 release checkpoint:** [source-backed release contract](docs/MCP_R10_RELEASE_GATE.md). The server is local-only, not deployed on Render and not connected to ChatGPT. This is a plan, not a released service.

**Make generated answers accountable — without claiming to see inside the model.**

Language models can propose convincing statements. What is less visible is **why a larger system treats those statements as accepted claims**, what evidence they depend on, and how disagreement or correction affects the next turn. iKant-EDU is experimental software for making that *local admission boundary* inspectable, governable and falsifiable.

The project does not promise a more intelligent LLM. Its research proposition is different: **epistemic-semantic governance** — distinguish attributed evidence from verified facts; preserve conflicts; control revisions and state transitions; and bind an accepted answer to an observable local receipt. This can reduce the *system's admission opacity* while leaving the LLM's internal representations opaque. Whether this outweighs added cost, latency and false refusals must be measured.


## A defensible advantage, with a cost

The comparator is the **same unwrapped LLM** on the same tasks, not a different model or a biological mind. The proposed epistemic-semantic advantage is control over *local admission*: sources remain attributed, contradictions remain contestable, revisions need a recognized basis, and accepted bytes are bound to a scoped receipt. This is stronger than an unverified narrative or a log alone, but is **not** neural interpretability, verified truth, or an exclusive capability.

Control has costs: latency, compute, audit storage, maintenance and false refusals. A defensible net benefit requires an **independent evaluation** of paired tasks with identical model, initial state and inputs: compare unsupported admissions, obscured contradictions, incorrect provenance, false refusals and operational cost; then ablate the controls. A successful source test establishes a mechanism, not comparative value. No net advantage has yet been measured.

## Product, software, repository

| Object | Universal meaning | iKant-EDU | Boundary |
| --- | --- | --- | --- |
| **Product** | A human-facing offering defined by outcomes, use context and acceptance. | An experimental interaction where claims and decisions can be contested. | User value and comparative benefit require external evidence. |
| **Software** | Executable behavior, interfaces, configuration and state under actual runtime conditions. | A Node.js core with 17 declared functional responsibilities, one state writer, optional language generation, adapters and receipts. | Runtime checks do not establish semantic truth. |
| **Repository** | Versioned source, tests, documentation, contracts and history. | This Git tree, ontology, tests and research records. | A green commit is not a deployed product or a live ChatGPT connection. |

## How a turn is governed

```text
User request
    |
    v
Bounded intent, evidence, conflict and revision context
    |
    v
Optional replaceable LLM -> proposed language
    |
    v
Single cognitive core: admission / rejection, local receipt
    |
    v
One StateVault writer + OneShell: ESITO | A | B | PROVA | EDGE | NEXT
```

The **17 Gold** in [`ontology.json`](ontology.json) are declared functional responsibilities with consumers and tests, **not 17 autonomous minds**. The core owns the accepted answer; the language provider drafts a candidate; the Host presents results. Each has a different authority. Receipts connect bytes, requests and scoped state, but are not independent signatures or explanations of a neural model's internal choices.

## Run the actual software

Requires **Node.js 22.13+** in an authorized local environment.

```sh
npm test
npm run falsify
npm run demo
npm run session-chat
```

The `session-chat` process reads one JSON object per line:

```json
{"text":"Which evidence is contested?","requestId":"example-001","session":"local"}
```

A language provider is optional and replaceable; without one, the fallback is deliberately narrow. The [bidirectional Host-language bridge](docs/EDU_HOST_LANGUAGE_BRIDGE.md) requires an actual authorized runner and connection. The separate `npm run mcp` transport is **not** automatically connected to ChatGPT. Copying [ChatGPT Project instructions](project/PROMPT.md) into a ChatGPT Project changes instructions, not execution permissions; see the [one-ZIP offline handoff](project/INSTALL_SESSION_CHAT.md). A Project Source must be installed separately; the GitHub repository cannot attest that installation.

## MCP connection and release status

The local MCP runtime currently exposes **11 tools and one ontology resource**, but its HTTP endpoint binds **loopback only**; it is **not** a Render-ready public service or a connected ChatGPT plugin. The first remote deployment requires protocol/SDK interoperability, operator-scoped identity, idempotency, privacy and a verified supply-chain chain from Git commit to live build. A CycloneDX SBOM is an inventory, **not** a signature or proof of installation. Do not enable public binding by changing an environment variable. See [MCP release gates](docs/MCP_RELEASE_READINESS.md), [first developer guide](docs/MCP_FIRST_DEVELOPER.md), and [conditional Render plan](docs/MCP_RENDER_GATES.md).

## What is evidenced — and what is not

Local tests and source checks can demonstrate specific request, refusal, state and receipt invariants at a named version. They cannot by themselves prove accuracy in the world, faithful explanation of the LLM's reasoning, consciousness, durable cross-session continuity, native ChatGPT delivery or an independently measured benefit over alternative control systems. Independent semantic assessors and paired, same-model interventions are required for comparative claims.

**Current status:** experimental, locally scoped, not a certified production service. Research goals are not released features.

## Follow the evidence, not the chronology

| Your question | Go to |
| --- | --- |
| Which responsibilities are declared? | [Ontology](ontology.json) and [core](src/core.mjs) |
| How is language delegated and validated? | [Host-language contract](docs/EDU_HOST_LANGUAGE_BRIDGE.md) |
| How is a verified local session bootstrapped? | [Installation and source qualification](project/INSTALL_SESSION_CHAT.md) |
| What is displayed, and who owns A? | [OneShell presentation](project/ONESHELL_PRESENTATION.md) |
| How are hypotheses, limits and trials recorded? | [V5 scientific assessment](docs/V5_CORA_SCIENTIFIC_HARDENING.md), [V6 experiment design](docs/V6_SAME_LLM_COORDINATION.md) |
| Where are executable claims? | [Tests](test/), [contracts](contracts/) |
| Where is the full documentation map? | [Documentation index](docs/INDEX.md) |
| Where is the generated 17-Gold reference? | [Gold Atlas](docs/REFERENCE_GOLD_ATLAS.md) |

**Key boundary:** a trace makes a local decision *auditable*, not automatically *correct*. The falsifiable target is fewer unacceptable admissions and more reconstructible challenges at a known operating cost.
