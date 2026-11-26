# CORA V5 - qualifica semantico-causale post PR9

BASE: Luke883i/iKant-EDU main@08637606e3f5db18950f407f3ca21c91b9d97b63 (merge PR9). TREE: d4ec9a5be6370910973f8b13429cc06576621667. La slice non cambia core, writer, Gold o permessi.

## DoD astratto

Sullo stesso eseguibile iKant deve rispondere utilmente a temi nuovi, integrare le facolta esistenti con un beneficio causale riconoscibile in output, conservare integrita e autorizzazioni, e permettere di falsificare le ipotesi di sinergia. L'eredita v3 di 48 foglie deve essere collegata ai byte originali e alla vera genealogia. La valutazione della qualita deve identificare autore, rubriche, versioni e controesempi: non e una review esterna.

## Retroderivazione in nove foglie AND

| ID | Risultato | Oracle e falsificatore |
|---|---|---|
| S1 | Baseline Git | Branch, commit, tree e blob letti nuovamente, CI sulla medesima HEAD |
| S2 | Preservazione esatta delle 48 foglie v3 | Verificare il JSON originale su Git autentico. Il memo utente documenta 12 nuove foglie e dichiara 36 ereditate, ma **non** contiene il JSON originale delle 36. Stato BLOCKED_SOURCE, non inventare IDs |
| R1 | Risposte nuove e utili | 30 casi in 16 domini, criteri preregistrati, output del consumer e ricevute |
| R2 | Valutazione semantica comportamentale (VSC-RE) | Leggere trascrizioni complete; 0-4 per pertinenza, correttezza, utilita, calibrazione; motivare i voti. Autore assistente: NOT_INDEPENDENT |
| R3 | Contributo causale integrato | Fattoriale 2x2 su due facolta, stesso input/state/provider, quattro output reali di cognitiveTurn |
| R4 | Sinergia utile e non additiva | I=Q(on,on)-Q(off,on)-Q(on,off)+Q(off,off), controlli negativi e costo delle facolta. Un numero non dimostra emergenza |
| R5 | Generalizzazione fuori campione | Holdout nuovi, stesso generatore, reviewer dei transcript diverso dal generatore quando disponibile: NOT_ATTESTED dalla sola CI |
| E1 | Verita esterna | Fonti ed evidenze indipendenti per fatti di frontiera. Non inferirle da digest, keyword o self-report |
| E2 | Accettazione esterna | Host, review umana, privacy e rilascio restano scelte umane; non dedurre consenso da script |

Mappatura delle cinque richieste: selezione 1 = R3; selezione 2 = S2; selezione 3 = R1 e R2; selezione 4 = R4 e R5; selezione 5 = S1 e S2. Il root richiede tutte le foglie necessarie, comprese le 48 v3 originali: una CI verde non sostituisce queste fonti.

## VSC-RE: valutazione semantica comportamentale a rubriche esplicite

Il benchmark fissa tema, input, attese verificabili, elementi vietati e criterio di revisione prima della prova. Lo script automatico restituisce soltanto un proxy lessicale e una scheda con i quattro punteggi manuali ancora null. La revisione "human-like" deve essere eseguita sul testo ricevuto, con autore e motivazione; l'assistente che ha scritto il benchmark non puo chiamarsi giudice indipendente. Un test negativo dimostra che una frase semanticamente falsa puo contenere tutte le keyword richieste.

## Fattoriale e confutazione dell'emergenza

Social e planning sono facolta gia esistenti nel core; abbatterle separatamente e insieme usa gli stessi input, lo stesso stato iniziale, lo stesso provider e il medesimo consumer. Confrontare risposta, mode, link osservati e ricevuta. Ogni differenza e un effetto software; una decisione prioritaria programmata o l'eco della domanda non costituiscono di per se beneficio emergente. Fissare criteri di utilita e benchmark holdout prima di promuovere il risultato.

Comandi: npm test ; node scripts/v5-v3-recovery.mjs ; node scripts/v5-behavioral-eval.mjs --out=behavior.json ; node scripts/v5-causal-factorial.mjs --out=causal.json.

L'assenza del file di source originale v3 resta un blocco. Non introdurre false 36 foglie v2, nuovi writer, nuove Gold, implementazioni di coscienza, dati personali reali, o 100000 repliche di un corpus piccolo presentate come giudizi nuovi. Rollback: revertire i nuovi commit in ordine inverso; nessuna migrazione di dati o nuova autorita.
