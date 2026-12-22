#!/usr/bin/env python3
"""Read-only preflight negative tests. No generated keys, signatures or grants."""
import argparse, base64, hashlib, importlib.util, json, os, pathlib, shutil, subprocess, sys, tempfile
ROOT=pathlib.Path(__file__).resolve().parents[1]
SAFE=('PATH','HOME','LANG','LC_ALL','TZ','SYSTEMROOT')
MODE='IKANT_FOCUS_MODE'
# RFC 8032 public vector only. Deliberately unsigned publications; none is a grant.
DER=bytes.fromhex('302a300506032b6570032100d75a980182b10ab7d54bfed3c964073a0ee172f3daa62325af021a68f707511a')
PUBLIC=base64.b64encode(b'-----BEGIN PUBLIC KEY-----\n'+base64.b64encode(DER)+b'\n-----END PUBLIC KEY-----\n').decode()
def environment(values):return {**{k:v for k,v in os.environ.items() if k in SAFE},**values}
def inert_config(rotation,nonce):
 return {MODE:'CANARY','IKANT_FOCUS_CANARY_ENABLED':'1','IKANT_FOCUS_CANARY_OPERATOR_ACK':'REVIEWED_RELEASE_APPROVED',
 'IKANT_FOCUS_TRUSTED_ISSUER':'UNVERIFIED_NEGATIVE_TEST','IKANT_FOCUS_CONSENT_ISSUER':'UNVERIFIED_NEGATIVE_TEST',
 'IKANT_FOCUS_RELEASE_ISSUER':'UNVERIFIED_NEGATIVE_TEST','IKANT_FOCUS_REVOCATION_ISSUER':'UNVERIFIED_NEGATIVE_TEST',
 'IKANT_FOCUS_AUDIENCE':'UNVERIFIED_NEGATIVE_TEST','IKANT_FOCUS_ROTATION_DIR':str(rotation),
 'IKANT_FOCUS_NONCE_DIR':str(nonce),'IKANT_FOCUS_ROTATION_GENESIS_SHA256':'0'*64,
 **{'IKANT_FOCUS_'+k+'_PUBLIC_KEY_B64':PUBLIC for k in ('ISSUER','CONSENT','RELEASE','REVOCATION')}}
def readback(directory):
 result={}
 for p in directory.rglob('*'):
  if p.is_symlink():result[str(p.relative_to(directory))]=('symlink',os.readlink(p))
  elif p.is_dir():result[str(p.relative_to(directory))]=('dir',p.stat().st_mode&0o777)
  elif p.is_file():result[str(p.relative_to(directory))]=('file',p.stat().st_mode&0o777,hashlib.sha256(p.read_bytes()).hexdigest())
  else:result[str(p.relative_to(directory))]=('other',p.stat().st_mode)
 return result

