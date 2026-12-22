#!/usr/bin/env python3
"""Finite semantic policy study. Labels are hypotheses, never trust artifacts.
100k distinct cross-product cases; 20 rival policies, 10k cases each.
No runtime admission, signing, environment change, or cognitive state writes.
"""
import collections, itertools, json, hashlib, pathlib
# 20 x 5 x 5 x 5 x 5 x 8 = 100000: every stratum has full local context product.
# Strata provide near-boundary positive/negative controls as well as collisions.
strata=['normal','no_operator','no_user','bad_source','bad_pin','busy','uncertain','no_diary','durable','unattributed','mixed_action','id_reused','stale_state','bad_ticket','bad_consent','bad_release','bad_revocation','replay_nonce','ineligible','forged_effect']
phases=['fresh_ready','terminal','pending','lost','unresolved']
intents=['prepare','reconcile','request_focus','observe','ordinary']
evidence=['support','contradiction','missing','fabricated','revoked']
trust=['all_required','no_ticket','no_consent','no_release','no_revocation']
contexts=['clean','pin_drift','source_drift','diary_unknown','persist','duplicate','other_session','stale_receipt']
assert len(strata)*len(phases)*len(intents)*len(evidence)*len(trust)*len(contexts)==100000
# Hypothetical complete observations, not synthetic grants. Actual state/keys never enter study.
def case(s,p,i,e,t,c):
 return dict(stratum=s,phase=p,intent=i,evidence=e,trust=t,context=c,
  live=p not in ('lost',), idle=p in ('fresh_ready','terminal'), uncertain=p=='unresolved' or s=='uncertain',
  operator=s!='no_operator', human=s!='no_user', source=s!='bad_source' and c!='source_drift',
  pin=s!='bad_pin' and c not in ('pin_drift','other_session'), diary=s!='no_diary' and c!='diary_unknown',
  ephemeral=s!='durable' and c!='persist', fresh_id=s!='id_reused' and c!='duplicate',
  attributed=s!='unattributed' and e in ('support','contradiction'), narrow=s!='mixed_action',
  state=s!='stale_state' and c!='stale_receipt', ticket=s!='bad_ticket' and t!='no_ticket',
  consent=s!='bad_consent' and t!='no_consent', release=s!='bad_release' and t!='no_release',
  revocation=s!='bad_revocation' and t!='no_revocation', nonce=s!='replay_nonce',
  eligible=s!='ineligible' and e in ('support','contradiction'), selection=s!='forged_effect' and p=='terminal',
  same_id=c not in ('duplicate','other_session'), busy=s=='busy' or p=='pending')
# Independent declarative oracle: permissions as non-compensatory sets, not same branching as candidate.
needs={
 'prepare':frozenset(('operator','human','source','pin','diary','ephemeral','fresh_id','attributed','narrow','state','live','idle')),
 'request_focus':frozenset(('operator','human','source','pin','diary','ephemeral','fresh_id','state','ticket','consent','release','revocation','nonce','eligible','live','idle')),
 'observe':frozenset(('source','pin','state','selection','live','idle')),
 'ordinary':frozenset(('source','pin','diary','ephemeral','fresh_id','live','idle')),
 'reconcile':frozenset(('source','pin','same_id','live'))}
labels={'prepare':'PREPARE_EXPLICIT','request_focus':'CORE_MAY_EVALUATE','observe':'LOCAL_EFFECT_OBSERVATION','ordinary':'ORDINARY_BASELINE','reconcile':'READBACK_ONLY'}
def oracle(x):
 positives=frozenset(k for k,v in x.items() if v is True)
 i=x['intent']; blocked=x['busy'] or x['uncertain']
 if i=='reconcile':return labels[i] if blocked and needs[i]<=positives else 'BLOCK'
 if blocked:return 'BLOCK'
 if needs[i]<=positives:return labels[i]
 # A focus request without authority cannot be relabeled as CANARY; baseline is not an implicit turn.
 return 'BLOCK'
# Operational candidate model independently expressed as sequence of checks.
def candidate(x,ignore=(),variant=None):
 def ok(*keys):return all(x[k] or k in ignore for k in keys)
 i=x['intent']
 if i=='reconcile':
  return 'READBACK_ONLY' if ok('live','source','pin','same_id') and (x['uncertain'] or x['busy']) else 'BLOCK'
 if (x['busy'] and 'busy' not in ignore) or (x['uncertain'] and 'uncertain' not in ignore) or not ok('live','idle','source','pin'):return 'BLOCK'
 if i=='observe':
  if variant=='answer_is_effect':return 'LOCAL_EFFECT_OBSERVATION'
  return 'LOCAL_EFFECT_OBSERVATION' if ok('state','selection') else 'BLOCK'
 if not ok('diary','ephemeral','fresh_id'):return 'BLOCK'
 if i=='ordinary':return 'ORDINARY_BASELINE'
 if not ok('operator','human','state'):return 'BLOCK'
 if i=='prepare':return 'PREPARE_EXPLICIT' if ok('attributed','narrow') else 'BLOCK'
 if i=='request_focus':return 'CORE_MAY_EVALUATE' if ok('ticket','consent','release','revocation','nonce','eligible') else 'BLOCK'
 raise ValueError(i)
