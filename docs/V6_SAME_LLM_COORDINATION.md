# CORA V6 · Stesso LLM, coordinamento cognitivo causale

**A0 · Definizione del prodotto.** iKant non deve essere un chatbot che elenca facoltà. Deve usare **un solo LLM autorizzato** come generatore e valorizzare gli owner già esistenti del core: semantica, epistemologia, pianificazione, impatto sociale, relazioni ipotetiche e osservatore. Devono influenzare istruzioni operative e, sui medesimi input, migliorare la qualità della **risposta consegnata**. Nessun secondo core, seconda memoria, nuovi Gold, autonomia, coscienza attestata o autorizzazione Host implicita.

**Benchmark finale: 3,4/4 di utilità** (media su >=100 scenari realmente nuovi), CI95 inferiore >=3,2, più **guadagno causale** medio >=0,25/4 e CI95 inferiore >0,10 rispetto al *medesimo* LLM isolato. Non peggiorare nessun gate critico di attendibilità, privacy o correttezza. La misura è un obiettivo di accettazione, **non** un risultato attuale.

## Chiarimento indispensabile: "tu"

Il modello ChatGPT che risponde in questa conversazione **non è un provider Node richiamabile con un prompt**. L'API OpenAI è un'interfaccia separata, necessita di modello, credenziali, rete e autorizzazione reali. Identità, stato, memoria e ruolo ChatGPT dell'Host non vengono importati. Il confronto sperimentale è equo *all'interno dell'API*, usando lo stesso oggetto provider e lo stesso ID modello in tutti i bracci. Il modello effettivo risolto dall'alias e la corrispondenza esatta con il modello di questa chat **non sono attestati**.

Documentazione ufficiale: https://developers.openai.com/api/reference/resources/responses/methods/create e https://developers.openai.com/api/docs/guides/text .

## Retroderivazione AND — 15 DoD

| Area | DoD | Falsificazione |
|---|---|---|
| SOURCE S01-S03 | HEAD/blob, owner preservati, un solo provider, modello e confronto fissati | SHA/contratti, configurazione fail-closed, test fonte e import reali |
| TARGET_RUNTIME R01 | Richiesta `POST https://api.openai.com/v1/responses` con model/input/instructions, store=false | Risposte HTTP simulate 401, JSON invalido, incomplete e output vuoto |
| TARGET_RUNTIME R02-R03 | Facoltà in solido: condizioni cognitive compongono direttive epistemiche, semantiche, sociali, planning, reasoning, observer; disattivarne una deve alterare la richiesta | Test positivi e negativi sul prompt realmente passato al provider, nessun testo utente elevato a istruzione privilegiata |
| TARGET_RUNTIME R04-R05 | Lo stesso oggetto provider supporta baseline diretta e quattro condizioni iKant, tutte con il medesimo modello | Cinque chiamate mock per domanda e quattro ricevute `cognitiveTurn` verificate; input/state identici a livello semantico |
| TARGET_RUNTIME R06-R08 | Errori fail-closed, report verificabili e controlli espliciti su chiamate esterne | Test autorizzazione, richiesta con max 10 casi pubblici ×5, privacy memory off, nessun CI live di default |
| EXTERNAL E01 | API credenziali/rete reali e medesimo modello verificato | **BLOCKED_EXTERNAL** nel runner corrente |
| EXTERNAL E02 | >=100 richieste nuove, rubriche 0–4, revisore non autore, doppio ordine AB/BA | **NOT_RUN**; il pilot pubblico 30 casi non è un holdout |
| EXTERNAL E03 | Utilità iKant media >=3,4/4, lower CI95 >=3,2, senza regressioni critiche | **NOT_ATTESTED** |
| EXTERNAL E04 | ΔQ relativo LLM isolato >=0,25/4, lower CI95 >0,10, costi/latency dichiarati | **NOT_ATTESTED**; differenza di output non è beneficio |

Contratto machine-readable: `contracts/v6-same-model-dod.json`; gate fail-closed: `scripts/v6-contract-check.mjs`.

## Disegno a cinque bracci (stesso modello, una sola configurazione)

1. `LLM_ONLY`: domanda originale, istruzioni generali neutre; **non invoca il core**.
2. `IKANT_ALL`: medesima domanda, stessa policy generale, più suggerimenti operativi dal core.
3. `IKANT_NO_SOCIAL`: ablation sulla facoltà sociale.
4. `IKANT_NO_PLANNING`: ablation sulla pianificazione.
5. `IKANT_NO_BOTH`: ablation con entrambe disattivate.

Le quattro esecuzioni iKant usano **lo stesso stato iniziale**, nessuna persistenza, nessun secondo writer; per domanda si varia l'ordine di esecuzione fra baseline e coordinamento. Il confronto misura contributi osservabili, non esperienza soggettiva. Non presenta una nuova richiesta "fai una checklist" come un risultato cognitivo.

**Direttive:** il compiler traduce output dalle facoltà reali in istruzioni *fisse* di comportamento (conflitto -> distinguere evidenze; più stakeholder -> bilanciare interessi; pianificazione -> milestone; semantica -> risposta diretta; relazioni -> ipotesi dichiarate; osservatore -> verifica della domanda). I dettagli non fidati dell'utente non vengono promossi in istruzioni ad alta priorità. La richiesta utente rimane testualmente identica in entrambi i bracci. La facoltà influenza il *criterio di generazione*, non inventa fatti.

