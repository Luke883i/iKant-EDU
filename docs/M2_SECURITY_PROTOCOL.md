# M2 — Protocol and security, bounded source/runtime candidate

**Status:** local-engineering candidate pending same-HEAD GitHub CI. **M2_GLOBAL: BLOCKED_EXTERNAL.** This is a defensive opt-in experiment, not a public endpoint, production identity layer, or ChatGPT plugin.

## The exact promise

A known individual can send a protocol-correct, short, ephemeral text turn and receive an individually scoped original answer through an explicitly constrained MCP boundary. The gateway admits no remote memory export, media, feedback, persistent archive, scheduler or privileged tool; it does not make the neural model transparent.

`M2_LOCAL = PROVENANCE ∧ PROTOCOL ∧ IDENTITY ∧ MINIMALITY ∧ ADVERSARIAL_ORACLES`

`M2_GLOBAL = M2_LOCAL ∧ OFFICIAL_CLIENT ∧ AUTHORITY_EXTERNAL`

[16 leaf machine contract](../contracts/m2-security-protocol.json) · [5-step linear roadmap](../contracts/m2-linear-roadmap.json). Every SOURCE/TARGET leaf requires positive/negative runtime oracles. None can average away a missing EXTERNAL leaf.

## Legacy preserved / modern candidate

The existing `src/server.mjs` still advertises `2025-06-18`, the original **11 tools**, stdio, and authenticated loopback. It remains the local M1 owner.

The *separately imported* `src/m2-loopback.mjs` speaks a limited `2026-07-28` JSON-RPC Streamable HTTP subset on `127.0.0.1` only, at `POST /mcp`. It uses per-request `_meta` and required HTTP protocol/method/name headers. It implements `server/discover`, `tools/list`, and one `tools/call`: `ikant_turn`, with `text`, mandatory `requestId`, optional `session`. It does **not** implement old initialize, resources, SSE subscriptions, MRTR, server-to-client requests or a version-negotiating dual-era endpoint. The cache and serverInfo are self-reports, not authority.

**Individual principal:** `src/m2-identity.mjs` verifies a pinned Ed25519 `at+jwt` against strict issuer, audience, subject, current expiry, key id and the exact `ikant:turn` scope. An issuer/subject pair yields a stable private StateVault scope. Tokens are never accepted in tool arguments. Test fixtures are self-generated, **not OAuth 2.1 user consent**, federated identity, JWKS rotation, revocation or a real authorization server. Never enable external bind by changing an environment variable or placing a TLS proxy in front of this candidate.

The only known safe operator use is an isolated local harness with a separately authorized verifier and synthetic credentials. Do not commit private keys or tokens, including fixtures outside temporary test memory.

## Testable acceptance checklist

- [ ] Immutable Git parent/base plus candidate HEAD/TREE readback; M1 and R10 suites unchanged.
- [ ] `npm test`: latest unit and native behavioral positive/negative cases.
- [ ] `node scripts/m2-contract-check.mjs --check`: full AND graph, no cycle/missing leaf/false EXTERNAL PASS and truly linear roadmap.
- [ ] `node scripts/m2-mutants.mjs`: nine physical mutants killed after green named preimages, no syntax-invalid substitutes.
- [ ] Verify modern discovery; exactly **1/11 tool** visible; replay no second A or state increment.
- [ ] Reject forged/expired/foreign-audience tokens, origin/host/header/version mismatch, private tools/flags and oversized requests.
- [ ] Pinned official SDK v2 client test negotiates the modern era and verifies one turn/retry (third-party SDK software in target CI, not a real external user).
- [ ] All mandatory target-native CI jobs green on **one** verified SHA, then independent human review.
- [ ] Never label the CI source receipt as real issuer/OAuth, official SDK interoperability, M3 release or M4 ChatGPT connection.

## Next external (non-repo-controlled) AND leaves

**X01:** an independently run official 2026-07-28 MCP SDK client covering the actual supported subset. **X02:** customer/enterprise authorization server, RFC9728 Protected Resource Metadata, audience/issuer and revocation checks, actual user consent and privacy/security review. **X03:** separate authorized endpoint/TLS staging, per-user active client traces, adversarial denials and independent release approval. Those cannot be closed by synthetic JWTs or local Node fetch.

Authoritative references: [2026-07-28 changelog](https://modelcontextprotocol.io/specification/2026-07-28/changelog), [server discovery](https://modelcontextprotocol.io/specification/2026-07-28/server/discover), [Streamable HTTP and headers](https://modelcontextprotocol.io/specification/2026-07-28/basic/transports/streamable-http), [Authorization](https://modelcontextprotocol.io/specification/2026-07-28/basic/authorization).

**Rollback:** revert the semantic M2 commits in reverse order. Legacy M1 remains unchanged; the candidate creates no new database schema, exposed port, user, token issuer or deployment by default.
