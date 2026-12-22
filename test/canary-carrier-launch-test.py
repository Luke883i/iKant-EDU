#!/usr/bin/env python3
"""Local no-grant carrier regression. Never signs, admits or manufactures CANARY.
Run from an independently verified received fixture; no private data exported.
"""
import argparse, base64, copy, hashlib, importlib.util, json, os, pathlib, signal, socket, subprocess, sys, tempfile, time
ROOT=pathlib.Path(__file__).resolve().parents[1]
KEYS={'IKANT_FOCUS_'+x for x in ('MODE','CANARY_ENABLED','CANARY_OPERATOR_ACK','TRUSTED_ISSUER','CONSENT_ISSUER','RELEASE_ISSUER','REVOCATION_ISSUER','AUDIENCE','ISSUER_PUBLIC_KEY_B64','CONSENT_PUBLIC_KEY_B64','RELEASE_PUBLIC_KEY_B64','REVOCATION_PUBLIC_KEY_B64','ROTATION_DIR','ROTATION_GENESIS_SHA256','NONCE_DIR')}
PIN_KEYS=('source_head','session','epoch','child_pid','carrier_sha256','carrier_blob')
MODE='IKANT_FOCUS_MODE'

def load(p):
 spec=importlib.util.spec_from_file_location('canary_carrier_test',p);m=importlib.util.module_from_spec(spec);spec.loader.exec_module(m);return m

def policy(m):
 n=0
 def check(b,label):
  nonlocal n
  assert b,label;n+=1
 def deny(e,label,reason=None):
  try:m.operator_focus_environment(e,requested=True)
  except m.GuardError as exc:check(reason is None or str(exc)==reason,label+" exact reason")
  else:raise AssertionError(label+' accepted')
 check(m.FOCUS_KEYS==KEYS,'exact allowlist')
 # Inert values, never keys/signatures or launch grants. No credential is created.
 inert={k:'INVALID_TEST_VALUE' for k in KEYS};inert[MODE]='CANARY'
 check(m.operator_focus_environment({**inert,'IKANT_FOCUS_PRIVATE_KEY':'not-a-key'})=={},'default ignores inherited focus')
 for mode in ('OFF','SHADOW'):
  e={MODE:mode,'IKANT_RUNNING_SOURCE_HEAD':'not-authorized','IKANT_DIARY_AUTO_ENABLED':'1','OPENAI_API_KEY':'not-a-key','PYTHONPATH':'not-a-path'}
  check(m.operator_focus_environment(e,requested=True)=={MODE:mode},'baseline only '+mode)
  deny({MODE:mode,'IKANT_FOCUS_CANARY_ENABLED':'1'},'baseline mixed '+mode)
 for e in ({},{MODE:'unknown'},{MODE:'CANARY'},{MODE:'CANARY','IKANT_FOCUS_CONTEXT_FILE':'legacy'},{MODE:'OFF','IKANT_FOCUS_PRIVATE_KEY':'not-a-key'},{MODE:False},{MODE:'OFF\0'},{MODE:'x'*8193}):deny(e,'invalid input')
 deny(inert,'no operator approval','FOCUS_OPERATOR_CONFIGURATION_MISSING')
 deny({MODE:'OFF','IKANT_FOCUS_PRIVATE_KEY':'not-a-key'},'unknown key specific','FOCUS_CONFIG_UNSUPPORTED')
 deny({MODE:''},'empty mode specific','FOCUS_CONFIG_INVALID')
 # Incomplete configurations remain denied for each omitted key. The literals
 # below exercise negative syntax cases only; none is a real grant or launch.
 bad={**inert,'IKANT_FOCUS_CANARY_ENABLED':'1','IKANT_FOCUS_CANARY_OPERATOR_ACK':'REVIEWED_RELEASE_APPROVED'}
 for k in KEYS:deny({a:b for a,b in bad.items() if a!=k},'missing '+k)
 deny(bad,'malformed public keys')
 deny({**bad,'IKANT_FOCUS_CONTEXT_SHA256':'0'*64},'legacy mix','FOCUS_CONFIG_UNSUPPORTED')
 # Public RFC 8032 test-vector bytes only; no private key, ticket or signature.
 # Every structurally complete sample below is deliberately rejected, never
 # used to configure a real CANARY process or accepted as a grant.
 public_der=bytes.fromhex('302a300506032b6570032100d75a980182b10ab7d54bfed3c964073a0ee172f3daa62325af021a68f707511a')
 pem=b'-----BEGIN PUBLIC KEY-----\n'+base64.b64encode(public_der)+b'\n-----END PUBLIC KEY-----\n'
 public=base64.b64encode(pem).decode()
 for k in KEYS:
  if k.endswith('_PUBLIC_KEY_B64'):bad[k]=public
 deny(bad,'bad genesis','FOCUS_GENESIS_INVALID')
 bad['IKANT_FOCUS_ROTATION_GENESIS_SHA256']='0'*64
 with tempfile.TemporaryDirectory(prefix='clm-negative-') as td:
  t=pathlib.Path(td);rotation=t/'rotation';nonce=t/'nonce';rotation.mkdir(mode=0o700);nonce.mkdir(mode=0o700)
  bad.update(IKANT_FOCUS_ROTATION_DIR=str(rotation),IKANT_FOCUS_NONCE_DIR=str(nonce))
  deny({**bad,'IKANT_FOCUS_ROTATION_DIR':str(t/'missing')},'missing directory','FOCUS_PRIVATE_DIRECTORY_REQUIRED')
  deny({**bad,'IKANT_FOCUS_NONCE_DIR':str(rotation)},'same directory','FOCUS_DIRECTORY_SCOPE_MIXED')
  nested=rotation/'nested';nested.mkdir(mode=0o700)
  deny({**bad,'IKANT_FOCUS_NONCE_DIR':str(nested)},'nested directory','FOCUS_DIRECTORY_SCOPE_MIXED')
  alias=t/'alias';alias.symlink_to(rotation,target_is_directory=True)
  deny({**bad,'IKANT_FOCUS_ROTATION_DIR':str(alias)},'symlink directory','FOCUS_PRIVATE_DIRECTORY_REQUIRED')
  nonce.chmod(0o755)
  deny(bad,'nonprivate directory','FOCUS_PRIVATE_DIRECTORY_REQUIRED');nonce.chmod(0o700)
  deny({**bad,'IKANT_FOCUS_ISSUER_PUBLIC_KEY_B64':base64.b64encode(b'-----BEGIN PRIVATE KEY-----\nnot-a-key\n-----END PRIVATE KEY-----\n').decode()},'private key disguise','FOCUS_PUBLIC_KEY_FORMAT')
  deny({**bad,'IKANT_FOCUS_CANARY_ENABLED':'0'},'disabled operator','FOCUS_OPERATOR_CONFIGURATION_MISSING')
  assert not list(nonce.iterdir()),'preflight changed ledger'

 # Explicit non-boolean flag cannot be truthy by accident.
 try:m.operator_focus_environment({MODE:'OFF'},requested=1)
 except m.GuardError:check(True,'typed selector')
 else:raise AssertionError('untyped selector')
 return n

