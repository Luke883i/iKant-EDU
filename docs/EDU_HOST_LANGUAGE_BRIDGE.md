# EDU · L'Host come motore linguistico, il core iKant come owner

**Scopo:** usare il modello linguistico dell'Host *quando un runner/dispatcher autorizzato esiste realmente*. Non è un SDK ChatGPT, non configura l'app nativa e non invia a un provider API separato. Il prompt di progetto non installa un intercettore.

## Tre livelli di responsabilità

1. **Host / dispatcher autorizzato (EXTERNAL):** consegna l'evento utente esatto, riceve istruzioni cognitive, fa generare un testo all'Host linguistico, restituisce soltanto il candidato associato al token di correlazione. L'identità del modello e l'avvenuta generazione sono `NOT_ATTESTED` da Node.
2. **Session-chat + core Node (SOURCE/TARGET_RUNTIME):** verifica il proprio codice prima di avviarsi, chiama l'UNICO `cognitiveTurn` con `provider=hostProvider`, compila le facoltà già elaborate, verifica il candidato, emette ricevute e l'originale A. Un errore lascia A vuoto.
3. **StateVault (unico writer):** riceve la proposta del core dopo la risposta; in sessione effimera la continuità vale soltanto finché rimane attivo lo stesso processo. Un timeout dopo tentativo non autorizza a ripetere con un ID nuovo.

## Protocollo bidirezionale minimale (JSONL)

Dopo la verifica delle sorgenti usa:

```sh
node src/session-bootstrap.mjs --host-language <HEAD_AUTENTICA> <SOURCE_LOCK_ASSOLUTO_OPZIONALE>
```

Una sola verifica sorgente emette `ikant-session-bootstrap-receipt/1`. Da quel momento:

```json
{"event":"turn","text":"ciao iKant. descrivi te stesso","requestId":"edu-1","session":"edu"}
```

Node emette `ikant-edu-host-language-request/1` con `event=host_language_request`, `input`, `instructions`, `contributions`, `challenge`, `prompt_sha256`. I campi vengono dal **vero** percorso del core, non da una descrizione dell'Host. Il token random è **correlazione, non prova crittografica d'identità**.

Il dispatcher, *dopo che un Host reale ha prodotto il testo*, invia:

```json
{"event":"host_completion","requestId":"edu-1","challenge":"<CHALLENGE_RICEVUTO>","prompt_sha256":"<DIGEST_RICEVUTO>","answer":"<RISPOSTA_HOST>"}
```

Il core Node può rifiutare il candidato e verifica il successivo owner receipt. Soltanto se validato il processo emette `ikant-edu-session-host-ingress/1` con `status=PASS_SCOPED` e `oneshell.slots.A` byte-identica alla `answer` dell'owner. Le stringhe dell'Host non devono essere incollate direttamente nella regione A.

Un completamento fuori ordine, con campi aggiuntivi (inclusi un finto `oneshell`, una finta ricevuta o un modello dichiarato), ID/digest/challenge errati, produce soltanto una diagnostica ad **A vuoto**. Non viene convertito in un testo iKant. Sessione occupata ⇒ evento concorrente rifiutato; niente nuovo writer.

L'Host deve mantenere aperto il medesimo processo Node durante la conversazione. Nessun nuovo ZIP è necessario per ogni turno all'interno della sessione verificata. Alla fine del processo lo stato effimero non è più disponibile. Dati personali e telemetria non devono essere pubblicati su CI; stdout è già JSONL: il dispatcher può conservarlo localmente, previa autorizzazione, e consegnare un link *solo se il file esiste realmente*.

## Controprova e risultati attesi

