# Roadmap unica iKant-EDU

> **DERIVATA, NON AUTONOMA.** Unica fonte normativa: [`contracts/canonical-roadmap.json`](../contracts/canonical-roadmap.json). Questo file è generato da `scripts/canonical-roadmap-check.mjs`; non modificarlo direttamente. Baseline verificata `main@42493b2aebabc6dea0a1fdcd1a50a93171675fd7` (tree `e6b13fe1a0381a0f3150e46fcd00828329bce6d0`). La PR che contiene il documento non è automaticamente accettata da questi workflow storici.

**Obiettivo:** From scoped, verified local iKant-EDU to a secure, source-attributable, actually connected ChatGPT MCP service, with separately proven developer understanding and cognitive benefit.

**Regola:** una sola sequenza di priorità K0 → K1 → K2 → K3 → K4 → K5. Il completamento è AND, mai una media degli stati. La sequenza di lavoro non crea falsi prerequisiti tecnici: W4, W5 e prove degli sviluppatori possono essere svolte indipendentemente da Render. Nessuna fase può diventare PASS per la sola esistenza di documenti, link o hash.

| Checkpoint | Stato sulla baseline | Owner | Uscita positiva necessaria |
| --- | --- | --- | --- |
| **K0 · Fondamenta locali verificate** | PASS_SCOPED | GitHub source owner + target-native CI | PR22–28 merged; exact main HEAD/tree and target-owned native+SDK+mutation/handoff checks green for local bounded scope. |
| **K1 · Integrità pubblica delle ricevute e build attestata** | OPEN | Existing core receipt verifier owner (K1a) AND build/release owner plus independent verifier (K1b) | K1a binds every normative public receipt claim or explicitly marks it NOT_ATTESTED; independently K1b produces immutable artifact digest, CycloneDX SBOM and independently verified signed provenance tied to source HEAD. |
| **K2 · Identità OAuth reale, fonti indipendenti e riscontri** | BLOCKED_EXTERNAL | Security/identity owner AND independent provenance/outcome issuer and consent administrator | Real OAuth issuer, PRM, resource audience and revocation independently witnessed; canonical source-family independence, R09 precommitted forecast before R10 authentic outcome, selective withdrawal and audited claim-specific interpretation. |
| **K3 · Staging Render protetto e rollback** | NOT_DEPLOYED | Render/project release owner + security reviewer | Reviewed public ingress, minimal readiness, HTTPS, per-user identity, bounded observability, no durable memory default, immutable artifact-to-live-release match and executed rollback drill. |
| **K4 · Connessione ChatGPT reale e chiusura M2_GLOBAL** | NOT_CONNECTED | Authorized ChatGPT workspace administrator + independent client reviewer | Authorized ChatGPT client discovers the one tool, executes two separate turns and exact-id retry with matched client/server receipt; a distinct preregistered 100-turn real-client stress tests restart, retry and identity stability before reliability acceptance. |
| **K5 · Valore prodotto e onboarding indipendenti** | BLOCKED_EXTERNAL | Independent UX/research evaluators + two new developers + product owner | Independent first-value and two-developer onboarding; >=24 W4 users; >=100 blinded paired same-model cases across six preregistered arms with ablation, marginal Gold contribution, quality/cost constraints and no critical regression. |

**Primo blocco:** `K1:M3_BUILD_PROVENANCE`. **M2_GLOBAL** si chiude soltanto in K4, dopo la prova di identità reale e staging, evitando il ciclo M3 ↔ M2_GLOBAL. Nessun merge, deployment o grant umano è autorizzato da questa roadmap.

## Falsificatori, oracoli e rollback

### K0 · Fondamenta locali verificate

**Positivo:** PR22–28 merged; exact main HEAD/tree and target-owned native+SDK+mutation/handoff checks green for local bounded scope.

**Falsificatore:** PR merges and local CI prove only bounded M0/M1/M2; they cannot mark all AUDIT4 evidence, external truth, OAuth, Render, ChatGPT or cognitive value complete.

**Oracolo:** GitHub merge readback and successful workflows on 42493b2a...; core StateVault, JSONL owner and 1-tool M2 scope remain unchanged.

**Rollback:** Revert only later slices; no public service or database change.

### K1 · Integrità pubblica delle ricevute e build attestata

**Positivo:** K1a binds every normative public receipt claim or explicitly marks it NOT_ATTESTED; independently K1b produces immutable artifact digest, CycloneDX SBOM and independently verified signed provenance tied to source HEAD.

**Falsificatore:** Forged permissions, host actor or external benefit cannot retain an asserted verified status; reject altered SBOM, wrong commit, unsigned digest or false truth/production claims.

**Oracolo:** Separate scoped acceptance for R01 public receipt projection plus clean pinned build, signed subject/materials verification and physical negative mutations; neither K1a nor K1b alone closes K1.

**Rollback:** Revert additive receipt-schema/projection separately from unshipped build candidate; do not introduce a second writer/provider/Gold or deploy.

### K2 · Identità OAuth reale, fonti indipendenti e riscontri

**Positivo:** Real OAuth issuer, PRM, resource audience and revocation independently witnessed; canonical source-family independence, R09 precommitted forecast before R10 authentic outcome, selective withdrawal and audited claim-specific interpretation.

