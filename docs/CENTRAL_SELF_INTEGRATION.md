# iKant functional central-self integration — PR65 assurance

**Status: PR65 source candidate integrated in the real core.** Native GitHub source tests and five required workflows passed on the observed candidate `5938469176ba0904ecbb252c93ac07d7f4881d28`; after documentation amendments, exact final-SHA tests must run again. This is **not** a merged release, an installed ChatGPT Project, an external scientific validation, a real issuer or an authorized production canary.

## Provenance and genealogy

Source baseline: `Luke883i/iKant-EDU`, PR64 merged as `fb6a9b6b5d813976199f5d47d0cb8464fa337ccc`; PR63 merged as `8c4d86ec26e5938da3a91b02b77b6847d0869d49`. At the original review PR65 was an open draft with integrated runtime source, checked on candidate `5938469176ba0904ecbb252c93ac07d7f4881d28`. PR65 subsequently merged as `4f81199e40f3dd727e1c204ece6f44cc648e33a4`; the earlier evidence remains bound to its original candidate, not a fresh main replay. Earlier local pre-PR65 analysis remains historical, not the current runtime acceptance oracle.

| Origin | Research / implementation | Ownership and limitation |
|---|---|---|
| PR60 | `deriveSelfLens`, `evaluateFocusGateHypothesis` in the real core; fixed local same-state scope | Hypothesis only, no real decision authority |
| PR61 | Signed shadow study ticket and 100k multi-layer synthetic scenarios | Test-key signature, not approved issuer |
| PR62 | A/B+/C competitor, million synthetic trial, lab durable nonce | No independent evidence of C superiority over B+; lab replay not a service |
| PR63 | Stage-neutral relevance readback, 10M synthetic perturbations, 12 physical mutants | Reader in research scripts, no production admission |
| PR64 | Contracts for fail-closed core admission and T/S2B/S3; baseline/Source locks | No new module in core yet, human and scientific external gates unresolved |

## Single reticulum; no transplanted executive

Existing core: **StateVault -> cognitiveTurn -> evaluateCausalLesion -> centralCoherence -> plan -> provider or fallback -> receipt -> existing StateVault writer**. PR65 places `selectCoreControl` immediately after the baseline control and before central coherence, with a read-only `deriveSelfLens` evaluated on every default turn, and `evaluateFocusGateHypothesis` only for an unambiguous exact-claim match. It **does not** replace `evaluateCausalLesion`, create a second agent, material-action authorization, memory store, or persist a separate SelfState. Unknown/new core modes are passed through unchanged and explicit OFF remains an emergency rollback. Ordinary Chat/MCP request text cannot supply issuer keys, release evidence, permission or a canary mode. Under operator-only `CANARY`, a hash-pinned focus context and exact claim statement match are both required; a human-provided string is never itself authority. Shadow uses exact statement matching only, never free paraphrase-generalization claims.

**Default SHADOW (cognition ON / adapter ON):** evaluate SelfLens each turn, even without any claim match; on a unique exact-claim match, calculate the bounded core-origin counterfactual and increment process-only counters. Return the original baseline object, state and receipt unchanged. **Explicit OFF:** skip the SelfLens projection and hypothetical evaluation as a reversible baseline-only rollback. **CANARY bounded fixture:** only when the process owner configures multiple pinned Ed25519 roots, authentic release, independent consent, signed and hash-pinned revocation snapshot, source-head and same-state scope and an atomically reserved nonce. Even if local simulation selects a candidate, no deployment authority is claimed and none of these fixture private keys may be shipped. Real canary promotion requires additional full-turn integration parity and external acceptance. The returned object has only the prior control shape plus a different mode, to avoid adding new receipt fields. Operator-control-plane proofs are separate and must eventually be witnessed.

## Threat and trust model

The human user's question, LLM/provider, RAG document, local claim ID, signed experimental ticket, StateVault SHA, a user-supplied public key and `project/PROMPT.md` are **not authority**. Operator-owned environment is an integration boundary, not a proof of legitimate identity: production owner must attest the configured roots, key lifecycle and Consent/Identity provider. A signed but rolled-back revocation set is rejected if its bytes differ from an operator-pinned SHA-256. A revocation update requires an operator-controlled configuration update/restart; a network or snapshot failure denies the focused path. The file-based nonce journal guarantees at most one **attempt per directory under local filesystem atomicity**, not distributed global exactly-once effect. Multi-instance Render requires an atomic shared store and operator tests; do not enable canary until that exists.

## PR65 source integration and retained historical overlay

