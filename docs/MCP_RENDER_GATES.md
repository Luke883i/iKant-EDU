> **RUNBOOK CONDIZIONALE, NON ROADMAP:** tunnel e Render sono scenari storici; la sequenza canonica seleziona Render staging in [Roadmap unica](ROADMAP.md) ([fonte](../contracts/canonical-roadmap.json)). Un URL o un gateway locale non autorizzano OAuth, deploy o connessione.

# Render staging design for MCP: sealed deployable shell, not an accepted MCP release

**DEFAULT_SEALED_NOT_DEPLOYED.** A Render Blueprint (`render.yaml`) and a bounded public web entrypoint (`src/render-ingress.mjs`) now exist. The public entrypoint is SEALED by default: `/healthz` returns a minimal readiness response and `/mcp` returns HTTP 503 without starting the MCP core. This is deployment *preparation*, not an authorized Render deployment, independent OAuth, user consent, or native ChatGPT connection. The [PR45 minimal OAuth-resource pilot](K3_POST44_RENDER_PILOT.md) and [merged PR46 private plugin/Project boundary](K4_CHATGPT_PLUGIN_PROJECT_PARITY.md) are **subordinate source artifacts**: neither implies a live server, registered client, consent or final UX parity. Read the [developer trajectory](DEVELOPMENT_TRAJECTORY.md) before interpreting historical K3 baselines.

`src/server.mjs#runHttp` remains deliberately loopback-only and still carries the historical 11-tool interface. `src/m2-loopback.mjs` stays strictly local with just `ikant_turn` and `M2_PROTOCOL_VERSION='2026-07-28'`. The Render entrypoint may forward to **that existing local M2** only with explicitly configured pinned access-token verification, matching source commit and operator-controlled gating. This is not an OAuth authorization server and cannot independently establish revocation or consent.

## Path A: fastest safe connection experiment

First prove target-native session-chat/MCP parity locally, then use an authorized **Secure MCP Tunnel** or equivalent private endpoint through a real ChatGPT workspace plugin. That may remove the *public Render* requirement from the **first connection experiment**, not from a Render-hosted release or owner approval. Authenticate individual users, minimize tool allow-list, avoid private user memory in an anonymously reachable endpoint. Verify the actual tool list and two-turn retry in the ChatGPT client. A tunnel itself is not an installed app.

## Path B: Render staging, and only after M1/M2

| Concern | Proposed setting or probe | Must fail when |
| --- | --- | --- |
| Runtime | Node.js `>=22.13`, pinned engine/image digest, `npm ci` | runtime or dependencies drift |
| Web port | explicit public ingress adapter bound `0.0.0.0:$PORT` | direct public bind bypasses security wrapper |
| Readiness | unprivileged `GET /healthz` returns only `ready`/release id after checks, without memory, tools or secrets | auth is required for Render health, or readiness lies |
| HTTP MCP | version-negotiated official SDK-compatible `/mcp`, strict POST/headers and bounded bodies | wrong protocol version/accept/origin/host admitted |
| Authentication | workspace-approved OAuth, per-user principal; audience, expiry, issuer and revocation checked | unauthenticated caller can see private tools |
| Concurrency | single-instance/ephemeral pilot; bounded request queue and idempotency | retry writes twice or tenants share state |
| Secrets | Render environment groups/secret store, never Git/CI logs | bearer/provider secret appears in output |
| Storage | initially NO DURABLE MEMORY; later reviewed encrypted persistence, migrations and backup/erase owner | ephemeral SQLite is sold as durable state |
| Health & observability | bounded logs with request id and release digest, NO prompt/private text | logs leak private memory or tokens |
| Supply chain | CycloneDX SBOM + attested build identity tied to deploy SHA/image digest | SBOM hash alone treated as a signature |
| Release | staging URL, independent live probe, explicit owner/administrator publish | URL or status 200 falsely claims ChatGPT link |

Render-specific current docs: https://render.com/docs/web-services (host/`PORT` and public TLS); https://render.com/docs/health-checks (readiness); https://render.com/docs/configure-environment-variables (secrets); https://render.com/docs/free (ephemeral filesystem and idle spins). Do not use a sleeping free web service to claim reliable conversational latency. These are externally maintained terms; re-check at release time.

## Evidence capture commands (run in authorized CI/release context)

