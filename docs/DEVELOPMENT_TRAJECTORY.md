# Development trajectory — from an auditable turn to two bounded ChatGPT surfaces

> **Historical explanation, not a second roadmap or a live acceptance claim.** Scope: 24–29 November 2026, merged [PR1–46](https://github.com/Luke883i/iKant-EDU/pulls?q=is%3Apr+is%3Amerged), ending at [main merge `245a2a5`](https://github.com/Luke883i/iKant-EDU/commit/245a2a5dc4665660505dbe4c81c085460bf34417). Each SHA in older dossiers is a **historical baseline**. For work priorities and current status, use only the [canonical F-phase route and K0–K5 acceptance contract](../contracts/canonical-roadmap.json) and its [generated view](ROADMAP.md). Merged code does not attest deployment, external identity, ChatGPT installation or value to users.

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
| **PR46 · 29 Nov** | Portable *private* plugin manifest/skill, strict candidate `mcp.json` generator, shared read-only OneShell projection and target-owned HTTP/Node two-turn + retry/negative parity tests; CI green for merged source. | A scaffold is not a connected plugin, and matching local projections are **not** measured UX parity inside ChatGPT. | [K4 plugin/Project parity](K4_CHATGPT_PLUGIN_PROJECT_PARITY.md), [plugin skill](../integrations/ikant-cognitive-gateway/skills/ikant-cognitive-gateway/SKILL.md) |

**Causal progression:** first make the local admission/receipt reproducible → prove single-writer replay and adapter parity → introduce falsifiable epistemic revisions and their consumer → prepare tightly scoped remote transport → require separate external product witnesses. This ordering deliberately avoids converting source test coverage into a claim of user experience.

## 3. Architecture today: shared core, independent delivery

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
