# iKant-EDU — single-ZIP offline handoff to a new ChatGPT Project

## SESSION_CHAT · Cinque percorsi utilizzabili (K4.E)

Questa sezione **non** riapre i tre P0 esterni (installazione Project effettiva,
dispatcher ChatGPT per ogni messaggio, continuita del processo Host). E una guida
di prova per i cinque percorsi gia eseguibili in Node; nulla qui installa un
intercettore nativo. Il contratto e
[`contracts/session-chat-readiness-dod.json`](../contracts/session-chat-readiness-dod.json).

| Priorita | Cosa chiedere all'Host nel Project verificato | Cosa puo davvero dimostrare |
| --- | --- | --- |
| **P1 K2** | "Registra questa fonte attribuita, preimpegna una previsione, poi confrontala con l'esito che ti fornisco, applica e revoca la revisione." | Solo un comando `k2_command` esplicitamente autorizzato da un utente e trasmesso all'**unico** runtime, seguito da un normale `turn` nella stessa sessione. Una fonte citata non diventa verificata. |
| **P1 diario** | "Autorizzo un report privato per questa sessione." | Solo `--host-language` con consenso utente **e** grant operatore osservati: un evento di diario **dopo** il turno. Un file `CREATED_SCOPED` non equivale a un allegato ChatGPT. |
| **P1 OneShell** | "Mostrami la risposta originale e le prove in modo leggibile." | Sei regioni in ordine, A invariata, R0 con logo PNG verificato o titolo testuale. Pixel, mobile e clic sul link richiedono l'osservazione reale del browser. |
| **P2 ZIP** | "Dammi il link allo ZIP della HEAD attuale." | Ricontrollare HEAD, run SUCCESS, ID, digest e scadenza **ogni volta**. Da PR50 il workflow tenta un refresh **settimanale** (lunedì 04:17 UTC) oltre al push e al workflow manuale. Lo schedule non garantisce disponibilita, il link richiede login GitHub. |
| **P2 recupero** | "Voglio mantenere lo stato dopo il riavvio" **solo se lo desideri**. | Default senza memoria durevole. Per SQLite occorrono grant operatore `IKANT_SESSION_ALLOW_DURABLE=1`, `IKANT_SESSION_DB_PATH` assoluto/privato e `persist:true` **in ogni evento** autorizzato. Un nuovo processo con stessa identita/sessione deve leggere lo stesso stato; nessuna replica automatica fra ChatGPT e Node. |

**Cinque controprove pratiche:** K2 senza richiesta o con altro `session`; diario senza
consenso o con SHA falso; logo alterato/A riscritta; artifact scaduto o di altra
HEAD; riavvio effimero spacciato per recupero e `persist:true` senza entrambe
le autorizzazioni. Ognuna deve fallire senza promuovere il prodotto a PASS.

**Un unico riscontro di campo** (non sintetico): annota `HEAD`, ID del run ZIP,
digest SHA-256, hash effettivo del logo, requestId/turn prima e dopo K2,
SHA del file diario letto dall'Host, `allegato_chat=CONSEGNATO` **solo dopo**
che l'allegato reale e accessibile, variante desktop/mobile e identita
della sessione riavviata. Se manca un riscontro scrivi `NOT_ATTESTED`,
non costruire URL o report "probabili". Conserva le prove private.

**Recupero reversibile:** in una cartella privata dell'operatore, avvia
`IKANT_SESSION_ALLOW_DURABLE=1 IKANT_SESSION_DB_PATH=/private/ikant.sqlite node src/session-bootstrap.mjs --host-language <HEAD> <LOCK>`.
Il dispatcher deve usare `persist:true` per ciascun nuovo `turn` e
`k2_command` di quella sessione: il prompt non imposta questi valori da se.
Prima di riavviare termina il processo; verifica poi stessa sequenza,
requestId duplicato negato e un nuovo requestId che continua. Se il test
di recupero non e possibile, usa la modalita effimera e **non** affermare
continuita fra processi. Non cancellare SQLite senza una decisione esplicita
del proprietario sui dati.

## First-turn protocol

> ATLAS_DESCRIPTOR: {"edition":"R9","path":"docs/ATLAS-iKant-EDU-CORA.pptx","bytes":228946,"sha256":"f7b13fbd355c0a0807376bc70cf3eed5b482f5bffc76fb3b31e1b10db35f18c0","git_blob":"f0e119f2ccabbd7af3fafd7d040d629fdc05505c"}

The Atlas is an illustrated introduction to iKant-EDU and CORA: purpose, architecture, research, evidence and limits. It is not a runtime dependency. The handoff builder reads the actual PPTX at the pinned HEAD and checks the descriptor; the ZIP carries only this verified guide. In H0, including the startup-only message "iniziamo", read this guide and the Git tree at the independently pinned HEAD through the authorized GitHub connector, verify the descriptor path and matching file blob/size, and show its HEAD-bound PPTX download link in B before ZIP upload. The `onboarding_atlas` descriptor on the first accepted runtime message is a recovery path only if not already shown. Neither orientation nor upload is a cognitive turn. If access or identity cannot be verified, report the gap; never invent a link or repeat the introduction. Historical evidence stays dated. Every relevant product, profile, architecture or evidence change requires Atlas review under the existing documentation-reader contract; do not mechanically repin historical results.

