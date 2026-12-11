# K1 · Public receipt integrity AND signed reproducible build

> **One roadmap only:** [K0–K5](ROADMAP.md) and [canonical contract](../contracts/canonical-roadmap.json). This is a bounded K1 assurance dossier, not another roadmap. [12-leaf K1 AND](../contracts/k1-global-dod.json).

## Abstract acceptance

A local software receipt either binds its full emitted public projection and refuses invented external authority, or labels unbound parts NOT_ATTESTED. A distributable source-runtime bundle needs reproducible exact-tree bytes, truthful CycloneDX inventory and a cryptographically signed and independently verified builder identity. K1 = K1a AND K1b AND inherited consumers AND independent human acceptance.

### K1a · No new authority

The existing cognitiveTurn and verifyLocalTurnReceipt remain the sole core owners. public_projection_sha256 binds every **core-owned** public field except the receipt itself. Only the known adapter-added persistence/oneshell/oneshell_status extensions are allowed but are NOT core-attested; StateVault and adapter-owned oracles remain necessary. Unknown receipt fields and impossible claims of material permission, ChatGPT identity, independent benefit, privacy, embodiment, external source verification counts or external truth are refused. M1, OneShell, MCP and session-chat still call the same verifier.

**Limit:** local SHA-256 is NOT an unforgeable signature, external truth, human approval or native platform witness. A malicious actor may recompute self-issued hashes; strong issuer identity and external user consent remain K2. Legacy receipts without the new field are not promoted to the new claim; their readback eligibility needs distinct migration review.

### K1b · Signed build provenance

scripts/k1-build.mjs bundles only regular Git tracked runtime/project source files, byte-compared against git show HEAD:path, into a deterministic GNU tar + gzip archive. A CycloneDX 1.6 SBOM records the package-lock inventory. The current lock contains ZERO third-party npm dependencies; this excludes Node, native system packages, CI actions and future dependencies. New npm components fail closed until the SBOM policy is extended.

scripts/k1-verify-build.mjs reads each archived file, locks SBOM/manifest bytes, rejects unsafe tar entries and reconciles exact source SHA, HEAD and TREE. Builder SHA and manifest are **unsigned local integrity witnesses**, not release provenance.

**Complete-inventory invariant (K1b):** Both parties independently enumerate the pinned commit tree via `git ls-tree`, not Git's mutable index or the release manifest. The builder packages the complete selected runtime payload; the verifier independently requires exact path-set equality between that HEAD, the manifest and the tar. The research-only five-arm comparator `src/paired-llm.mjs` is excluded by an exact path exclusion after Git enumeration in both independent inventories. Its repository bytes, operator-controlled evaluation entrypoint and native V6 test remain available; this is a distribution boundary, not a deletion or a scientific benefit claim. The K4 shared text UX comparator `src/shared-ux-projection.mjs` is likewise excluded: its native parity test imports it in the repository; the product routes retain their own OneShell rendering. The exact repository package manifest is retained: `mcp`, `http`, `demo` and `session-chat` are product entrypoints; `test`, `test:current`, `test:history`, `falsify` and `atlas:*` are checkout maintenance commands, not supported in the extracted K1 bundle. `npm test` now checks that the top-level test directory contains a regular `*.test.mjs` file before executing the unchanged voting glob. A missing or empty test directory exits nonzero with `CHECKOUT_TESTS_REQUIRED`, including when npm lifecycle hooks are disabled. This is a non-vacuity guard, not a proof of complete coverage. Project handoff is a separate profile: its supported entrypoint is the documented source-lock bootstrap, not the repository maintenance commands. A local K3 candidate still needs the operator verification entrypoint. A named RED preimage removes `src/faculties.mjs` from an otherwise valid tar and manifest, recomputes all unsigned digests, and shows why checking only declared files was insufficient. The fixed verifier must refuse it with `K1_VERIFY_SOURCE_INVENTORY_MISMATCH`; physical lesion `source_inventory_guard_off` must make the same adversarial archive pass, killing the guard-removal mutant. These are source completeness tests, **not** Sigstore attestations.

The dedicated GitHub Actions job signs the archive with OIDC + Sigstore using actions/attest@v4 on trusted push events only. The pull_request job is read-only. A separate gh attestation verify gate validates the signed subject, signer workflow and source digest, and refuses tampered subjects and wrong source digests. No approval, production Render deployment, ChatGPT installation or external OAuth is derived from these actions.

### Test oracles and rollback

- K1a: valid original receipt, public-field mutation, forged rehash, unknown receipt claims, physical core mutations, legacy consumer parity.
- K1b: double independent byte-identical build, correct SBOM, tamper refusal for archive, metadata, manifest and Git identity, physical verifier mutations, actual signer and cryptographic verifier.
- Rollback K1a and K1b separately. No new SQLite writer, Gold, ontology or database migration. Unshipped artifacts never become releases. An immutable signed historical attestation remains evidence, not approval.

**STOP:** Independent human acceptance and any remote authorization/deployment remain external. Canonical K1 status is OPEN until proven and reviewed, even when local CI is green.
