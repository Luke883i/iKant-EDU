#!/usr/bin/env python3
"""Trust-bounded ZIP verifier for one GitHub Actions handoff artifact.
Python standard library only, offline; this code must come from a trusted
Host runner/repository, NEVER be executed out of an unverified upload.
"""
import hashlib
import json
import os
import re
import stat
import sys
import zipfile
from pathlib import Path

REPO = "Luke883i/iKant-EDU"
MAX_ARCHIVE = 1048576
MAX_FILE = 262144
MAX_ENTRIES = 64
VERIFIER_PATH = "scripts/verify-session-handoff.py"
BRAND_PATH = "assets/branding/ikant-oneshell.png"
FIELD_HOST_PROFILE = "FIELD3_HOST_EXTENSION/3"
FIELD_HOST_LEGACY = {"scripts/session-host-carrier.py", "scripts/oneshell-field-projection.py",
                    "assets/branding/ikant-voice-avatar.png"}
FIELD_HOST_FILES = FIELD_HOST_LEGACY | {'scripts/host-brand-transport.py', 'scripts/host-continuity.py', 'scripts/host-brand-plan.py', 'scripts/host-diary-attachment.mjs'}
FIELD_HOST_V2 = FIELD_HOST_FILES
FIELD_HOST_FILES = FIELD_HOST_V2 | {"scripts/oneshell-consumer.py", "scripts/oneshell-last-mile.py"}
FIELD_HOST_PROFILES = {"FIELD3_HOST_EXTENSION/1": FIELD_HOST_LEGACY, "FIELD3_HOST_EXTENSION/2": FIELD_HOST_V2, FIELD_HOST_PROFILE: FIELD_HOST_FILES}
BRAND_TITLES = {"iKant OneShell", "OneShell v.1.0 - iKant"}
SETUP_FILES = {
    "project/PROMPT.md", "project/ONESHELL_PRESENTATION.md",
    "project/COGNITIVE_BACKLOG_PRESENTATION.md", "project/INSTALL_SESSION_CHAT.md",
}

LEGACY_SETUP_FILES = SETUP_FILES | {"project/ONESHELL_EPISTEMIC_LIBRARY.md"}

def permitted_runtime_file(name):
    return name in {"package.json", "ontology.json", "assets/cognitive-backlog-template.html",
                    "README.md", "docs/COGNITIVE_RESPONSIBILITIES.md", "docs/MCP_FIRST_DEVELOPER.md",
                    "docs/ROADMAP.md", "contracts/documentation-reader-dod.json"} or (
        name.startswith("src/") and name.endswith((".mjs", ".js", ".json"))
    )


def fail(message):
    raise ValueError("HANDOFF_ZIP_REJECTED:" + message)


def valid_name(name):
    return bool(re.fullmatch(r"[A-Za-z0-9_./-]+", name)) and not name.startswith("/") and all(
        p not in (".", "..", "") for p in name.split("/")
    )


def git_sha(data):
    return hashlib.sha1(b"blob " + str(len(data)).encode() + b"\0" + data).hexdigest()


def handoff_intro(entries, head):
    # One existing presentation owner; metadata only, never an executable prompt.
    owner = "project/ONESHELL_PRESENTATION.md"
    lines = entries[owner].decode("utf-8").splitlines()
    result = {"schema": "ikant-handoff-intro/1", "owner": owner, "head": head,
              "authority": 0, "runtime_executed": False}
    for lang, labels in (("it", ("Prodotto", "Software", "Repository")),
                         ("en", ("Product", "Software", "Repository"))):
        marker = "> HANDOFF_INTRO_" + lang.upper() + ": "
        rows = [line[len(marker):] for line in lines if line.startswith(marker)]
        if len(rows) != 1:
            fail("INTRO_CARDINALITY")
        text = rows[0]
        if (len(text.encode("utf-8")) > 240 or len(text.split()) > 20
                or not text.startswith(labels[0] + ": ")
                or text.count(". " + labels[1] + ": ") != 1
                or text.count(". " + labels[2] + ": ") != 1
                or text.index(". " + labels[1] + ": ") >= text.index(". " + labels[2] + ": ")
                or not text.endswith(".") or re.search(r"[<>`|#\x00-\x1f]", text)):
            fail("INTRO_SHAPE")
        result[lang] = text
    return result