**Quick start (human):** install the pinned prompt, storyboard and logo once. Say "iniziamo" for orientation or ask a real question. Before upload show the Atlas and actual ZIP name with direct login-gated link. With no active core, A is empty and the Host displays `n/a - Core Runtime iKant non ancora attivo` as an availability label only. Download the ZIP, upload it once, then continue any original substantive question; no extra greeting. H0–H2 in `project/ONESHELL_PRESENTATION.md` are Host presentation steps, not runtime events. If verification or Node is missing, see EDGE and the single recovery action in NEXT. The ZIP updates verified local files, not installed Project settings.

1. **Install prompt (human).** Copy exact `project/PROMPT.md` from a fixed Git HEAD into new Project instructions. A merge does not install Project instructions.
2. **No container networking.** In this Project, the runtime container's DNS was unavailable in TEST1. The Host must NOT try DNS probes, git clone/fetch, curl, wget, npm install or retry. GitHub connector and filesystem runner are separate surfaces.
3. **Authenticated one-click link where supported.** Normally read `main` HEAD. For a clearly labelled pre-PR experiment only, explicitly select the candidate branch HEAD and label the output `CANDIDATE_TEST`, never production/merged. In either case, require a `SUCCESS` `Conversation Handoff Package` workflow run for exactly that SHA. Check a nonexpired `ikant-session-<FULL_SHA>` artifact and retrieve the GitHub-authenticated `artifact-url` and `artifact-digest` (SHA-256); the run summary prints both. Always show the exact artifact name plus `.zip` and its verified direct login-gated link if metadata allows; do not wait for a separate download request. If direct identity cannot be verified, link the real successful workflow run and instruct the user to click its artifact. Never invent a URL. With only authenticated run and artifact IDs, `verifiedArtifactLink()` derives the documented GitHub login-gated URL `/actions/runs/<run_id>/artifacts/<artifact_id>` after validating success, exact HEAD, ID association, expiry and digest. That does not prove the human's browser is logged in. A REST `archive_download_url` may require an Authorization header and is not a public direct download. Expired artefacts must be regenerated.
4. **One manual handoff.** The human downloads the **single artifact ZIP** and uploads that ZIP to ChatGPT. No nested ZIP and no copying large source outputs. GitHub Actions wraps the verified payload files into this archive.
5. **Self-contained Stage 0, one upload.** The GitHub ZIP carries the **20 pinned Node/runtime dependency files** (15 executable/dependency files and five read-only documentary reference files), four separately hashed Project setup documents (`project/PROMPT.md`, `project/ONESHELL_PRESENTATION.md`, `project/COGNITIVE_BACKLOG_PRESENTATION.md`, this guide), one read-only verifier, one verified logo and `source-lock.json` (**27 regular file entries**). The setup documents are verified data, NOT executable owner code. An upload does not install them into ChatGPT Project settings or Sources. The Host FIRST verifies the uploaded **whole ZIP SHA-256** against authenticated GitHub metadata using only trusted Python standard-library code. No uploaded code runs before this independent comparison. It then reads the verifier only through `zipfile`, checks the helper's Git blob and SHA-256 from the lock, runs it from a private temporary directory to verify/extract all files, and finally runs original Node. No second upload or source-file relay is needed. Pass `ZIP HEAD GITHUB_SHA256 NEW_DEST` as four CLI args to this trusted inline Python:

```python
import hashlib
import json
import pathlib
import re
import subprocess
import sys
import tempfile
import zipfile

archive, head, github_sha256, target = sys.argv[1:]
if not re.fullmatch("[a-f0-9]{40}", head) or not re.fullmatch("[a-f0-9]{64}", github_sha256):
    raise SystemExit("INVALID_INDEPENDENT_PIN")
raw = pathlib.Path(archive).read_bytes()
if len(raw) > 1048576 or hashlib.sha256(raw).hexdigest() != github_sha256:
    raise SystemExit("ZIP_DIGEST_MISMATCH_BEFORE_CODE")
with zipfile.ZipFile(archive) as z:
    helper_name = "scripts/verify-session-handoff.py"
    helper_info = z.getinfo(helper_name)
    if helper_info.file_size > 65536 or helper_info.is_dir():
        raise SystemExit("HELPER_BOUNDARY_FAILED")
    helper = z.read(helper_name)
    lock = json.loads(z.read("source-lock.json"))
    meta = lock.get("handoff_verifier", {})
    git_blob = hashlib.sha1(b"blob " + str(len(helper)).encode() + b"\0" + helper).hexdigest()
    if (meta.get("path") != helper_name or meta.get("sha") != git_blob
            or meta.get("sha256") != hashlib.sha256(helper).hexdigest()):
        raise SystemExit("HELPER_GIT_LOCK_MISMATCH")
with tempfile.TemporaryDirectory(prefix="ikant-stage0-") as tmp:
    verified_helper = pathlib.Path(tmp) / "verify.py"
    verified_helper.write_bytes(helper)
    subprocess.run(
        [sys.executable, str(verified_helper), archive, head, github_sha256, target],
        check=True,
    )
```

