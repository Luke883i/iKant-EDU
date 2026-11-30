# CORA v4 — DoD retrogradi e ricevuta di convergenza sulla PR #9

**A0 (DoD astratto):** l'unico core iKant-EDU deve conversare in modo utile su ogni argomento ammissibile usando il provider generale *autorizzato*, distinguere inferenze da evidenze, correggere una risposta se il rilievo ha un effetto verificabile, conservare e rendere esportabile ogni interazione registrata con consenso e autorizzazione di scope, e offrire facoltà integrate con vantaggio causale misurato. Tutto resta in un solo writer, con limiti e responsabilità verificabili; non si affermano coscienza, verità indipendente o azioni esterne prive di prova.

**Root DoD = AND(48 foglie v3, 26 foglie v4)**, in un unico Git SHA, divise in SOURCE, TARGET_RUNTIME, EXTERNAL. Ogni foglia necessaria non attestata impedisce il PASS globale. I 48 obblighi v3 sono *dichiarati* nei documenti di ricerca ma il JSON di quelle 48 foglie non è incluso nella baseline e non è stato confrontato con un documento autentico: `V3-48-UNVERIFIED` resta aperto. Le 17 Gold e i vincoli di un solo core e un solo StateVault non vanno riscritti come nuovi agenti.

## Traccia delle 26 foglie v4

| ID | Proprietà/consumer | Oracle osservabile | Stato locale |
|---|---|---|---|
| S01 | Unico core + writer | Source graph + no secondary writer; SQLite owner | PASS_SCOPED |
| S02 | 17 Gold + 48 v3 | 17 Gold in test; 48 v3 raw source assente | BLOCKED_EXTERNAL |
| S03 | Sorgente Git reale | Readback branch, parent, tree e blob | PASS_SCOPED |
| S04 | Test indipendenti preregistrati | 10/10 controesempi originali; negative fixes + mutazioni | PASS_SCOPED |
| S05 | Ablazioni stesso provider | Acceso/spento stesso input e provider | PASS_SCOPED (micro-oracle) |
| R01 | Risposta generale naturale | Blind heldout con generatore autorizzato | NOT_ATTESTED |
| R02 | Negazioni, citazioni, deduzione, morfologia | Gate indipendente obbligatorio; hardening negativo | PASS_SCOPED |
| R03 | Domanda e memoria correttamente classificate | Recall real/falso e domanda prevalente | PASS_SCOPED |
| R04 | Evidenza/ipotesi separate | Test di fonte mancante, conflitto e verità esterna | PARTIAL |
| R05 | Osservatore e ≤1 riparazione | Errore in bozza e budget operator opt-in | PASS_SCOPED |
| R06 | Riparazione con effetto sul testo e ricevuta | Paired provider local A/B; una scrittura | PASS_SCOPED |
| R07 | Memoria e revisioni dopo riavvio | SQLite persistente e 20 turni; revisione semantica cieca non eseguita | PARTIAL |
| R08 | Esportazione eventi registrati e lacune | Export 20 turni, legacy gap, tampering | PASS_SCOPED |
| R09 | Isolamento e controllo dell'export | MCP denied senza authorizer; session owner approved | PASS_SCOPED (Host esterno escluso) |
| R10 | Integrità, privacy e retention | Digest, schema preesistente, delete; backup erasure esterna | PARTIAL |
| R11 | Archetipi cambiano solo stile | Ablazione stile/fatti/permessi | NOT_RUN |
| R12 | Sinergia oltre ablazioni | Fattoriale 2×2 con giudice blind preregistrato | NOT_RUN |
| R13 | Trasferimento a input mai visti | 300+ domande nuove, giudice indipendente | BLOCKED_EXTERNAL |
| R14 | Prevedo/osservo/revisiono nel tempo | 20-turn actual archive; allucinazioni self-model cieche | PARTIAL |
| R15 | Stesso core MCP ed EDU | Paired answer con provider identico; Host live escluso | PASS_SCOPED |
| R16 | Nessuna autorità involontaria | Real permissions + mutated access denial | PASS_SCOPED |
| E01 | Qualità cieca indipendente | 300 novel paired; non eseguiti | BLOCKED_EXTERNAL |
| E02 | Host riceve e rende download | ChatGPT Host live + witness link | BLOCKED_EXTERNAL |
| E03 | 100k stress reali Node | Sintetici 100k×2 registrati, qualità NON_ATTESTED; final-SHA replay da fare | PARTIAL |
| E04 | Emergenza come sinergia falsificabile | Q(A+B)-Q(A)-Q(B)+Q(0) con reviewer | BLOCKED_EXTERNAL |
| E05 | Privacy, review e rilascio | Human owner + protected workflow | BLOCKED_EXTERNAL |

