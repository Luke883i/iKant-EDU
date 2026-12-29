# M1 — Same turn, same local admission

This is a **bounded engineering contract**, not proof of a ChatGPT installation or public MCP deployment. Source: [M1 machine DoD](../contracts/m1-turn-parity.json). The [minimal M1 linear roadmap](../contracts/m1-linear-roadmap.json) is a **historical snapshot**; only [canonical K0–K5](../contracts/canonical-roadmap.json) governs current priorities. The [PR46 shared six-slot local projection](K4_CHATGPT_PLUGIN_PROJECT_PARITY.md) adds a **presentation equivalence check**, not full ChatGPT UX parity.

## Abstract and global DoD

For the same authorized principal, session, provider, initial state, text, requestId and separately consented archive-only persistence, **session-chat** and **MCP ikant_turn** must accept the same answer, produce byte-identical core receipts and cognitive state, and reject invalid or repeated input without a second A or write.

**M1_ENGINEERING = SOURCE ∧ PARITY_RUNTIME ∧ NEGATIVE_ORACLES**. This requires the same real Git HEAD, full target-native CI, green preimages and red physical mutations. **M1_PRODUCT = M1_ENGINEERING ∧ EXTERNAL**, where external deployment, user authorization and real client interop are not attested here.

## Shared and non-shared semantics

The interoperable subset is **text-only**, session defaults to `default`, requestId is required and `persist:false` is the default. An explicit `persist:true` stores **archive-only** state in authorized private SQLite; it needs both the user-supplied flag and the preconfigured operator allowance, exactly as in session-chat. Both adapters compute the same canonical fingerprint of `[text,session,persist]`.

The legacy MCP `remember:true` additionally records bounded cognitive memory. It is **not equivalent** to session-chat archive persistence and must not be silently equated; combining `remember:true` with `persist:true` is refused. Media, feedback, shareMemory, shareMedia and other MCP tools remain outside the common equivalence scope, retaining their own negative authorization tests. The two route envelopes and OneShell metadata legitimately differ; the **core answer, state and local receipt** must match in eligible paired cases.

The 17 Gold, single existing `cognitiveTurn` and `StateVault`, 11-tool **legacy** MCP interface, modern **one-tool M2** surface, source-qualified offline handoff and local-only network guard remain in force. Self-issued hashes are not customer signatures, truth or neural introspection. No change to OAuth, Render or native ChatGPT integration is claimed.

## Metrics and canonical proof

The machine contract lists 16 leaf obligations with owners, positive and negative oracles, metrics and external STOP gates. Target: **100% eligible exact paired equality**, **zero** missing-ID admissions, replayed second answers, unauthorized writes or forged permissions, and **zero surviving physical mutants**. All normal tests and legacy R10 falsifiers must continue to vote.

Run only on a real pinned full checkout:

```sh
node --test test/m1-parity.test.mjs test/m1-contract.test.mjs
node scripts/m1-parity-contract-check.mjs --check
node scripts/m1-parity-mutants.mjs
node scripts/mcp-release-audit.mjs --check
python3 scripts/mcp-release-mutants.py
npm test
npm run falsify
npm run atlas:check
```

## First developer checklist

- [ ] Pin main HEAD/tree and verify all blob preimages before writing.
- [ ] Compare a genuine session-chat JSONL turn and MCP JSON-RPC tool call on matching principal/session/text/requestId and initial state.
- [ ] Assert exact A, scoped state and core receipt; do not demand identical transport wrappers.
- [ ] Retry with the same request ID across adapters; require no second answer or state increment.
- [ ] Exercise private SQLite `persist:true` and both authorizations; reject `remember` mixing and downgrades.
- [ ] Test missing/changed ID, forged user approvals, hostile provider candidate and protected writer fence.
- [ ] Execute the physical source mutant suite and independent graph/roadmap falsifiers.
- [ ] Inspect CI on the exact candidate Git SHA; request human review. Do not merge/deploy from a chat receipt.

**Rollback:** revert the semantic M1 chain. No schema migration or public network exposure is required. Before any operational rollback, the operator must validate state/backups independently.

## Post-merge hardening: two adapters, one durable SQLite file

PR26 was green for shared text parity *within one StateVault instance*, but did not cover two long-lived adapters with distinct caches reading the same SQLite source. On `main@72a493a8`, the new `M1 R7` test failed in authentic GitHub CI on `18895672` with `CONCURRENT_WRITER`: the second adapter had cached a pre-commit state and could not classify the sequential retry as `ALREADY_APPLIED`.

The second negative test (`M1 R8`) covers a separate, more serious boundary: a privately evolved ephemeral in-memory branch may reach the same sequence number as a newer durable history written by another instance. Equal sequence is not evidence of identical state. Such a branch **must never be promoted into the durable history**. The check is owned by the existing StateVault, not by a new state writer or provider.

Engineering behavior after hardening:

- An explicitly durable transaction first validates SQLite row digest and event audit history, refreshes an *older unmodified* cache snapshot, and only then applies requestId replay checks.
- Any scope modified ephemerally in a DB-backed instance is marked unpromotable for that instance; both `transact` and direct `StateVault.commit` refuse a later durable promotion even if an independent writer has advanced SQLite to the same sequence.
- Competing **simultaneous** writers still fail closed through the existing optimistic concurrency fence. This update proves sequential reconciliation, **not distributed linearizability, exactly-once delivery over unreliable networks, or universal cross-process state correctness**.
- No new database table, second writer, tool, elevated permission, OAuth, external interface or deployment. The original consent flags are still only locally observed; independent real-human consent is an EXTERNAL gate.

**Native falsifiers:** `node --test --test-name-pattern='M1 R7|M1 R8' test/m1-parity.test.mjs`, `node scripts/m1-parity-mutants.mjs`, plus the entire unchanged voting CI pipeline. Three additional physical lesions target durable snapshot refresh, ephemeral-branch tracking and direct-writer refusal. The negative baseline must be red on the authentic pre-fix Git tree; only a green final candidate and all expected killed mutations qualify this leaf.

**Rollback:** revert the hardening commits in reverse order after an operator verifies there are no in-flight durable writers. Do not roll back the database or trust local hashes as external signatures.

## MCP Apps profile — scoped candidate

The original M1 scope and headless one-tool parity remain unchanged; negotiated UI is a separate K4 presentation obligation and does not broaden M1.
