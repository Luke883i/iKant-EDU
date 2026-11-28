# Sovereign process engineering — four falsifiable gates

**Baseline:** main@7c3b7896f4acdfa74c8aac71deef36953aa8ca53 after PR #24 merge. Canonical [machine contract](../contracts/sovereignty-engineering-reticulum.json). This is a SOURCE/TARGET experiment, not deployment certification.

## Abstract and global DoD

A user-appointed operator can govern rules, block unauthorized state updates, independently inspect authoritative scoped state and recover/contest exact signed decisions without relying on the language generator's honesty.

**Engineering DoD:** E1 (process key custody) AND E2 (read-only state origin) AND E3 (exact idempotent recovery) AND E4 (protected ingress closure). Require positive tests and red physical mutants on one GitHub SHA. **Product DoD:** engineering AND X1–X4 externally witnessed. CI cannot invent hardware custody, third-party customers or independently operated production infrastructure.

| Gate and owner | Positive oracles | Negative oracles and quantitative target |
| --- | --- | --- |
| E1 · independent reviewer process | S1: non-extractable *ephemeral* WebCrypto Ed25519 key stays inside reviewer; only scoped readback is signed. Separate pinned public key verifies. | Export, arbitrary signature, wrong key and hidden arguments refused. Key exports = 0; unauthorized signature operations = 0. |
| E2 · independent source reader | S2: separate process opens SQLite read-only, checks actual session hash, canonical state, ordered audit chain, scope, fence cursor. No producer-supplied snapshot is trusted as origin. | Forged digest, changed scope, stale sequence, altered audit. Unsupported origin admissions = 0. |
| E3 · reviewer + single existing writer | S3: signed precommit and new signed readback distinguish old state (REPLAY_EXACT), committed state (ALREADY_COMMITTED) and unexpected fork (DENY). Replay reuses original full packet and signature. | Crash before and after writer commit, changed answer, unauthorized replay, duplicate writes. Double writes = 0. |
| E4 · StateVault owner | S4: enrolled SQLite scope is fenced in the actual StateVault writer. Direct, MCP and session-chat ingress attempts without signed permit are rejected; unrelated scopes remain unaffected. | Direct transaction, transport bypass, deletion and source tamper. Unauthorized protected writes = 0; cognitive state writers = 1. |

## Reticular completion and falsification

All 16 engineering leaves K1–K4, O1–O3, R1–R4, B1–B5 must have owner, acceptance check, adversarial mutation and CI evidence on the SAME pinned source. An independent DAG/reachability oracle rejects cycles, nonexistent dependencies, duplicate obligations and premature external readiness. The mutation harness requires every named preimage test to be green before a killed lesion counts as evidence. Historic governance, session-chat and MCP oracles remain voting.

Run from the full source-qualified checkout:

    node --test test/sovereignty-engineering.test.mjs
    node scripts/sovereignty-mutants.mjs
    npm test
    npm run falsify
    npm run atlas:check

## Security and engineering cost ceiling

The new non-extractable key is ephemeral and protected **at the WebCrypto API boundary only**. Process memory is not an enclave or HSM, and the older durable reviewer still stores its signing PEM in a private local directory. Read-only SQLite is independent of *submitted producer text*, not of the administrator who owns the SQLite file. A producer with raw SQL privileges or host root privileges can bypass these software boundaries. Reviewer startup requires separately pinning the correct public key. Recovery needs the original full packet and already signed approval; absent either, it fails closed. Private data is exposed to the reviewer for verification, and extra processes and signatures add latency and operational cost.

**External gates X1–X4 stay BLOCKED_EXTERNAL:** actual customer-held durable non-exportable key; authenticated provenance from storage not editable by producer; unavoidable cross-host gateway/OS access separation; third-party review and measured security, latency, availability, and commercial value. These do NOT become PASS because of GitHub tests. The new service is test-only and not automatically wired into ChatGPT, Render, MCP, or all existing production deployments.

**Decision ceiling:** independently reproducible engineering of a local protocol, not independent customer sovereignty in production.

## S4 kernel-level negative proof (Ubuntu CI only)

The Linux kernel test creates **three separate ephemeral UIDs**: the cognitive-state
writer owns a 0640 SQLite file, the reviewer belongs to a read-only state group,
and the generator has no state/group credentials. The reviewer owns its own
0700 signing-key directory and 0600 test-only key file. The test witnesses that
the reviewer can read the SQLite source but not write it, while the generator
cannot open the database through raw SQLite or read any reviewer secret.
The writer cannot read the reviewer secret. This is exercised as a voting CI
step by scripts/sovereignty-posix-isolation.sh and tested with **two physical
permission lesions** in scripts/sovereignty-posix-mutants.mjs.

This is a **real POSIX permission boundary within a disposable GitHub CI runner**,
not evidence that a customer's production identities, HSM, backup permissions,
containers, cloud control plane or raw SQL privileges have been configured.
The test secret is an inert placeholder, not a real signing key.
