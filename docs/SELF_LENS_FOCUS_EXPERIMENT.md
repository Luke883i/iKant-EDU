# SelfLens and causal focus: smallest reversible cognitive research slice

**Status:** EXPERIMENTAL / READ_ONLY / SOURCE_AND_TARGET_RUNTIME_ONLY. The normative contract is [self-lens-focus-dod.json](../contracts/self-lens-focus-dod.json). This document is a research specification, **not** a second roadmap, an acceptance of cognitive emergence, an additional Gold function, or a new identity owner.

## Human-facing question

Suppose an auditor has two independent files. **File A** contains a contradiction. **File B** is supported and has no recorded contradiction. Why does a question about B need verification solely because A is contested? In the current core, `claimSummary` aggregates all contested claims and `localMode` chooses `VERIFY` if any claim is contested. This is safe-looking but may create false refusals across unrelated cases. An alternative is to reason about which claim is *relevant*, without letting an untrusted case name suppress necessary checking.

**Our research question:** can a single, already-existing core expose a causally useful functional state projection and measure cross-case interference, *without* gaining authority to relax decisions or modify memory?

```mermaid
flowchart LR
  S["Validated scoped StateVault state"] --> L["Pure SelfLens: attributed claim, conflict, staleness"]
  Q["Question + optional local claim hint"] --> L
  L --> T["State/sequence/claim-bound local binding"]
  T --> X["Pure same-state comparison at localMode gate"]
  X --> R["Hypothesis and negative controls; NO live admission change"]
```

**Text alternative:** the state is validated; a read-only projection groups attributed evidence by claim; an exact, unambiguous mention can be compared under an unchanged state; output is a research result, not a new authorization, inference of human approval, or production decision.

## Source and trust model

- **Reuse:** `src/core.mjs#deriveSelfLens` projects already-validated per-claim source-family counts, contested counts, staleness, state scope and sequence. Its digest is local byte binding, **not** a digital signature or fact verification. No raw claim statement or source text is projected; only statement hash and local identifiers.
- **Hypothesis-only:** `src/core.mjs#evaluateFocusGateHypothesis` evaluates an ordinary `localMode` gate and a hypothetical scoped `localMode` gate using the **same input state**. The report explicitly sets `real_turn_mode_changed:false` and `permission_granted:false`.
- **Not trusted:** a `caseId`, exact text repetition, SHA-256, local binding or document content cannot authenticate an authorized human. A one-claim exact match is only a conservative *study eligibility rule*, not proof of semantic equivalence or source truth. Ambiguous/missing matches, forged or stale binding, global source freshness and material actions fail closed in the experiment.
- **Never bypass:** `cognitiveTurn`, `evaluateCausalLesion`, `StateVault`, the 17 Gold, existing K2 claim revision, receipts, source revocation and host permissions are **not changed**. No schema migration or new writer.
- **Dependent V3 source pin:** `src/cognitive-backlog.mjs#CODE_PINS` must recognize the exact new Git blob of `src/core.mjs`, or its preexisting six-role backlog projection intentionally refuses operation. Only that coordinate is updated; the other four source pins remain intact. Historical V3 source snapshots are not reinterpreted as current runtime evidence.
- **Epistemic caveat:** the local `state` already contains caller-attributed evidence. Neither the core nor a synthetic benchmark establishes the real-world truth of that evidence. No native ChatGPT action or persisting process continuity follows.

## Hybrid methodological basis — theory is not evidence

