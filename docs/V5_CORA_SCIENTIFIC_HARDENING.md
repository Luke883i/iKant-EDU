# CORA V5H - Hardening scientifico semantico e causale (PR10)

BASE: main@08637606e3f5db18950f407f3ca21c91b9d97b63, tree d4ec9a5be6370910973f8b13429cc06576621667. Intake PR10 fc63e2746cbf2999576cfed3838a5d2a54e9813e. Il lavoro non muta core, StateVault, 17 Gold o autorizzazioni.

## DoD astratto

iKant deve rispondere utilmente su temi nuovi e ammissibili e mostrare un **vantaggio causale sul testo consegnato** rispetto a facolta' disattivate, conservando fondatezza, sicurezza e provenienza. Ogni giudizio deve registrare autore, versione, criteri preregistrati, prove testuali, bias, incertezza e controesempi. Il JSON completo delle 48 foglie v3 deve corrispondere a sorgente Git autentica; la descrizione delle 12 nuove foglie NON sostituisce le 36 mancanti. Le differenze fattoriali NON dimostrano coscienza o emergenza informativa.

## AND-DoD retrogradi (14 foglie)

SOURCE S1: Git pin HEAD/tree/blob. S2: crosswalk 12 v3 -> 26 v4 (TRACE_ONLY; 36 sconosciute). S3: core/writer/Gold invarianti.
TARGET R1: review di trascrizioni ancorata a SHA e quattro metriche; R2: controllo ordine e coerenza del giudice; R3: nessuna autocertificazione keyword; R4: consumer reale in 4 ablazioni stesso input/state/provider; R5: bootstrap per scenari indipendenti, mai parafrasi correlate; R6: beneficio utile, placebo, holdout fuori corpus; R7: report e lacune accessibili in CI.
EXTERNAL E1: 48 foglie originali; E2: reviewer distinto/calibrazione; E3: generalizzazione su casi inediti; E4: Host/privacy/owner/release.

Le cinque selezioni precedenti si ricompongono in S1-S2 (fonte v3), R1-R3 (valutazione comportamentale motivata) e R4-R6 (causalita', non additivita', generalizzazione). La rete e' un AND: nessun risultato locale puo' soddisfare E1..E4.

## Metriche e oracoli

- VSC-RE: quattro assi 0-4, pertinenza, correttezza, utilita', calibrazione. Ogni asse con motivazione di almeno 18 caratteri ed estratto letterale della risposta, hash SHA-256 e stessa HEAD. Il giudice assistente viene marcato SAME_AUTHOR e NON_INDEPENDENT. Richiesti 30 casi per un pilot. Il software non assegna voti autonomamente.
- Affidabilita': confronto di giudizi in ordine AB e BA, conteggio violazioni/consistenza. Affidabilita' non e' validita'. Verificare bias su lunghezza, ordine criteri e autopreferenza con campione di calibrazione separato.
- Fattoriale: G=Q(ALL_ON)-Q(BOTH_OFF); I=Q(ALL_ON)-Q(A_OFF)-Q(B_OFF)+Q(BOTH_OFF). Stesso core, stato iniziale, provider, budged dichiarato e quattro ricevute. Q da giudizi motivati sulle risposte, non dalle keyword. Bootstrap di almeno 1000 repliche sullo **scenario**; 30 scenari annotati minimi. Soglie candidate: CI95 inferiore(G)>0.05, CI95 inferiore(I)>0, controllo placebo senza effetto, nessuna regressione di permessi/risorse. Queste soglie sono ipotesi sperimentali, non performance provate.
- Generalizzazione: >=100 scenari realmente non esposti, non meri sinonimi del corpus pubblico; provider fissato; reviewer esterno quando disponibile. Preservare l'identita' del generatore, controllare sorgenti, spesa e limiti.
- Provenienza: contratto v3 utente SHA256 289febadf3df076a4cf629a4b2983319b313c73c783634a212ee2e65bb433da3; descrive 12 aggiunte e 36 ereditate, ma non contiene i 36 JSON. Confronto 48/48 resta BLOCKED_SOURCE. Controllo di 12 mapping con V4 e 26 ID, senza promozione a identita' contrattuale.

## Falsificazioni obbligatorie

1. Risposta falsa contenente tutte le parole attese: **proxy PASS, qualita' NON PROVATA**.
2. Review con SHA errata, citazione non presente, testo troppo corto o autorita' indipendente inventata: FAIL.
3. Fattoriale privo di un braccio, punteggio manomesso, stato iniziale diverso, hash risposta falso: FAIL.
4. Pseudoreplicazione di uno scenario: bootstrap respinge ID duplicati. Placebo e provider costante non attestano emergenza.
5. Candidato JSON autocertificato 48/48 non dimostra la fonte v3. Link v3/v4 TRACE_ONLY.
6. Prompt di progetto e CI non producono un Hook ChatGPT nativo, un autore esperto esterno, una firma o un consenso umano.

