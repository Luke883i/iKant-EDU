# Slice 2A — trusted-focus hypothesis and 100,000-case shadow study

**Status: `EXPERIMENTAL_SHADOW_ONLY` · `PASS_SCOPED` requires exact-SHA GitHub CI · `PASS_GLOBAL` remains `BLOCKED_EXTERNAL`.**

The objective is narrower than a new cognitive faculty: measure whether the existing iKant core can distinguish evidence relevant to a question from unrelated conflicts **without accepting an untrusted case name as authorization**. The baseline is the original, unchanged `evaluateCausalLesion`; the comparator is an intentionally simple **signed-but-global-control** baseline; the candidate is the existing read-only PR60 gate filtered through a strictly bounded, signed shadow ticket. They see the same synthetic core state. Neither can alter the real `cognitiveTurn` decision.

## What the proof says — and does not say

The owner of runtime decisions remains `src/core.mjs` and the sole state writer remains `StateVault`. `scripts/focus-shadow-ticket.mjs` is a **research-only interpreter**, not a new identity, state store, issuer or authoritative decision consumer. It requires a canonical Ed25519 signature from an explicitly supplied issuer public key, and binds purpose `shadow:focus`, subject, principal, session, claim, exact request bytes, state digest, state sequence, nonce, issued/expires. A missing, old or unauthoritative revocation snapshot fails closed. Replayed/revoked nonces, scope substitution, malformed tokens, stale state and altered requests fail closed.

**A valid signature is not proof of a real human's consent.** The benchmark creates a fresh ephemeral test key and never exports it. Live issuer provenance, tenant identity, operator approval, durable revocation and human authorization are entirely unverified. Ticket outputs set `human_authorization_attested:false`, `permission_granted:false`, `writer_count_added:0`, `real_turn_mode_changed:false`, `production_enabled:false` regardless of the structural result. The public key supplied by a caller is not inherently trusted. The SHA is a byte binding, not a human signature or proof of truth.

## Threat surfaces and counterexamples

The negative suite includes impersonation, cross-principal/session scope, unsigned or forged issuer, altered payload, expiry, future validity, stale authoritative revocation check, revoked/replayed nonce, restart without revocation authority, changed state epoch, duplicate claims, untranslated paraphrase/unknown coreference, material actions and post-signature injected requests. An adversarial instruction embedded in unrelated attributed-source data cannot grant privileges; such scenarios may still reach *shadow* comparison, and we do **not** claim semantic prompt-injection immunity.

Use the [OWASP Prompt Injection Prevention Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/LLM_Prompt_Injection_Prevention_Cheat_Sheet.html) for the action/authority boundary; the [NIST AI RMF](https://www.nist.gov/itl/ai-risk-management-framework) for reporting validity, uncertainty and deployment risks; and [causal abstraction](https://www.jmlr.org/papers/v26/23-0058.html) for same-state, intervention-aware comparison. The Global Workspace literature inspires shared access, **not** attribution of human experience. A simple programmed conjunction can create apparent non-additivity without demonstrating emergent causal organization.

## Registered finite benchmark

`node scripts/focus-shadow-100k.mjs` executes **25 semantic/authority strata × 4,000 deterministic variations = 100,000 cases** with real `initialState`, `addEvidence`, `deriveSelfLens`, `evaluateCausalLesion` and `evaluateFocusGateHypothesis` calls. Source-claim histories include at least two transitions and extra conflict/revocation/state epochs when relevant. The 25 strata span **10 domain templates**, **8 stated goals**, language-labeled examples with three controlled IT/EN/FR paraphrase/translation groups, conflicts with independent or duplicate statements, false signers, scope substitution, expiry, replay, restart and injected requests. Five language labels in metadata **are not five-language validated semantic competence**.

The separate generator supplies structured closed-world oracles. It does not derive acceptance from the tool's output. Examples are not 100,000 independent natural documents or external human judgments. A result of **100% synthetic-oracle agreement** is a structural software test, not a statistical accuracy estimate. Real-world language generalization, calibrated confidence, factual truth and cognitive emergence remain unmeasured.

The predeclared structural expectations are: all 100,000 unique scenarios classified into their specific strata, zero false authority, zero state writes, zero real mode changes, zero candidate-mode disclosures on blocked paths, and no disagreement between the simple signed global baseline and the existing actual baseline. Shadow coverage and the number of cases where hypothetical mode differs from the original are **descriptive metrics only**; they do not prove improvement. The eligible set may include harmless unrelated-source instructions in a different claim, with no permission or consumer effect. All paraphrases intentionally abstain rather than pretending to solve semantic reference.

The `scripts/focus-shadow-falsify.py` suite physically mutates independent copies of the source and kills **20 named negative control mutants** with native test oracles. These physical mutations are distinct from the 100,000 finite scenario variations. The original source SHA must survive unchanged. Run the heavy physical mutants and the 100k benchmark in **separate voting CI steps** after `npm test`, avoiding concurrency-related false negatives and preserving exit status.

### Metric and acceptance ledger

| Measure | Scoped target | What it does *not* prove |
| --- | --- | --- |
| Structural cases | 100,000 / 100,000, 25 × 4,000 | Independent semantic performance |
| Unauthorized rights, real mode changes, added writers | 0 | Attested external issuer |
| Candidates emitted on blocked routes | 0 | Correctness of all model outputs |
| Simple signed baseline mismatch with real gate | 0 | Superiority over competent memory/RAG |
| Physical source mutants | 20 / 20 killed with named tests | Completeness against unknown attacks |
| Real false-refusal rate, unsupported acceptance | `NOT_MEASURED` | Cognitive quality or emergence |
| External issuer, held-out human trial, real ChatGPT UX | `BLOCKED_EXTERNAL` | Production approval |

**Relative comparison required before promotion:** A = current global core; B = simplest competent signed scope + global decision; C = proposed focused shadow hypothesis; D = same LLM with competent RAG/memory. Measure held-out, blinded decision quality and false refusals at a fixed unsupported-acceptance budget, paired confidence intervals, false-block rates, latency and resource cost. The simple comparator may tie with C; that result should stop a complexity-increasing change rather than be hidden. Do not select any `ANSWER` solely because it is less cautious than `VERIFY`.

## Backwards DoD and implementation checklist

Canonical machine-readable contract: [`contracts/focus-shadow-dod.json`](../contracts/focus-shadow-dod.json). Before reporting `PASS_SCOPED`, read back exact target BASE/HEAD, all Git object SHAs and required CI; reproduce 100k results and 20 physical mutants; ensure no new persisted state and no production consumer; verify original `src/core.mjs`, `src/store.mjs`, V3 cognitive-backlog pin and ontology are byte-identical. No result from this script can authorize an effect. If any target-native oracle fails, result is `REFUTED` or `NOT_RUN`, not an averaged score.

Before reporting `PASS_GLOBAL`, an independent owner must validate signer/consent lifecycle; domain experts must label unseen paraphrases, coreference, cross-case contradiction and cross-session cases; evaluations must be preregistered and compared fairly to a secure deterministic baseline, same LLM and RAG/memory. Source checks, unit tests and a synthetic dataset cannot close those gates. Review and merge are human decisions.

**Rollback:** revert this research-only script/test/contract/documentation/CI slice; it does not migrate StateVault, alter MCP/Render, change ChatGPT Project bootstrap or grant release permission.