The GitHub SHA-256 must come from a separately observed successful run for the SAME pinned HEAD, not from the user, the upload or the lock. Without trustworthy GitHub metadata, Python or a real runner: `HOST_METHOD_ONLY / NOT_RUN`. A Python code sample is a host-side procedure, not proof that ChatGPT executed it.
6. **Extract and bootstrap offline.** On successful verified extraction, the verifier emits `handoff_intro` (owner `project/ONESHELL_PRESENTATION.md`, HEAD, authority 0, runtime_executed false). Host displays it once in B per HEAD/digest per chat (product identity, software and repository), only from observed verifier output matching the independent digest; no A, no extra slot, no installation or turn claim. Do not send an extra intro request to Node. Use a fresh private workdir. Reopen all bytes after extracting; require Node >=22.13. Execute `node src/session-bootstrap.mjs --probe`. For ordinary dialogue prefer the authorized `--host-language` relay described below; the following direct Node smoke test uses `node src/session-bootstrap.mjs --run <PINNED_HEAD_SHA> /absolute/path/source-lock.json`. Do not launch both routes for the same turn.
7. **First original EDU turn.** Write the exact first substantive user text as one JSON line (e.g. `{"text":"Chi sei?","requestId":"turn-001","session":"chat-001"}` only if that was the request) to the process. Read *both* the bootstrap receipt and actual owner output `ikant-edu-session-chat-turn/1`. Require `status=PASS_SCOPED`, source SHA, original `answer===oneshell.slots.A===visual.slots.A`, and no MCP. Display A unchanged as iKant's software answer and clearly separate Host commentary in B; ChatGPT UI rendering is not automatically attested.
8. **Continuity and recovery.** Keep the same running process with new unique request IDs. Retry an uncertain send with the original ID, never a blind new one. Process restart loses ephemeral context. Durable SQLite requires operator grant `IKANT_SESSION_ALLOW_DURABLE=1`, absolute private `IKANT_SESSION_DB_PATH` and human `persist:true` for each turn.

## H0 · Live-link discovery on every handoff request (Host)

A published handoff ZIP is **not permanently live**. The workflow's `retention-days: 14` is an upper retention setting, not a promise of availability, and an artifact URL is authenticated and may depend on the user's GitHub login. A successful run alone does **not** attest a reachable download. The immutable target is the current `main` HEAD; the artifact is a temporary distribution of that target, not a mutable file continuously refreshed under one URL.

When the user starts, asks for the direct link, or needs a new ZIP, the Host MUST **look up rather than recall**:

1. Discover the current `main` SHA from the authenticated repository connection. For a candidate branch, explicitly mark `CANDIDATE_TEST` and never pass it off as the merged `main`.
2. Find a **completed SUCCESS** `Conversation Handoff Package` run whose `head_sha` matches that SHA. Inspect its artifacts and require the named `ikant-session-<FULL_SHA>`, `expired === false`, an expiry later than lookup time, matching workflow run ID and HEAD, and a full `sha256:` digest from GitHub, not the uploaded ZIP. Choose a matching still-valid run/artifact pair; do not select merely the newest run without checking validity.
2a. **Execute discovery, do not delegate search.** Use the authorized GitHub connector GET `/repos/Luke883i/iKant-EDU/actions/runs?head_sha=<HEAD>&per_page=100`, then GET `/repos/Luke883i/iKant-EDU/actions/runs/<run_id>/artifacts` for matching successful runs (follow pagination if needed). The REST artifact `id`, `workflow_run.id`, `workflow_run.head_sha`, `name`, `expired`, `expires_at` and `digest` suffice with the authenticated run metadata. A missing summary output or unavailable local Node is not a reason to fall back: apply the same checks as `verifiedArtifactLink` directly to the observed metadata. Select newest valid run/artifact, not merely newest run. Perform this in the first H0 response; no link-only follow-up required.
3. Read the actual workflow `artifact-url` from its authenticated output or summary, or derive the documented URL through `verifiedArtifactLink` or the equivalent complete checks in step 2a, given matching authenticated run **and artifact** metadata. Present the **clickable, verified artifact link first**, with its SHA and digest, noting `GITHUB_LOGIN_REQUIRED` and `direct_file_access: NOT_ATTESTED`. This is not a statement that the user's browser has successfully downloaded it.
4. When direct artifact metadata or the link cannot be independently checked, do **not** manufacture the `/artifacts/<id>` URL. If the run itself is verified, provide the **actual run URL** `https://github.com/Luke883i/iKant-EDU/actions/runs/<real_run_id>` and explain **Artifacts → ikant-session-<SHA> → download ZIP**. Label the direct link `DIRECT_LINK_NOT_ATTESTED` and disclose any missing digest. A verified run link is navigational help, **not permission to execute** an unverified upload.
5. If the run is absent, failed, mismatched, expired, or deleted, write `HANDOFF_UNAVAILABLE`; never reuse a previous SHA or a pasted/user-supplied URL. The next safe action is to request a new `Conversation Handoff Package` run for the **current** `main` SHA, then repeat discovery. Do not claim that Host can dispatch Actions unless a real connected tool is authorized and used.
6. On receipt of the ZIP, enforce the independent digest and byte checks in Stage 0 **before any uploaded code runs**; missing digest, GitHub access, or runner means `HOST_METHOD_ONLY / NOT_RUN`, A empty. Neither a link nor a green CI closes the EXTERNAL human reachability gate.

**OneShell presentation:** keep the link and reason in B/PROVA/NEXT, never in A; the existing `project/ONESHELL_PRESENTATION.md` remains the sole layout owner. Use one compact link, not a list of guessed download endpoints. These instructions govern each handoff request; do not promise background monitoring or permanent retention.

## One maintainable source contract

