# P0 OneShell: deterministic software proof and external field gate

This dossier is a **source/runner candidate**, not a claim of installed ChatGPT UI.
The pinned baseline is PR #2 on `Luke883i/iKant-EDU`; preserved 17 Gold,
one core, one writer, one canonical `project/PROMPT.md`, no new roles or approvals.

## Reticular DoD

`G = S1 AND S2 AND T1 AND T2 AND T3 AND X1 AND X2 AND X3`.
All leaves are noncompensatory; see `contracts/p0-oneshell-reticular-dod.json`.

SOURCE: a runtime-produced `structuredContent.oneshell` must preserve exactly
`slots.A === answer`, six ordered regions, no model text promoting authority,
and a core-verified local receipt. The runtime preflights the renderer **before**
the single state commit; re-verifies after commit; retries with the same
`requestId` produce `ALREADY_APPLIED` and **no second A**.

TARGET_RUNTIME: an **independent wire client** in
`test/p0-independent-wire.test.mjs` spawns real Node stdio and local HTTP
processes, sends genuine JSON-RPC requests, independently calculates SHA-256 of the canonical NFKC/whitespace-normalized request and exact returned answer,
checks spoofed embedded headings, negative bearer/origin/pseudo-principal and
same-key replay. It imports no iKant implementation. This is *not* the official
MCP SDK, and loopback HTTP is *not* a remote ChatGPT connector.

Caveat: Without a client-supplied `requestId`, a repeated request can still
run another turn. No blanket at-most-once guarantee is asserted. The local hash
receipt is **self-issued**: integrity does not mean third-party attestation.

## External field acceptance — not simulated by CI

1. An independent publisher/operator verifies the Git commit and that the exact
   `project/PROMPT.md` bytes were installed in a real ChatGPT Project.
2. Observe a new chat **without** an `ikant_turn` connector: A must identify
   HOST ChatGPT, ESITO `NOT_RUN | HOST_ONLY`, and PROVA must not invent a receipt.
3. In a separately authorized chat with a **genuinely connected** MCP client,
   capture the actual tool invocation ID and returned `structuredContent.oneshell`
   and check the six displayed slots against the exact server output. A pasted
   JSON object is a negative control, not a tool result.
4. With an official SDK client and an independent human evaluator, verify the
   supported transport and that the person can identify which actor actually
   answered. Record failures, source SHA, reproducible environment, timestamp,
   and a separately reviewed result.

Until these external witnesses exist: `BLOCKED_EXTERNAL` and
`product_go=false`. GitHub CI green is no substitute for native host delivery,
human cognition quality, deployment authorization or signed provenance.
