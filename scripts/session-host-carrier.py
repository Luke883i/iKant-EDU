"""POSIX Host operational carrier; no authority."""
import collections
import base64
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

FIELD_HOST_PROFILE = "FIELD3_HOST_EXTENSION/3"
FIELD_HOST_FILES = frozenset(['assets/branding/ikant-voice-avatar.png', 'scripts/host-brand-plan.py', 'scripts/host-brand-transport.py', 'scripts/host-continuity.py', 'scripts/host-diary-attachment.mjs', 'scripts/oneshell-field-projection.py', 'scripts/session-host-carrier.py', 'scripts/oneshell-consumer.py', 'scripts/oneshell-last-mile.py'])
FIELD_HOST_COUNT = 27 + len(FIELD_HOST_FILES)

KEYS = ('ESITO', 'A', 'B', 'PROVA', 'EDGE', 'NEXT')
NAME = re.compile(r'[A-Za-z0-9_-]{1,90}\Z')
SHA = re.compile(r'[0-9a-f]{64}\Z')
GIT = re.compile(r'[0-9a-f]{40}\Z')
WS = re.compile('[\u0009-\u000d\u0020\u00a0\u1680\u2000-\u200a\u2028\u2029\u202f\u205f\u3000\ufeff]+')
MAX_OUTPUT = 1024 * 1024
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
        if name=='scripts/host-continuity.py': preparation_bytes=data
    path = pathlib.Path(source) / 'scripts/oneshell-field-projection.py'
    data = path.read_bytes()
    row = rows['scripts/oneshell-field-projection.py']
    require(hashlib.sha256(data).hexdigest() == row['sha256']
            and hashlib.sha1(f'blob {len(data)}\0'.encode() + data).hexdigest() == row['sha'], 'FIELD_COMPILER_MISMATCH')
    module = types.ModuleType('ikant_observed_field_compiler')
    module.__file__ = str(path)
    exec(compile(data, str(path), 'exec'), module.__dict__)
    module._preparation_bytes=preparation_bytes
    # The read-only reference consumer revalidates the same authenticated private root.
    module._reference_pins={name:rows[name]['sha256'] for name in FIELD_HOST_FILES}
    module._reference_pins['source-lock.json']=hashlib.sha256((pathlib.Path(source)/'source-lock.json').read_bytes()).hexdigest()
    owner = verified.get('presentation_binding') or {}
    raw = (pathlib.Path(source) / 'project/ONESHELL_PRESENTATION.md').read_bytes()
    require(owner.get('path')=='project/ONESHELL_PRESENTATION.md' and hashlib.sha256(raw).hexdigest()==owner.get('sha256')
            and hashlib.sha1(f'blob {len(raw)}\0'.encode() + raw).hexdigest()==owner.get('sha'), 'FIELD_OWNER_MISMATCH')
    module._reference_pins['project/ONESHELL_PRESENTATION.md']=owner['sha256']
    return module, dict(row), module.load_matrix(raw=raw.decode('utf-8'))

FOCUS_MODE = 'IKANT_FOCUS_MODE'
FOCUS_KEYS = frozenset((FOCUS_MODE, 'IKANT_FOCUS_CANARY_ENABLED',
    'IKANT_FOCUS_CANARY_OPERATOR_ACK', 'IKANT_FOCUS_TRUSTED_ISSUER',
    'IKANT_FOCUS_CONSENT_ISSUER', 'IKANT_FOCUS_RELEASE_ISSUER',
    'IKANT_FOCUS_REVOCATION_ISSUER', 'IKANT_FOCUS_AUDIENCE',
    'IKANT_FOCUS_ISSUER_PUBLIC_KEY_B64', 'IKANT_FOCUS_CONSENT_PUBLIC_KEY_B64',
    'IKANT_FOCUS_RELEASE_PUBLIC_KEY_B64', 'IKANT_FOCUS_REVOCATION_PUBLIC_KEY_B64',
    'IKANT_FOCUS_ROTATION_DIR', 'IKANT_FOCUS_ROTATION_GENESIS_SHA256',
    'IKANT_FOCUS_NONCE_DIR'))

def operator_focus_environment(environ, *, requested=False):
    """Explicit operator config only; transport is not authorization."""
    require(type(requested) is bool, 'FOCUS_SELECTION_INVALID')
    if not requested:
        return {}
    values = {k: v for k, v in environ.items() if k.startswith('IKANT_FOCUS_')}
    require(set(values) <= FOCUS_KEYS, 'FOCUS_CONFIG_UNSUPPORTED')
    require(all(type(v) is str and 0 < len(v) <= 8192 and '\x00' not in v
                for v in values.values()), 'FOCUS_CONFIG_INVALID')
    mode = values.get(FOCUS_MODE)
    require(mode in ('OFF', 'SHADOW', 'CANARY'), 'FOCUS_MODE_INVALID')
    if mode != 'CANARY':
        require(set(values) == {FOCUS_MODE}, 'FOCUS_BASELINE_CONFIG_MIXED')
        return values
    require(set(values) == FOCUS_KEYS, 'FOCUS_CONFIG_INCOMPLETE')
    require(values['IKANT_FOCUS_CANARY_ENABLED'] == '1' and
            values['IKANT_FOCUS_CANARY_OPERATOR_ACK'] == 'REVIEWED_RELEASE_APPROVED',
            'FOCUS_OPERATOR_CONFIGURATION_MISSING')
    for key in FOCUS_KEYS:
        if key.endswith('_PUBLIC_KEY_B64'):
            try:
                outer = base64.b64decode(values[key], validate=True)
                match = re.fullmatch(rb'-----BEGIN PUBLIC KEY-----\r?\n([A-Za-z0-9+/=\r\n]+)-----END PUBLIC KEY-----\r?\n?', outer)
                require(match is not None, 'FOCUS_PUBLIC_KEY_FORMAT')
                der = base64.b64decode(b''.join(match[1].splitlines()), validate=True)
                require(base64.b64encode(outer).decode() == values[key] and len(der) == 44
                        and der.startswith(bytes.fromhex('302a300506032b6570032100')), 'FOCUS_PUBLIC_KEY_FORMAT')
            except (ValueError, TypeError):
                raise GuardError('FOCUS_PUBLIC_KEY_FORMAT') from None
    require(SHA.fullmatch(values['IKANT_FOCUS_ROTATION_GENESIS_SHA256']), 'FOCUS_GENESIS_INVALID')
    dirs = []
    for key in ('IKANT_FOCUS_ROTATION_DIR', 'IKANT_FOCUS_NONCE_DIR'):
        try:
            path = pathlib.Path(values[key]); info = path.lstat()
            require(path.is_absolute() and str(path) == values[key] and len(str(path)) <= 400
                    and path.resolve(strict=True) == path and stat.S_ISDIR(info.st_mode)
                    and info.st_uid == os.geteuid() and stat.S_IMODE(info.st_mode) == 0o700,
                    'FOCUS_PRIVATE_DIRECTORY_REQUIRED')
        except (OSError, RuntimeError):
            raise GuardError('FOCUS_PRIVATE_DIRECTORY_REQUIRED') from None
        dirs.append(path)
    require(dirs[0] != dirs[1] and dirs[0] not in dirs[1].parents and dirs[1] not in dirs[0].parents,
            'FOCUS_DIRECTORY_SCOPE_MIXED')
    return values

_FOCUS_PREFLIGHT_STATUSES = frozenset(('BASELINE_ONLY', 'OPERATOR_CONFIGURATION_MISSING',
    'ROTATION_CONFIGURATION_REQUIRED', 'TRUST_ROOT_UNAVAILABLE', 'GENESIS_PIN_INVALID',
    'DIRECTORY_SCOPE_MIXED', 'PRIVATE_DIRECTORY_REQUIRED', 'LEDGER_METADATA_INVALID',
    'REVOCATION_BYTES_UNAVAILABLE', 'GENESIS_MISMATCH', 'REVOCATION_SIGNATURE_OR_SCHEMA_INVALID',
    'REVOCATION_STALE_OR_INVALID', 'PREFLIGHT_SCOPED'))

def focus_launch_preflight(source, focus, *, node='node'):
    """Readiness via JS trust owner, not a grant."""
    selected = operator_focus_environment(focus, requested=bool(focus))
    env = {k:v for k,v in os.environ.items() if k in ('PATH','HOME','LANG','LC_ALL','TZ','SYSTEMROOT')}
    env.update(selected)
    code = "import {inspectFocusLaunchReadiness as inspect} from './src/focus-trust-policy.mjs'; console.log(JSON.stringify(inspect()));"
    try:
        run = subprocess.run([node, '--input-type=module', '-e', code], cwd=source, env=env,
                             capture_output=True, timeout=10, check=True)
        require(len(run.stdout) <= 4096, 'FOCUS_PREFLIGHT_OUTPUT_INVALID')
        packet = strict_json(run.stdout)
    except (OSError, ValueError, subprocess.SubprocessError, GuardError):
        raise GuardError('FOCUS_PREFLIGHT_UNAVAILABLE') from None
    mode = selected.get(FOCUS_MODE, 'SHADOW')
    require(set(packet) == {'schema','mode','status','ledger','turn_authorization','authority','admitted','ledger_write'}
            and packet['schema']=='ikant-focus-launch-preflight/1' and packet['mode']==mode
            and packet['status'] in _FOCUS_PREFLIGHT_STATUSES
            and packet['ledger'] in ('NOT_INSPECTED','GENESIS_ONLY','WATERMARK_CHECK_DEFERRED_TO_CORE')
            and packet['turn_authorization']=='NOT_ATTESTED' and type(packet['authority']) is int and packet['authority']==0
            and packet['admitted'] is False and packet['ledger_write'] is False,
            'FOCUS_PREFLIGHT_OUTPUT_INVALID')
    require((mode=='CANARY' and packet['status']!='BASELINE_ONLY') or
            (mode!='CANARY' and packet['status']=='BASELINE_ONLY'), 'FOCUS_PREFLIGHT_MODE_MISMATCH')
    require(packet['status']!='PREFLIGHT_SCOPED' or packet['ledger'] in ('GENESIS_ONLY','WATERMARK_CHECK_DEFERRED_TO_CORE'), 'FOCUS_PREFLIGHT_OUTPUT_INVALID')
    return packet