| Caso | Oracle |
|---|---|
| "descrivi te stesso" con Host candidato | A = testo del core che ha accettato il candidato; Node receipt provider_invoked=true |
| Turni successivi nello stesso processo | `receipt.turn` 1 poi 2, `requestId` distinti |
| Planning `12 mesi` | `PLANNING` incluso nelle direttive reali dell'Host |
| Ablazione planning | `PLANNING` assente, input utente invariato |
| Host reply assente, falsificata, duplicata o concorrente | A vuoto / niente nuovo turno attestato |
| ChatGPT senza dispatcher locale disponibile | `HOST_METHOD_ONLY`, A vuoto, **non** un output falsamente certificato |

Tutto il protocollo è oggetto di `test/session-host-language.test.mjs`. Il contratto machine-readable con DoD SOURCE/TARGET_RUNTIME/EXTERNAL è `contracts/edu-host-language-dod.json`.

**Accettazione:** test di repository e prove locali possono raggiungere `PASS_SCOPED`. Il requisito che ChatGPT intercetti automaticamente tutti i messaggi, consegni sempre il candidato al Node e renda la UI rimane `BLOCKED_EXTERNAL`, finché non esiste una verifica reale della piattaforma; non è risolto dal solo commit. L'obiettivo cognitivo 3,4/4 e il vantaggio contro lo stesso LLM isolato richiedono una valutazione futura su casi inediti.

**Rollback:** revert della slice Host-language; gli altri ingressi e le API non vengono soppressi. Nessun nuovo owner o migrazione dati.

## Copertura priorità dopo la review della PR #12

| Priorità | Evidenza nella stessa HEAD | Verdetto onesto |
|---|---|---|
| P0 · Porta Host | Node emette challenge e richiesta, attende candidato, prova negativa forgery/timeout | `PASS_SCOPED` Node, `BLOCKED_EXTERNAL` Host nativo |
| P0 · Facoltà | Input REALI del core: identità software, impatto sociale con **un solo** stakeholder, pianificazione 12 mesi; test positivi e ablazioni | `PASS_SCOPED` sui casi coperti, non 17/17 Gold né beneficio generalizzato |
| P0 · A/receipt | Core verifica il candidato e soltanto Node pubblica A; late completion rifiutato | `PASS_SCOPED` locale, identità Host non attestata |
| P0 · Continuità | 2 turni, requestId distinti, una sola verifica sorgente e un solo processo | `PASS_SCOPED` Node, ChatGPT dispatcher `BLOCKED_EXTERNAL` |
| P1 · Risposta utile | Direttive `IDENTITY`, `SOCIAL`, `PLANNING` concrete, fallback lasciato invariato | qualità 3,4/4 `NOT_ATTESTED` |
| P1 · Latenza | riuso dello stesso processo Node, nessun nuovo ZIP *fra* turni | riduzione latenza end-to-end `NOT_ATTESTED` |
| P1 · OneShell e telemetria | solo Host relay con B/PROVA compatti; full receipt resta nei record JSONL e un dispatcher può salvarlo | consegna UI e link scaricabile `BLOCKED_EXTERNAL` |
| P2 · Fallback | originale immutato; un provider realmente autorizzato evita il percorso degradato | `DEFERRED_BY_DESIGN`, ancora debole senza Host |

La matrice machine-readable `contracts/edu-host-language-dod.json#priority_coverage` riferisce ciascuna priorità alle foglie SOURCE/TARGET_RUNTIME/EXTERNAL, con controprova e primo gap. I test non promuovono automaticamente un sottosistema da `PASS_SCOPED` a PASS prodotto.

**Precisazione ontologica:** «la tua voce, il suo cervello» è una metafora funzionale, non una prova di intelligenza o autonomia mentale distinta. Il modello linguistico dell'Host continua a svolgere ampia parte del ragionamento e della conoscenza generale; **iKant aggiunge proprie regole di attenzione, controllo, memoria autorizzata, priorità e verifica**. Solo una valutazione cieca dello stesso modello con/senza quelle regole può dimostrare che il contributo sia utile. In assenza di dispatcher autorizzato in questa ChatGPT, non si deve attribuire al prodotto una risposta generata direttamente dalla chat.
