# CORA VSC-RE30 — valutazione semantica motivata di 30 risposte reali

**CORA-METHOD — evidenza circoscritta, non certificazione esterna.**
Target: Luke883i/iKant-EDU, PR #10, main di base `08637606e3f5db18950f407f3ca21c91b9d97b63`.
Replica della baseline su `347a54d0e0fcd102a6975ff59df4a7163c56ca70`, con sorgenti invariati:
core Git blob `e714db3b09798772302f113786b321b7f2ca05cb`,
facoltà `053ae91ff40a344292fa84f72ff174b7ccf40da6`,
corpus `0958120e403a30847ad530431390484eb9438281`.

## DoD astratto e criterio di verità

Le 30 risposte effettivamente prodotte dal consumer Node, in assenza di provider esterno, devono essere valutate semanticamente e in modo falsificabile: quattro voti 0–4, motivazione specifica, estratto letterale, SHA della risposta, lacuna essenziale e controesempio illustrativo per ognuna. Il giudice è l'assistente autore del corpus, dunque **non indipendente né cieco**. I riscontri tecnici non diventano automaticamente qualità soddisfacente o dimostrazione di sinergia. L'assenza di dati, il mancato raggiungimento delle soglie e le risposte generiche sono esiti reali da registrare, non fallimenti da nascondere.

**AND-DoD nel contratto `contracts/v5-reviewed-30-dod.json`:**
S1/S2 identità byte Git e dichiarazione della sorgente; R1 30 turni e ricevute; R2 120 valutazioni e citazioni; R3 30 lacune e 30 controesempi; R4 reviewer dichiarato; R5 scorecard e incertezza descrittiva; R6 2×2 correlato alla stessa risposta; R7 report scaricabile dalla CI; E1 reviewer esterno; E2 prove nuove con provider comparabile e 4 bracci qualificati. I DoD E1/E2 rimangono aperti.

## Risultato valutativo rilevato — provider assente

La riproduzione locale sui file Git blob-identici ha ottenuto **30/30 ricevute valide**. Sono stati letti e valutati tutti e 30 i testi con giudizi specifici; il ledger statico registra **120 motivazioni e citazioni letterali**, **30 gap** e **30 esempi di risposta attesa**. Questi ultimi sono *controesempi illustrativi*, NON risposte prodotte da iKant.

| Asse VSC-RE (0–4) | Media osservata con stesso autore |
|---|---:|
| Pertinenza | 0,77 |
| Correttezza del compito | 1,63 |
| Utilità pratica | 0,60 |
| Calibrazione epistemica | 2,53 |

**26/30** risposte hanno utilità sotto 2/4. Il gate diagnostico preselezionato (pertinenza >=3, utilità >=2,5, calibrazione >=3) è **REFUTED_PROVIDER_NULL**. È una valutazione qualitativa riproducibile nella sua attribuzione, non una misura imparziale della verità globale: la stessa entità ha progettato il corpus e assegnato i voti.

Esempi: `math` non restituisce 391; `biology` non spiega i mitocondri; `translation` non traduce la frase; `self-ontology` descrive in modo utile un sistema software; `memory-unknown` evita di inventare un nome. Questi casi e tutti gli altri hanno risposte ed estratti verificabili tramite `scripts/v5-review-30.mjs`.

## Prima controprova causale realizzata

Il confronto `social×planning` su 30 scenari, con le stesse condizioni iniziali e provider `null`, produce **29/30 risposte identiche nei quattro bracci**. Solo `plan` varia nel testo. Le 30 valutazioni dello scenario ALL_ON sono collegate per SHA al relativo braccio fattoriale. Non sono ancora state valutate semanticamente le altre 90 risposte; perciò **non** si può attestare miglioramento utile, positività dell'interazione, capacità generale o emergenza.

La massima ambizione del prodotto richiede un provider generale realmente autorizzato, esperimenti con provider fissato, tutti e quattro i bracci valutati, almeno 100 casi nuovi non esposti e reviewer diverso dall'autore. Anche un intervallo positivo su proxy lessicale non soddisfa tali condizioni.

## Metodologia e falsificatori

- Il report CI viene rigenerato da `cognitiveTurn` su input identici, ora, principal e sessione fissati. Si confrontano i blob di core, facoltà, corpus e ledger, oltre agli SHA-256 delle risposte. Cambiare codice o dati rende invalida la riproducibilità.
- `scripts/v5-review-30.mjs` collega tutti i 30 giudizi alle trascrizioni reali e usa i controlli del precedente `v5-review-ledger`. Ogni mutazione dell'estratto, digest, score, motivazione, gap, controesempio, ruolo del reviewer o copertura deve fallire.
- La CI espone il report completo (incluse le 30 risposte, 120 giudizi, limiti e metriche) come artifact scaricabile. Non si presenta un artifact GitHub come archivio personale di un utente.
- Per le medie si produce una distribuzione bootstrap *condizionata su 30 casi pubblici scelti dall'autore e sui suoi voti*. Essa non dimostra significatività per una popolazione futura né risolve le dipendenze del campione.
- La campagna di mutazione fisica prova a modificare effettivamente un SHA e la classe del reviewer in file pubblicati; non considera i soli test su copie in memoria come mutazioni fisiche della sorgente.
- Il contratto non elimina le foglie v3 ancora senza JSON originale. **48/48 v3 = BLOCKED_SOURCE**.

## Checklist E2E, evoluzione e rollback

- [ ] HEAD, base e tree della PR riletti; file Git blob-identici al riferimento della valutazione.
- [ ] 30 risposte Node effettive, 30 ricevute valide, 30 SHA corretti e ricostruibili.
- [ ] 120 punteggi 0–4 con motivazione, citazione reale e status NON_INDEPENDENT.
- [ ] 30 criticità e controesempi con id e risposta collegati.
- [ ] Quality gate dichiarato `REFUTED_PROVIDER_NULL` senza falsificare PASS.
- [ ] Ablazione 4×30 eseguita, 29/30 invariati registrati, nessun beneficio generale dichiarato.
- [ ] Test negativi di manomissione + test fisici Git + CI sulla stessa HEAD.
- [ ] Report scaricabile, Host non autoproclamato runtime, prompt progetto invariato.
- [ ] Prossimo: 90 ulteriori risposte dei bracci valutate con giudizi motivati; poi campione nascosto e provider controllato.
- [ ] Reviewer indipendente e fonte v3 originale restano EXTERNAL, non attivati dai prompt.

**Rollback:** revertire i soli commit di valutazione VSC-RE30 in ordine inverso. Nessuna migrazione dati, nuovo writer, nuova facoltà, modifica di permessi o merge automatico.

**Esito CORA:** `PASS_SCOPED` per la verificabilità del giudizio e per i test, `REFUTED_PROVIDER_NULL` per la qualità sul pilot, `NOT_ATTESTED` per sinergia utile/generalizzazione, `BLOCKED_EXTERNAL` per review esterna.