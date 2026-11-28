# Roadmap unica iKant-EDU

> **DERIVATA, NON AUTONOMA.** Unica fonte normativa: [`contracts/canonical-roadmap.json`](../contracts/canonical-roadmap.json). Questo file è generato da `scripts/canonical-roadmap-check.mjs`; non modificarlo direttamente. Baseline verificata `main@42493b2aebabc6dea0a1fdcd1a50a93171675fd7` (tree `e6b13fe1a0381a0f3150e46fcd00828329bce6d0`). La PR che contiene il documento non è automaticamente accettata da questi workflow storici.

**Obiettivo:** From scoped, verified local iKant-EDU to a secure, source-attributable, actually connected ChatGPT MCP service, with separately proven developer understanding and cognitive benefit.

**Regola:** una sola sequenza di priorità K0 → K1 → K2 → K3 → K4 → K5. Il completamento è AND, mai una media degli stati. La sequenza di lavoro non crea falsi prerequisiti tecnici: W4, W5 e prove degli sviluppatori possono essere svolte indipendentemente da Render. Nessuna fase può diventare PASS per la sola esistenza di documenti, link o hash.

| Checkpoint | Stato sulla baseline | Owner | Uscita positiva necessaria |
| --- | --- | --- | --- |
| **K0 · Fondamenta locali verificate** | PASS_SCOPED | GitHub source owner + target-native CI | PR22–28 merged; exact main HEAD/tree and target-owned native+SDK+mutation/handoff checks green for local bounded scope. |
| **K1 · Build riproducibile e provenienza attestata** | OPEN | Build/release engineer + independent verifier | Produce exact artifact digest, CycloneDX SBOM, lockfile/runtime inventory and signed provenance bound to verified commit; independent verifier matches attestation subject/materials. |
| **K2 · Autorizzazione reale per individuo** | BLOCKED_EXTERNAL | Identity/security owner + customer authorization-server administrator | Authorized issuer publishes/serves protected-resource metadata, valid OAuth access tokens bind subject/resource/scope; revocation and consent are independently witnessed. |
| **K3 · Staging Render protetto e rollback** | NOT_DEPLOYED | Render/project release owner + security reviewer | Reviewed public ingress, minimal readiness, HTTPS, per-user identity, bounded observability, no durable memory default, immutable artifact-to-live-release match and executed rollback drill. |
| **K4 · Connessione ChatGPT reale e chiusura M2_GLOBAL** | NOT_CONNECTED | Authorized ChatGPT workspace administrator + independent client reviewer | Actual authorized ChatGPT client discovers one tool, performs two separate accepted turns and exact-id retry with matched client/server identity, scope, answer, state and receipts. |
| **K5 · Valore prodotto e onboarding indipendenti** | BLOCKED_EXTERNAL | Independent UX/research evaluators + two new developers + product owner | First-value before/after experiment with receipts; two independent developers complete first verified turn; >=24 independent W4 users meet preregistered comprehension/accessibility thresholds; >=100 blinded, paired same-model V6 cases meet predeclared benefit/cost bounds. |

**Primo blocco:** `K1:M3_BUILD_PROVENANCE`. **M2_GLOBAL** si chiude soltanto in K4, dopo la prova di identità reale e staging, evitando il ciclo M3 ↔ M2_GLOBAL. Nessun merge, deployment o grant umano è autorizzato da questa roadmap.

## Falsificatori, oracoli e rollback

### K0 · Fondamenta locali verificate

**Positivo:** PR22–28 merged; exact main HEAD/tree and target-owned native+SDK+mutation/handoff checks green for local bounded scope.

**Falsificatore:** PR merged, source self-hash or SDK test alone never implies OAuth, Render deployment, ChatGPT integration or independently measured user benefit.

**Oracolo:** GitHub merge readback and successful workflows on 42493b2a...; core StateVault, JSONL owner and 1-tool M2 scope remain unchanged.

**Rollback:** Revert only later slices; no public service or database change.

### K1 · Build riproducibile e provenienza attestata

**Positivo:** Produce exact artifact digest, CycloneDX SBOM, lockfile/runtime inventory and signed provenance bound to verified commit; independent verifier matches attestation subject/materials.