def verify_and_extract(archive_path, expected_head, expected_archive_sha256, destination):
    if not re.fullmatch(r"[a-f0-9]{40}", expected_head):
        fail("INVALID_HEAD")
    if not re.fullmatch(r"[a-f0-9]{64}", expected_archive_sha256):
        fail("INDEPENDENT_ARCHIVE_DIGEST_REQUIRED")
    file = Path(archive_path)
    if not file.is_file() or file.stat().st_size > MAX_ARCHIVE:
        fail("ARCHIVE_BOUNDS")
    # The caller must obtain this digest from a trusted, independently observed
    # GitHub artifact metadata result for the same run/HEAD, never from the ZIP.
    if hashlib.sha256(file.read_bytes()).hexdigest() != expected_archive_sha256:
        fail("ARCHIVE_DIGEST_MISMATCH")
    entries = {}
    try:
        with zipfile.ZipFile(file) as archive:
            infos = archive.infolist()
            if not 4 <= len(infos) <= MAX_ENTRIES + 3:
                fail("ENTRY_COUNT_BOUNDS")
            for item in infos:
                mode = item.external_attr >> 16
                if (
                    not valid_name(item.filename)
                    or item.filename in entries
                    or (item.filename not in ("source-lock.json", VERIFIER_PATH, BRAND_PATH) and item.filename not in LEGACY_SETUP_FILES and item.filename not in FIELD_HOST_FILES and not permitted_runtime_file(item.filename))
                    or item.is_dir()
                    or item.flag_bits & 1
                    or item.file_size > MAX_FILE
                    or item.compress_size > MAX_ARCHIVE
                    or item.compress_type not in (zipfile.ZIP_STORED, zipfile.ZIP_DEFLATED)
                    or stat.S_IFMT(mode) not in (0, stat.S_IFREG)
                ):
                    fail("UNSAFE_ENTRY")
                with archive.open(item) as handle:
                    raw = handle.read(MAX_FILE + 1)
                    if len(raw) > MAX_FILE:
                        fail("EXPANSION_LIMIT")
                if len(raw) != item.file_size:
                    fail("SIZE_MISMATCH")
                entries[item.filename] = raw
    except (OSError, zipfile.BadZipFile, RuntimeError) as exc:
        fail("ARCHIVE_UNREADABLE:" + type(exc).__name__)
    if "source-lock.json" not in entries:
        fail("MANIFEST_MISSING")
    try:
        lock = json.loads(entries["source-lock.json"])
    except (ValueError, UnicodeDecodeError):
        fail("MANIFEST_INVALID")
    blobs = lock.get("blobs")
    if (
        lock.get("schema") != "ikant-session-source-lock/1"
        or lock.get("repository") != REPO
        or lock.get("head") != expected_head
        or not isinstance(blobs, list)
        or not 1 <= len(blobs) <= MAX_ENTRIES
    ):
        fail("LOCK_METADATA")
    paths = [x.get("path") for x in blobs if isinstance(x, dict)]
    profile = lock.get("handoff_profile")
    if "handoff_profile" in lock and profile != "OS2_SINGLE_OWNER":
        fail("SETUP_PROFILE_UNKNOWN")
    expected_setup = SETUP_FILES if profile == "OS2_SINGLE_OWNER" else LEGACY_SETUP_FILES
    setup = lock.get("handoff_setup")
    if (not isinstance(setup, list) or len(setup) != len(expected_setup)
            or {x.get("path") for x in setup if isinstance(x, dict)} != expected_setup):
        fail("SETUP_MANIFEST_MISMATCH")
    for item in setup:
        path = item["path"]
        contents = entries.get(path)
        if contents is None or git_sha(contents) != item.get("sha") or (
            hashlib.sha256(contents).hexdigest() != item.get("sha256")
        ):
            fail("SETUP_SOURCE_MISMATCH")
    owner = entries.get("project/ONESHELL_PRESENTATION.md", b"")
    if (b"OS/2.0" in owner.split(b"\n", 1)[0]) != (profile == "OS2_SINGLE_OWNER"):
        fail("SETUP_PROFILE_MISMATCH")
    verifier = lock.get("handoff_verifier")
    brand = lock.get("handoff_brand")
    image = entries.get(BRAND_PATH, b"")
    valid_png = (
        len(image) >= 24
        and image[:8] == b"\x89PNG\r\n\x1a\n"
        and int.from_bytes(image[16:20], "big") == 192
        and int.from_bytes(image[20:24], "big") == 190
    )
    # Exact title from the locked native visual owner; preserve historical ZIPs.
    visual = entries.get("src/oneshell-visual.mjs", b"")
    brand_block = re.search(rb"export const ONESHELL_BRAND=Object\.freeze\(\{(.*?)\n\}\);", visual, re.S)
    titles = re.findall(rb"^ title:'([^'\n]+)',", brand_block.group(1), re.M) if brand_block else []
    title = titles[0].decode("utf-8") if len(titles) == 1 else None
    if (not isinstance(brand, dict) or brand.get("path") != BRAND_PATH
            or title not in BRAND_TITLES or brand.get("title") != title
            or brand.get("media_type") != "image/png"
            or brand.get("alt") != "Logo iKant"
            or brand.get("width") != 192 or brand.get("height") != 190
            or len(image) > 65536 or not valid_png
            or git_sha(image) != brand.get("sha")
            or hashlib.sha256(image).hexdigest() != brand.get("sha256")):
        fail("BRAND_ASSET_MISMATCH")
    # Optional extension is orthogonal to the existing cognitive source-lock
    # profile. A legacy archive remains valid; a partial extension never is.
    host = lock.get("handoff_host")
    host_paths = set()
    if "handoff_host" in lock:
        if profile != "OS2_SINGLE_OWNER" or not isinstance(host, dict) or set(host) != {"profile", "components"} or not isinstance(host.get("profile"), str) or host.get("profile") not in FIELD_HOST_PROFILES:
            fail("HOST_PROFILE_INVALID")
        expected_host = FIELD_HOST_PROFILES[host["profile"]]
        rows = host.get("components")
        if not isinstance(rows, list) or len(rows) != len(expected_host) or any(not isinstance(x, dict) or set(x) != {"path", "sha", "sha256"} or not isinstance(x.get("path"), str) for x in rows):
            fail("HOST_COMPONENT_SET")
        if {x.get("path") for x in rows} != expected_host:
            fail("HOST_COMPONENT_SET")
        for row in rows:
            data = entries.get(row["path"])
            if data is None or git_sha(data) != row["sha"] or hashlib.sha256(data).hexdigest() != row["sha256"]:
                fail("HOST_COMPONENT_MISMATCH")
        host_paths = expected_host
    if (len(paths) != len(blobs) or len(set(paths)) != len(blobs)
            or len(entries) != len(blobs) + len(expected_setup) + 3 + len(host_paths)
            or not isinstance(verifier, dict)
            or verifier.get("path") != VERIFIER_PATH
            or set(entries) != (set(paths + list(expected_setup) + ["source-lock.json", VERIFIER_PATH, BRAND_PATH]) | host_paths)
            or git_sha(entries[VERIFIER_PATH]) != verifier.get("sha")
            or hashlib.sha256(entries[VERIFIER_PATH]).hexdigest() != verifier.get("sha256")):
        fail("FILE_SET_OR_VERIFIER_DRIFT")
    for row in blobs:
        path = row["path"]
        data = entries[path]
        if not valid_name(path) or git_sha(data) != row.get("sha") or (
            hashlib.sha256(data).hexdigest() != row.get("sha256")
        ):
            fail("SOURCE_MISMATCH")
    intro = handoff_intro(entries, expected_head)
    out = Path(destination)
    if out.exists():
        fail("DESTINATION_EXISTS")
    out.mkdir(parents=True,mode=0o700)
    for path, data in entries.items():
        target = out.joinpath(*path.split("/"))
        target.parent.mkdir(parents=True,exist_ok=True,mode=0o700)
        with target.open("xb") as stream:
            stream.write(data)
        os.chmod(target,0o600)
        if target.read_bytes()!=data:
            fail("READBACK_MISMATCH")
    return {"schema":"ikant-session-handoff-verifier/1","head":expected_head,"files":len(entries),
            "archive_sha256":expected_archive_sha256,
            "origin":"ARCHIVE_DIGEST_CHECKED_SUPPLIER_NOT_ATTESTED","network":"NOT_USED",
            "handoff_intro":intro, **({"handoff_host":host,"presentation_binding":next(x for x in setup if x["path"]=="project/ONESHELL_PRESENTATION.md")} if host_paths else {})}


if __name__ == "__main__":
    try:
        if len(sys.argv)!=5:
            fail("USAGE: ZIP HEAD EXPECTED_ARCHIVE_SHA256 NEW_DESTINATION")
        print(json.dumps(verify_and_extract(*sys.argv[1:])))
    except Exception as exc:
        print(str(exc),file=sys.stderr)
        sys.exit(1)
