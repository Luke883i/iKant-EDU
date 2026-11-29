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