```sh
node --version
npm --version
npm ci
npm test
node scripts/mcp-release-audit.mjs --check
npm sbom --sbom-format cyclonedx > sbom.cdx.json
sha256sum package-lock.json sbom.cdx.json
```

SBOM output contains an install snapshot and package identities, **not deployment**. The generated CycloneDX may include timestamps/UUID: store the exact bytes and SHA; do not demand an unachievable reproducible UUID. The GitHub workflow must publish build artifacts and a signed/in-toto/SLSA-style attestation identifying the actual image digest. An independent verifier must compare subject SHA to Render's live release identity. `sha256sum` alone proves only byte equality.

## Operator-controlled release gate

1. Confirm source, tests, protocol, OAuth and negative tenant tests on one pinned candidate SHA.
2. Review user-data classification, retention, incident logs, rate limits, live secrets and rollback. Record security and human owner signoff.
3. Materialize a staged Render service with credentials through its own admin. Read back live build digest, health and allow-listed tools; test denial for unauthenticated and cross-user requests.
4. Connect **privately** as an authorized ChatGPT workspace custom plugin, discover tools, invoke two distinct turns with retry, verify receipt and `A`, distinguish client and server traces.
5. Only after external review and permission may a workspace owner publish the integration; explicitly verify the actual user sees and can invoke it.
6. Roll back to prior pinned image, invalidate compromised tokens and verify no duplicate writes or leaked state; no implicit restart/merge permissions from this document.

**Hard stop:** no auth, no official SDK interoperability, no trusted build digest, no correct scope, or no operator => **BLOCKED_EXTERNAL**, not PASS.

## K3.PREFLIGHT (local target-native engineering only)

The K3.PREFLIGHT implementation **refuses every public bind**, and at that historical slice did not create
`render.yaml`, OAuth credentials, public access, release approval or an image
rollback. The later sealed Render adapter is a separate, subordinate candidate. The canonical stage K3 remains `NOT_DEPLOYED`. The source contract is
[`contracts/k3-staging-preflight-dod.json`](../contracts/k3-staging-preflight-dod.json)
and is an overlay in the existing [canonical roadmap](ROADMAP.md), not another
release plan.

`src/m2-loopback.mjs` now supports **opt-in** loopback `GET /readyz` returning
exactly `{ "ready": true }`, without a bearer, user text, token, tool list or
release identity. Defaults remain unchanged; `POST /readyz`, a hostile Origin,
and an external Host/bind are rejected. This is a **local preflight route**,
not Render readiness or a check of the live release digest.

Run in a pinned clean Git tree:

```sh
node scripts/k3-contract-check.mjs
node --test test/k3-staging-preflight.test.mjs
node scripts/k3-staging-preflight.mjs
node scripts/k3-preflight-mutants.mjs
```

The preflight reuses M2's sole scoped `ikant_turn` capability and StateVault:
temporary EdDSA fixture A, rotated fixture B, then restored A. Tests verify
readiness, denial of a retired key, unauthorized access, refusal of private
MCP tools, two-principal isolation and idempotent retries. **Policy rollback**
means a real local server restart with the previous verifier configuration,
not rolling back a deployed image or recovering durable memory. Temporary
keys remain in memory; the machine-readable receipt contains only finite
result labels and the local Git source tree. The external DoD still requires
an independent issuer, Render staging owner, live signed build digest,
actual deploy rollback, security reviewer and human release authorization.

## K3.HARDEN — local resilience evidence, not Render staging

`GET /readyz` remains optional and loopback-only. A dependency check (read-only
StateVault audit by default or an explicitly supplied synchronous predicate) can
withdraw readiness as `503 {"ready":false}` on failure, exception or in-flight
saturation. `/readyz` reveals no user scope or dependency diagnostics. The result
is a **local process signal**, not proof of OAuth issuer reachability, TLS,
live service digest, usable public ingress, or a restart-safe write ledger.

The K3.HARDEN test deliberately restarts an ephemeral MCP service with the same
caller and replay key. After restart the same request may count as a new turn:
**cross-restart exactly-once is NOT_ATTESTED**. Before staging, the security
and release owners must select and independently verify an authorized recovery
strategy; no implicit SQLite persistence or second writer was enabled.

