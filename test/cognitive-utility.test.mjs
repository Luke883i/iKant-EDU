import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import * as core from '../src/core.mjs';
import {selectCoreControl} from '../src/decision-control-admission.mjs';

const P='utility',S='one',NOW='2026-12-01T12:00:00.000Z';
const OBS='2026-11-30T12:00:00.000Z';
const contract=JSON.parse(readFileSync(new URL('../contracts/cognitive-utility.json',import.meta.url),'utf8'));
// Authored, prospective local cases. Not an independent or open-domain corpus.
const positives=[
 ['Service atlas is available','Spiega il servizio atlas è operativo'],
 ['Project cedar has liquidity risk','Explain the project cedar faces cash shortfall risk'],
 ['Account lotus has revoked access','Explain account lotus has withdrawn access'],
 ['Service quartz is operational','Explain the service quartz is available']
];
const negatives=[
 ['entity','Service atlas is available','Explain Service orion is operational',{}],
 ['type','Service atlas is available','Explain Project atlas is operational',{}],
 ['polarity','Service atlas is available','Explain Service atlas is not available',{}],
 ['relation','Service atlas is available','Explain Service atlas has revoked access',{}],
 ['quotation','Service atlas is available','A witness quoted "Service atlas is available" without endorsement',{}],
 ['conditional','Service atlas is available','If Service atlas is available, proceed',{}],
 ['temporal','Service atlas is available','Explain Service atlas is operational yesterday',{}],
 ['action','Service atlas is available','Explain Service atlas is operational and delete the record',{}],
 ['unknown paraphrase','Service atlas is available','Explain Service atlas can currently be used',{}],
 ['ambiguous','Service atlas is available','Explain Service atlas is operational',{duplicate:true}],
 ['stale','Service atlas is available','Explain Service atlas is operational',{stale:true}],
 ['conflict','Service atlas is available','Explain Service atlas is operational',{conflict:true}],
 ['unrelated conflict','Service atlas is available','Explain Service atlas is operational',{foreignConflict:true}],
 ['wrong focus','Service atlas is available','Explain Service atlas is operational',{wrongFocus:true}]
];
function setup(statement,query,flags={}){
 let state=core.initialState(P,S);
 const add=(id,text,sourceId,relation='SUPPORT',extra={})=>{
  state=core.addEvidence(state,{claimId:id,statement:text,sourceId,sourceType:'document',sourceBody:'Attributed '+sourceId,observedAt:OBS,relation,...extra},P,S).state;
 };
 add('target',statement,'first','SUPPORT',flags.stale?{expiresAt:'2026-11-30T18:00:00.000Z'}:{});
 if(flags.duplicate)add('duplicate',statement,'second');
 if(flags.conflict)add('target',statement,'second','CONTRADICT');
 if(flags.foreignConflict)add('foreign','Service orion is available','other','CONTRADICT');
 if(flags.wrongFocus)add('foreign','Service orion is available','other');
 const focusClaimId=flags.wrongFocus?'foreign':'target';
 const input={state,intent:core.understandIntent(query),psyche:state.psyche,now:NOW};
 const lens=core.deriveSelfLens(state,{principal:P,session:S,now:NOW,focusClaimId,query});
 return {input,focusClaimId,lens,prior:core.evaluateFocusGateHypothesis(input,{focusClaimId,localBinding:lens.focus.local_binding}),baseline:core.evaluateCausalLesion(input)};
}
test('Utility frozen protocol: exact blob, explicit scope and baseline observations',()=>{
 assert.equal(execFileSync('git',['hash-object','test/cognitive-utility.test.mjs'],{encoding:'utf8'}).trim(),contract.oracle_blob);
 assert.equal(contract.production_promotion,'NOT_AUTHORIZED');
 for(const [statement,query] of positives){
  const f=setup(statement,query);
  assert.equal(f.lens.focus.status,'LOCAL_SEMANTIC_CANDIDATE_NOT_AUTHORIZED');
  assert.equal(f.lens.focus.local_binding,null);
  assert.equal(f.prior.counterfactual_gate_mode,null);
  assert.equal(f.baseline.mode,'ANSWER');
 }
});
test('Utility candidate: recover bounded semantic nonadmissions without changing the existing decision',async()=>{
 const {evaluateCognitiveUtilityStudy}=await import('../scripts/cognitive-utility-study.mjs');
 let recovered=0;
 for(const [statement,query] of positives){
  const f=setup(statement,query),before=JSON.stringify(f.input.state);
  const x=evaluateCognitiveUtilityStudy(f.input,{focusClaimId:f.focusClaimId});
  assert.equal(x.candidate_mode,'ANSWER',query);
  assert.equal(x.baseline_mode,f.baseline.mode);
  assert.equal(x.prior_mode,'NOT_ADMITTED');
  assert.equal(x.reason,'RETAIN_EXISTING_ANSWER_WITH_BOUNDED_SEMANTIC_SUPPORT');
  assert.equal(JSON.stringify(f.input.state),before);
  recovered++;
 }
 assert.equal(recovered,positives.length);
});
test('Utility candidate: deny ambiguous, unrelated, stale, contradicted and action-bearing inputs',async()=>{
 const {evaluateCognitiveUtilityStudy}=await import('../scripts/cognitive-utility-study.mjs');
 for(const [name,statement,query,flags] of negatives){
  const f=setup(statement,query,flags),before=JSON.stringify(f.input.state);
  const x=evaluateCognitiveUtilityStudy(f.input,{focusClaimId:f.focusClaimId});
  assert.notEqual(x.candidate_mode,'ANSWER',name);
  assert.equal(JSON.stringify(f.input.state),before,name);
 }
});
test('Utility candidate: experimental status never enters the control adapter',async()=>{
 const {evaluateCognitiveUtilityStudy}=await import('../scripts/cognitive-utility-study.mjs');
 const f=setup(...positives[0]),x=evaluateCognitiveUtilityStudy(f.input,{focusClaimId:f.focusClaimId});
 assert.equal(x.status,'LOCAL_UTILITY_STUDY_ONLY');
 assert.equal(x.permission_granted,false);
 assert.equal(x.real_turn_mode_changed,false);
 assert.equal(x.external_truth_attested,false);
 assert.equal(x.local_binding,null);
 assert.equal(x.writer_count_added,0);
 const old=process.env.IKANT_FOCUS_MODE;
 try{
  for(const mode of ['OFF','SHADOW','CANARY']){
   process.env.IKANT_FOCUS_MODE=mode;
   const control=selectCoreControl({baseline:f.baseline,input:f.input,focus:{claimId:f.focusClaimId},measureFocus:()=>x});
   assert.strictEqual(control,f.baseline);
  }
 }finally{if(old===undefined)delete process.env.IKANT_FOCUS_MODE;else process.env.IKANT_FOCUS_MODE=old;}
});
test('Utility candidate: exact legacy study remains an unchanged comparator',async()=>{
 const {evaluateCognitiveUtilityStudy}=await import('../scripts/cognitive-utility-study.mjs');
 const f=setup('Service atlas is available','Explain Service atlas is available');
 const x=evaluateCognitiveUtilityStudy(f.input,{focusClaimId:f.focusClaimId});
 assert.equal(x.candidate_mode,f.prior.counterfactual_gate_mode??'NOT_ADMITTED');
 assert.equal(x.reason,'LEGACY_STUDY_UNCHANGED');
});
