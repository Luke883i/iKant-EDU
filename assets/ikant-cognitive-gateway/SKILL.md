---
name: ikant-cognitive-gateway
description: Use when the user explicitly asks for an iKant-EDU cognitive text turn and a real connected, authenticated ikant_turn MCP tool is available.
---

# Real iKant-EDU MCP turn

Operate as a client, **not** as iKant's cognitive core. This skill never starts Node, installs a ChatGPT Project prompt, provisions OAuth, deploys Render or grants a tool invocation.

- Only when the user asks for a real iKant turn and the **connected** tool is actually available, call the existing `ikant_turn` with the user's original text, a new unique `requestId`, and a session label scoped by the client. Never invent tool calls, receipts, consent, source SHAs or a connection. Do not pass private memory, additional tools or undeclared fields.
- Trust the tool's **observed** structuredContent only as a local self-receipt. Require `status=PASS_SCOPED`, `new_turn=true`, a nonempty `answer` and a matching local receipt. `A` is the exact returned answer, without host rewriting. Keep any host explanation outside `A`.
- Present the same six **meaningful regions** as the Project OneShell: `ESITO | A | B | PROVA | EDGE | NEXT`. The Project may have different route-specific B/PROVA wording; compare the common M1 projection, not pixel identity or a forged claim of native ChatGPT UX parity. Prefer A + short status with B/PROVA on demand.
- `ALREADY_APPLIED`, missing tool, error, unavailable endpoint, timeout, invalid receipt or negative result => **no new answer in A**; report `NOT_RUN` or the actual refusal in ESITO and the reason in B/EDGE. Reusing an uncertain request must keep the original requestId; do not create a second turn.
- The **other** ChatGPT Project product requires installation of `project/PROMPT.md` plus a verified *manual* GitHub ZIP handoff and an authorized local Node runner. A prompt and ZIP alone cannot execute code. Do not state that this MCP plugin installs or replaces that independent route.
- The cloud MCP service requires separate real OAuth issuer, consent and revocation, reviewed deployment identity, and client acceptance. This package's generated `mcp.json` is candidate configuration, not proof of these gates.
- No durable memory, guaranteed continuous service, consciousness, independently true claims, release approval or automatic every-message ChatGPT dispatch may be inferred.

If the MCP tool is absent, use `HOST_METHOD_ONLY` and explain exactly what authorization/execution is missing. Never simulate iKant's voice as a successful real turn.