def inspect_focus_request(source, head, session, requested_mode, environ, *, check_channel=False, node='node'):
    """N4 read-only requested/configured/preflight/channel split. No grant, launch,
    reservation, publication or implicit mode change. Only observed operator env.
    Caller must use an authenticated source; check_channel is a separately
    authorized readiness exchange, not permission to publish a binding."""
    require(GIT.fullmatch(head) and NAME.fullmatch(session) and requested_mode in ('OFF','SHADOW','CANARY') and type(check_channel) is bool, 'FOCUS_READINESS_SCOPE')
    report = {'schema':'ikant-focus-provisioning/1','source_head':head,'session':session,
              'requested_mode':requested_mode,'configured_mode':'NOT_OBSERVED',
              'configuration':'NOT_OBSERVED','trust_preflight':'NOT_RUN','channel':'NOT_RUN',
              'missing_fields':[],'reason':None,'launch_candidate':False,
              'turn_authorization':'NOT_ATTESTED','selection':'NOT_ATTESTED',
              'grant_created':False,'authority':0,'new_turn':False,'native_delivery':'NOT_ATTESTED'}
    mode=environ.get(FOCUS_MODE)
    if mode in ('OFF','SHADOW','CANARY'):report['configured_mode']=mode
    if requested_mode=='CANARY':
        report['missing_fields']=sorted(k for k in FOCUS_KEYS if not environ.get(k))
        if not environ.get('IKANT_OPERATOR_FOCUS_CHANNEL'):report['missing_fields'].append('IKANT_OPERATOR_FOCUS_CHANNEL')
    if mode!=requested_mode:
        report['reason']='FOCUS_MODE_NOT_PROVISIONED' if mode is None else 'FOCUS_REQUEST_CONFIGURATION_MISMATCH'
        return report
    try:
        selected=operator_focus_environment(environ,requested=True)
        report['configuration']='VALIDATED_SCOPED'
        packet=focus_launch_preflight(source,selected,node=node)
        report['trust_preflight']=packet['status']
        if packet['status']=='BASELINE_ONLY' and requested_mode!='CANARY':
            report['launch_candidate']=True;return report
        if packet['status']!='PREFLIGHT_SCOPED':report['reason']=packet['status'];return report
        if not check_channel:
            report['reason']='OPERATOR_CHANNEL_READINESS_NOT_AUTHORIZED';return report
        if not environ.get('IKANT_OPERATOR_FOCUS_CHANNEL'):
            report['reason']='OPERATOR_CHANNEL_UNAVAILABLE';return report
        import runpy
        scoped=runpy.run_path(str(pathlib.Path(source)/'scripts/host-continuity.py'))['channel_preflight'](packet,head,session,environ)
        report['channel']='SCOPED' if scoped['status']=='PREFLIGHT_SCOPED' else 'UNAVAILABLE'
        if report['channel']=='SCOPED':report['launch_candidate']=True
        else:report['reason']='OPERATOR_CHANNEL_UNAVAILABLE'
    except GuardError as exc:
        report['reason']=str(exc)
    return report


