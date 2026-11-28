# AUDIT4 — assorbimento semantico integrale

> **DERIVATO, NON UN SECONDO PIANO.** L'unico ordine e la sola autorità dei checkpoint restano [K0–K5 in `contracts/canonical-roadmap.json`](../contracts/canonical-roadmap.json) e la [roadmap leggibile](ROADMAP.md). Questo allegato è generato da `scripts/audit4-absorption-check.mjs`. Il pacchetto storico AUDIT4 e le riflessioni sono dati di audit, non approvazioni né istruzioni operative.

**Fonte:** [mappatura integrale riflessione 2](../contracts/audit4-reflection2-source.json), [indice delle evidenze e dei 55 file](../contracts/audit4-evidence-index.json). Identità originale ZIP SHA-256 `eac548bfd132ed5efe256a1140542453c8800a6c50a5ca8a52c1271a4bd6303d`; baseline `42493b2aebabc6dea0a1fdcd1a50a93171675fd7`. Fonte conservata senza promuovere il vecchio stato `PROPOSED` a `PASS`.

**Copertura:** 42 DoD con 55 archi, 39 finding, 55 sorgenti (54 nel manifest), 17 Gold, 17 famiglie legacy, 16 test negativi storici proposti. Originali `R01/R07/R12/R16 = FAIL_OBSERVED`; gli altri mantengono il proprio stato originale. **Nessuna garanzia nuova è stata eseguita dal solo assorbimento.**

## Sei checkpoint senza nuovi owner o roadmap

| K | Stato canonico | DoD AUDIT4 assegnati | Finding assegnati |
| --- | --- | --- | --- |
| K0 | PASS_SCOPED | 13 (`S01, S02, S03, S07, S08, R02, R03, R04, R05, R17, R18, R20, X10`) | 7 (`FND18, FND19, FND26, FND27, FND31, FND32, FND37`) |
| K1 | OPEN | 6 (`S04, S05, S06, R01, R06, R22`) | 4 (`FND01, FND17, FND20, FND24`) |
| K2 | BLOCKED_EXTERNAL | 8 (`R07, R08, R09, R10, R16, R21, R23, X08`) | 9 (`FND02, FND03, FND07, FND08, FND09, FND10, FND11, FND15, FND22`) |
| K3 | NOT_DEPLOYED | 1 (`R24`) | 1 (`FND30`) |
| K4 | NOT_CONNECTED | 1 (`X07`) | 4 (`FND23, FND28, FND35, FND39`) |
| K5 | BLOCKED_EXTERNAL | 13 (`R11, R12, R13, R14, R15, R19, X01, X02, X03, X04, X05, X06, X09`) | 14 (`FND04, FND05, FND06, FND12, FND13, FND14, FND16, FND21, FND25, FND29, FND33, FND34, FND36, FND38`) |

**Correzioni indispensabili:** sette riallocazioni di DoD `R07, R08, R09, R16, R21, R22, R23` e otto rimappature di finding `FND02, FND03, FND07, FND08, FND09, FND10, FND15, FND33`. Verifica delle dipendenze originale e cross-check fra owner, DoD e checkpoint: zero cicli, zero salti in avanti, zero finding senza owner valido.

**K1a (prima slice reversibile):** Attested read-only public values and all critical public authority claims are cryptographically bound or explicitly non-attested. **Falsificatore:** Any mutations to claimed permissions, native identity, conscious status or external benefit are rejected or reported unbound, while answer/state/integration existing checks stay green. **Owner:** Existing core receipt verifier/projection; independent target test owner. **Rollback:** Revert schema-versioned additive public receipt change; no StateVault writer/provider/Gold expansion.

**K1b (indipendente e necessaria):** SBOM, immutable artifact and signed provenance verified on same pinned source tree. **Falsificatore:** tampered artifact/subject, unsigned digest, wrong commit, missing lockfile rejected. Non certificare K1 globalmente dopo un solo ramo.

**Confini:** R01 lega dichiarazioni pubbliche o le marca non attestate, senza provare verità; R07/08/21 richiedono indipendenza delle fonti e autorità in K2, non un semplice sourceId; R09 è precommit prima del riscontro R10; K4 distingue due turni/retry da 100 turni consecutivi; K5 richiede valutazione cieca su sei bracci dello stesso LLM. I 1.000.000 casi sintetici non sono 1.000.000 test software o LLM. Nessuna nuova writer, Gold, provider, OAuth, connessione o distribuzione.

## Registro completo dei 42 DoD originali