`src/session-bootstrap.mjs` owns the sole normative `SOURCE_FILES` list. `scripts/build-session-handoff.mjs` computes its transitive ESM/local asset closure; missing modules, unknown dynamic loaders, external packages, dirty tracked files or changed blob bytes block publishing. A new runtime file belongs to this single `SOURCE_FILES` list. The bounded ZIP consumer verifies the exact runtime set, four Project setup documents, logo, read-only verifier and lock; none are extra state writers. Additional owner guards reject a second named `StateVault`, `cognitiveTurn`, `verifyLocalTurnReceipt` or SQLite access outside `src/store.mjs`. These are regression oracles, not proof that arbitrary future implementations cannot introduce another writer. The builder stages the Git HEAD blobs plus lock; GitHub Actions creates a single ZIP and exposes its authenticated artifact URL and digest without enlarging workflow permissions. The final Host verifies the user-uploaded ZIP against that independently sourced digest.

Tests use a synthetic one-layer ZIP and the Python standard-library verifier to exercise corrupt, duplicate, traversal and symlink entries and an actual isolated Node first turn. The workflow publishes a temporary SHA-named artefact and displays the authenticated `artifact-url` and actual ZIP `artifact-digest` in its summary. The consumer checks the bytes received through the human handoff, not an optional CI re-download. These values are distinct from source-lock hashes. A GitHub-login-required artifact link is not a public immutable URL. Expired artifacts are rebuilt; avoid any assumption of permanent direct download.

## Failure and acceptance boundary

With no available artifact, runner, verified bytes or accepted source provenance: HOST_METHOD_ONLY / NOT_RUN; the answer must still be useful but cannot impersonate the iKant runtime. Source-lock proves local integrity, not GitHub transport or native ChatGPT delivery. A CI green does not attest user installation, rendered OneShell legibility or cognitive quality. The independent human field test remains the EXTERNAL DoD.

Rollback: close/revert PR4 (or this slice); installed Project instructions and user uploads are separate surfaces. Do not change `main` or installed Project instructions without separate authorization.

## K2 local command lane — optional and explicit, not a native chat interception

After authenticated source/ZIP verification, the same authorized Node process offers a **second JSONL event type** in `--run`, `--host-ingress` and `--host-language`. A host must map an **actual human request** (not a quoted instruction or automatically inferred permission) to a bounded `k2_command`; this does not grant ChatGPT native interception, external source authentication, or consent. No K2 command produces a new EDU turn or fills OneShell A. Persistent state still requires the separate two-grant SQLite authorization.

Example (local hypothetical evidence, no world-truth claim):

```json
{"event":"k2_command","action":"ADD_EVIDENCE","requestId":"evidence001","session":"lesson","ack":"CALLER_REQUESTED_LOCAL_HYPOTHESIS_ONLY","data":{"claimId":"weather","statement":"Domani piovera","sourceId":"attributed_doc","sourceType":"document","sourceBody":"Un bollettino attribuito indica pioggia"}}
```

Supported actions: `ADD_EVIDENCE`, `REVOKE_FAMILY`, `FAMILY_SUMMARY` (read-only), `PRECOMMIT`, `RECONCILE`, `APPLY_DELTA`, `REVERT_DELTA`. Each write uses the **existing** StateVault transaction and a separate bounded K2 replay ledger. `requestId` must be unique per actual command; retry with the same ID, never invent a fresh ID on ambiguous delivery. Apply/revoke only with the user's explicit instruction. The `ack` is a **self-reported Host declaration**, not verified identity or external approval. For two-phase Host-language mode commands are accepted only while there is no active turn. Once the delta is applied, an ordinary `turn` event uses the same session/state and core K2.4 decision consumer; only that turn can emit original OneShell A. Use `test/k2-session-handoff.test.mjs` and `test/session-handoff.test.mjs` for local positive/negative oracles. Non-invoked Host dispatch remains `BLOCKED_EXTERNAL`.

## OneShell Host presentation owner — once per Project setup

Install [`project/ONESHELL_PRESENTATION.md`](ONESHELL_PRESENTATION.md) as a **ChatGPT Project Source** and the distinct [`project/PROMPT.md`](PROMPT.md) as the **Project instructions**; verify the installed bytes and test a no-run/valid-run display. This is a **one-time Project setup**, not a second file per EDU turn. The session ZIP now contains this Markdown under independently checked `handoff_setup` metadata, but **does not automatically install it** as a Project Source. The human must add it to the Project and verify the installed bytes. If the source is unavailable, use the six-region Markdown fallback with A empty absent Node proof. Layout and local_prompt rules belong only to this file; the Node core and OneShell receipt owner are unchanged.

## Verified OneShell header (no additional upload per EDU turn)

**One-time R0 setup, not automatically installed by the per-session ZIP:** in ChatGPT Project Sources, upload the actual canonical `assets/branding/ikant-oneshell.png` file from the pinned repository, not a pasted GitHub URL. Expected SHA-256: `8e8942acd7a3673bac453c4bedc50d73564e9c43e43a8995a8f07763bf47c15f`; expected Git blob: `cc6fa4eeb31ae76c4db35d8a571799c355014a1a`. The Host should read and hash the actual image when permitted, then render it using an available image-capable control even in `HOST_METHOD_ONLY`. The Markdown storyboard and logo are **two distinct Project Sources**, manually installed once; this is not a second handoff ZIP each turn. Repository visibility is PUBLIC at the verified PR38 merge; public GitHub links alone are not reliable visual assets for ChatGPT, nor proof that ChatGPT has installed, retrieved or rendered the logo. A successfully added source alone does not prove image delivery: test a no-run OneShell visibly; otherwise text-only R0 and EDGE. No Node execution or A authority follows from a logo.

