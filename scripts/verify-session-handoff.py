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
REQUIRED = {"package.json", "ontology.json", "src/core.mjs", "src/store.mjs",
            "src/session-bootstrap.mjs", "src/session-chat.mjs", "src/oneshell.mjs",
            "src/oneshell-visual.mjs"}


def permitted_runtime_file(name):
    return name in {"package.json", "ontology.json"} or (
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
            if not 2 <= len(infos) <= MAX_ENTRIES + 1:
                fail("ENTRY_COUNT_BOUNDS")
            for item in infos:
                mode = item.external_attr >> 16
                if (
                    not valid_name(item.filename)
                    or item.filename in entries
                    or (item.filename != "source-lock.json" and not permitted_runtime_file(item.filename))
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
    if (len(paths) != len(blobs) or len(set(paths)) != len(blobs)
            or len(entries) != len(blobs) + 1
            or not REQUIRED.issubset(set(paths))
            or set(entries) != set(paths + ["source-lock.json"])):
        fail("FILE_SET")
    for row in blobs:
        path = row["path"]
        data = entries[path]
        if not valid_name(path) or git_sha(data) != row.get("sha") or (
            hashlib.sha256(data).hexdigest() != row.get("sha256")
        ):
            fail("SOURCE_MISMATCH")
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
            "origin":"ARCHIVE_DIGEST_CHECKED_SUPPLIER_NOT_ATTESTED","network":"NOT_USED"}


if __name__ == "__main__":
    try:
        if len(sys.argv)!=5:
            fail("USAGE: ZIP HEAD EXPECTED_ARCHIVE_SHA256 NEW_DESTINATION")
        print(json.dumps(verify_and_extract(*sys.argv[1:])))
    except Exception as exc:
        print(str(exc),file=sys.stderr)
        sys.exit(1)
