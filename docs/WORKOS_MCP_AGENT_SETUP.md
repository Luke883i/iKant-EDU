# WorkOS management MCP — Codex project-only connection

> **Scope:** This file is a Codex *client* configuration for the existing
> WorkOS management MCP server, not the iKant application MCP server or an
> OAuth issuer. It contains no login credentials. See the [official setup
> guide](https://workos.com/docs/mcp), section **Codex CLI → Project-only setup**.

## What changes when this PR is merged

Codex can discover the WorkOS server at `https://mcp.workos.com/mcp` **only**
when started in a **trusted checkout** of this repository. The committed
[`.codex/config.toml`](../.codex/config.toml) defines the server endpoint,
not permission to manage the WorkOS account. Do not commit API keys or tokens.

## One-time authentication on your own computer

Open a terminal in the root of your `iKant-EDU` checkout, where Codex CLI
is installed, then run:

```sh
codex mcp get workos
codex mcp login workos
codex mcp list
```

1. `get` confirms Codex read the correct **project** server definition.
2. `login` opens the actual WorkOS Connect OAuth sign-in/consent screen.
   Complete sign-in and consent in your own browser. The coding agent cannot
   enter a password or approve consent for you.
3. `list` shows the endpoint/auth method. Restart any already-running Codex
   session so it can initialize the authenticated connection.
4. In Codex, request a **read-only** inventory of the WorkOS *sandbox/staging*
   environment first. Require an actual successful WorkOS tool response
   before treating the connection as verified.

**Troubleshooting:** if Codex shows `MCP startup interrupted`, check
`codex mcp get workos`, repeat `codex mcp login workos` in your
normal host terminal, then restart the coding session. WorkOS team admins can
disable MCP access or restrict writes and production.

## Trust and boundaries

- WorkOS management access inherits the logged-in dashboard user's role,
  acting on one environment at a time. Keep **production** and destructive
  operations subject to separate explicit review.
- This remote server **manages WorkOS**; the iKant runtime remains on
  `https://ikant-edu-mcp-staging.onrender.com/mcp` and must stay `SEALED`
  until independently authorized. Configuring WorkOS does not unseal Render,
  install a ChatGPT plugin or verify a real token.
- The ChatGPT Project chat does **not automatically inherit Codex's**
  `.codex/config.toml` or OAuth session. A separate ChatGPT connector/plugin
  installation and its own OAuth consent are necessary for this chat.
- To roll back project-level discovery, revert this PR. To revoke access,
  disconnect the authorized WorkOS client/grant from the provider and the
  local Codex credential store according to their supported controls.

**Evidence statuses:** Git definition can be `PASS_SCOPED`; the effective
local Codex connection and OAuth login are `NOT_RUN` until a user-owned
host terminal and WorkOS consent complete. A merged Git commit is never an
authentication receipt.
