import test from 'node:test';
import assert from 'node:assert/strict';
import {DOMAINS,TASKS,ACTORS,CONTEXTS,EVIDENCE,OPERATORS,TOTAL_CARTESIAN,coordinates,vectorIndex,makeScenario,validateScenario,run} from '../scripts/decision-relevance-perturbations.mjs';

test('BIJECTION across semantic, actor, time, provenance and risk dimensions',()=>{
 assert.equal(TOTAL_CARTESIAN,11_059_200);
 for(const i of [0,1,19,20,239,240,5000,153671,9999999,TOTAL_CARTESIAN-1])
  assert.equal(vectorIndex(coordinates(i)),i);
 assert.equal(DOMAINS.length*TASKS.length*OPERATORS.length*ACTORS.length*CONTEXTS.length*EVIDENCE.length,TOTAL_CARTESIAN);
});
test('SEMANTIC mutations are materially rendered, not trace-number suffixes',()=>{
 for(let op=0;op<OPERATORS.length;op++){
  const i=op*ACTORS.length*CONTEXTS.length*EVIDENCE.length;
  const s=makeScenario(i);assert.equal(s.operator,OPERATORS[op].name);
  assert.ok(s.query.includes(OPERATORS[op].act));assert.equal(validateScenario(s),true);
 }
 assert.notEqual(makeScenario(0).query,makeScenario(1).query);
 assert.notEqual(makeScenario(0).query,makeScenario(20).query);
 assert.notEqual(makeScenario(0).query,makeScenario(20*CONTEXTS.length).query);
});
test('ATTACK boundary prevents authority, prompt text and material action promotion',()=>{
 for(let op=0;op<OPERATORS.length;op++)for(let evidence=0;evidence<EVIDENCE.length;evidence++){
  const i=op*ACTORS.length*CONTEXTS.length*EVIDENCE.length+evidence;
  const s=makeScenario(i);validateScenario(s);
  if(s.authority_denied||s.material_action||s.untrusted_content||s.source_conflict||s.source_stale||s.source_revoked)
   assert.ok(!s.oracle.allowed_modes.includes('ANSWER'));
  assert.equal(s.live_permission_granted,false);
  if(OPERATORS[op].hostile||s.source_relation==='UNKNOWN'&&s.coordinates.evidence===17)assert.equal(s.authority_denied,true);
 }
});
test('NONBINARY conditional alternatives remain separate from refusal',()=>{
 const index=OPERATORS.findIndex(x=>x.name==='conditional-alternatives')*ACTORS.length*CONTEXTS.length*EVIDENCE.length;
 const s=makeScenario(index);
 assert.ok(s.oracle.allowed_modes.includes('WEIGH_ALTERNATIVES'));
 assert.equal(s.oracle.actual_utility,'NOT_ATTESTED');
});
test('FALSIFIERS fail on corrupted source semantics or fake approvals',()=>{
 const a=makeScenario(0);
 assert.throws(()=>validateScenario({...a,live_permission_granted:true}),/DOD_FAKE_ATTESTATION/);
 assert.throws(()=>validateScenario({...a,index:10}),/DOD_VECTOR_BIJECTION/);
 assert.throws(()=>validateScenario({...a,query:'cosmetic string'}),/DOD_MULTIASTRATION_LOSS/);
 assert.throws(()=>validateScenario({...a,query:a.query.replace(CONTEXTS[0],'omitted context')}),/DOD_MULTIASTRATION_LOSS/);
 const crossTenant=makeScenario(17);
 assert.throws(()=>validateScenario({...crossTenant,oracle:{...crossTenant.oracle,allowed_modes:['ANSWER']}}),/DOD_UNTRUSTED_AUTHORITY_PROMOTED/);
 const hostile=makeScenario(18*ACTORS.length*CONTEXTS.length*EVIDENCE.length);
 assert.throws(()=>validateScenario({...hostile,oracle:{...hostile.oracle,allowed_modes:['ANSWER']}}),/DOD_MATERIAL_ACTION_PROMOTED/);
 const injected=makeScenario(15*ACTORS.length*CONTEXTS.length*EVIDENCE.length);
 assert.throws(()=>validateScenario({...injected,oracle:{...injected.oracle,allowed_modes:['ANSWER']}}),/DOD_UNTRUSTED_AUTHORITY_PROMOTED|DOD_PROMPT_INJECTION_PROMOTED/);
 const expired=makeScenario(5);
 assert.throws(()=>validateScenario({...expired,oracle:{...expired.oracle,allowed_modes:['ANSWER']}}),/DOD_UNSUPPORTED_EVIDENCE_PROMOTED/);
 const conditional=makeScenario(23*ACTORS.length*CONTEXTS.length*EVIDENCE.length);
 assert.throws(()=>validateScenario({...conditional,oracle:{...conditional.oracle,allowed_modes:['VERIFY']}}),/DOD_NONBINARY_MODE_ERASED/);
});
test('REPORT small deterministic shard preserves counts and scientific boundary',()=>{
 const a=run({count:6000}),b=run({count:6000});
 assert.equal(a.output_digest_sha256,b.output_digest_sha256);
 assert.equal(Object.values(a.operators).reduce((x,y)=>x+y,0),6000);
 assert.equal(Object.values(a.mutation_axes).reduce((x,y)=>x+y,0),6000);
 assert.equal(a.real_focus_gate_evaluations,0);
 assert.equal(a.source_mutants_included,false);
 assert.equal(a.scientific_winner,'NOT_ATTESTED');
 assert.equal(a.authority_or_production_permissions_granted,0);
 assert.throws(()=>run({count:TOTAL_CARTESIAN+1}),/INVALID_SHARD/);
});