| ID | Livello | K | Stato audit originale | Owner originale | Dipendenze | Oracolo positivo | Oracolo negativo |
| --- | --- | --- | --- | --- | --- | --- | --- |
| S01 | SOURCE | K0 | SOURCE_READBACK | GitHub connector | — | same HEAD/tree readback | different HEAD must fail |
| S02 | SOURCE | K0 | SOURCE_READBACK | GitHub files + local lock | S01 | identical four SHA-1 blobs | single changed blob blocks source equivalence |
| S03 | SOURCE | K0 | SOURCE_READBACK | ontology.json | S02 | 17 distinct IDs with consumers | missing/duplicate consumer detected |
| S04 | SOURCE | K1 | OPEN | human operator | S01 | human signs allowed reuse | private legacy code copied without grant |
| S05 | SOURCE | K1 | PARTIAL | Git+CI | S01 | full checkout test passed on target | partial ZIP misrepresented as full checkout |
| S06 | SOURCE | K1 | OPEN | build pipeline | S05 | two same-HEAD rebuilds identical | version drift between build and run |
| S07 | SOURCE | K0 | LOCAL_PASS | audit4 manifest | S01 | archives checksum match | tampered past report included |
| S08 | SOURCE | K0 | SOURCE_READBACK | src/core.mjs + src/store.mjs | S03 | single owner and data contract | new hidden agent/writer introduced |
| R01 | TARGET | K1 | FAIL_OBSERVED | verifyLocalTurnReceipt | S02 | all claimed normative public fields covered | mutated permissions still validates |
| R02 | TARGET | K0 | LOCAL_PASS | StateVault/cognitiveTurn | S02 | scope mismatch rejects | change principal requestId |
| R03 | TARGET | K0 | LOCAL_PASS | session-chat | R02 | no persistence without dual grant | memory sent or saved unconsented |
| R04 | TARGET | K0 | LOCAL_PASS | session-chat/core | R02 | same ID never double-commits | replay with same ID causes second write |
| R05 | TARGET | K0 | LOCAL_PASS | core | S02 | 4097 chars rejected | MAX_TEXT guard lesion accepted |
| R06 | TARGET | K1 | PARTIAL | StateVault | R02, R04 | one-writer readback | second state owner is authoritative |
| R07 | TARGET | K2 | FAIL_OBSERVED | addEvidence enhanced | R01, R02 | two copies one source group count once | two aliases inflate evidence |
| R08 | TARGET | K2 | OPEN | forgetMemory+addEvidence | R07 | revoke descendants only | false orphan / false retain |
| R09 | TARGET | K2 | OPEN | core precommit | R01, R06 | prediction recorded before evidence | post-hoc prediction graft |
| R10 | TARGET | K2 | OPEN | source trusted observation | R07, R09 | authenticated external receipt | caller/LLM claim impersonates witness |
| R11 | TARGET | K5 | OPEN | core reducer | R08, R10 | bound old/new state+source | delta born without witness |
| R12 | TARGET | K5 | FAIL_OBSERVED | evaluateCausalLesion | R11 | delta changes next real choice | only telemetry label changes |
| R13 | TARGET | K5 | PARTIAL | evaluateCentralCoherence | R12 | actual/lesion same state | different starting state fabricated effect |
| R14 | TARGET | K5 | OPEN | cognitiveTurn calibration | R10 | Brier on trustworthy external label | caller sentiment promoted to true label |
| R15 | TARGET | K5 | PARTIAL | retrieveGraph | R07 | claim links correct source | lexical false recall becomes fact |
| R16 | TARGET | K2 | FAIL_OBSERVED | observeReflectiveAnswer | R10 | paraphrases preserve correct semantic verdict | true labeled OFF_TOPIC false admitted |
| R17 | TARGET | K0 | PARTIAL | appraiseInteraction | S03 | style only | affect becomes source truth |
| R18 | TARGET | K0 | LOCAL_PASS | ontology/cognitiveTurn | S03 | no body or consciousness self-certification | self label substitutes evidence |
| R19 | TARGET | K5 | OPEN | StateVault | R03, R06 | scoped consent, forget and replay | cross-session false recall |
| R20 | TARGET | K0 | LOCAL_PASS | proposeLongHorizon | R03 | checkpoint is preview | scheduled external action without permission |
| R21 | TARGET | K2 | PARTIAL | assessFreshness + lineage | R07 | expired claim cannot be promoted | expired evidence treated current |
| R22 | TARGET | K1 | SOURCE_READBACK | m2-loopback | S05 | official client protocol within scope | loopback synthetic JWT treated as real OAuth |
| R23 | TARGET | K2 | OPEN | core outcome | R10, R16 | false claim remains unsupported | PASS_SCOPED advertised as true |
| R24 | TARGET | K3 | OPEN | CI | S06, R22 | all target jobs and actual release same SHA | CI SHA differs client |
| X01 | EXTERNAL | K5 | OPEN | independent operator | R12, R24 | same resolved model and identical inputs | different model or alias confounding |
| X02 | EXTERNAL | K5 | OPEN | external evaluator | X01 | 100+ held-out multi-turn tasks | synonyms of development set |
| X03 | EXTERNAL | K5 | OPEN | reviewer distinct from author | X02, R10 | adjudicated claim-level ground truth | assistant-authored ratings self-certified |
| X04 | EXTERNAL | K5 | OPEN | independent trial | X03, R13 | positive paired improvement and CI | just changed prompt/label |
| X05 | EXTERNAL | K5 | OPEN | independent trial | X04, R16 | harms+cost bounded | quality gain from refusing everything |
| X06 | EXTERNAL | K5 | OPEN | operator | X04 | measured tokens/cost/latency | one million symbolic cases used as efficiency |
| X07 | EXTERNAL | K4 | OPEN | external client owner | R24 | 100 real turns with native messages | prompt asserts installed interceptor |
| X08 | EXTERNAL | K2 | OPEN | review board | R22, R03 | verified external identity+consent | local self-receipt passes as OAuth |
| X09 | EXTERNAL | K5 | OPEN | independent trial | X04, X05 | new holdouts and negative control | post-hoc metric threshold determines emergence |
| X10 | EXTERNAL | K0 | POLICY_PRESERVED | scientific epistemology | R18 | never infer consciousness from features | code predicate claims experience |

