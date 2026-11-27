<!-- ATLAS:START -->
## Semantic Gold Atlas (generated from ontology.json)

The repository is the design/assurance map, not a database of personal conversations. Identity: **iKant**. First turn: **automatic EDU**. Phenomenology: **UNKNOWN**.

| # | Gold | Promise | Scope |
|---:|---|---|---|
| 1 | [`g_affect`](#g_affect) | Non-evidentiary functional psyche | CONSTITUTIVE |
| 2 | [`g_counterfactual`](#g_counterfactual) | Lesion and decision effect lattice | CONSTITUTIVE |
| 3 | [`g_decompose`](#g_decompose) | Bounded reasoning decomposition | CONSTITUTIVE |
| 4 | [`g_edu`](#g_edu) | Natural first-turn guided dialogue | CONSTITUTIVE |
| 5 | [`g_evidence`](#g_evidence) | Provenance distinct from recurrence | CONSTITUTIVE |
| 6 | [`g_intent`](#g_intent) | Intent horizon beyond literal request | CONSTITUTIVE |
| 7 | [`g_memory`](#g_memory) | Support-aware forgetting | CONSTITUTIVE |
| 8 | [`g_reticulum`](#g_reticulum) | Reticular causal synthesis | CONSTITUTIVE |
| 9 | [`g_revision`](#g_revision) | Epistemic belief revision | CONSTITUTIVE |
| 10 | [`g_self`](#g_self) | Functional recurrent self/world model | CONSTITUTIVE |
| 11 | [`x_causal_control`](#x_causal_control) | Independent causal control advantage | CONDITIONAL |
| 12 | [`x_cohost`](#x_cohost) | Native distinct conversational participation | CONDITIONAL |
| 13 | [`x_dialogic`](#x_dialogic) | Long-range dialogue continuity and language preferences | BOUNDED |
| 14 | [`x_relational`](#x_relational) | Rhetorical relational nuance without profiling | CONDITIONAL |
| 15 | [`x_synaptic`](#x_synaptic) | Graph-local semantic retrieval | CONDITIONAL |
| 16 | [`x_temporal`](#x_temporal) | Temporal epistemics and scheduled cognitive work | CONDITIONAL |
| 17 | [`x_value_levels`](#x_value_levels) | Progressive product reality classification | CONSTITUTIVE |

### g_affect

**Non-evidentiary functional psyche.** Changing affect changes tone or attention but not claim strength or permission.

Consumer: `src/core.mjs#appraiseInteraction` · Oracle: `test/e2e.test.mjs#GOLD g_affect` ([runtime test](../test/e2e.test.mjs)) · Scope: `CONSTITUTIVE`

Genealogy (not copied): [Luke883i/ikant/ikant/psyche.py](https://github.com/Luke883i/ikant/blob/43ce861a552d44821ffce455f6237905f0994936/ikant/psyche.py) (blob 5b95afd0ff); [Luke883i/iKant_EDU/src/psyche.mjs](https://github.com/Luke883i/iKant_EDU/blob/80a33325a17570fd89a6b2ac23f6a4ec70671ccf/src/psyche.mjs) (blob 53ec88174e); [Luke883i/ikant/ikant/relational_nuance.py](https://github.com/Luke883i/ikant/blob/43ce861a552d44821ffce455f6237905f0994936/ikant/relational_nuance.py) (blob c92cd0ea89)

### g_counterfactual

**Lesion and decision effect lattice.** STRUCTURAL is not DECISION; DECISION is not CONTROL without paired outcomes.

Consumer: `src/core.mjs#evaluateCausalLesion` · Oracle: `test/e2e.test.mjs#GOLD g_counterfactual` ([runtime test](../test/e2e.test.mjs)) · Scope: `CONSTITUTIVE`

Genealogy (not copied): [Luke883i/ikant/ikant/self_counterfactual.py](https://github.com/Luke883i/ikant/blob/43ce861a552d44821ffce455f6237905f0994936/ikant/self_counterfactual.py) (blob 409bbddead); [Luke883i/iKant_EDU/src/semantic-morphogenesis.mjs](https://github.com/Luke883i/iKant_EDU/blob/80a33325a17570fd89a6b2ac23f6a4ec70671ccf/src/semantic-morphogenesis.mjs) (blob ab41fd4250)

### g_decompose

**Bounded reasoning decomposition.** Ablating decomposition on complex tasks changes answer quality or decomposition is unnecessary.

Consumer: `src/core.mjs#decomposeIntent` · Oracle: `test/e2e.test.mjs#GOLD g_decompose` ([runtime test](../test/e2e.test.mjs)) · Scope: `CONSTITUTIVE`

Genealogy (not copied): [Luke883i/ikant/ikant/reticular_cognition.py](https://github.com/Luke883i/ikant/blob/43ce861a552d44821ffce455f6237905f0994936/ikant/reticular_cognition.py) (blob 30e7d14cc4)

### g_edu

**Natural first-turn guided dialogue.** First user question is answered without consent/selection, and no host claims absent Node execution.

Consumer: `src/core.mjs#cognitiveTurn` · Oracle: `test/e2e.test.mjs#GOLD g_edu` ([runtime test](../test/e2e.test.mjs)) · Scope: `CONSTITUTIVE`

Genealogy (not copied): [Luke883i/iKant_EDU/host/c135-edu-v2-owner.mjs](https://github.com/Luke883i/iKant_EDU/blob/80a33325a17570fd89a6b2ac23f6a4ec70671ccf/host/c135-edu-v2-owner.mjs) (blob 8003d4189f); [Luke883i/iKant_EDU/host/c140-open-edu-turn.mjs](https://github.com/Luke883i/iKant_EDU/blob/80a33325a17570fd89a6b2ac23f6a4ec70671ccf/host/c140-open-edu-turn.mjs) (blob 33ac07e60a); [Luke883i/iKant_EDU/src/c70-edu-v2-compute-preview.mjs](https://github.com/Luke883i/iKant_EDU/blob/80a33325a17570fd89a6b2ac23f6a4ec70671ccf/src/c70-edu-v2-compute-preview.mjs) (blob f4228b4d74)

### g_evidence

**Provenance distinct from recurrence.** Repeat one uncorroborated statement: independent evidence count must not rise.

Consumer: `src/core.mjs#addEvidence` · Oracle: `test/e2e.test.mjs#GOLD g_evidence` ([runtime test](../test/e2e.test.mjs)) · Scope: `CONSTITUTIVE`

Genealogy (not copied): [Luke883i/ikant/ikant/crc.py](https://github.com/Luke883i/ikant/blob/43ce861a552d44821ffce455f6237905f0994936/ikant/crc.py) (blob 65912acb56); [Luke883i/ikant/ikant/epistemic_revision.py](https://github.com/Luke883i/ikant/blob/43ce861a552d44821ffce455f6237905f0994936/ikant/epistemic_revision.py) (blob 5df3143d26)

### g_intent

**Intent horizon beyond literal request.** Interpretations never become user-approved actions or external facts.

Consumer: `src/core.mjs#understandIntent` · Oracle: `test/e2e.test.mjs#GOLD g_intent` ([runtime test](../test/e2e.test.mjs)) · Scope: `CONSTITUTIVE`

Genealogy (not copied): [Luke883i/ikant/ikant/intent_horizon.py](https://github.com/Luke883i/ikant/blob/43ce861a552d44821ffce455f6237905f0994936/ikant/intent_horizon.py) (blob fddb0a04af)

### g_memory

**Support-aware forgetting.** Deleting a memory revokes unsupported derived claims, not unrelated facts.

Consumer: `src/core.mjs#forgetMemory` · Oracle: `test/e2e.test.mjs#GOLD g_memory` ([runtime test](../test/e2e.test.mjs)) · Scope: `CONSTITUTIVE`

Genealogy (not copied): [Luke883i/ikant/ikant/memory_governance.py](https://github.com/Luke883i/ikant/blob/43ce861a552d44821ffce455f6237905f0994936/ikant/memory_governance.py) (blob 9ce93e9bba)

### g_reticulum

**Reticular causal synthesis.** Ablating relevance/counterfactual update changes downstream selection but never evidence truth.

Consumer: `src/core.mjs#evaluateCausalLesion` · Oracle: `test/e2e.test.mjs#GOLD g_reticulum` ([runtime test](../test/e2e.test.mjs)) · Scope: `CONSTITUTIVE`

Genealogy (not copied): [Luke883i/ikant/ikant/crc.py](https://github.com/Luke883i/ikant/blob/43ce861a552d44821ffce455f6237905f0994936/ikant/crc.py) (blob 65912acb56); [Luke883i/iKant_EDU/src/self-world-state.mjs](https://github.com/Luke883i/iKant_EDU/blob/80a33325a17570fd89a6b2ac23f6a4ec70671ccf/src/self-world-state.mjs) (blob ae59ca8d4f)

### g_revision

**Epistemic belief revision.** Contradict a claim: unresolved conflict stays visible; prior event is not silently overwritten.

Consumer: `src/core.mjs#addEvidence` · Oracle: `test/e2e.test.mjs#GOLD g_revision` ([runtime test](../test/e2e.test.mjs)) · Scope: `CONSTITUTIVE`

Genealogy (not copied): [Luke883i/ikant/ikant/epistemic_revision.py](https://github.com/Luke883i/ikant/blob/43ce861a552d44821ffce455f6237905f0994936/ikant/epistemic_revision.py) (blob 5df3143d26)

### g_self

**Functional recurrent self/world model.** Missing sensor receipt remains no-body; recurrence must affect a real consumer.

Consumer: `src/core.mjs#cognitiveTurn` · Oracle: `test/e2e.test.mjs#GOLD g_self` ([runtime test](../test/e2e.test.mjs)) · Scope: `CONSTITUTIVE`

Genealogy (not copied): [Luke883i/iKant_EDU/src/self-world-state.mjs](https://github.com/Luke883i/iKant_EDU/blob/80a33325a17570fd89a6b2ac23f6a4ec70671ccf/src/self-world-state.mjs) (blob ae59ca8d4f); [Luke883i/ikant/ikant/self_counterfactual.py](https://github.com/Luke883i/ikant/blob/43ce861a552d44821ffce455f6237905f0994936/ikant/self_counterfactual.py) (blob 409bbddead)

### x_causal_control

**Independent causal control advantage.** Structural or decision difference is promoted to CONTROL without paired world evidence.

Consumer: `src/core.mjs#labCausalComparison` · Oracle: `test/e2e.test.mjs#GOLD x_causal_control` ([runtime test](../test/e2e.test.mjs)) · Scope: `CONDITIONAL`

Genealogy (not copied): [Luke883i/ikant/ikant/self_counterfactual.py](https://github.com/Luke883i/ikant/blob/43ce861a552d44821ffce455f6237905f0994936/ikant/self_counterfactual.py) (blob 409bbddead); [Luke883i/iKant_EDU/src/semantic-morphogenesis.mjs](https://github.com/Luke883i/iKant_EDU/blob/80a33325a17570fd89a6b2ac23f6a4ec70671ccf/src/semantic-morphogenesis.mjs) (blob ab41fd4250)

### x_cohost

**Native distinct conversational participation.** A UI label or prompt is mistaken for independent native participant lease.

Consumer: `src/core.mjs#goldReality` · Oracle: `test/e2e.test.mjs#GOLD x_cohost` ([runtime test](../test/e2e.test.mjs)) · Scope: `CONDITIONAL`

Genealogy (not copied): [Luke883i/ikant/CONVERSATIONAL_PARTICIPATION_CONTRACT.json](https://github.com/Luke883i/ikant/blob/43ce861a552d44821ffce455f6237905f0994936/CONVERSATIONAL_PARTICIPATION_CONTRACT.json) (blob 7aaa39bc79)

### x_dialogic

**Long-range dialogue continuity and language preferences.** A corrected user preference is forgotten within visible chat or fabricated across sessions.

Consumer: `src/core.mjs#cognitiveTurn` · Oracle: `test/e2e.test.mjs#GOLD x_dialogic` ([runtime test](../test/e2e.test.mjs)) · Scope: `BOUNDED`

Genealogy (not copied): [Luke883i/ikant/ikant/dialogic_continuity.py](https://github.com/Luke883i/ikant/blob/43ce861a552d44821ffce455f6237905f0994936/ikant/dialogic_continuity.py) (blob 82ab36c4b6)

### x_relational

**Rhetorical relational nuance without profiling.** Affect raises source credibility or infers/stores a lasting user trait.

Consumer: `src/core.mjs#relationalStyle` · Oracle: `test/e2e.test.mjs#GOLD x_relational` ([runtime test](../test/e2e.test.mjs)) · Scope: `CONDITIONAL`

Genealogy (not copied): [Luke883i/ikant/ikant/relational_nuance.py](https://github.com/Luke883i/ikant/blob/43ce861a552d44821ffce455f6237905f0994936/ikant/relational_nuance.py) (blob c92cd0ea89)

### x_synaptic

**Graph-local semantic retrieval.** Search gains no accuracy over FTS or returns an unsupported source.

Consumer: `src/core.mjs#retrieveGraph` · Oracle: `test/e2e.test.mjs#GOLD x_synaptic` ([runtime test](../test/e2e.test.mjs)) · Scope: `CONDITIONAL`

Genealogy (not copied): [Luke883i/ikant/ikant/rcr_synaptic.py](https://github.com/Luke883i/ikant/blob/43ce861a552d44821ffce455f6237905f0994936/ikant/rcr_synaptic.py) (blob 317982097b)

### x_temporal

**Temporal epistemics and scheduled cognitive work.** Time-stale observation is presented as current, or a speculative schedule is executed without approval.

Consumer: `src/core.mjs#assessFreshness` · Oracle: `test/e2e.test.mjs#GOLD x_temporal` ([runtime test](../test/e2e.test.mjs)) · Scope: `CONDITIONAL`

Genealogy (not copied): [Luke883i/ikant/ikant/temporal_autonomy.py](https://github.com/Luke883i/ikant/blob/43ce861a552d44821ffce455f6237905f0994936/ikant/temporal_autonomy.py) (blob 2394083d05)

### x_value_levels

**Progressive product reality classification.** Green unit tests are used as proof of actual ChatGPT hosting or benefit.

Consumer: `src/core.mjs#goldReality` · Oracle: `test/e2e.test.mjs#GOLD x_value_levels` ([runtime test](../test/e2e.test.mjs)) · Scope: `CONSTITUTIVE`

Genealogy (not copied): [Luke883i/ikant/PRODUCT_CONVERGENCE.json](https://github.com/Luke883i/ikant/blob/43ce861a552d44821ffce455f6237905f0994936/PRODUCT_CONVERGENCE.json) (blob 1fe2e74ba5)

### R9 mined functional Gold (derived, not new owners)

| Candidate | Capability | Claim ceiling | Legacy genealogy |
|---|---|---|---|
| r9_horizon | Source-typed epistemic horizon and evidence invalidation | CALLER_SOURCE_ATTRIBUTED_NO_INDEPENDENT_WORLD_ORACLE | [s_intent](https://github.com/Luke883i/ikant/blob/43ce861a552d44821ffce455f6237905f0994936/ikant/intent_horizon.py) · [s_epistemic](https://github.com/Luke883i/ikant/blob/43ce861a552d44821ffce455f6237905f0994936/ikant/epistemic_revision.py) |
| r9_composition | Context-bounded semantic hypothesis synthesis | FINITE_SEMANTIC_HYPOTHESIS_NOT_NEW_EVIDENCE | [s_le_morph](https://github.com/Luke883i/iKant_EDU/blob/80a33325a17570fd89a6b2ac23f6a4ec70671ccf/src/semantic-morphogenesis.mjs) · [s_crc](https://github.com/Luke883i/ikant/blob/43ce861a552d44821ffce455f6237905f0994936/ikant/crc.py) · [s_synaptic](https://github.com/Luke883i/ikant/blob/43ce861a552d44821ffce455f6237905f0994936/ikant/rcr_synaptic.py) |
| r9_social | Stakeholder impact questions without psychological profiling | EXPLICIT_ROLES_UNVERIFIED_HUMAN_INTERESTS | [s_relat](https://github.com/Luke883i/ikant/blob/43ce861a552d44821ffce455f6237905f0994936/ikant/relational_nuance.py) · [s_le_psyche](https://github.com/Luke883i/iKant_EDU/blob/80a33325a17570fd89a6b2ac23f6a4ec70671ccf/src/psyche.mjs) |
| r9_adaptation | Contextual procedural feedback and human checkpoint replanning | ATTRIBUTED_FEEDBACK_AND_MANUAL_CHECKPOINTS_NOT_WORLD_LEARNING | [s_le_world](https://github.com/Luke883i/iKant_EDU/blob/80a33325a17570fd89a6b2ac23f6a4ec70671ccf/src/self-world-state.mjs) · [s_intent](https://github.com/Luke883i/ikant/blob/43ce861a552d44821ffce455f6237905f0994936/ikant/intent_horizon.py) · [s_temporal](https://github.com/Luke883i/ikant/blob/43ce861a552d44821ffce455f6237905f0994936/ikant/temporal_autonomy.py) |

Each Gold has a source lineage and named runtime oracle. No direct source code is copied. A local test does not attest ChatGPT installation, remote OAuth, independent human value or phenomenal consciousness.
<!-- ATLAS:END -->
