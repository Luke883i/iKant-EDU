// Read-only scoped equivalence baseline. No runtime selector or authority.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {writeFileSync} from 'node:fs';
import {initialState,addEvidence,cognitiveTurn,verifyLocalTurnReceipt} from '../src/core.mjs';
const sha=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex');
const now='2026-12-01T12:00:00.000Z';
const variants=[['en','','depends on'],['en',' with constraints','constrains'],['en',' with parts','is part of'],['it','','depends on']];
const kinds=['alternate','single','disconnected','contested','foreign'];
const rows=[];let calls=0;
Object.assign(process.env,{IKANT_COGNITION_MODE:'COMPLETE',IKANT_COMPOSITION_MODE:'ON',IKANT_DIALOGUE_KNOWLEDGE_MODE:'ON',IKANT_EPISTEMIC_REVISION_MODE:'ON',IKANT_ADAPTIVE_STRATEGY_MODE:'SHADOW',IKANT_DOCUMENTATION_MODE:'OFF'});
for(const [language,modifier,verb] of variants)for(const kind of kinds)for(let permutation=0;permutation<4;permutation++){
 const model='f05frozen'+rows.length,base=initialState(),family=sha([model,'f']),target=[['a','b','depends on','f'],['b','z',verb,'g']];
 const alternate=[['a','c','depends on','h'],['c','d',verb,'i'],['d','z',verb,'j']];
 const edges=kind==='disconnected'?[target[0],['c','z',verb,'g']]:kind==='alternate'||kind==='foreign'?[...target,...alternate]:target;
 const facts=edges.map(([a,b,r,f],i)=>({claimId:model+'-c'+i,statement:'In model '+model+', '+a+' '+r+' '+b+'.',sourceId:model+'-s'+i,sourceFingerprint:sha([model,f]),observedAt:now}));
 if(kind==='contested')facts.push({claimId:model+'-neg',statement:'In model '+model+', a does not depend on z.',sourceId:model+'-neg',sourceFingerprint:sha([model,'neg']),observedAt:now});
 if(kind==='foreign')facts.push({claimId:model+'-foreign',statement:'In model foreign, a does not depend on z.',sourceId:model+'-foreign',sourceFingerprint:family,observedAt:now});
 const ordered=permutation%2?[...facts].reverse():[...facts];if(permutation>=2)ordered.push(ordered.shift());
 let state=base;for(const fact of ordered)state=addEvidence(state,fact).state;
 const text=language==='it'?'Nel modello transitivo '+model+', a dipende da z? Senza la famiglia fonte '+family+'.':'In transitive model '+model+modifier+', does a depend on z? Without source family '+family+'.';
 const status=kind==='disconnected'?'UNKNOWN':kind==='contested'?'CONTESTED':'DERIVED';
 const outcome=['alternate','foreign'].includes(kind)?'DERIVED':kind==='single'?'UNKNOWN':'NOT_QUALIFIABLE';
 const frozen=sha(state),arms={};
 for(const utility of ['ON','OFF']){
  process.env.IKANT_COGNITIVE_UTILITY_MODE=utility;const r=await cognitiveTurn({text,state,now});calls++;
  assert.equal(verifyLocalTurnReceipt({...r,text}),true);assert.equal(r.result.receipt.provider_invoked,false);assert.deepEqual(r.result.permissions,{material_action:false,external_execution:false});assert.equal(sha(state),frozen);assert.deepEqual(r.state.claims,state.claims);
  const p=r.result.integration.epistemic_projection;assert.equal(p.status,status);assert.equal(p.counterfactual_revision.outcome,outcome);assert.equal(p.authority,0);assert.equal(p.external_truth,false);
  const answer=r.result.answer,proof=answer.includes((language==='it'?'Percorso: ':'Path: ')+'a -> c -> d -> z.');
  assert.equal(proof,utility==='ON'&&outcome==='DERIVED');
  assert.ok(answer.includes(language==='it'?'Nessuna fonte e stata realmente revocata.':'No source was actually revoked.'));assert.equal(r.result.receipt.external_truth,'NOT_ATTESTED');
  arms[utility]={answer,answer_sha256:r.result.receipt.answer_sha256,state_sha256:r.result.receipt.state_sha256,status,outcome,proof,bytes:Buffer.byteLength(answer)};
 }
 assert.equal(arms.ON.state_sha256,arms.OFF.state_sha256);
 // The proof requirement is supplied by the lab before execution, not inferred
 // from a user's language. Mandatory duties remain non-negotiable.
 const required=outcome==='DERIVED';assert.equal(arms.ON.proof,required);assert.equal(arms.OFF.proof,false);
 rows.push({model,language,modifier,kind,permutation,text,initial_sha256:frozen,status,outcome,arms});
}
assert.equal(rows.length,80);assert.equal(calls,160);
const out={schema:'ikant-f05-contraction-baseline/1',source:'67b5bac02870d534fd48c0207e6a3714a1fb0265',now,calls,rows,proofLosses:rows.filter(r=>r.arms.ON.proof&&!r.arms.OFF.proof).length,scope:'FROZEN_LOCAL_TYPED_GRAPH_DUTIES_NOT_GENERAL_EQUIVALENCE_OR_DELETION_PERMISSION'};
if(process.argv[2])writeFileSync(process.argv[2],JSON.stringify(out,null,2)+'\n');console.log('F05_BASELINE',JSON.stringify({calls,proofLosses:out.proofLosses,digest:sha(out)}));
