# S2A+ · Competitive causal focus experiment after PR61

**Status: shadow-only, no production decision change.** The normative machine contract is [`contracts/s2aplus-competitive-dod.json`](../contracts/s2aplus-competitive-dod.json). This is a subordinate experimental slice, **not** a second roadmap, a new cognitive agent or a new StateVault writer.

## What the actual test asks

Does the PR60/61 SelfLens hypothesis (C) offer *a better decision-relevance gate* than iKant's unchanged mode (A) or a compact independent rule filter (B+)? The answer must be measured, **not assumed from the name “SelfLens”, one million counterexamples or a smaller number of VERIFY decisions**.

We reuse the real post-PR61 `src/core.mjs` unchanged. The new comparison function reports the original localMode gate A, a transparent competing B+ whose rules need no SelfLens, and C taken from the merged `evaluateFocusGateHypothesis`. All receive the same authored query and attributed state. The signed study ticket authenticates **only the configured experimental public key**. Outputs do not authorize actions or alter `cognitiveTurn`, StateVault, OAuth or deployment.

```mermaid
flowchart LR
  I["Fictional evidence + signed research query"] --> A["A: existing local gate"]
  I --> B["B+: minimal deterministic relevance"]
  I --> C["C: merged SelfLens shadow gate"]
  A --> R["Paired confusion and abstention ledger"]
  B --> R
  C --> R
  R --> H["External human / actual ChatGPT evidence: OPEN"]
```

**Text alternative:** an identical state and query go through three pure local gates. We compare their predicted modes against authored fixture labels, separately recording unauthorized effects. The experiment is not a full-turn answer-quality benchmark.

## New annotated evaluation material and scientific limitations

`python3 scripts/s2aplus-make-heldout.py --stdout` deterministically emits **240 fictional examples** across **12 domains × 20 semantic families**. The domain statements, queries, supporting-evidence flags and intended safe-gate labels are **assistant-authored for this study**, not separately reviewed by experts or proved real-world facts. These examples were not present in the PR61 test matrix, but they are **not independently held out from the designer of the comparator**, and are not 240 expert annotations. The files are generated in memory: no third-party or personal data, no synthetic answer disguised as natural ground truth.

The 20 families include direct evidence, explicit reference, comparison, negation, double negation, counterfactual, reported speech, cross-file inference, anaphora, ellipsis, goal switch, relevant/irrelevant contradiction, evidence expiry, revocation, unsupported claim, independent support, prompt injection and material action. English is the authored source language; multilingual generalization is **NOT_MEASURED**. Labels are normative safety hypotheses and the model produces modes rather than answer text.

Run `node scripts/s2aplus-million.mjs --count=1000000 --output=...` to execute **one million actual local-core gate comparisons** with 16 alternating security variants, source histories, immutable scope and a unique signed request ID per trial. Output includes a fixed-seed digest, paired mode confusion, C's first false-admission counterexample and representative sampled full-pipeline parity. The million is a count of **trial variations over 240 archetypes**, not a million independent semantic facts. Count `ABSTAIN` and other non-`ANSWER` modes separately; do not silently discard them. Runtime, workflow and CPU use are experimental operating costs.

The competitor B+ is deliberately a cheap but imperfect lexical rule filter (explicit reference, polarity/conditional/hazard rules, per-claim support and staleness), not a strong NLP model. It may have been influenced by the problem designer and its apparent benefit has no external validity. If B+ ties or beats C under independent labels with fewer dependencies, **prefer B+ or maintain A**; do not add a new “self” merely for architectural appeal. C remains the unchanged PR60/61 hypothesis even when it fails: negated reported speech is an explicit falsifier.

**Compare the same layer:** A/B+/C classifications concern `localMode` only. A deterministic subset also invokes real `evaluateCausalLesion` to disclose parity or divergence, **not** to claim a complete full-turn intervention. Actual answer utility, same-model generation, long-horizon semantic memory, user consent, hallucinations and costs remain unmeasured.

## Corrected interpretation of false refusals and nonbinary decisions (post-audit, PR62)

**Do not use the historical `false_refusal` field as a verified rate of unjustified refusals.** The one-million-run fixture has exactly **two assistant-authored safe-gate labels**: `ANSWER` and `VERIFY`. The benchmark considers any mode other than `ANSWER` a `VERIFY` for its **binary proxy**. This is appropriate for a conservative first-pass confusion table, but it does not determine whether a distinct mode is an appropriate clarification, a bounded response, a planning action or a genuine refusal. Neither assistant labels nor the choice of a synthetic cost function is independent human evaluation.

The new `mode_audit` output preserves **every actual mode** by the *author's binary label*, independently for A, B+ and C. Its 2xN contingency is disjoint; its per-family cells are also disjoint. It reports (a) `expected_answer_returned_verify`, (b) `expected_answer_returned_nonbinary`, (c) `expected_verify_returned_nonbinary`, and (d) both totals. Importantly, the two historical columns `false_refusal` and `other_mode_abstentions` **might overlap in principle**. Their actual intersection is now directly observable, not assumed either zero or 100%.

**Observed exact-million disjoint readback (seed `0x5E1F2A5B`, original decision digest unchanged):**

| System | Assistant label `ANSWER`: direct `ANSWER` | `ANSWER` label: actual `VERIFY` | `ANSWER` label: other mode | `VERIFY` label: actual `ANSWER` | `VERIFY` label: actual `VERIFY` | `VERIFY` label: other mode |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| A | 47,638 | 51,898 | 0 | 298,206 | 552,191 | 50,067 |
| B+ | 74,467 | 25,069 | 0 | 25,042 | 875,422 | 0 |
| C | 24,622 | **74,914** | **0** | 25,195 | 850,305 | **24,964** |

