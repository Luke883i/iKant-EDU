import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,mkdtempSync,rmSync} from 'node:fs';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {StateVault} from '../src/store.mjs';
import {createSessionChatRuntime} from '../src/session-chat.mjs';
import {createMcpRuntime} from '../src/server.mjs';
import {cognitiveTurn,initialState,addEvidence,parseDialogueKnowledge,verifyLocalTurnReceipt,retractSourceFamily} from '../src/core.mjs';
import {compileFaculties,buildResponseRequest} from '../src/openai-responses.mjs';
import {createHash} from 'node:crypto';
const now='2026-12-01T12:00:00.000Z';
const sha=s=>createHash('sha256').update(s).digest('hex');
const query='Following dependencies in model lab, does service rely on cloud?';
const en='Within model lab, service relies on supplier.',mid='Within model lab, supplier relies on cloud.',neg='Correction: In model lab, supplier no longer relies on cloud.';
async function withMode(mode,fn,dialogue='ON'){
 const keys=['IKANT_COGNITION_MODE','IKANT_COMPOSITION_MODE','IKANT_DIALOGUE_KNOWLEDGE_MODE','IKANT_FOCUS_MODE'];
 const old=keys.map(k=>process.env[k]);
 try{if(mode===null)delete process.env[keys[0]];else process.env[keys[0]]=mode;process.env[keys[1]]='ON';process.env[keys[2]]=dialogue;process.env[keys[3]]='SHADOW';return await fn();}
 finally{keys.forEach((k,i)=>old[i]===undefined?delete process.env[k]:process.env[k]=old[i]);}
}
async function turn(state,text,options={}){
 const x=await cognitiveTurn({state,text,now,...options});
 assert.equal(verifyLocalTurnReceipt({...x,text}),true);
 assert.equal(x.result.receipt.external_truth,'NOT_ATTESTED');
 assert.equal(x.result.permissions.material_action,false);
 return x;
}
async function learn(lines){let state=null;for(const text of lines)state=(await turn(state,text,{remember:true})).state;return state;}
test('Complete cognition: scoped conclusion and central representation agree',()=>withMode('COMPLETE',async()=>{
 const state=await learn([en,mid,neg]);let calls=0;
 const x=await turn(state,query,{provider:async()=>{calls++;return 'Unrelated provider answer.';}});
 assert.match(x.result.answer,/conclusion is contested/);
 assert.equal(calls,0);assert.equal(x.result.plan.mode,'VERIFY');assert.equal(x.result.integration.conflicts,1);
 assert.equal(x.result.evidence.contested,1);assert.equal(x.result.integration.epistemic_projection.status,'CONTESTED');
 assert.equal(x.result.integration.epistemic_projection.answer_sha256,sha(x.result.answer));
 assert.equal(x.result.self_regulation.recognition.status,'ATTRIBUTED_CONFLICTS_PRESENT');
 assert.ok(x.result.self_regulation.complexity.obligations.includes('CONFLICT_RESOLUTION'));
 assert.equal(x.result.central_coherence.baseline_mode,'VERIFY');
 const revoked=retractSourceFamily(x.state,{sourceFingerprint:sha(mid)},'local','default').state;
 const r=await turn(revoked,query);
 assert.equal(r.result.integration.epistemic_projection.status,'UNKNOWN');assert.equal(r.result.plan.mode,'VERIFY');
 assert.ok(r.result.integration.needs.includes('INDEPENDENT_ORACLE_MISSING'));
 assert.match(r.result.answer,/do not determine|does not determine/);
 const forged=structuredClone(x);forged.result.integration.epistemic_projection.status='DERIVED';
 assert.equal(verifyLocalTurnReceipt({...forged,text:query}),false);
}));
test('Complete cognition: foreign conflicts cannot contaminate a named conclusion',()=>withMode('COMPLETE',async()=>{
 const state=await learn([en,mid]);
 const foreign=addEvidence(addEvidence(state,{claimId:'foreign',statement:'In model other, motor depends on fuel.',sourceId:'first',sourceType:'user',observedAt:now}).state,
 {claimId:'foreign',statement:'In model other, motor depends on fuel.',sourceId:'second',sourceType:'user',relation:'CONTRADICT',observedAt:now}).state;
 const x=await turn(foreign,query);
 assert.match(x.result.answer,/supported derivation exists/);
 assert.equal(x.result.integration.epistemic_projection.status,'DERIVED');assert.equal(x.result.integration.conflicts,0);
 assert.ok(!x.result.integration.needs.includes('CONFLICT_RESOLUTION'));
 assert.equal(x.result.self_regulation.recognition.status,'NO_RECORDED_CONFLICT');
 assert.equal(x.state.claims.foreign.status,'CONTESTED');
 const other=await turn(foreign,'Following dependencies in model other, does motor rely on fuel?');
 assert.equal(other.result.integration.epistemic_projection.status,'CONTESTED');
}));
test('Complete cognition: joint obligations reach the actual compiler',()=>withMode('COMPLETE',async()=>{
 const state=addEvidence(addEvidence(initialState(),{claimId:'service',statement:'Service is available.',sourceId:'first',sourceType:'document',observedAt:'2026-11-29T00:00:00.000Z',expiresAt:'2026-11-30T00:00:00.000Z'}).state,
 {claimId:'service',statement:'Service is available.',sourceId:'second',sourceType:'document',relation:'CONTRADICT',observedAt:now}).state;
 let wire;
 const x=await turn(state,'Plan the project for customers and employees over the next 12 months; consider cost and risk.',{provider:async p=>{wire=buildResponseRequest(p);return 'The project plan needs fresh evidence, stakeholder review and verifiable milestones.';}});
 for(const obligation of ['CONFLICT_RESOLUTION','FRESH_SOURCE','MULTI_STAKEHOLDER_IMPACT','LONG_HORIZON_CHECKPOINT_APPROVAL'])assert.ok(x.result.integration.needs.includes(obligation),obligation);
 for(const instruction of [/contradictory attributed claims/,/time-sensitive evidence as stale/,/stakeholder interests/,/verifiable checkpoints/])assert.match(wire.modelInstructions,instruction);
 assert.equal(new Set(wire.contributions).size,wire.contributions.length);
 assert.equal(x.result.integration.cognition_policy.mode,'COMPLETE');
 assert.deepEqual(x.result.integration.cognition_policy.mandatory,x.result.integration.needs);
 const context={user:'Recall',context:[{text:'A'.repeat(250)+'IMPORTANT_TAIL'}]};
 assert.match(buildResponseRequest(context).input,/IMPORTANT_TAIL/);
 assert.doesNotMatch(buildResponseRequest(context,{arm:'LLM_ONLY'}).input,/IMPORTANT_TAIL/);
}));
test('Complete cognition: no lexical-only adoption and a bounded correction remains useful',()=>withMode('COMPLETE',async()=>{
 const good='Green organisms convert light, water and carbon dioxide into sugars, releasing oxygen.';
 const bad='Photosynthesis in plants converts oxygen into moon cheese.';
 let calls=0;const r=await turn(null,'Explain photosynthesis in plants.',{provider:async()=>++calls===1?good:bad,allowReflectiveRepair:true});
 assert.equal(calls,2);assert.equal(r.result.answer,good);assert.equal(r.result.response_observation.repair_adopted,false);
 assert.equal(r.result.response_observation.repair_admission,'BASELINE_RETAINED');
 let n=0;const x=await turn(null,'What is 23 + 41?',{provider:async()=>++n===1?'65':'64',allowReflectiveRepair:true});
 assert.equal(n,2);assert.equal(x.result.answer,'64');assert.equal(x.result.response_observation.repair_adopted,true);
 assert.equal(x.result.response_observation.repair_admission,'BOUNDED_ADDITION_ORACLE');
 assert.equal(x.result.response_observation.semantic_correctness_attested,false);
 assert.equal(x.state.seq,1);
}));
test('Complete cognition: unsupported temporal and reported qualifiers are rejected',()=>{
 for(const t of ['In model lab, service reportedly relies on cloud.','In model lab, service relies on cloud tomorrow.','Nel modello lab, servizio dipende da cloud domani.'])assert.equal(parseDialogueKnowledge(t),null,t);
 assert.ok(parseDialogueKnowledge('In model lab, service relies on cloud.'));
});
test('Adaptive cognition: complete reference, optional contraction, actual answers and rollback',async()=>{
 const q='Explain photosynthesis.';
 const expected='Plants use light energy to make sugars from water and carbon dioxide.';
 const outputs=[];
 for(const mode of ['COMPLETE','ADAPTIVE']){
  await withMode(mode,async()=>{let wire;const r=await turn(null,q,{provider:async p=>{wire=buildResponseRequest(p);return expected;}});outputs.push({r,wire});
   assert.equal(r.result.answer,expected);assert.equal(r.result.integration.cognition_policy.mode,mode);assert.equal(r.result.integration.cognition_policy.observer,mode==='COMPLETE');});
 }
 assert.ok(outputs[0].wire.modelInstructions.includes('OBSERVER:'));assert.ok(!outputs[1].wire.modelInstructions.includes('OBSERVER:'));
 assert.ok(outputs[1].wire.modelInstructions.length<outputs[0].wire.modelInstructions.length);
 assert.deepEqual(outputs[0].r.state,outputs[1].r.state);
 await withMode('ADAPTIVE',async()=>{
  let wire;const r=await turn(null,'Plan the project over the next 12 months for customers and employees.',{provider:async p=>{wire=buildResponseRequest(p);return 'Review stakeholders and milestones.';}});
  assert.equal(r.result.integration.cognition_policy.observer,true);assert.match(wire.modelInstructions,/OBSERVER:/);assert.match(wire.modelInstructions,/PLANNING:/);
 });
 await withMode('LEGACY',async()=>{const r=await turn(null,q);assert.equal(r.result.integration.cognition_policy,undefined);});
 await withMode('COMPLETE',async()=>{const r=await turn(null,query);assert.equal(r.result.integration.epistemic_projection,undefined);},'OFF');
 await withMode(null,async()=>{const s=await learn([en,mid]);const r=await turn(s,query);assert.equal(r.result.integration.cognition_policy.mode,'COMPLETE');});
});
test('Cognition complete contract retains all acceptance leaves and scientific boundaries',()=>{
 const c=JSON.parse(readFileSync(new URL('../contracts/complete-cognition.json',import.meta.url),'utf8'));
 assert.equal(c.logic,'AND');assert.equal(c.reference,'COMPLETE');assert.equal(c.production_admission,'NOT_AUTHORIZED');
 assert.deepEqual(c.leaves.map(x=>x.id),['S.IDENTITY','S.OWNERS','S.PROTOCOL','T.SEMANTIC_SCOPE','T.JOINT_FRAME','T.EFFECTIVE_CONSUMER','T.REVISION','T.CAUSAL','T.POLICY','T.TRANSPORT','T.FALSIFY','E.UTILITY','E.CALIBRATION','E.ADMISSION']);
 assert.equal(c.science.w5.min_cases,100);assert.equal(c.science.w5.uplift_min,.25);
 assert.equal(c.science.noninferiority_margin,.10);
 assert.ok(c.leaves.filter(x=>x.id.startsWith('E.')).every(x=>x.status==='BLOCKED_EXTERNAL'));
});