Voting evidence: `node scripts/k3-hardening-check.mjs`,
`node --test test/k3-staging-hardening.test.mjs`,
`node scripts/k3-hardening-mutants.mjs`. All are subordinate to the single
canonical roadmap. No deploy, public bind, OAuth authority or human acceptance.

## K3.RELEASE_CANDIDATE — a pinned executable from K1, not a public Render service

K3.RELEASE_CANDIDATE is a **local-only software candidate**, independently
extractable from the existing K1 reproducible source artifact. It reuses
`src/k3-release-candidate.mjs`, the exact M2 HTTP implementation, the existing
pinned EdDSA *public-key* verifier and the sole StateVault. No second kernel,
new MCP tool, OAuth issuer, deployment service, data migration or public bind
exists in this slice. Its DoD graph is subordinate to
[`contracts/k3-release-candidate-dod.json`](../contracts/k3-release-candidate-dod.json).

On an approved, clean Git checkout, the K1 owner builds and verifies the bundle:

```sh
head=$(git rev-parse HEAD)
tree=$(git rev-parse 'HEAD^{tree}')
node scripts/k1-build.mjs --out=dist --expected-head="$head" --expected-tree="$tree"
node scripts/k1-verify-build.mjs --out=dist --expected-head="$head" --expected-tree="$tree"
```

The signed GitHub Actions K1 provenance must **independently** be verified
against the actual artifact, signer workflow, HEAD and subject digest. Local
SHA-256 and the included `release/manifest.json` are not signatures. After
separate verification, extract the existing tarball into a private directory.
An authorized local operator then supplies a JSON configuration containing
**only** `schema`, `host`, `port`, `issuer`, `audience`, `keyId` and
`publicKeyPem`. Schema: `ikant-k3-local-release-config/1`; host MUST be
`127.0.0.1`. No private keys, bearer tokens, provider credentials, approval,
allowed-Origin overrides or public-host arguments are accepted. The public
key and issuer must be assessed independently; a locally pinned key alone
is **not** consent or real OAuth.

```sh
node src/k3-release-candidate.mjs \
  --config=/operator/private/path/local-public-verifier.json \
  --root=/private/verified-k1-extract \
  --expected-head="$head" \
  --expected-tree="$tree"
```

The process reports `RUNNING_LOCAL_ONLY` and an ephemeral loopback port.
Anonymous MCP is denied, only `ikant_turn` is advertised, source tampering
blocks startup, readiness is opt-in and minimal, and SIGTERM closes the service.
An ephemeral restart does **not** preserve replay keys: the operator must not
claim cross-process idempotency or durable recovery. A changed/unsigned
manifest, forged source SHA, public bind, leaked config or missing verifier
is fail-closed. Running the test bundle with a fixture EdDSA signer does not
prove an external identity issuer. The local release candidate itself cannot
be exposed via Render, a tunnel or a reverse proxy by these instructions.

**External AND gate:** real OAuth + consent + revocation, human-authorized
staging ingress with TLS, independently verified signed live artifact and
actual deployed-image rollback. Until separate owner decisions and witnesses,
K1 global remains OPEN, K2 external BLOCKED_EXTERNAL and K3 NOT_DEPLOYED.
Rollback of this slice is a code revert, not a cloud rollout. No deployment
commands, `render.yaml`, long-lived secrets or external effects are authorized.


## K3.RENDER_DEPLOYMENT_READINESS — operator-controlled preparation, no automatic release

This is a **subordinate K3 engineering slice**, not a second roadmap. Two different concepts
must never be conflated: a **deployable sealed Web Service** and a **usable authorized MCP
service**. Only the former can be prepared without external accounts, identity and release
permission. K3 global remains `NOT_DEPLOYED`; K4.M remains `NOT_CONNECTED`.

### How to prepare Render safely (for the service owner)

1. Review and merge this source-only PR after the repository CI qualifies it. On Render,
   select **New > Blueprint** and connect `Luke883i/iKant-EDU` with root `render.yaml`.
   The Blueprint describes a **Node 22.22.0 Web Service**, single instance,
   `npm ci --ignore-scripts`, `node src/render-ingress.mjs`, `GET /healthz`, and
   **`autoDeployTrigger: off`**. Creating the Blueprint may itself create a live,
   publicly reachable *sealed* service; do not authorize it without an operator decision.
