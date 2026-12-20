"""Optional POSIX Host carrier, ordinary ephemeral EDU turns only.

The caller must separately verify source provenance and authorize the child.
This code owns operational correlation, not cognition, grants or native UI.
No automatic retry, restart, durable state, diary grant or external delivery.
"""
import collections
import hashlib
import io
import tempfile
import zipfile
import sys
import json
import os
import pathlib
import re
import select
import socket
import stat
import struct
import subprocess
import threading
import time
import unicodedata
import uuid
import types

FIELD_HOST_PROFILE = "FIELD3_HOST_EXTENSION/2"
FIELD_HOST_FILES = frozenset(['assets/branding/ikant-voice-avatar.png', 'scripts/host-brand-plan.py', 'scripts/host-brand-transport.py', 'scripts/host-continuity.py', 'scripts/host-diary-attachment.mjs', 'scripts/oneshell-field-projection.py', 'scripts/session-host-carrier.py'])
FIELD_HOST_COUNT = 27 + len(FIELD_HOST_FILES)

KEYS = ('ESITO', 'A', 'B', 'PROVA', 'EDGE', 'NEXT')
NAME = re.compile(r'[A-Za-z0-9_-]{1,90}\Z')
SHA = re.compile(r'[0-9a-f]{64}\Z')
GIT = re.compile(r'[0-9a-f]{40}\Z')
# ECMAScript whitespace, not Python's broader str.strip()/\s set.
WS = re.compile('[\u0009-\u000d\u0020\u00a0\u1680\u2000-\u200a\u2028\u2029\u202f\u205f\u3000\ufeff]+')
MAX_OUTPUT = 1024 * 1024
# Measure the helper bytes at load time; this is a local identity witness, not
# an independent signature or proof of the installed ChatGPT host.
_CARRIER_BYTES = pathlib.Path(__file__).read_bytes()
_CARRIER_SHA256 = hashlib.sha256(_CARRIER_BYTES).hexdigest()
_CARRIER_BLOB = hashlib.sha1(f'blob {len(_CARRIER_BYTES)}\0'.encode() + _CARRIER_BYTES).hexdigest()
del _CARRIER_BYTES
DIARY = 'ikant-cognitive-diary-delivery/1'
OWNER = 'ikant-edu-session-host-ingress/1'
RECON = 'ikant-edu-turn-reconciliation/1'
ENVELOPE = 'ikant-edu-host-language-request/1'


class GuardError(RuntimeError):
    pass


def require(ok, code):
    if not ok:
        raise GuardError(code)


def digest(text):
    return hashlib.sha256(text.encode('utf-8')).hexdigest()


def canonical(text):
    return WS.sub(' ', unicodedata.normalize('NFKC', text)).strip(' ')


def units(text):
    return len(text.encode('utf-16-le')) // 2


def strict_json(raw):
    def pairs(items):
        result = {}
        for k, v in items:
            require(k not in result, 'DUPLICATE_JSON_KEY')
            result[k] = v
        return result
    def constant(_):
        raise GuardError('NONFINITE_JSON')
    result = json.loads(raw.decode('utf-8'), object_pairs_hook=pairs, parse_constant=constant)
    require(isinstance(result, dict), 'EVENT_NOT_OBJECT')
    return result


def atomic_json(directory, name, value):
    # One writer in a fresh private directory. No replace of an unrelated path.
    tmp = directory / ('.' + name + '.' + uuid.uuid4().hex)
    fd = os.open(tmp, os.O_WRONLY | os.O_CREAT | os.O_EXCL | os.O_NOFOLLOW, 0o600)
    try:
        with os.fdopen(fd, 'w', encoding='utf-8') as f:
            json.dump(value, f, ensure_ascii=True, separators=(',', ':'), allow_nan=False)
            f.write('\n')
            f.flush()
            os.fsync(f.fileno())
        os.replace(tmp, directory / name)
        fd = os.open(directory, os.O_RDONLY | os.O_DIRECTORY | os.O_NOFOLLOW)
        try:
            os.fsync(fd)
        finally:
            os.close(fd)
    finally:
        tmp.unlink(missing_ok=True)


def validate_owner(event, request, head, envelope, completion_attempted):
    r = event.get('owner_receipt') or {}
    frame = event.get('oneshell') or {}
    visual = event.get('visual') or {}
    slots = frame.get('slots') or {}
    plan = visual.get('host_render_plan') or {}
    require(event.get('schema') == OWNER and event.get('status') == 'PASS_SCOPED'
            and event.get('owner_status') == 'PASS_SCOPED' and event.get('new_turn') is True
            and event.get('origin') == 'SESSION_CHAT_LOCAL_NODE'
            and event.get('source_git_head') == head and event.get('mcp_invoked') is False
            and event.get('native_chat_delivery') == 'NOT_ATTESTED', 'OWNER_ROUTE_INVALID')
    require(r.get('schema') == 'ikant-edu-local-turn-receipt/1'
            and r.get('evidence_class') == 'LOCAL_SOFTWARE_SELF_RECEIPT'
            and r.get('request_id') == request['requestId']
            and r.get('scope') == 'session-chat-local:' + request['session']
            and r.get('request_sha256') == digest(canonical(request['text']))
            and type(r.get('turn')) is int and r['turn'] > 0
            and type(r.get('seq')) is int and r['seq'] >= r['turn']
            and isinstance(r.get('state_sha256'), str) and SHA.fullmatch(r['state_sha256'])
            and r.get('native_chat_delivery') == 'NOT_ATTESTED', 'OWNER_RECEIPT_INVALID')
    require((r.get('provider_invoked') is True and envelope is not None and completion_attempted
             and event.get('language_transport') == 'HOST_CANDIDATE_RELAYED_TO_EXISTING_CORE')
            or (r.get('provider_invoked') is False and envelope is None and not completion_attempted
                and event.get('language_transport') == 'LOCAL_CORE_ANSWER_NO_HOST_COMPLETION'),
            'OWNER_TRANSPORT_INVALID')
    require(set(slots) == set(KEYS) and all(isinstance(slots[k], str) for k in KEYS)
            and all(slots[k].strip() for k in KEYS)
            and slots['ESITO'].startswith('PASS_SCOPED') and '\n' not in slots['ESITO']
            and '\n' not in slots['NEXT'], 'OWNER_SLOTS_INVALID')
    require(frame.get('origin') == 'SESSION_CHAT_LOCAL_NODE'
            and frame.get('receipt_class') == 'LOCAL_SOFTWARE_SELF_RECEIPT'
            and frame.get('native_chat_delivery') == 'NOT_ATTESTED'
            and frame.get('text') == '\n'.join(k+' | '+slots[k].replace('\n', '\n  ') for k in KEYS)
            and visual.get('slots') == slots and visual.get('machine_order') == list(KEYS)
            and visual.get('route') == 'SESSION_CHAT_LOCAL_NODE'
            and visual.get('slot_sha256') == {k: digest(slots[k]) for k in KEYS}
            and r.get('answer_sha256') == digest(slots['A']) == visual.get('original_a_sha256'),
            'OWNER_PROJECTION_INVALID')
    require(plan.get('schema') == 'ikant-edu-host-layout-plan/1'
            and type(plan.get('authority')) is int and plan['authority'] == 0
            and plan.get('order') == list(KEYS)
            and plan.get('enclosure') == 'SINGLE_CONTIGUOUS_SIX_SLOT_FRAME'
            and plan.get('columns') == 1 and plan.get('side_by_side') is False
            and plan.get('separate_slot_cards') is False and plan.get('stack_axis') == 'VERTICAL'
            and plan.get('A') == 'VERIFIED_OWNER_ANSWER_EXACT_OR_EMPTY_NO_HOST_AUTHORSHIP'
            and plan.get('original_software_B') == 'IMMUTABLE_MACHINE_RECEIPT_FIELD'
            and plan.get('native_ui_attested') is False
            and plan.get('host_delivery_attested') is False and plan.get('executable') is False
            and visual.get('native_ui_attested') is False and visual.get('host_delivery_attested') is False
            and visual.get('layout') == 'SINGLE_CONTIGUOUS_SIX_SLOT_VERTICAL'
            and visual.get('stack_axis') == 'VERTICAL'
            and isinstance(visual.get('markdown_fallback_utf8'), str)
            and visual.get('markdown_sha256') == digest(visual['markdown_fallback_utf8']),
            'OWNER_PLAN_INVALID')
    return {'request_id': r['request_id'], 'turn': r['turn'], 'seq': r['seq'],
            'answer_sha256': r['answer_sha256'], 'state_sha256': r['state_sha256']}


