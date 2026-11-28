# M1 — Same turn, same local admission

This is a **bounded engineering contract**, not proof of a ChatGPT installation or public MCP deployment. Source: [M1 machine DoD](../contracts/m1-turn-parity.json). Execution order: [minimal linear roadmap](../contracts/m1-linear-roadmap.json).

## Abstract and global DoD

For the same authorized principal, session, provider, initial state, text, requestId and separately consented archive-only persistence, **session-chat** and **MCP ikant_turn** must accept the same answer, produce byte-identical core receipts and cognitive state, and reject invalid or repeated input without a second A or write.

**M1_ENGINEERING = SOURCE ∧ PARITY_RUNTIME ∧ NEGATIVE_ORACLES**. This requires the same real Git HEAD, full target-native CI, green preimages and red physical mutations. **M1_PRODUCT = M1_ENGINEERING ∧ EXTERNAL**, where external deployment, user authorization and real client interop are not attested here.

## Shared and non-shared semantics

The interoperable subset is **text-only**, session defaults to `default`, requestId is required and `persist:false` is the default. An explicit `persist:true` stores **archive-only** state in authorized private SQLite; it needs both the user-supplied flag and the preconfigured operator allowance, exactly as in session-chat. Both adapters compute the same canonical fingerprint of `[text,session,persist]`.

The legacy MCP `remember:true` additionally records bounded cognitive memory. It is **not equivalent** to session-chat archive persistence and must not be silently equated; combining `remember:true` with `persist:true` is refused. Media, feedback, shareMemory, shareMedia and other MCP tools remain outside the common equivalence scope, retaining their own negative authorization tests. The two route envelopes and OneShell metadata legitimately differ; the **core answer, state and local receipt** must match in eligible paired cases.

The 17 Gold, single existing `cognitiveTurn` and `StateVault`, 11 MCP tools, source-qualified offline handoff and local-only network guard remain in force. Self-issued hashes are not customer signatures, truth or neural introspection. No change to OAuth, Render or native ChatGPT integration is claimed.

## Metrics and canonical proof

The machine contract lists 15 leaf obligations with owners, positive and negative oracles, metrics and external STOP gates. Target: **100% eligible exact paired equality**, **zero** missing-ID admissions, replayed second answers, unauthorized writes or forged permissions, and **zero surviving physical mutants**. All normal tests and legacy R10 falsifiers must continue to vote.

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
