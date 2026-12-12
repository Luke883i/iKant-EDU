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

**Bounded semantic regression.** In this zero-third-party-npm profile, the builder and verifier reject nonempty dependency declarations (including development, peer, bundled and workspace declarations) or root-lock identity drift. The verifier derives the exact generated CycloneDX component and dependency claims from the archived, Git-matched package and binds the manifest SBOM path/digest, repository and non-deployed artifact kind. Rehashed unsigned metadata is not authority. The native K1 test owner includes nine metadata counterexamples and six pinned-source declaration cases. This is not a general CycloneDX schema validator or an inventory of Node, the OS or services.

**Conditional assurance mapping.** These bounded inventories, change oracles and provenance witnesses can support evidence for [CRA Annex I Part II](https://eur-lex.europa.eu/eli/reg/2024/2847/oj), [NIS2 Article 21(2)(d)-(f)](https://eur-lex.europa.eu/eli/dir/2022/2555/oj) and [DORA Articles 7-9, 28-30](https://eur-lex.europa.eu/eli/reg/2022/2554/oj), where applicable. Runtime versions, current vulnerabilities, supplier arrangements, operational risk, statutory roles and independent acceptance require separate evidence. No legal applicability, compliance, release or production assurance follows from local integrity or a green job alone.

**Runtime distribution versus maintenance.** The current builder and independent verifier enumerate all tracked `src/`, `assets/` and `project/` inputs plus their explicit root and documentation files. In this checkout the V6 and K4 comparators (`src/paired-llm.mjs`, `src/shared-ux-projection.mjs`) and the relocated client templates under `assets/ikant-cognitive-gateway/` are included. Their packaging is not a new cognitive capability or client installation. The narrower comparator exclusions described in PR131 are not implemented here. `mcp`, `http`, `demo` and `session-chat` are product entrypoints; `test`, `test:current`, `test:history`, `falsify` and `atlas:*` are maintenance commands requiring their declared checkout inputs. `npm test` rejects a missing or empty test directory with `CHECKOUT_TESTS_REQUIRED`; that guard is not a completeness proof. The Project handoff is a separate profile.

**Complete-inventory invariant (K1b):** Both parties independently enumerate the pinned commit tree via `git ls-tree`, not Git's mutable index or the release manifest. The builder packages the complete selected runtime subtree; the verifier requires exact path-set equality between that HEAD, the manifest and the tar. A named RED preimage removes `src/faculties.mjs` from an otherwise valid tar and manifest, recomputes all unsigned digests, and shows why checking only declared files was insufficient. The fixed verifier must refuse it with `K1_VERIFY_SOURCE_INVENTORY_MISMATCH`; physical lesion `source_inventory_guard_off` must make the same adversarial archive pass, killing the guard-removal mutant. These are source completeness tests, **not** Sigstore attestations.

The dedicated GitHub Actions job signs the archive with OIDC + Sigstore using actions/attest@1e69f48acb82d1966a394da916b4c1698aa569d6 (observed v4 commit; actual signed CI and review remain required) on trusted push events only. The pull_request job is read-only. A separate gh attestation verify gate validates the signed subject, signer workflow and source digest, and refuses tampered subjects and wrong source digests. No approval, production Render deployment, ChatGPT installation or external OAuth is derived from these actions.

### Test oracles and rollback

- K1a: valid original receipt, public-field mutation, forged rehash, unknown receipt claims, physical core mutations, legacy consumer parity.
- K1b: double independent byte-identical build, correct SBOM, tamper refusal for archive, metadata, manifest and Git identity, physical verifier mutations, actual signer and cryptographic verifier.
- Rollback K1a and K1b separately. No new SQLite writer, Gold, ontology or database migration. Unshipped artifacts never become releases. An immutable signed historical attestation remains evidence, not approval.

**STOP:** Independent human acceptance and any remote authorization/deployment remain external. Canonical K1 status is OPEN until proven and reviewed, even when local CI is green.