class Carrier:
    """One fixed child, one session, one in-flight request. No event-log archive."""
    def __init__(self, directory, source, head, session, *, lock_path=None, env=None, node='node', field_extension=None, focus_env=None, allow_prepare=False):
        require(isinstance(head, str) and GIT.fullmatch(head) and NAME.fullmatch(session), 'PIN_INVALID')
        require(focus_env is None or (type(focus_env) is dict and field_extension is not None and lock_path is not None), 'FOCUS_FIELD_REQUIRED')
        focus = operator_focus_environment(focus_env or {}, requested=focus_env is not None)
        require(type(allow_prepare) is bool and (not allow_prepare or (field_extension is not None and lock_path is not None)), 'PREPARATION_FIELD_REQUIRED')
        self.allow_prepare = allow_prepare
        self.prepared_state = None
        self.preparation_owner = None
        self.focus_query=self.focus_reply=self.focus_pending=None
        self.focus_channel=None
        if field_extension:
            self.preparation_owner=types.ModuleType('ikant_preparation_owner')
            exec(compile(field_extension[0]._preparation_bytes,'host-continuity.py','exec'),self.preparation_owner.__dict__)
        self.focus_launch_mode = focus.get(FOCUS_MODE, 'SHADOW')
        self.focus_preflight = None
        if self.focus_launch_mode == 'CANARY':
            self.focus_preflight = focus_launch_preflight(source, focus, node=node)
            require(self.focus_preflight['status']=='PREFLIGHT_SCOPED', 'FOCUS_PREFLIGHT_BLOCKED:'+self.focus_preflight['status'])
            self.focus_channel=self.preparation_owner.require_focus_channel(head,session,os.environ)
        self.directory = pathlib.Path(directory).absolute()
        require(self.directory.parent.resolve() == self.directory.parent, 'DIRECTORY_ALIAS')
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
        self.field_focus = None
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
        child_env = {k: v for k, v in os.environ.items() if k in ('PATH', 'HOME', 'LANG', 'LC_ALL', 'TZ', 'SYSTEMROOT')}
        allowed = {'IKANT_DIARY_AUTO_ENABLED', 'IKANT_DIARY_OPERATOR_APPROVED',
'IKANT_DIARY_USER_APPROVED', 'IKANT_DIARY_APPROVED_SESSION',
'IKANT_DIARY_OUTPUT_DIR'}
        require(set(env or {}) <= allowed, 'OPERATOR_ENV_NOT_SUPPORTED')
        child_env.update(env or {})
        child_env.update(focus)
        if self.focus_channel:child_env['IKANT_HOST_FOCUS_SESSION']=session
        if allow_prepare: child_env['IKANT_HOST_K2_PREPARATION']='1'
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

    def _journal_row(self):
        return {
 'schema': 'ikant-host-operational-journal/1', 'source_head': self.head,
 'session': self.session, 'epoch': self.epoch,
 'child_pid': self.process.pid if self.process is not None else None,
 'phase': self.phase, 'pending': self.pending, 'owner_observed': self.owner,
 'diary_mode': self.diary_mode,
 **({'diary_control_pending':self.diary_command} if self.diary_command is not None else {}),
 'last_terminal': self.last_terminal, 'delivery': 'NOT_ATTESTED',
 'delivery_gap': self.delivery_gap, **({'preparation':self.prepared_state} if self.prepared_state else {}), **({'focus_publication':self.focus_pending} if self.focus_pending else {}), **(self.preparation_owner.revocation_journal(self) if self.preparation_owner else {})}

    def _save(self):
        try:
            atomic_json(self.directory, 'journal.json', self._journal_row())
        except Exception:
            self.failed = True
            raise

    def _notify(self, event):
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
            require(self.diary_command is None, 'DIARY_CONTROL_PENDING')
            require(self.boot and not self.focus_pending and self.focus_query is None and not self.pending
                    and not self.reconciling and not self.failed and not self.closed and not self.delivery_gap, 'DIARY_OPERATION_BLOCKED')
            require(operation == 'status'
                    or (operation == 'opt_out' and self.diary_mode == 'UNDECIDED')
                    or (operation == 'enable' and self.diary_mode != 'ACTIVE')
                    or (operation == 'revoke' and self.diary_mode == 'ACTIVE'), 'DIARY_CHOICE_NOT_AVAILABLE')
            name, ack = events[operation]
            self.diary_command = operation
            e = {'event': name, 'session': self.session}
            if ack is not None:
                e['ack'] = ack
            # Persist the existing control before attempting its single send.
            # A failed/uncertain write leaves it pending; no automatic retry.
            self._save()
            self._send(e)

    def opt_out(self):
        self.diary('opt_out')

    def turn(self, text, request_id, expected_pin=None, *, preparation=None):
        require(isinstance(text, str) and canonical(text) and units(text) <= 4096
                and isinstance(request_id, str) and NAME.fullmatch(request_id), 'TURN_ARGUMENT_INVALID')
        with self.mu:
            if preparation is not None:
                require(self.allow_prepare and self.preparation_owner.prepare_data(preparation['data'],preparation['ack']) and self._preparation_prior() is not None,'PREPARATION_BLOCKED')
            require(self.boot and self.diary_ready and self.focus_query is None and not self.pending and not self.failed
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
            if preparation is not None:require(not self.focus_pending,'FOCUS_PUBLICATION_PENDING')
            elif self.focus_launch_mode=='CANARY':self.preparation_owner.automatic_focus_turn(self,text,request_id,expected_pin,canonical)
            self.used_ids.add(request_id)
            self.focus_pending=None
            self.pending = {'event': 'turn', 'text': text, 'requestId': request_id,
                            'session': self.session, 'persist': False}
            if preparation is not None:
                self.pending={'event':'k2_prepare','action':'ADD_EVIDENCE','requestId':request_id,'session':self.session,'persist':False,**preparation}
                self.last_diary=None
            self.owner = self.envelope = None
            self.field_owner = self.field_diary = None
            self.field_focus = None
            self.completion_attempted = self.reconciling = False
            self.phase = 'DISPATCH_ATTEMPTED'
            self.deadline = time.monotonic() + 90.0
            self._save()
            self._send(self.pending)

    def _preparation_prior(self):
        if self.prepared_state is not None:return self.prepared_state
        if self.last_terminal is None:return {'seq':0,'turn':0}
        return self.last_terminal.get('owner_observed')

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
            if self.preparation_owner and self.preparation_owner.revocation_pending(self):return self.preparation_owner.readback_revocation(self)
            if self.focus_pending:return self.preparation_owner.reconcile_automatic_focus(self,canonical)
            require(self.pending is not None and self.phase in ('UNRESOLVED', 'OWNER_OBSERVED', 'COMPLETION_ATTEMPTED', 'DISPATCH_ATTEMPTED')
                    and not self.reconciling and not self.failed and not self.closed, 'RECONCILIATION_BLOCKED')
            if self.pending['event']=='k2_prepare': require(self.phase=='UNRESOLVED' or time.monotonic()>=self.deadline,'PREPARATION_PENDING')
            self.reconciling = True
            self.reconcile_id = self.pending['requestId']
            if self.pending['event']=='k2_prepare':
                self._send({**self.pending,'event':'k2_prepare_readback'})
            else:self._send({**self.pending, 'event': 'reconcile_turn','ack': 'CALLER_REQUESTED_LOCAL_RECONCILIATION'})

    def _terminal(self, turn, status, reason, *, readback=False):
        require(self.pending is not None, 'TERMINAL_WITHOUT_PENDING')
        self.last_terminal = {'request_id': self.pending['requestId'], 'turn': turn,
                              'diary_status': status, 'diary_reason': reason,
                              'basis': 'SAME_ID_LOCAL_READBACK' if readback else 'OWNER_AND_DIARY_OBSERVED',
                              'owner_observed': self.owner, 'delivery': 'NOT_ATTESTED'}
        self.pending = self.owner = self.envelope = None
        self.prepared_state = None
        self.completion_attempted = False
        if readback:
            self.reconciling = False
            self.reconcile_id = None
        self.phase = 'TERMINAL'
        self._save()

    def _observe(self, e):
        schema = e.get('schema')
        if schema=='ikant-focus-local-revocation/1' and self.preparation_owner:
            self.preparation_owner.accept_focus_revocation(self,e);return
        if self.focus_query is not None:
            self.preparation_owner.accept_focus_binding(self,e,canonical);return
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
                require(set(e)=={'schema','event','session','status','reason','can_enable','can_revoke','new_turn','authority','authorization'}
                        and e.get('schema') == 'ikant-cognitive-diary-status/1'
                        and type(e.get('authority')) is int and e['authority'] == 0
                        and e.get('authorization') == 'CALLER_CLAIMS_NOT_INDEPENDENTLY_ATTESTED'
                        and e.get('status') in ('AVAILABLE','ACTIVE','BLOCKED','OPTED_OUT','REVOKED')
                        and type(e.get('can_enable')) is bool and type(e.get('can_revoke')) is bool
                        and (not e['can_enable'] or (e['status'] in ('AVAILABLE','OPTED_OUT','REVOKED') and e.get('reason') is None))
                        and (not e['can_revoke'] or (e['status'] in ('ACTIVE','BLOCKED') and self.diary_mode=='ACTIVE'))
                        and (e['status']!='ACTIVE' or (e['can_revoke'] and e.get('reason') is None))
                        and (e['status']!='BLOCKED' or (isinstance(e.get('reason'),str) and bool(e['reason']))), 'DIARY_STATUS_SHAPE_INVALID')
                self.diary_enable_eligible = e.get('can_enable') is True
                self.diary_status_observed = {k:e.get(k) for k in ('status','reason','can_enable')}
            elif op == 'opt_out':
                require(e.get('event') == 'diary_opted_out' and e.get('session') == self.session
                        and e.get('status') == 'OPTED_OUT'
                        and set(e)=={'schema','event','session','status','new_turn','authority','authorization'}
                        and e.get('schema') == 'ikant-cognitive-diary-status/1'
                        and type(e.get('authority')) is int and e['authority']==0
                        and e.get('authorization') == 'CALLER_CLAIMS_NOT_INDEPENDENTLY_ATTESTED', 'OPT_OUT_NOT_CORRELATED')
                self.diary_mode = 'OPTED_OUT'
                self.diary_ready = True
                self.diary_status_observed = None
                self.diary_enable_eligible = False
            elif op == 'enable':
                self.diary_enable_eligible = False  # fresh status required for another offer
                require((e.get('event') == 'diary_enabled' and e.get('status') == 'READY_SCOPED'
                         and set(e)=={'event','status','reason','session','authorization','new_turn'}
                         and e.get('session') == self.session and e.get('reason') is None
                         and e.get('authorization') == 'CALLER_CLAIMS_NOT_INDEPENDENTLY_ATTESTED')
                        or (e.get('event') == 'diary_enable_blocked' and e.get('status') == 'BLOCKED'
                            and set(e)=={'event','status','reason','new_turn'} and isinstance(e.get('reason'),str) and bool(e['reason'])),
                        'DIARY_ENABLE_NOT_CORRELATED')
                if e['event'] == 'diary_enabled':
                    self.diary_mode = 'ACTIVE'
                    self.diary_ready = True
                    self.diary_status_observed = None
                else:
                    self.diary_status_observed = {'status':'BLOCKED','reason':e.get('reason'),'can_enable':False}
            elif op == 'revoke':
                require(e.get('event') == 'diary_revoked' and e.get('session') == self.session
                        and set(e)=={'event','session','new_turn'}, 'DIARY_REVOKE_NOT_CORRELATED')
                self.diary_mode = 'REVOKED'
                self.diary_ready = True
                self.diary_status_observed = None
                self.diary_enable_eligible = False
                self.last_diary = None  # invalidate old delivery eligibility
            self.diary_command = None
            self._save()
        elif schema=='ikant-edu-k2-preparation/1':
            require(self.allow_prepare and not self.failed and self.phase in ('DISPATCH_ATTEMPTED','UNRESOLVED') and self.pending is not None and self.pending['event']=='k2_prepare' and self.preparation_owner.preparation_matches(e,self.pending,self._preparation_prior(),self.head,self.reconciling),'PREPARATION_NOT_CORRELATED')
            self.prepared_state=dict(e);self.pending=None;self.reconciling=False;self.reconcile_id=None;self.phase='TERMINAL';self._save()
        elif schema == ENVELOPE:
            require(self.pending is not None and self.pending['event']=='turn' and self.phase == 'DISPATCH_ATTEMPTED'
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
            require(self.pending is not None and self.pending['event']=='turn' and self.owner is None, 'UNEXPECTED_OWNER')
            owner = validate_owner(e, self.pending, self.head, self.envelope, self.completion_attempted)
            expected_turn = (self.last_terminal or {}).get('turn', 0) + 1
            require(owner['turn'] == expected_turn, 'OWNER_TURN_SEQUENCE_INVALID')
            self.owner = owner
            self.field_focus = dict(e['focus_selection']) if self.field_extension and self.field_extension[0].focus_selection_matches(e,self.preparation_owner.effective_focus_mode(self),owner,self.head,self.prepared_state or (self.last_terminal or {}).get('owner_observed')) else None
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
            self._terminal(e['turn'], e['status'], e.get('reason'))
            self.last_diary = json.dumps(e, sort_keys=True, ensure_ascii=True) if e['status'] == 'CREATED_SCOPED' else None
        elif schema == RECON:
            require(self.reconciling and (self.pending is None or self.pending['event']=='turn') and e.get('request_id') == self.reconcile_id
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
            require(self.diary_command is None, 'DIARY_CONTROL_UNCERTAIN')
            require((e.get('oneshell') or {}).get('slots', {}).get('A') == '' and e.get('new_turn') is False,
                    'FAILURE_WITH_ANSWER')
            self.reconciling = False
            self.reconcile_id = None
            self.diary_command = None
            self._unresolved()
        else:
            raise GuardError('UNEXPECTED_CHILD_EVENT')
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
                expected = self._journal_row()
                same = json.dumps(row, sort_keys=True, allow_nan=False) == json.dumps(expected, sort_keys=True, allow_nan=False)
                check = 'MATCHED_LOCAL_READBACK' if same and not self.failed else 'MISMATCH_OR_FAILED'
            except (OSError, GuardError, ValueError, TypeError):
                check = 'UNKNOWN'
            visible=not self.focus_pending and self.field_extension and self.field_extension[0].focus_terminal_matches(self.field_focus,self.last_terminal or {},check,self.phase,self.pending,self.failed,self.closed,self.delivery_gap,self.reconciling)
            return {'schema': 'ikant-host-field-status/1', **status,
    'carrier_sha256': _CARRIER_SHA256, 'carrier_blob': _CARRIER_BLOB,
    'epoch': self.epoch, 'child_pid': self.process.pid,
    'journal_readback': check, 'owner_observed': self.owner,
    'last_terminal': self.last_terminal,
    'reconciling': self.reconciling, 'diary_control_pending': self.diary_command is not None,
    'diary_control_operation': self.diary_command,
    'authority': 0, 'native_ui_attested': False,
    'focus_launch': {'mode_requested': self.focus_launch_mode,
    'configuration': 'FORWARDED_AT_LAUNCH' if self.focus_launch_mode=='CANARY' else 'BASELINE',
    'turn_admission': 'NOT_ATTESTED', 'authority': 0},
    'focus_preflight_at_launch': self.focus_preflight,'focus_read_pending':self.focus_query is not None or self.focus_pending is not None,
    'focus_publication_status':self.focus_pending['status'] if self.focus_pending else None,
    'focus_turn': dict(self.field_focus) if visible else None,
    **(self.preparation_owner.revocation_projection(self,check) if self.preparation_owner else {}),
    'preparation_available':self.allow_prepare,
    'prepared_state':dict(self.prepared_state) if self.prepared_state and check=='MATCHED_LOCAL_READBACK' and self.phase=='TERMINAL' and not self.pending and not self.delivery_gap and not self.closed and status['child_alive'] and not self.reconciling else None,
    'evidence': 'LOCAL_CARRIER_SELF_OBSERVATION_NOT_INDEPENDENT'}

    def field_plan(self, capability='markdown_only'):
        with self.mu:
            if self.field_extension is None:
                return {'status': 'FIELD_NOT_ADOPTED', 'new_turn': False, 'reading_effect': 'NONE',
                        'native_ui_attested': False}
            module, compiler, matrix = self.field_extension
            snapshot = self.projection_status()
            kw = dict(expected_head=self.head, expected_blob=_CARRIER_BLOB,
                      expected_sha=_CARRIER_SHA256, root=self.field_source)
            try:
                if self.focus_pending:
                    frame=module.empty_frame('NO_NEW_A','Pubblicazione CANARY da riconciliare.',snapshot=snapshot,**kw)
                elif self.diary_command is not None:
                    frame = module.empty_frame('NO_NEW_A','Controllo diario in corso; nessuna nuova A.',snapshot=snapshot,**kw)
                elif self.field_owner is not None:
                    frame = module.admitted_frame(self.field_owner, self.field_diary, snapshot, **kw)
                elif self.boot and self.diary_ready and snapshot['child_alive'] and not any((self.focus_query,self.pending,self.failed,self.diary_command,self.reconciling,self.delivery_gap)):
                    frame = module.empty_frame('READY', 'Bootstrap e disposizione diario osservati.',
                                               snapshot=snapshot, metadata=self.field_boot, **kw)
                elif self.boot and self.diary_mode == 'UNDECIDED' and snapshot['child_alive'] and not any((self.focus_query,self.pending,self.failed,self.diary_command,self.reconciling,self.delivery_gap)):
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

    def oneshell_reference(self, expected_pin, frame_id, owner_observation=None, *, local_preview_authorized=False, pending_original=False, uncertain_effect=False, ikcp_target=None):
        """One read-only, no-network reference from the live verified carrier.
        Freshness is still an observed original event supplied by Host, not cached FIELD.
        Local display permission does not authorize native publication, diary or Focus.
        """
        with self.mu:
            require(self.field_extension is not None, 'FIELD_EXTENSION_REQUIRED')
            snapshot=self.projection_status()
            keys=('source_head','session','epoch','child_pid','carrier_sha256','carrier_blob')
            require(type(expected_pin) is dict and set(expected_pin)==set(keys) and all(type(expected_pin[k]) is type(snapshot[k]) and expected_pin[k]==snapshot[k] for k in keys), 'REFERENCE_PIN_MISMATCH')
            require(type(frame_id) is str and NAME.fullmatch(frame_id) and all(type(x) is bool for x in (local_preview_authorized,pending_original,uncertain_effect)), 'REFERENCE_SCOPE_INVALID')
            pins=getattr(self.field_extension[0],'_reference_pins',None)
            require(type(pins) is dict and set(pins)==FIELD_HOST_FILES|{'source-lock.json','project/ONESHELL_PRESENTATION.md'}, 'REFERENCE_SOURCE_NOT_BOUND')
            for name,expected in pins.items():
                path=self.field_source/name
                require(path.resolve(strict=True)==path.absolute() and path.is_file() and hashlib.sha256(path.read_bytes()).hexdigest()==expected, 'REFERENCE_COMPONENT_MISMATCH')
            def load_helper(name):
                path=self.field_source/'scripts'/name
                data=path.read_bytes()
                require(hashlib.sha256(data).hexdigest()==pins['scripts/'+name], 'REFERENCE_COMPONENT_MISMATCH')
                module=types.ModuleType('ikant_reference_'+name);module.__file__=str(path)
                exec(compile(data,str(path),'exec'),module.__dict__)
                return module
            brand=load_helper('host-brand-plan.py');assets=brand.v3_handoff_assets(self.field_source,head=self.head,trusted_head=self.head)
            last=load_helper('oneshell-last-mile.py');field=self.field_plan()
            require(field.get('status')=='LOCAL_PLAN_COMPILED','REFERENCE_FIELD_NOT_QUALIFIED')
            target_scope=None if ikcp_target is None else dict(expected_plan_sha256=field['plan_sha256'],head=self.head,trusted_head=self.head,frame_id=frame_id,assets=assets['assets'],metadata=assets['metadata'],owner_observation=owner_observation,pending_original=pending_original,uncertain_effect=uncertain_effect,**ikcp_target)
            packet=last.prepare(field,expected_plan_sha256=field['plan_sha256'],head=self.head,trusted_head=self.head,frame_id=frame_id,assets=assets['assets'],metadata=assets['metadata'],rights={r:local_preview_authorized for r in ('logo','voice')},surface='verified-local-reference',configuration='1.0.134',local_reference_only=True,local_preview_authorized=local_preview_authorized,owner_observation=owner_observation,pending_original=pending_original,uncertain_effect=uncertain_effect,target_scope=target_scope)
            last.validate_packet(packet)
            return packet

    @staticmethod
    def mna_anchors(recipe):
        """Project the issuer's two already selected original roles; no new renderer."""
        return [{'role':r['role'],'anchor':r['placement'],'display_px':r['display_px'],
                 'markdown':f"![{r['alt']}]({r['uri']})" if r['uri'] else None,
                 'reason':r['reason']} for r in recipe['roles']]

    def ikcp(self, obj):
        """iKCP/0 live carrier negotiation; volatile evidence only, no cognitive effect."""
        with self.mu:
            require(self.field_extension is not None, 'IKCP_FIELD_REQUIRED')
            snapshot=self.projection_status()
            keys=('source_head','session','epoch','child_pid','carrier_sha256','carrier_blob')
            pin=obj.get('expectedPin')
            require(type(pin) is dict and set(pin)==set(keys) and all(type(pin[k]) is type(snapshot[k]) and pin[k]==snapshot[k] for k in keys),'IKCP_CARRIER_PIN_MISMATCH')
            action=obj.get('action')
            def out(status,**data):
                return {'schema':'ikant-ikcp-carrier/0','status':status,'authority':0,'effect':'NONE','new_turn':False,'native_visibility':'NOT_ATTESTED',**data}
            def hash_list(values):return digest(json.dumps(values,ensure_ascii=True,separators=(',',':'),allow_nan=False))
            def token(v):return type(v) is str and re.fullmatch(r'[A-Za-z0-9_.:-]{1,128}',v) is not None
            def hexdigest(v):return type(v) is str and SHA.fullmatch(v) is not None
            def exact(value,fields):return type(value) is dict and set(value)==set(fields)
            common={'op','action','expectedPin'}
            # This state is intentionally not journaled or transferred across processes.
            if not hasattr(self,'_ikcp_state'):
                self._ikcp_state={'contract':None,'pin':None,'pending':None,'last':None,'ids':set(),'transport_blocked':False}
            state=self._ikcp_state
            if action=='status' and set(obj)==common:
                pending=state['pending']
                extra={'adoption':pending['adoption'],'adopted':pending['adopted']} if pending and 'adoption' in pending else {}
                if pending and 'what' in pending:extra.update(what=pending['what'],what_sha256=pending['what_sha256'],how=pending['how'],publication_reserved=pending['publication_reserved'],whr_attempts=pending['whr_attempts'],mf_review_attempts=pending['mf_review_attempts'],mf_review_sha256=pending.get('mf_review_sha256'),pc1_mode=pending.get('pc1_mode'))
                if pending and 'lara_feedback' in pending:extra['lara_feedback']=pending['lara_feedback']
                if 'adaptive_refuted' in state:extra['adaptive_refuted']=[list(x) for x in sorted(state['adaptive_refuted'])]
                if pending and 'adaptive_gains' in pending:extra.update(adaptive_gains=pending['adaptive_gains'],adaptive_attempts=pending['adaptive_attempts'],publication_reserved=pending['publication_reserved'])
                return out('OBSERVATION_ONLY',contract=state['contract'],pin=state['pin'],expected=pending['expected'] if pending else None,last=state['last'],transport_blocked=state['transport_blocked'],**extra)
            healthy=self.boot and snapshot['journal_readback']=='MATCHED_LOCAL_READBACK' and snapshot['child_alive'] and not any((self.failed,self.closed,self.delivery_gap,self.reconciling,self.diary_command,self.focus_query,self.focus_pending))
            # A settled graphics lane can still describe public identity while a
            # cognitive request is unresolved. Never relax the cognitive gate.
            identity_only=bool(healthy and self.pending and snapshot['phase']=='UNRESOLVED' and snapshot['pending'] is True and (state['contract'] or {}).get('configuration')=='1.0.136-whr1' and state['pin'] is not None)
            pending_identity=(state['pending'] or {}).get('public_identity_only') is True
            last=state['last'] or {}
            identity_action=(action=='reference' and state['pending'] is None and not state['transport_blocked'] and not (last.get('result')=='WHR_STALE_NOT_ATTESTED' and last.get('how_sha256') is not None) or action in ('adopt','report') and pending_identity)
            require(healthy and (not self.pending or identity_only and identity_action), 'IKCP_CONTINUITY_BLOCKED')
            # Reopen the same locked bytes before accepting any new negotiation.
            pins=getattr(self.field_extension[0],'_reference_pins',None)
            require(type(pins) is dict and set(pins)==FIELD_HOST_FILES|{'source-lock.json','project/ONESHELL_PRESENTATION.md'},'IKCP_SOURCE_NOT_BOUND')
            for name,expected in pins.items():
                path=self.field_source/name
                require(path.resolve(strict=True)==path.absolute() and path.is_file() and hashlib.sha256(path.read_bytes()).hexdigest()==expected,'IKCP_COMPONENT_MISMATCH')
            if action=='profiles' and set(obj)==common:
                # Local protocol support only, not a client capability or permission.
                current=state['contract']['configuration'] if state['contract'] else None
                algorithms=[]
                if current is None or current=='1.0.136-lara2':
                    # The source-lock was checked above against the authenticated
                    # load-time digest. Read the exact locked setup bytes, not a
                    # reconstructed summary or another mutable document owner.
                    lock=strict_json((self.field_source/'source-lock.json').read_bytes())
                    for name,start,end in (
                        ('project/ONESHELL_PRESENTATION.md','## AXON/1 — single active algorithm for LARA/2 manifestation','## OneShell 1.0.134 — operative /3 adoption boundary'),
                        ('project/INSTALL_SESSION_CHAT.md','### AXON/1 — LARA/2 candidate — adaptive selection and bounded composition','### iKCP/0 — operative successor negotiation on the existing /3 socket')):
                        rows=[r for r in lock['handoff_setup'] if r['path']==name]
                        require(len(rows)==1,'AXON_SETUP_BINDING_MISSING')
                        path=self.field_source/name;raw=path.read_bytes();row=rows[0]
                        require(path.resolve(strict=True)==path.absolute() and hashlib.sha256(raw).hexdigest()==row['sha256'] and hashlib.sha1(f'blob {len(raw)}\0'.encode()+raw).hexdigest()==row['sha'],'AXON_SETUP_BINDING_MISMATCH')
                        text=raw.decode('utf-8');require(text.count(start)==1 and text.count(end)==1 and text.index(start)<text.index(end),'AXON_ALGORITHM_BOUNDARY_INVALID')
                        part=text[text.index(start):text.index(end)]
                        require(0<len(part.encode('utf-8'))<=16000,'AXON_ALGORITHM_BUDGET')
                        algorithms.append(dict(path=name,git_blob=row['sha'],source_sha256=row['sha256'],algorithm_sha256=digest(part),text=part))
                extra={}
                if current is None or current=='1.0.136-whr1':
                    lock=strict_json((self.field_source/'source-lock.json').read_bytes());parts=[]
                    for name,start,end in (
                        ('project/ONESHELL_PRESENTATION.md','## WHR/1 — declarative manifestation','## AXON/1 — single active algorithm for LARA/2 manifestation'),
                        ('project/INSTALL_SESSION_CHAT.md','### WHR/1 — declarative iKCP wire','### AXON/1 — LARA/2 candidate — adaptive selection and bounded composition')):
                        rows=[r for r in lock['handoff_setup'] if r['path']==name]
                        require(len(rows)==1,'WHR_SETUP_BINDING_MISSING')
                        path=self.field_source/name;raw=path.read_bytes();row=rows[0]
                        require(path.resolve(strict=True)==path.absolute() and hashlib.sha256(raw).hexdigest()==row['sha256'] and hashlib.sha1(f'blob {len(raw)}\0'.encode()+raw).hexdigest()==row['sha'],'WHR_SETUP_BINDING_MISMATCH')
                        text=raw.decode('utf-8');require(text.count(start)==1 and text.count(end)==1 and text.index(start)<text.index(end),'WHR_ALGORITHM_BOUNDARY_INVALID')
                        part=text[text.index(start):text.index(end)];require(0<len(part.encode('utf-8'))<=8000,'WHR_ALGORITHM_BUDGET')
                        parts.append(dict(path=name,git_blob=row['sha'],source_sha256=row['sha256'],algorithm_sha256=digest(part),text=part))
                    extra={'whr_algorithms':parts,'preferred_configuration':'1.0.136-whr1','mf_review_required':True}
                return out('IKCP_PROFILES_OBSERVED',configurations=['1.0.136-lara2','1.0.136-lara','1.0.135-mna','1.0.136-whr1'],current=current,algorithms=algorithms,**extra)
            if action=='contract' and set(obj)==common|{'surface','configuration'}:
                require(token(obj['surface']) and obj['surface']!='verified-local-reference' and token(obj['configuration']),'IKCP_SCOPE_INVALID')
                if state['contract'] is None:
                    raw=(self.field_source/'project/ONESHELL_PRESENTATION.md').read_bytes()
                    state['contract']={'head':self.head,'owner':hashlib.sha1(f'blob {len(raw)}\0'.encode()+raw).hexdigest(),'session':self.session,'surface':obj['surface'],'configuration':obj['configuration'],'challenge':uuid.uuid4().hex+uuid.uuid4().hex,'profile':'iKCP/0'}
                c=state['contract'];require((c['surface'],c['configuration'])==(obj['surface'],obj['configuration']),'IKCP_SCOPE_IMMUTABLE')
                return out('CONTRACT_ISSUED',contract=c)
            c=state['contract'];require(c is not None,'IKCP_CONTRACT_REQUIRED')
            if action=='bind' and set(obj)==common|{'pin'}:
                p=obj['pin'];require(exact(p,('contract_sha256','adapter','implementation','pin_sha256')) and token(p['adapter']) and (p['implementation']=='OPAQUE' or hexdigest(p['implementation'])),'IKCP_BIND_INVALID')
                require(p['contract_sha256']==hash_list([c[k] for k in ('head','owner','session','surface','configuration','challenge','profile')]) and p['pin_sha256']==hash_list([p[k] for k in ('contract_sha256','adapter','implementation')]),'IKCP_BIND_MISMATCH')
                require(state['pin'] is None or state['pin']==p,'IKCP_PIN_IMMUTABLE')
                state['pin']=dict(p);return out('PIN_BOUND_SELF_DECLARED',pin=p)
            p=state['pin'];require(p is not None and obj.get('pinSha256')==p['pin_sha256'],'IKCP_PIN_REQUIRED')
            common=common|{'pinSha256'}
            lara=c['configuration']=='1.0.136-lara'
            adaptive=c['configuration']=='1.0.136-lara2'
            whr=c['configuration']=='1.0.136-whr1'
            mna=adaptive or lara or c['configuration']=='1.0.135-mna'
            def lara_owner():
                path=self.field_source/'scripts/host-brand-plan.py';raw=path.read_bytes()
                require(hashlib.sha256(raw).hexdigest()==pins['scripts/host-brand-plan.py'],'IKCP_COMPONENT_MISMATCH')
                module=types.ModuleType('ikcp_lara_owner');module.__file__=str(path);exec(compile(raw,str(path),'exec'),module.__dict__)
                return module
            def whr_scope(scope,binding):
                module=lara_owner()
                try:_,negative=module.whr_scope(scope,binding)
                except ValueError as e:raise GuardError(str(e)) from e
                if scope['denial_observed']:state['transport_blocked']=True
                fences=state.setdefault('whr_refuted',set());fences.update(negative)
                return module,fences
            def whr_selection(pending,scope,choices):
                module=lara_owner();what=pending['what'];module,fences=whr_scope(scope,module.whr_binding(what,c['surface']))
                try:return module.whr_how(what,scope,choices,surface=c['surface'],blocked=state['transport_blocked'],fences=fences)
                except ValueError as e:raise GuardError(str(e)) from e
            def mf_review(pending,scope,choices,review_input,how):
                module=lara_owner()
                try:
                    receipt=module.whr_adopt_review(pending['what'],scope,choices,review_input,surface=c['surface'],blocked=state['transport_blocked'],fences=state['whr_refuted'])
                except ValueError as e:raise GuardError(str(e)) from e
                except (TypeError,KeyError,StopIteration,OverflowError) as e:raise GuardError('MF_REVIEW_INVALID') from e
                require(receipt['how_sha256']==module._bridge_hash(how),'MF_REVIEW_HOW_MISMATCH')
                return receipt
            if whr and action in ('adopt','reserve_publication','report'):
                pending=state['pending'];require(pending is not None,'IKCP_NO_PENDING_FRAME');e=pending['expected']
                def matching(d):return type(d) is dict and all(d.get(k)==e[k] for k in ('pin_sha256','challenge','frame_id','recipe_sha256'))
                stale=pending['snapshot_sha256']!=digest(json.dumps(snapshot,sort_keys=True,separators=(',',':'),allow_nan=False))
                if action=='adopt' and set(obj)==common|{'declaration','targetScope'}:
                    d=obj['declaration']
                    require(not pending['adopted'] and pending['whr_attempts']<12,'WHR_ADOPTION_FENCED')
                    require(exact(d,('pin_sha256','challenge','frame_id','recipe_sha256','what_sha256','choices','review')) and matching(d) and d['what_sha256']==pending['what_sha256'] and not stale,'WHR_ADOPTION_BINDING_MISMATCH')
                    pending['whr_attempts']+=1
                    how=whr_selection(pending,obj['targetScope'],d['choices'])
                    review_input=d['review'];module=lara_owner()
                    attempt=module._bridge_hash([d['choices'],review_input,obj['targetScope']])
                    require(pending['mf_review_attempts']<2,'MF_REVIEW_FENCED')
                    require(attempt!=pending.get('mf_last_attempt'),'MF_REVIEW_NO_PROGRESS')
                    pending.update(mf_last_attempt=attempt,mf_review_attempts=pending['mf_review_attempts']+1)
                    review=mf_review(pending,obj['targetScope'],d['choices'],review_input,how)
                    pending.update(how=how,adopted=True,how_sha256=module._bridge_hash(how),mf_review_sha256=module._bridge_hash(review),mf_review_input=json.loads(json.dumps(review_input)),pc1_mode=review['pc1_mode'])
                    return out('WHR_HOW_ADOPTED_SELF_DECLARED',what_sha256=pending['what_sha256'],how=how,how_sha256=pending['how_sha256'],frame_id=e['frame_id'],mf_review_sha256=pending['mf_review_sha256'],pc1_mode=pending['pc1_mode'])
                if action=='reserve_publication' and set(obj)==common|{'expected','planSha256','targetScope'}:
                    require(pending['adopted'] and not pending['publication_reserved'] and not stale and not pending_identity,'WHR_PUBLICATION_FENCED')
                    require(exact(obj['expected'],e) and all(type(obj['expected'][k]) is type(v) and obj['expected'][k]==v for k,v in e.items()) and obj['planSha256']==pending['how_sha256'],'WHR_PUBLICATION_BINDING_MISMATCH')
                    how=pending['how'];fresh=whr_selection(pending,obj['targetScope'],how['choices'])
                    require(not state['transport_blocked'] and any(how['selected'].values()) and lara_owner().whr_same_how(how,fresh),'WHR_PUBLICATION_FENCED')
                    require(pending.get('mf_review_sha256') is not None,'MF_REVIEW_REQUIRED')
                    checked=mf_review(pending,obj['targetScope'],how['choices'],pending['mf_review_input'],fresh)
                    require(checked['pc1_mode']==pending['pc1_mode'],'MF_PC1_MODE_MISMATCH')
                    pending['publication_reserved']=True
                    return out('WHR_PUBLICATION_RESERVED',frame_id=e['frame_id'],what_sha256=pending['what_sha256'],how_sha256=pending['how_sha256'],challenge=e['challenge'],mf_review_sha256=pending['mf_review_sha256'],pc1_mode=pending['pc1_mode'])
                if action=='report' and set(obj)==common|{'report','capture','targetScope'}:
                    report=obj['report'];capture=obj['capture'];scope=obj['targetScope'];what=pending['what'];how=pending['how']
                    require(exact(report,('pin_sha256','challenge','frame_id','recipe_sha256','outcome')) and matching(report) and report['outcome'] in ('AUTHORED','ADVERSE','UNAVAILABLE'),'WHR_REPORT_MISMATCH')
                    module=lara_owner();module,fences=whr_scope(scope,module.whr_binding(what,c['surface']))
                    if report['outcome']=='AUTHORED':require(pending['adopted'] and pending.get('mf_review_sha256') is not None,'WHR_ADOPTION_REQUIRED')
                    # An adopted text-only HOW has no selected graphic effect.
                    # No reservation, capture, or stale/denied scope may be laundered.
                    empty_how=(pending['adopted'] and how is not None and not any(how['selected'].values()) and not pending['publication_reserved'])
                    pre=report['outcome']=='UNAVAILABLE' and capture is None and (not pending['adopted'] or empty_how and not stale and not state['transport_blocked'])
                    result='WHR_RESULT_NOT_OBSERVED'
                    if stale:result='WHR_STALE_NOT_ATTESTED'
                    elif report['outcome']=='AUTHORED':
                        if state['transport_blocked'] or any(not scope['rights'][r] or (r,how['selected'][r]['adapter']) in fences or ('all',how['selected'][r]['adapter']) in fences or how['selected'][r]['exposure']=='public_original_only' and not (scope['public_fetch_allowed'] and scope['public_attempt_authorized']) for r in ('logo','voice') if how['selected'][r] is not None):result='WHR_SCOPE_WITHDRAWN'
                        else:result=module.whr_result(what,how,capture)
                    elif not pre:result='WHR_HOST_REPORTED_'+report['outcome']
                    if pending_identity and stale and pending['adopted'] or not stale and not pre and (report['outcome']!='AUTHORED' or result not in (*module.WHR_MATCHES,*module.WHR_G2_MATCHES,'WHR_RESULT_NOT_OBSERVED')):state['transport_blocked']=True
                    receipt=out('WHR_FRAME_RETIRED',frame_id=e['frame_id'],challenge=e['challenge'],pin_sha256=e['pin_sha256'],recipe_sha256=e['recipe_sha256'],what_sha256=pending['what_sha256'],how_sha256=pending.get('how_sha256'),result=result,proof='CALLER_OBSERVATION_NOT_INDEPENDENT',publication_reserved=pending['publication_reserved'],mf_review_sha256=pending.get('mf_review_sha256'),pc1_mode=pending.get('pc1_mode'),pc1_native_visibility='NOT_ATTESTED')
                    state['last']=receipt;state['pending']=None;return receipt
                raise GuardError('WHR_OPERATION_INVALID')
            def adaptive_scope(scope):
                module=lara_owner()
                require(module.adaptive_scope_valid(scope),'ADAPTIVE_SCOPE_INVALID')
                if scope['denial_observed']:state['transport_blocked']=True
                fences=state.setdefault('adaptive_refuted',set())
                try:fences.update(module.adaptive_refutations(c,scope))
                except ValueError as e:raise GuardError(str(e)) from e
                return module,fences
            def adaptive_selection(recipe,scope,previous=None,used=()):
                module,fences=adaptive_scope(scope)
                data=module.v3_handoff_assets(self.field_source,head=self.head,trusted_head=self.head)
                # Local carrier observes only the authenticated ZIP source; no inferred Project/Git access.
                originals={role:module.adaptive_acquire(role,{'zip':(True,lambda role=role:data['assets'][role])})[1] for role in ('logo','voice')}
                candidates=module.adaptive_candidates(recipe,scope,originals,data['metadata'],blocked=state['transport_blocked'],refuted=fences)
                try:return module.adaptive_adoption(recipe,candidates,previous,refuted=fences,used=used)
                except ValueError as e:raise GuardError(str(e)) from e
            if action=='reference' and set(obj)==common|{'frameId','ownerObservation','pendingOriginal','uncertainEffect','targetScope'}:
                f=obj['frameId'];scope=obj['targetScope']
                require(state['pending'] is None and type(f) is str and NAME.fullmatch(f) and f not in state['ids'] and len(state['ids'])<4096,'IKCP_FRAME_PENDING_OR_REUSED')
                require(obj['uncertainEffect'] is identity_only and type(obj['pendingOriginal']) is bool and (not identity_only or obj['ownerObservation'] is None and obj['pendingOriginal'] is True),'IKCP_RECONCILE_FIRST')
                if whr:
                    whr_scope(scope,dict(head=self.head,session=self.session,frame_id=f,surface=c['surface'],configuration=c['configuration']))
                elif adaptive:
                    adaptive_scope(scope)
                elif lara:
                    require(lara_owner().lara_scope_valid(scope),'IKCP_TARGET_SCOPE_INVALID')
                    if scope['denial_observed']:state['transport_blocked']=True
                else:
                    require(exact(scope,('rights','public_fetch_allowed','public_attempt_authorized')) and exact(scope['rights'],('logo','voice')) and all(type(x) is bool for x in (*scope['rights'].values(),scope['public_fetch_allowed'],scope['public_attempt_authorized'])),'IKCP_TARGET_SCOPE_INVALID')
                # Adaptive profile retains a transport-neutral original FIELD view;
                # the typed adoption is the only selected transport plan.
                target={'surface':c['surface'],'configuration':c['configuration'],**({'rights':{'logo':False,'voice':False},'public_fetch_allowed':False,'public_attempt_authorized':False} if adaptive or whr else {k:v for k,v in scope.items() if k!='denial_observed'}),**({'denied':['all']} if state['transport_blocked'] else {})}
                packet=self.oneshell_reference(pin,f,obj['ownerObservation'],pending_original=obj['pendingOriginal'],uncertain_effect=obj['uncertainEffect'],ikcp_target=target)
                recipe=packet['target_recipe'];require(type(recipe) is dict,'IKCP_TARGET_RECIPE_REQUIRED')
                expected={'pin_sha256':p['pin_sha256'],'challenge':uuid.uuid4().hex+uuid.uuid4().hex,'frame_id':f,'recipe_sha256':packet['target_recipe_sha256'],'uncertain':False}
                adaptive_initial=adaptive_selection(recipe,scope) if adaptive else None
                what=None
                if whr:
                    module=lara_owner();data=module.v3_handoff_assets(self.field_source,head=self.head,trusted_head=self.head)
                    try:what=module.whr_what(recipe,self.session,data['assets'],data['metadata'])
                    except ValueError as e:raise GuardError(str(e)) from e
                    require(module.whr_public_identity_only(what)==identity_only,'WHR_IDENTITY_CONTEXT_MISMATCH')
                state['pending']={'expected':expected,'recipe':recipe,'snapshot_sha256':digest(json.dumps(snapshot,sort_keys=True,separators=(',',':'),allow_nan=False))}
                if identity_only:state['pending']['public_identity_only']=True
                state['ids'].add(f)
                extra={}
                if whr:
                    what_sha256=digest(json.dumps(what,ensure_ascii=False,sort_keys=True,separators=(',',':'),allow_nan=False))
                    state['pending'].update(what=what,what_sha256=what_sha256,how=None,adopted=False,publication_reserved=False,whr_attempts=0,mf_review_attempts=0)
                    extra={'what':what,'what_sha256':what_sha256,'mf_review_required':True}
                elif adaptive:
                    adoption=adaptive_initial
                    state['pending'].update(adoption=adoption,adopted=False,adaptive_gains=0,adaptive_attempts=0,adaptive_used=lara_owner().adaptive_used(adoption),adaptive_scope=scope,publication_reserved=False)
                    extra={'adoption':adoption,'adaptive_gains':0,'adaptive_attempts':0}
                elif mna:
                    adoption={'schema':'ikant-mna-anchors/1','anchors':self.mna_anchors(recipe),
                              'order':recipe['layout']['order'],'frame_count':1}
                    state['pending'].update(adoption=adoption,adopted=False)
                    extra={'adoption':adoption}
                if lara:
                    module=lara_owner()
                    feedback=module.lara_feedback(recipe,scope,blocked=state['transport_blocked'],adopted=False,used=False)
                    state['pending'].update(lara_scope=scope,lara_used=False,lara_feedback=feedback,
                        lara_owner_observation=obj['ownerObservation'],lara_pending_original=obj['pendingOriginal'])
                    extra['lara_feedback']=feedback
                return out('FRAME_CHALLENGE_ISSUED',expected=expected,reference=packet,implementation_assurance='SELF_DECLARED',**extra)
            if action=='repair_brand_scope' and adaptive and set(obj)==common|{'expected','targetScope'}:
                pending=state['pending'];scope=obj['targetScope']
                require(pending is not None and exact(obj['expected'],pending['expected']) and all(type(obj['expected'][k]) is type(v) and obj['expected'][k]==v for k,v in pending['expected'].items()),'ADAPTIVE_BINDING_MISMATCH')
                require(pending['snapshot_sha256']==digest(json.dumps(snapshot,sort_keys=True,separators=(',',':'),allow_nan=False)),'ADAPTIVE_STALE')
                module,fences=adaptive_scope(scope)
                require(all(scope['rights'][a['role']] for a in pending['adoption']['anchors'] if a['transport'] is not None),'ADAPTIVE_SCOPE_RECHECK_FAILED')
                require(not state['transport_blocked'] and not pending['adopted'] and pending['adaptive_attempts']<12,'ADAPTIVE_REPAIR_FENCED')
                # Every actual recomputation consumes the finite budget, even if it fails.
                pending['adaptive_attempts']+=1
                adoption=adaptive_selection(pending['recipe'],scope,pending['adoption'],pending['adaptive_used'])
                require(module.adaptive_gain(pending['adoption'],adoption,fences),'ADAPTIVE_NO_STRICT_GAIN')
                require(pending['snapshot_sha256']==digest(json.dumps(self.projection_status(),sort_keys=True,separators=(',',':'),allow_nan=False)),'ADAPTIVE_STALE')
                expected=dict(pending['expected'],challenge=uuid.uuid4().hex+uuid.uuid4().hex)
                pending.update(expected=expected,adoption=adoption,adaptive_gains=pending['adaptive_gains']+1,adaptive_scope=scope)
                pending['adaptive_used'].update(module.adaptive_used(adoption))
                return out('ADAPTIVE_PREPUBLICATION_REPAIRED',expected=expected,adoption=adoption,adaptive_gains=pending['adaptive_gains'],adaptive_attempts=pending['adaptive_attempts'],implementation_assurance='SELF_DECLARED')
            if action=='repair_brand_scope' and lara and set(obj)==common|{'expected','targetScope'}:
                pending=state['pending'];scope=obj['targetScope'];module=lara_owner()
                require(pending is not None and exact(obj['expected'],pending['expected']) and all(type(obj['expected'][k]) is type(v) and obj['expected'][k]==v for k,v in pending['expected'].items()),'LARA_BINDING_MISMATCH')
                require(pending['snapshot_sha256']==digest(json.dumps(snapshot,sort_keys=True,separators=(',',':'),allow_nan=False)),'LARA_STALE')
                require(module.lara_feedback(pending['recipe'],pending['lara_scope'],blocked=state['transport_blocked'],adopted=pending['adopted'],used=pending['lara_used'])['repair_eligible'],'LARA_REPAIR_FENCED')
                require(module.lara_scope_valid(scope),'IKCP_TARGET_SCOPE_INVALID')
                if scope['denial_observed']:
                    state['transport_blocked']=True
                    pending['lara_feedback']=module.lara_feedback(pending['recipe'],scope,blocked=True,adopted=False,used=pending['lara_used'])
                    raise GuardError('LARA_DENIAL_OBSERVED')
                require(module.lara_scope_progress(pending['lara_scope'],scope),'LARA_SCOPE_NO_PROGRESS')
                # Consume the one read-only repair before recomputation, even on failure.
                pending['lara_used']=True
                pending['lara_feedback']=module.lara_feedback(pending['recipe'],pending['lara_scope'],blocked=False,adopted=False,used=True)
                f=pending['expected']['frame_id']
                target={'surface':c['surface'],'configuration':c['configuration'],**{k:v for k,v in scope.items() if k!='denial_observed'}}
                packet=self.oneshell_reference(pin,f,pending['lara_owner_observation'],pending_original=pending['lara_pending_original'],ikcp_target=target)
                recipe=packet['target_recipe']
                require(module.lara_accept_repair(pending['recipe'],recipe),'LARA_NO_STRICT_ANCHOR_GAIN')
                require(pending['snapshot_sha256']==digest(json.dumps(self.projection_status(),sort_keys=True,separators=(',',':'),allow_nan=False)),'LARA_STALE')
                expected=dict(pending['expected'],challenge=uuid.uuid4().hex+uuid.uuid4().hex,recipe_sha256=packet['target_recipe_sha256'])
                adoption={'schema':'ikant-mna-anchors/1','anchors':self.mna_anchors(recipe),'order':recipe['layout']['order'],'frame_count':1}
                feedback=module.lara_feedback(recipe,scope,blocked=False,adopted=False,used=True)
                pending.update(expected=expected,recipe=recipe,adoption=adoption,lara_scope=scope,lara_feedback=feedback)
                return out('LARA_PREPUBLICATION_REPAIRED',expected=expected,reference=packet,adoption=adoption,lara_feedback=feedback,implementation_assurance='SELF_DECLARED')

            if action=='adopt' and mna and set(obj)==common|{'declaration'}|({'targetScope'} if lara or adaptive else set()):
                pending=state['pending'];d=obj['declaration']
                require(pending is not None and not pending['adopted'],'MNA_ADOPTION_PENDING_OR_REUSED')
                e=pending['expected']
                require(exact(d,('pin_sha256','challenge','frame_id','recipe_sha256','adoption')) and all(d[k]==e[k] for k in ('pin_sha256','challenge','frame_id','recipe_sha256')),'MNA_ADOPTION_BINDING_MISMATCH')
                require(pending['snapshot_sha256']==digest(json.dumps(snapshot,sort_keys=True,separators=(',',':'),allow_nan=False)),'MNA_ADOPTION_STALE')
                require(json.dumps(d['adoption'],sort_keys=True,separators=(',',':'),allow_nan=False)==json.dumps(pending['adoption'],sort_keys=True,separators=(',',':'),allow_nan=False),'MNA_ANCHOR_MISMATCH')
                if adaptive:
                    scope=obj['targetScope'];adaptive_scope(scope)
                    require(not state['transport_blocked'],'ADAPTIVE_SCOPE_RECHECK_FAILED')
                    require(adaptive_selection(pending['recipe'],scope,pending['adoption'],pending['adaptive_used'])==pending['adoption'],'ADAPTIVE_SCOPE_RECHECK_FAILED')
                    pending['adaptive_scope']=scope
                elif lara:
                    module=lara_owner()
                    require(module.lara_scope_valid(obj['targetScope']),'LARA_SCOPE_RECHECK_FAILED')
                    if obj['targetScope']['denial_observed']:
                        state['transport_blocked']=True
                        pending['lara_feedback']=module.lara_feedback(pending['recipe'],obj['targetScope'],blocked=True,adopted=False,used=pending['lara_used'])
                    require(obj['targetScope']==pending['lara_scope'] and not (state['transport_blocked'] and any(r['uri'] for r in pending['recipe']['roles'])),'LARA_SCOPE_RECHECK_FAILED')
                    pending['lara_feedback']=module.lara_feedback(pending['recipe'],pending['lara_scope'],blocked=state['transport_blocked'],adopted=True,used=pending['lara_used'])
                pending['adopted']=True
                return out('MNA_ADOPTION_DECLARATION_MATCHED',frame_id=e['frame_id'],recipe_sha256=e['recipe_sha256'],implementation_assurance='SELF_DECLARED')
            if action=='reserve_publication' and adaptive and set(obj)==common|{'expected','planSha256','targetScope'}:
                pending=state['pending']
                require(pending is not None and pending['adopted'] and not pending['publication_reserved'],'ADAPTIVE_PUBLICATION_FENCED')
                e=pending['expected']
                require(exact(obj['expected'],e) and all(type(obj['expected'][k]) is type(v) and obj['expected'][k]==v for k,v in e.items()) and obj['planSha256']==pending['adoption']['plan_sha256'],'ADAPTIVE_PUBLICATION_BINDING_MISMATCH')
                require(pending['snapshot_sha256']==digest(json.dumps(snapshot,sort_keys=True,separators=(',',':'),allow_nan=False)),'ADAPTIVE_STALE')
                scope=obj['targetScope'];adaptive_scope(scope)
                require(not state['transport_blocked'] and any(a['transport'] is not None for a in pending['adoption']['anchors']),'ADAPTIVE_PUBLICATION_FENCED')
                require(adaptive_selection(pending['recipe'],scope,pending['adoption'],pending['adaptive_used'])==pending['adoption'],'ADAPTIVE_SCOPE_RECHECK_FAILED')
                pending['adaptive_scope']=scope
                # Volatile one-way reservation before the controlled callback.
                # A lost response consumes it; status is not a replay token.
                pending['publication_reserved']=True
                return out('ADAPTIVE_PUBLICATION_RESERVED',frame_id=e['frame_id'],challenge=e['challenge'],recipe_sha256=e['recipe_sha256'],plan_sha256=obj['planSha256'])
            if action=='report' and set(obj)==common|{'report','capture'}:
                report=obj['report'];capture=obj['capture'];pending=state['pending']
                require(pending is not None,'IKCP_NO_PENDING_FRAME')
                e=pending['expected']
                require(exact(report,('pin_sha256','challenge','frame_id','recipe_sha256','outcome')) and all(report[k]==e[k] for k in ('pin_sha256','challenge','frame_id','recipe_sha256')) and report['outcome'] in ('AUTHORED','ADVERSE','UNAVAILABLE'),'IKCP_REPORT_MISMATCH')
                stale=pending['snapshot_sha256']!=digest(json.dumps(snapshot,sort_keys=True,separators=(',',':'),allow_nan=False))
                if mna and report['outcome']=='AUTHORED':
                    require(pending['adopted'],'MNA_ADOPTION_REQUIRED')
                # A stale or unavailable report can retire its own challenge, not certify a frame.
                native='NATIVE_CAPTURE_NOT_OBSERVED'
                if stale:
                    status='REPORT_STALE_NOT_ATTESTED'
                elif report['outcome']!='AUTHORED':
                    status='HOST_REPORTED_'+report['outcome']
                else:
                    selected=all(a['transport'] is not None for a in pending['adoption']['anchors']) if adaptive else all(r['uri'] for r in pending['recipe']['roles'])
                    status='HOST_REPORT_MATCHED_OBSERVER_UNATTESTED' if selected else 'HOST_REPORTED_TRANSPORT_UNQUALIFIED'
                    if adaptive and capture is not None:
                        native=lara_owner().adaptive_capture(pending['recipe'],pending['adoption'],capture)
                    elif capture is not None:
                        path=self.field_source/'scripts/host-brand-plan.py';raw=path.read_bytes()
                        require(hashlib.sha256(raw).hexdigest()==pins['scripts/host-brand-plan.py'],'IKCP_COMPONENT_MISMATCH')
                        module=types.ModuleType('ikcp_capture_owner');module.__file__=str(path);exec(compile(raw,str(path),'exec'),module.__dict__)
                        native=module.audit_native_manifestation(pending['recipe'],capture)['status']
                # A declared pre-adoption omission is not an observed renderer failure.
                # Retire this frame; a later fresh frame re-evaluates scope, never a retry.
                pre_adoption_unavailable=mna and report['outcome']=='UNAVAILABLE' and not pending['adopted'] and capture is None
                if pre_adoption_unavailable and not stale:status='HOST_REPORTED_UNAVAILABLE_PRE_ADOPTION'
                if not stale and not pre_adoption_unavailable and (report['outcome'] in ('ADVERSE','UNAVAILABLE') or native not in ('NATIVE_CAPTURE_NOT_OBSERVED','NATIVE_CAPTURE_CONTENT_MATCHED_OBSERVER_UNATTESTED','ADAPTIVE_PARTIAL_CAPTURE_MATCHED_OBSERVER_UNATTESTED','ADAPTIVE_NO_SELECTED_CAPTURE_OBSERVER_UNATTESTED')):
                    state['transport_blocked']=True
                    if report['outcome']=='AUTHORED':status='HOST_REPORT_MATCHED_CAPTURE_REFUTED'
                receipt=out(status,frame_id=e['frame_id'],challenge=e['challenge'],pin_sha256=e['pin_sha256'],recipe_sha256=e['recipe_sha256'],capture_status=native,implementation_assurance='SELF_DECLARED')
                if mna:receipt['adoption_status']='DECLARATION_MATCHED' if pending['adopted'] else 'NOT_DECLARED'
                if adaptive:receipt.update(publication_reserved=pending['publication_reserved'],plan_sha256=pending['adoption']['plan_sha256'])
                state['last']=receipt;state['pending']=None
                return receipt
            raise GuardError('IKCP_OPERATION_INVALID')

    def artifact_eligibility(self, event):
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
        with self.mu:
            if not isinstance(request_id, str) or not NAME.fullmatch(request_id):
                return {'eligible': False, 'reason': 'REQUEST_ID_INVALID'}
            if (self.focus_pending or self.pending is not None or self.diary_command is not None or self.reconciling
                    or self.failed or self.closed or self.delivery_gap
                    or self.process is None or self.process.poll() is not None):
                return {'eligible': False, 'reason': 'CARRIER_NOT_SETTLED'}
            if self.last_diary is None:
                return {'eligible': False, 'reason': 'NO_CORRELATED_ARTIFACT_OBSERVATION'}
            event = json.loads(self.last_diary)
            if event.get('request_id') != request_id:
                return {'eligible': False, 'reason': 'REQUEST_ID_MISMATCH'}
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
        if self.process is not None:
            self.process.stdin.close()
            try:
                self.process.wait(timeout=5)
            except subprocess.TimeoutExpired:
                self.process.terminate()
                self.process.wait(timeout=5)
            self.reader.join(timeout=5)

def serve_local(carrier):
    require(hasattr(socket, 'SO_PEERCRED'), 'PEER_CREDENTIALS_UNAVAILABLE')
    path = carrier.directory / 'port'
    with socket.socket(socket.AF_UNIX, socket.SOCK_STREAM) as server:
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
                    elif op=='focus_revoke' and carrier.preparation_owner:
                        result=carrier.preparation_owner.revoke_focus(carrier,obj)
                    elif op=='focus_binding' and carrier.preparation_owner:
                        result=carrier.preparation_owner.focus_binding(carrier,obj,canonical)
                    elif op=='prepare_evidence' and set(obj)=={'op','data','ack','requestId','expectedPin'} and carrier.allow_prepare:
                        carrier.turn('K2 preparation',obj['requestId'],obj['expectedPin'],preparation={'data':obj['data'],'ack':obj['ack']});result={'status':'DISPATCH_ATTEMPTED'}
                    elif op == 'complete' and set(obj) == {'op', 'answer'}:
                        carrier.complete(obj['answer']); result = {'status': 'COMPLETION_ATTEMPTED'}
                    elif op == 'reconcile' and set(obj) == {'op'}:
                        carrier.reconcile(); result = {'status': 'READBACK_ATTEMPTED'}
                    elif op in ('opt_out', 'enable', 'revoke', 'status_diary') and set(obj) == {'op'}:
                        with carrier.mu:
                            if carrier.diary_command is not None:
                                # No send, no queue, no synthetic opt-out. The Host
                                # retains the human choice and reads the existing ack.
                                result = {'status':('DIARY_CONTROL_UNCERTAIN' if carrier.failed or carrier.closed or carrier.delivery_gap or carrier.process.poll() is not None else 'DIARY_CONTROL_PENDING'),
                                          'operation':carrier.diary_command,
                                          'automatic_retry':False,'new_turn':False,'authority':0}
                            else:
                                carrier.diary('status' if op == 'status_diary' else op); result = {'status': 'CONTROL_ATTEMPTED'}
                    elif op == 'projection_status' and set(obj) == {'op'}:
                        result = {'status': 'OBSERVATION_ONLY', 'projection': carrier.projection_status()}
                    elif op == 'field_plan' and set(obj) == {'op', 'capability'}:
                        result = carrier.field_plan(obj['capability'])
                    elif op == 'oneshell_reference' and set(obj) == {'op','expectedPin','frameId','ownerObservation','localPreviewAuthorized','pendingOriginal','uncertainEffect'}:
                        result=carrier.oneshell_reference(obj['expectedPin'],obj['frameId'],obj['ownerObservation'],local_preview_authorized=obj['localPreviewAuthorized'],pending_original=obj['pendingOriginal'],uncertain_effect=obj['uncertainEffect'])
                    elif op == 'ikcp':
                        result=carrier.ikcp(obj)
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
                    try:
                        conn.sendall(b'{"status":"BLOCKED_OR_UNCERTAIN","automatic_retry":false}\n')
                    except OSError:
                        pass
    path.unlink(missing_ok=True)

def authenticated_stage_zero(archive, expected_sha, head, source, sibling):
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
            carrier = bounded(cname, 131072)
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
    p.add_argument('--operator-focus-env', action='store_true', help='Fresh verified FIELD/3 launch only; forward existing operator configuration, never issue authorization')
    p.add_argument('--focus-preflight-only', action='store_true', help='Authenticated archive read-only readiness; no carrier, journal, ticket reservation or turn')
    p.add_argument('--operator-readiness-only', choices=('OFF','SHADOW','CANARY'), help='Read-only requested/configured/preflight diagnostic on a verified FIELD archive; no channel exchange or launch')
    p.add_argument('--operator-k2-preparation',action='store_true')
    args = p.parse_args()
    require(not args.operator_readiness_only or (args.archive is not None and not args.focus_preflight_only and not args.operator_k2_preparation and not args.operator_focus_env),'READINESS_ARCHIVE_ONLY')
    require(not args.operator_k2_preparation or (args.archive is not None and not args.focus_preflight_only),'PREPARATION_FIELD_REQUIRED')
    require(not args.focus_preflight_only or args.operator_focus_env, 'FOCUS_EXPLICIT_SELECTION_REQUIRED')
    require(not args.operator_focus_env or args.archive is not None, 'FOCUS_ARCHIVE_REQUIRED')
    require(GIT.fullmatch(args.head) and NAME.fullmatch(args.session), 'PIN_INVALID')
    directory = pathlib.Path(args.directory).absolute()
    require(not directory.exists() and directory.parent.resolve() == directory.parent, 'FRESH_DIRECTORY_REQUIRED')
    lock_path = None
    field_extension = None
    if args.archive is not None:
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
        checkout = source
        source = directory.with_name(directory.name + '-source')
        result = subprocess.run(['node', 'scripts/build-session-handoff.mjs', '--stage', str(source)],
                                cwd=checkout, capture_output=True, check=True, timeout=60)
        staged = strict_json(result.stdout)
        require(staged.get('schema') == 'ikant-session-handoff-stage/1'
                and staged.get('status') == 'PASS_SCOPED' and staged.get('head') == args.head
                and staged.get('files') == 27, 'STAGE_READBACK_INVALID')
        lock_path = source / 'source-lock.json'
    diary_keys = ('IKANT_DIARY_AUTO_ENABLED', 'IKANT_DIARY_OPERATOR_APPROVED',
                  'IKANT_DIARY_USER_APPROVED', 'IKANT_DIARY_APPROVED_SESSION',
                  'IKANT_DIARY_OUTPUT_DIR')
    env = {k: os.environ[k] for k in diary_keys if k in os.environ}
    require(not args.operator_focus_env or field_extension is not None, 'FOCUS_FIELD_REQUIRED')
    if args.operator_readiness_only:
        require(field_extension is not None,'FOCUS_FIELD_REQUIRED')
        report=inspect_focus_request(source,args.head,args.session,args.operator_readiness_only,os.environ)
        # Ambient diary flags are not independently observed permissions. Report names only.
        print(json.dumps({'source_head':args.head,'archive_sha256':args.expected_archive_sha256,'cognitive_runtime_started':False,'focus':report,'diary_environment_fields':sorted(env),'diary_permissions':'NOT_ATTESTED','authority':0},separators=(',',':')))
        sys.exit(0 if report['launch_candidate'] else 2)
    if args.focus_preflight_only:
        try:
            focus_env = operator_focus_environment(os.environ, requested=True)
            packet = focus_launch_preflight(source, focus_env)
            if packet['status']=='PREFLIGHT_SCOPED':
                import runpy
                packet=runpy.run_path(str(source/'scripts/host-continuity.py'))['channel_preflight'](packet,args.head,args.session,os.environ)
        except GuardError as exc:
            packet = {'schema':'ikant-focus-launch-preflight/1','mode':'UNVERIFIED',
                      'status':str(exc),'ledger':'NOT_INSPECTED','turn_authorization':'NOT_ATTESTED',
                      'authority':0,'admitted':False,'ledger_write':False}
        print(json.dumps({'source_head':args.head,'archive_sha256':args.expected_archive_sha256,
                          'cognitive_runtime_started':False,'preflight':packet}, separators=(',',':')))
        sys.exit(0 if packet['status'] in ('BASELINE_ONLY','PREFLIGHT_SCOPED') else 2)
    focus_env = operator_focus_environment(os.environ, requested=True) if args.operator_focus_env else None
    carrier = Carrier(directory, source, args.head, args.session, lock_path=lock_path, env=env, field_extension=field_extension, focus_env=focus_env, allow_prepare=args.operator_k2_preparation)
    try:
        serve_local(carrier)
    finally:
        carrier.close()
