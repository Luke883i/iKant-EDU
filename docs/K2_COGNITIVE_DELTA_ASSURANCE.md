# K2.3 · CognitiveDelta reversibile

> Unica roadmap: [K0–K5](ROADMAP.md). Reticolo verificabile: [contratto K2.3](../contracts/k2-cognitive-delta-dod.json). Questa PR non introduce un secondo motore cognitivo.

## DoD astratto

Given a valid, source-bound precommitted forecast and later separately attributed but locally reported outcome, iKant produces an explicit, bounded and deterministic revision of its own working representation. It must preserve original claims, their factual support, calibration, scope and future decision policy, record a verifiable rationale linking previous and proposed representations, and allow a compensating reversal, including after support withdrawal, without fabricating independent world truth.

## DoD ingegneristico globale AND

An exact Git SOURCE and single canonical existing core/StateVault owner AND exact-SHA TARGET_RUNTIME native positive, negative, replay, scope, transactional StateVault, history, consent and physical mutations for derived source-bound delta, real bounded working-state application and reversibility AND EXTERNAL authentic independent outcome provenance, correct consent/security/privacy and independent cognitive-benefit review are all necessary for GLOBAL acceptance. In this PR external tests cannot be executed with fixtures and remain BLOCKED_EXTERNAL. Do not promote R11 to world-verified, R12/R13 to causal result or gold ownership to newly invented components.

Non basta che SOURCE e TARGET_RUNTIME siano verdi: anche la foglia EXTERNAL è necessaria per dichiarare il prodotto verificato globalmente. Le prove locali consentono sviluppo ulteriore ma non conferiscono approvazione.

## Derivazione retrograda: cinque DoD intermedi

**K23.I1 — Existing source-factored forecast and exact SHA core, no new Gold.** Dipende da K23.L1 ∧ K23.L2. Positivo: Same old state and sealed forecast yield same versioned content-and-source-bound proposed delta. Negativo: A text label or an unsourced idea masquerades as a semantic state revision.

**K23.I2 — Existing StateVault writer and reversible scoped ledger.** Dipende da K23.L3 ∧ K23.L4. Positivo: Transactional application and compensating event retain old claim and source evidence. Negativo: Second writer, fabricated world confidence, lost history or failed transaction changes state.

**K23.I3 — Existing K2.1 source withdrawal and K2.2 outcome validators.** Dipende da K23.L5 ∧ K23.L6. Positivo: Retraction, forgetting and new conflicting evidence invalidate only affected active deltas. Negativo: Stale source basis, foreign scope or duplicate forecast remains an active revision.

**K23.I4 — Target-owned physical source lesion runner.** Dipende da K23.L7 ∧ K23.L3. Positivo: Physical source modifications have green named native preimage and independently failing expected counterexamples. Negativo: Surviving mutant or source-only oracle treated as native execution.

**K23.I5 — Canonical K0-K5 and AUDIT4 R11/R12/R13/X08 owner graph.** Dipende da K23.L8 ∧ K23.L6. Positivo: The next-turn policy is unchanged and external truth/issuer, causal benefit and independent reviewer remain open. Negativo: R11 local proposal claims world truth, R12 causal choice change or independently approved production.

## Foglie locali e test proprietari

- **K23.L1** · src/core.mjs#deriveCognitiveDelta existing owner. Test nominato `K23 RED 01`; lesione attesa: Missing core consumer or newly invented second cognitive engine.
- **K23.L2** · src/core.mjs#deriveCognitiveDelta and original forecast receipt. Test nominato `K23 02`; lesione attesa: Unsealed, rewritten or source-free proposed state fabricated from text.
- **K23.L3** · src/core.mjs#validateCognitiveDeltaLedger and state seals. Test nominato `K23 11`; lesione attesa: Forged source or tampered working-revision digest accepted.
- **K23.L4** · src/store.mjs#StateVault and core applyCognitiveDelta. Test nominato `K23 03`; lesione attesa: Writer mutates unrelated claims or bypasses transaction/audit readback.
- **K23.L5** · src/core.mjs#revertCognitiveDelta and logical source removal. Test nominato `K23 04`; lesione attesa: Rollback destroys evidence history or loses active/reverted status.
- **K23.L6** · src/core.mjs#retractSourceFamily and forgetMemory lineage owners. Test nominato `K23 05`; lesione attesa: One withdrawn dependent family leaves a stale delta active.
- **K23.L7** · scripts/k2-cognitive-delta-mutants.mjs physical lesions. Test nominato `K23 07`; lesione attesa: A forged or stale delta is applied, or a physical mutant has no red oracle.
- **K23.L8** · test/k2-cognitive-delta.test.mjs next-turn boundary and AUDIT4. Test nominato `K23 13`; lesione attesa: A local fixture silently changes next decision, factual truth or GOLD count.