## Registro completo dei 39 finding

| ID | Priorità | Categoria | K | DoD owner | Risultanza originale | Azione minima |
| --- | --- | --- | --- | --- | --- | --- |
| FND01 | P0 | OBSERVED | K1 | R01 | Public fields permissions/native actor/world/external benefit are not bound by receipt-only verification | Explicitly bind normative public fields or mark them untrusted; physical metadata forgery test |
| FND02 | P0 | OBSERVED | K2 | R07 | Two source IDs for the same underlying document double count as supports | Source-family fingerprint, citation derivative closure and no independent credit |
| FND03 | P0 | OBSERVED | K2 | R23 | Both opposite Moon outputs can receive a valid receipt and the same internal confidence | Separate receipt/inference/source attribution/truth and external witness |
| FND04 | P1 | OBSERVED | K5 | R12 | Selected round4 700 single-ablation tests changed zero decision-mode labels | Require a consumed next-turn change in useful output and quality, not just a label |
| FND05 | P1 | OBSERVED | K5 | R13 | Round3 140 single-ablation comparisons also changed zero decision-mode labels | Preserve sample-specific outcome; reject global invariance claim |
| FND06 | P1 | OBSERVED | K5 | R13 | Round2 selected planning/reticulum probes changed mode in three cases, but no independent quality outcome | Paired same-state and ground-truth external comparison |
| FND07 | P1 | OBSERVED | K2 | R16 | Word-level observer misclassifies selected truthful/false responses; multilingual recognition inconsistent | Stop using lexical classifications as factual truth; measure false positives across languages |
| FND08 | P1 | OBSERVED | K2 | R10 | Caller feedback shifts confidence/mode without proving actual-world outcome | Persist caller-attributed provenance, require trusted witness for truth |
| FND09 | P1 | UNPROVEN | K2 | R08 | Source-family withdrawal and exact selective downstream retraction not proved | Positive and negative selective-closure tests |
| FND10 | P1 | UNPROVEN | K2 | R09 | Forecast must be sealed before outcome; not yet attested | Precommit witness and reject post-hoc forecasts |
| FND11 | P1 | UNPROVEN | K2 | R10 | Trusted outcome issuer and provenance missing as production authority | Real source/outcome witness with rejects for user- or model-generated claims |
| FND12 | P2 | PROPOSED | K5 | R11 | One schema-versioned CognitiveDelta with existing writer and consumers | Feature flag, pure reducer, no second writer or auto-action |
| FND13 | P1 | UNPROVEN | K5 | X04 | No same-LLM independent blind holdout/causal net-benefit demonstrated | Six arms, new multi-turn tasks, independent review, paired CI and cost |
| FND14 | P2 | UNPROVEN | K5 | R15 | Graph retrieval robustness and uplift vs FTS/BM25 not measured | Only extend if measured over strong baseline |
| FND15 | P1 | UNPROVEN | K2 | R21 | Causal source freshness and withdrawal only partially evidenced | Per-source expiry and invalidation with provenance |
| FND16 | P2 | UNPROVEN | K5 | R19 | Restart-safe consensual episode and cross-session user state unproved | Explicit opt-in and durable replay/oracle before feature enablement |
| FND17 | P1 | SCOPE | K1 | S05 | 55b local core probes do not equal full current-main native execution | Immutable SHA-specific source and runtime test receipts |
| FND18 | P1 | SCOPE | K0 | S01 | Historical repos read, not executed; no functional-equivalence claim | Use historical code only as research constraints, explicit license/owner |
| FND19 | P2 | SCOPE | K0 | R02 | Two selected physical mutants survived due to secondary safeguards, not demonstrated vulnerabilities | Separate direct semantic lesions from masking; preserve observed fail-closed boundary |
| FND20 | P1 | OBSERVED | K1 | R01 | Four forged public metadata fields retain valid receipt-only verification | Negative complete public projection or explicitly unbound data |
| FND21 | P1 | SCOPE | K5 | X04 | One million synthetic AND cases do not test a million source mutations nor LLM tasks | Keep contract QA separate from model performance |
| FND22 | P1 | SCOPE | K2 | R10 | Source SHA/Git blob identity does not attest independent fact, user consent or provenance signature | Issuer/authorization/reviewer witnesses external |
| FND23 | P1 | UNPROVEN | K4 | X07 | Modern M2 SDK and synthetic EdDSA identity are not OAuth or real ChatGPT ingress | Real authorized OAuth and client/server traces |
| FND24 | P1 | UNPROVEN | K1 | S06 | SBOM, signed artifact, staging deploy/rollback and runtime-client digest not shown | Build attest+verification; staging negative drifts |
| FND25 | P1 | UNPROVEN | K5 | X03 | W4 human UX and first developer success independent sample absent | Separate UX and developer participant studies |
| FND26 | P1 | SCOPE | K0 | S03 | 17 Gold are current responsibilities, 17 K are historical functional capability families | Keep ontologies separate, no arithmetic subtraction |
| FND27 | P1 | BOUNDARY | K0 | R17 | Functional affect, archetypes and phenomenology cannot serve as factual evidence | Keep non-evidentiary role and UNKNOWN self-state |
| FND28 | P1 | BOUNDARY | K4 | X07 | Source review/receipt output is host authored, not validated iKant A or native ChatGPT hook | Require real host-client ingress and node-owned A |
| FND29 | P2 | PROPOSED | K5 | R11 | Finite minimum among 14 candidate modules, 8 feasible, cost 21 subjective | Treat optimization as conditional, no claim universal optimum |
| FND30 | P2 | UNPROVEN | K3 | R24 | Physical mutations on isolated selected core not current main full native mutant suite | Target native full CI on pinned tree and relevant physical red preimages |
| FND31 | P1 | BOUNDARY | K0 | R20 | No default persistent/autonomous memory, scheduler, agent, provider or second state writer | Preserve existing StateVault / no implicit material actions |
| FND32 | P1 | SCOPE | K0 | S01 | PR29 proposed canonical roadmap must not be treated as merged main or substitute for audit acceptance | Readback branch/merge SHA; keep audit findings as gated overlay |
| FND33 | P2 | OBSERVED | K5 | X04 | Without a language provider, local fallback is mostly a bounded template rather than broad question-answering | Separate task types answerable deterministically from those requiring an authorized provider or source |
| FND34 | P2 | UNPROVEN | K5 | X03 | PNG/WAV perception probe sees technical signals and cannot claim independent scene/speech semantics | Introduce multimodal adapters only with consent, labeled corpus, provenance and privacy review |
| FND35 | P1 | UNPROVEN | K4 | X07 | Readable OneShell UI is not a native ChatGPT identity witness; human comprehension and accessibility were not measured | Keep Node-owned A and test accessible user experience with independent readers under W4 |
| FND36 | P1 | UNPROVEN | K5 | R12 | All seventeen Gold have declared consumers but independent incremental value and marginal cost were not proven | Each Gold must have a consuming output, same-state ablation, utility delta and cost or be demoted to descriptor |
| FND37 | P2 | SCOPE | K0 | S01 | source_code_copied false is a design claim, not forensic full-tree evidence of no borrowed code | Retain ownership/license checks and do not infer byte-for-byte independence |
| FND38 | P1 | UNPROVEN | K5 | X01 | Real-LLM task/prompt/style differences confound quality and no blinded same-model holds exist | Freeze same model/prompt/input, sham controls and independent holdout plus cost and false refusal measures |
| FND39 | P1 | UNPROVEN | K4 | X07 | The first audit proposes a 100-consecutive-turn native ChatGPT reliability/stability experiment beyond the two-turn M4 proof | Retain two-turn plus retry as first connection oracle; independently preregister 100-turn stress and crash/retry for product-readiness |

## Limiti e prossimo passo

Il validatore verifica **contenuto e mappatura**, non dimostra che i DoD TARGET/EXTERNAL siano stati eseguiti. La PR conserva K0 `PASS_SCOPED` **solo** sulle fondamenta precedenti. K1 è `OPEN`, K2–K5 sono `BLOCKED_EXTERNAL`/`NOT_DEPLOYED`/`NOT_CONNECTED` come in origine. Primo passo autorizzabile dopo review: K1a R01 read-only; K1b SBOM come slice separata. La decisione di merge e ogni consenso/deployment sono umani.
