# Verified cognitive responses and safe session diagnostics

## Contract and source baseline

This is a scoped, reversible production-engineering improvement contract for iKant's existing Host–Node relay, not a new cognitive owner, new state writer, or operator authorization. Its source baseline is Git `4f81199e40f3dd727e1c204ece6f44cc648e33a4` (tree `22e2f997ce976d786cde7ecd91c361ef41fb68ef`). The 15 forensic findings, 27 historical native test groups and 10 physically mutated source oracles are indexed **without replaying** the original user session. Exact input SHA256 hashes are in `contracts/session-response-assurance.json`; source and action receipts are not digital signatures.

### Abstract definition of done

Every admitted question returns either an original answer accepted by the cognitive core and backed by an intact receipt, or a specific, safe, bounded failure. The system never infers "not committed" from a missing response, never duplicates cognitive state, never leaks private completion material, and never turns a Host instruction into an external authorization. The global acceptance rule is **SOURCE AND TARGET_RUNTIME AND EXTERNAL**, not an average of passed tests.

### Smallest staged semantic closure

| Scope | Definition of done | Positive oracle | Negative falsifier |
| --- | --- | --- | --- |
| Evidence integrity (this PR) | Pin original run and Git coordinates, index every finding/test/mutant, distinguish Host-supplied candidate from actually received Node bytes | 15 findings, 27 test IDs, 10 mutations; all SHA256 exact; no invented historical verdict | Missing index or promotion of UNKNOWN is rejected |
| Answer boundary (this PR) | Same explicit **4096 UTF-16 code-unit bound** for iKant provider answers in core, Host relay, and OpenAI iKant-arm output, separate from question/wire length | 4095 and 4096 accepted; 4097, 5637, 20000 rejected before commit; no silent truncation | Mutating any one owner or exceeding JSONL line limit causes a precise failure |
| Safe diagnostic observation (this PR) | Expose exact, fixed, nonsecret status and stage; correlate validly bound completion received by Node with process-local keyed HMAC, without exporting key or raw text | Known invalid format/size/identity typed; genuine correlated completion trace; receipt unchanged | Arbitrary `HOST_BRIDGE_` prefix cannot escape exact whitelist; mismatched request never establishes completion trace |
| Commit-aware recovery (prepared only) | StateVault-authorized read-only reconciliation of scope, request ID, commit and receipt; never auto-retry indeterminate ephemeral restart | Future SQLite crash/readback fault and durable replay tests | Claiming precommit without a real commit-fence witness fails |
| Consumer and deployment closure (prepared only) | Complete imports, API, MCP, governed host, OneShell, handoff, diary, test suite and reviewer independent authorization | Future final-SHA native CI, source mutations and real end-to-end Host exercise | Missing any necessary AND leaf blocks release |
| Structured cognitive voice (prepared only) | Optional support for paragraphs/lists and Unicode with unchanged answer authenticity, six OneShell regions and bounds | Future native renderer and identity/format hostile-input tests | Simply deleting the continuous-prose guard fails |

**Out of scope now:** Changing Store replay behavior, adding a new recorder/writer, enabling SelfLens decision override, changing CANARY grants, enabling native ChatGPT dispatch or auto-deployment, claiming cognitive consciousness, and enabling multiline output. Explicit `IKANT_FOCUS_MODE=OFF` remains a rollback, default `SHADOW` remains read-only active SelfLens. Existing state, identity, A ownership and prompt delivery are preserved.

### Acceptance metrics and checklist

1. **Zero** accepted iKant replies longer than 4096 UTF-16 units at any of the three owners, **zero** truncations, **zero** rejected provider replies that change StateVault.
2. **Zero** unknown/untrusted error codes publicly disclosed, **zero** raw completion text in diagnostics, **zero** externally presented HMAC keys and **zero** forged completion traces.
3. **100%** of fixed known length/voice/identity classes return bounded codes. The HMAC binds only process-local observation; it is **not** an issuer receipt, durable audit record or proof of the original historical transaction.
4. **Zero** forced changes to six OneShell regions, accepted answer bytes, receipts, SelfLens flags or signed trust policy. Consumer checks and target native oracles must be rerun on each candidate SHA.
5. The original missing historical transport/commit proof remains `UNKNOWN`, original ChatGPT Host install `NOT_ATTESTED`, human approval and canary `BLOCKED_EXTERNAL`. No local test can convert these values to `PASS`.

### Semantic commits and rollback

Prepare evidence; integrate the bounded response contract; implement safe Host diagnostics; add first-party regression and physical falsification; update source census and consumer attestations. Each commit is reversible. No durable state migration occurs.

### What follows later (not implemented)

**Commit-aware reconciliation:** operator-authorized read-only StateVault ledger, exact principal/session/requestId scope, ephemerality restrictions, no second state writer, crash and replay faults. **Full consumer assurance:** native Host–Node/SQLite/MCP/OneShell/diary/handoff tests and review against actual released SHA, including measured noninferiority. **Structured language:** optional validated multi-paragraph form, Unicode controls and fake OneShell label isolation. These items are future AND leaves, not feature claims for this PR.

## Recuperabilità transazionale — successor candidate

The separate [transaction recovery contract](../contracts/session-transaction-recovery.json) preserves the historical PR66 evidence. A local operator may explicitly submit a JSONL reconciliation event using the same original turn arguments and `ack: CALLER_REQUESTED_LOCAL_RECONCILIATION`:

```json
{"event":"reconcile_turn","text":"Original question","requestId":"original-id","session":"original-session","persist":false,"ack":"CALLER_REQUESTED_LOCAL_RECONCILIATION"}
```

This returns metadata only. APPLIED means the exact request fingerprint was observed in a validated, scoped local ledger; delivery and the original answer are not re-attested. INDETERMINATE never permits automatic retry. An absent ledger cannot prove non-application after loss, deletion or a different process. For durable readback, the original persistence choice and operator permission must both be present. The read-only query does not invoke a provider, add a writer, change the storage schema or add an MCP tool. Existing attempt-specific precommit diagnostics remain distinct from global request reconciliation. Actual Host installation and deployment are separate external gates. This does not guarantee global exactly-once behavior across lost ephemeral state or external effects.

## Voce cognitiva strutturata — successor candidate

The active candidate policy is `BOUNDED_TEXT_V1` in the [structured cognitive voice contract](../contracts/structured-cognitive-voice.json). It admits plain prose, blank-line separated paragraphs and flat lists with at least two items. It does not admit headings, nested lists, arbitrary Markdown/HTML, links, fences, fake OneShell labels, disallowed control/format characters or malformed UTF-16. The exact accepted text, including line breaks, double spaces and Unicode composition, is retained by the core; a normalized security shadow is not the answer. The 4096 UTF-16 unit limit remains. Existing deterministic fallback and historical PR15 prose experiment remain unchanged; their historic results are not a current language-quality assessment. The existing diagnostic code is retained for compatibility. The Host never rewrites A. The local renderer already isolates slots; actual ChatGPT rendering, linguistic preference and scientific improvement require independent acceptance. No writer, authority, storage migration or MCP tool is added. Recovery remains metadata only and never redelivers an answer automatically.
