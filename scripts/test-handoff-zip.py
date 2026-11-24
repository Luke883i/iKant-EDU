#!/usr/bin/env python3
"""Test-only artifact simulator; never shipped to session-chat users."""
import pathlib
import stat
import sys
import zipfile

root=pathlib.Path(sys.argv[1])
dest=sys.argv[2]
mode=sys.argv[3] if len(sys.argv)>3 else 'valid'
with zipfile.ZipFile(dest,'w',zipfile.ZIP_DEFLATED) as out:
    for file in sorted(root.rglob('*')):
        if not file.is_file():
            continue
        name=file.relative_to(root).as_posix()
        data=file.read_bytes()
        if mode=='tamper' and name=='ontology.json':
            data+=b'\nTAMPER'
        if mode=='symlink' and name=='src/core.mjs':
            info=zipfile.ZipInfo(name)
            info.create_system=3
            info.external_attr=(stat.S_IFLNK|0o777)<<16
            out.writestr(info,b'../elsewhere')
        else:
            out.writestr(name,data)
    if mode=='traversal':
        out.writestr('../outside',b'untrusted')
    if mode=='duplicate':
        out.writestr('ontology.json',b'duplicate')
