# S2: neuroscience-informed cognitive controls (bounded analogies)

## Invariant and scope

**One iKant-EDU, one original core, one writer, no new cognitive owner.** These are *functional engineering analogies* to research in neuroscience. A lexical decision, same-state software lesion or caller confidence report is not a measurement of neural mechanisms, subjective experience, independent causal benefit or world accuracy.

This note is additive to [the S2 acceptance contract](../contracts/s2-cognitive-integration-dod.json) and [the S2 owner map](S2_COGNITIVE_INTEGRATION.md). All proposed mechanisms remain under the existing `src/core.mjs`, `src/store.mjs` and MCP boundaries; no separate model, scheduler, actor, runtime or writer is introduced.

## Evidence to intervention, predeclared falsifier and destination

| Research evidence and year | Carefully bounded hypothesis | S2 concrete change and falsifier | Later decision |
|---|---|---|---|
| Fleming (2026), *Towards an integrative neuroscience of metacognition*, doi:10.1038/s41583-026-01081-x | Confidence and accuracy are distinct; self-monitoring integrates uncertainty at multiple timescales. | `central_coherence.metacognitive_monitor` exposes *only* the count and provenance class of caller-rated feedback, `world_accuracy_attested=false`. Physical mutation to `true` must fail; do not turn confidence into factual evidence. | S3 may compare forecasts with independently sourced outcomes if an oracle becomes available. |
| Fleming (2024), *Metacognition and Confidence*, doi:10.1146/annurev-psych-022423-032425 | Self-estimated confidence may diverge from actual task performance. | Keep raw feedback `CALLER_ATTRIBUTED_ONLY`, bind to exact prior turn/request ID, preserve external truth as unavailable. | Validate using blinded outcome labels before calibrating beliefs about accuracy. |
| Kennedy et al. (2024), *Prediction error determines how memories are organized in the brain*, doi:10.7554/eLife.95849; 2025 review, doi:10.1016/j.tins.2025.09.003 | Error magnitude may distinguish updating old memory from encoding new episodes in biological systems. | **NOT transplanted in S2**: caller feedback alone cannot overwrite claims or manufacture memory-source corroboration. A negative test prevents score -> independent evidence escalation. | S3 conditional: evaluate graduated updating against an observed and attributed outcome; version every revision, preserve rollback. |
| Cogitate Consortium et al. (2025), *Adversarial testing of global neuronal workspace and integrated information theories of consciousness*, doi:10.1038/s41586-025-08888-1 | Differentiating predictions and adversarial experiments are more informative than unbounded resemblance claims. | Predeclare subject/lesion mutants, preserve a neutral control and an effect *measured in the original consumer*. `consciousness_claim=false`, `control_effect=UNAVAILABLE`. | Any emergence experiment must preregister a macro-observable, ablations, negative control, and independent counterexample. |

## Measurable S2 intervention

1. **Subject binding:** lexical salience is not subjecthood. Mask quoted content, distinguish the opening vocative from the request's topic, handle negated mentions, and require explicit contrast cues before classifying pronoun comparisons as mixed. All tests are bounded and a classifier remains heuristic. The same core answers human, software, mixed and general requests.
2. **Source-limited metacognition:** a caller's `correct` observation changes *procedural* calibration under a prior-turn binding. The reported count and error cannot attest outcome truth, consciousness or an independent provider. No new write path.
3. **Same-state causal tests:** run at most eight selected internal lesions (seven single-factor plus one 2x2 factor) only through the existing `evaluateCausalLesion`; do not call external models, write state, claim independent CONTROL or infer all 17 Gold are causally covered.
4. **Single-writer runtime counterexamples:** concurrent serialized `StateVault` transactions, intentional pre-commit error and duplicated MCP request ID are verified against sequence, event counts and principal isolation. A search for one class name is not sufficient evidence by itself.

## Performance protocol

The profile performs no more than eight selected same-state lesion evaluations per turn. The test records p95 on 250 warmed local evaluations. This **is a diagnostic datum**, not a certified production-SLA or external benchmark; do not fail CI for normal runner variability. Before scaling workload, measure throughput, memory peak and p95 on the approved target runner under realistic traffic. If measured overhead violates an agreed product budget, move *the existing pure projection* behind an authorized diagnostic selection; do not introduce a background worker or new writer.

## Explicit exclusions

- No additional Gold in S2; the literature justifies experiments, not owner creation.
- No Jung/archetypal layer as a cognitive authority; optional analogies remain interpretation only.
- No Neural Global Workspace or IIT claims about consciousness, artificial personhood or biological equivalence.
- No promotion of source-less feedback into external evidence; no silent persistence of revised beliefs.
- No automatic ChatGPT native Hook claims; only actual authorized host receipt could support a later EXTERNAL claim.

## S2 -> S3 gate

Keep S3 bounded to **source-pinned prediction -> independent physical mutation -> target-native consumer observation -> error-qualified self-model revision**. S2 passes only if all SOURCE and TARGET_RUNTIME leaves survive physical falsification on the same SHA and CI is complete. S3 cannot be used to cover failed S2 acceptance.
