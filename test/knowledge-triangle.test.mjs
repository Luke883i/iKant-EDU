import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {initialState,recordMemory,addEvidence,retractSourceFamily,cognitiveTurn,verifyLocalTurnReceipt,parseDialogueKnowledge,acquireDialogueKnowledge,retrieveGraph,forgetMemory} from '../src/core.mjs';
const NOW='2026-12-01T12:00:00.000Z';
const sha=s=>createHash('sha256').update(s).digest('hex');
const a='Within model lab, service relies on supplier.';
const b='Within model lab, supplier requires cloud.';
const q='Following dependencies in model lab, does service rely on cloud?';
const canon='In model lab, service depends on supplier.';
const memo=(s,id,text,supports=[])=>recordMemory(s,{id,text,supports}).state;
const revoke=(s,text)=>retractSourceFamily(s,{sourceFingerprint:sha(text)}).state;
const ev=(s,claimId,statement,sourceId,sourceType='user')=>addEvidence(s,{claimId,statement,sourceId,sourceType,observedAt:NOW}).state;
async function mode(fn){
 const keys=['IKANT_COGNITION_MODE','IKANT_COMPOSITION_MODE','IKANT_DIALOGUE_KNOWLEDGE_MODE','IKANT_FOCUS_MODE'];
 const old=keys.map(k=>process.env[k]);['COMPLETE','ON','ON','SHADOW'].forEach((v,i)=>process.env[keys[i]]=v);
 try{return await fn();}finally{keys.forEach((k,i)=>old[i]===undefined?delete process.env[k]:process.env[k]=old[i]);}
}
async function turn(state,text,options={}){
 const x=await cognitiveTurn({state,text,now:NOW,...options});
 assert.equal(verifyLocalTurnReceipt({...x,text}),true);
 assert.equal(x.result.permissions.material_action,false);
 assert.equal(x.result.receipt.external_truth,'NOT_ATTESTED');
 return x;
}
test('Triangle: abstraction is consumed by attributed longitudinal proof, not by truth promotion',()=>mode(async()=>{
 assert.deepEqual(parseDialogueKnowledge(a),{kind:'ASSERTION',statements:[canon]});
 assert.equal(acquireDialogueKnowledge(initialState(),a,{now:NOW,remember:false}),null);
 const first=await turn(null,a,{remember:true});
 const second=await turn(first.state,b,{remember:true});
 const result=await turn(second.state,q);
 assert.equal(result.result.integration.epistemic_projection.status,'DERIVED');
 assert.match(result.result.answer,/supported derivation exists/);
 const removed=await turn(revoke(second.state,a),q);
 assert.equal(removed.result.integration.epistemic_projection.status,'UNKNOWN');
 assert.equal(removed.result.plan.mode,'VERIFY');
 assert.equal(retrieveGraph(revoke(second.state,a),q,{limit:8}).some(x=>x.text===a),false);
 const withheld=await turn(first.state,b);
 assert.equal((await turn(withheld.state,q)).result.integration.epistemic_projection.status,'UNKNOWN');
}));
test('Triangle: semantic scope excludes known foreign memories, preserves unknown and does not change the stored state',()=>{
 let s=memo(initialState(),'own',a);
 s=memo(s,'foreign','Within model foreign, service relies on supplier.');
 s=memo(s,'unknown','Unclassified service supplier context.');
 const snapshot=JSON.stringify(s);
 const query='Following dependencies in model lab, does service rely on supplier?';
 const got=retrieveGraph(s,query,{limit:8}).map(x=>x.id).sort();
 assert.deepEqual(got,['own','unknown']);
 assert.ok(retrieveGraph(s,query,{limit:8,ablateGraph:true}).some(x=>x.id==='foreign'));
 assert.equal(JSON.stringify(s),snapshot);
});
test('Triangle: source revocation crosses episodic dependencies; alternative support, graph ablation and re-recording are distinct',()=>{
 let s=memo(initialState(),'root',a);
 s=memo(s,'alt','In model lab, service requires supplier.');
 s=memo(s,'child','service supplier child',['root']);
 s=memo(s,'grand','service supplier grand',['child']);
 s=memo(s,'joint','service supplier joint',['root','alt']);
 const after=revoke(s,a);
 const reremember=memo(after,'replay',a);
 for(const graph of [true,false]){
  const ids=x=>retrieveGraph(x,'Explain service supplier',{limit:8,ablateGraph:graph}).map(y=>y.id).sort();
  assert.deepEqual(ids(reremember),['alt','joint']);
  assert.deepEqual(ids(revoke(reremember,'In model lab, service requires supplier.')),[]);
  assert.deepEqual(ids(forgetMemory(s,'root').state),['alt','joint']);
 }
});
test('Triangle: revocation of a memory source changes actual proof, decision and receipt; independent source preserves answer',()=>mode(async()=>{
 let s=memo(initialState(),'root',a);
 s=memo(s,'alt','In model lab, service requires supplier.');
 s=ev(ev(s,'a',canon,'root','memory'),'b','In model lab, supplier depends on cloud.','direct');
 const original=await turn(s,q);
 assert.equal(original.result.integration.epistemic_projection.status,'DERIVED');
 const deleted=await turn(revoke(s,a),q);
 assert.equal(deleted.result.integration.epistemic_projection.status,'UNKNOWN');
 assert.equal(deleted.result.plan.mode,'VERIFY');
 assert.notEqual(deleted.result.answer,original.result.answer);
 const independent=ev(s,'a',canon,'alt','memory');
 assert.equal((await turn(revoke(independent,a),q)).result.integration.epistemic_projection.status,'DERIVED');
 assert.equal((await turn(revoke(revoke(independent,a),'In model lab, service requires supplier.'),q)).result.integration.epistemic_projection.status,'UNKNOWN');
}));
test('Triangle: revoked episodic bytes cannot cross the actual provider callback even with explicit sharing consent',()=>mode(async()=>{
 let s=memo(initialState(),'root',a);
 s=memo(s,'alt','In model lab, service requires supplier.');
 s=memo(s,'child','service supplier child',['root']);
 s=revoke(s,a);
 let wire;
 const x=await turn(s,'Explain service supplier context.',{shareMemoryWithProvider:true,provider:async p=>{wire=p;return 'Service supplier context is attributed and not independently verified.';}});
 assert.equal(x.result.provider_executed,true);
 assert.ok(wire);
 assert.deepEqual(wire.context.map(e=>e.support),['alt']);
 let denied;
 await turn(s,'Explain service supplier context.',{shareMemoryWithProvider:false,provider:async p=>{denied=p;return 'Service supplier context is attributed and not independently verified.';}});
 assert.deepEqual(denied.context,[]);
}));
