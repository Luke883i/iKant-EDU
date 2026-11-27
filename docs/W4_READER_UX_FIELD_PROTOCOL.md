# W4 — Studio preregistrato per la leggibilità di OneShell

**Obiettivo di prodotto:** ridurre il tempo necessario a capire risposta, origine, limite e prossimo passo, senza perdere la prova. Questa proposta non prova che la UI sia installata in ChatGPT.

## Condizioni e metodi

- Una sola sorgente: stessa SHA del repository e identici turni verificati. Due viste: `projectOneShellVisual(...).markdown_fallback_utf8` (baseline) e `renderOneShellReaderHtml(...)` (candidata). Non usare risposte LLM diverse fra gruppi.
- Campione esterno **almeno 24 partecipanti**, almeno 12 non tecnici, metà su schermo mobile 320–390 px e metà desktop; randomizzare ordine AB/BA con bilanciamento di competenza ed età senza raccogliere segreti o dati sanitari.
- Prima di mostrare la prova, richiedere a ogni partecipante quattro compiti: indicare **chi** ha risposto, individuare la **risposta esatta**, dichiarare **quale limite** resta, aprire e indicare il **digest completo della prova**. Include due turni verificati e due `HOST_METHOD_ONLY` (negativo); nessuna risposta in A per i secondi.
- Registra secondi per compito, correttezza, apertura dei dettagli tramite tastiera, confusione fra Host e software, errori critici (A assente interpretata come presente; digest trattato come prova di verità).
- **Gate UX esterno (AND):** riduzione almeno **25% della mediana dei tempi per risposta + limite** nei confronti appaiati; correttezza **non inferiore alla baseline** e almeno 95% complessivo; **zero** errori critici di fonte; tutti i dettagli di B e PROVA raggiungibili da tastiera e lettore schermo, su mobile e desktop. Assenza di utenti indipendenti => `BLOCKED_EXTERNAL`, non PASS.
- Controllo interno automatizzato separato: browser reale con viewport 320/1280, sezioni A visibile e inalterata, B/PROVA interamente accessibili tramite `<details>`, assenza overflow orizzontale, escaping XSS, zero richieste esterne; le prove browser non sono sostituti della comprensione umana.

## Rollback e confini

La funzione HTML è opzionale, si applica esclusivamente a una proiezione runtime già validata, e non sostituisce `src/oneshell.mjs` o `project/PROMPT.md`. Non modifica la ricevuta, le sei regioni, i confini Host/MCP/Node o `StateVault`. Il formato machine-readable e il Markdown compatibile rimangono invariati. Rimuovere la funzione e il demo in caso di regressione; niente merge, deployment, installazione di ChatGPT Project Source o consenso impliciti.
