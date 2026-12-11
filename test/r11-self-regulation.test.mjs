import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {initialState,cognitiveTurn,verifyLocalTurnReceipt,addEvidence,
  deriveSelfRegulation,verifySelfRegulation,validateState} from '../src/core.mjs';
const now='2026-11-26T12:00:00.000Z';
const principal='r11';const session='test';
const base=()=>initialState(principal,session);
const run=(text,state=base(),rest={})=>cognitiveTurn({text,state,principal,session,now,...rest});
const turnValid=(q,x)=>verifyLocalTurnReceipt({state:x.state,result:x.result,text:q,principal,session});
const withClaim=(source='a',relation='SUPPORT',state=base())=>
  addEvidence(state,{claimId:'claim-one',statement:'La regola e corretta',sourceId:source,sourceType:'document',relation},principal,session).state;
const contested=()=>withClaim('b','CONTRADICT',withClaim());

test('R11 no unmet obligation -> no forced cognitive complexity',async()=>{
 const q='Come funzionano i giorni della settimana?'; const x=await run(q);
 assert.deepEqual(x.result.self_regulation.complexity.obligations,[]);
 assert.deepEqual(x.result.self_regulation.complexity.selected_controls,[]);
 assert.equal(x.result.self_regulation.complexity.policy_cost,0);
 assert.equal(x.result.self_regulation.complexity.search_candidates,128);
 assert.equal(turnValid(q,x),true);
});
test('R11 records source-attributed conflict, not external truth',async()=>{
 const q='Controlla questo fatto.';const original=contested();const snapshot=structuredClone(original);
 const x=await run(q,original);const r=x.result.self_regulation;
 assert.equal(r.recognition.status,'ATTRIBUTED_CONFLICTS_PRESENT');
 assert.equal(r.recognition.count,1);
 assert.equal(r.recognition.items[0].both_sides_present,true);
 assert.equal(r.recognition.items[0].claim_ref_sha256,createHash('sha256').update('claim-one').digest('hex'));
 assert.equal(r.correction.auto_retraction_performed,false);
 assert.equal(r.correction.semantic_error_corrected_attested,false);
 assert.equal(r.world_truth_attested,false);
 assert.equal(x.result.plan.mode,'VERIFY');
 assert.equal(turnValid(q,x),true);assert.deepEqual(original,snapshot);
});
test('R11 attributed correction request changes control but not claim truth',async()=>{
 const q='Spiega i passaggi.';const first=await run(q);
 const second=await run('La risposta precedente conteneva un errore.',first.state,
   {feedback:{correct:false,turn:1}});
 const r=second.result.self_regulation;
 assert.equal(second.result.feedback_binding.source,'CALLER_ATTRIBUTED_NOT_WORLD_VERIFIED');
 assert.equal(r.correction.caller_feedback_attributed,true);
 assert.equal(r.correction.error_recheck_requested,true);
 assert.equal(r.correction.status,'PENDING_INDEPENDENT_VERIFICATION');
 assert.equal(r.correction.semantic_error_corrected_attested,false);
 assert.equal(turnValid('La risposta precedente conteneva un errore.',second),true);
});
test('R11 joint conflict plus feedback activates one central reconciliation policy',async()=>{
 const q='Che criterio usare con queste fonti?';const first=await run(q,contested());
 const second=await run('Verifica la conclusione precedente.',first.state,{feedback:{correct:false,turn:1}});
 const r=second.result.self_regulation;
 assert.equal(r.interaction.joint_reconciliation_required,true);
 assert.match(second.result.answer,/fonti attribuite sono in conflitto/i);
 assert.match(second.result.answer,/segnalata come errata/i);
 assert.equal(r.interaction.independently_verified_cognitive_emergence,false);
 assert.ok(r.complexity.selected_controls.includes('EVIDENCE_AUDIT'));
 assert.ok(r.complexity.selected_controls.includes('ERROR_RECHECK'));
 assert.equal(r.complexity.individually_necessary,true);
 assert.equal(turnValid('Verifica la conclusione precedente.',second),true);
});
test('R11 genuine retraction changes recorded conflicts; preserves original state',async()=>{
 const a=contested();const b=withClaim('b','RETRACT',a);
 assert.equal(a.claims['claim-one'].status,'CONTESTED');
 assert.equal(b.claims['claim-one'].status,'SUPPORTED_SOURCE_ATTRIBUTED');
 const q='Controlla questo fatto.';const x=await run(q,b);
 assert.equal(x.result.self_regulation.recognition.count,0);
 assert.equal(x.result.self_regulation.correction.auto_retraction_performed,false);
 assert.equal(turnValid(q,x),true);
});
test('R11 contradictory claims from same source do not imply independent corroboration',async()=>{
 let s=withClaim();s=withClaim('a','CONTRADICT',s);
 const q='Verifica il fatto';const x=await run(q,s);
 assert.equal(x.result.self_regulation.recognition.count,1);
 assert.equal(x.result.self_regulation.recognition.items[0].evidence_class,'ATTRIBUTED_SOURCES_NOT_WORLD_VERIFIED');
 assert.equal(x.result.self_regulation.world_truth_attested,false);
});
test('R11 actual provider sees sparse consumer and no private stored claim text',async()=>{
 let prompt;
 const q='Devo prendere una decisione per il team e la famiglia?';
 const x=await run(q,contested(),{provider:async p=>{prompt=p;return 'Le alternative richiedono verifica indipendente e confronto dei criteri.';}});
 assert.equal(prompt.self_regulation.schema,'ikant-edu-regulation-consumer/1');
 assert.ok(prompt.self_regulation.checks.length>0);
 assert.equal(prompt.self_regulation.external_truth_attested,false);
 assert.equal(prompt.self_regulation.material_action_authorized,false);
 assert.equal(prompt.context.length,0);
 assert.equal(x.result.provider_executed,true);
 assert.equal(turnValid(q,x),true);
});
// Exercise the original lexical contract in its own profile, irrespective of
// the outer test runner's profile. Restore the environment even on failure.
async function withProfile(mode,fn){
 const prior=process.env.IKANT_COGNITION_MODE;
 try{process.env.IKANT_COGNITION_MODE=mode;return await fn();}
 finally{if(prior===undefined)delete process.env.IKANT_COGNITION_MODE;else process.env.IKANT_COGNITION_MODE=prior;}
}
test('R11 repairs remain only lexical, with no world-truth promotion',()=>withProfile('LEGACY',async()=>{
 const q='Spiega il criterio per valutare le alternative.';let calls=0;
 const provider=async()=>++calls===1?'Affronto la richiesta: spiegazione.':'Il criterio esplicito confronta alternative, rischi e prove disponibili.';
 const x=await run(q,base(),{provider,allowReflectiveRepair:true});
 assert.equal(calls,2);
 assert.equal(x.result.response_observation.repair_adopted,true);
 assert.equal(x.result.self_regulation.correction.answer_revised,true);
 assert.equal(x.result.self_regulation.correction.status,'LEXICAL_REVISION_ONLY');
 assert.equal(x.result.self_regulation.correction.semantic_error_corrected_attested,false);
 assert.equal(turnValid(q,x),true);
}));
for(const mode of ['COMPLETE','ADAPTIVE'])test('R11 '+mode+' repairs require a bounded oracle, not lexical warnings',()=>withProfile(mode,async()=>{
 const q='Spiega il criterio per valutare le alternative.';let calls=0;
 const first='Affronto la richiesta: spiegazione.';
 const x=await run(q,base(),{provider:async()=>{calls++;return first;},allowReflectiveRepair:true});
 assert.equal(calls,1);assert.equal(x.result.answer,first);
 assert.ok(x.result.response_observation.risks.includes('PROMPT_ECHO'));
 assert.equal(x.result.response_observation.repair_adopted,false);
 assert.equal(x.result.response_observation.repair_admission,'NOT_ATTEMPTED');
 assert.equal(x.result.self_regulation.correction.semantic_error_corrected_attested,false);
 assert.equal(turnValid(q,x),true);
 const arithmetic='Quanto fa 31 + 33?';calls=0;
 const repaired=await run(arithmetic,base(),{provider:async()=>++calls===1?'65':'64',allowReflectiveRepair:true});
 assert.equal(calls,2);assert.equal(repaired.result.answer,'64');
 assert.equal(repaired.result.response_observation.repair_adopted,true);
 assert.equal(repaired.result.response_observation.repair_admission,'BOUNDED_ADDITION_ORACLE');
 assert.equal(repaired.result.self_regulation.correction.status,'BOUNDED_ORACLE_REVISION');
 assert.equal(repaired.result.self_regulation.correction.semantic_error_corrected_attested,false);
 assert.equal(turnValid(arithmetic,repaired),true);
 calls=0;
 const denied=await run(arithmetic,base(),{provider:async()=>++calls===1?'65':'64',allowReflectiveRepair:false});
 assert.equal(calls,1);assert.equal(denied.result.answer,'65');
 assert.equal(denied.result.response_observation.repair_adopted,false);
 assert.equal(turnValid(arithmetic,denied),true);
}));
test('R11 fail-closed: edited self-regulation, forged receipt, false external truth',async()=>{
 const q='Verifica questo fatto.';const x=await run(q,contested());
 for(const mutate of [
  y=>y.result.self_regulation.recognition.count=0,
  y=>y.result.self_regulation.complexity.selected_controls=[],
  y=>y.result.self_regulation.interaction.independently_verified_cognitive_emergence=true,
  y=>y.result.receipt.self_regulation_sha256='0'.repeat(64),
  y=>y.result.self_regulation.world_truth_attested=true,
 ]){
   const forged=structuredClone(x);mutate(forged);
   assert.equal(turnValid(q,forged),false);
 }
 assert.equal(verifySelfRegulation({state:x.state,integration:x.result.integration,intent:x.result.intent,
   feedbackBinding:x.result.feedback_binding,responseObservation:x.result.response_observation,
   regulation:x.result.self_regulation}),true);
});
test('R11 request ID and session scope remain owned by original core',async()=>{
 const q='Fai una valutazione senza eseguire azioni.';const x=await run(q,base(),{requestId:'req-1'});
 await assert.rejects(()=>run(q,x.state,{requestId:'req-1'}),/REQUEST_ID_ALREADY_USED/);
 assert.throws(()=>validateState(x.state,principal,'other'),/scope mismatch/);
 assert.equal(x.result.permissions.material_action,false);
 assert.equal(x.result.self_regulation.authority,0);
 assert.equal(x.result.self_regulation.new_writer,false);
});
test('R11 no arbitrary identity archetypes on human identity question',async()=>{
 const q='Quali sono le domande aperte sulla identita umana?';const x=await run(q);
 assert.equal(x.result.self_regulation.phenomenology,'UNKNOWN');
 assert.equal(x.result.self_regulation.correction.semantic_error_corrected_attested,false);
 assert.equal(x.result.self_regulation.interaction.independently_verified_cognitive_emergence,false);
});

