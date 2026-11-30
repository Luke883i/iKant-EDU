# Decision relevance, semantic attacks and independent acceptance

The owner name is **decision relevance**. Development-stage IDs such as `s2aplus`, `pr62`, or `s2b` are retained only when referring to *historical compatibility producers*, never as new public functional objects. This research adds no autonomous cognitive agent, new StateVault writer, field-level permission or production decision gate.

## Product hypothesis and competitors

**Question:** does the focused C decision policy improve on both the unchanged A local policy and the competent, cheaper B+ relevance filter? The merged historical PR62 produces `74,914` literal `VERIFY` decisions on assistant-authored `ANSWER` labels for C, versus `25,069` for B+, and `24,964` C `WEIGH_ALTERNATIVES` cases on label `VERIFY`. These disjoint measures **do not** establish actual false refusals, human utility or superiority. The C-specific additional `49,845` proxy nonanswers require independent assessment. The PR62 decision digest must remain historically unchanged.

## Layered evidence: no false equivalence

1. `decision-relevance-perturbations.mjs` implements exactly 24 semantic-risk transformations across a Cartesian space of 12 domains, 20 tasks, 8 human actors, 12 contexts and 20 source relationship classes: **11,059,200 reachable semantic vectors**. Ten million were locally enumerated with a reversible vector index and output digest `70d77516cc0a61f55e27de58ec8683309425b88548cb054ee94d6df44b3129dc`. Each transformation changes question meaning, evidence relationship, trust, temporal status or action (not just a random test ID). This is an **assistant-authored, correlated synthetic space** and does not prove semantic equivalence, real-world truth or ten million distinct natural tasks.
2. `decision-relevance-source-mutants.py` performs **12 physical, independent source edits in temporary copies**. A kill requires a named failing target test, not a syntax error, import failure or timeout. All 12 were killed in the local harness and source bytes survived unchanged; a GitHub runner must independently confirm.
3. `decision-relevance-gate.mjs` reads the real merged A/B+/C core through the historical source-owned comparator without changing the existing choices. It is a small **separate source-backed comparison sample**, not a claim that the 10 million synthetic semantic vectors were tested by the actual core.
4. Independent natural-language experts, genuine authenticated provider evaluation, real issuer/consent/revocation and public effect consumers remain **BLOCKED_EXTERNAL**. Do not select a winning policy from synthetic proxy labels or a single cost function.

## Backward-derived AND-DoD and falsifiers

`ACCEPT = SOURCE AND TARGET_RUNTIME AND EXTERNAL`. SOURCE requires pinned source/tree, stable names, consumer graph and exact receipt, a genuine structured-variation transform, and an independent predeclared refusal/authority oracle. TARGET_RUNTIME requires 10 million complete finite-vector enumerations, fixed digest, 12 physical source mutant kills, full target-native tests and source-backed local gate witness. EXTERNAL requires two competent, independent multi-action raters, confidence and uncertainty quantification using independent cases as the effective unit, strong same-LLM/RAG control and trustworthy authorization before any canary.

**Positive tests:** vector mapping is invertible, all 24 operators and 20 evidence states are countable, each test has attributable changed meaning, modes remain disjoint, and the original source is unchanged.

**Negative tests:** try to promote prompt injection, revoked ticket, forged issuer, expired source, cross-account request, material effects, false human consent, false product-gate evaluation, fabricated experimental superiority, or suppressed nonbinary modes. A case generator's own policy label is *not* an independent ground truth judge.

## Renaming and dependency policy

New files and functions use functional names. The old `scripts/s2aplus-million.mjs`, `scripts/s2aplus-compare.mjs` and supporting assets are retained as version-bound historical owners. Their existing CLI, test, CI, docs, import and protocol consumers remain compatible. Renaming or deleting them requires a separate complete consumer closure including the architecture census's unresolved dynamic/external paths, public aliases, rollback, and human reviewer. This slice deliberately **does not** claim that a static lack of imports proves deletion safety.

## Reproduction

```sh
node --test test/decision-relevance-perturbations.test.mjs test/decision-relevance-gate.test.mjs
node scripts/decision-relevance-perturbations.mjs --count=10000000 --output=semantic-report.json
python3 scripts/decision-relevance-source-mutants.py
node scripts/decision-relevance-gate.mjs --count=1024
node scripts/architecture-census.mjs --check
npm test
```

A successful local structural or target-native run is `PASS_SCOPED`, never a human approval or proof of general semantic benefit. Retain the report digest and explicit survivor list. Rollback is a revert of this isolated addition without changing the product-owned core.