**Falsificatore:** Reject mismatched commit, altered SBOM or artifact, missing signer, unsigned digest, unlocked dependencies, and false claims of deployed software.

**Oracolo:** Clean pinned build, full native suites and independent verify-attestation with a deliberately tampered subject rejected.

**Rollback:** Discard build candidate/attestation; never change current local runtime or deploy.

### K2 · Autorizzazione reale per individuo

**Positivo:** Authorized issuer publishes/serves protected-resource metadata, valid OAuth access tokens bind subject/resource/scope; revocation and consent are independently witnessed.

**Falsificatore:** Reject other audience/issuer, replay after revocation, absent user consent, wrong principal, shared tokens, private tool escalation, and tenant crossover.

**Oracolo:** Real issuer and independently operated multi-principal test with wrong-tenant negatives; synthetic EdDSA test tokens do not count.

**Rollback:** Disable credentials/service grant, revoke tokens, restore deny-all admission; no public bypass.

### K3 · Staging Render protetto e rollback

**Positivo:** Reviewed public ingress, minimal readiness, HTTPS, per-user identity, bounded observability, no durable memory default, immutable artifact-to-live-release match and executed rollback drill.

**Falsificatore:** Refuse public host change alone, missing authorization, forged forwarded headers, private memory exposure, leaked secrets, unpinned image, stale release or failed rollback.

**Oracolo:** Independent staging client validates TLS, health, strict minimal tool list, actual live digest and rollback to known previous release.

**Rollback:** Restore previously attested image, rotate tokens/secrets as needed, verify denial and state continuity.

### K4 · Connessione ChatGPT reale e chiusura M2_GLOBAL

**Positivo:** Actual authorized ChatGPT client discovers one tool, performs two separate accepted turns and exact-id retry with matched client/server identity, scope, answer, state and receipts.

**Falsificatore:** A source test, green SDK, URL, prompt or server self-receipt alone cannot claim plugin installation, human consent, isolated tenant or successful retry.

**Oracolo:** Timestamped independent ChatGPT workspace witness plus server ingress trace of two turns, retry with no second write and negative cross-user grant.

**Rollback:** Disconnect workspace app and revoke credentials; independently verify release remains restricted.

### K5 · Valore prodotto e onboarding indipendenti

**Positivo:** First-value before/after experiment with receipts; two independent developers complete first verified turn; >=24 independent W4 users meet preregistered comprehension/accessibility thresholds; >=100 blinded, paired same-model V6 cases meet predeclared benefit/cost bounds.

**Falsificatore:** Synthetic users, assistant-authored reviews, source-only UX snapshots, fabricated model parity, biased non-blind outcomes or infrastructure success must not count as product benefit.

**Oracolo:** Externally owned signed/corroborated dataset and rubric: developer median <=15m, W4 >=25% faster and >=95% correct with zero critical attribution errors; W5 utility >=3.4/4 (lower CI95 >=3.2), paired uplift >=0.25/4 (lower CI95 >0.10), zero critical regressions.

**Rollback:** Withdraw unsupported product claims; preserve anonymized evidence and revert only presentation changes.

**Indipendenza scientifica:** W4/W5 and developer trials do NOT technically require Render or ChatGPT connection; placement last is work-priority sequencing only. They may collect independent evidence earlier under separate authorization.

## Fonti archiviate (non roadmap attive)

- `contracts/mcp-r10-release-gate.json` — prova genealogica interna, non fonte attuale degli stati.
- `contracts/mcp-release-roadmap-r10.json` — prova genealogica interna, non fonte attuale degli stati.
- `contracts/m1-linear-roadmap.json` — prova genealogica interna, non fonte attuale degli stati.
- `contracts/m2-linear-roadmap.json` — prova genealogica interna, non fonte attuale degli stati.

**Controlli:** `node scripts/canonical-roadmap-check.mjs --check` e `node scripts/canonical-roadmap-mutants.mjs` dopo checkout autorizzato. `PASS_SCOPED` del checkpoint K0 non significa M1_PRODUCT, M2_GLOBAL, M3, M4, W4, W5 o rilascio.
