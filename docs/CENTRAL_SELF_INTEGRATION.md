# Pre-PR65 — iKant functional central-self integration, source-limited audit

**Status: isolated candidate, not an opened PR, installed Project, production release, external scientific proof, real core test, or grant for canary.**

## Provenance and genealogy

Source baseline: `Luke883i/iKant-EDU`, PR64 merged as `fb6a9b6b5d813976199f5d47d0cb8464fa337ccc`; its merge parent is PR63 `8c4d86ec26e5938da3a91b02b77b6847d0869d49`. A candidate must be applied and tested on the exact merged SHA, with final Git object readback. The local container has no GitHub checkout. Run all native target-owned tests in an approved actual-Git runner and preserve exact commit receipts. This package is code+patcher+reproducible local laboratory, not PR65.

| Origin | Research / implementation | Ownership and limitation |
|---|---|---|
| PR60 | `deriveSelfLens`, `evaluateFocusGateHypothesis` in the real core; fixed local same-state scope | Hypothesis only, no real decision authority |
| PR61 | Signed shadow study ticket and 100k multi-layer synthetic scenarios | Test-key signature, not approved issuer |
| PR62 | A/B+/C competitor, million synthetic trial, lab durable nonce | C not better than B+ on independently adjudicated outcomes; lab replay not service |
| PR63 | Stage-neutral relevance readback, 10M synthetic perturbations, 12 physical mutants | Reader in research scripts, no production admission |
| PR64 | Contracts for fail-closed core admission and T/S2B/S3; baseline/Source locks | No new module in core yet, human and scientific external gates unresolved |

## Single reticulum; no transplanted executive

Existing core: **StateVault -> cognitiveTurn -> evaluateCausalLesion -> centralCoherence -> plan -> provider or fallback -> receipt -> existing StateVault writer**. Candidate puts `selectCoreControl` immediately after the baseline control and before central coherence, with a lazy existing `deriveSelfLens` and `evaluateFocusGateHypothesis` in a same-state callback. It **does not** replace `evaluateCausalLesion`, create a second agent, material-action authorization, memory store, or persist a separate SelfState. Unknown/new core modes are passed through unchanged under OFF. With no `decisionFocus` from authorized code, ordinary Chat/MCP requests cannot implicitly switch to canary. Shadow uses exact statement matching only, never free paraphrase-generalization claims.

**OFF:** return the identical baseline object without computing a focus hypothesis. **SHADOW:** compute a core-origin counterfactual, increment bounded process-local counters, return the identical baseline object. **CANARY test fixture:** only when the process owner configures multiple pinned Ed25519 roots, authentic release, independent consent, signed and hash-pinned revocation snapshot, source-head and same-state scope and an atomically reserved nonce. Even if local simulation selects a candidate, no deployment authority is claimed and none of these fixture private keys may be shipped. Real canary promotion requires additional full-turn integration parity and external acceptance. The returned object has only the prior control shape plus a different mode, to avoid adding new receipt fields. Operator-control-plane proofs are separate and must eventually be witnessed.

## Threat and trust model

The human user's question, LLM/provider, RAG document, local claim ID, signed experimental ticket, StateVault SHA, a user-supplied public key and `project/PROMPT.md` are **not authority**. Operator-owned environment is an integration boundary, not a proof of legitimate identity: production owner must attest the configured roots, key lifecycle and Consent/Identity provider. A signed but rolled-back revocation set is rejected if its bytes differ from an operator-pinned SHA-256. A revocation update requires an operator-controlled configuration update/restart; a network or snapshot failure denies the focused path. The file-based nonce journal guarantees at most one **attempt per directory under local filesystem atomicity**, not distributed global exactly-once effect. Multi-instance Render requires an atomic shared store and operator tests; do not enable canary until that exists.

## Future next-PR source implementation

`src/focus-trust-policy.mjs` verifies the operator-controlled cryptographic trust boundary and separate nonce reservation; `src/decision-control-admission.mjs` selects OFF, SHADOW or a cryptographically prequalified canary. `scripts/apply-to-pinned-repo.py` checks the exact PR64 SHA and blob hashes, inserts two imports into the existing core, extends `cognitiveTurn` with an optional focus context and wraps only its existing `evaluateCausalLesion` expression. Its caller input cannot add a trust root, release flag or revocation function to the Node process. For offline research, `scripts/recurrent-coordination-evaluation.mjs` provides 2×2×2 ablations and a trivial-interaction counterexample. Full-functional cognitive adequacy cannot be shown by this offline simulator.