**Falsificatore:** Distinct caller-supplied sourceIds for the same document are not independent proof; fake outcome, swapped issuer, post-hoc forecast, absent consent, stale lineage and tenant crossover never qualify as verified.

**Oracolo:** Separately operated source and outcome issuers plus real authorization server; paired provenance/retraction and valid-issuer negative cases, not synthetic tokens or source-ID counting.

**Rollback:** Revoke issued authorization, fence untrusted lineage and outcome ingestion, restore previous verified source claims; no autonomous persistence.

### K3 · Staging Render protetto e rollback

**Positivo:** Reviewed public ingress, minimal readiness, HTTPS, per-user identity, bounded observability, no durable memory default, immutable artifact-to-live-release match and executed rollback drill.

**Falsificatore:** Refuse public host change alone, missing authorization, forged forwarded headers, private memory exposure, leaked secrets, unpinned image, stale release or failed rollback.

**Oracolo:** Independent staging client validates TLS, health, strict minimal tool list, actual live digest and rollback to known previous release.

**Rollback:** Restore previously attested image, rotate tokens/secrets as needed, verify denial and state continuity.

### K4 · Connessione ChatGPT reale e chiusura M2_GLOBAL

**Positivo:** Authorized ChatGPT client discovers the one tool, executes two separate turns and exact-id retry with matched client/server receipt; a distinct preregistered 100-turn real-client stress tests restart, retry and identity stability before reliability acceptance.

**Falsificatore:** Two-turn smoke is not a 100-turn reliability proof; SDK/Node fixtures, host-authored answers and receipts cannot simulate native ChatGPT invocation or independent client authority.

**Oracolo:** Independent ChatGPT workspace trace for two turns plus retry, then a separate 100-consecutive-turn stability/recovery witness with per-request IDs and verified no duplicate writes.

**Rollback:** Disconnect workspace app and revoke credentials; independently verify release remains restricted.

### K5 · Valore prodotto e onboarding indipendenti

**Positivo:** Independent first-value and two-developer onboarding; >=24 W4 users; >=100 blinded paired same-model cases across six preregistered arms with ablation, marginal Gold contribution, quality/cost constraints and no critical regression.

**Falsificatore:** Synthetic million contract mutations, unblinded quality, unchanged decision-mode labels, invented CognitiveDelta gains or a false assertion of phenomenology cannot substitute for measured same-LLM outcomes.

**Oracolo:** Independent evaluators and reproducible signed dataset: developer median <=15m, W4 >=25% speedup and >=95% correct, W5 utility >=3.4/4 and CI95 lower >=3.2, paired uplift >=0.25/4 and lower CI95 >0.10; six-arm preregistration and no critical regression.

**Rollback:** Withdraw unsupported product claims; preserve anonymized evidence and revert only presentation changes.

**Indipendenza scientifica:** W4/W5 and developer trials do NOT technically require Render or ChatGPT connection; placement last is work-priority sequencing only. They may collect independent evidence earlier under separate authorization.

## AUDIT4 — assorbimento semantico subordinato

**Unica autorità di checkpoint:** questo contratto canonico K0–K5. [Registro integrale AUDIT4](AUDIT4_ABSORPTION.md) (derivato), [42 DoD e 39 finding originali](../contracts/audit4-reflection2-source.json), [indice di 55 evidenze](../contracts/audit4-evidence-index.json).

**Copertura preservata:** 42 DoD (8 SOURCE / 24 TARGET / 10 EXTERNAL), 39 finding, 55 archi, 17 Gold attuali, 17 classi legacy e 16 test negativi proposti; non sono nuove esecuzioni runtime.

**Primo lavoro reversibile in K1:** `K1a` = R01 integrità dei campi pubblici della ricevuta, **separato** da `K1b` = build/SBOM firmata. Entrambi devono superare DoD propri; nessun PASS K1 attribuito. La mappatura ha sette riallocazioni semantiche e otto riallineamenti dei finding.

**Falsi completamenti vietati:** firme/digest locali non provano verità indipendente, deduplicazione per sourceId non prova indipendenza delle fonti, due turni ChatGPT non equivalgono a stress di 100, 1.000.000 di maschere sintetiche non equivalgono a mutazioni del codice né task LLM, e i sei bracci W5 necessitano valutazione indipendente.

**Stato di questo assorbimento:** `SOURCE_MAPPED_NOT_SOFTWARE_ACCEPTED` · `NOT_RUN` sul software cognitivo; M2 OAuth, staging, connessione e beneficio restano aperti.

## Fonti archiviate (non roadmap attive)

- `contracts/mcp-r10-release-gate.json` — prova genealogica interna, non fonte attuale degli stati.
- `contracts/mcp-release-roadmap-r10.json` — prova genealogica interna, non fonte attuale degli stati.
- `contracts/m1-linear-roadmap.json` — prova genealogica interna, non fonte attuale degli stati.
- `contracts/m2-linear-roadmap.json` — prova genealogica interna, non fonte attuale degli stati.

**Controlli:** `node scripts/canonical-roadmap-check.mjs --check` e `node scripts/canonical-roadmap-mutants.mjs` dopo checkout autorizzato. `PASS_SCOPED` del checkpoint K0 non significa M1_PRODUCT, M2_GLOBAL, M3, M4, W4, W5 o rilascio.
