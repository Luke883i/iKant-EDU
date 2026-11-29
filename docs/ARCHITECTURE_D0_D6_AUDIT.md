# Audit D0–D6 di iKant-EDU — come leggerlo

Questa PR è **draft**. Il suo obiettivo non è ridurre file a caso, ma conoscere cosa esiste, chi lo usa e quali alternative mantengono il comportamento corretto.

## Il censimento si aggiorna da solo?

**I rapporti sì, il commit della ricevuta no.** A ogni push o PR, la CI rigenera l'inventario e la rete di dipendenze sullo SHA effettivo, pubblica gli artefatti temporanei e segnala i cambiamenti. Se il file versionato `contracts/architecture-census-receipt.json` è vecchio, il controllo **fallisce**. Per aggiornarlo in un commit revisionabile: `npm run architecture:sync`, poi `npm run architecture:check`, test e review. Non esiste un bot autorizzato a modificare automaticamente `main` o a fare merge. La CI non deve auto-risolvere il drift.

## DoD astratta

Per ogni oggetto e interfaccia del repository Git fissato, dimostrare origine, nome pubblico, responsabilità e consumer conosciuti. Identificare i caricamenti dinamici realmente osservati, separandoli dai percorsi non esercitati e dagli utilizzatori esterni non attestati. Dimostrare che una modifica mantiene i comportamenti richiesti mediante test e controesempi; dichiararla minima **solo rispetto a un insieme finito e dichiarato di alternative ammissibili**. Non promuovere prove locali a verità universale.

**DoD globale = D0 AND D1 AND D2 AND D3 AND D4 AND D5 AND D6**, ognuna con prova SOURCE, TARGET_RUNTIME ed EXTERNAL quando necessaria.

| DoD | Cosa controlliamo davvero | Cosa resta aperto |
| --- | --- | --- |
| D0 | Tutti i file tracciati, blob SHA e ricevuta ricalcolata | Provenienza esterna e decisione di integrazione |
| D1 | Export ESM del core e nomi registrati | Completezza di tutti i simboli privati e ABI fuori repo |
| D2 | Import statici, scansione dinamica, traccia vera del bootstrap, ingressi dichiarati | Import non esercitati, client privati/offline e consumer esterni |
| D3 | Oracoli indipendenti e falsificazioni fisiche | Revisione esterna della sufficienza dei test |
| D4 | Parità HTTP tra versione iniziale e modificata | Compatibilità con client esterni reali |
| D5 | Quattro implementazioni reali (originale, prenotazione slot, controllo assente, rifiuto totale) con requisiti identici | Altre alternative progettuali e minimo globale |
| D6 | Slot prenotato prima del verificatore; secondo accesso respinto quando saturo | Capacità e sicurezza del deployment reale |

## Consumer dinamici ed esterni

`scripts/architecture-consumer-evidence.mjs` conta **candidati lessicali**, distinguendo import con stringhe letterali da quelli calcolati. `test/architecture-runtime-trace.test.mjs` attraversa realmente l'import dinamico `session-bootstrap → session-chat` e salva gli archi osservati. Una traccia finita **non** prova che tutti i chiamanti possibili siano stati esercitati.

`contracts/architecture-consumer-boundaries.json` contiene gli ingressi locali Project/MCP/Render e i riferimenti trovati in altri repository GitHub. I match di nomi non sono prova di consumo dell'API. Ricerca pubblica non significa accesso a client privati, copie offline o installazioni ChatGPT reali.

## Alternative e falsificazione

`contracts/architecture-finite-frontier.json` dichiara esattamente quattro alternative per il **solo limite di concorrenza pre-autenticazione M2**. I test eseguono lo stesso protocollo su quattro implementazioni, incluse due mutazioni fisiche temporanee. La candidata in PR deve consentire richieste valide, respingere la seconda quando `maxInFlight=1` e mantenere le negazioni delle credenziali non valide. Anche se fosse l'unica ammissibile tra le quattro, **non** è il minimo universale di iKant-EDU.

## Comandi riproducibili