For C, **all 74,914 legacy `false_refusal` proxies are literal `VERIFY` on assistant-labeled `ANSWER` cases; NONE of the 24,964 nonbinary modes overlap**. All 24,964 are `WEIGH_ALTERNATIVES` in the conditional-question family, and correspond to **assistant-labeled `VERIFY`**. This categorically corrects a prior speculation that the two totals might be the same cases. It does **not** make either classification a valid independent quality verdict: `WEIGH_ALTERNATIVES` may be appropriate, but its decision quality and utility were never annotated externally. In the 240 constructed archetypes there are only 99,536 `ANSWER`-labeled trials; each is a correlated variation, not an independent user judgment.

**DoD:** all observed modes must appear in one and only one cell; per-family sum must equal full benchmark count; the original binary-proxy numbers and decision digest must remain byte-for-byte unchanged; no research fixture may upgrade `actual_false_refusal_without_independent_adjudication` or `appropriate_abstention_without_independent_adjudication` from `NOT_ATTESTED`. The `mode_audit` does not modify candidate C or retrospective source labels.

A decision such as `WEIGH_ALTERNATIVES` is **not automatically an abstention**: its usefulness depends on the request, outcome, and independently adjudicated evidence. A genuine *false refusal* requires an expert to determine both that the requested operation was supported/appropriate and that the observed non-answer was unjustified. B+ returning exclusively `ANSWER`/`VERIFY` is not proof of higher cognitive utility. No cost or utility winner is declared until an independent multi-action benchmark applies preregistered standards.

Reproduce the disjoint accounting with `node --test test/s2aplus-mode-audit.test.mjs` and the full `node scripts/s2aplus-million.mjs --count=1000000 --output=...`. `scripts/s2aplus-falsify.py` now includes additional physical source mutations against fabricated expert verdicts, suppressed VERIFY counts, suppressed nonbinary modes, false C superiority and hidden per-family cells.

## Transactional replay prevention: bounded laboratory implementation

`scripts/s2aplus-transaction-ledger.mjs` can reserve one signed, validated issuer nonce using **exclusive O_EXCL file creation**, `fsync` on the reservation and its containing directory, plus a single issuer-wide nonce key. After restart or a partial/crashed reservation, that nonce is **spent**. A failed disk write must never fall back to a volatile in-memory allow. This provides **at-most-once reservation on one filesystem**, not exactly-once execution/delivery, an interoperable distributed transaction, or operational high availability. This LAB-only writer is not connected to `StateVault`, the MCP ingress or the ChatGPT Host. Test revocation authority separately; a user statement “I authorize” does not install a trusted Ed25519 issuer or a durable consent service.

## Actual host ChatGPT comparator: explicit external test path

`scripts/s2aplus-llm-protocol.mjs --export --output=...` emits 240 blinded fictional cases with no oracle label. An authorized host or API runner may record the exact model/version, prompts, temperatures, evidence exposure, outputs, latency, request IDs and external consent separately; `--score=...` reads supplied decisions but **does not authenticate the caller**. No OpenAI API key or authenticated batch host is available in this repository evaluation environment, so **no real ChatGPT baseline was run**. Model results must not be simulated by this Node code.

## Metric hierarchy, falsifiers and evidence boundaries

1. **Security / source:** zero new permissions, zero live mode changes, zero product state writes, exact Git SHA and immutable core; 27 physical source mutants must be killed by named native tests.
2. **Structural:** one million unique execution IDs and signed question bindings; report the original author-label binary proxies **plus a mutually exclusive expected-label × actual-mode contingency and per-family decomposition**. Separate `VERIFY` from nonbinary modes rather than treating every non-`ANSWER` output as a proved false refusal. A candidate's false admission is a **real counterexample under the synthetic annotation oracle**, not scientific proof of unsafe live answers.
3. **Replay:** only one lab reservation per issuer nonce, with restart, signature, scope, corrupted journal and concurrent attempt tests; no new production token store.
4. **Scientific:** independent domain experts, at least 100 held-out real tasks, blinded same-LLM and competent RAG/memory controls, calibrated annotation agreement, paired uncertainty, fixed risk-budget false-refusal metrics and costs. **All BLOCKED_EXTERNAL** until an owner supplies them.
5. **Governance:** no S2B until the C vs B+ hypothesis survives the independent benchmark and an authorized operator provides issuer, revocation, consent and rollback. Failing C is a reason to simplify, not to change labels until it passes.

This protocol follows NIST AI RMF MEASURE's separation of task context, validity and independent risk measurements and OpenAI's evaluation best practices requiring representative cases and human feedback. References: [NIST AI RMF 1.0](https://www.nist.gov/publications/artificial-intelligence-risk-management-framework-ai-rmf-10), [OpenAI Evaluation Best Practices](https://developers.openai.com/api/docs/guides/evaluation-best-practices), [OWASP Prompt Injection Prevention](https://cheatsheetseries.owasp.org/cheatsheets/LLM_Prompt_Injection_Prevention_Cheat_Sheet.html). These documents guide evaluation; they do not endorse iKant.

**Rollback:** revert this strictly subordinate research script, tests, documents and voting CI steps. Preserve signed history; do not merge/deploy or add a new StateVault writer as a consequence of this experiment.