def suite(root, selected=None):
 n=0
 index=-1
 def check(ok,msg):
  nonlocal n
  assert ok,msg;n+=1
 def run(env,expected,ledger=None):
  nonlocal index
  index+=1
  if selected is not None and index not in selected:return None
  before=readback(w)
  p=subprocess.run(['node','--input-type=module','-e',"import {inspectFocusLaunchReadiness as f} from './src/focus-trust-policy.mjs'; console.log(JSON.stringify(f()))"],cwd=root,env=environment(env),capture_output=True,timeout=8)
  check(p.returncode==0,'native preflight execution');r=json.loads(p.stdout)
  check(r['status']==expected,(expected,r['status']))
  check(r['authority']==0 and type(r['authority']) is int and r['admitted'] is False and r['ledger_write'] is False and r['turn_authorization']=='NOT_ATTESTED','no authority or ledger effects')
  check(set(r)=={'schema','mode','status','ledger','turn_authorization','authority','admitted','ledger_write'},'bounded output')
  if ledger:check(r['ledger']==ledger,'ledger disposition')
  check(readback(w)==before,'no file creation, deletion, content or mode change')
  return r
 with tempfile.TemporaryDirectory(prefix='clm-n2-negative-') as td:
  w=pathlib.Path(td);rotation=w/'rotation';nonce=w/'nonce';rotation.mkdir(mode=0o700);nonce.mkdir(mode=0o700);e=inert_config(rotation,nonce)
  run({},'BASELINE_ONLY');run({MODE:'OFF'},'BASELINE_ONLY');run({MODE:'SHADOW'},'BASELINE_ONLY')
  run({MODE:'CANARY'},'OPERATOR_CONFIGURATION_MISSING')
  run({**e,'IKANT_FOCUS_CANARY_ENABLED':'0'},'OPERATOR_CONFIGURATION_MISSING')
  run({**e,'IKANT_FOCUS_CONTEXT_FILE':'not-a-real-context'},'ROTATION_CONFIGURATION_REQUIRED')
  run({k:v for k,v in e.items() if k not in ('IKANT_FOCUS_ROTATION_DIR','IKANT_FOCUS_ROTATION_GENESIS_SHA256')},'ROTATION_CONFIGURATION_REQUIRED')
  run({**e,'IKANT_FOCUS_RELEASE_PUBLIC_KEY_B64':'bad'},'TRUST_ROOT_UNAVAILABLE')
  run({**e,'IKANT_FOCUS_ROTATION_GENESIS_SHA256':'bad'},'GENESIS_PIN_INVALID')
  run({**e,'IKANT_FOCUS_NONCE_DIR':str(rotation)},'DIRECTORY_SCOPE_MIXED')
  nested=rotation/'nested';nested.mkdir(mode=0o700);run({**e,'IKANT_FOCUS_NONCE_DIR':str(nested)},'DIRECTORY_SCOPE_MIXED');nested.rmdir()
  run({**e,'IKANT_FOCUS_ROTATION_DIR':str(w/'absent')},'PRIVATE_DIRECTORY_REQUIRED')
  nonce.chmod(0o755);run(e,'PRIVATE_DIRECTORY_REQUIRED');nonce.chmod(0o700)
  marker=nonce/'rotation.active';db=nonce/'rotation.sqlite'
  marker.write_text('ROTATION_EPOCH_V1\n');marker.chmod(0o600);run(e,'LEDGER_METADATA_INVALID');marker.unlink()
  db.write_bytes(b'NOT_A_DATABASE');db.chmod(0o600);run(e,'LEDGER_METADATA_INVALID');db.unlink()
  marker.write_text('wrong');marker.chmod(0o600);db.write_bytes(b'NOT_A_DATABASE');db.chmod(0o600);run(e,'LEDGER_METADATA_INVALID');marker.unlink();db.unlink()
  run(e,'REVOCATION_BYTES_UNAVAILABLE','GENESIS_ONLY')
  rev=rotation/'revocations.json';rev.write_bytes(b'not JSON');rev.chmod(0o600);run(e,'REVOCATION_BYTES_UNAVAILABLE','GENESIS_ONLY')
  rev.write_bytes(b'{}');run(e,'GENESIS_MISMATCH','GENESIS_ONLY')
  # A deliberately unsigned otherwise shaped publication cannot pass crypto.
  unsigned={'payload':{'schema':'ikant-focus-revocations/1','issuer':'UNVERIFIED_NEGATIVE_TEST','version':1,'authoritative_through':'2099-01-01T00:00:00.000Z','revoked_nonces':[]},'signature':''}
  rev.write_text(json.dumps(unsigned));e['IKANT_FOCUS_ROTATION_GENESIS_SHA256']=hashlib.sha256(rev.read_bytes()).hexdigest();run(e,'REVOCATION_SIGNATURE_OR_SCHEMA_INVALID','GENESIS_ONLY')
  rev.chmod(0o644);run(e,'REVOCATION_BYTES_UNAVAILABLE','GENESIS_ONLY');rev.chmod(0o600)
  alias=rotation/'alias';rev.rename(alias);rev.symlink_to(alias);run(e,'REVOCATION_BYTES_UNAVAILABLE','GENESIS_ONLY');rev.unlink();alias.rename(rev)
  # Existing marker + inert non-DB bytes are inspected structurally only. No DB
  # open or watermark creation; signed revocation still absent, so no success.
  marker.write_text('ROTATION_EPOCH_V1\n');marker.chmod(0o600);db.write_bytes(b'NOT_A_DATABASE');db.chmod(0o600)
  run(e,'REVOCATION_SIGNATURE_OR_SCHEMA_INVALID','WATERMARK_CHECK_DEFERRED_TO_CORE')
  db.chmod(0o644);run(e,'LEDGER_METADATA_INVALID');db.chmod(0o600);db.unlink();marker.unlink()
  check(not list(nonce.iterdir()),'no nonce or watermark written')
 return n

def cli(root,archive,head,digest):
 out=[]
 with tempfile.TemporaryDirectory(prefix='clm-n2-cli-') as td:
  w=pathlib.Path(td);rotation=w/'rotation';nonce=w/'nonce';rotation.mkdir(mode=0o700);nonce.mkdir(mode=0o700);e=inert_config(rotation,nonce)
  for name,env,expected,rc,preflight in [('baseline',{MODE:'SHADOW'},'BASELINE_ONLY',0,True),('off',{MODE:'OFF'},'BASELINE_ONLY',0,True),('incomplete',{MODE:'CANARY'},'FOCUS_CONFIG_INCOMPLETE',2,True),('missing-revocations',e,'REVOCATION_BYTES_UNAVAILABLE',2,True),('blocked-normal-launch',e,'FOCUS_PREFLIGHT_BLOCKED:REVOCATION_BYTES_UNAVAILABLE',1,False)]:
   directory=w/name;before=readback(nonce);rot=readback(rotation)
   cmd=[sys.executable,'-I','-B',str(root/'scripts/session-host-carrier.py'),'--directory',str(directory),'--archive',str(archive),'--expected-archive-sha256',digest,'--head',head,'--session','clm-n2-'+name,'--operator-focus-env']
   if preflight:cmd+=['--focus-preflight-only']
   p=subprocess.run(cmd,cwd=root,env=environment(env),capture_output=True,timeout=20)
   assert p.returncode==rc,(name,p.returncode,p.stderr.decode()[-400:]);assert not directory.exists(),name+' created a carrier';assert readback(nonce)==before and readback(rotation)==rot
   if preflight:
    r=json.loads(p.stdout);assert r['source_head']==head and r['archive_sha256']==digest and r['cognitive_runtime_started'] is False
    assert r['preflight']['status']==expected and r['preflight']['admitted'] is False and r['preflight']['authority']==0
    assert str(w) not in p.stdout.decode() and PUBLIC not in p.stdout.decode()
   else:assert expected.encode() in p.stderr
   out.append({'case':name,'status':expected,'carrier_created':False,'ledger_unchanged':True})
 return out

