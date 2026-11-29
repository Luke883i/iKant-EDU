# K4.EDU_PROJECT_FIELD_ACCEPTANCE — independent product-field acceptance protocol

> **FIELD PROTOCOL, NOT A SECOND ROADMAP.** The normative stage remains K4 in
> [`contracts/canonical-roadmap.json`](../contracts/canonical-roadmap.json), with
> the bounded graph [`contracts/k4-dual-surface-dod.json`](../contracts/k4-dual-surface-dod.json).
> Current actual ChatGPT Project installation/delivery: **NOT_ATTESTED**.

## Product boundary and authority

**K4.E — EDU Project** means the human-facing ChatGPT Project with manually
installed `project/PROMPT.md`, the separately installed presentation Sources,
independently verified one-ZIP handoff and *an authorized Node runner chosen by
the Host*. `HOST_METHOD_ONLY` and `HOST_LANGUAGE_RELAY` are operating modes,
not separate products. Project instructions do not grant a tool, install an
interceptor, start Node, render the actual native UI or authorize memory writes.
**NO_NATIVE_HOOK** is installed or claimed by the prompt.

**K4.M — MCP** means a separately authorized client using the M2 server and
real authorization and staging. Its current local allowlist is **only**
`ikant_turn`; MCP does not implicitly implement EDU `k2_command` operations.
The K4.M external route depends on real K2 identity and K3 deployment. K4.E
can be exercised without Render or K3 deployment if the actual ChatGPT Host has
a permitted, persistent Node execution surface.

**K4.P — Parity** means only the M1 text-turn intersection: for the same user,
session, inputs and consent, the same core answer, StateVault state and core
receipt. Different UI, envelopes, advanced tools, OAuth and explicit K2 command
lanes are NOT asserted to have full parity.

The separate [PR46 plugin/Project shared-UX contract](K4_CHATGPT_PLUGIN_PROJECT_PARITY.md) exercises two local Node/M2 turns and retry with the same six-slot **meaning**, not the actual ChatGPT Project display. The [development trajectory](DEVELOPMENT_TRAJECTORY.md) explains why separate field witnesses are required. Do not replace these K4.E or K4.M obligations with a matching local visual projection.

## Smallest independent EDU field witness

1. **Install and read back** exact Project instructions, presentation Sources
   and logo. Record each canonical file hash and current source HEAD. A ZIP
   upload does not automatically install a Project instruction or Source.
2. **Fresh handoff:** retrieve the current HEAD's successful GitHub artifact,
   verify run ID, artifact ID, expiry and independent SHA-256. Have the human
   upload ONE ZIP, then verify bytes before extracting any uploaded script.
   Failure: `HOST_METHOD_ONLY`, `A=""`, no imitated iKant voice.
3. **Real runner test:** observe Node >=22.13 available to this *actual* ChatGPT
   Host, run `src/session-bootstrap.mjs --probe`, then verified host ingress.
   Record two real user messages, distinct requestIds, exact Node receipts and
   display the original A unchanged. Repeat the ID: no second write/A.
4. **Causal cognition test:** with explicit user instructions, exercise K2.1
   evidence-family lineage, K2.2 precommit/outcome, K2.3 delta and K2.4
   next-choice consumption and rollback through the existing StateVault.
   Capture a *subsequent real EDU turn*, plus a revocation/reversal case.
5. **Actual ChatGPT UX:** independently observe the six OneShell regions,
   readable presentation and verified logo. A screenshot-only local HTML
   fixture is not a native ChatGPT UI acceptance witness.
6. **Publish a bounded evidence receipt:** Project configuration readback,
   file/ZIP SHA, event timestamps, Node process and version, requestId/receipt
   correlation, replay denial and separately witnessed UI. Do not publish
   tokens, private prompts, memory or user-identifiable information.

## Independent counterexamples and stop conditions

- The Host lacks runner permissions, a verified ZIP or authentic HEAD:
  **NOT_RUN**, `A=""`; no assistant-authored fallback in A.
- The relay is interrupted after a possible commit: record uncertainty and
  retain the same requestId. Do not pretend a rollback or automatically create
  another requestId.
- An EDU K2 command works in local Node but is not observed inside the actual
  Project: **K4.E COGNITION remains BLOCKED_EXTERNAL**, not PASS.
- A real MCP client successfully calls `ikant_turn` but the EDU Project is not
  installed: **K4.M does not close K4.E**.
- The local SDK or 100 synthetic calls pass but no real native ChatGPT MCP
  client was observed: **K4.M remains BLOCKED_EXTERNAL**. Separately obtain
  100 real-client turns and test actual restart behavior; ephemeral restarts do
  not guarantee durable replay.

## Acceptance and rollback

K4.E is complete only with **an independent actual ChatGPT Project witness**,
not CI or a host claim. Keep K4.M and K4.P independent. Global `K4 = K4.E
AND K4.M AND K4.P`, and global first unresolved K1 requirements remain open.
Rollback by stopping the local runner, removing Project instructions and Sources
and withdrawing claims; no MCP disconnection is a substitute for EDU rollback.
No public deployment, merge, OAuth identity or human signoff is granted here.

## K4.E · P1/P2 field readiness (subordinate, not new K0-K5 plan)

The five [bounded priorities](../contracts/session-chat-five-priorities-dod.json) are
K2 explicit commands, private post-turn diary, original A/OneShell/logo, exact-HEAD
ZIP availability and opt-in SQLite restart recovery. Source/native CI can show
local expected behavior and counterexamples; **every** real ChatGPT attachment,
reader UX, actual user consent and end-to-end recovery remains
`BLOCKED_EXTERNAL` until independently witnessed.

Positive field oracle: after the three pre-existing P0 prerequisites have
**separately** been witnessed, a human requests a K2 cycle and later rollback;
receives one original Node-owned OneShell A; grants the diary once for that
session; actually opens the attached digest-matching private report; sees a
verified logo or an explicit text fallback on desktop/mobile; retrieves a
nonexpired exact-HEAD ZIP; and, only if opting into durable SQLite, shows
turn 1 then 2 across different Node PIDs with a duplicate ID denied.

Counterexamples: quote-only K2 text becomes a write, missing diary grant still
creates a file, report file SHA changes but link is claimed, Host edits A,
invented browser screenshot/asset, stale artifact from a previous HEAD,
ephemeral process restart reported as memory, `persist:true` without a
real operator grant. Each invalidates the relevant local or field leaf.
No independent authentication, UI, consent, browser or data retention proof can
be produced by repository tests. Rollback: revert the additive field slice,
remove the optional schedule, return to ephemeral operation and the original
markdown/owner UI; preserve durable user data unless its owner separately
authorizes deletion.