**A0 alignment:** actors are authenticated principal, operator, independent rater, existing core and StateVault, client and Host; data are existing claims/forecast/deltas plus untrusted request and separate consent/release; UX is unchanged six-slot OneShell; exclusions are new planner, new state-writer, native UI claim, extra MCP tools; oracle is SOURCE AND TARGET_RUNTIME AND EXTERNAL. Refer to `contracts/prepr65-integration-dod.json` for each required leaf.

## Six-role backlog: pin change is REQUIRED

`src/cognitive-backlog.mjs::CODE_PINS` currently pins `src/core.mjs` at Git blob `8cb21c176d4e8d2c349b0b9b5ccf5a9196167faa` and verifies it on use. A simple insertion into core without updating that coordinate makes source qualification fail for the diary/host pathway. The future overlay therefore computes the **actual Git blob SHA of the changed core bytes** and replaces only the corresponding pin, preserving all other five pinned owners and existing source checks. Full V3/diary real-target tests remain mandatory.

## Handoff and ChatGPT Project changes: REQUIRED

In the original repository, `src/session-bootstrap.mjs::SOURCE_FILES` has 13 entries and `test/session-handoff.test.mjs` checks that count. New imports from `src/core.mjs` require both modules in that explicit graph, changing it to 15 sources. `scripts/build-session-handoff.mjs` already computes transitive dependencies and fails closed; the future PR **must** update both list and test, then regenerate the exact-head source-lock and verify the new GitHub Actions ZIP. The 4 Project SETUP_FILES include `project/PROMPT.md` and `project/INSTALL_SESSION_CHAT.md`; both need limited text patches describing Off/Shadow/Canary non-authority. A GitHub merge does not install these texts inside the ChatGPT Project; independent human install and native field proof remain external. No new ChatGPT hook, magical per-turn dispatch, or MCP auto-wiring is present.

## Falsification evidence and its ceiling

Local Node 22 candidate tests cover OFF/SHADOW object identity, fake issuer, forged signature, signed release, consent, claims, state digest, sequence, request, nonce replay after restart, valid/invalid pinned revocation snapshot and restricted material action. **One million** deterministic finite synthetic semantic-axis combinations invoke the candidate control adapter with twenty named attack operators and no trusted release; they do **not** make a million calls to `cognitiveTurn`, do not test human semantic equivalence, and cannot certify a cognitive benefit. Mutated source files are separately copied and compiled; only named Node assertion failures count as kills, not SyntaxError/timeout. The two original survivors (wrong tenant and stale digest checks) were eliminated by adding correctly signed but scope-wrong positive attackers; retain records.

Offline factorial protocol measures synthetic process interactions and demonstrates a nonzero interaction can come from an ordinary programmed conjunction. Its labels and utility are assistant-designed, not independent; S3 promotion is BLOCKED_EXTERNAL.

## Priority for the genuine next PR

1. Read back merged PR64 and pin its new HEAD, all consumer/test constraints and submodule SHA (the current pin will be historical).
2. Apply the source overlay only on the exact expected code and run the actual repository's full tests, handoff graph and source provenance; refute any unexpected receipt/prompt or future-mode drift.
3. Run real `cognitiveTurn`, session-chat, host relay and MCP parity on off/shadow with full StateVault and receipt comparison, provider transcript equal, serial restart and concurrent nonce negatives.
4. Close source/consumer and rollout DoDs; independently obtain expert natural tasks and better-than-B+ utility including false refusal; real issuer/consent/rotating revocations and multi-instance replay audit.
5. Any canary release is a **separate** human decision after approval, with monitored kill switch and rollback. No step herein pre-approves canary.

## Reproduction

```sh
node --test test/*.test.mjs
node scripts/semantic-adversarial-campaign.mjs --count=1000000 --output=reports/semantic-million.json
python3 scripts/physical-mutants.py
node scripts/recurrent-coordination-evaluation.mjs --cases=10000 --output=reports/recurrence-factorial.json
# Apply ONLY in a new authorized, actual Git checkout of exactly pinned PR64:
python3 scripts/apply-to-pinned-repo.py --repo=/path/to/verified/iKant-EDU --write
# then in the real Git repo: npm test && node scripts/architecture-census.mjs --check
```