The one ZIP includes the user-provided iKant emblem, optimized for a small header without changing its drawing. `src/oneshell-visual.mjs#ONESHELL_BRAND` owns the title `iKant OneShell`, image path, SHA-256, dimensions and accessible alt text. The Host should render `[verified logo] - iKant OneShell` ABOVE ESITO, inside the same OneShell enclosure, **not** as a seventh semantic slot. Since the source emblem is nearly black, display it on a light solid patch for reliable contrast on dark-mode screens. The Host may render an actual image only after the ZIP/source lock and asset bytes have been verified and those bytes are available to its renderer; otherwise the header remains `iKant OneShell` in text and PROVA/EDGE disclose the unavailable logo. Never replace the logo with an invented image, embed arbitrary user-supplied HTML, or claim native ChatGPT graphic delivery from the repository alone. The `handoff_brand` entry is read-only and verified by the same one-ZIP pre-extraction gate; no second writer, owner, or upload.

## V6 · Provider OpenAI Responses opt-in (non installato dall'Host)

Per usare davvero un modello API in `session-chat`, l'operatore deve configurare `IKANT_PROVIDER_KIND=openai-responses`, `OPENAI_API_KEY` in un secret store locale, `IKANT_OPENAI_MODEL` con un ID API autorizzato e `IKANT_SESSION_PROVIDER_ENABLED=1`; poi deve avviare il runner Node già ammesso. Nessuna credenziale nel repository, in un file ZIP pubblico o nella chat. Senza questa configurazione il comportamento rimane quello precedente.

L'API non è la stessa sessione ChatGPT di questo prompt di progetto. Le chiamate reali, la latenza e la qualità a 3,4/4 non sono attestate dalla CI (che usa provider simulati). L'esportazione di memoria, gli slot OneShell, i permessi e i controlli di autorizzazione restano quelli esistenti: non vengono abilitati dall'iniezione del provider.

Si veda `docs/V6_SAME_LLM_COORDINATION.md` per il protocollo LLM isolato vs iKant e i cinque bracci.

## Collegamento EDU Host linguistico, senza provider API obbligatorio

Dopo verifica ZIP/Git usata da questa guida, usare `node src/session-bootstrap.mjs --host-language <HEAD> <SOURCE_LOCK_ASSOLUTO_OPZIONALE>` per la modalità in cui **l'Host genera il testo** e il medesimo runtime Node autorizzato accetta solo `host_completion` correlati a `host_language_request`. Ogni `turn` genera la richiesta con direttive effettive dalle facoltà; il core valida il testo prima di StateVault e della OneShell. Il dispatcher deve mantenere stdin/stdout e processo attivi per la durata della sessione; non è creato da questo file/prompt. Non trasportare user data su una CI o un URL pubblico. Protocollo: `docs/EDU_HOST_LANGUAGE_BRIDGE.md`; il percorso `--host-ingress` resta disponibile come precedente modalità fallback. Nessun hook ChatGPT nativo è attestato.

## Diario cognitivo — artefatto dopo la telemetria

Read `project/COGNITIVE_BACKLOG_PRESENTATION.md` as the separate Host presentation owner. The single verified handoff ZIP includes `src/cognitive-backlog.mjs` and its sanitized `assets/cognitive-backlog-template.html` under `SOURCE_FILES` and Stage 0 verification. After receiving one or two original accepted turn evidence objects in a private JSON array, and only with operator and human authorization, run `node src/cognitive-backlog.mjs --input /private/turns.json --output /private/diario.html --head <verified HEAD>` using an observed local runner. SHA-256 readback and an existing private output file are required before disclosing a download link. Default report excludes full answers; `--include-answers` requires explicit consent. This creates no new iKant turn, writes nothing to StateVault and does not certify cognition, independent truth or native ChatGPT delivery. Without authenticated source, permission, original telemetry or runner: `DOCUMENT_NOT_CREATED`. Do not invent links.

## Auto post-turn Cognitive Diary (default-on, scoped authorization once)

On an authorized `--host-language` Node session, set `IKANT_DIARY_AUTO_ENABLED=1`, `IKANT_DIARY_OPERATOR_APPROVED=1`, `IKANT_DIARY_USER_APPROVED=1`, `IKANT_DIARY_APPROVED_SESSION=<session>` and `IKANT_DIARY_OUTPUT_DIR=/private/approved-directory`. The folder must exist, be a real directory (not a symlink), be private and remain accessible to the Host. These environment values are **self-reported configuration**, not an authorization token. A trusted Host must independently record the human approval; do not enable merely because the prompt asks.

After each freshly admitted turn, Node emits the unchanged `ikant-edu-session-host-ingress/1` response with telemetry, **then exactly one** `ikant-cognitive-diary-delivery/1` event. If both grants and session scope match, the event holds `CREATED_SCOPED`, a private one-/two-turn HTML path (question and answer excluded by default) and a locally checked SHA-256; it never contains a claimed ChatGPT download URL. Otherwise it holds `DOCUMENT_NOT_CREATED` with a reason and no artifact. Duplicate/failed turns create neither a new answer nor a document. The Host must consume both events, read back the file and SHA-256, then attach the real HTML file into the conversation and show its actual clickable link **below traditional telemetry, in PROVA**. If the Host lacks a file-attachment mechanism, declare delivery `BLOCKED_EXTERNAL` and do not invent a sandbox URL. The Node stream alone cannot guarantee native ChatGPT hooks or browser visibility. See `project/COGNITIVE_BACKLOG_PRESENTATION.md` and `contracts/cognitive-backlog-v3-dod.json`.