def load_field_compiler(source, verified, head):
    """Use only the extension returned by the trusted, already executed Stage 0.

    This is consistency/readback, not a way to authenticate a caller's JSON.
    No arbitrary path or unverified uploaded Python is loaded.
    """
    host = verified.get('handoff_host') or {}
    require(verified.get('head') == head and verified.get('files') == FIELD_HOST_COUNT
            and host.get('profile') == FIELD_HOST_PROFILE, 'FIELD_EXTENSION_REQUIRED')
    rows = {r['path']: r for r in host.get('components', [])}
    require(len(host.get('components', [])) == len(FIELD_HOST_FILES) and set(rows) == FIELD_HOST_FILES, 'FIELD_COMPONENT_SET')
    require(rows['scripts/session-host-carrier.py']['sha'] == _CARRIER_BLOB
            and rows['scripts/session-host-carrier.py']['sha256'] == _CARRIER_SHA256, 'FIELD_CARRIER_MISMATCH')
    for name in sorted(FIELD_HOST_FILES - {'scripts/session-host-carrier.py'}):
        component = pathlib.Path(source) / name
        data = component.read_bytes()
        row = rows[name]
        require(not component.is_symlink() and hashlib.sha256(data).hexdigest() == row['sha256']
                and hashlib.sha1(f'blob {len(data)}\0'.encode() + data).hexdigest() == row['sha'], 'FIELD_COMPONENT_MISMATCH')
    path = pathlib.Path(source) / 'scripts/oneshell-field-projection.py'
    data = path.read_bytes()
    row = rows['scripts/oneshell-field-projection.py']
    require(hashlib.sha256(data).hexdigest() == row['sha256']
            and hashlib.sha1(f'blob {len(data)}\0'.encode() + data).hexdigest() == row['sha'], 'FIELD_COMPILER_MISMATCH')
    module = types.ModuleType('ikant_observed_field_compiler')
    module.__file__ = str(path)
    # Compile precisely the bytes just checked, not a second file read/import.
    exec(compile(data, str(path), 'exec'), module.__dict__)
    owner = verified.get('presentation_binding') or {}
    raw = (pathlib.Path(source) / 'project/ONESHELL_PRESENTATION.md').read_bytes()
    require(owner.get('path')=='project/ONESHELL_PRESENTATION.md' and hashlib.sha256(raw).hexdigest()==owner.get('sha256')
            and hashlib.sha1(f'blob {len(raw)}\0'.encode() + raw).hexdigest()==owner.get('sha'), 'FIELD_OWNER_MISMATCH')
    return module, dict(row), module.load_matrix(raw=raw.decode('utf-8'))


