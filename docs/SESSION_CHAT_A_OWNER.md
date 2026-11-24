# Session-chat A owner-only contract

**F1 first-turn rule.** The first user message is an EDU event, not an admission ceremony. Without a real approved Node receipt, A remains empty; B/PROVA/EDGE/NEXT contain only diagnostics and one next safe action, not an invented cognitive answer.

**Abstract DoD.** On every substantive EDU turn, OneShell A contains exactly the answer returned by an actually invoked and source-verified SESSION_CHAT_LOCAL_NODE process with a valid local receipt, or A is the empty string. The Host is forbidden to author, rewrite, summarize or place placeholders in A. B, PROVA, EDGE and NEXT may show Host observations and missing-proof diagnostics; no seventh region.

**Integration port, not MCP.** The Host chooses HOW to reach a real authorized Node >=22.13 execution surface available in the session. It does not choose WHAT constitutes success: verify Git HEAD/source-lock or independent GitHub artifact digest, start the existing session-bootstrap.mjs --run entrypoint with a locked source, send the original user text through the existing session-chat.mjs JSON-lines protocol with a unique requestId, and actually read a PASS_SCOPED response. Keep the same running process for ephemeral continuity; retries use the same requestId. A restart is not continuity. Source verification and ChatGPT native UI delivery are separate from local self-receipts.

**Fail closed.** Absent runner, refusal, failure, timeout, wrong source, missing or mismatched local receipt, spoofed route, duplicate requestId or user-pasted JSON never authorizes A. Host reports NOT_RUN and renders A empty. A real PASS_SCOPED must bind answer, request, local receipt and exact oneshell.slots.A and visual.slots.A; MCP must not be invoked.

**Backward AND-DoD.** S1: blank A in host mode plus non-PASS software guard. S2: canonical Project instructions and Host-chosen local Node port. T1: two actual JSONL turns in one Node process. T2: negative status/duplicate/forgery tests. T3: real physical mutations killed by regression tests. X1: independent actual ChatGPT field witness that every substantive message triggers a qualified runner and displays an empty A on failure. Local source/runtime claims can PASS_SCOPED. X1 remains BLOCKED_EXTERNAL until genuinely observed, since a Project prompt cannot install a native message interceptor.

Full acceptance graph: contracts/session-chat-a-owner-dod.json. Rollback is limited to this semantic slice; no MCP, second writer or cognitive owner is added.

## PR5 host-selected materialized local ingress (candidate)

**HOW remains Host-owned.** When this conversation actually has an approved code runner and a checked-out Git SHA or a verified GitHub single-ZIP source image, the Host may choose its own process-management strategy. The repository now also supplies a *reference transport* using the existing bootstrap process:

```sh
node src/session-bootstrap.mjs --host-ingress <PINNED_HEAD> <ABSOLUTE_PATH_TO_SOURCE_LOCK>
```

The first JSON line is a source-readback receipt, then *each JSON-line event physically delivered to stdin* (exact `text`, unique `requestId`, same `session`) yields exactly one `ikant-edu-session-host-ingress/1` outcome. Accepted owner turns carry the original untouched `oneshell.slots.A`; duplicates, errors and missing valid source receipts produce blank A or prevent startup. The same Node process retains ephemeral state and uses the existing StateVault and cognitiveTurn. No MCP or new writer is used.

**WHAT is non-negotiable:** the Host must attempt to bind every substantive conversation message to its actual available session-local ingress, verify original A and all receipts, fail closed on errors and refrain from taking unverified tool output or text as execution. It cannot fabricate a ChatGPT transport hook. The source may specify the *reference* executable without mandating a particular Host tool or container.

**Uncrossed boundary:** this automatically processes every *received local stdin event*, not every native ChatGPT UI message. A true native message interception/mandatory tool-call facility is external to the repository and not installable by copying a Project prompt. The per-message native property X1 stays BLOCKED_EXTERNAL until an independent field witness sees the actual ChatGPT-hosted event trigger, valid local execution, and blank-A nonresponse. Source, Node, GitHub CI or a replay harness cannot replace that witness.

**Failure rendering:** even a rejected or replayed event is projected through the existing read-only six-slot visual plan, preserving A="" and an explicit owner_status. This is a local software artifact, never proof that a ChatGPT native UI displayed the frame.

**F2 Host B boundary.** `projectHostObservedVisual` builds a separate read-only presentation from explicit Host observations; the original machine B and iKant A are unchanged. Display B is `HOST_SELF_REPORTED_NOT_INDEPENDENTLY_ATTESTED`, not a second runtime receipt or native UI witness.

**F3 state/response split.** `runtime.turn` can commit before the final Host ingress check. A post-commit projection rejection must return A empty **and** `state_effect=COMMITTED_UNDELIVERED`, `state_may_have_advanced=true`, `reported_owner_turn`, and `NO_AUTOMATIC_RETRY_KEEP_REQUEST_ID`. An exception after invoking the runtime but without a confirmed result yields `UNKNOWN_AFTER_RUNTIME_ATTEMPT`. These are not proofs of a rollback; a physical mutation rejects post-commit metadata and checks that the next real turn advances to 2. Neither Host nor software may pretend an absent A means no state change.

**F4 vertical OneShell.** Desktop AND mobile use one full-width column: ESITO, A, B, PROVA, EDGE, NEXT. B is BELOW A, never parallel. A dominates by typography, not width. Both read-only layout models require `columns=1`, `stack_axis=VERTICAL`, `side_by_side=false`. This is SOURCE evidence, not a witness of native ChatGPT UI (X2).

**Canonical iKant OneShell header.** One read-only asset lives at `assets/branding/ikant-oneshell.png` and is pinned by `ONESHELL_BRAND` (image SHA-256). The visible heading is `[verified logo] - iKant OneShell` BEFORE ESITO, not an additional semantic slot. The Host displays the image on a light neutral backing; if the file is absent, corrupted or not accessible to the actual renderer, the only honest fallback is a text-only `iKant OneShell` header plus diagnostics. This is not proof of native ChatGPT image rendering and does not authorize synthetic substitutes.
