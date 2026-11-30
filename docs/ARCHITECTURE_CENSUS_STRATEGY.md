# Architecture and naming census — current source and migration gates

This is an **operational source inventory**, not a claim that all code is redundant or that GitHub/ChatGPT/Render clients have been discovered. The source of truth for the observed object and consumer graph is the deterministic target-native tool [`scripts/architecture-census.mjs`](../scripts/architecture-census.mjs). It reads all tracked files and creates:

- **Generated output** `architecture-object-census.json`: every Git-tracked file with content fingerprint, owner domain, original name, phase markers, proposed universal name or unchanged decision, and observed inbound/outbound consumer edges; exported source names, npm scripts, workflow job IDs, schema markers and config keys are inventoried as lexical objects, not guaranteed runtime objects.
- **Generated output** `architecture-migration-strategy.json`: **one decision per file**, every phase-labelled file assigned a provisional universal proposal, direct consumer closure, risk wave, strongly connected component, test/rollback needs, and an explicit first missing external proof.
- [`contracts/architecture-audit-dod.json`](../contracts/architecture-audit-dod.json): abstract and backward-derived AND leaves D0–D5 with negative oracles and what they cannot prove.

## How to reproduce or challenge the census

```sh
node scripts/architecture-census.mjs --check
node --test test/architecture-census.test.mjs
npm test
```

Only a deliberate change to tracked sources should run `node scripts/architecture-census.mjs --write`, then the Git diff to the compact [census receipt](../contracts/architecture-census-receipt.json) must be reviewed. The receipt pins SHA-256 digests of the **complete** reports. For the full item-by-item objects and edges, run `ARCH_CENSUS_OUTPUT_DIR=./.census-report node scripts/architecture-census.mjs --check`; GitHub CI also publishes both full reports as an artifact on the checked commit. Storing the large volatile graphs as a CI attachment avoids self-referential Git snapshots.  Do not treat automatic rewriting of a snapshot as acceptance; an altered dependency/renamed path without a corresponding snapshot fails CI. Repo metadata and generated snapshots cannot self-attest their own bytes, so the generator marks its two artifacts `GENERATED_SELF` and independently checks their exact generated contents.

## What “complete” means and does not mean

Complete **in the declared source universe:** all Git-tracked file paths, an explicitly specified lexical subset of exported symbols, package scripts, job IDs, schema/version labels and environment configuration keys, and detected import/explicit-path/unique-basename references. Each has a stable inventory identity and is traceable to a source path. Ambiguous resolution, runtime reflection, external consumers and permissions are explicitly `UNKNOWN` and block global acceptance.

Complete **strategy, not complete approval:** each candidate is assigned exactly one wave and an explicit reversible migration protocol; not every proposed semantic name is ready to be applied. Historical contracts retain their original identity, and public interfaces must carry compatibility aliases or versioned migrations when externally approved.

## Backward roadmap and minimal reversible order

`ACCEPT -> EVIDENCE -> MIGRATION -> CONSUMER_CLOSURE -> MEANING -> INVENTORY`.

1. **D0 — census:** every tracked object and reference class recorded; missing or forged entry fails.
2. **D1 — semantics:** owner confirms each proposed responsibility name; versioned historical identity can be intentionally **kept**.
3. **D2 — graph:** inspect all direct inbound import/path/CLI/test/workflow/docs consumers and enumerate unknown dynamic/external leaves.
4. **D3 — minimal slice:** select the smallest reversible **module-import SCC** with proven owner, no uncovered required-check or signed-manifest consumer; migrate imports, package/CLI entrypoints, test imports, workflow invocations, docs and public aliases atomically. Documentation and path references are still migration consumers but do **not** form runtime SCCs. This is a constrained *greedy* selection, not a formal proof of globally minimal refactoring cost.
5. **D4 — falsification:** independent positive and negative tests, physical source mutation, rollback, target-native CI on pinned Git SHA; do not interpret a 36,840-tuple audit question space as 36,840 executions.
6. **D5 — acceptance:** independent owner reviews external clients, protected host checks, signed artifacts and real deployment. Source-only CI cannot close these AND leaves.

**W0** keep stable names. **W1** tooling/tests and closed internal consumers. **W2** internal runtime after parity and rollback. **W3** public/signed/CI boundaries needing independent host review. **W4** versioned historical/research contracts: preserve or add opt-in aliases rather than erasing provenance. Every flagged file is assigned exactly one wave, and the full decision can be read in the generated migration strategy and pinned to the committed receipt.

## Veto examples

Do not blindly rename `src/k3-release-candidate.mjs`: the existing K1 signed source manifest contains this exact path. Similarly, the versions and scope of `src/m2-loopback.mjs`, `src/server.mjs`, `contracts/*` and `.github/workflows/*` involve distinct consumers or protected status checks. No static no-import finding proves safe deletion. Store dynamic-usage evidence as a new observer and rerun inventory before changing these owners.

**Current stop status:** `PASS_SCOPED` possible for SOURCE inventory and deterministic graph; external semantic signoff, unseen dynamic imports and reviewer/merge remain `BLOCKED_EXTERNAL`. CORA-METHOD does not replace iKant's product vocabulary or give any approval authority.

## Reflection 3 — executable ESM facade closure (scoped)

The census now distinguishes named ESM facade exports (`export {x as publicX} from '...'`) and namespace aliases (`export * as ns from '...'`) from implementation exports. A star export (`export * from '...'`) is **not** expanded by regex: its members remain `STAR_REEXPORT_MEMBERS_UNKNOWN`. Each proposed source symbol remains a lexical candidate until independently tested; the native suite imports the real `src/core.mjs` and verifies selected live facade exports against the inventory.

The additive [convergence progress ledger](../contracts/convergence-progress.json) tracks the ten non-compensating engineering gates, the current reflection and unanswered source/runtime/external leaves. It is a **status register**, not a competing canonical roadmap or approval. Materially subtractive changes remain blocked until consumer and mutation oracles justify them.
