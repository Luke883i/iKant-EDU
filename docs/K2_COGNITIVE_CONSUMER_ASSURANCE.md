# K2.4 · Il CognitiveDelta cambia una scelta reale

[Roadmap unica K0–K5](ROADMAP.md) · [Contratto eseguibile K2.4](../contracts/k2-cognitive-consumer-dod.json)

## DoD astratto

When a valid K2.3 CognitiveDelta has been applied to a particular claim, iKant must use it to change the next genuinely consumed decision (answer, verify, abstain, or propose cautious revision) only for that claim and only within the existing safe authority boundary. Holding the same state, request, provider, input time and predecision inputs constant, selectively removing just the delta consumer must remove that change; revocation, rollback, unrelated questions and forged local evidence cannot create an effect. This local decision contrast is not proof of cognitive benefit in the world.

## DoD ingegneristico globale (AND)

An exact SOURCE owned by existing src/core.mjs and canonical roadmap, a TARGET_RUNTIME native positive-and-negative oracle on the same pinned Git commit demonstrating actually consumed decision and response/prompt differences, scope, precedence, rollback, byte-bound receipt, same-state delta-only ablation and independently specified physical source mutations, AND EXTERNAL independently authenticated issuer and privacy/security review plus pre-registered blinded same-model improvement assessment are necessary for global product acceptance. An omitted EXTERNAL branch cannot be averaged away by green CI or a self-hashed local simulation.

La prova della **scelta funzionale** e quella di un **vantaggio cognitivo reale** sono diverse. SOURCE e TARGET_RUNTIME sono sviluppabili ora. EXTERNAL richiede un issuer di risultati indipendente, verifiche privacy/sicurezza, valutatori umani ciechi e lo studio K5: rimane `BLOCKED_EXTERNAL`, non viene rimosso dalla roadmap.

## Cinque DoD intermedi derivati a ritroso

**K24.I1 — Existing evaluateCausalLesion and cognitiveTurn decision path.** Dipende da K24.L1 ∧ K24.L3. Positivo: A real postrevision next-turn mode and response differ from identical baseline, not only telemetry. Falsificatore: Mode unchanged or new second cognitive planner invented.

**K24.I2 — Existing K2.3 scoped delta validity, trust and safety precedence.** Dipende da K24.L2 ∧ K24.L6. Positivo: Exact claim match, valid APPLIED lineage and action/authority barriers without unrelated contamination. Falsificatore: Forged, revoked, unrelated or material-action source assertion controls another choice.

**K24.I3 — Exact same-state selective lesion and existing bounded response/provider.** Dipende da K24.L4 ∧ K24.L5. Positivo: Ablating delta only removes effect; same provider with identical input gets a distinct mode; local receipt binds answer. Falsificatore: Different initial states or hidden provider make a spurious mode-only contrast.

**K24.I4 — Target-native independently expected physical mutations.** Dipende da K24.L7 ∧ K24.L4. Positivo: All lesions have green targeted baseline and separately red physical negative oracle. Falsificatore: A false positive test, invalid anchor or surviving mutant passes as proof.

**K24.I5 — Canonical roadmap and AUDIT4 R12-R13 owner, K5 research boundary.** Dipende da K24.L8 ∧ K24.L6. Positivo: R12 and R13 gain a local functional prototype while external truth, safety review and real beneficial effect remain open. Falsificatore: Receipt, source check or caller fixture is advertised as independently verified world truth or scientific benefit.

## Otto foglie DoD proprietarie

- **K24.L1**, owner src/core.mjs#evaluateCausalLesion same existing decision owner, oracle `K24 RED 01`. Controesempio: Missing selective in-core delta lesion or only display label changes.
- **K24.L2**, owner src/core.mjs#applicableCognitiveDelta strict claim scope, oracle `K24 06`. Controesempio: Lexical overlap or an unrelated question inherits an active revision.
- **K24.L3**, owner src/core.mjs#localMode and conditional bounded deltaDecisionMode, oracle `K24 03`. Controesempio: A reported uncertainty is converted into unqualified factual certainty.
- **K24.L4**, owner src/core.mjs#evaluateCognitiveDeltaAblation read-only same-state oracle, oracle `K24 07`. Controesempio: The control and treatment start from different states or the lesion removes other faculties.
- **K24.L5**, owner src/core.mjs#cognitiveTurn actual mode fallback provider receipt, oracle `K24 02`. Controesempio: A policy label changes but the actual next-turn output or receipt does not.
- **K24.L6**, owner src/core.mjs#validateState, rollback and material-action boundary, oracle `K24 10`. Controesempio: A reported delta authorizes a payment, external truth or survives a revoked source.
- **K24.L7**, owner scripts/k2-cognitive-consumer-mutants.mjs physical lesions, oracle `K24 12`. Controesempio: A forged delta is consumed or mutation survives target-native negative oracle.
- **K24.L8**, owner contracts/canonical-roadmap.json AUDIT4 R12-R13 mapped owners, oracle `K24 15`. Controesempio: Cognitive efficacy, external issuer or a new GOLD/second writer is falsely declared.

## Comportamento e prove minime

Un CognitiveDelta deve essere già `APPLIED`, valido nello stato di sessione e riferito a una claim presente e menzionata **integralmente** nella domanda. Non basta il semplice argomento affine: in caso di assenza, revoca o ambiguità prevale il comportamento storico. Il core usa un unico decisore `evaluateCausalLesion`. La nuova scelta `mode` viene realmente utilizzata da `cognitiveTurn`, dal fallback e dal provider opzionale.

- **ANSWER**: percorso normale quando non è presente un delta pertinente.
- **VERIFY**: richiede verifica indipendente quando la discrepanza o l'accordo sono solamente riferiti.
- **ABSTAIN**: la previsione e le fonti sono inconcludenti; non viene emessa una conclusione certificata.
- **REVISE**: su richiesta esplicita di correzione, ripropone **soltanto** una rappresentazione provvisoria, senza correggere come veri i fatti del mondo.

Le azioni materiali e le richieste che necessitano input media o prova fresca hanno precedenza sulla revisione. Né i fatti e le claim né la calibrazione vengono promossi. L'uso del medesimo mock-provider è un test dell'integrazione del prompt, non uno studio con LLM indipendente.

L'oracolo `evaluateCognitiveDeltaAblation` computa realmente `actual=evaluateCausalLesion(input)` e `lesion=evaluateCausalLesion(input,{ablateCognitiveDelta:true})` sulla **stessa identica** istanza di input, con timestamp uguale e senza cambiare altro. Le mutazioni fisiche dimostrano che l'oracolo fallisce quando il collegamento viene rimosso, inventato o contraffatto. Il controesempio nullo deve avere decision_changed=false.

## Continuità e rollback

Nessun nuovo Gold, writer, runner, permesso, deployment, migrazione SQLite o promozione di verità da risultato sintetico. `cognitiveRevisionView` ora distingue una revisione consultabile dal suo possibile consumo condizionato. I test storici K2.3 sono adeguati all'effettivo contratto di K2.4. K5 dimostrerà o confuterà la superiorità, mediante controfattuali same-LLM e giudizi esterni.

**Prove native obbligatorie:** `npm test`, `npm run falsify`, `node scripts/revision-impact-on-decisions-check.mjs`, `node scripts/k2-cognitive-consumer-mutants.mjs`, continuità K2.1–K2.3 e R29/AUDIT4 nella stessa HEAD. Mutanti invalidi non sono "killed". Ogni slice ricalcola l'intero reticolo e i blocchi residui. **Rollback:** revert PR o ablation flag `ablateCognitiveDelta:true`, non cancellazione fisica di backup.
