# Operator-governed admission: minimum local evidence

The governing contract is [governance-reticular-dod.json](../contracts/governance-reticular-dod.json). This is an **opt-in local path**, not an assertion that all legacy routes, MCP transports, deployed agents or the host platform already enforce it.

## Four noninterchangeable authorities

| Authority | What this slice proves | What it cannot infer |
| --- | --- | --- |
| Operator | Ed25519-signed policy and a separately pinned public key, policy ID and minimum revision; no private key in LLM output. | Actual customer key custody or deployment ownership. |
| Language model | A replaceable injected provider produces a candidate. | A right to select policy, evidence status, permissions or state. |
| Core and StateVault | Existing single cognitive core; source-attributed claim status, preflight and postflight admission checks, transaction and scoped receipt. | Full semantic truth or immunity from all bypass paths. |
| Reviewer | Separate executable imports no core/provider/vault; replays policy from own key, before/after snapshots and response evidence. | Independent state authenticity unless those inputs were acquired independently. |

## Proved local sequence

1. Operator signs the canonical versioned policy with the domain prefix IKANT_LOCAL_POLICY_V1, using an Ed25519 key kept outside generator text.
2. Operator-scoped evidence enters the existing StateVault; support and contradiction labels are caller-attributed, not verified world facts.
3. A user cannot change the signed claim scope, supported source classes, minimum version or trusted public key through a prompt or new input fields.
4. The preflight rejects missing, contested or unsupported claims without even calling the language provider and without state writes.
5. An authorized provider candidate goes through the existing cognitiveTurn, bounded length check and local receipt verifier, **before** the existing StateVault single-writer commit. An overlong candidate is denied without commit. The rejected candidate must be separately supplied to an independent reviewer to verify that denial.
6. A distinct read-only Node process checks the operator signature, policy revision, pre/post state, attribution predicate, request and accepted answer/core receipt. It neither calls a provider nor writes state.
7. A challenge binds an exact decision digest, contains a review reason and requests HUMAN_REVIEW_ONLY. It is verifiable but **never self-authorizes reversal**.

## Tests and independent reviewer

Run from the same source-qualified checkout on Node.js 22.13+:

    node --test test/governance.test.mjs
    node scripts/governance-mutants.mjs
    npm test
    npm run falsify
    npm run atlas:check

The test constructs ephemeral test-only Ed25519 keys, supplies synthetic claim evidence and exercises two mock provider implementations. This does not establish live vendor portability or customer key ownership.

The reviewer executable scripts/verify-governance.mjs requires explicit file arguments: --trusted-key, --policy, --before, --after, --request, --proof, --policy-id and --min-revision. For admitted turns it also requires --answer and --receipt; for an overlength denial it requires --rejected-candidate supplied by a reviewer-controlled channel. --challenge optionally checks a contest packet. A proof alone is intentionally insufficient.

## Open external gates

The system does **not** certify external truth, full per-proposition reasoning, universal action-policy enforcement, protected key custody, policy rollback across process restarts, authenticated third-party source acquisition, real third-party review, provider portability in deployed conditions or production compliance. A SHA-256 self-receipt can be rewritten by an actor controlling both implementation and state. The next software gates are authenticated independent state witnesses, trusted monotonic policy revisions and cross-transport bypass refusals. Customer sovereignty remains an external product claim until those gates pass.

**DoD ceiling:** a reproducible local separation of operator-signed rules, model candidate, existing one-writer state, admission/refusal and an independently callable verifier on one explicitly governed route.

## W1 — Reviewer-held monotonic checkpoint, signed before commit

The existing `createGovernedSessionRuntime` remains supported. The stronger opt-in
`createWitnessedSessionRuntime` requires a `witnessApprove(packet)` callback and
an independently pinned witness public key. Missing, offline or forged witness
approval aborts the existing StateVault transaction **before commit**.

The separate reviewer-controlled `scripts/governance-witness.mjs` imports only the
independent verifier, not the core, provider or StateVault. A reviewer initializes
a private directory with its trusted genesis state digest, Ed25519 signer,
scope, policy identity and minimum revision. Each proposed accepted turn
is independently checked and signed into a reviewer-held monotonic journal
binding before state, proposed after state, request ID, policy version and
the exact decision proof. The producer checks that permit using the independently
pinned public key before the *existing one-writer StateVault* commits.

The witness rejects duplicate request IDs, forks from the last accepted state,
lower policy revisions, altered history, missing ledger entries and wrong signatures.
The separate process supplies its own trust anchor and keeps its own history;
it is not a second cognitive state writer or a world-truth validator.

**Test evidence:** the native suite covers two consecutive witnessed turns,
precommit refusal on missing signer, forged permit, replay, downgrade,
altered reviewer ledger and the intentionally fail-closed case where a
witness checkpoint exists but a subsequent StateVault write was not committed.
The physical mutation campaign makes signature, lineage and precommit controls voting.

**Hard limits:** the verifier still receives input snapshots and must trust its
genesis digest and reviewer-controlled directory. An adversary controlling the
reviewer signing key and its entire historical store can reset the local history;
this is not an external transparency log or independently witnessed customer
deployment. The witness receives sensitive request, output and state material.
The extra process/signature/ledger increases latency, storage and availability
cost. A crash between checkpoint signature and StateVault commit leaves an
unreconciled witness checkpoint; continued writes fail closed pending human review.
Other legacy transports remain unprotected until separately integrated.

**Scope ceiling:** a locally reproducible reviewer-owned checkpoint and
mandatory independent precommit permit on one opt-in path. EXTERNAL is NOT_ATTESTED.