def call(port,obj):
 with socket.socket(socket.AF_UNIX,socket.SOCK_STREAM) as s:
  s.settimeout(4);s.connect(str(port));s.sendall((json.dumps(obj)+'\n').encode());return json.loads(s.makefile('rb').readline())

def poll(port,op='next'):
 for _ in range(160):
  r=call(port,{'op':op});e=r.get('event')
  if e is not None:return e
  time.sleep(.025)
 raise AssertionError('event timeout')

def proc_keys(pid):
 return dict(x.split(b'=',1) for x in (pathlib.Path('/proc')/str(pid)/'environ').read_bytes().split(b'\0') if b'=' in x)

def cli(root,archive,head,digest,work,label,mode=None,flag=False,deny=False,original=False):
 # Only a synthetic local journey; no real user session, no signatures.
 directory=work/label; env={k:v for k,v in os.environ.items() if k in ('PATH','HOME','LANG','LC_ALL','TZ','SYSTEMROOT')}
 env.update(IKANT_FOCUS_MODE=mode or 'OFF',IKANT_DIARY_AUTO_ENABLED='0',OPENAI_API_KEY='INERT_NOT_A_CREDENTIAL',IKANT_RUNNING_SOURCE_HEAD='INERT_NOT_A_PIN')
 cmd=[sys.executable,'-I','-B',str(root/'scripts/session-host-carrier.py'),'--directory',str(directory),'--archive',str(archive),'--expected-archive-sha256',digest,'--head',head,'--session','clm-test-'+label]
 if flag:cmd+=['--operator-focus-env']
 p=subprocess.Popen(cmd,env=env,cwd=root,stdout=subprocess.DEVNULL,stderr=subprocess.PIPE,start_new_session=True)
 try:
  if deny:
   assert p.wait(timeout=12)!=0 and not directory.exists(),'negative launch started a carrier'
   assert b'FOCUS_CONFIG_INCOMPLETE' in p.stderr.read(),'wrong refusal'
   return {'case':label,'result':'BLOCKED_BEFORE_CHILD'}
  port=directory/'port'
  for _ in range(240):
   if port.exists():break
   assert p.poll() is None,'early exit '+str(p.stderr.read() if p.poll() is not None else '')
   time.sleep(.025)
  assert port.exists(),'socket missing'
  boot=poll(port);assert boot.get('schema') and boot.get('source_head',boot.get('source_git_head',head))==head
  q=call(port,{'op':'projection_status'})['projection'];assert q['child_alive'] and q['journal_readback']=='MATCHED_LOCAL_READBACK'
  keys=proc_keys(q['child_pid']); selected={k.decode():v.decode() for k,v in keys.items() if k.startswith(b'IKANT_FOCUS_')};expected={MODE:mode} if flag else {}
  assert selected==expected,(label,selected,expected)
  assert b'OPENAI_API_KEY' not in keys and b'IKANT_RUNNING_SOURCE_HEAD' not in keys,'inherited foreign env'
  if not original:assert q['focus_launch']=={'mode_requested':mode if flag else 'SHADOW','configuration':'BASELINE','turn_admission':'NOT_ATTESTED','authority':0}
  pin={k:q[k] for k in PIN_KEYS};journal=directory/'journal.json'
  before=journal.read_bytes();assert call(port,{'op':'activate_canary'})['status']=='BLOCKED_OR_UNCERTAIN';assert call(port,{'op':'turn','text':'x','requestId':'forged','expectedPin':pin,'focus_env':{MODE:'CANARY'}})['status']=='BLOCKED_OR_UNCERTAIN';assert journal.read_bytes()==before
  # Actual received carrier: opt-out and ordinary original A parity.
  assert call(port,{'op':'status_diary'})['status']=='CONTROL_ATTEMPTED';poll(port)
  assert call(port,{'op':'opt_out'})['status']=='CONTROL_ATTEMPTED';poll(port)
  ready=call(port,{'op':'field_plan','capability':'markdown_only'});assert ready['plan']['phase']=='READY'
  assert call(port,{'op':'turn','text':'Chi sei?','requestId':'clm-ordinary-1','expectedPin':pin})['status']=='DISPATCH_ATTEMPTED'
  e=poll(port)
  if e.get('event')=='host_language_request' or e.get('schema')=='ikant-edu-host-language-request/1':
   assert call(port,{'op':'complete','answer':'Sono un sistema software di prova. Questa e una risposta di laboratorio.'})['status']=='COMPLETION_ATTEMPTED';e=poll(port)
  a=e['oneshell']['slots']['A'];assert e['new_turn'] is True and e['owner_receipt']['turn']==1 and a==e['visual']['slots']['A'];assert hashlib.sha256(a.encode()).hexdigest()==e['owner_receipt']['answer_sha256']
  diary=poll(port);assert diary['status']=='DOCUMENT_NOT_CREATED' and diary['reason']=='DIARY_EXPLICIT_OPT_OUT'
  f=call(port,{'op':'field_plan','capability':'markdown_only'});assert f['plan']['phase']=='ADMITTED' and f['plan']['A']==a
  after=call(port,{'op':'projection_status'})['projection'];assert all(after[k]==pin[k] for k in PIN_KEYS) and not after['pending'] and after['journal_readback']=='MATCHED_LOCAL_READBACK'
  return {'case':label,'result':'PASS_SCOPED','mode_forwarded':selected.get(MODE),'phase_sequence':['H2','READY','ADMITTED'],'original_A_exact':True,'pin_fields':6,'diary':'OPTED_OUT','unapproved_socket_requests_blocked':2}
 finally:
  # Only this newly created isolated process group; never the live user session.
  if p.poll() is None:
   os.killpg(p.pid,signal.SIGTERM)
   try:p.wait(timeout=5)
   except subprocess.TimeoutExpired:os.killpg(p.pid,signal.SIGKILL);p.wait(timeout=5)
  p.stderr.close()

