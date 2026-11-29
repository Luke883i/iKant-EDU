# Semantic naming and legacy archival — independently checkable DoD

This **draft** migration is subordinate to `contracts/canonical-roadmap.json`, not a new execution roadmap. It replaces PR52 only if real target-native tests pass on this PR's own Git SHA.

## Abstract DoD

An object can receive a business/human-readable name or be archived as historical evidence **only** if the change is scoped, original bytes are pinned, known consumers remain compatible, executable behavior is unchanged, rollback is possible, and independent mutation-sensitive tests verify the claims. An unobserved external client is an OPEN leaf, not proof of no use.

## Backward AND lattice and metrics

`SCOPED_RENAME_ARCHIVE_READY = R0 AND R1 AND R2 AND R3 AND R4 AND R5 AND R6 AND R7`.

| DoD | Non-compensating gate | Success metric | Required threshold |
| --- | --- | --- | --- |
| R0 | Git origin and scope | Original blob fidelity | 1/1 |
| R1 | Human label | Phase-free displayed title | 1/1 |
| R2 | Consumer path closure | Broken known tracked paths | 0 |
| R3 | Behavioral equivalence | Other workflow lines altered | 0 |
| R4 | Archive exactness | Original bytes preserved | 100% |
| R5 | Falsification sensitivity | Declared mutants killed | 7/7 |
| R6 | Measured AND checklist | DoDs with metrics/oracle/negative/owner | 8/8 |
| R7 | Rollback and release boundary | Original artifacts reconstructable | 2/2 |

The full machine-readable checklist, owner, expected falsifier and dependencies for **each** gate live in [the contract](../contracts/semantic-refactoring-dod.json). Every gate has SOURCE, TARGET_RUNTIME, EXTERNAL leaves. The *scoped engineering proof* can pass on Git+Node, while the global release/rename DoD remains `BLOCKED_EXTERNAL` until an independent owner witnesses external consumers and approves any deprecation.

## The smallest bounded vertical slice

1. **Rename one human-facing object, not its protocol identity.** Display a manual sealed-service check as **Check sealed service availability**. Preserve the file `.github/workflows/k3-s0-operator-probe.yml`, every job identifier, dispatch trigger, permissions and command byte-for-byte.
2. **Archive one demonstrably historical record.** Copy `docs/PR15_ONESHELL_VOICE_V2.md` unmodified into `archive/legacy/docs/`, leave a compatibility pointer at the old path, register both sources once.
3. **Falsify physically.** Corrupt the archived bytes; remove the compatibility link; alter the workflow dispatch or executable command; restore a stage-coded display; double-register a file; leave an obsolete runbook label; forge external approval. Every lesion must fail for its own expected oracle.
4. **Rollback.** Restore the exact two original blobs from pinned PR52 Git history and remove the additive archive/registry references; no state/database migration or deployment.

This slice intentionally makes no claim that the application as a whole has a minimal number of files or that unknown private clients have been inventoried. The archive conserves evidence; it is **not** a net-repository-size reduction. Only a bounded user-facing naming/active-documentation improvement is asserted.

## Checklist and completion

The local checklist is computed from target-owned tests, not ticked by a narrative. GitHub Actions must independently pass the source test suite, mutation checks, existing code and documentation tests, and the exact-tree census. Only a human may decide whether this alternative can replace PR52 and whether required-check names, Project/MCP/Render consumers and distribution links are acceptable.

Run: `node scripts/semantic-refactoring-contract.mjs`, `node --test test/semantic-refactoring-contract.test.mjs test/semantic-refactoring-slice.test.mjs`, `npm test`, `npm run falsify`, `npm run architecture:check` after syncing the receipt. See the canonical documentation register for both active compatibility and archived historical documents.