## One-time grant / verified per-turn handoff (PR43 successor)

The diary is mandatory before the first and each later new turn of the verified handoff `--host-language` route, including direct core answers, unless the user explicitly opts out or revokes. `--run` and `--host-ingress` are separate fallback transports without automatic diary or Atlas events; disclose the gap, never re-dispatch an accepted turn. No file is created until a real operator and a human have separately authorized a specific private session. Before launching Node choose a stable session ID. An explicit human instruction to enable the private diary for the current session is user approval for the default redacted report; reuse it within scope until revocation. A witnessed standing human authorization for this Project may cover later sessions if its scope explicitly includes them; check scope and revocation when binding each new session. Independently observe actual operator authorization for private local creation and delivery from the active Host tool/workspace permission, not merely a writable directory. Where both exist, the Host itself configures all diary variables and creates the directory before dispatch; never ask the reader to set an environment variable or repeat valid consent. A standing preference alone is not an operator grant; absent actual authorization explain the missing permission in ordinary language and request only that permission. Create a fresh private output directory in the authorized Host workspace (mode 0700, owned by runner); require `--probe` private_temp_write and actual directory readback. Set all five diary variables below on the actual process, not in the user JSON or text. The bootstrap receipt must report `diary_preflight.status=READY_SCOPED` for the approved session. BLOCKED reports the exact reason; repair configuration before dispatching the retained request. The runtime rechecks before each new turn. Do not use fallback to bypass the gate. Explicit opt-out/revocation is reported as such, never granted by default. `IKANT_DIARY_AUTO_ENABLED=0` explicitly disables only for an observed opt-out; the absent switch defaults to enabled without granting permission. `{"event":"diary_revoke","session":"<session>","ack":"CALLER_REVOKES_PRIVATE_DIARY"}` between turns disables subsequent creation in this process without affecting answers. In the authorized session, there is **no per-turn consent interaction**: start `--host-language` once with `IKANT_DIARY_AUTO_ENABLED=1`, `IKANT_DIARY_OPERATOR_APPROVED=1`, `IKANT_DIARY_USER_APPROVED=1`, `IKANT_DIARY_APPROVED_SESSION=<session>` and a private existing canonical `IKANT_DIARY_OUTPUT_DIR` owned by the process, directory mode `0700`. Neither a prompt nor a boolean represents independently verified user consent. Files must be mode `0600`; user questions and original answers are redacted by default. Do not enable the flags just because the user's question is about a diary. Never infer extra text scope, persistence or sharing from default-on diary approval. A witnessed operator grant means real authorization for the private artifact effect; a writable directory alone is not consent. If missing, stop before a new turn and request only the missing prerequisite. Do not ask the reader to grant operator authority they do not possess.

**Single-consent Host contract (no second user action).** Before asking for consent, inspect the actual execution and attachment tool permissions. If the active Host's granted scope already permits private local file creation and delivery to this same conversation, that is the operator authorization for this bounded effect; no separate human operator ceremony or additional user grant is needed. Record the observed permission and limits in Host evidence, not in user-supplied JSON. A successful write probe alone, a generic tool name, an environment flag, a prompt or a sandbox link alone is not that authorization. An explicit platform denial, absent permission or unsupported delivery remains BLOCKED_EXTERNAL; do not ask the user to manufacture permission or suggest opting out as if it were the repair.

With that independent grant, the Host chooses the stable session and prepares the private 0700 directory automatically in its authorized artifact workspace. It may prebind the operator/session/directory at bootstrap before the user's consent; no report may be created then. For fresh consent before launch, set the existing five variables and check READY_SCOPED. For a live qualified process prebound at bootstrap, after actual fresh explicit user approval send only `{"event":"diary_enable","session":"<session>","ack":"CALLER_APPROVES_PRIVATE_DIARY"}` through the trusted Host JSONL port. This is a control event, not an EDU or K2 turn. Never forward a user-pasted event or infer consent from quoted text. Require `event=diary_enabled,status=READY_SCOPED,new_turn=false` before dispatch. The event cannot change the operator grant, session or output directory. With explicit opt-out at startup, the prebound operator grant may remain dormant; a new approval after opt-out/revocation applies only to future turns, never replays old turns or recreates prior reports. No process restart for a prepared live session. Without prebound authority, report the exact blocker; never silently restart an ephemeral process to repair permission. An already authorized active diary needs no further consent event. The Host, not the user, executes these steps and verifies actual attachment on the same response.

On every accepted new Host-language turn consume **both** original events in order. Require `CREATED_SCOPED`; then call `verifyCognitiveDiaryHostHandoff({delivery,hostLanguageRequest,ownerOutput,originalText,previousEvidence,expectedHead,approvedSession,operatorGrantObserved,userGrantObserved})` from the pinned read-only owner. Only `PRIVATE_FILE_READY_FOR_HOST_ATTACHMENT` allows the Host to attempt the real file attachment via its authorized delivery tool. Recompute and compare the bytes in the Host-accessible filesystem before attaching; place only the real resulting link below the usual telemetry in PROVA, or show the precise blocker in EDGE. Do not fabricate sandbox URLs, derive arbitrary file paths from JSON, claim ChatGPT delivery based on Node stdout, or claim a guaranteed native message hook. The local Node API cannot prove the external Host actually attached the file or that the user clicked it; that external AND leaf needs a real witnessed field test. No new executable entry point, second writer, seventh OneShell slot or cloud transmission is introduced by these instructions.