`src/focus-trust-policy.mjs` now implements the candidate operator-controlled cryptographic boundary and separate nonce journal; `src/decision-control-admission.mjs` is imported by the real `cognitiveTurn` and selects default SHADOW, explicit OFF or a cryptographically prequalified canary. The core retains its single causal-decision owner and sole StateVault cognitive writer. `archive/legacy/research/apply-to-pinned-repo.py` was the initial pre-PR65 migration aid and is **not** a command to rerun on this already integrated branch. The offline `archive/legacy/research/recurrent-coordination-evaluation.mjs` provides 2×2×2 ablations and a trivial-interaction counterexample; it cannot establish complete cognition or production fitness.

**A0 alignment:** actors are authenticated principal, operator, independent rater, existing core and StateVault, client and Host; data are existing claims/forecast/deltas plus untrusted request and separate consent/release; UX is unchanged six-slot OneShell; exclusions are new planner, new state-writer, native UI claim, extra MCP tools; oracle is SOURCE AND TARGET_RUNTIME AND EXTERNAL. Current admission leaves are owned by `contracts/central-self-production-admission.json`; `contracts/prepr65-integration-dod.json` remains historical design evidence.

## Six-role backlog: core pin integrated

`src/cognitive-backlog.mjs::CODE_PINS` now pins the integrated `src/core.mjs` at Git blob `6a6f7c3d600fdcaa1250062333e494f2aa0abbdf`. The original core blob `8cb21c176d4e8d2c349b0b9b5ccf5a9196167faa` remains an immutable historical coordinate. All other owner pins remain under native consumer and diary tests; any future core change must update this exact dependency and rerun source checks.

## Handoff and ChatGPT Project closure

`src/session-bootstrap.mjs::SOURCE_FILES` now contains **15 pinned runtime files**, including both trust and decision modules. `test/session-handoff.test.mjs` verifies the same 15 sources; `scripts/build-session-handoff.mjs` enforces transitive source closure and packages the 15 sources, four Project setup documents, a verifier, a logo, and `source-lock.json` into **22 regular ZIP entries**. The resulting archive is generated anew for each candidate HEAD. The prompt `project/PROMPT.md` is already updated and constrained to Host method, not runtime authority. A successful ZIP run does **not** install Project instructions, demonstrate an actual Host Node runner, or authorize a canary; those are independently witnessed external conditions.

## Falsification evidence and its ceiling

Target-native Node 22 tests must cover the default SelfLens activity on matched and unmatched turns, explicit OFF rollback, OFF/SHADOW object identity, fake issuer, forged signature, signed release, consent, claims, state digest, sequence, request, nonce replay after restart, valid/invalid pinned revocation snapshot and restricted material action. **One million** deterministic finite synthetic semantic-axis combinations invoke the candidate control adapter with twenty named attack operators and no trusted release; they do **not** make a million calls to `cognitiveTurn`, do not test human semantic equivalence, and cannot certify a cognitive benefit. Mutated source files are separately copied and compiled; only named Node assertion failures count as kills, not SyntaxError/timeout. The two original survivors (wrong tenant and stale digest checks) were eliminated by adding correctly signed but scope-wrong positive attackers; retain records.

Offline factorial recurrence evaluation measures synthetic process interactions and demonstrates a nonzero interaction can come from an ordinary programmed conjunction. Its labels and utility are assistant-designed, not independent; a production cognitive-synergy claim remains BLOCKED_EXTERNAL.

## Remaining AND-gates: source, target runtime, external

1. SOURCE: freeze the exact PR65 source tree, historical consumer transitions, updated prompt and fresh handoff lock. No new trust root, executive, state writer or release flag may be inferred from these documents.
2. TARGET_RUNTIME: re-run the complete native product suite, read-only host/MCP parity, signed local canary fixture, physical mutations, dependency census, full ZIP and checks on the final documentation SHA. A previously green SHA is historical evidence only.
3. EXTERNAL: separately witness real issuer and consent lifecycle, revocation/replay across multi-instance runtime, independent C-vs-B+ natural-task utility and false-refusal bounds, actual Project prompt/ZIP installation, authorized deployment and tested rollback. Missing external evidence blocks release.

## Reproduction

```sh
node --test test/*.test.mjs
node archive/legacy/research/semantic-adversarial-campaign.mjs --count=1000000 --output=reports/semantic-million.json
python3 scripts/physical-mutants.py
node archive/legacy/research/recurrent-coordination-evaluation.mjs --cases=10000 --output=reports/recurrence-factorial.json
# Run only on an actual, authorized checkout at the candidate HEAD:
node scripts/architecture-census.mjs --check
# Then inspect the exact HEAD, workflows and current ZIP source-lock before field use.
```
