import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {bootstrapPaired,verifyExperiment,qualifyCausalGain} from '../scripts/v5-causal-qualification.mjs';
const sha=s=>createHash('sha256').update(s).digest('hex');
const arms=['ALL_ON','A_OFF','B_OFF','BOTH_OFF'];
function makeReport(n=30){
 const rows=Array.from({length:n},(_,i)=>{
  const scores={ALL_ON:1,A_OFF:0,B_OFF:0,BOTH_OFF:0},conditions={};
  for(const arm of arms){
   const answer=arm+' realistic answer to scenario '+i;
   conditions[arm]={answer,answer_sha256:sha(answer),valid:true,proxy:scores[arm],
     mode:arm,provider_calls:0,input_state_sha256:'a'.repeat(64)};
  }
  return {id:'scenario-'+i,axes:['social','planning'],conditions,interaction:1,receipt_valid:true};
 });
 return {schema:'ikant-v5-factorial-evidence/1',evaluation:'SAME_STATE_SAME_PROVIDER_2X2',
  case_count:n,axes:['social','planning'],rows,emergent_function:'NOT_ATTESTED',
  independent_semantic_benefit:'NOT_ATTESTED',all_receipts_valid:true,observed_mean_interaction:1};
}
test('V5 causal: synthetic proxy interaction never self-certifies real benefit',()=>{
 const report=makeReport();
 const verified=verifyExperiment(report);
 assert.equal(verified.cases,30);
 assert.equal(qualifyCausalGain({experiment:report}).status,'NOT_ATTESTED');
});
test('V5 causal: tampering a receipt, intervention, score or state is detected',()=>{
 const m=makeReport(2);
 const mutate=fn=>{const x=structuredClone(m);fn(x);return x;};
 assert.throws(()=>verifyExperiment(mutate(x=>x.rows[0].conditions.A_OFF.answer='forged')),/BAD_RECEIPT/);
 assert.throws(()=>verifyExperiment(mutate(x=>x.rows[0].interaction=0)),/INTERACTION_MISMATCH/);
 assert.throws(()=>verifyExperiment(mutate(x=>x.rows[0].conditions.B_OFF.input_state_sha256='b'.repeat(64))),/DIFFERENT_INITIAL_STATES/);
 assert.throws(()=>verifyExperiment(mutate(x=>delete x.rows[0].conditions.BOTH_OFF)),/MISSING_ARM/);
 assert.throws(()=>verifyExperiment(mutate(x=>x.rows[1].id=x.rows[0].id)),/DUPLICATE/);
 assert.throws(()=>verifyExperiment(mutate(x=>delete x.rows[0].conditions.ALL_ON.input_state_sha256)),/BAD_RECEIPT/);
 assert.throws(()=>verifyExperiment(mutate(x=>delete x.rows[0].conditions.ALL_ON.provider_calls)),/BAD_RECEIPT/);
 assert.throws(()=>verifyExperiment(mutate(x=>x.emergent_function='PROVED')),/SCHEMA_OR_AUTHORITY/);
});
test('V5 causal: case-cluster bootstrap rather than repeated question strings',()=>{
 const data=Array.from({length:30},(_,i)=>({id:'q'+i,gain:.25,interaction:.1}));
 const stats=bootstrapPaired(data);
 assert.equal(stats.unit,'INDEPENDENT_SCENARIO_NOT_REPHRASING');
 assert.ok(stats.gain.ci95[0]>.2);
 assert.ok(stats.interaction.ci95[0]>.09);
 const fake=[...data,data[0]];
 assert.throws(()=>bootstrapPaired(fake),/BOOTSTRAP_DESIGN/);
});
test('V5 causal: even constructed perfect scores do not produce a global PASS',()=>{
 const report=makeReport();
 const armsScores=report.rows.map(x=>({id:x.id,scores:Object.fromEntries(arms.map(arm=>{
  const c=x.conditions[arm];
  return [arm,{answer_sha256:c.answer_sha256,utility:arm==='ALL_ON'?4:0,
    reason:'Rubrica verificata solo nel laboratorio sintetico.',evidence_excerpt:'realistic answer'}];
 }))}));
 const lacking=qualifyCausalGain({experiment:report,reviewedArms:armsScores});
 assert.equal(lacking.status,'NOT_ATTESTED');
 const stronger=qualifyCausalGain({experiment:report,reviewedArms:armsScores,
   negativeControl:{status:'PASS',intervention_effect_zero:true},
   holdoutEvidence:{independent_case_count:100,hidden_before_evaluation:true,
    external_reviewer:true,same_provider_pinned:true}});
 assert.equal(stronger.status,'CANDIDATE_REQUIRES_HUMAN_REVIEW');
 assert.equal(stronger.product_acceptance,'BLOCKED_EXTERNAL');
});
test('V5 causal: forged scores or evidence excerpts are refused',()=>{
 const report=makeReport(2);
 const bad=[{id:'scenario-0',scores:Object.fromEntries(arms.map(a=>[a,{
   answer_sha256:'0'.repeat(64),utility:4,reason:'I reviewed everything carefully.',evidence_excerpt:'foo'}]))}];
 assert.throws(()=>qualifyCausalGain({experiment:report,reviewedArms:bad}),/FORGED_OR_UNSUPPORTED/);
});