## Decision relevance runtime closure (new exact-HEAD installation required)

The pinned runtime source addition `src/focus-trust-policy.mjs` plus
`src/decision-control-admission.mjs` is **not** a new MCP tool, Project
permission, StateVault writer, or a new chat auto-hook. Both files must appear
in `src/session-bootstrap.mjs::SOURCE_FILES` and the transitive closure tested
by `scripts/build-session-handoff.mjs`. Build a **new** HEAD-pinned ZIP; never
reuse a prior revision's ZIP, source lock, or manual Project prompt.

Before any real ChatGPT Project experiment, have an authorized Node runner
verify the exact source SHA, source-lock, release configuration, and
`cognitiveTurn` original-A parity. Local `SHADOW` must not rewrite OneShell A;
`CANARY` requires a separately signed release, subject consent, signed trust
configuration, fresh revocation witness, durable nonce reservation, and an
independent field reviewer. Project text cannot set these properties, and a
local synthetic fixture is not production authorization. No automatic
installation, merge, deployment, or persistent memory is implied.

## Capability routing and local parity

For ordinary dialogue prefer the verified `--host-language` path where the authorized Host can complete the relay. Keep a single process and stable session; use a new requestId for each new action or turn, the same ID for an uncertain retry. For explicitly requested evidence, source-family summary or withdrawal, forecast, reported outcome, apply or revert revision, send the typed K2 event above, then a separate normal turn if the user wants a conversational answer. Do not infer consent from quoted text. K2 results are not OneShell A. If a capability is unavailable, state the gap rather than simulate a call. Local MCP can use the same seven K2 operations through `ikant_k2` only with operator opt-in `IKANT_LOCAL_K2=1` in stdio; no public Render or HTTP exposure is authorized. Media, feedback, provider-sharing, legacy memory, export and other advanced tools are outside this parity slice. No new browser hook, native participant or external truth is attested.

## Common functional access

Read/preview event: `{event:"capability",action:"ikant_memory_view",data:{session:"default"},ack:"CALLER_REQUESTED_LOCAL_READ_ONLY"}`. Other actions: `ikant_forget_preview` (session,id), `ikant_schedule_preview` (session,id,description,dueAt), `ikant_due` (session,now), `ikant_perceive` (media), `ikant_long_plan` (text), `ikant_replan_preview` (text,checkpoint,outcome). These do not write, authorize effects or fill A. Use only actual requested operations; maintain the session.

For media or feedback use `{event:"advanced_turn",text,requestId,session,media?,feedback?,remember?,shareMemory?,shareMedia?}` with actual operator `IKANT_SESSION_ALLOW_ADVANCED=1`. Feedback needs `IKANT_SESSION_ALLOW_FEEDBACK=1` and exact prior turn/requestId; share flags need separate `IKANT_SESSION_ALLOW_PROVIDER_MEMORY=1` / `IKANT_SESSION_ALLOW_PROVIDER_MEDIA=1`, never inferred. `remember:true` requires durable operator configuration; do not combine advanced events with `persist:true`. Raw media is bounded PNG or PCM16 WAV, no semantic image/speech claim. No automatic consent or native hook. Ordinary text/persist route remains unchanged. Advanced uncertainty: do not retry under a new ID; ordinary reconciliation is text-only. Public MCP, engineering Git status and trusted export remain separately governed.

## Scoped model dialogue and advanced reconciliation

**Qualified local profile (session-chat and local MCP CLI):** verified bootstrap and local MCP CLI (stdio/HTTP) select `IKANT_COGNITION_MODE=COMPLETE`, `IKANT_EPISTEMIC_REVISION_MODE=ON` and `IKANT_COGNITIVE_UTILITY_MODE=ON` when those variables are absent. Composition and dialogue knowledge inherit ON; `IKANT_ADAPTIVE_STRATEGY_MODE=SHADOW` enables the existing read-only adaptive review when eligible, without selecting a strategy or granting authority (`OFF` disables it). Direct library calls retain their previous defaults. The HTTP CLI stays loopback-only and bearer-authenticated; no grant changes. `IKANT_COMPOSITION_MODE=OFF` / `IKANT_DIALOGUE_KNOWLEDGE_MODE=OFF` explicitly disable their respective capabilities; set `IKANT_COGNITION_MODE=LEGACY` and both switches OFF for historical rollback. Keep the existing provider, advanced-turn, feedback, sharing, durable and operator grants separate. For a relevant later task, attributed error feedback can select an existing counterexample review without new belief or authority. No extra setup file. `IKANT_COMPOSITION_MODE=ON` remains an explicit legacy opt-in. For explicit toy models, use a human-requested K2 ADD_EVIDENCE with an attributed statement such as "In model lesson, service depends on proxy." and "In model lesson, proxy depends on network." Then send the exact ordinary user question "In transitive model lesson, does service depend on network?" (Italian: "Nel modello transitivo lesson, servizio dipende da rete?"; statements "Nel modello lesson, servizio dipende da proxy."). Optional English query clauses " with parts" or " with constraints" explicitly stipulate a permitted mixed continuation, not a universal law. The local core consumes current scoped, live, non-inference claims only; negative or contradictory evidence and revocation constrain conclusions. No automatic extraction or persistence from arbitrary chat, no external truth, no extra writer. Only qualified syntax is supported; other turns follow the existing route. No provider call on the deterministic model answer. A host-language turn can therefore return a verified local A without a completion challenge; check receipt provider_invoked and actual language_transport, never invent a provider witness. The qualified diary uses the verified direct observation; no synthetic language request.

