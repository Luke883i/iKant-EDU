# Development trajectory — from an auditable turn to two bounded ChatGPT surfaces

> **Historical explanation, not a second roadmap or a live acceptance claim.** Scope: 24–29 November 2026, merged [PR1–46](https://github.com/Luke883i/iKant-EDU/pulls?q=is%3Apr+is%3Amerged), ending at [main merge `245a2a5`](https://github.com/Luke883i/iKant-EDU/commit/245a2a5dc4665660505dbe4c81c085460bf34417). Each SHA in older dossiers is a **historical baseline**. For work priorities and current status, use only the [canonical engineering route and inherited F/K acceptance contract](../contracts/canonical-roadmap.json) and its [generated view](ROADMAP.md). Merged code does not attest deployment, external identity, ChatGPT installation or value to users. Section 6 adds a separate dated scientific record through PR132.

## 1. Why this design exists

The initial problem is not to explain hidden neural weights, or to add an autonomous mind. It is to make a **software admission boundary** observable: who proposed text, which constraints were checked, what evidence was attributed, what state changed, why a request was refused or repeated, and whether a later revision influenced a choice. A replaceable LLM produces candidate language; the existing `cognitiveTurn` decides under bounded local rules. The `StateVault` is the only state writer. The 17 Gold are **functional responsibilities**, never 17 independent agents. The six-slot OneShell is **presentation**, not proof of execution or authority.

The three different objects remain important: **product** = an independently understood and useful human experience; **software** = executable Node core, adapters, state and receipts; **repository** = versioned source and its reproducible oracles. Success at the latter cannot be promoted to the former. See [root README](../README.md), [Gold ontology](../ontology.json) and [source-scoped receipts](K1_ASSURANCE.md).

## 2. Eight engineering inflection points (chronological, not eight active plans)

| Merged interval | What the project gained | What the interval did **not** establish | Read the owner |
| --- | --- | --- | --- |
| **PR1–5 · 24 Nov** | Original EDU source and 17 responsibilities; OneShell with A owned only by real iKant output; session-chat JSONL, verified manual single-ZIP handoff and fail-closed missing-runner behavior. | A Project prompt alone cannot start Node or hook every ChatGPT message. | [Source/handoff](../project/INSTALL_SESSION_CHAT.md), [A owner](SESSION_CHAT_A_OWNER.md) |
| **PR6–16 · 24–26 Nov** | Subject-scoped attribution and feedback, bounded reflection and engineering self-model, scientific counterexample dossiers, replaceable provider and bidirectional Host-language relay, operator-owned presentation. | Neither a local reflection nor a same-model proxy proves consciousness, semantic truth or independent uplift. | [Cognitive integration](S2_COGNITIVE_INTEGRATION.md), [V6 method](V6_SAME_LLM_COORDINATION.md), [Host relay](EDU_HOST_LANGUAGE_BRIDGE.md) |
| **PR17–21 · 27 Nov** | Evidence/backlog diary, separation of pure core utilities and presentation serialization, optional accessible OneShell reader with on-demand diagnostic detail. | A reader view does not become a ChatGPT-native widget or an execution oracle. | [Diary](DIARIO_EPISTEMIC_SUPERIORITY.md), [reader UX](W4_READER_UX_FIELD_PROTOCOL.md) |
| **PR22–29 · 27–28 Nov** | MCP R10 risk inventory, local operator and independent review boundaries, sovereignty and recovery gates, **M1** common-text parity, **M2** separate authenticated loopback surface with one exposed tool, and a single canonical K0–K5 roadmap. | The legacy 11-tool 2025-06-18 interface is not the public M2 interface; no OAuth/deployment or client acceptance followed automatically. | [M1](M1_TURN_PARITY.md), [M2](M2_SECURITY_PROTOCOL.md), [roadmap](ROADMAP.md) |
| **PR30–32 · 28 Nov** | Public receipt-source binding and signed reproducible-build checks, with a cognition-first backward AND-DoD ordering under one roadmap. | Source signatures and successful CI do not grant release or independent trust in claims. | [K1 assurance](K1_ASSURANCE.md), [source limits](SELF_MODEL_ASSURANCE.md) |
| **PR33–37 · 28–29 Nov** | **K2.1** source-family lineage and selective revocation; **K2.2** precommitted forecasts and later locally attributed outcomes; **K2.3** reversible CognitiveDelta; **K2.4** a next-turn consumer/ablation; verified manual handoff of the K2 lane. | Caller-reported sources/outcomes are not automatically independent truth; a local consumer change is not measured real-world benefit. | [K2 lineage](K2_LINEAGE_ASSURANCE.md) → [forecast](K2_PRECOMMIT_ASSURANCE.md) → [delta](K2_COGNITIVE_DELTA_ASSURANCE.md) → [consumer](K2_COGNITIVE_CONSUMER_ASSURANCE.md) |
| **PR38–45 · 29 Nov** | Local staging and restart limits, reproducible M2 candidate, separate K4.E/K4.M/K4.P acceptance contracts; sealed Render ingress, Frankfurt Free manual Blueprint and **gated OAuth protected-resource discovery** with native HTTP/negative oracles. | Render Blueprint is not a deployed service. RFC 9728 resource metadata is **not** an authorization server, actual consent, PKCE registration or token revocation. | [post-PR44 Render pilot](K3_POST44_RENDER_PILOT.md), [operator runbook](MCP_RENDER_GATES.md), [K4 Project](EDU_PROJECT_ACCEPTANCE.md) |
| **PR46 · 29 Nov** | Portable *private* plugin manifest/skill, strict candidate `mcp.json` generator, shared read-only OneShell projection and target-owned HTTP/Node two-turn + retry/negative parity tests; CI green for merged source. | A scaffold is not a connected plugin, and matching local projections are **not** measured UX parity inside ChatGPT. | [K4 plugin/Project parity](K4_CHATGPT_PLUGIN_PROJECT_PARITY.md), [plugin skill](../assets/ikant-cognitive-gateway/SKILL.md) |

**Causal progression:** first make the local admission/receipt reproducible → prove single-writer replay and adapter parity → introduce falsifiable epistemic revisions and their consumer → prepare tightly scoped remote transport → require separate external product witnesses. This ordering deliberately avoids converting source test coverage into a claim of user experience.

## 3. Architecture at PR46: shared core, independent delivery

```text
  ChatGPT Project + installed prompt + verified manual ZIP
        + separately authorized local Node runner
                   |
             session-chat JSONL
                   |
                   v
            cognitiveTurn + StateVault  <-- one cognitive owner / one state writer
                   ^
                   |
       M2 loopback (2026-07-28; only ikant_turn)
                   ^
                   |
         sealed Render ingress + external OAuth  <-- not deployed/attested
                   ^
                   |
         private ChatGPT MCP plugin candidate    <-- not connected/attested
```

Two products use the same **software**, not identical installation procedures: the Project path uses a local authorized runner and manual handoff, whereas a connected plugin requires a **real HTTPS MCP endpoint, an external OAuth issuer, consent and deployment**. The legacy `src/server.mjs` 11-tool surface remains distinct; `src/m2-loopback.mjs` exposes only `ikant_turn`. No second StateVault writer, background automation, hidden ChatGPT hook or new Gold is authorized.

**Three independent K4 AND conditions:** [K4.E](EDU_PROJECT_ACCEPTANCE.md) = real Project installation/Node/UI; [K4.M](K4_CHATGPT_PLUGIN_PROJECT_PARITY.md) = real OAuth/Render/ChatGPT client, separate two-turn/retry and 100-turn witness; [K4.P](M1_TURN_PARITY.md) = common ephemeral text-turn answer/state/receipt parity. The first two require **external witnesses**; scoped local parity alone does not close K4 or prove identical UX. K5's independent comprehension and same-model value measurements are distinct.

## 4. Evidence ladder and open gates

| Layer | What can qualify | What cannot be inferred |
| --- | --- | --- |
| **SOURCE** | Exact Git SHA/tree/blob, code and contract coverage, docs and negative source mutations. | Running software, native client, identity or human acceptance. |
| **TARGET_RUNTIME** | Real Node test/HTTP call in an approved runner, exit 0, precommitted positive/negative oracles, committed state/receipt. | Real Render, external issuer consent, native ChatGPT delivery or world truth. |
| **EXTERNAL** | Independent actual Render SHA/rollback, real OAuth consent/revocation, authentic client traces, human UX trials and release decisions. | No part can be replaced with self-issued hashes, a mock issuer or a prompt. |

**Canonical still-open sequence:** K0 `PASS_SCOPED`; K1 `OPEN` (first global stop `K1:R01_PUBLIC_RECEIPT`); K2 `BLOCKED_EXTERNAL` despite locally engineered K2.1–K2.4; K3 `NOT_DEPLOYED`; K4 `NOT_CONNECTED`; K5 `BLOCKED_EXTERNAL`. These are the source contract states of this historical snapshot, **not** newly executed live checks.

## 5. Read and change the minimum

For a first reading: [README](../README.md) → [documentation index](INDEX.md) → this trajectory → [first developer](MCP_FIRST_DEVELOPER.md). For exhaustive coverage, use the [classified Markdown register](DOCUMENTATION_REGISTER.md) rather than searching through PRs or treating every dossier as current policy.

For a change: find the **single owner** in the [developer guide](MCP_FIRST_DEVELOPER.md); inspect the consuming imports, relevant DoD and negative tests; modify the smallest reversible vertical slice; execute `npm test`, `npm run falsify` and owner-specific checks on a pinned SHA; collect GitHub CI readback; preserve reviewer, merge, Render, OAuth and native ChatGPT acceptance as independent decisions. Generated [Roadmap](ROADMAP.md) and [Gold Atlas](REFERENCE_GOLD_ATLAS.md) must be regenerated by their existing owners, not hand-edited.

**Why this matters:** iKant-EDU is a bounded, inspectable governance system *around* an opaque model, not a generally superior model or independently proven product. Its distinctive hypothesis—fewer unjustified admissions and reconstructible revisions at known cost—remains falsifiable, not a published empirical result.

## 6. Scientific record after PR46 (through PR132)

**Reference:** [merged main](https://github.com/Luke883i/iKant-EDU/commit/0cb45f518cafa2d3901d8092757008d74600c268), tree `e62fdad6dca45ad91d2cd151f4760dc3457e0b77`, 12 December 2026. `git rev-list --count` on this revision gives 1,090 reachable commits; first-parent merge subjects identify 125 merged PRs in PR1–132. The seven unmerged PRs are 52, 53, 54, 55, 80, 90 and 131. Their ideas are not automatically rejected forever or admitted. The first-parent diffs contain 1,880 path occurrences across 535 distinct paths with rename detection disabled (both old and new endpoints counted). This is a history census, not proof of every historical behavior. PR132's final candidate had 20 successful Actions runs (push and PR executions may overlap); its merge retains the exact candidate tree. See the [merged PR](https://github.com/Luke883i/iKant-EDU/pull/132) and [candidate Actions](https://github.com/Luke883i/iKant-EDU/actions?query=branch%3Afeat%2Foperational-engineering-convergence).

| Epoch | Acquired knowledge and counterexample | Existing evidence owner |
| --- | --- | --- |
| PR47–59 | Reader and delivery contracts, source census, semantic naming; physical contraction and aliases are not automatically simpler. | [Repository simplification](REPOSITORY_SIMPLIFICATION.md), [architecture census](ARCHITECTURE_CENSUS_STRATEGY.md) |
| PR60–89 | Focus, semantic relevance, dialogue composition, attributable knowledge, complete core and counterfactual revision. The million-case proxy comparison did not establish superiority over a competent cheaper filter; the ten-million-vector enumeration was not ten million actual turns. | [SelfLens](SELF_LENS_FOCUS_EXPERIMENT.md), [competitive comparison](S2APLUS_COMPETITIVE_EVALUATION.md), [decision relevance](DECISION_RELEVANCE_ASSURANCE.md), [complete cognition](../contracts/complete-cognition.json) |
| PR91–111 | Actual bounded answer effects, strategy qualification, contextual recurrence, criterion revision and replay; eligibility is not permission. A reduced comparator is not the ordinary product. | [Adaptive convergence](../contracts/adaptive-convergence-qualification.json), [canonical roadmap](../contracts/canonical-roadmap.json) |
| PR112–124 | Verified handoff, private diary, Host continuity, qualified cognitive integration. PR123's historical eight-round comparison refuted replacing ordinary turns with the reduced learner (8/8 vs 2/8 accepted answers); local reuse is not general speedup. | [Scientific posture](COGNITIVE_RESPONSIBILITIES.md#scientific-posture), [Project handoff](../project/INSTALL_SESSION_CHAT.md) |
| PR125–130 | Revocable session generations, asserted premises, attributable experience and experimental functional self, unified governance and verifiable bounded method effect. A self-description does not establish experience in the phenomenal sense. | [Constitution](../ontology.json), [core assurance](../test/complete-cognition.test.mjs), [F05 native replay](../test/f05-longitudinal-lab.test.mjs) |
| PR131–132 | Recover useful source and research memory without inventing missing lineage; one operational route, smaller active historical register, separated research and client packaging. No runtime or ontology change from PR130 to PR132. | [Research memory](../archive/research/README.md), [historical obligations](../archive/research/frozen-obligations.json), [PR132](https://github.com/Luke883i/iKant-EDU/pull/132) |

### Methods and evidence that survived renewed challenge

The existing ontology's scientific posture distinguishes attributed support from truth, local causal intervention from world causality, qualified recurrence from productive learning, and computational reuse from optimal inference. AGM/PROV, causal abstraction, metareasoning and interactive-memory research motivate hypotheses, not claimed conformance or a theory of consciousness. Compare identical state, input, evidence, model and authorization; use a competent simple fixed policy and memory/RAG comparator, not only an intentionally reduced arm. Precommit duties, quality/risk limits and cost before observing results. Record actual answers, state, receipts, refused cases, marginal and joint effects, full lifecycle costs and uncertainty. Separate finite masks/vector enumeration, actual native turns, physical source mutations requiring a named failing oracle, and neutral controls. Independent held-out evaluation is necessary for scientific promotion.

Renewed local replay on the reference above (Node 22.16.0, versus CI pin 22.22.0): the three F05 longitudinal tests passed, including 80 pairs/160 turns, 48 identical answers, 32 required residual proofs lost with utility disabled, all 80 state matches, two physical lesions and one neutral control. Seven selected [adaptive](../test/adaptive-recurrent-learning.test.mjs) and [complete-cognition](../test/complete-cognition.test.mjs) tests passed. In the typed transfer contrast, the selected strategy matched COMPLETE in two cases, without observed quality gain. In the precommitted byte-budget sequence, COMPLETE met 3/6 criteria, the adaptive arm 5/6 and the fixed policy 6/6; the adaptive journal reached STOP_SCOPED but fresh evidence forced REPLAN. The bounded arithmetic comparison uses a competent **stub**, not measured external provider cost; 32 matched predecessor pairs avoid its provider calls without changing state. The C08 study uses nine authored cases and 38 masks, not independent utility. These negative and neutral outcomes veto blanket removal or adaptive promotion.

CORA-METHOD is an evidence-and-review discipline around a separate AI coding observer. A real CORA-ENGINE `holistic-audit` and `verify-holistic` replay on the reference above returned `VERIFIED_AGAINST_GIT`, digest `97742361147915931c52a8db152fa92f210d66e1476cc436be59fd5a95ea9986`, with a 256-commit history window and unavailable Python ontology graph/artifact-role adapters. The local CORA source was supplied as a ZIP, not a separately authenticated Git revision. A source receipt is neither target execution nor reviewer signature. Earlier ICEP/development laboratories are recorded in [research memory](../archive/research/README.md); the twelve referenced original archives were not available for fresh replay. Retain their negative results and recovery conditions without upgrading reported observations to new proofs.

### Three convergence scales and the AI observer

| Scale | Necessary closure, never a weighted score | What remains distinct |
| --- | --- | --- |
| Local | A reversible slice has a pinned source, observable intent, positive and negative target oracles and restored rollback. | A local PASS_SCOPED is only that slice. |
| Intermediate | All affected slices and consumer dependencies preserve the same protected duties on the integrated successor; revalidate after source/HEAD changes and compare alternatives and costs. | Green isolated tests or a STOP_SCOPED journal cannot compensate for a failed inherited leaf. |
| Global | SOURCE AND TARGET_RUNTIME AND EXTERNAL, including independent product utility, authorization, security, identity, delivery and owner acceptance. | K1.REVIEW is the first global open gate; no external or general cognitive closure follows from merge. |

The AI observer applies backward AND-DoD, selects an authorized reversible slice, records counterexamples and re-falsifies the roadmap, stops or replans when evidence stalls, and separates proposal from execution. The existing [agent contract](../AGENTS.md), [roadmap reconciliation](../contracts/roadmap-reconciliation.json) and native gates implement only the checkable parts. The conditional guarantee is refusal to claim closure with missing necessary evidence within these verified checks; not omniscience, independent scientific judgment, guaranteed termination or automatic global convergence. The observer may itself be wrong; human/independent oracles, not an AI self-rating, govern external acceptance. No second roadmap or runtime supervisor is introduced.

### Open cognition and justified maintenance opportunities

| Question or opportunity | Current disposition and next falsifier |
| --- | --- |
| Generalization and real cognitive benefit | F05 I07 remains OPEN_REFUTED_CURRENT_SCOPE. Test distinct held-out inference structures and natural dialogue against equal-information fixed/competent baselines; preserve losses, not just mean gain. |
| Marginal and joint economy | C08/A08 remain open. Measure actual end-to-end quality, latency, CPU, provider/token cost and non-target duties before removing any responsibility. |
| Qualified learning and self | A03/A07/A09/S08 remain open or partial; repeat causal credit, veto, restoration and fresh grant on changed epochs; no productive cross-turn learning or phenomenal consciousness established. |
| Historical completeness and minimality | A01/R09/A10 and Host witness A05 remain open or partial. Review the frozen eleven residuals, not just passing tests. The census has 516 blobs, 20 directories, 1,628 named symbols, 4,254 static edges and 60 dynamic unknowns. These are different denominators, not completed necessity proofs. |
| Assurance maintenance | The compact historical register shrank from 320,418 to 20,256 bytes across PR132, but a small README edit still changes the reader pin, cumulative source transition, giant historical test, reconciliation and census. Prototype one version-bound successor resolver at its existing owner; compare total maintenance cost and exact predecessor/forgery/deletion oracles before adoption. |
| Source versus delivery | K1 still includes `paired-llm.mjs`, `shared-ux-projection.mjs` and client templates. They have specialist consumers; no ordinary runtime import alone proves safe exclusion. Qualify an exact package inventory change against independent build/handoff, source navigation and rollback. |
| Documentation and archives | The five original historical dossiers already have active stubs, not duplicate bodies. Keep provenance; eliminate duplicated live status prose, use the canonical route, preserve PR131 narrative and historical negative results. Reproduce ordinary and historical maintenance separately; no archive deletion based on appearance. |
| Product usefulness | Preserve one core and StateVault, both independent access routes and explicit evidence limits. Measure new-reader first value, real tasks, false admissions/refusals and total cost under K5; do not make engineering count/byte reductions a cognitive result. |

**Disposition:** the operative route is ENGINEERING → VERIFY → OPERATE; the F/K conditions retain their historical and acceptance meaning. PR132 closes a scoped engineering slice, not F05/F06 or K1–K5. The 5bis necessity ledger had 503 tentative and 31 role-only dispositions plus two qualified relocated files; do not treat that historical ledger as present completed minimality. Prefer the existing owners, measure any proposed contraction against the full product/software/repository cost, and stop at sufficient qualified behavior. The [canonical roadmap](ROADMAP.md) remains the sole current plan; the table above is a scientific review, not a new order or grant.