def mutations(root):
 p=root/'src/focus-trust-policy.mjs';s=p.read_text();start=s.index('export function inspectFocusLaunchReadiness');end=s.index('function rotatingWitness',start);original=s[start:end];n=suite(root);results={}
 lesions={
 'operator_disabled':("process.env.IKANT_FOCUS_CANARY_ENABLED!=='1'||",'false||'),
 'mixed_legacy':('legacyContextConfigured()||','false||'),
 'rotation_required':('||!rotationConfigured()','||false'),
 'missing_public_root':('.every(k=>pemEnv(k))','.every(k=>true)'),
 'genesis_format':("if(!HEX.test(genesis??''))","if(false)"),
 'directory_overlap':("if(dir===nonceDir||dir.startsWith(nonceDir+'/')||nonceDir.startsWith(dir+'/'))","if(false)"),
 'ledger_lost_database':("if(!marker&&!db)","if(!db)"),
 'ledger_marker_shape':("privateBytes(join(nonceDir,'rotation.active'),64).toString('utf8')!=='ROTATION_EPOCH_V1\\n'||",'false||'),
 'ledger_mode':('||(db.mode&0o077)!==0','||false'),
 'ignore_genesis':("if(ledger==='GENESIS_ONLY'&&sha256(bytes)!==genesis)","if(false)"),
 'skip_signature':("if(!validRevocation(snapshot,pemEnv('IKANT_FOCUS_REVOCATION_PUBLIC_KEY_B64')))","if(false)"),
 'fake_grant':("admitted:false,ledger_write:false","admitted:true,ledger_write:false"),
 'create_nonce':("ledger='GENESIS_ONLY';","{ledger='GENESIS_ONLY';mkdirSync(join(nonceDir,'UNAUTHORIZED_WRITE'));}"),
 }
 cases=dict(operator_disabled=[4],mixed_legacy=[5],rotation_required=[6],missing_public_root=[7],genesis_format=[8],directory_overlap=[9,10],ledger_lost_database=[13],ledger_marker_shape=[15],ledger_mode=[23],ignore_genesis=[18],skip_signature=[19],fake_grant=[0],create_nonce=[16])
 try:
  for k,(a,b) in lesions.items():
   assert original.count(a)==1,k;modified=s[:start]+original.replace(a,b)+s[end:];p.write_text(modified)
   syntax=subprocess.run(['node','--check',str(p)],capture_output=True);assert syntax.returncode==0,(k,syntax.stderr)
   try:suite(root,cases[k])
   except AssertionError as ex:
    assert str(ex)!='native preflight execution', 'crash is not a semantic kill: '+k
    results[k]={'result':'KILLED','counterexample':str(ex)}
   else:results[k]={'result':'SURVIVED_SCOPE'}
   print(k,results[k],flush=True)
  p.write_text(s+'\n// neutral\n');assert suite(root)==n
 finally:p.write_text(s)
 assert suite(root)==n
 return n,results

def main():
 a=argparse.ArgumentParser();a.add_argument('--archive',required=True);a.add_argument('--head',required=True);a.add_argument('--digest',required=True);a.add_argument('--out',required=True);args=a.parse_args();archive=pathlib.Path(args.archive).resolve()
 assert hashlib.sha256(archive.read_bytes()).hexdigest()==args.digest
 with tempfile.TemporaryDirectory(prefix='clm-n2-received-') as td:
  root=pathlib.Path(td)/'source';spec=importlib.util.spec_from_file_location('verifier',ROOT/'scripts/verify-session-handoff.py');v=importlib.util.module_from_spec(spec);spec.loader.exec_module(v);assert v.verify_and_extract(archive,args.head,args.digest,root)['files']==36
  n,results=mutations(root);journeys=cli(root,archive,args.head,args.digest)
 report={'schema':'clm-n2-local-evidence/1','assertions':n,'mutants':results,'neutral':'SURVIVED','restored':'PASS','cli':journeys,'positive_canary':'NOT_RUN_NO_REAL_GRANT','authority':0}
 pathlib.Path(args.out).write_text(json.dumps(report,indent=2)+'\n');print(json.dumps(report))
if __name__=='__main__':main()