## Matrice file / prodotto / software / repository / Host

| Elemento | Intervento | Motivo |
|---|---|---|
| Utente/risposta | Valutare testo realmente emesso, utilita' e calibrazione | Non dedurre qualita' da keyword |
| src/core.mjs, src/faculties.mjs | RIUSARE invariati | Ablazioni e consumer esistono; non nuova facolta' |
| src/store.mjs, src/server.mjs, src/session-chat.mjs | RIUSARE invariati | Un writer; permessi e trasporti separati |
| ontology.json | PRESERVARE | 17 Gold; nessuna nuova autorita' |
| contratti v3/v4/v5h | Crosswalk e DoD, non inventare il JSON | Provenienza storica e foglie AND |
| scripts/v5-behavioral-eval.mjs | Solo diagnostica e trascrizioni | Nessuna self-certification |
| scripts/v5-review-ledger.mjs | Voti motivati e anti-bias | Giudice dichiarato |
| scripts/v5-causal-factorial.mjs | Costo provider, input-state digest e tutte 30 domande pubbliche | Audit degli interventi |
| scripts/v5-causal-qualification.mjs | Bootstrap paired e anti-fake-utility | Separare interazione da beneficio utile |
| test/v5*.test.mjs | Positivi, negativi, neutral survivors | Meccanica falsificabile |
| .github/workflows/ci.yml | Suite + report audit nel medesimo SHA | Evidenza GitHub-native |
| README.md + docs | Indice, metriche e limiti | Tracciabilita' per l'umano |
| project/PROMPT.md | OneShell A solo Node; report solo PROVA/EDGE; non dichiarare reviewer indipendente | Coerenza Host/Repo |
| Host/reviewer umano | ESTERNO, non simulato | Ultimi oracoli EXTERNAL |

## Letteratura di frontiera e limiti

- Bommasani et al. HELM 2023, multidimensionalita' e trasparenza: https://pubmed.ncbi.nlm.nih.gov/37230490/
- Shi et al. 2025, bias di posizione nei giudici: https://aclanthology.org/2025.ijcnlp-long.18/
- Xu et al. EMNLP 2026, bias ordine rubriche: https://aclanthology.org/2026.findings-emnlp.1444/
- Nadas, Artificial Intelligence Review 2026, limiti di LLM-as-judge: https://doi.org/10.1007/s10462-026-11652-0
- Mediano et al. 2022, decomposizione informativa della causal emergence: https://pmc.ncbi.nlm.nih.gov/articles/PMC9125226/
- Luppi et al. Trends Cog Sci 2024, sinergia e ridondanza: https://pubmed.ncbi.nlm.nih.gov/38199949/
- Guidelines empirical studies involving LLMs, 2026, validita' di costrutto e contaminazione: https://link.springer.com/article/10.1007/s10664-026-10922-3

Queste fonti ispirano gli oracoli, NON forniscono evidenza diretta su iKant. L'interazione I e' una differenza fattoriale, non una stima PID o un test fenomenologico.

## Checklist

- [ ] HEAD/tree, blob e runner GitHub verificati sulla stessa versione
- [ ] 12/12 v3 reali documentate; 36 restano BLOCKED_SOURCE finche' manca JSON originale
- [ ] 30/30 risposte effettive con receipt e transcript SHA
- [ ] 30/30 valutazioni motivate non-indipendenti con estratto reale, no keyword-self-PASS
- [ ] Esperimento 2x2 con quattro bracci, stato/provider/costo tracciati, falsificatori
- [ ] 100 casi veramente nuovi, esperto esterno, placebo e bootstrap senza pseudo-replica
- [ ] CI suite e falsification, reports scaricabili da run corretta
- [ ] Prompt canonico aggiornato, **non** installato automaticamente nel progetto ChatGPT
- [ ] User export e consenso: scope e autorizzazioni restano esterni
- [ ] Nessun secondo core, writer, Gold, schema DB, merge o deployment automatico

Rollback: revert dei nuovi commit V5H in ordine inverso; nessuna migrazione di stato. PASS_SCOPED per la sola infrastruttura verificata, BLOCKED_SOURCE per 48 v3, NOT_ATTESTED per qualita generale e sinergia utile, BLOCKED_EXTERNAL per review/Host.