class Carrier:
    """One fixed child, one session, one in-flight request. No event-log archive."""
    def __init__(self, directory, source, head, session, *, lock_path=None, env=None, node='node', field_extension=None):
        require(isinstance(head, str) and GIT.fullmatch(head) and NAME.fullmatch(session), 'PIN_INVALID')
        self.directory = pathlib.Path(directory).absolute()
        require(self.directory.parent.resolve() == self.directory.parent, 'DIRECTORY_ALIAS')
        # Never reopen/restart an old epoch, even if its process is gone.
        self.directory.mkdir(mode=0o700, exist_ok=False)
        os.chmod(self.directory, 0o700)
        self.head, self.session, self.epoch = head, session, uuid.uuid4().hex
        self.mu = threading.RLock()
        self.changed = threading.Condition(self.mu)
        self.out = collections.deque()
        self.pending = self.owner = self.envelope = self.last_terminal = None
        self.field_extension = field_extension
        self.field_source = pathlib.Path(source)
        self.field_boot = self.field_owner = self.field_diary = None
        self.last_diary = None
        self.phase = 'IDLE'
        self.boot = self.diary_ready = self.completion_attempted = self.reconciling = False
        self.failed = self.delivery_gap = self.closed = False
        self.diary_command = None
        self.reconcile_id = None
        self.diary_mode = 'UNDECIDED'
        self.diary_enable_eligible = False  # read-only, scoped child status; no grant
        self.diary_status_observed = None  # current correlated status; never an operator grant
        self.diary_directory = (env or {}).get('IKANT_DIARY_OUTPUT_DIR')
        self.used_ids = set()
        self.deadline = 0.0
        self.process = None
        self._save()
        # An authorized caller supplies a verified root; this is not H1 verification.
        # No inherited provider, durable, or operator grants. Explicit env is operator input.
        child_env = {k: v for k, v in os.environ.items() if k in ('PATH', 'HOME', 'LANG', 'LC_ALL', 'TZ', 'SYSTEMROOT')}
        allowed = {'IKANT_DIARY_AUTO_ENABLED', 'IKANT_DIARY_OPERATOR_APPROVED',
                   'IKANT_DIARY_USER_APPROVED', 'IKANT_DIARY_APPROVED_SESSION',
                   'IKANT_DIARY_OUTPUT_DIR'}
        require(set(env or {}) <= allowed, 'OPERATOR_ENV_NOT_SUPPORTED')
        child_env.update(env or {})
        child_env.update(IKANT_COGNITION_MODE='COMPLETE', IKANT_CHARACTER_MODE='RCI_PRAGMATIC')
        args = [node, 'src/session-bootstrap.mjs', '--host-language', head]
        if lock_path is not None:
            args.append(str(pathlib.Path(lock_path).absolute()))
        self.process = subprocess.Popen(args, cwd=source, env=child_env, stdin=subprocess.PIPE,
                                        stdout=subprocess.PIPE, stderr=subprocess.DEVNULL, bufsize=0)
        os.set_blocking(self.process.stdin.fileno(), False)
        self._save()
        self.reader = threading.Thread(target=self._read, daemon=True)
        self.reader.start()

    def _save(self):
        try:
            atomic_json(self.directory, 'journal.json', {
                'schema': 'ikant-host-operational-journal/1', 'source_head': self.head,
                'session': self.session, 'epoch': self.epoch,
                'child_pid': self.process.pid if self.process is not None else None,
                'phase': self.phase, 'pending': self.pending, 'owner_observed': self.owner,
                'diary_mode': self.diary_mode,
                'last_terminal': self.last_terminal, 'delivery': 'NOT_ATTESTED',
                'delivery_gap': self.delivery_gap})
        except Exception:
            self.failed = True
            raise

    def _notify(self, event):
        # Bounded volatile delivery only. The journal stores no candidate answer.
        if len(self.out) >= 16:
            self.delivery_gap = True
            self._save()
        else:
            self.out.append(event)
        self.changed.notify_all()

    def _unresolved(self):
        if self.pending is not None:
            self.phase = 'UNRESOLVED'
        self._save()

    def _send(self, event, *, deadline=None):
        require(not self.failed and not self.closed and self.process.poll() is None, 'CHILD_UNAVAILABLE')
        data = (json.dumps(event, ensure_ascii=False, separators=(',', ':'), allow_nan=False)+'\n').encode('utf-8')
        fd = self.process.stdin.fileno()
        end = time.monotonic() + 2.0
        if deadline is not None:
            if time.monotonic() >= deadline:
                self._unresolved()
                raise GuardError('DEADLINE_EXPIRED_NO_COMPLETION')
            end = min(end, deadline)
        try:
            while data:
                left = end - time.monotonic()
                if left <= 0 or not select.select([], [fd], [], max(0, left))[1]:
                    raise GuardError('WRITE_UNCERTAIN')
                n = os.write(fd, data)
                require(n > 0, 'WRITE_UNCERTAIN')
                data = data[n:]
        except Exception:
            # Even an apparent pre-send failure can be ambiguous. No repeat.
            self.failed = True
            self._unresolved()
            raise GuardError('WRITE_UNCERTAIN') from None

    def diary(self, operation):
        events = {'status': ('diary_status', None),
                  'opt_out': ('diary_opt_out', 'CALLER_REQUESTED_NO_DIARY'),
                  'enable': ('diary_enable', 'CALLER_APPROVES_PRIVATE_DIARY'),
                  'revoke': ('diary_revoke', 'CALLER_REVOKES_PRIVATE_DIARY')}
        require(operation in events, 'DIARY_OPERATION_INVALID')
        with self.mu:
            require(self.boot and not self.pending and not self.diary_command
                    and not self.reconciling and not self.failed and not self.closed, 'DIARY_OPERATION_BLOCKED')
            require(operation == 'status'
                    or (operation == 'opt_out' and self.diary_mode == 'UNDECIDED')
                    or (operation == 'enable' and self.diary_mode != 'ACTIVE')
                    or (operation == 'revoke' and self.diary_mode == 'ACTIVE'), 'DIARY_CHOICE_NOT_AVAILABLE')
            name, ack = events[operation]
            self.diary_command = operation
            e = {'event': name, 'session': self.session}
            if ack is not None:
                e['ack'] = ack
            self._send(e)

    def opt_out(self):
        self.diary('opt_out')

    def turn(self, text, request_id, expected_pin=None):
        require(isinstance(text, str) and canonical(text) and units(text) <= 4096
                and isinstance(request_id, str) and NAME.fullmatch(request_id), 'TURN_ARGUMENT_INVALID')
        with self.mu:
            require(self.boot and self.diary_ready and not self.pending and not self.failed
                    and not self.closed and not self.delivery_gap and not self.out
                    and self.diary_command is None and not self.reconciling, 'TURN_BLOCKED')
            if self.field_extension is not None:
                observed = self.projection_status()
                keys = ('source_head', 'session', 'epoch', 'child_pid', 'carrier_sha256', 'carrier_blob')
                require(type(expected_pin) is dict and set(expected_pin) == set(keys)
                        and all(type(expected_pin[k]) is type(observed[k]) and expected_pin[k] == observed[k] for k in keys),
                        'TURN_PIN_MISMATCH')
                require(observed['journal_readback'] == 'MATCHED_LOCAL_READBACK'
                        and observed['child_alive'] is True and observed['phase'] in ('IDLE', 'TERMINAL')
                        and observed['diary_mode'] in ('ACTIVE', 'OPTED_OUT', 'REVOKED'), 'TURN_CONTINUITY_UNPROVEN')
            require(request_id not in self.used_ids and len(self.used_ids) < 4096, 'REQUEST_ID_REUSED_OR_LIMIT')
            self.used_ids.add(request_id)
            self.pending = {'event': 'turn', 'text': text, 'requestId': request_id,
                            'session': self.session, 'persist': False}
            self.owner = self.envelope = None
            self.field_owner = self.field_diary = None
            self.completion_attempted = self.reconciling = False
            self.phase = 'DISPATCH_ATTEMPTED'
            # The pinned bridge's 90s window starts no earlier than dispatch. A
            # conservative local deadline cannot extend that original window.
            self.deadline = time.monotonic() + 90.0
            self._save()
            self._send(self.pending)

    def complete(self, answer):
        require(isinstance(answer, str) and canonical(answer) and units(answer) <= 4096, 'ANSWER_ARGUMENT_INVALID')
        with self.mu:
            require(self.pending is not None and self.phase == 'AWAITING_HOST'
                    and self.envelope is not None and not self.completion_attempted
                    and not self.failed, 'COMPLETION_BLOCKED')
            require(time.monotonic() < self.deadline, 'DEADLINE_EXPIRED_NO_COMPLETION')
            need = self.envelope
            self.completion_attempted = True
            self.phase = 'COMPLETION_ATTEMPTED'
            self._save()
            self._send({'event': 'host_completion', 'requestId': need['requestId'],
                        'challenge': need['challenge'], 'prompt_sha256': need['prompt_sha256'],
                        'answer': answer}, deadline=self.deadline)

    def reconcile(self):
        with self.mu:
            require(self.pending is not None and self.phase in ('UNRESOLVED', 'OWNER_OBSERVED', 'COMPLETION_ATTEMPTED', 'DISPATCH_ATTEMPTED')
                    and not self.reconciling and not self.failed and not self.closed, 'RECONCILIATION_BLOCKED')
            # The caller cannot supply a new ID, a replacement text or a new grant.
            self.reconciling = True
            self.reconcile_id = self.pending['requestId']
            self._send({**self.pending, 'event': 'reconcile_turn',
                        'ack': 'CALLER_REQUESTED_LOCAL_RECONCILIATION'})

    def _terminal(self, turn, status, reason, *, readback=False):
        require(self.pending is not None, 'TERMINAL_WITHOUT_PENDING')
        self.last_terminal = {'request_id': self.pending['requestId'], 'turn': turn,
                              'diary_status': status, 'diary_reason': reason,
                              'basis': 'SAME_ID_LOCAL_READBACK' if readback else 'OWNER_AND_DIARY_OBSERVED',
                              'owner_observed': self.owner, 'delivery': 'NOT_ATTESTED'}
        self.pending = self.owner = self.envelope = None
        self.completion_attempted = False
        if readback:
            self.reconciling = False
            self.reconcile_id = None
        self.phase = 'TERMINAL'
        self._save()

    def _observe(self, e):
        schema = e.get('schema')
        if not self.boot:
            require(schema == 'ikant-session-bootstrap-receipt/1' and e.get('status') == 'PASS_SCOPED'
                    and e.get('expected_head') == self.head and e.get('runtime_executed') is False
                    and e.get('native_chat_delivery') == 'NOT_ATTESTED', 'BOOTSTRAP_NOT_CORRELATED')
            self.boot = True
            pre = e.get('diary_preflight') or {}
            self.diary_ready = pre.get('status') == 'READY_SCOPED' and pre.get('session') == self.session
            if self.diary_ready:
                self.diary_mode = 'ACTIVE'
            self._save()
        elif self.diary_command is not None and e.get('event') in ('diary_status', 'diary_opted_out', 'diary_enabled', 'diary_enable_blocked', 'diary_revoked'):
            op = self.diary_command
            require(e.get('new_turn') is False, 'DIARY_CONTROL_NEW_TURN')
            if op == 'status':
                require(e.get('event') == 'diary_status' and e.get('session') == self.session, 'DIARY_STATUS_NOT_CORRELATED')
                self.diary_enable_eligible = e.get('can_enable') is True
                self.diary_status_observed = {k:e.get(k) for k in ('status','reason','can_enable')}
            elif op == 'opt_out':
                require(e.get('event') == 'diary_opted_out' and e.get('session') == self.session
                        and e.get('status') == 'OPTED_OUT', 'OPT_OUT_NOT_CORRELATED')
                self.diary_mode = 'OPTED_OUT'
                self.diary_ready = True
                self.diary_status_observed = None
                self.diary_enable_eligible = False
            elif op == 'enable':
                self.diary_enable_eligible = False  # fresh status required for another offer
                require((e.get('event') == 'diary_enabled' and e.get('status') == 'READY_SCOPED'
                         and e.get('session') == self.session)
                        or (e.get('event') == 'diary_enable_blocked' and e.get('status') == 'BLOCKED'),
                        'DIARY_ENABLE_NOT_CORRELATED')
                if e['event'] == 'diary_enabled':
                    self.diary_mode = 'ACTIVE'
                    self.diary_ready = True
                    self.diary_status_observed = None
                else:
                    # A blocked enable is a new correlated result of the sole
                    # in-flight control; never reuse an older AVAILABLE observation.
                    self.diary_status_observed = {'status':'BLOCKED','reason':e.get('reason'),'can_enable':False}
            elif op == 'revoke':
                require(e.get('event') == 'diary_revoked' and e.get('session') == self.session, 'DIARY_REVOKE_NOT_CORRELATED')
                self.diary_mode = 'REVOKED'
                self.diary_ready = True
                self.diary_status_observed = None
                self.diary_enable_eligible = False
                self.last_diary = None  # invalidate old delivery eligibility
            self.diary_command = None
            self._save()
        elif schema == ENVELOPE:
            require(self.pending is not None and self.phase == 'DISPATCH_ATTEMPTED'
                    and e.get('event') == 'host_language_request' and e.get('status') == 'AWAITING_HOST'
                    and e.get('source_head') == self.head and e.get('requestId') == self.pending['requestId']
                    and e.get('session') == self.session and isinstance(e.get('challenge'), str)
                    and re.fullmatch('[0-9a-f]{32}', e['challenge'])
                    and isinstance(e.get('input'), str) and isinstance(e.get('instructions'), str)
                    and e.get('prompt_sha256') == digest(json.dumps([e['input'], e['instructions']], ensure_ascii=False, separators=(',', ':')))
                    and e.get('challenge_is_authentication') is False, 'ENVELOPE_NOT_CORRELATED')
            self.envelope = e
            self.phase = 'AWAITING_HOST'
            self._save()
        elif schema == OWNER and e.get('status') == 'PASS_SCOPED':
            require(self.pending is not None and self.owner is None, 'UNEXPECTED_OWNER')
            owner = validate_owner(e, self.pending, self.head, self.envelope, self.completion_attempted)
            expected_turn = (self.last_terminal or {}).get('turn', 0) + 1
            require(owner['turn'] == expected_turn, 'OWNER_TURN_SEQUENCE_INVALID')
            self.owner = owner
            self.phase = 'OWNER_OBSERVED'
            self._save()
        elif schema == DIARY:
            require(self.pending is not None and self.owner is not None and e.get('source_head') == self.head
                    and e.get('request_id') == self.pending['requestId'] and e.get('turn') == self.owner['turn']
                    and e.get('status') in ('CREATED_SCOPED', 'DOCUMENT_NOT_CREATED')
                    and e.get('chat_attachment') == 'NOT_ATTESTED' and e.get('automatic_chat_hook') is False,
                    'DIARY_NOT_CORRELATED')
            require((e['status'] == 'CREATED_SCOPED' and self.diary_mode == 'ACTIVE'
                     and isinstance(e.get('artifact'), dict) and e.get('reason') is None)
                    or (e['status'] == 'DOCUMENT_NOT_CREATED' and e.get('artifact') is None
                        and e.get('download_url') is None and isinstance(e.get('reason'), str)),
                    'DIARY_DISPOSITION_INVALID')
            # Close operational disposition, not file existence or delivery.
            self._terminal(e['turn'], e['status'], e.get('reason'))
            self.last_diary = json.dumps(e, sort_keys=True, ensure_ascii=True) if e['status'] == 'CREATED_SCOPED' else None
        elif schema == RECON:
            require(self.reconciling and e.get('request_id') == self.reconcile_id
                    and e.get('session') == self.session and e.get('source_git_head') == self.head
                    and e.get('origin') == 'SESSION_CHAT_LOCAL_NODE' and e.get('new_turn') is False
                    and e.get('answer') is None and e.get('oneshell') is None
                    and e.get('automatic_retry') is False, 'READBACK_NOT_CORRELATED')
            self.reconciling = False
            self.reconcile_id = None
            t = e.get('host_terminal') or {}
            valid_terminal = (e.get('status') == 'APPLIED' and e.get('reason') == 'MATCHED_VALIDATED_REQUEST_LEDGER'
                    and e.get('evidence') == 'PROCESS_LOCAL_STATE' and type(e.get('turn')) is int
                    and e['turn'] > 0 and type(e.get('state_seq')) is int and e['state_seq'] >= e['turn']
                    and t.get('status') == 'LOCAL_DISPOSITION_RECORDED'
                    and t.get('request_id') == e['request_id'] and t.get('session') == self.session
                    and t.get('source_head') == self.head and t.get('turn') == e['turn']
                    and t.get('diary_status') in ('CREATED_SCOPED', 'DOCUMENT_NOT_CREATED')
                    and t.get('delivery') == 'NOT_ATTESTED'
                    and (t['diary_status'] != 'CREATED_SCOPED' or self.diary_mode == 'ACTIVE')
                    and (self.owner is None or (self.owner['turn'] == e['turn'] and self.owner['seq'] == e['state_seq']))
                    and (t['diary_status'] == 'CREATED_SCOPED' and t.get('diary_reason') is None
                         or t['diary_status'] == 'DOCUMENT_NOT_CREATED' and isinstance(t.get('diary_reason'), str)))
            if self.pending is None:
                last = self.last_terminal or {}
                require(valid_terminal and last.get('request_id') == e['request_id']
                        and last.get('turn') == e['turn'] and last.get('diary_status') == t['diary_status']
                        and last.get('diary_reason') == t.get('diary_reason'), 'TERMINAL_READBACK_CONFLICT')
            elif valid_terminal and e['turn'] == (self.last_terminal or {}).get('turn', 0) + 1:
                self.last_diary = None # Readback contains no artifact evidence.
                self._terminal(e['turn'], t['diary_status'], t.get('diary_reason'), readback=True)
            else:
                self._unresolved()
        elif schema == OWNER and e.get('status') == 'NO_VERIFIED_OWNER_ANSWER':
            require((e.get('oneshell') or {}).get('slots', {}).get('A') == '' and e.get('new_turn') is False,
                    'FAILURE_WITH_ANSWER')
            self.reconciling = False
            self.reconcile_id = None
            self.diary_command = None
            self._unresolved()
        else:
            raise GuardError('UNEXPECTED_CHILD_EVENT')
        # Keep only the current event in volatile memory for read-only projection.
        # Never append a transcript to disk; clear at the next admitted dispatch.
        if self.field_extension is not None:
            if schema == 'ikant-session-bootstrap-receipt/1':
                self.field_boot = {k:e[k] for k in ('status','expected_head') if k in e}
            elif schema == OWNER and e.get('status') == 'PASS_SCOPED':
                self.field_owner = {k:e[k] for k in ('schema','status','new_turn','origin','source_git_head','native_chat_delivery','mcp_invoked') if k in e}
                for key, fields in {'owner_receipt': ('schema','scope','request_id','turn','seq','answer_sha256','request_sha256','state_sha256','provider_invoked','native_chat_delivery','source_git_head','identity_projection_sha256','evidence_class'), 'oneshell': ('slots','text'), 'visual': ('slots','machine_order','original_a_sha256','slot_sha256','host_render_plan','native_ui_attested','host_delivery_attested'), 'identity_projection': ('projection_sha256','delivery','phenomenology','authority')}.items():
                    self.field_owner[key] = {k:e[key][k] for k in fields if k in (e.get(key) or {})}
            elif schema == DIARY:
                self.field_diary = {k:e[k] for k in ('schema','source_head','request_id','turn','status','reason','chat_attachment') if k in e}
                if isinstance(e.get('artifact'),dict): self.field_diary['artifact'] = {}
        self._notify(e)

    def _read(self):
        try:
            # Buffered bounded reads, never raw append-only transcript on disk.
            with self.process.stdout as raw:
                import io
                stream = io.BufferedReader(raw)
                while True:
                    line = stream.readline(MAX_OUTPUT + 1)
                    if not line:
                        break
                    require(len(line) <= MAX_OUTPUT and line.endswith(b'\n'), 'CHILD_OUTPUT_LIMIT')
                    event = strict_json(line)
                    with self.mu:
                        self._observe(event)
        except Exception:
            with self.mu:
                self.failed = True
                try:
                    self._unresolved()
                except Exception:
                    pass
                self.changed.notify_all()
        finally:
            with self.mu:
                self.closed = True
                if self.pending is not None:
                    try:
                        self._unresolved()
                    except Exception:
                        pass
                self.changed.notify_all()

    def next(self, timeout=10.0):
        with self.changed:
            end = time.monotonic() + min(max(timeout, 0.0), 120.0)
            while not self.out and not self.failed and not self.closed:
                left = end - time.monotonic()
                if left <= 0:
                    break
                self.changed.wait(left)
            return self.out.popleft() if self.out else None

    def status(self):
        with self.mu:
            return {'source_head': self.head, 'session': self.session, 'phase': self.phase,
                    'pending': self.pending is not None, 'failed': self.failed,
                    'child_alive': self.process.poll() is None, 'delivery_gap': self.delivery_gap,
                    'diary_mode': self.diary_mode, 'native_chat_delivery': 'NOT_ATTESTED'}

    def projection_status(self):
        """Minimized, read-only field witness; never a grant or answer admission."""
        with self.mu:
            status = self.status()
            check = 'UNKNOWN'
            try:
                path = self.directory / 'journal.json'
                fd = os.open(path, os.O_RDONLY | os.O_NOFOLLOW | os.O_NONBLOCK)
                with os.fdopen(fd, 'rb') as f:
                    st = os.fstat(f.fileno())
                    require(stat.S_ISREG(st.st_mode) and st.st_uid == os.geteuid()
                            and stat.S_IMODE(st.st_mode) == 0o600 and st.st_size <= MAX_OUTPUT,
                            'PROJECTION_JOURNAL_INVALID')
                    raw = f.read(MAX_OUTPUT + 1)
                row = strict_json(raw)
                expected = {'schema': 'ikant-host-operational-journal/1', 'source_head': self.head,
                            'session': self.session, 'epoch': self.epoch,
                            'child_pid': self.process.pid, 'phase': self.phase,
                            'pending': self.pending, 'owner_observed': self.owner,
                            'diary_mode': self.diary_mode, 'last_terminal': self.last_terminal,
                            'delivery': 'NOT_ATTESTED', 'delivery_gap': self.delivery_gap}
                # JSON structural equality must distinguish booleans, integers and floats.
                same = json.dumps(row, sort_keys=True, allow_nan=False) == json.dumps(expected, sort_keys=True, allow_nan=False)
                check = 'MATCHED_LOCAL_READBACK' if same and not self.failed else 'MISMATCH_OR_FAILED'
            except (OSError, GuardError, ValueError, TypeError):
                check = 'UNKNOWN'
            return {'schema': 'ikant-host-field-status/1', **status,
                    'carrier_sha256': _CARRIER_SHA256, 'carrier_blob': _CARRIER_BLOB,
                    'epoch': self.epoch, 'child_pid': self.process.pid,
                    'journal_readback': check, 'owner_observed': self.owner,
                    'last_terminal': self.last_terminal,
                    'reconciling': self.reconciling, 'diary_control_pending': self.diary_command is not None,
                    'authority': 0, 'native_ui_attested': False,
                    'evidence': 'LOCAL_CARRIER_SELF_OBSERVATION_NOT_INDEPENDENT'}

    def field_plan(self, capability='markdown_only'):
        """Read-only compile from observed child events, never pasted owner JSON.

        Return an existing-event view, not a new cognitive turn or UI witness.
        Failure to project cannot erase an admitted answer or authorize replay.
        """
        with self.mu:
            if self.field_extension is None:
                return {'status': 'FIELD_NOT_ADOPTED', 'new_turn': False, 'reading_effect': 'NONE',
                        'native_ui_attested': False}
            module, compiler, matrix = self.field_extension
            snapshot = self.projection_status()
            kw = dict(expected_head=self.head, expected_blob=_CARRIER_BLOB,
                      expected_sha=_CARRIER_SHA256, root=self.field_source)
            try:
                if self.field_owner is not None:
                    frame = module.admitted_frame(self.field_owner, self.field_diary, snapshot, **kw)
                elif self.boot and self.diary_ready and snapshot['child_alive'] and not any((self.pending,self.failed,self.diary_command,self.reconciling,self.delivery_gap)):
                    frame = module.empty_frame('READY', 'Bootstrap e disposizione diario osservati.',
                                               snapshot=snapshot, metadata=self.field_boot, **kw)
                elif self.boot and self.diary_mode == 'UNDECIDED' and snapshot['child_alive'] and not any((self.pending,self.failed,self.diary_command,self.reconciling,self.delivery_gap)):
                    frame = module.empty_frame('H2_CONSENT', 'Scelta esplicita sul diario necessaria.',
                                               snapshot=snapshot, metadata={'operator_approved': self.diary_enable_eligible,
                                               'diary_status': self.diary_status_observed}, **kw)
                else:
                    frame = module.empty_frame('NO_NEW_A', 'Nessuna nuova A osservata; nessun replay.',
                                               snapshot=snapshot, **kw)
                frame = module.field3_frame(frame, snapshot)
                result = module.field3_projection(frame, matrix, capability)
                return {'status': 'LOCAL_PLAN_COMPILED', 'schema': 'ikant-host-field-adoption/1',
                        'source_head': self.head, 'compiler': compiler.copy(),
                        'carrier_blob': _CARRIER_BLOB, 'carrier_sha256': _CARRIER_SHA256,
                        'new_turn': False, 'reading_effect': 'NONE', 'native_ui_attested': False,
                        'publication': 'READ_ONLY_EXISTING_EVENT',
                        'composition_sha256': module.canonical_hash(module.composition_contract(result)), **result}
            except (ValueError, KeyError, TypeError, OSError):
                return {'status': 'FIELD_PROJECTION_BLOCKED', 'new_turn': False, 'reading_effect': 'NONE',
                        'native_ui_attested': False, 'reason': 'PLAN_NOT_QUALIFIED_KEEP_EXISTING_OWNER_A'}

    def artifact_eligibility(self, event):
        # Never a chat link or proof of human delivery. Re-read at retrieval time.
        with self.mu:
            if event.get('schema') != DIARY or event.get('status') != 'CREATED_SCOPED':
                return {'eligible': False, 'reason': 'NO_CREATED_DISPOSITION'}
            if self.diary_mode != 'ACTIVE' or not self.diary_directory:
                return {'eligible': False, 'reason': 'DIARY_NOT_ACTIVE'}
            if self.diary_command == 'revoke':
                return {'eligible': False, 'reason': 'REVOCATION_PENDING'}
            if self.last_diary != json.dumps(event, sort_keys=True, ensure_ascii=True):
                return {'eligible': False, 'reason': 'NO_CORRELATED_ARTIFACT_OBSERVATION'}
            try:
                a = event['artifact']
                directory = pathlib.Path(self.diary_directory)
                path = pathlib.Path(a['path'])
                require(directory.is_absolute() and directory.resolve() == directory
                        and path.is_absolute() and path.parent == directory
                        and a['source_head'] == self.head and a['readback_verified'] is True
                        and a['privacy'] == 'ANSWERS_REDACTED' and SHA.fullmatch(a['sha256']), 'ARTIFACT_METADATA_INVALID')
                dst = directory.stat()
                require(stat.S_IMODE(dst.st_mode) == 0o700 and dst.st_uid == os.geteuid(), 'ARTIFACT_DIRECTORY_INVALID')
                fd = os.open(path, os.O_RDONLY | os.O_NOFOLLOW | os.O_NONBLOCK)
                with os.fdopen(fd, 'rb') as f:
                    st = os.fstat(f.fileno())
                    require(stat.S_ISREG(st.st_mode) and st.st_uid == os.geteuid()
                            and stat.S_IMODE(st.st_mode) == 0o600 and 0 < st.st_size <= 2 * MAX_OUTPUT,
                            'ARTIFACT_FILE_INVALID')
                    data = f.read(2 * MAX_OUTPUT + 1)
                    require(len(data) == st.st_size and hashlib.sha256(data).hexdigest() == a['sha256'], 'ARTIFACT_DIGEST_INVALID')
                return {'eligible': True, 'reason': 'LOCAL_BYTES_READBACK_ONLY'}
            except (OSError, GuardError, KeyError, TypeError, ValueError):
                return {'eligible': False, 'reason': 'ARTIFACT_NOT_VERIFIED'}

    def current_artifact_status(self, request_id):
        """Re-read current eligibility; no path, link, grant or delivery witness."""
        with self.mu:
            if not isinstance(request_id, str) or not NAME.fullmatch(request_id):
                return {'eligible': False, 'reason': 'REQUEST_ID_INVALID'}
            if (self.pending is not None or self.diary_command is not None or self.reconciling
                    or self.failed or self.closed or self.delivery_gap
                    or self.process is None or self.process.poll() is not None):
                return {'eligible': False, 'reason': 'CARRIER_NOT_SETTLED'}
            if self.last_diary is None:
                return {'eligible': False, 'reason': 'NO_CORRELATED_ARTIFACT_OBSERVATION'}
            event = json.loads(self.last_diary)
            if event.get('request_id') != request_id:
                return {'eligible': False, 'reason': 'REQUEST_ID_MISMATCH'}
            # A local byte match is not a terminal witness. Re-read the same
            # journal under the existing lock before each delivery eligibility.
            snapshot = self.projection_status()
            terminal = snapshot.get('last_terminal') or {}
            if (snapshot.get('journal_readback') != 'MATCHED_LOCAL_READBACK'
                    or snapshot.get('phase') != 'TERMINAL'
                    or terminal.get('basis') != 'OWNER_AND_DIARY_OBSERVED'
                    or terminal.get('request_id') != request_id
                    or type(terminal.get('turn')) is not int or terminal['turn'] < 1
                    or terminal.get('turn') != event.get('turn')
                    or terminal.get('diary_status') != 'CREATED_SCOPED'
                    or terminal.get('diary_reason') is not None
                    or event.get('source_head') != self.head):
                return {'eligible': False, 'reason': 'ARTIFACT_TERMINAL_NOT_CORRELATED'}
            return self.artifact_eligibility(event)

    def mark_delivery_gap(self):
        with self.mu:
            self.delivery_gap = True
            self._save()

    def close(self):
        # Explicit test/operator teardown only. Never called as a recovery route.
        if self.process is not None:
            self.process.stdin.close()
            try:
                self.process.wait(timeout=5)
            except subprocess.TimeoutExpired:
                self.process.terminate()
                self.process.wait(timeout=5)
            self.reader.join(timeout=5)


