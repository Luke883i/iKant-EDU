# K2.1 · Famiglie di fonte, revoca, freschezza

> Questa è una slice subordinata alla [roadmap unica K0–K5](ROADMAP.md), non una nuova roadmap.

## DoD astratto

For a consent-scoped iKant state, aliases of the same attributable document cannot create fictitious independent supports; revoking a source family invalidates just its dependent claims, retains unrelated support and blocks resurrection; expired evidence triggers a real request for fresh evidence, without asserting externally authenticated world truth.

## DoD ingegneristico globale (AND)

SOURCE exact Git lineage and one retained canonical DoD mapping AND TARGET_RUNTIME independently run native positive and negative oracles for identity, grouping, revocation, expiration, predecision consumer, single StateVault writer and physical source mutations AND EXTERNAL independent OAuth issuer/original source authenticity/security privacy human review. A source receipt or local test cannot replace missing EXTERNAL evidence; global K2 remains BLOCKED_EXTERNAL.

## Derivazione retrograda

**K21.I1 — g_evidence and addEvidence identity**

Dipende da: K21.L1 ∧ K21.L2 ∧ K21.L3. Positivo: Aliased documents bind one caller-attributed family key; source ID reuse is immutable. Falsificatore: Two aliases gain two family votes, source ID rebind, or a missing family consumer.

**K21.I2 — g_revision and existing StateVault**

Dipende da: K21.L4 ∧ K21.L7. Positivo: Selective revocation, tombstone and other-family survival within exact principal/session. Falsificatore: A revoked alias returns, an unrelated sibling vanishes or a failed write persists.

**K21.I3 — x_temporal freshness and existing core choice**

Dipende da: K21.L5 ∧ K21.L6. Positivo: Expired attributed source loses current credit and changes the next predecision priority. Falsificatore: Expired source gains votes, invalid dates pass or the fresh-source need is disabled.

**K21.I4 — Native target runner, physical source falsifier**

Dipende da: K21.L8. Positivo: Named negative tests reject physical behavior lesions after a passing positive preimage. Falsificatore: Surviving or malformed mutant, non-running target oracle or unpinned source.

**K21.I5 — Canonical K0–K5 and AUDIT4 source authority**

Dipende da: K21.L6 ∧ K21.L8. Positivo: All scope, verification and signature boundaries remain explicit and reviewable. Falsificatore: Caller attributed digest silently promoted to issuer authentication or approval.

## Foglie locali

- **K21.L1**: src/core.mjs#retractSourceFamily and sourceFamilySummary. Test: `K21 RED 01`; controesempio: No dedicated existing-core consumer or second writer introduced.
- **K21.L2**: src/core.mjs#sourceFamilySummary and cognitiveTurn. Test: `K21 02 SOURCE FAMILY`; controesempio: Aliases sharing a fingerprint produce two independent family credits.
- **K21.L3**: src/core.mjs#addEvidence and validateState. Test: `K21 03 FAMILY IDENTITY`; controesempio: Same source ID changes immutable family or malformed fingerprint accepted.
- **K21.L4**: src/core.mjs#retractSourceFamily scoped. Test: `K21 04 selective retract`; controesempio: Revocation deletes unrelated support or later alias bypasses tombstone.
- **K21.L5**: src/core.mjs#assessFreshness and integration. Test: `K21 05 freshness`; controesempio: Expired content remains current or recheck is not consumed.
- **K21.L6**: src/core.mjs#validateState and sourceFamilySummary. Test: `K21 06 fail closed`; controesempio: Forged family key or expiry accepted and external authority overclaimed.
- **K21.L7**: src/store.mjs#StateVault single writer. Test: `K21 09 StateVault`; controesempio: Revocation leaks scopes or an invalid mutation persists.
- **K21.L8**: scripts/k2-lineage-mutants.mjs physical mutation. Test: `K21 08 no forged external identity`; controesempio: Any physical source mutant survives a target-native named oracle.

## Confini di verità e consenso

`sourceFingerprint` è un SHA-256 dichiarato dal chiamante oppure calcolato dal core su `sourceBody` normalizzato, se fornito. Il contenuto grezzo non viene persistito. Un mismatch fra corpo e impronta viene respinto. In ogni caso l’impronta non è una firma esterna: collega alias della stessa origine dichiarata, ma non prova autenticità documentale o indipendenza dell'issuer. Per i record legacy privi di fingerprint vale il solo conteggio attribuito al chiamante. La revoca cancella legami di claim espliciti, preserva altre fonti, blocca la ricomparsa della stessa impronta e non dichiara cancellati i backup. Non si inventano archi che collegano claim a episodi non documentati.

**SOURCE e TARGET_RUNTIME** possono essere dimostrati dai nostri test GitHub. **EXTERNAL resta BLOCKED_EXTERNAL** per OAuth, autenticità delle fonti e revisione privacy indipendente. La mancanza di questo ramo non impedisce lo sviluppo locale, ma impedisce di dichiarare K2 globalmente chiusa.

Rollback: revert della PR non rilasciata. Nessun nuovo writer, Gold, database, deployment o grant.

### Identificativi revocati

La revoca conserva tombstone limitate anche per gli identificativi delle citazioni esplicitamente rimosse. Un alias revocato non può essere riutilizzato per attribuire un diverso documento alla stessa identità storica. Una nuova fonte richiede un nuovo alias. Il registro è creato soltanto dopo la prima revoca per non alterare i digest degli stati legacy.