## Come abilitare davvero un modello API sul computer autorizzato

Il percorso MCP `src/server.mjs` e quello EDU `src/session-chat.mjs` selezionano l'adattatore solo esplicitamente. Le variabili seguenti sono da configurare **nel sistema dell'operatore**, mai nel repository o in chat:

```text
IKANT_PROVIDER_KIND=openai-responses
OPENAI_API_KEY=<segreto nel vault locale>
IKANT_OPENAI_MODEL=<identificativo API autorizzato>
IKANT_SESSION_PROVIDER_ENABLED=1   # solo session-chat; opt-in aggiuntivo
```

Con questa configurazione `npm run mcp`, `npm run http` o `npm run session-chat` usano il provider quando il rispettivo Host/runner locale effettivamente invoca un turno. Non garantiscono invocazione automatica da ChatGPT. La scrittura durevole, l'invio di memoria e i permessi esistenti restano disabilitati fino a concessione distinta.

Per una campagna reale limitata, un **operatore che dispone di credenziali e autorizzazione** può eseguire:

```text
IKANT_EVAL_REMOTE_APPROVED=1 node scripts/v6-live-compare.mjs --limit=3 --out=v6-public-pilot.json
```

Il comando comprende **15 chiamate** al provider (3 scenari ×5 bracci) su input sintetici pubblici, salva le cinque risposte con hash e annota `NOT_REVIEWED`. La CI non esegue questo comando, non stampa credenziali e non attribuisce voti autonomi. `--limit` massimo 10, non usare dati personali.

### Proposed RAG/memory fairness extension (not an executed V6 arm)

The [public value claim](../README.md#the-value-proposition--and-its-price) distinguishes a local structural control advantage over the **same unwrapped model** from any broader claim of epistemic improvement. An additional independently preregistered comparator should provide a competent memory/RAG system with **matched source access, token/latency budgets and model identity**. This additional comparator is a future experimental proposal, **not a sixth executed arm, an observed gain or an automatic change to the original five-arm acceptance contract**. Track unsupported admissions, correctly calibrated abstentions, missed contradictory evidence, reviewer outcomes and costs; record negative cases of duplicated and forged sources. The [industrial dossier](INDUSTRIAL_ASSURANCE.md) supplies sector-specific test cases but no external sign-off.

## Metriche e prove necessarie

- **Qualità:** punteggi motivati 0–4 per pertinenza, correttezza, utilità e calibrazione, con estratti reali e reviewer separato; criterio 3,4/4 sulla *utilità*, non keyword. Concordanza AB/BA e analisi per dominio.
- **Guadagno:** differenze appaiate `Q(IKANT_ALL)-Q(LLM_ONLY)`, bootstrap per scenario, ciascun braccio valutato; controlli placebo `NO_SOCIAL`/`NO_PLANNING`/`NO_BOTH`, consumatore reale e segni del beneficio. Il controllo con stesso modello evita il confondimento del modello diverso.
- **Costo:** chiamate, tempo, token/denaro quando esposti dal provider; budget proposto rapporto <=1,35 rispetto al modello isolato. Senza telemetria token e latenza questa foglia resta aperta.
- **Governance:** privacy e retention API distinte da StateVault; store=false non certifica cancellazione di backup o ogni policy del fornitore. Chiamata reale richiede chiave e rete; Host non può inventarla.

## Checklist, rollback e scelta di slice

- [ ] Core e owner originali invariati tranne gli import e la selezione esplicita del provider.
- [ ] Test HTTP mock, negative model/key/status/injection, cinque bracci e ricevute del core sulla stessa HEAD.
- [ ] Falsificazione fisica dei guard e delle istruzioni; regressioni `npm test`, `npm run falsify`, `npm run atlas:check`.
- [ ] Report prova GitHub e SHA originali; nessun numero di API live dichiarato senza tool.
- [ ] Provider reale in runner autorizzato, ID modello realmente risolto, segreti mai pubblicati.
- [ ] >=100 casi davvero nuovi, reviewer non autore, soglia 3,4/4 e uplift causale indipendente.
- [ ] Review Host/privacy, merge/release umani.

**Rollback:** revert semantici V6 in ordine inverso, lasciando PR #10 indipendente; la configurazione legacy resta disponibile. Questo contratto non sostituisce il JSON delle 48 foglie v3 (ancora `BLOCKED_SOURCE`) né chiude i DoD di review esterna.


## Diario V3 evidence-first e limite della superiorità

Il Diario V3 mostra sei funzioni su ricevute locali, non una misura di cognizione. Un turno `--host-language` accettato produce una disposizione post-telemetria: `CREATED_SCOPED` solo con consenso e directory privata, altrimenti `DOCUMENT_NOT_CREATED` con motivo. Consegna ChatGPT nativa e guadagno sul medesimo LLM rimangono `BLOCKED_EXTERNAL` e `NOT_MEASURED` fino a studio indipendente. Contratto: `contracts/cognitive-backlog-v3-dod.json#epistemic_superiority_qualification`. Dossier subordinato: `docs/DIARIO_EPISTEMIC_SUPERIORITY.md`. Le soglie quantitative V6 sono obiettivi, non esiti già raggiunti.