test('R11 provider gets no regulation block when no policy obligation exists',async()=>{
 let prompt;
 const q='Come funzionano i giorni della settimana?';
 const x=await run(q,base(),{provider:async p=>{prompt=p;return 'I giorni della settimana sono sette.';}});
 assert.equal(prompt.self_regulation,null);
 assert.equal(x.result.self_regulation.complexity.policy_cost,0);
 assert.equal(turnValid(q,x),true);
});
test('R11 a one-sided contradicting source is not a fictional two-sided dispute',async()=>{
 const onlyContradiction=withClaim('b','CONTRADICT');
 const q='Verifica l evidenza contraria'; const x=await run(q,onlyContradiction);
 assert.equal(x.result.self_regulation.recognition.count,1);
 assert.equal(x.result.self_regulation.recognition.items[0].both_sides_present,false);
 assert.equal(x.result.self_regulation.correction.semantic_error_corrected_attested,false);
});
test('R11 combined control is cheaper than separate evidence and deliberation checks',async()=>{
 const q='Devo decidere tra team e famiglia e verificare le prove in conflitto?';
 const x=await run(q,contested());
 const r=x.result.self_regulation;
 assert.ok(r.complexity.obligations.includes('CONFLICT_RESOLUTION'));
 assert.ok(r.complexity.obligations.includes('MULTI_STAKEHOLDER_IMPACT'));
 assert.deepEqual(r.complexity.selected_controls,['CRITICAL_REVIEW']);
 assert.equal(r.complexity.policy_cost,3);
});