def serve_local(carrier):
    """Optional same-UID Linux AF_UNIX adapter. Caller authority remains external."""
    require(hasattr(socket, 'SO_PEERCRED'), 'PEER_CREDENTIALS_UNAVAILABLE')
    path = carrier.directory / 'port'
    with socket.socket(socket.AF_UNIX, socket.SOCK_STREAM) as server:
        # Publish only a listening, mode-0600 socket. The staging name is
        # inside the private same-UID directory; no process-global umask change.
        staging = carrier.directory / '.p'
        require(not path.exists() and not staging.exists(), 'SOCKET_PATH_OCCUPIED')
        server.bind(str(staging))
        try:
            os.chmod(staging, 0o600)
            server.listen(1)
            os.rename(staging, path)
        finally:
            if staging != path:
                staging.unlink(missing_ok=True)
        server.settimeout(0.5)
        while carrier.process.poll() is None:
            try:
                conn, _ = server.accept()
            except TimeoutError:
                continue
            with conn:
                result = None
                try:
                    _, uid, _ = struct.unpack('3i', conn.getsockopt(socket.SOL_SOCKET, socket.SO_PEERCRED, 12))
                    require(uid == os.geteuid(), 'PEER_NOT_AUTHORIZED')
                    conn.settimeout(2.0)
                    with conn.makefile('rb') as f:
                        line = f.readline(24001)
                    require(0 < len(line) <= 24000 and line.endswith(b'\n'), 'SOCKET_INPUT_LIMIT')
                    obj = strict_json(line)
                    op = obj.get('op')
                    if op == 'turn' and set(obj) == {'op', 'text', 'requestId', 'expectedPin'} and carrier.field_extension is not None:
                        carrier.turn(obj['text'], obj['requestId'], obj['expectedPin']); result = {'status': 'DISPATCH_ATTEMPTED'}
                    elif op == 'turn' and set(obj) == {'op', 'text', 'requestId'} and carrier.field_extension is None:
                        carrier.turn(obj['text'], obj['requestId']); result = {'status': 'DISPATCH_ATTEMPTED'}
                    elif op == 'complete' and set(obj) == {'op', 'answer'}:
                        carrier.complete(obj['answer']); result = {'status': 'COMPLETION_ATTEMPTED'}
                    elif op == 'reconcile' and set(obj) == {'op'}:
                        carrier.reconcile(); result = {'status': 'READBACK_ATTEMPTED'}
                    elif op in ('opt_out', 'enable', 'revoke', 'status_diary') and set(obj) == {'op'}:
                        carrier.diary('status' if op == 'status_diary' else op); result = {'status': 'CONTROL_ATTEMPTED'}
                    elif op == 'projection_status' and set(obj) == {'op'}:
                        result = {'status': 'OBSERVATION_ONLY', 'projection': carrier.projection_status()}
                    elif op == 'field_plan' and set(obj) == {'op', 'capability'}:
                        result = carrier.field_plan(obj['capability'])
                    elif op == 'attachment_context' and set(obj) == {'op', 'requestId'}:
                        require(isinstance(obj['requestId'], str) and NAME.fullmatch(obj['requestId']), 'REQUEST_ID_INVALID')
                        with carrier.mu:
                            result = {'status': 'OBSERVATION_ONLY', 'schema': 'ikant-host-attachment-context/1',
                                      'projection': carrier.projection_status(),
                                      'eligibility': carrier.current_artifact_status(obj['requestId']),
                                      'request_id': obj['requestId'], 'native_delivery': 'NOT_ATTESTED',
                                      'new_turn': False, 'authority': 0}
                    elif op == 'artifact_status' and set(obj) == {'op', 'requestId'}:
                        result = {'status': 'OBSERVATION_ONLY', 'attachment_eligibility': carrier.current_artifact_status(obj['requestId'])}
                    elif op == 'status' and set(obj) == {'op'}:
                        result = {'status': 'OBSERVATION_ONLY', 'carrier': carrier.status()}
                    elif op == 'next' and set(obj) == {'op'}:
                        event = carrier.next(0.0)
                        result = {'status': 'OBSERVATION_ONLY', 'event': event}
                        if event is not None and event.get('schema') == DIARY:
                            result['attachment_eligibility'] = (carrier.current_artifact_status(event.get('request_id'))
                                if event.get('status') == 'CREATED_SCOPED' else carrier.artifact_eligibility(event))
                    else:
                        raise GuardError('OPERATION_NOT_SUPPORTED')
                    conn.sendall((json.dumps(result, ensure_ascii=True)+'\n').encode())
                except (ValueError, GuardError, OSError, TypeError):
                    if result is not None and result.get('event') is not None:
                        try:
                            carrier.mark_delivery_gap()
                        except OSError:
                            pass
                    # No candidate text, challenge, or path in diagnostics.
                    try:
                        conn.sendall(b'{"status":"BLOCKED_OR_UNCERTAIN","automatic_retry":false}\n')
                    except OSError:
                        pass
    path.unlink(missing_ok=True)


