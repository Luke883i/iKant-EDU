import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {evaluateCompleteCognition} from '../scripts/complete-cognition-evaluation.mjs';
const {loadCompletion,protocolDigest,verifyCompletionContract,evaluateReportedCRI}=await import(process.env.IKANT_CRI_TEST_MODULE??'../scripts/recurrent-integral-completion.mjs');
const sha=x=>createHash('sha256').update(x).digest('hex');
const HEAD='a'.repeat(40);
function fixture(){
 const p=loadCompletion().protocol,model='fixture-only-provider',resource_profile_sha256=sha('fixture resources');
 const strata=Object.keys(p.strata),rows=Array.from({length:400},(_,i)=>{
  const task_sha256=sha('fixture-task-'+i),initial_state_sha256=sha('fixture-state-'+i);
  const arms=Object.fromEntries(['PR84_FROZEN','COMPLETE','ADAPTIVE'].map(name=>{
   const answer='Synthetic answer '+i+' '+name,answer_sha256=sha(answer);
   return [name,{model,resource_profile_sha256,task_sha256,initial_state_sha256,answer,answer_sha256,
    ratings:['rater-a','rater-b'].map(rater=>({rater,answer_sha256,utility:3,reason:'Synthetic diagnostic fixture, not independent annotation.',excerpt:'Synthetic answer'})),
    confidence:.95,correct:true,critical_failure:false,input_tokens:name==='ADAPTIVE'?75:100,output_tokens:20,calls:1,latency_ms:10}];
  }));
  const trace=name=>({mode:name,observer:name==='COMPLETE'||i%100>=40,mandatory:[],answer_sha256:arms[name].answer_sha256,receipt_sha256:sha('fixture receipt '+name+' '+i)});
  return {id:'root-'+i,stratum:strata[Math.floor(i/100)],critical:i<300,task_sha256,initial_state_sha256,arms,
   contraction:{task_sha256,initial_state_sha256,COMPLETE:trace('COMPLETE'),ADAPTIVE:trace('ADAPTIVE')}};
 });
 return {schema:'ikant-complete-cognition-comparison/1',source_head:HEAD,model,resource_profile_sha256,design:{margin:.10,unit:'INDEPENDENT_ROOT_REPORTED',blind_review:true,heldout:true,protocol_sha256:protocolDigest(p)},rows};
}
const evaluate=r=>evaluateReportedCRI(r,{expectedHead:HEAD});
const lower=(root,arm,n)=>root.arms[arm].ratings.forEach(r=>r.utility=n);
test('CRI lattice retains 12 families, 33 inherited obligations and 56 directed relations',()=>{
 const r=verifyCompletionContract();
 assert.equal(r.families,12);assert.equal(r.inherited,33);assert.equal(r.relations,56);assert.equal(r.proposed,20);assert.equal(r.triangle,6);
 assert.equal(r.remaining_proposed.length,14);assert.equal(r.unqualified,36);assert.equal(r.open_families.length,12);assert.equal(r.global_acceptance,false);
});
test('CRI rejects forged global acceptance',()=>{
 const c=loadCompletion();c.global_acceptance=true;assert.throws(()=>verifyCompletionContract(c),/AUTHORITY/);
});
test('CRI rejects wrong inherited mapping',()=>{
 const c=loadCompletion();c.crosswalk.PR85['T.REVISION']=['K'];assert.throws(()=>verifyCompletionContract(c),/CROSSWALK/);
});
test('CRI rejects unqualified relation admission',()=>{
 const c=loadCompletion();c.relation_scope.remaining_proposed_status='PASS';assert.throws(()=>verifyCompletionContract(c),/RELATION_STATUS/);
});
test('CRI diagnostic pass never grants authority or independent utility',()=>{
 const r=evaluate(fixture());assert.ok(Object.values(r.gates).every(Boolean));assert.equal(r.active.roots,160);
 assert.equal(r.status,'REPORTED_DIAGNOSTIC_GATES_MET_REQUIRES_INDEPENDENT_REVIEW');
 assert.equal(r.external,'BLOCKED_EXTERNAL');assert.equal(r.global_acceptance,false);assert.equal(r.authority,0);
 assert.equal(r.independent_emergence,'NOT_ATTESTED');assert.equal(r.end_to_end_cost,'NOT_ATTESTED');
});
test('CRI rejects concentrated stratum loss hidden by pooled noninferiority',()=>{
 const f=fixture();for(let i=40;i<48;i++)lower(f.rows[i],'ADAPTIVE',1);
 const historical=evaluateCompleteCognition(f);
 assert.equal(historical.status,'REPORTED_NONINFERIOR_CANDIDATE_REQUIRES_REVIEW');
 const r=evaluate(f);assert.equal(r.gates.whole,true);assert.equal(r.gates.active,true);
 assert.equal(r.gates.strata,false);assert.equal(r.strata.KNOWLEDGE.noninferiority,false);
 assert.equal(r.status,'REPORTED_DIAGNOSTIC_GATES_FAILED');
});
test('CRI active subset cannot be empty',()=>{
 const f=fixture();for(const r of f.rows)r.contraction.ADAPTIVE.observer=true;
 const x=evaluate(f);assert.equal(x.gates.whole,true);assert.equal(x.active.roots,0);assert.equal(x.gates.active,false);
});
test('CRI active subset loss is not diluted by untouched cases',()=>{
 const f=fixture();
 for(let j=0;j<4;j++)for(let i=0;i<2;i++)lower(f.rows[j*100+i],'ADAPTIVE',1);
 const x=evaluate(f);assert.equal(x.gates.whole,true);assert.equal(x.gates.active,false);
});
test('CRI calibration is conjunctive',()=>{
 const f=fixture();for(const r of f.rows)r.arms.ADAPTIVE.confidence=0;
 const x=evaluate(f);assert.equal(x.gates.whole,true);assert.equal(x.gates.calibration,false);assert.equal(x.status,'REPORTED_DIAGNOSTIC_GATES_FAILED');
});
test('CRI cost is conjunctive',()=>{
 const f=fixture();for(const r of f.rows)r.arms.ADAPTIVE.latency_ms=25;
 const x=evaluate(f);assert.equal(x.gates.whole,true);assert.equal(x.gates.reported_cost,false);assert.equal(x.status,'REPORTED_DIAGNOSTIC_GATES_FAILED');
});
test('CRI trace is bound to the task, state, answer and duties',()=>{
 const f=fixture();f.rows[0].contraction.initial_state_sha256=sha('forged');
 assert.throws(()=>evaluate(f),/TRACE_BINDING/);
 const g=fixture();g.rows[0].contraction.ADAPTIVE.answer_sha256=sha('forged');assert.throws(()=>evaluate(g),/TRACE_ARM_BINDING/);
 const h=fixture();h.rows[0].contraction.ADAPTIVE.mandatory=['FRESH_SOURCE'];assert.throws(()=>evaluate(h),/TRACE_DUTIES/);
});
test('CRI report epoch is bound and protocol cannot be changed after scores',()=>{
 const f=fixture();f.source_head='b'.repeat(40);assert.throws(()=>evaluate(f),/REPORT_HEAD/);
 const g=fixture();g.design.protocol_sha256=sha('different');assert.throws(()=>evaluate(g),/PROTOCOL_BINDING/);
});
test('CRI missing or underpowered declared stratum blocks diagnostics',()=>{
 const f=fixture();f.rows=f.rows.slice(0,300);const x=evaluate(f);assert.equal(x.gates.strata,false);assert.equal(x.strata.SOCIAL_PERCEPTION.roots,0);
 const g=fixture();g.rows[0].stratum='OUTSIDE';assert.throws(()=>evaluate(g),/UNDECLARED_STRATUM/);
});