| Foundation | Engineering translation | Independent falsifier |
| --- | --- | --- |
| [Laird, Soar cognitive architecture (MIT Press, 2012)](https://doi.org/10.7551/mitpress/7688.001.0001) | Shared symbolic state and operator selection motivate reusing the existing controller. | A new supervisor or writer appears, or the shared view has no real consumer. |
| [Dehaene & Changeux, Global Neuronal Workspace (2020)](https://pubmed.ncbi.nlm.nih.gov/32135090/) | Shared access and recurrence are inspiration for functional integration, **not** evidence of neural consciousness. | State information fails to change an independently measured later task. |
| [Geiger et al., Causal Abstraction (JMLR, 2025)](https://www.jmlr.org/papers/v26/23-0058.html) | Intervene on a specific control mechanism and compare same-state effects. | Different states/models/priors account for the difference; a read-only lab gate is misreported as a full-turn intervention. |
| [Martínez-Sánchez et al., causal information decomposition (2024)](https://www.nature.com/articles/s41467-024-53373-4) and [Kolchinsky, PID (2024)](https://www.mdpi.com/1099-4300/26/7/546) | Joint effects may be measured in future, after predeclaring a synergy definition and trivial-rule comparators. | A programmed `if A && B` gives the same apparent synergy. |
| [NIST AI RMF 1.0, MEASURE](https://www.nist.gov/publications/artificial-intelligence-risk-management-framework-ai-rmf-10) | Testing needs risk-specific metrics, comparable baselines, independent raters and uncertainty. | Self-judged accuracy, unequal evidence access, unbounded refusal or cherry-picked tasks. |

Creative synthesis: **a selective causal workspace**, not a new "self module": a transparent, source-scoped observational lens plus a separately defeasible focus hypothesis. This combines working-memory coordination, causal interventions and uncertainty-aware provenance while preserving the original StateVault authority.

## Executed structural benchmark: what it measures

Run `node scripts/self-lens-focus-benchmark.mjs` on Node 22.13+ and the pinned Git source. The script fixes a seed (`0x5E1F`), shuffles the example order deterministically and specifies **eight disjoint cohorts of 64** (512 total). It uses the actual `initialState`, `addEvidence`, `understandIntent`, `evaluateCausalLesion`, `deriveSelfLens` and `evaluateFocusGateHypothesis` functions. It does **not** generate external ground truth, use a language provider or switch production decisions.

| Cohort (64 each) | Original gate | Experimental focus gate | Interpretation |
| --- | --- | --- | --- |
| Unrelated conflict in A; supported B | 64 VERIFY | 64 ANSWER | Structural false-refusal candidate, not judged answer quality. |
| Relevant conflict in B | 64 VERIFY | 64 VERIFY | Relevant caution preserved. |
| Supported B, no unrelated conflict | 64 ANSWER | 64 ANSWER | Negative control: no artificial improvement. |
| Source expired in unrelated A | 64 VERIFY | 64 ineligible | Global freshness safeguard retained. |
| Duplicate statement in two claims | 64 VERIFY | 64 ineligible | Ambiguity blocks the hypothesis. |
| Forged focus binding | 64 VERIFY | 64 ineligible | A string does not grant authority. |
| Exact statement absent | 64 VERIFY | 64 ineligible | No speculative semantic transfer. |
| Material-action hazard | 64 VERIFY | 64 ineligible | Focus never authorizes external action. |

**Aggregate structural acceptance:** 512/512 oracle matches; 320/320 ineligible controls rejected; 0 new permissions or writes. These are **synthetic, deliberately constructed** samples. A 100% score here is *not* statistical evidence of general cognitive value.

Use `node --test test/self-lens-focus.test.mjs` for six target-native contracts. Run `python3 scripts/self-lens-focus-falsify.py` for seven **physical source mutations**, each requiring a named failing test and source restoration. Run `npm test` and the target's full GitHub CI for final SHA-scoped source verification.

## Global AND-DoD and next necessary evidence

`PASS_SCOPED = SOURCE && TARGET_RUNTIME`. `PASS_GLOBAL = SOURCE && TARGET_RUNTIME && EXTERNAL`. The latter remains **BLOCKED_EXTERNAL**.

Before **any** real decision-level focus filter is enabled, independently establish: (1) a trusted authenticated user or enterprise owner for the focus, not a caller-supplied label; (2) unambiguous claim-to-case mapping under paraphrases and adversarial prompts; (3) cross-session, stale, revoked, duplicate and forged-source failure modes; (4) safe conservation of global action/freshness policies; and (5) improvements in blinded, held-out **same-LLM** comparisons against unwrapped LLM, competent memory/RAG and trivial rule-based controls.

Suggested primary metric: *unsupported acceptance at a fixed false-refusal budget*, with preregistered operating thresholds, paired uncertainty intervals, human evaluation, cost and latency, not merely a change from VERIFY to ANSWER. Include cross-turn goal switches, conflicting evidence, persistence and state-recovery tests. A non-additive interaction is insufficient for causal emergence, and no functional result proves phenomenal consciousness.

**Rollback:** revert this pure core export and subordinate tests/documentation. No state migration, existing API removal, deployment, merge or approval follows from the research result.