```bash
npm run architecture:sync
npm run architecture:check
npm run architecture:observe
node scripts/architecture-consumer-evidence.mjs
node scripts/architecture-dod-gate.mjs
npm test
npm run falsify
```

Le tre pipeline GitHub devono risultare verdi **sullo stesso SHA**. Firme, review, deploy, consumatori esterni, consenso ChatGPT e merge richiedono prove e decisioni separate.

**Rollback:** Git revert dei commit della PR. Nessuna migrazione o cancellazione StateVault; nessuna autorità di rilascio conferita dai rapporti.

## Consumer esterni: il NEXT è ora verificabile, non automaticamente accettato

Il registro `contracts/architecture-external-consumer-intake.json` identifica **cinque responsabilità esterne**:
Project con runner autorizzato, client MCP autenticato, servizio Render, client delle interfacce legacy e amministratore GitHub dei controlli CI.
Per ciascuna è indicato un responsabile per ruolo, un test positivo, un test negativo, il tipo di ricevuta e la domanda da porre al proprietario effettivo.
`scripts/architecture-external-consumer-intake.mjs` produce una richiesta ancorata allo SHA del checkout.
I dati inseriti da terzi sono **affermazioni da verificare**, non firme né approvazioni del servizio: l'assenza di una prova indipendente mantiene `BLOCKED_EXTERNAL`.
Mutazioni fisiche della copia del contratto tentano di promuovere un owner non verificato a `PASS`: i test devono respingerle.

## Nomi umani per la CI/CD: cinque workflow, nessuna rinomina rischiosa

Il registro `contracts/architecture-workflow-language.json` propone nomi di **business/capacità** al posto di identificativi legati alle fasi, senza modificare le identità attuali dei check. La scansione `scripts/architecture-workflow-language.mjs` si aggiorna su ogni push, enumera tutti i workflow Git, i job, i loro step, i codici di fase e le citazioni lessicali dei file. Una citazione non è automaticamente un consumer di runtime.

| Percorso tecnico attuale | Nuovo nome proposto | Cosa verifica per una persona |
| --- | --- | --- |
| `.github/workflows/ci.yml` | `software-quality-and-security.yml` | Qualità e sicurezza del software |
| `.github/workflows/k1-provenance.yml` | `source-integrity-and-release-evidence.yml` | Origine, integrità e tracciabilità del software |
| `.github/workflows/k3-s0-operator-probe.yml` | `sealed-service-availability.yml` | Disponibilità di un servizio chiuso, su richiesta dell'operatore |
| `.github/workflows/session-handoff.yml` | `verified-chat-session-package.yml` | Preparazione di un pacchetto verificato per la chat |
| `.github/workflows/architecture-census-prepr.yml` | `architecture-inventory-and-consumers.yml` | Inventario delle componenti e di chi le usa |

La proposta include anche un nuovo **titolo umano per ogni job** e una mappatura lessicale di tutte le etichette degli step contenenti sigle evolutive. Il registro è completo solo rispetto ai file workflow tracciati nella HEAD corrente. Il verificatore respinge workflow non registrati, job omessi, nomi ancora legati alle fasi, destinazioni duplicate e false approvazioni esterne.

**Non rinominare oggi i file e gli ID dei job**: workflow dispatch, required checks, job `needs`, riferimenti in test/documentazione e client privati potrebbero dipenderne. Prima occorrono il readback delle regole GitHub, il censimento di ogni consumer e la decisione umana. Cambiare il solo nome visualizzato può modificare un check richiesto: anch'esso deve essere approvato.

Esecuzione riproducibile:

```bash
node --test test/architecture-workflow-language.test.mjs test/architecture-external-consumer-intake.test.mjs
node scripts/architecture-workflow-language.mjs
node scripts/architecture-external-consumer-intake.mjs
```

Il workflow `architecture-census-prepr` pubblica automaticamente un artefatto `architecture-governance-<HEAD>` con la mappatura aggiornata e le richieste ai proprietari, **senza auto-merge né auto-approvazione**.