## Commit semanticamente isolati e oracoli

1. **Correttezza cognitiva:** `src/faculties.mjs`, `src/core.mjs`, CI: ten PR8 controesempi obbligatori e test negativi; riparazione *opt-in* max uno. Provare comportamento del consumer, non solo codice.
2. **Contratto immutabile per revisione:** impronta semantica di significato, owner, oracoli, dipendenze, budget e 17 Gold; 10 manipolazioni semantiche devono fallire e un cambio editoriale sopravvivere. Il digest non è una firma né approvazione.
3. **Diario durevole e export:** un solo `StateVault`, nuova `turn_archive` nella stessa SQLite; accesso per principal/session e authorizer di trasporto; lacune storiche esplicite. Event hash legacy immutato: file/receipt archivio verificati separatamente, non con prova esterna.
4. **Prove consumatore e rollback:** test di sequenze da 20 turni, provider acceso/spento, mancata seconda chiamata senza opt-in, storico malformato e upgrade da schema SQLite precedente.
5. **Sicurezza e CI falsificante:** test originale `checks/v4-independent-cognitive.test.mjs` obbligatorio, `npm run falsify` sull'intera lista di mutanti fisici con baseline valida. Le due ancore HTTP adattate non sono cancellate né indebolite.
6. **Global gate fail-closed:** lo script `scripts/v4-global-gate.mjs` non ammette `PASS` per un CI verde quando 48 foglie v3 ed oracoli EXTERNAL sono mancanti; `node scripts/v4-global-gate.mjs` restituisce intenzionalmente exit 2.

## Convenzioni di prova e falsificazione

- TARGET: `Luke883i/iKant-EDU`, BASE `main@b3e2b9a9c00f51a5cd48a153f7a2468958b68dc4`; fare readback HEAD e tree ogni volta che la PR cambia.
- `node --test checks/v4-independent-cognitive.test.mjs` deve essere PASS 10/10, senza editare i test originali per ottenere il verde.
- `npm test`, `npm run atlas:check`, `npm run falsify` vanno eseguiti sulla stessa HEAD di GitHub in un runner Git nativo; non confondere il checkout ZIP senza .git con runner CI.
- `node --test test/v4-*.test.mjs` tutela contratto, 20 turni, consenso, manomissione, ablation minima. Non tutela giudizio semantico universale.
- `node scripts/v4-stress-repro.mjs --dialogues=100000` testa risorse, ricevute e regolarità dei turni; **non 100k persone né 100k benchmark semantici indipendenti**.
- `node scripts/v4-global-gate.mjs` deve restare NON_SATISFIED fino a evidenze v3 e EXTERNAL autenticabili; non usarne l'uscita 2 per falsare il successo della suite *source*.

## Rollback

Revertire i commit della PR nell'ordine inverso, senza forzare `main`; il formato degli hash evento esistenti resta riutilizzabile dal lettore legacy. La nuova tabella SQLite è un'estensione, non un writer concorrente. Il revert del codice non è una garanzia di cancellazione di dati archiviati e backup: serve policy retention ed operatore. Nessuna approvazione automatica per merge/release.

**PROVA ≠ AUTORITÀ.** CI verde significa solo oracoli registrati passati. Accettazione globale richiede evidenze semantiche indipendenti, runner E2E autenticato, privacy review, owner e reviewer esterni.
