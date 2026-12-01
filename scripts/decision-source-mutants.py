#!/usr/bin/env python3
"""Physical code mutants in isolated copies. A kill MUST be a named test failure,
not SyntaxError/import failure/timeout. Zero survival claim only after readback."""
from pathlib import Path
import hashlib,shutil,tempfile,subprocess,json,sys
ROOT=Path(__file__).resolve().parents[1]
FOCUS='src/focus-trust-policy.mjs'
ADMIT='src/decision-control-admission.mjs'
MUTANTS=[
 ('caller_mode_bypass',ADMIT,"mode==='OFF'||!MODES.has(baseline.mode)||!focus", "false||!MODES.has(baseline.mode)||!focus"),
 ('shadow_as_canary',ADMIT,"if(mode==='SHADOW'){", "if(mode==='CANARY'){"),
 ('shadow_changes_response',ADMIT,"   return baseline;\n }\n // CANARY", "   return Object.freeze({...baseline,mode:study.counterfactual_gate_mode});\n }\n // CANARY"),
 ('allow_invalid_release',ADMIT,"if(!permitted.allowed)return baseline;", "if(false)return baseline;"),
 ('ignore_material_action',ADMIT,"f.action_requested===true", "false"),
 ('skip_cognitive_delta_guard',ADMIT,"if(baseline.cognitive_delta_consumer)return true;", "if(false)return true;"),
 ('skip_freshness_barrier',ADMIT,"f.needs.some(n=>HAZARDS.has(n))", "false"),
 ('accept_unknown_mode',ADMIT,"!MODES.has(study.counterfactual_gate_mode)", "false"),
 ('ignore_fake_permission',ADMIT,"study.permission_granted!==false", "false"),
 ('ignore_fake_mode_change',ADMIT,"study.real_turn_mode_changed!==false", "false"),
 ('ignore_revocation_blob_pin',FOCUS,"const bytes=readFileSync(path);if(sha256(bytes)!==pin)return null;\n   snapshot=JSON.parse", "const bytes=readFileSync(path);if(false)return null;\n   snapshot=JSON.parse"),
 ('ignore_ticket_signature',FOCUS,"!signatureOK(ticket,ticketFields,'decision:focus',ticketKey)", "false"),
 ('ignore_consent_signature',FOCUS,"!signatureOK(consent,consentFields,null,consentKey)", "false"),
 ('ignore_release_signature',FOCUS,"!signatureOK(release,releaseFields,null,releaseKey)", "false"),
 ('ignore_nonce_replay',FOCUS,"if(reservation.reserve(p.issuer,p.nonce)!=='RESERVED')", "if(false)"),
 ('ignore_revoked_nonce',FOCUS,"if(revoked!==false)return deny('REVOKED_OR_UNKNOWN');", "if(false)return deny('REVOKED_OR_UNKNOWN');"),
 ('ignore_tenant_scope',FOCUS,"p.principal!==principal", "false"),
 ('ignore_state_digest',FOCUS,"p.state_sha256!==stateSha256", "false"),
 ('ignore_state_sequence',FOCUS,"p.state_seq!==stateSeq", "false"),
 ('ignore_request_digest',FOCUS,"p.request_sha256!==requestSha256", "false"),
 ('ignore_scope_consent_claim',FOCUS,"c.claim_id!==claimId", "false"),
 ('ignore_release_scope',FOCUS,"r.scope!=='focus:decision'", "false"),
 ('ignore_canary_flag',FOCUS,"process.env.IKANT_FOCUS_CANARY_ENABLED!=='1'", "false"),
 ('ignore_ticket_expiry',FOCUS,"b>t&&b>a", "true&&b>a"),
 ('ignore_operator_audience',FOCUS,"p.audience!==process.env.IKANT_FOCUS_AUDIENCE", "false"),
 ('ignore_release_head',FOCUS,"r.source_head!==sourceHead", "false"),
 ('disable_strict_nonce_uniqueness',FOCUS,"constants.O_CREAT|constants.O_EXCL|constants.O_NOFOLLOW", "constants.O_CREAT|constants.O_NOFOLLOW"),
 ('mark_denied_as_allowed',FOCUS,"{allowed:false,status:code,authority:'NONE',release:false}", "{allowed:true,status:code,authority:'NONE',release:false}"),
]
assert len(set(x[0] for x in MUTANTS))==len(MUTANTS)
original={p:(ROOT/p).read_bytes() for p in (FOCUS,ADMIT)}
orig_hash={p:hashlib.sha256(v).hexdigest() for p,v in original.items()}
report=[]
with tempfile.TemporaryDirectory(prefix='ikant-core-physical-mutants-') as name:
 dir=Path(name)
 for i,(name,path,old,new) in enumerate(MUTANTS):
  case=dir/f'mutant_{i:03d}';(case/'src').mkdir(parents=True);(case/'test').mkdir();
  for p,body in original.items():
   text=body.decode('utf8');
   if p==path:
    if text.count(old)!=1:raise RuntimeError('SOURCE_ANCHOR_CHANGE:'+name+':'+str(text.count(old)))
    text=text.replace(old,new,1)
    if text==body.decode('utf8'):raise RuntimeError('NO_SOURCE_MUTATION:'+name)
   (case/p).write_text(text)
  shutil.copy2(ROOT/'test/decision-focus.test.mjs',case/'test/decision-focus.test.mjs')
  (case/'package.json').write_text('{"type":"module"}\n')
  syntax=subprocess.run(['node','--check',str(case/path)],stdout=subprocess.PIPE,stderr=subprocess.PIPE,timeout=8)
  if syntax.returncode:
   report.append(dict(name=name,mutated=path,killed=False,reason='SYNTAX_ERROR_NOT_A_KILL'));continue
  try:
   r=subprocess.run(['node','--test','test/decision-focus.test.mjs'],cwd=case,capture_output=True,text=True,timeout=16)
   named='not ok' in r.stdout and 'SyntaxError' not in r.stdout and 'ERR_MODULE_NOT_FOUND' not in r.stdout
   killed=r.returncode!=0 and named
   # Text tests make failures observable and prevent treating process crashes as kills.
   failures=[line.strip() for line in r.stdout.splitlines() if line.startswith('not ok')]
   report.append(dict(name=name,mutated=path,killed=killed,reason='NAMED_ASSERTION' if killed else 'SURVIVED',failed_tests=failures[:4]))
  except subprocess.TimeoutExpired:
   report.append(dict(name=name,mutated=path,killed=False,reason='TIMEOUT_NOT_A_KILL'))
for p,expected in orig_hash.items():
 if hashlib.sha256((ROOT/p).read_bytes()).hexdigest()!=expected:raise SystemExit('ORIGINAL_BYTES_CHANGED')
out={'schema':'ikant-prepr65-physical-source-mutations/1','total':len(report),'killed':sum(x['killed'] for x in report),
 'survivors':[x['name'] for x in report if not x['killed']], 'mutated_modules':[FOCUS,ADMIT],
 'originals_unchanged':True,'physical_source_mutations_not_structural_input_variants':True,'cases':report}
(ROOT/'reports').mkdir(exist_ok=True)
(ROOT/'reports/physical-mutants.json').write_text(json.dumps(out,indent=2)+'\n')
print(json.dumps({k:v for k,v in out.items() if k!='cases'},indent=2))
if out['survivors']:sys.exit(1)