test('R11 rejects swapped claim statuses even when aggregate contested count stays unchanged',async()=>{
 let state=contested();
 state=addEvidence(state,{claimId:'claim-two',statement:'Un secondo fatto',sourceId:'s3',relation:'SUPPORT'},principal,session).state;
 const tampered=structuredClone(state);
 tampered.claims['claim-one'].status='SUPPORTED_SOURCE_ATTRIBUTED';
 tampered.claims['claim-two'].status='CONTESTED';
 // Aggregate number of CONTESTED statuses is unchanged. A global count oracle
 // alone would miss this forged per-claim contradiction status.
 assert.equal(Object.values(tampered.claims).filter(c=>c.status==='CONTESTED').length,1);
 assert.equal(validateState(tampered,principal,session),true);
 await assert.rejects(()=>run('Verifica la contraddizione',tampered),/REGULATION_CLAIM_STATUS_MISMATCH/);
});

test('R11 factored exact minimum cover matches an exhaustive reference over every obligation subset',async()=>{
 const {readFileSync,writeFileSync,unlinkSync}=await import('node:fs');const {fileURLToPath,pathToFileURL}=await import('node:url');const {join,dirname}=await import('node:path');
 const dir=dirname(fileURLToPath(new URL('../src/core.mjs',import.meta.url))),path=join(dir,'.cover-test-'+process.pid+'.mjs');
 const src=readFileSync(join(dir,'core.mjs'),'utf8');writeFileSync(path,src+'\nexport {minimalCover};\n',{flag:'wx'});
 try{
 const {minimalCover}=await import(pathToFileURL(path).href);
 const controls=[['EVIDENCE_AUDIT',2,[0,1,9,11]],['ERROR_RECHECK',2,[2,3]],['DELIBERATION',2,[7,8]],['AUTHORITY_BOUNDARY',1,[10]],['CONTEXT_BOUNDARY',1,[4,5,6]],['IDENTITY_BOUNDARY',1,[12]],['CRITICAL_REVIEW',3,[0,1,9,7,8]]];
 const names=['CONFLICT_RESOLUTION','FRESH_SOURCE','RECHECK_AFTER_REPORTED_ERROR','PROCEDURAL_POLICY_RECHECK','SENSOR_SEMANTICS_NOT_VERIFIED','MISSING_MEDIA_INPUT','MISSING_RECALL_CONTEXT','MULTI_STAKEHOLDER_IMPACT','LONG_HORIZON_CHECKPOINT_APPROVAL','DECISION_CRITERIA_AND_EVIDENCE','EXPLICIT_AUTHORIZATION_FOR_MATERIAL_ACTION','INDEPENDENT_ORACLE_MISSING','IDENTITY_SCOPE'];
 const masks=Array.from({length:128},(_,m)=>{const a=controls.filter((_,i)=>m&(1<<i));return {controls:a.map(x=>x[0]),cost:a.reduce((n,x)=>n+x[1],0),coverage:a.reduce((n,x)=>n|x[2].reduce((r,i)=>r|(1<<i),0),0),key:a.map(x=>x[0]).sort().join('|')};}).sort((a,b)=>a.cost-b.cost||a.controls.length-b.controls.length||(a.key<b.key?-1:a.key>b.key?1:0));
 for(let m=0;m<8192;m++){const expected=masks.find(x=>(x.coverage&m)===m),actual=minimalCover(names.filter((_,i)=>m&(1<<i)));assert.deepEqual(actual.controls,expected.controls);assert.equal(actual.cost,expected.cost);assert.equal(actual.individually_necessary,true);}
 assert.throws(()=>minimalCover(['UNKNOWN']),/UNSUPPORTED_REGULATION_OBLIGATION/);assert.throws(()=>minimalCover([names[0],names[0]]),/UNSUPPORTED_REGULATION_OBLIGATION/);
 }finally{unlinkSync(path);}
});
