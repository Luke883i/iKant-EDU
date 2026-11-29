# Audit D0-D6: prove the smallest safe change, not the smallest file count

This is a **draft PR** against `main`. It does not declare the whole architecture minimal.

**The goal:** enumerate what exists, identify who actually consumes it, test whether one bounded change preserves normal behavior and improves a stated property, and **reject** unverifiable claims.

**What has actually changed in application code:** only `src/m2-loopback.mjs`, reserving the existing concurrency slot before an asynchronous bearer-token verification. No other cognitive or data component is changed.

## How the proof works

| DoD | Required proof | Can this PR alone prove it? |
| --- | --- | --- |
| D0 | Actual HEAD, tree, tracked bytes and index agree | Yes, on exact Git checkout |
| D1 | ESM public export names, plus all private declarations and schemas | ESM part only; private names remain open |
| D2 | Import, runtime and external consumer closure | Static imports only; dynamic/external unknown |
| D3 | Independent tests detect concrete false claims | Scoped physical source mutations |
| D4 | Baseline and patched M2 have equal normal HTTP behavior | Testable with target-owned paired runs |
| D5 | No admissible superior alternative in declared finite space | Only two M2 admission strategies examined, not whole architecture |
| D6 | At capacity, unverified tokens do not multiply pending work | Target-owned local M2 negative test; external review open |

Run `npm test`, `npm run falsify`, `node --experimental-vm-modules scripts/architecture-d0d2-observe.mjs`, and `node scripts/architecture-census.mjs --check` on the PR SHA. The CI source-census diagnostic emits the computed receipt as a warning **without** substituting it for the tracked contract. Commit that exact new receipt and rerun CI; do not loosen the original checker.

**Acceptance ceiling:** `PASS_SCOPED` only for the finite Git, ESM and M2 properties actually witnessed. The combination of D0-D6 is not accepted while private declarations, runtime/dynamic/external consumers, admissible alternative completeness and independent security review remain open.

## Counterexamples and rollback

The tests mutate a private copy of `src/core.mjs`, expose missing re-exports in the old lexical inventory, compare both real M2 versions at normal load, and show the original allows two pending verifiers even with `maxInFlight=1`. The new version must answer HTTP 429 on the second request and release its slot after the first denial.

Rollback is a Git revert of the feature branch's bounded M2 change and test additions; no StateVault migration or data deletion.

