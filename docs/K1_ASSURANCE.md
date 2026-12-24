# K1 · Public receipt integrity AND signed reproducible build

> **One roadmap only:** [K0–K5](ROADMAP.md) and [canonical contract](../contracts/canonical-roadmap.json). This is a bounded K1 assurance dossier, not another roadmap. [K1 AND](../contracts/k1-global-dod.json).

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

The dedicated GitHub Actions job signs the archive with OIDC + Sigstore using actions/attest@1e69f48acb82d1966a394da916b4c1698aa569d6 (observed v4 commit; actual signed CI and review remain required) on trusted push events only. The pull_request job is read-only. A separate gh attestation verify gate validates the signed subject, signer workflow and source digest, and refuses tampered subjects and wrong source digests. Both signing and independent received-artifact verification additionally require the actual signed source ref (`--source-ref "$GITHUB_REF"`) and challenge the same subject and commit against a wrong ref. A main-ref result is not release approval; non-main results remain candidates. An operator verifying a main-derived artifact independently must require `--source-ref refs/heads/main` together with its reviewed full source digest, repository, signer workflow, predicate and subject. A previous approved main SHA can remain installed until an authorized transition. Workflow Actions use exact commit selectors, not mutable version tags. The host-provided ref, actual signature and independent review are separate evidence. No approval, production Render deployment, ChatGPT installation or external OAuth is derived from these actions.

### Joined source composition (not an installed-system SBOM)

The existing K1 manifest carries a `composition` extension. The npm CycloneDX document and both payload profiles retain their previous scope. This extension binds the expected FIELD/3 source-lock bytes generated by the existing FIELD owner at the same HEAD/tree, the profile overlap, extra material Git blobs and SHA-256, literal workflow Action pins, declared Node version and engine, and the source-bound runtime, service, data and authority declarations in the existing K1 contract. The independent K1 verifier recomputes the expected composition from Git; it does not trust a self-consistent rehash. A FIELD source validation failure now blocks generation of the joined K1 manifest, not an installed runtime. No additional build job or signer exists. The existing K1 signed archive subject covers the manifest if and when hosted verification succeeds. FIELD remains independently distributed and verified; the expected lock is not proof of receipt or installation.

After the native FIELD archive verifier has succeeded, pass `--field-lock=/absolute/path/source-lock.json` to the existing K1 verifier with its pinned HEAD/tree to check the received lock against the expected bytes. This check is neither FIELD archive verification nor authorization; keep H0, signed source-ref, installation and review checks. Local deterministic builds never capture ambient environment values, personal data or credentials. Literal Action selectors are not a transitive Action/runner SBOM; declared Node is not the installed version. Runtime Node/SQLite/Python/OS, provider and issuer configurations, service contracts, actual processing/retention and independent authorities remain unobserved by the builder. The K1 contract supplies the bounded source reference map, not a complete register of processing or supplier contracts. A source change requires requalification, not an implicit extension of authority.

