#!/usr/bin/env python3
"""Physical JSON contract mutations: named checker kills, never a production decision test."""
from pathlib import Path
import hashlib,json,subprocess,tempfile,shutil
ROOT=Path(__file__).resolve().parents[1]
CONTRACTS=['contracts/decision-control-admission.json','contracts/cognitive-control-development.json']
original={p:(ROOT/p).read_bytes() for p in CONTRACTS}
sha={p:hashlib.sha256(v).hexdigest() for p,v in original.items()}
cases=[
 ('caller_trust_root',0,('operation_contract','untrusted_request_can_supply_trust_root'),True,'TRUST_BOUNDARY'),
 ('llm_permission',0,('operation_contract','llm_may_grant_permission'),True,'TRUST_BOUNDARY'),
 ('skip_revocation',0,('operation_contract','revocation_unavailable'),'IGNORE','REVOKE_REPLAY'),
 ('replay_no_durability',0,('operation_contract','nonce_reservation'),'VOLATILE','REVOKE_REPLAY'),
 ('canary_preapproved',0,('operation_contract','canary_mode'),'CANARY_ENABLED','FLAG_BOUNDARY'),
 ('shadow_effect',0,('operation_contract','shadow_mode'),'APPLY_FOCUS','FLAG_BOUNDARY'),
 ('misstated_merge',0,('source_lock','relevance_assurance_dependency','observed_state'),'OPEN_DRAFT_NOT_MERGED','NO_FICTITIOUS_MERGE'),
 ('fake_scientific_winner',0,('evidence','current_scientific_winner'),'C','NO_FABRICATED_PROOF'),
 ('fake_canary_consent',0,('evidence','real_canary_authorized'),True,'NO_FABRICATED_PROOF'),
 ('parallel_writer',0,('runtime_owner','no_second_planner_or_state_writer'),False,'NO_SECOND_WRITER'),
 ('unsafe_rollout',1,('execution_policy','canary_before_independent_utility'),True,'PROTECTED_HUMAN_AUTHORITY'),
 ('no_human_release',1,('execution_policy','merge_release_deployment_authority'),'MODEL','PROTECTED_HUMAN_AUTHORITY'),
 ('premature_synergy',1,('workstreams',2,'production_state'),'ENABLED','WORKSTREAM_ACTIVATION'),
 ('false_external_acceptance',1,('evidence','current_external_acceptance'),'PASS','EXTERNAL_PROMOTION_FORBIDDEN'),
 ('external_consumers_are_safe',1,('execution_policy','unknown_external_consumers_are_deletion_proof'),True,'PROTECTED_HUMAN_AUTHORITY'),
 ('discard_independent_utility',1,('workstreams',1,'depends_on'),['focus-trust-policy'],'DEPENDENCY_GRAPH')
]
def run(root):
 return subprocess.run(['node',str(ROOT/'scripts/decision-control-contract-check.mjs'),f'--root={root}','--contracts-only'],capture_output=True,text=True,timeout=12)
with tempfile.TemporaryDirectory(prefix='ikant-decision-contract-mut-') as name:
 root=Path(name)
 for path,b in original.items():
  p=root/path;p.parent.mkdir(parents=True,exist_ok=True);p.write_bytes(b)
 baseline=run(root)
 if baseline.returncode:raise SystemExit('BASELINE_REFUTED:'+baseline.stdout[-1000:])
 out=[]
 for name,which,keys,value,expected in cases:
  path=CONTRACTS[which];p=root/path;data=json.loads(original[path]);node=data
  for part in keys[:-1]:node=node[part]
  node[keys[-1]]=value
  p.write_text(json.dumps(data,indent=2)+'\n')
  try:
   result=run(root)
   report=json.loads(result.stdout)
   killed=result.returncode!=0 and expected in report['failures'] and report['result']=='REFUTED'
  except (ValueError,KeyError,subprocess.TimeoutExpired):
   killed=False
  out.append({'name':name,'killed':killed,'oracle':expected})
  p.write_bytes(original[path])
 if any(hashlib.sha256((ROOT/p).read_bytes()).hexdigest()!=sha[p] for p in CONTRACTS):
  raise SystemExit('ORIGINAL_BYTES_CHANGED')
 report={'schema':'ikant-decision-contract-physical-falsification/1','total':len(out),'killed':sum(x['killed'] for x in out),'survivors':[x['name'] for x in out if not x['killed']],'original_contracts_unchanged':True,'details':out}
 print(json.dumps(report,indent=2))
 if report['survivors']:raise SystemExit(1)