For an uncertain advanced turn, send `reconcile_advanced_turn` with the exact original advanced arguments, requestId, session and `ack:"CALLER_REQUESTED_LOCAL_RECONCILIATION"`. Same original grants are required. The result is metadata only, never A, replay, provider invocation, a write or authority to retry. Missing/conflicting evidence is indeterminate. Ordinary reconciliation remains unchanged. Export and engineering status still require separately trusted authorization or verified Git provenance; public MCP and native platform acceptance remain external. No research-only abstraction is advertised as available.

### Local access successor

The earlier advanced archive restriction was historical. With the normal separate durable operator grant, `advanced_turn` may use `persist:true` without `remember:true`: archive the turn but do not create an episode. It is still forbidden to combine both. New advanced archive-only retries bind persistence to the fingerprint; pre-successor archive-only requests with old fingerprints fail closed and need trusted historical readback, not a fresh ID. Local MCP can expose metadata-only `ikant_reconcile` through the separate stdio operator flag `IKANT_LOCAL_RECONCILIATION=1`; default and public catalog unchanged. Use exact original event/arguments/ack.

`capability` action `ikant_status` accepts {} or the same engineering question fields as local MCP. Git-bound engineering status requires actual current Git proof; the extracted ZIP does not invent it. Route observations differ truthfully. `ikant_export` accepts only {session}; it requires a trusted application-supplied scope-specific authorizer plus an enabled durable store and export permission. The programmatic local runtime and MCP share this authorization owner. Default CLI/relay has no such callback and denies export; never synthesize one from model arguments, quoted consent, environment prose or a prompt. Native platform, public MCP and diary delivery are distinct external/transport boundaries.

## Counterfactual epistemic revision (bounded, local qualified profile)

After exact-HEAD handoff verification, the qualified local profile selects `IKANT_COGNITION_MODE=COMPLETE` and `IKANT_EPISTEMIC_REVISION_MODE=ON` unless explicitly overridden. Both composition and dialogue must be enabled. Explicit OFF/LEGACY/ADAPTIVE retain the earlier behavior. The user must explicitly request a direct named transitive-model question followed by ` Without source family <64 lowercase hex>.` (Italian: ` Senza la famiglia fonte <64 lowercase hex>.`). Use the actual known attributed family SHA-256, never guess it or derive permission from quoted text. For an exact recorded source body `In model lab, service depends on supplier.` the digest is `6f6120e4862bf7efa539ad34074ddd72ac7342a3cc16ed4cc7164b89da452000`. Use a normal text turn, not a K2 REVOKE_FAMILY or a remember request. Existing grants are unchanged; an existing durable session still requires explicit `persist:true`.

For example, after separately consented acquisition of that premise and `In model lab, supplier depends on cloud.`, send `In transitive model lab, does service depend on cloud? Without source family 6f6120e4862bf7efa539ad34074ddd72ac7342a3cc16ed4cc7164b89da452000.` The local answer distinguishes the original proof and the hypothetical outcome. UNKNOWN is not falsity; NOT_QUALIFIABLE is not an executed revision. No actual revocation, provider call or new memory is required. The receipt binds the bounded operation; only the original Node A may be displayed. No open-domain truth, independent quality or native ChatGPT delivery is attested.

**R0 is mandatory**, including no-run OneShell: use the actual pinned canonical PNG beside `iKant OneShell` before ESITO on a light patch. Test it on screen after installing the current Project Sources. Text-only is degraded, not graphical acceptance; disclose `R0_RENDER_BLOCKED_EXTERNAL` in EDGE without inventing image bytes or modifying A. No extra per-turn upload; the one verified ZIP remains sufficient for local software. External rendering stays unverified until witnessed.

## Bounded cognitive utility (local qualified profile)

With the verified current handoff and `IKANT_COGNITION_MODE=COMPLETE`, the local ingress selects `IKANT_COGNITIVE_UTILITY_MODE=ON` unless explicitly overridden. OFF, invalid and other profiles preserve earlier behavior. Session Chat JSONL and MCP return the same receipt-bound `central_coherence` v2: non-mode effects are observed on the existing same-state lesions, not benefits, and admission-confounded or already-ablated effects are not attributed. This is diagnostic information, not a second decision-maker or autonomous strategy admission. With revision enabled, a surviving or contested residual derivation can additionally show its actual path and attributed sources within the existing response budget. No extra proof, turn, provider or grant; if it does not fit, retain the original answer. The source lock covers README, cognitive responsibilities, developer guide, roadmap and reader contract; `iKant documentation: capabilities` consults those actual bytes. Adaptive strategy synthesis, recurrent grant, reassessment, comparator economy and settlement remain explicitly qualified local operator experiments, not automatic core adoption. The 5.E.7 integrated activation AND remains open. Prior receipts use their original schema. The original verified logo and OneShell A remain mandatory; no native ChatGPT rendering claim.

### Diary observation successor
The verified postcommit result supplies an allowlisted `diary_observation`; direct core responses require no host_language_request. Preserve the original user text only in the pending request for verification, not in the default report. Turn number and state sequence differ. For a two-record report pass `previousEvidence` (original previous owner event and request evidence) to `verifyCognitiveDiaryHostHandoff`; for direct core provide `originalText`. Do not reuse stale, foreign or altered prior evidence. The qualified relay produces one disposition after each new accepted turn. Other transports retain their separate support limits. Revocation and directory failures never revoke A.