def mutations(root,work):
 p=root/'scripts/session-host-carrier.py';src=p.read_text();m=load(p);n=policy(m);folder=work/'mutants';folder.mkdir();out={}
 lesions={
 'inherit_focus':("if not requested:\n        return {}","if not requested:\n        return dict(environ)"),
 'wildcard_keys':("require(set(values) <= FOCUS_KEYS, 'FOCUS_CONFIG_UNSUPPORTED')","require(True, 'FOCUS_CONFIG_UNSUPPORTED')"),
 'drop_mode':("require(mode in ('OFF', 'SHADOW', 'CANARY'), 'FOCUS_MODE_INVALID')","require(True, 'FOCUS_MODE_INVALID')"),
 'baseline_surplus':("require(set(values) == {FOCUS_MODE}, 'FOCUS_BASELINE_CONFIG_MIXED')","require(True, 'FOCUS_BASELINE_CONFIG_MIXED')"),
 'drop_allowlist_key':("'IKANT_FOCUS_NONCE_DIR'))","'IKANT_FOCUS_UNUSED_DIR'))"),
 'untyped_selection':("require(type(requested) is bool, 'FOCUS_SELECTION_INVALID')","require(True, 'FOCUS_SELECTION_INVALID')"),
 'empty_value':("0 < len(v) <= 8192","0 <= len(v) <= 8192"),
  'mixed_legacy':("require(set(values) <= FOCUS_KEYS, 'FOCUS_CONFIG_UNSUPPORTED')","values = {k:v for k,v in values.items() if k in FOCUS_KEYS}"),
 'drop_operator_enabled':("values['IKANT_FOCUS_CANARY_ENABLED'] == '1' and","True and"),
 'bad_genesis':("require(SHA.fullmatch(values['IKANT_FOCUS_ROTATION_GENESIS_SHA256']), 'FOCUS_GENESIS_INVALID')","require(True, 'FOCUS_GENESIS_INVALID')"),
 'allow_shared_directory':("and stat.S_IMODE(info.st_mode) == 0o700,","and True,"),
 'allow_nested_directory':("dirs[0] != dirs[1] and dirs[0] not in dirs[1].parents and dirs[1] not in dirs[0].parents,","True,"),
 'allow_private_key_header':("require(match is not None, 'FOCUS_PUBLIC_KEY_FORMAT')","if match is None: continue"),
 }
 # Only count mutants with observed assertion-based kill, not syntax errors.
 # Some guards are redundant and may survive this no-grant scope; report them.
 q=folder/p.name
 for name,(a,b) in lesions.items():
  assert src.count(a)==1,name;changed=src.replace(a,b);compile(changed,str(q),'exec');q.write_text(changed)
  try:policy(load(q))
  except AssertionError as e:out[name]={'result':'KILLED','counterexample':str(e)}
  else:out[name]={'result':'SURVIVED_SCOPE'}
 q.write_text(src+'\n# neutral test\n');assert policy(load(q))==n
 q.write_text(src);assert policy(load(q))==n
 return n,out

