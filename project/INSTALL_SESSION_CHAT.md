# New ChatGPT Project — iKant-EDU session-chat

## Install (human action, not automatic)

1. Create a new ChatGPT Project. Copy the **exact** contents of [PROMPT.md](PROMPT.md) at the target pinned Git HEAD into its **Project instructions**. Repo merge does not install this file.
2. Connect a source reader for `Luke883i/iKant-EDU` if available. A GitHub connector that reads source is **not** a local Node runner; a runner that executes Node is **not** automatically connected to GitHub. Grant only permissions intentionally needed.
3. Open a new chat and ask a substantive EDU question. The Host must probe available execution/file/source tools instead of assuming. With no runner or no way to transfer verified bytes, it should still answer usefully as `HOST_METHOD_ONLY | NOT_RUN`.
4. With **both** source and runner tools, read and pin the GitHub main HEAD and materialize an exact checkout or verified ZIP/file packet. Check Node >=22.13, git and file access. Do not execute arbitrary downloaded scripts before verifying source identity with independent trusted transport.
5. After materialization, execute `node src/session-bootstrap.mjs --probe`; then `node src/session-bootstrap.mjs --run <PINNED_HEAD_SHA>`. For a ZIP without .git, supply a locally materialized source-lock JSON holding `SOURCE_FILES` and their Git blob SHA-1 values from the **same** independently observed GitHub HEAD. Run `--run <PIN> /absolute/path/lock.json`. Never claim a locally authored lock proves GitHub origin.
6. Send a single JSON line `{"text":"Chi sei?","requestId":"turn-001","session":"chat-001"}` to the running process. Read the **first bootstrap JSON receipt**, then the exact `ikant-edu-session-chat-turn/1` output. Check original `answer` against `oneshell.slots.A` and `visual.slots.A`, receipts, origin and readback. Render A without rewriting, alongside a separately attributed Host report B. The UI rendering is not necessarily an official widget.
7. For a second turn reuse the same process and new requestId. An unconfirmed send is resolved using the same ID, never by blind retry. If the process restarts, the default ephemeral session is lost. Durable restoration is **opt in**: the operator separately configures `IKANT_SESSION_ALLOW_DURABLE=1` and an absolute private `IKANT_SESSION_DB_PATH`; each human-authorized turn uses `"persist":true`. The prompt, user message and tool arguments alone cannot set operator authorization.
8. Evaluate the actual ChatGPT host behavior: can the person distinguish original software A from Host B, and is the complete proof legible? Preserve the field witness. CI cannot prove Project installation, ChatGPT delivery, native persona or persistence outside the runner.

## Failure and rollback

If a required tool, PIN, source byte, receipt or readback is unavailable: **do not attribute original iKant voice**. Report the first specific missing leaf and continue as an honest helpful Host. Never treat MCP as an implicit route.

Source checks are read-only; bootstrap must refuse drift rather than replace Git HEAD in place. Revert PR3 commits for code rollback; updating a ChatGPT Project instruction requires a separate human action.