def authenticated_stage_zero(archive, expected_sha, head, source, sibling):
    """Independent digest is an external caller obligation, never derived from lock.

    This is a second, bounded check after the trusted Host's pre-execution gate.
    Execute only the exact verifier bytes in the authenticated archive, never a
    second read of a mutable sibling. A private snapshot binds verification to
    the very bytes measured here. No new grants or runtime state.
    """
    require(isinstance(expected_sha, str) and SHA.fullmatch(expected_sha),
            'INDEPENDENT_ARCHIVE_DIGEST_REQUIRED')
    path = pathlib.Path(archive)
    require(path.is_file() and not path.is_symlink(), 'ARCHIVE_BOUNDARY')
    with path.open('rb') as handle:
        raw = handle.read(1048577)
    require(len(raw) <= 1048576 and hashlib.sha256(raw).hexdigest() == expected_sha,
            'ARCHIVE_DIGEST_MISMATCH_BEFORE_VERIFIER')
    with zipfile.ZipFile(io.BytesIO(raw)) as z:
        infos = z.infolist()
        require(len(infos) in (27,FIELD_HOST_COUNT) and len({i.filename for i in infos}) == len(infos),
                'ARCHIVE_ENTRY_BOUNDARY')
        def bounded(name, limit):
            info = z.getinfo(name)
            require(not info.is_dir() and not (info.flag_bits & 1)
                    and stat.S_IFMT(info.external_attr >> 16) in (0, stat.S_IFREG)
                    and info.file_size <= limit, 'STAGE_ZERO_ENTRY_BOUNDARY')
            with z.open(info) as handle:
                data = handle.read(limit + 1)
            require(len(data) == info.file_size and len(data) <= limit, 'STAGE_ZERO_ENTRY_BOUNDARY')
            return data
        name = 'scripts/verify-session-handoff.py'
        helper = bounded(name, 65536)
        lock = strict_json(bounded('source-lock.json', 65536))
        require(lock.get('head') == head, 'STAGE_ZERO_HEAD_MISMATCH')
        def pin(data, row, expected_path):
            require(row.get('path') == expected_path and row.get('sha256') == hashlib.sha256(data).hexdigest()
                    and row.get('sha') == hashlib.sha1(f'blob {len(data)}\0'.encode() + data).hexdigest(),
                    'STAGE_ZERO_COMPONENT_MISMATCH')
        pin(helper, lock.get('handoff_verifier') or {}, name)
        if len(infos) == FIELD_HOST_COUNT:
            cname = 'scripts/session-host-carrier.py'
            carrier = bounded(cname, 65536)
            host = lock.get('handoff_host') or {}
            rows = [x for x in host.get('components', []) if x.get('path') == cname]
            require(host.get('profile') == FIELD_HOST_PROFILE and len(rows) == 1,
                    'FIELD_EXTENSION_REQUIRED')
            pin(carrier, rows[0], cname)
            require(hashlib.sha256(carrier).hexdigest() == _CARRIER_SHA256, 'FIELD_CARRIER_MISMATCH')
    sibling = pathlib.Path(sibling)
    require(sibling.is_file() and not sibling.is_symlink() and sibling.stat().st_size == len(helper)
            and sibling.read_bytes() == helper, 'TRUSTED_STAGE_ZERO_MISMATCH')
    with tempfile.TemporaryDirectory(prefix='ikant-authenticated-stage0-') as tmp:
        work = pathlib.Path(tmp)
        snapshot = work / 'archive.zip'
        verifier = work / 'verify.py'
        snapshot.write_bytes(raw)
        verifier.write_bytes(helper)
        result = subprocess.run([sys.executable, '-I', str(verifier), str(snapshot), head,
                                 expected_sha, str(source)], capture_output=True, check=True, timeout=60)
    return strict_json(result.stdout)