def main():
 a=argparse.ArgumentParser();a.add_argument('--archive',required=True);a.add_argument('--head',required=True);a.add_argument('--digest',required=True);a.add_argument('--original-archive');a.add_argument('--original-head');a.add_argument('--original-digest');a.add_argument('--transport-mutant-archive');a.add_argument('--transport-mutant-head');a.add_argument('--transport-mutant-digest');a.add_argument('--out',required=True);args=a.parse_args()
 assert hashlib.sha256(pathlib.Path(args.archive).read_bytes()).hexdigest()==args.digest
 with tempfile.TemporaryDirectory(prefix='clm-n1-') as td:
  w=pathlib.Path(td);root=w/'candidate';v=load(ROOT/'scripts/verify-session-handoff.py');verified=v.verify_and_extract(args.archive,args.head,args.digest,root);assert verified['files']==34
  n,mut=mutations(root,w);results=[]
  if args.original_archive:
   original=w/'original';v.verify_and_extract(args.original_archive,args.original_head,args.original_digest,original)
   results.append(cli(original,args.original_archive,args.original_head,args.original_digest,w,'old-default',original=True))
  for label,mode,flag,deny in [('default','OFF',False,False),('off','OFF',True,False),('shadow','SHADOW',True,False),('canary-denied','CANARY',True,True)]:results.append(cli(root,args.archive,args.head,args.digest,w,label,mode,flag,deny))
  if args.transport_mutant_archive:
   mutant=w/'mutant-root';v.verify_and_extract(args.transport_mutant_archive,args.transport_mutant_head,args.transport_mutant_digest,mutant)
   try:cli(mutant,args.transport_mutant_archive,args.transport_mutant_head,args.transport_mutant_digest,w,'mutant-off','OFF',True)
   except AssertionError as e:
    assert e.args and isinstance(e.args[0],tuple) and e.args[0][0]=='mutant-off', 'transport mutant failed for unrelated reason: '+str(e)
    mut['drop_child_forwarding']={'result':'KILLED','counterexample':'Actual child /proc env omitted selected OFF'}
   else:raise AssertionError('transport mutant survived')
  report={'scope':'isolated received ZIP; no CANARY grants, signatures, or admitted effect; original PR172 Core bytes','policy_assertions':n,'mutants':mut,'neutral':'SURVIVED','restored':'PASS','journeys':results,'canary_positive':'NOT_RUN_NO_REAL_GRANT','authority':0}
 pathlib.Path(args.out).write_text(json.dumps(report,indent=2)+'\n');print(json.dumps(report))
if __name__=='__main__':main()