## Significato del delta

**Input:** una claim già supportata localmente, la previsione K2.2 precommitted, un risultato successivo registrato come `CALLER_FIXTURE_NOT_WORLD_VERIFIED` e tutti i link a fonti ancora validi.

**Trasformazione pura:** `deriveCognitiveDelta` crea una proposta versionata, content-hashed, delimitata dal `principal:session`. Il valore `previous=UNREVIEWED` diventa un significato esplicito: `RECHECK_REPORTED_DISAGREEMENT` se il risultato dichiarato differisce, `REPORTED_ALIGNMENT_NOT_TRUTH` se coincide, `AWAIT_BETTER_EVIDENCE` se la previsione era indeterminata. Nessuna proposizione è certificata vera; nessuna probabilità è gonfiata.

**Materializzazione locale:** `applyCognitiveDelta`, attraverso lo StateVault già proprietario delle scritture, registra la revisione in un ledger opzionale con `appliedSeq`; `revertCognitiveDelta` registra `revertedSeq`, restituendo la vista attiva precedente senza cancellare la cronologia. Non modifica `claims`, `calibration`, `self.uncertainty` né il consumer di scelte K2.4.

**Falsificazione:** un'operazione di memoria/claim che ritira la provenienza deve marcare automaticamente come REVERTED le revisioni che ne dipendevano; una proposta preparata su una vecchia sequenza non può essere riprodotta come nuova. Le mutazioni fisiche del core devono essere intercettate da oracoli proprietari, non da sole dichiarazioni SOURCE.

## Controesempi e limiti

Una firma hash locale non attesta un ente terzo o un risultato reale. Le date restano attribuite all'operatore. K2.3 non dimostra qualità previsionale o migliorie causalmente misurate: R11 è un prototipo locale; R10/X08 sono blocchi esterni; R12/R13 appartengono a K2.4 e K5. Nessun Gold, secondo writer, plugin remoto, rilascio Render, collegamento ChatGPT o cancellazione fisica dei backup viene rivendicato.

**Rollback:** revert della PR prima del rilascio; per uno stato già applicato in locale usare `revertCognitiveDelta` come compensazione append-only. La valutazione della nuova HEAD dovrà rileggere la roadmap, ricalcolare tutte le foglie AND, i DoD sopravvissuti e il prossimo slice minimo, senza saltare requisiti esterni.

### Controesempio aggiunto: revoca della fonte del risultato

L'esito K2.2 non è necessariamente registrato come arco di supporto nella claim: revocarne la sola fonte non deve cancellare le conferme originarie, ma deve comunque ritirare la revisione che dipendeva da quell'esito. Il test RED K23 17 materializza questo scenario, il core lo corregge e il quattordicesimo mutante fisico disabilita la correzione per dimostrare che il test la intercetta.

### Vista consultabile della revisione

Il core rende disponibile `cognitiveRevisionView` in sola lettura: restituisce UNREVIEWED prima di K2.3, la rappresentazione prudente dopo l'applicazione, e nuovamente UNREVIEWED dopo la compensazione. Il test K23 18 verifica queste tre condizioni e confronta claim e calibrazione invariati; un quindicesimo mutante fisico forza la vista a UNREVIEWED e deve essere eliminato. Questo **non** collega ancora la rappresentazione alla politica di scelta, riservata a K2.4.

### K2.4 non anticipata: prova same-state

Il test K23 19 confronta `integrateCognitiveFrame` sul medesimo input cognitivo, con e senza delta attivo: la rappresentazione di lavoro differisce, ma la scelta non deve essere stata modificata da K2.3. Un sedicesimo mutante fisico introduce un collegamento prematuro alla priorità del turno e il test deve eliminarlo. In K2.4 il vincolo verrà volutamente aggiornato con un test di ablation causale indipendente.
