# K2.2 · Precommit della previsione e riscontro successivo

[Roadmap canonica](ROADMAP.md) · [Contratto DoD analizzabile](../contracts/k2-precommit-dod.json)

## DoD astratto finale

iKant derives a claim-specific provisional forecast from its available attributable evidence and seals it in scoped, monotonic state before a separately observed result is admitted; later evidence can be compared but cannot retroactively change the forecast, silently promote a caller fixture into world truth, or change the claim itself without another explicitly verified later work item.

## DoD ingegneristico globale (AND)

The exact SOURCE owned by the existing core, StateVault, ontology and canonical roadmap must AND demonstrate a versioned, immutable-in-operation precommit contract bound to claim, source-family basis and state sequence; TARGET_RUNTIME must independently demonstrate positive and negative exact-head tests of timestamp ordering, provenance, claim and scope isolation, replay, withdrawal, stored SHA integrity, boundedness, single-writer persistence, rollback and physical source lesions; EXTERNAL must separately demonstrate real independent outcome issuer, trustworthy timestamps, consent and privacy/security review. No local fixture, self digest or green CI may satisfy external AND branches.

**SOURCE ∧ TARGET_RUNTIME ∧ EXTERNAL** è il requisito globale. La presente PR può dimostrare esclusivamente SOURCE e TARGET_RUNTIME, se la CI della stessa SHA è effettivamente verde. Non finge autorità o autenticità dell'issuer: EXTERNAL rimane BLOCKED_EXTERNAL.

## Derivazione retrograda: cinque DoD intermedi

- **K22.I1** (Existing core and canonical lineage contract): K22.L1 AND K22.L2. Positivo: One sealed claim and source-bound predicted YES or NO produced before any result. Negativo: A caller-supplied verdict or rewritten prediction stands in for a precommit.
- **K22.I2** (Existing StateVault single transactional writer): K22.L3 AND K22.L6. Positivo: Cross-turn sequence and timestamp order enforced without prior-turn golden drift; journal readback survives. Negativo: After-the-fact precommit, duplicate receipt or rejected state persisted.
- **K22.I3** (Core outcome reconciliation and claim status): K22.L4 AND K22.L5. Positivo: Only later attributable fixture changes comparison status; seal and claim remain unchanged. Negativo: Foreign claim/tenant, forged source, circular source or world-truth status admitted.
- **K22.I4** (Native target runner and independently specified physical lesions): K22.L7. Positivo: Every named source lesion is killed by a separately green test oracle at identical HEAD. Negativo: An anchor, baseline or mutant is invalid, timed out, or survives.
- **K22.I5** (Existing AUDIT4+roadmap owner and external authority): K22.L5 AND K22.L8. Positivo: Original 42 DoD owner graph and K1/K2 global external blockers preserved, no second writer/Gold. Negativo: R10, R16 or R23 global acceptance inferred from a caller fixture or source digest.

## Otto foglie locali e oracoli nominati

- **K22.L1** — src/core.mjs#precommitClaimForecast. Oracolo `K22 RED 01`. Controesempio: Core forecast function missing or alternate source writer created.
- **K22.L2** — src/core.mjs#precommitClaimForecast and claimed basis. Oracolo `K22 02`. Controesempio: Caller chooses prediction or semantic claim lacks bound source state.
- **K22.L3** — src/core.mjs#validateState and immutable SHA seal. Oracolo `K22 05`. Controesempio: Tampered forecast or local outcome receipt validates.
- **K22.L4** — src/core.mjs#reconcileClaimOutcome scoped. Oracolo `K22 03`. Controesempio: Disagreement rewrites past forecast or raises world confidence.
- **K22.L5** — src/core.mjs#reconcileClaimOutcome trust and claim gates. Oracolo `K22 07`. Controesempio: Circular fixture or unauthorized source impersonates independent observation.
- **K22.L6** — src/store.mjs#StateVault and seq. Oracolo `K22 09`. Controesempio: Cross-scope or failed transaction persists, or an outcome precedes precommit.
- **K22.L7** — scripts/k2-precommit-mutants.mjs source mutations. Oracolo `K22 06`. Controesempio: No target-owned named oracle detects a physical precommit/order lesion.
- **K22.L8** — contracts/canonical-roadmap.json and AUDIT4 owner crosswalk. Oracolo `K22 12`. Controesempio: Post-revocation outcome accepted, or external X08 replaced by local fixture.

## Esperimento esplicitamente limitato

1. Una claim esistente è accompagnata da fonti attribuite; il core costruisce da queste un'aspettativa YES/NO/UNDETERMINED. Non è una previsione scientifica delle future condizioni del mondo.
2. `precommitClaimForecast` registra id, hash della claim, identità famiglia, momento dichiarato, scadenza e `commitSeq`, con sigillo SHA-256. Questa è una registrazione locale reversibile, non una firma terza.
3. `reconcileClaimOutcome` accetta solo *dopo* il sigillo una fixture documentale con corpo hashato e un esito dichiarato YES/NO, rifiutando esiti anteriori, ripetizioni, fonti circolari, ritirate o riferite a un altro soggetto.
4. La revisione `AGREES_AS_REPORTED` o `DISAGREES_AS_REPORTED` si riferisce **solo** al resoconto attribuito al chiamante. Non incrementa la probabilità, non riscrive la claim, non pubblica verità. La fase K2.DELTA è separata.
5. `StateVault` resta l'unico writer; ogni rifiuto è atomico. Il registro compare solo quando usato, per preservare gli hash dei vecchi stati e i golden.

**R09**: prova scoped di sequenza e sigillo. **R10**: attestazione esterna autentica non ancora provata. **R16**: comprensione semantica multilingue non assorbita dal mero confronto di etichette. **R23**: stato della claim volutamente distinto dall'ammissione software. **X08**: audit indipendente sicurezza/privacy ancora deferred.

Le date sono esplicitamente fornite dall'operatore locale: l'ordinamento testato non dimostra ora temporale indipendente. Una fixture può rappresentare un evento falso. Nessuna valutazione esterna, MCP live o ChatGPT nativo è asserita.

## Test, falsificazioni, rollback

`npm test`, `npm run falsify`, `node scripts/forecast-commitment-check.mjs` e `node scripts/k2-precommit-mutants.mjs` devono passare sulla stessa HEAD nei runner target-native. Le mutazioni devono essere applicate a veri byte sorgente, con preimmagine GREEN e controesempio RED. Sull'assenza di runner si dichiara NOT_RUN. Il rollback è il revert della PR, senza migrazione SQLite, nuovo Gold o chiamate esterne.

### Ulteriore falsificatore di dipendenza

Se una previsione è stata sigillata sulla base di due famiglie di evidenza, la successiva eliminazione di una memoria che ne sosteneva una deve **bloccare la riconciliazione della previsione originale**, anche quando un'altra fonte rimane presente. Un mutante fisico che sostituisce la verifica di tutte le famiglie con un semplice controllo della famiglia superstite è respinto dal test K22 17. Questo non cancella arbitrariamente la seconda fonte e non crea un nuovo writer.