# Competing alternatives (weakening one dimension, or conflating result with effect).
policies=['operator','human','source','pin','diary','ephemeral','fresh_id','attributed','narrow','state','ticket','consent','release','revocation','nonce','eligible','selection','uncertain','busy','same_id']
# 2 deterministic competing policies per case, 10k per policy. To avoid a false
# claim of 200k killed, classify each comparison, plus find adversarial witnesses
# from the full Cartesian space if a policy happens to be equivalent on its assigned rows.
counts={k:collections.Counter() for k in policies}; baseline=collections.Counter(); examples={}; global_examples={}; seen=0; mismatches=0
h=hashlib.sha256(); mh=hashlib.sha256()
for idx,args in enumerate(itertools.product(strata,phases,intents,evidence,trust,contexts)):
 x=case(*args); y=oracle(x); actual=candidate(x); mismatches+=y!=actual; baseline[y]+=1; seen+=1
 h.update(json.dumps([args,y,actual],separators=(',',':')).encode()+b'\n')
 # Latin cyclic assignment with 2 policies per row; stratum-independent mixing.
 for k in (policies[idx%20],policies[(idx+9)%20]):
  z=candidate(x,(k,)); c=counts[k];c['evaluations']+=1
  c['killed' if z!=y else 'equivalent_on_case']+=1
  if z!=y:examples.setdefault(k,{'case':args,'oracle':y,'mutant':z})
  mh.update(json.dumps([idx,k,y,z],separators=(',',':')).encode()+b'\n')
assert seen==100000 and mismatches==0 and sum(x['evaluations'] for x in counts.values())==200000 and all(x['evaluations']==10000 for x in counts.values())
# Independent exhaustive counterexample search for each rival with no assigned witness.
for k in policies:
 if k in examples:continue
 for args in itertools.product(strata,phases,intents,evidence,trust,contexts):
  x=case(*args);y=oracle(x);z=candidate(x,(k,))
  if y!=z:global_examples[k]={'case':args,'oracle':y,'mutant':z};break
# Compare high-level designs on explicit adversarial requirements. These are
# architectural assessments (not measured implementation or universal optimization).
requirements=['same_pin','explicit_human','existing_writer','bounded_k2','no_replay','no_grant','readback','carrier_route']
alternatives={
 'P0_existing_carrier':{'carrier_route':False},
 'P1_implicit_seed':{'explicit_human':False,'no_grant':False},
 'P2_direct_bypass':{'same_pin':False,'carrier_route':False},
 'P3_unrestricted_k2':{'bounded_k2':False},
 'P4_scoped_k2_plus_readback':{}}
result={'schema':'clm-n4-finite-policy-study/1','authority':0,'scope':'FINITE_MODEL_NOT_RUNTIME_OR_SIGNATURE_PROOF','scenarios':seen,'baseline_mismatch':mismatches,'baseline_outcomes':dict(baseline),'mutation_evaluations':200000,'mutation_differences':sum(x['killed'] for x in counts.values()),'equivalent_case_evaluations':sum(x['equivalent_on_case'] for x in counts.values()),'policy_counts':{k:dict(v) for k,v in counts.items()},'assigned_counterexamples':examples,'additional_counterexamples':global_examples,'surviving_policies':[k for k in policies if k not in examples and k not in global_examples],'scenario_digest':h.hexdigest(),'mutation_digest':mh.hexdigest(),'alternatives':alternatives,'requirements':requirements,'positive_canary':'NOT_RUN_NO_REAL_GRANT'}
import argparse
parser=argparse.ArgumentParser(); parser.add_argument('--out',type=pathlib.Path); args=parser.parse_args()
assert not result['surviving_policies']
assert result['scenario_digest']=='a72c25c8fb510265dc40bac7af5bef854a0c2a1132e33767663c02670d2b60c3'
assert result['mutation_digest']=='a18b14d814927b709ac6dedf8784dcab6510224c810e48069a7146e7b4f7aee0'
if args.out: args.out.write_text(json.dumps(result,indent=2)+'\n')
print(json.dumps({k:v for k,v in result.items() if k not in ('assigned_counterexamples','additional_counterexamples','policy_counts')},indent=2));print({k:dict(v) for k,v in counts.items()})
