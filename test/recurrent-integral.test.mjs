import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {evaluateCompleteCognition} from '../scripts/complete-cognition-evaluation.mjs';
const sha=s=>createHash('sha256').update(s).digest('hex');
function fixture(loss=true){
 const source_head='a'.repeat(40),model='fixture-provider',resource_profile_sha256=sha('same resources');
 return {schema:'ikant-complete-cognition-comparison/1',source_head,model,resource_profile_sha256,
  design:{margin:.10,unit:'INDEPENDENT_ROOT_REPORTED',blind_review:true,heldout:true},
  rows:Array.from({length:400},(_,i)=>{
   const task_sha256=sha('fixture task '+i),initial_state_sha256=sha('state '+i),answer='Fixture answer '+i,answer_sha256=sha(answer);
   const arm=name=>{
    const utility=3-Number(loss&&name!=='PR84_FROZEN'&&i<24)-Number(loss&&name==='ADAPTIVE'&&i>=24&&i<48);
    return {model,resource_profile_sha256,task_sha256,initial_state_sha256,answer,answer_sha256,
     ratings:['a1','a2'].map(rater=>({rater,answer_sha256,utility,reason:'Synthetic evaluator fixture only.',excerpt:'Fixture answer'})),
     confidence:.75,correct:true,critical_failure:false,input_tokens:name==='ADAPTIVE'?75:100,output_tokens:20,calls:1,latency_ms:10};
   };
   return {id:'root'+i,task_sha256,initial_state_sha256,stratum:i%2?'TECHNICAL':'GENERAL',critical:i<300,arms:Object.fromEntries(['PR84_FROZEN','COMPLETE','ADAPTIVE'].map(name=>[name,arm(name)]))};
  })};
}
test('Evaluator: two noninferior steps do not imply direct noninferiority',()=>{
 const x=evaluateCompleteCognition(fixture());
 assert.equal(x.paired.COMPLETE.noninferiority_reported,true);
 assert.equal(x.paired.ADAPTIVE.noninferiority_reported,true);
 assert.deepEqual(x.paired.ADAPTIVE_VS_PR84.paired_gain.ci95,[-.1525,-.0875]);
 assert.equal(x.paired.ADAPTIVE_VS_PR84.noninferiority_reported,false);
 assert.equal(x.status,'FAILED_THRESHOLD');
 assert.equal(x.external_admission,'BLOCKED_EXTERNAL');
});
test('Evaluator: equal reported scores still pass all three comparisons without authority',()=>{
 const x=evaluateCompleteCognition(fixture(false));
 assert.equal(x.paired.ADAPTIVE_VS_PR84.noninferiority_reported,true);
 assert.equal(x.status,'REPORTED_NONINFERIOR_CANDIDATE_REQUIRES_REVIEW');
 assert.equal(x.authority,0);assert.equal(x.external_admission,'BLOCKED_EXTERNAL');
});
test('Native recurrence: attributed dialogue changes the central conclusion and revocation removes support',async()=>{
 const {cognitiveTurn,verifyLocalTurnReceipt,retractSourceFamily}=await import('../src/core.mjs');
 const keys=['IKANT_COGNITION_MODE','IKANT_COMPOSITION_MODE','IKANT_DIALOGUE_KNOWLEDGE_MODE','IKANT_FOCUS_MODE'];
 const old=keys.map(k=>process.env[k]);
 ['COMPLETE','ON','ON','SHADOW'].forEach((v,i)=>process.env[keys[i]]=v);
 const now='2026-12-01T12:00:00.000Z';
 const first='Within model lab, service relies on supplier.',second='Within model lab, supplier relies on cloud.';
 const query='Following dependencies in model lab, does service rely on cloud?';
 async function turn(state,text,remember=false){
  const x=await cognitiveTurn({state,text,now,remember});
  assert.equal(verifyLocalTurnReceipt({...x,text}),true);
  assert.equal(x.result.permissions.material_action,false);
  assert.equal(x.result.receipt.external_truth,'NOT_ATTESTED');
  return x;
 }
 try{
  const a=await turn(null,first,true),b=await turn(a.state,second,true);
  const complete=await turn(b.state,query),incomplete=await turn(a.state,query);
  assert.equal(complete.result.integration.epistemic_projection.status,'DERIVED');
  assert.equal(incomplete.result.integration.epistemic_projection.status,'UNKNOWN');
  assert.equal(incomplete.result.plan.mode,'VERIFY');
  assert.notEqual(complete.result.answer,incomplete.result.answer);
  const revoked=retractSourceFamily(complete.state,{sourceFingerprint:sha(second)},'local','default').state;
  const after=await turn(revoked,query);
  assert.equal(after.result.integration.epistemic_projection.status,'UNKNOWN');
  assert.equal(after.result.plan.mode,'VERIFY');
  const withheld=await turn(a.state,second,false),noConsent=await turn(withheld.state,query);
  assert.equal(noConsent.result.integration.epistemic_projection.status,'UNKNOWN');
 }finally{keys.forEach((k,i)=>old[i]===undefined?delete process.env[k]:process.env[k]=old[i]);}
});
