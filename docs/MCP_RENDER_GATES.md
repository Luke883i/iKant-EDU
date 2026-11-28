> **RUNBOOK CONDIZIONALE, NON ROADMAP:** tunnel e Render sono scenari storici; la sequenza canonica seleziona Render staging in [Roadmap unica](ROADMAP.md) ([fonte](../contracts/canonical-roadmap.json)). Un URL o un gateway locale non autorizzano OAuth, deploy o connessione.

# Render staging design for MCP: conditional runbook, not deployable as-is

Current state: `src/server.mjs#runHttp` is **loopback-only**, `MCP_PROTOCOL_VERSION='2025-06-18'`, bearer-protected health, and private state can be read with some tools. Therefore **there is intentionally no working `render.yaml` or production start command**. This document is the acceptance contract for a future minimal release PR, not deployment authorization.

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
