# K3 post-PR44: smallest testable Render -> MCP connection gate

**Owner / scope.** Subordinate to [canonical K0-K5 roadmap](../contracts/canonical-roadmap.json) and [PR44 Render readiness contract](../contracts/k3-render-deployment-readiness-dod.json). It does not replace their owners or count a local check as an external grant. Baseline: `main@aad9b720359211f8231bf33d84ea519e0fffc1c4`, tree `3a624c3df6bb45c800c4cb3c1ed563f14887f39b`.

## Operator-reported Free staging versus accepted MCP pilot

**STAGING_OPERATOR_REPORTED / LIVE_NOT_ATTESTED (30 November 2026):** the service owner reports [iKant staging on Render Free](https://ikant-edu-mcp-staging.onrender.com/) has been deployed. The repository confirms its intended Frankfurt/Free Blueprint, **not** the actual deployed Git SHA, live status or production readiness. This new operator evidence does not retroactively close the unchecked external S0/S1/S2 boxes below.

Render Free spins down after around **15 minutes without inbound traffic**. Reawakening on the next request takes roughly **one minute**; an initial MCP call may time out or fail. A subsequent call can be retried after readiness, but is not guaranteed to succeed. Lost ephemeral state on spin-down/restart prevents any assumed cross-restart memory or replay guarantee. [Free-plan behavior](https://render.com/docs/free).

**Sealed 503 is not a cold start:** the software default intentionally responds **503 `MCP_NOT_ADMITTED`** to `/mcp`, regardless of a healthy `/healthz`. A successful health check validates neither the protected `ikant_turn` resource nor OAuth consent. The minimal remaining AND gate is still `SEALED_RENDER` AND `OAUTH_RESOURCE_SERVER` AND `LIVE_ACCEPTANCE`, with each real operator/reviewer oracle evaluated separately.

## Abstract Definition of Done

> An authorized person can bring up an exactly attributable, free Frankfurt Render iKant-EDU service that exposes no MCP or private state by default, and can later opt in to one consented, identity-scoped, reversible MCP cognitive-turn capability through a real client without falsely attributing provider authorization, source provenance, persistence or client execution to local tests.

## Engineering Definition of Done

`CONNECTED_MCP_PILOT = SEALED_RENDER ∧ OAUTH_RESOURCE_SERVER ∧ LIVE_ACCEPTANCE`

Every **required** leaf is AND. `RELIABLE_PRODUCT` is deliberately distinct (restart continuity and latency/uptime). A 200 health response proves **neither** OAuth nor ChatGPT connectivity. No second StateVault writer, Gold role or MCP tool.

## Backward-derived intermediate and local DoDs

| Group | Leaf IDs | Local or live acceptance metric | Owner |
| --- | --- | --- | --- |
| Build/config | P01, P02 | Node 22.24.0, clean install exit 0; Frankfurt/Free, one instance, auto-deploy off | Git/Render source |
| Default denial | P03, P04 | local and live: health 200; MCP 503; PRM hidden (404) while sealed | Ingress / Render operator |
| Discovery/identity | A01, A02, A03 | PRM 200 **only when gated**; unauthenticated MCP 401 with metadata; real external consent/revocation witnessed; false token acceptances = 0 | M2 + real issuer |
| MCP interoperability | A04 | headless tool list exactly `['ikant_turn']`; negotiated UI adds only `ikant_render` and one canonical resource; official client and real client traces separately observed | Protocol / workspace |
| Live security/provenance | E01, E02 | zero successful unauthorized/cross-tenant requests, zero private logs; signed subject matches actual deployed SHA | Reviewer |
| Live client/rollback | E03, E04 | operator restores a prior release, real ChatGPT two turns + no second write on retry; 100-turn stress separately | Release / workspace |
| Post-pilot optional | O01, O02 | restart replay reliability and cold-start SLO, only if claimed by product | StateVault / product |

**Metric denominator:** no pass from absence of tested cases; record request count and explicit failures. A single critical security violation fails that leaf. A source-only assertion or synthetic EdDSA fixture never satisfies a live/OAuth leaf.

## Operator checklist

- [ ] **SOURCE** — pin exact main/PR HEAD and review diff; test `npm ci --ignore-scripts` under Node 22.24.0 and signed artifact on that SHA.
- [ ] **SOURCE** — review `render.yaml`: `region: frankfurt`, `plan: free`, `autoDeployTrigger: off`, `numInstances: 1`.
- [ ] **TARGET_RUNTIME** — run `node --test test/render-ingress.test.mjs test/render-oauth-resource.test.mjs`, `node scripts/k3-render-readiness-check.mjs`, and `node scripts/k3-post44-gate.mjs`.
- [ ] **TARGET_RUNTIME** — run `node scripts/k3-post44-mutants.mjs` and record killed/surviving counterexamples.
- [ ] **EXTERNAL S0** — service owner independently authorizes manual staging in Render, confirms real Frankfurt/Free/resource association and actual deploy SHA; `GET /healthz=200`, `POST /mcp=503`.
- [ ] **EXTERNAL S1** — identity owner provisions a real OAuth authorization server with user consent, PKCE S256, issuer metadata, audience, scope, revocation and compatible signed JWT profile. A local pinned public key is **not** OAuth consent.
- [ ] **EXTERNAL S1** — reviewer explicitly enables `gated`, probes protected-resource metadata and 401 challenge, negative caller/tenant tests, and one-tool discovery. Never embed credentials in Git.
- [ ] **EXTERNAL S2** — verify source-to-live artifact provenance, exercise actual Render rollback, witness native ChatGPT connection (two new turns + retry), then conduct a separately defined 100-turn trial.
- [ ] **POST PILOT** — require real restart recovery and cold-start SLO before representing the service as continuous or reliable.

## Smallest semantic delivery chain

1. Contract and measurable DoD leaves (this file and machine [contract](../contracts/k3-post44-minimal-deploy-dod.json)).
2. Explicit Frankfurt/Free default while leaving public ingress sealed.
3. OAuth **resource-server discovery only**, in gated mode; no issuer, consent, rollout or token issuance.
4. Native HTTP oracles and real source-mutation falsifiers, then independent GitHub CI against exact PR SHA.

## Important protocol boundaries

The MCP gateway owns `2026-07-28` requests; the Render adapter merely proxies to loopback M2. In gated mode a public HTTPS `/.well-known/oauth-protected-resource` (also `.../mcp`) advertises the separately configured authorization server, scope `ikant:turn` and resource `https://<Render hostname>/mcp`. HTTP 401 identifies this metadata; no local `/authorize`, `/token` or fake authorization-server metadata is added. JWT signature/expiry/issuer/scope checks remain with the existing M2 verifier; real issuer interoperability, consent, key rotation and revocation remain external AND leaves.

Free services can suspend and lose ephemeral state. Exactly-once **across restarts is NOT_ATTESTED**. Local signed receipts do not establish external truth, current ChatGPT use, or durable conversational identity.

References: [Render Blueprint schema](https://render.com/docs/blueprint-spec), [Render Node version](https://render.com/docs/node-version), [Render free limits](https://render.com/docs/free), [MCP authorization](https://modelcontextprotocol.io/specification/2026-07-28/basic/authorization).

## MCP Apps profile — scoped candidate

Keep the headless one-tool check and the original external gates. Add a negotiated UI journey with `ikant_render`, one canonical resource and actual native display; verify cold start, expiry, supersession, lost presentation and restart without cognitive retry.
