# K4 plugin MCP + ChatGPT Project: one core, two real product surfaces

> **MERGED SOURCE + TARGET-NATIVE CI ONLY; EXTERNAL ACCEPTANCE OPEN.** [PR46](https://github.com/Luke883i/iKant-EDU/pull/46) merged into [main at `245a2a5`](https://github.com/Luke883i/iKant-EDU/commit/245a2a5dc4665660505dbe4c81c085460bf34417). Local parity is scoped; the plugin and Project UI have not been jointly accepted in native ChatGPT. This is a subordinate delivery slice of
> [the single K0-K5 roadmap](../contracts/canonical-roadmap.json) and
> [K4 dual-surface AND-DoD](../contracts/k4-dual-surface-dod.json), not a
> new roadmap, release approval, native ChatGPT hook or substitute for PR45.
> Machine contract: [plugin/Project parity](../contracts/k4-plugin-project-ux-parity.json).

## A0 outcome and boundary

A person can use **iKant-EDU** either (E) through a ChatGPT Project after
installing `project/PROMPT.md`, obtaining the independently verified GitHub
single-ZIP **manual handoff** and authorizing a real local Node runner, or
(M) through a connected, authorized private MCP plugin invoking exactly
`ikant_turn`. Both paths consume `cognitiveTurn` and `StateVault` rather
than creating another model, memory writer or source of admission authority.

```text
  human --> ChatGPT Project + prompt -- manual ZIP -> verified local Node JSONL ---+
                                                                             |
                                                                             v
                                                                  cognitiveTurn + StateVault
                                                                             ^
                                                                             |
  human --> ChatGPT plugin -------- OAuth --> existing Render ingress --> M2 -+
                                                        (one ikant_turn)
```

E and M are **not interchangeable installs**. The prompt does not execute
Node or intercept every ChatGPT message. A ZIP upload is not a runner. A plugin
manifest is not a live deployment, a registered client or OAuth consent.
The repository defaults to a sealed gateway; the live staging mode is not independently verified. An authorized gated transition still requires PR45's
protected-resource, issuer, provenance, isolation and rollback gates.
No auto-install, auto-connect, auto-merge or public release is authorized.

### Reported staging availability does not imply a connected ChatGPT plugin

The service owner reports [public Render Free staging](https://ikant-edu-mcp-staging.onrender.com/), but its deployed Git SHA, actual `sealed`/`gated` mode, consent and native ChatGPT calls are **not independently attested**. Render Free can sleep after **15 minutes without inbound traffic**; the first request can time out during an approximately **one-minute** wake-up. Distinguish that temporary transport failure from deliberate **503 `MCP_NOT_ADMITTED`** in default `sealed` mode. Neither failure proves the other. See the [operator runbook](MCP_RENDER_GATES.md) and [K3 checklist](K3_POST44_RENDER_PILOT.md). No plugin, OAuth or deployment is configured by this disclosure.

## Implemented minimal infrastructure

The repository stores two flat, byte-preserved client inputs in `assets/ikant-cognitive-gateway/`; only the generated package uses the required `skills/ikant-cognitive-gateway/SKILL.md` hierarchy. The manual Project remains independent.

- `assets/ikant-cognitive-gateway/plugin.json`: portable private
  candidate manifest, no invented server URL or embedded secrets.
- `assets/ikant-cognitive-gateway/SKILL.md`:
  turn invocation and fail-closed OneShell delivery rules.
- `scripts/prepare-ikant-plugin.mjs`: local staging of the existing
  *remote* MCP endpoint into `mcp.json` using an independently supplied
  HTTPS `/mcp` URL and **explicit** OAuth client mode. Staging creates a
  plugin *candidate*, not a connection, a working credential or a ZIP.
- `src/shared-ux-projection.mjs`: read-only, conservative **common M1
  text-only semantic UX** projection from actually executed Node outputs;
  does not intercept chat or substitute for owner-native receipt checks.
- `test/k4-plugin-project-shared-ux.test.mjs`: real local M2 HTTP
  `tools/call` and session-chat Node runtime, same scoped principal,
  request, two turns, retry, receipt/state and OneShell semantic comparison,
  negative/forgery and unauthorized-tool checks.
- `test/prepare-ikant-plugin.test.mjs`: no endpoint, bogus or insecure
  endpoint, missing OAuth mode/client, accidental overwrite all rejected.

Run only in a pinned, authorized checkout with Node >=22.13. These checks exercise the local M2 HTTP and Project Node adapters, not the actual ChatGPT client:

```sh
node --test test/k4-plugin-project-shared-ux.test.mjs test/prepare-ikant-plugin.test.mjs
npm test
```

## Staging the plugin AFTER independently authorized service preparation

The **service owner** must first prove the real deployed URL, matching signed
build subject, OAuth authorization server/PKCE, per-user scopes, consent,
revocation, single cognitive tool and profile-bound presentation, and negative cross-tenant cases. Then, for an
operator who has reviewed the authorization-server client-registration mode:

```sh
node scripts/prepare-ikant-plugin.mjs \
  --endpoint=https://REAL_REVIEWED_HOST/mcp \
  --oauth-mode=provided \
  --client-id=PUBLIC_REGISTERED_CLIENT_ID \
  --out=/private/new/ikant-plugin-candidate
```

`provided` is an example **only**. `dcr` or `cimd` may be selected only if
the actual independent issuer and client support that mode. Do not supply
private keys or client secrets in this CLI, Git history, packages or chat.
The generated `mcp.json` is **configuration data**, not an attestation. The PR46 repository contains a **template and generator**, not a verified live `mcp.json` or a packaged, connected plugin.
Package/upload only through a separately authorized Plugin Creator flow,
verify the connected tool list, and keep the plugin private until reviewed.
Do not call the example hostname above a deployable endpoint.

## Selected OAuth path after PR48: WorkOS CIMD (separate external acceptance)

The private ChatGPT plugin candidate is generated only after a **real**
WorkOS AuthKit environment, exact resource indicator, user consent, approved
`gated` Render service and independently checked live `ikant_turn` tool
discovery. WorkOS CIMD usually provides `openid offline_access`, not an
automatically granted custom `ikant:turn` scope; the WorkOS verifier maps
only an authentic, user-consented, exact-audience **ChatGPT client** token
to the bounded internal capability.

On an approved, pinned checkout after live source, OAuth and tool acceptance:

```sh
node scripts/prepare-ikant-plugin.mjs \
  --provider=workos \
  --endpoint=https://ikant-edu-mcp-staging.onrender.com/mcp \
  --oauth-mode=cimd \
  --out=/operator/new/private-ikant-plugin
```

The result remains **CANDIDATE_ONLY**. Hand the directory to
Plugin Creator through the authenticated/private plugin save flow only
after verifying the exact endpoint; then install it in ChatGPT and observe
two tool turns, one replay and the genuine client-visible OneShell.
Generated manifests do **not** configure an OAuth tenant, publish a plugin,
grant login/consent or prove native UX. See the
[Render and WorkOS operator runbook](MCP_RENDER_GATES.md) for the source/real
token boundaries and the required safe rollback.

## Semantic UX parity and what it does NOT prove

`normalizeSharedUX` accepts these two data sources **only from observed
runtime outputs**:

1. `SESSION_CHAT_LOCAL_NODE`: the actual `createSessionChatRuntime.turn`
   envelope, its existing `oneshell.slots.A`, `visual.slots.A`, receipt and
   persistence.
2. `LOCAL_MCP_SOFTWARE`: the actual authenticated M2 `tools/call` response
   `result.structuredContent`, receipt and persistence.

It rejects incorrect schema, route, replay with a new answer, mismatched
answer hash, malformed receipt, non-ephemeral mode, and forged Project A.
The projection uses a six-region compact OneShell and **does not change**
the existing route-specific originals. The common `ESITO/A/PROVA/EDGE/NEXT`
meanings and receipt hashes must match for the same M1 turn; channel-specific
B/PROVA wording, authentic ChatGPT rendering, display accessibility and
user comprehension are **outside** this local equality claim.

**Local test acceptance:** two distinct calls, identical projected complete
frames, exact A, byte-identical core receipt/state, zero second answer/write
on duplicate, one M2 tool, negative probes denied.

**Global UX acceptance (NOT_ATTESTED):** an independent operator must install
the Project prompt + verified ZIP and run Node in a real ChatGPT Project;
another must establish real OAuth consent and install the private MCP plugin
in a real ChatGPT client. Capture two new turns plus one retry in each route,
actual client invocation IDs, authentic response bytes and user-visible
screens. A separate paired independent evaluator must compare six-region
meaning, exact A/evidence identity, errors, accessibility and onboarding;
a local test, screenshot mock or self-reported Host text is insufficient.
No claim of automatic every-message dispatch or session persistence across
restarts is allowed. K4's separate 100-turn real-client reliability trial and
K5's independent human value study remain mandatory at their own gates.

## Adjacent owners and evidence provenance

For the historical sequence and why the single-core boundary was retained, see the [PR1–46 trajectory](DEVELOPMENT_TRAJECTORY.md). The [Project field owner](EDU_PROJECT_ACCEPTANCE.md), [post-PR44 OAuth-resource pilot](K3_POST44_RENDER_PILOT.md) and [complete document register](DOCUMENTATION_REGISTER.md) are separate from this local presentation projection. The single active plan remains [K0–K5](../contracts/canonical-roadmap.json); no source link grants actual deployment, native UI access or independent UX outcomes.

## Falsification and rollback

**Counterexamples:** prompt-only response attributed to Node; ZIP without
independent digest; lost Node runner; `ikant_turn` absent or private tool
visible; unconsented token; corrupted response hash; replay emits fresh A;
cross-tenant state; sealed service falsely declared connected; model changes
the core answer; generated plugin URL assumed live; native UI equality
inferred from Node projection. Any accepted critical counterexample refutes
the claimed gate. Source/unit negatives are not live security penetration tests.

**Rollback:** close/revert this source PR without altering core or handoff;
remove the staged plugin package; independently disconnect installed MCP,
revoke grants and reseal Render if already deployed; Project removal and
runner stop are separate operator actions. Neither action is authorized
by source documentation.

## MCP Apps profile — scoped candidate

MCP Apps candidate P1: one cognitive `ikant_turn`; optional model-visible `ikant_render` and one canonical HTML resource only after UI capability. The original A and receipt remain exact; Host notes are HOST_REPORTED. Current original is recoverable for its original 60 s lifetime until superseded, within 4 sessions per principal / 32 globally; older server references are denied. Actual Host remount, SDK UI interoperability, Render Free cold start, OAuth and independent review remain blocked; no cross-restart cognitive retry. P2 historical server recovery reopens if actual Host retention fails or owner requires it. The canonical profile is [K4 parity contract](../contracts/k4-plugin-project-ux-parity.json).