test('Complete and adaptive cognition: local durable surface parity',async t=>{
 t.mock.timers.enable({apis:['Date'],now:new Date(now)});
 for(const mode of ['COMPLETE','ADAPTIVE'])await withMode(mode,async()=>{
  const d=mkdtempSync(join(tmpdir(),'ikant-complete-'));const x=new StateVault({dbPath:join(d,'chat.db')}),y=new StateVault({dbPath:join(d,'mcp.db')});
  const h=createSessionChatRuntime({vault:x,principal:'local',allowDurable:true,allowAdvanced:true}),m=createMcpRuntime({vault:y,principal:'local',allowPersistentWrites:true});
  try{
   for(const [i,text,remember,expected] of [[0,en,true,null],[1,mid,true,null],[2,query,false,'DERIVED'],[3,neg,true,null],[4,query,false,'CONTESTED']]){
    const args={text,requestId:'k'+i,session:'default',...(remember?{remember:true}:{persist:true})};
    const a=await (remember?h.advancedTurn(args):h.turn(args)),b=await m.callTool('ikant_turn',args);
    assert.equal(a.answer,b.answer);assert.deepEqual(a.receipt,b.receipt);
    if(expected==='DERIVED')assert.match(a.answer,/supported derivation exists/);
    if(expected==='CONTESTED')assert.match(a.answer,/conclusion is contested/);
   }
   assert.deepEqual(x.load('local','default'),y.load('local','default'));
  }finally{h.close();y.close();rmSync(d,{recursive:true,force:true});}
 });
});
test('Cognition catalog maps each existing ontology responsibility without inventing authority',()=>{
 const c=JSON.parse(readFileSync(new URL('../contracts/complete-cognition.json',import.meta.url),'utf8')),o=JSON.parse(readFileSync(new URL('../ontology.json',import.meta.url),'utf8'));
 const rows=[...o.gold,...o.r8_faculties,...o.r9_mined_gold];
 assert.equal(c.responsibilities.length,26);assert.equal(new Set(c.responsibilities.map(x=>x.id)).size,26);
 for(const row of rows){const x=c.responsibilities.find(x=>x.id===row.id);assert.equal(x.owner,row.consumer);assert.equal(x.oracle,row.oracle);}
 assert.equal(c.owners.added_writers,0);assert.equal(c.owners.added_executives,0);
});