2. For initial admission leave `IKANT_RENDER_MCP_MODE` **UNSET**. The code defaults to
   `sealed` and does **not** start M2. After an explicitly authorized manual deploy,
   `https://<actual-render-hostname>/healthz` should return
   `{"ready":true,"mode":"SEALED","mcp":"DENIED"}`. A POST to `/mcp`
   must return **503**. Unknown paths must be 404. **This proves only that the sealed
   process started**; the 200 health status is NOT proof of MCP connectivity.
3. Before contemplating `gated`, commission an external OAuth/identity owner to
   provide a trusted Ed25519 token issuer, **real user consent, scoped JWT access
   tokens, revocation policy and independent tenant tests**. These are **not provided
   by the repository**; an operator acknowledgement flag is not independent review.
4. Only after review, a service operator may add the following values in **Render
   Dashboard > Environment** (not in Git, a Blueprint or chat):
   `IKANT_RENDER_MCP_MODE=gated`, `IKANT_RENDER_OPERATOR_ACK=` followed by the exact
   documented acknowledgement, `IKANT_RENDER_EXPECTED_HEAD=<full reviewed Git SHA>`,
   `IKANT_RENDER_TOKEN_ISSUER=<https issuer>`,
   `IKANT_RENDER_TOKEN_AUDIENCE=<https resource>`,
   `IKANT_RENDER_TOKEN_KEY_ID=<reviewed kid>`,
   `IKANT_RENDER_TOKEN_PUBLIC_KEY_B64=<base64 PEM public key>`, and optionally
   `IKANT_RENDER_ALLOWED_ORIGIN=<approved HTTPS origin>`. Render supplies
   `RENDER_EXTERNAL_HOSTNAME`, `RENDER_GIT_COMMIT` and `PORT`; the entrypoint
   verifies an **exact** SHA match before enabling gated mode. Use only
   **PUBLIC** verification keys here; never store a private signing key in this
   service. The acknowledgement value is
   `EXTERNAL_REVIEW_REQUIRED_AND_ACCEPTED_BY_OPERATOR`; it is an operator claim,
   NOT a cryptographic receipt of external approval.
5. The only exposed MCP path is `/mcp`; the adapter forwards bounded bodies and an
   explicit header allowlist to the existing loopback M2 server, without trusting
   caller-supplied forwarded headers or revealing private error messages. M2 then
   verifies issuer, audience, Ed25519 signature, expiry, scope and identity.
   Only `ikant_turn` is available; no persistence, media, export, extra tool or
   self-issued OAuth server is added. A host URL alone is never a client integration.
6. Obtain independent TLS, token revocation, genuine client, supply-chain HEAD to
   live deploy digest and rollback witnesses. Render's manual rollback must restore
   a previously recorded, approved release, not just revert a local config. The
   repository alone cannot prove a Render image digest or OAuth/ChatGPT acceptance.

### Owner-native gates (before any real Render action)

```sh
node --test test/render-ingress.test.mjs
node scripts/k3-render-readiness-check.mjs
node scripts/k3-render-readiness-mutants.mjs
node scripts/k3-release-check.mjs
node scripts/k4-dual-surface-check.mjs
```

**Boundaries:** Render TLS terminates at its edge; this application listens on
`0.0.0.0:$PORT` to receive *proxy traffic*, while the sensitive MCP owner
continues listening privately on `127.0.0.1`. One instance is intentional:
in-memory request IDs do **not** survive restarts or scaling. No operator
permission, signature, secret, real deployment or ChatGPT connection has been
materialized here. In a revoked/uncertain state revert to `sealed`, revoke
tokens at the actual issuer and use the Render rollback UI under human control.

## Post-PR44 deployment pilot · measurable continuation

[post-PR44 minimal Render pilot DoDs](K3_POST44_RENDER_PILOT.md) refine the **same** canonical K3 checkpoint into 12 necessary and 2 post-pilot leaves, each with owner, metric, positive/negative oracle and operator checklist. Render Blueprint now explicitly selects Frankfurt/Free. In **gated** mode only, the ingress publishes OAuth protected-resource metadata and a resource-metadata 401 challenge; this is an OAuth **resource-server** capability, not an issuer or consent service. The existing sealed default, single M2 writer and external acceptance blockers remain unchanged. Runtime and source gates: `node --test test/render-oauth-resource.test.mjs`, `node scripts/k3-post44-gate.mjs`, `node scripts/k3-post44-mutants.mjs`.