GDPR arts 5, 24, 25, 30 and 32 (https://eur-lex.europa.eu/eli/reg/2016/679/oj) may be supported by this evidence of minimization and traceability; lawful basis, actual recipients/transfers, data subject rights, retention and controller/processor obligations remain separate. DORA arts 8 and 28-30 and NIS2 art 21 may be supported by the asset/dependency and change evidence, subject to entity scope, actual ICT service contracts and operational risk controls. ISO/IEC 27001 and 25010 provide risk/control and product-quality reference models, not certificates. No legal conformity, deployment or human acceptance is claimed. Rollback the manifest extension and its verifier together, preserving historic artifacts and native npm/SBOM, FIELD and signature checks.

### Test oracles and rollback

- K1a: valid original receipt, public-field mutation, forged rehash, unknown receipt claims, physical core mutations, legacy consumer parity.
- K1b: double independent byte-identical build, correct SBOM, tamper refusal for archive, metadata, manifest and Git identity, physical verifier mutations, actual signer and cryptographic verifier.
- Rollback K1a and K1b separately. No new SQLite writer, Gold, ontology or database migration. Unshipped artifacts never become releases. An immutable signed historical attestation remains evidence, not approval.

**STOP:** Independent human acceptance and any remote authorization/deployment remain external. Canonical K1 status is OPEN until proven and reviewed, even when local CI is green.

## From Source to Trust: bounded vulnerability and SBOM lifecycle

K1 emits a deterministic source/npm CycloneDX 1.6 BOM. Its ordered manifest-files JSON digest identifies the source inventory, not the enclosing tar or an installed executable. Source commit/tree and builder blob identify the revision. The signed archive binds the exact embedded BOM; the hosted receiver must verify it, not trust a sidecar. Actual generation time and runner version belong to hosted evidence, not the deterministic BOM. License and legal producer are UNKNOWN; no license or human signature is inferred from repository visibility.

The repository maintainer role owns triage pending an identified independent reviewer. Each release decision requires dated assessment of the exact source, direct Actions, runtime (Node/SQLite/Python/OS), tools and services; record advisory source/database, affected version or digest, applicability, severity, mitigation, owner, due date, retest and disposition. The bounded hosted npm audit is only the npm graph; a missing advisory response or unknown external version is not zero risk. No VEX not_affected without evidence. Report suspected vulnerabilities through an authorized private channel agreed with the maintainer; contact and support window are UNKNOWN until formally established. Do not publish secrets, private state or exploit details. Keep affected release decisions open until assessed; update via reviewed source successor, preserve rollback and evidence. GDPR/DORA/NIS2/CRA/AI Act applicability and legal conformity remain independent.


### Interoperable minimum-elements review (2026)

Reference: [joint 2026 SBOM minimum elements, Appendix A and practices](https://www.cyber.gov.au/publication/2026-minimum-elements-for-a-software-bill-of-materials-sbom). This is a bounded **source/npm** BOM, not a complete installed-system SBOM or a declaration that all minimum fields are substantively satisfied. The following crosswalk names the actual evidence or missing fact; UNKNOWN and NOT_ATTESTED are not passes.

| Element | Evidence or open condition |
| --- | --- |
| Component dependency relationship | CycloneDX dependencies: npm lock graph only; direct workflow and service declarations in joined manifest; transitive runtime and supplier graph OPEN. |
| Component hash algorithm | SHA-256 for source inventory and signed archive; executable component algorithm UNKNOWN where executable bytes are unavailable. |
| Component hash value | Manifest file digests and signed archive digest; source-inventory digest is not an executable hash. Executable component digest UNKNOWN. |
| Component identifiers | purl, package name/version, Git commit and tree. |
| Component license | UNKNOWN until rights holder verifies terms; no implied open-source grant. |
| Component name | package.json name. |
| Component producer | Repository source identified; legal producing entity UNKNOWN. |
| Component version | package version plus exact commit/tree; no installed-version inference. |
| SBOM author | Responsible entity NOT_ATTESTED; generator is a separate identity. |
| SBOM author signature | Verified archive signature binds embedded BOM; signature attributable to the legally identified SBOM author is NOT_ATTESTED. |
| SBOM format name | CycloneDX JSON. |
| SBOM format version | 1.6; official schema validation positive and negative required. |
| SBOM generation context | build lifecycle, pinned source/npm, not installed software. |
| SBOM timestamp | Hosted UTC observation and run identity; deterministic source BOM omits wall-clock time; exact data-update timestamp remains OPEN unless captured in a receipt. |
| SBOM tool name | K1 source BOM builder. |
| SBOM tool version | Exact generator Git blob. |
| SBOM version | Format document version 1 plus commit identity; revision ordering and correction history tracked through Git, not a claimed monotonic BOM series. |

Practices: regenerate on each qualified source/build change, verify the embedded BOM against the received sidecar and signed subject, preserve corrections and predecessor digests, record coverage gaps and withheld information separately, and distribute only through the authorized channel. Do not equate an npm advisory result with risk coverage of the application, CI, operating system, models or service providers. The [G7 AI SBOM supplemental guidance](https://content.govdelivery.com/accounts/USDHSCISA/bulletins/416bd74) also warrants separate assessment: actual provider/model identity and version, data and model provenance/rights, deployment and configuration must be obtained from the relevant owners; no model weights, training-set inventory or independent provider assessment is claimed here.

For review, identify the exact HEAD/tree and candidate or main source ref. Run the existing K1 native builder/verifier and official pinned CycloneDX validation; on the hosted workflow verify the signed archive and received FIELD join. Record run IDs, digests, UTC timestamps, toolchain, scope, advisory source and triage disposition. Any unknown needed for the actual release or applicable statutory duty remains an open AND gate. CRA Annex I Part II and Annex VII, GDPR, DORA, NIS2 and AI Act applicability, owner decisions and effective controls must be assessed separately; ISO 27001/25010 evidence is scoped, not certification. No new release or processing authority follows from this crosswalk.