if __name__ == '__main__':
    import argparse
    import sys
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument('--directory', required=True)
    source_group = p.add_mutually_exclusive_group(required=True)
    source_group.add_argument('--archive')
    source_group.add_argument('--checkout')
    p.add_argument('--expected-archive-sha256')
    p.add_argument('--head', required=True)
    p.add_argument('--session', required=True)
    args = p.parse_args()
    require(GIT.fullmatch(args.head) and NAME.fullmatch(args.session), 'PIN_INVALID')
    directory = pathlib.Path(args.directory).absolute()
    require(not directory.exists() and directory.parent.resolve() == directory.parent, 'FRESH_DIRECTORY_REQUIRED')
    lock_path = None
    field_extension = None
    if args.archive is not None:
        # Caller already authenticated the archive and launcher before executing
        # this program. Re-check the independent digest and bind verifier bytes.
        verifier = pathlib.Path(__file__).resolve().with_name('verify-session-handoff.py')
        source = directory.with_name(directory.name + '-source')
        verified = authenticated_stage_zero(args.archive, args.expected_archive_sha256,
                                            args.head, source, verifier)
        require(verified.get('schema') == 'ikant-session-handoff-verifier/1'
                and verified.get('head') == args.head and verified.get('files') in (27,FIELD_HOST_COUNT)
                and verified.get('archive_sha256') == args.expected_archive_sha256,
                'STAGE_ZERO_READBACK_INVALID')
        if verified.get('files') == FIELD_HOST_COUNT:
            host = verified.get('handoff_host') or {}
            row = next((x for x in host.get('components',[]) if x.get('path')=='scripts/session-host-carrier.py'), {})
            require(host.get('profile')==FIELD_HOST_PROFILE and row.get('sha')==_CARRIER_BLOB and row.get('sha256')==_CARRIER_SHA256, 'HOST_COMPONENT_PIN_MISMATCH')
            field_extension = load_field_compiler(source, verified, args.head)
        lock_path = source / 'source-lock.json'
    else:
        require(args.expected_archive_sha256 is None, 'CHECKOUT_ARCHIVE_MODE_CONFLICT')
        source = pathlib.Path(args.checkout).resolve()
        def git(*argv):
            return subprocess.check_output(['git', *argv], cwd=source, text=True, timeout=10).strip()
        require(pathlib.Path(git('rev-parse', '--show-toplevel')).resolve() == source
                and git('rev-parse', 'HEAD') == args.head
                and not git('status', '--porcelain', '--untracked-files=no'), 'CHECKOUT_NOT_CLEAN_PINNED')
        # Use the existing exact-Git builder: bare Git mode is not the qualified
        # 27-file handoff diary profile. No opt-out or ingress bypass.
        checkout = source
        source = directory.with_name(directory.name + '-source')
        result = subprocess.run(['node', 'scripts/build-session-handoff.mjs', '--stage', str(source)],
                                cwd=checkout, capture_output=True, check=True, timeout=60)
        staged = strict_json(result.stdout)
        require(staged.get('schema') == 'ikant-session-handoff-stage/1'
                and staged.get('status') == 'PASS_SCOPED' and staged.get('head') == args.head
                and staged.get('files') == 27, 'STAGE_READBACK_INVALID')
        lock_path = source / 'source-lock.json'
    # No socket operation can grant a diary. The launcher must separately
    # authenticate source/digest provenance and witness operator/user consent.
    diary_keys = ('IKANT_DIARY_AUTO_ENABLED', 'IKANT_DIARY_OPERATOR_APPROVED',
                  'IKANT_DIARY_USER_APPROVED', 'IKANT_DIARY_APPROVED_SESSION',
                  'IKANT_DIARY_OUTPUT_DIR')
    env = {k: os.environ[k] for k in diary_keys if k in os.environ}
    carrier = Carrier(directory, source, args.head, args.session, lock_path=lock_path, env=env, field_extension=field_extension)
    try:
        serve_local(carrier)
    finally:
        # Operator teardown or actual child exit only; guard failures leave the
        # socket read-only while the original child lives. No automatic restart.
        carrier.close()
