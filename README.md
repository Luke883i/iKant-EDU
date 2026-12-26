# iKant-EDU

**Make the governance of generated answers inspectable, contestable and corrigible.**

A fluent AI answer is not necessarily a justified one. iKant-EDU is an experimental, constitution-governed cognitive runtime for epistemic-semantic governance: one Node.js core, 17 functional responsibilities, one StateVault writer and an optional, replaceable language provider. Intent, attributed evidence, memory, functional affect, self and world modelling, reasoning and planning inform candidate selection and admission. The core returns an answer, verification request or refusal with a scoped receipt. Precommit rejection blocks writes. Transport checks precede authorized state changes; request IDs support replay and reconciliation.

[Quick start](#quick-start) · [Architecture](#architecture) · [Development](#development) · [Documentation](#documentation)

## Quick start

Choose **ChatGPT Project** for the recommended manual handoff and Host-local Node route, or **MCP** for an experimental remote connection. Both use the same core; instance, state and permissions may differ.

### ChatGPT Project — recommended

Install once; start each session with an authorized, compatible Host runner.

**1. Copy the Project instructions.** Open `project/PROMPT.md` ([ChatGPT Project instructions](project/PROMPT.md)) on official `main`. Press `y` to pin the commit, select **Raw**, and copy all the text.

**2. Install in ChatGPT.** Open [ChatGPT](https://chatgpt.com/), create a Project named iKant-EDU, open its `⋯` menu → **Project settings → Instructions**. Paste and save. Do not send the prompt as a message or upload it as a file. If the field is unavailable, stop. The canonical logo is an optional Project Source.

**3. Start a new chat inside that Project.**

> [!IMPORTANT]
> **Copy the entire canonical startup message below and paste it into the new chat.** Use the code block's copy control or select all three paragraphs. Send it as one message, with the matching startup-aware prompt installed.

```text
Initialize the designated product in this Host through its authenticated bootstrap and handoff.

Before every reply, including pre-runtime: resolve canonical product assets → render the prescribed interface with every eligible logo and avatar in its assigned position → check the actual draft → correct omissions within the contract or report blockers.

Use only authenticated product assets for its presentation. Respect all gates. Startup only; no cognitive turn.
```

This is startup only: no pending cognitive turn. `iniziamo` remains a short alternative. Any first input starts orientation; a substantive first question is retained unchanged until permitted dispatch.

**4. Transfer the software (handoff).** The Host verifies current main and artifact metadata before offering the official package. In PROVA, download the exact SHA-named ZIP (sign in to GitHub if required), then attach it unchanged in the same chat. Do not unzip it. If missing or expired, request a fresh verified link.

**5. Complete bootstrap.** The Host verifies the independent digest before extraction, authenticates the source, probes Node and checks grants. Explicitly opt out of the private diary or request a scoped grant if available. Focus SHADOW observes; it does not confer permission. A ZIP is neither prompt installation nor a grant.

**6. Talk to iKant.** At READY, ask a question normally; a retained substantive request is dispatched once, not replaced by a synthetic greeting. Use `host: Show session status.` to address the Host for one message only. If blocked, follow EDGE and NEXT. Reconcile uncertain requests rather than repeating them.

[Installation and recovery guide](project/INSTALL_SESSION_CHAT.md). No terminal on your own computer is needed if the Host runner is compatible.

**OneShell:** ESITO status; A admitted original iKant answer; B Host; PROVA evidence; EDGE limits; NEXT safe steps. A stays empty without fresh admission. The [iKCP/0 prototype](scripts/session-host-carrier.py), where supported, coordinates software WHAT, Host HOW and observed RESULT. MF/2: discover, choose, check, trace and recover per frame, including eligible canonical branding before Node; visibility is not guaranteed. The [Host-language bridge](docs/EDU_HOST_LANGUAGE_BRIDGE.md) is **not** automatically connected to ChatGPT; there is no native ChatGPT hook. [OneShell presentation](project/ONESHELL_PRESENTATION.md).

### MCP — experimental

An authorized OAuth client invokes `ikant_turn` through gated remote `/mcp`. Access is not guaranteed.

1. Open [healthz](https://ikant-edu-mcp-staging.onrender.com/healthz). Readiness is not admission; timeout may be a Render Free cold start. On 503 `MCP_NOT_ADMITTED`, stop.
2. After owner verification of source, gated ingress and OAuth, configure a private authorized MCP client at:

   ```text
   https://ikant-edu-mcp-staging.onrender.com/mcp
   ```
3. Complete provider consent, check `ikant_turn`, and test a harmless request. Acceptance needs two witnessed turns and replay. No Project prompt or ZIP; never share credentials in chat.

[Client setup](docs/K4_CHATGPT_PLUGIN_PROJECT_PARITY.md) · [Service runbook](docs/MCP_RENDER_GATES.md). **Operator-reported staging; live operation not independently attested.** The [staging endpoint](https://ikant-edu-mcp-staging.onrender.com/) does **not** prove which Git SHA is running. [Render Free limitations](https://render.com/docs/free): after 15 minutes without inbound traffic, wake may take about one minute. A first MCP call may time out; cross-restart state and replay are **not guaranteed**. Gated operation needs independently verified OAuth and explicit operator approval. [Blueprint](render.yaml).

## Architecture

**Product** — the governed interaction: an answer, verification request or refusal with scoped evidence and permitted revision. Utility needs independent evaluation. **Software** — the executable realization, one Node.js core, 17 functional responsibilities, one StateVault writer, access adapters and a replaceable provider. **Repository** — constitution, source, tests and history, not its live state. The constitution defines iKant, not model, Host or interface. Instance continuity requires authorized state lineage. Persistence is opt-in; material authority is zero. The 17 Gold in [ontology.json](ontology.json) comprise 11 required-design, one required-bounded and five parked policies.

## Why iKant?

The admission boundary is inspectable; the model's internal representations remain opaque. Compared with the **same unwrapped LLM** on the same requests, attribution, refusal and authorized revision offer a bounded engineering advantage, not measured general superiority. Control adds latency, compute, audit storage, maintenance and possible false refusals. Equivalent enforcement may match it; net benefit needs independent evaluation.

Neuroscience informs functional analogies, not equivalences: perception and input acquisition, attention and integration, memory and retrieval, executive control and regulation, metacognition and self-observation. Functional self-modelling does not establish subjective experience; phenomenology is UNKNOWN.

Attributed forecasts and later outcomes can revise permitted state and change a later choice without retraining the LLM. A reported outcome may be false. [Formal identity](docs/COGNITIVE_RESPONSIBILITIES.md#formal-identity-and-instance-boundaries) · [Whole-mind map](docs/COGNITIVE_RESPONSIBILITIES.md#whole-mind-map-action-observation-and-revision) · [Cognitive model, five-step cycle and falsifiers](docs/COGNITIVE_RESPONSIBILITIES.md#current-capability-map) · [Neuroscience translation](docs/S2_NEUROSCIENCE_TRANSLATION.md) · [Same-model evaluation](docs/V6_SAME_LLM_COORDINATION.md).

## Development

Node.js 22.13+; CI pins [.node-version](.node-version). From an authentic full checkout:

```sh
npm ci
npm run demo
npm run session-chat
```

Send a JSON line; repeat its request ID to exercise replay:

```json
{"text":"Which evidence is contested?","requestId":"example-001","session":"local"}
```

Local demo: no external provider or third-party npm dependencies; fallback without provider is narrow. MCP stdio: `npm run mcp`. Full verification: `npm test` and `npm run falsify`. Current/history suites: `npm run test:current`, `npm run test:history`; neither replaces full CI.

[developer/change guide](docs/MCP_FIRST_DEVELOPER.md) · [Repository snapshot and software anatomy](docs/MCP_FIRST_DEVELOPER.md#historical-repository-inventory) · [Assurance quick-start](docs/MCP_FIRST_DEVELOPER.md#assurance-quick-start) · [CI inventory](docs/MCP_FIRST_DEVELOPER.md#continuous-integration) · [Maintenance](AGENTS.md).

<a id="evidence-and-limitations"></a>

## Evidence, limitations and further reading

**SOURCE** — inspectable rules. **TARGET_RUNTIME** — bounded tests and physical falsifiers on an exact commit. **EXTERNAL** — independent utility, deployment, secure portability and sector acceptance **NOT_ATTESTED**. An accepted response is not automatically *correct*; hashes do not prove truth.

Candidate uses: **Bank ICT audit**, **Healthcare document governance**, **Public procurement review**. Enterprise epistemic debt is a research hypothesis, not a ledger or measured ROI. Humans retain decision authority. [Industrial assurance](docs/INDUSTRIAL_ASSURANCE.md).

[CORA](https://github.com/Luke883i/cora) guides development through backward AND obligations, competing hypotheses, falsification and rollback, not a second core. [Roadmap](docs/ROADMAP.md) · [Canonical plan](contracts/canonical-roadmap.json) · [Scientific record](docs/DEVELOPMENT_TRAJECTORY.md) · [Build/SBOM assurance](docs/K1_ASSURANCE.md). Local research — not product admission.

## Documentation

[Documentation index](docs/INDEX.md) · [Complete register](docs/DOCUMENTATION_REGISTER.md) · [Research memory](archive/research/README.md).

[issues](https://github.com/Luke883i/iKant-EDU/issues) · [repository owner](https://github.com/Luke883i). **License:** no `LICENSE` is committed; do not assume permission to redistribute.

<details>
<summary>Compatibility references for earlier documentation routes</summary>

These stable section addresses redirect earlier readers to the current owners.

## Anatomy and size

Historical measurements and distribution: [developer guide](docs/MCP_FIRST_DEVELOPER.md#historical-repository-inventory).

## Two black boxes, one bounded advance

Admission is inspectable; model internals remain opaque. See [cognitive architecture](docs/COGNITIVE_RESPONSIBILITIES.md#whole-mind-map-action-observation-and-revision).

## The value proposition — and its price

Bounded local advantage, costs and independent evaluation: [same-model study](docs/V6_SAME_LLM_COORDINATION.md).

## Product, software, repository

The product, executable and source history remain distinct. See [Architecture](#architecture).

## Run the actual software

Use the [Quick start](#quick-start) or [Development](#development) route.

## Candidate uses

Proposed, not deployed or certified: [industrial assurance](docs/INDUSTRIAL_ASSURANCE.md).

## How iKant changes a later choice

Attributed forecasts, outcomes and bounded revision: [causal cycle](docs/COGNITIVE_RESPONSIBILITIES.md#reading-the-five-step-cycle-observation-is-not-omniscience).

## What is guaranteed — and what is not

Source rules, target-native evidence and independent acceptance differ. See [evidence and limitations](#evidence-limitations-and-further-reading).

## Scientific record and convergence

Historical results, counterexamples and open gates: [development trajectory](docs/DEVELOPMENT_TRAJECTORY.md).

## MCP staging on Render Free

Operator-reported staging is not client admission. See [service runbook](docs/MCP_RENDER_GATES.md).

</details>
