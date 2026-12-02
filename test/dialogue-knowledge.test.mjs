import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {mkdtempSync,rmSync,readFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {parseDialogueKnowledge,acquireDialogueKnowledge,answerDialogueKnowledge,cognitiveTurn,initialState,retractSourceFamily,verifyLocalTurnReceipt} from '../src/core.mjs';
import {StateVault} from '../src/store.mjs';
import {createSessionChatRuntime} from '../src/session-chat.mjs';
import {createMcpRuntime} from '../src/server.mjs';
const NOW='2026-12-01T00:00:00.000Z',P='local',S='default';
const sha=s=>createHash('sha256').update(s).digest('hex');
const a='Within model lab, the service relies on the supplier.';
const b='Nel modello lab, il supplier si appoggia a cloud.';
const n='Correction: In model lab, supplier no longer relies on cloud.';
const q='Following dependencies in model lab, does service rely on cloud?';
const qIt='Seguendo le dipendenze nel modello lab, service dipende da cloud?';
const status=s=>s?.startsWith('In the stated model a supported derivation exists.')||s?.startsWith('Nel modello dichiarato esiste una derivazione supportata.')?'DERIVED':s?.startsWith('In the stated model the conclusion is contested.')||s?.startsWith('Nel modello dichiarato la conclusione e contestata.')?'CONTESTED':s?.startsWith('The stated evidence does not determine the conclusion.')||s?.startsWith('Le evidenze dichiarate non determinano la conclusione.')?'UNKNOWN':'OTHER';
async function modes(dialogue,composition,fn){const old=[process.env.IKANT_DIALOGUE_KNOWLEDGE_MODE,process.env.IKANT_COMPOSITION_MODE];process.env.IKANT_DIALOGUE_KNOWLEDGE_MODE=dialogue;process.env.IKANT_COMPOSITION_MODE=composition;try{return await fn();}finally{for(const [i,k] of ['IKANT_DIALOGUE_KNOWLEDGE_MODE','IKANT_COMPOSITION_MODE'].entries())if(old[i]===undefined)delete process.env[k];else process.env[k]=old[i];}}
async function turn(state,text,id,remember=false){const r=await cognitiveTurn({text,state,principal:P,session:S,requestId:id,now:NOW,remember});assert.equal(verifyLocalTurnReceipt({...r,text,principal:P,session:S}),true);assert.equal(r.result.receipt.external_truth,'NOT_ATTESTED');assert.equal(r.result.permissions.material_action,false);return r;}
test('Dialogue knowledge abstraction and negative boundaries',()=>{
 assert.deepEqual(parseDialogueKnowledge(a),{kind:'ASSERTION',statements:['In model lab, service depends on supplier.']});
 assert.deepEqual(parseDialogueKnowledge(b),{kind:'ASSERTION',statements:['In model lab, supplier depends on cloud.']});
 assert.deepEqual(parseDialogueKnowledge('Nel modello lab, il servizio si appoggia al fornitore; il fornitore ha bisogno del cloud.'),{kind:'ASSERTION',statements:['In model lab, servizio depends on fornitore.','In model lab, fornitore depends on cloud.']});
 assert.deepEqual(parseDialogueKnowledge('Within model lab, network-if-0 relies on cloud-no-1.'),{kind:'ASSERTION',statements:['In model lab, network-if-0 depends on cloud-no-1.']});
 for(const code of [0x22,0x201c,0x201d,0xab,0xbb,0x27,0x2019,13,10])assert.equal(parseDialogueKnowledge('Within model lab, service relies on '+String.fromCharCode(code)+'cloud.'),null);
 assert.deepEqual(parseDialogueKnowledge(n),{kind:'ASSERTION',statements:['In model lab, supplier does not depend on cloud.']});
 assert.deepEqual(parseDialogueKnowledge('In model lab, service needs supplier; supplier requires cloud.'),{kind:'ASSERTION',statements:['In model lab, service depends on supplier.','In model lab, supplier depends on cloud.']});
 for(const bad of ['If service relies on supplier.','In model lab, if service relies on supplier.','In model lab, service might rely on supplier.','In model lab, "service relies on supplier".','In model lab, service relies on supplier or cloud.','In model lab, service relies on supplier; maybe supplier relies on cloud.','In model lab, service relies on service.','In model lab, Alice said service relies on supplier.','In model lab, Alice reports service relies on supplier.','In model lab, service relies on supplier; everything is green.','In model lab, service needs supplier relies on cloud.'])assert.equal(parseDialogueKnowledge(bad),null,bad);
});
test('Dialogue knowledge consent and rollback',()=>modes('ON','ON',async()=>{
 const off=await modes('OFF','ON',()=>turn(null,a,'off',true));assert.equal(Object.keys(off.state.claims).length,0);
 const old=await modes('ON','OFF',()=>turn(null,a,'old',true));assert.equal(Object.keys(old.state.claims).length,0);
 const no=await turn(null,a,'no',false);assert.equal(Object.keys(no.state.claims).length,0);
 const yes=await turn(null,a,'yes',true);assert.equal(Object.keys(yes.state.claims).length,1);assert.match(yes.result.answer,/user:dialogue-/);assert.equal(yes.result.receipt.provider_invoked,false);
 assert.equal(Object.values(yes.state.claims)[0].supports[0].verified_external,false);
 const ordinary='Explain a planning problem';
 const x=await modes('OFF','ON',()=>turn(null,ordinary,'ordinary'));const y=await turn(null,ordinary,'ordinary');assert.deepEqual(x,y);
}));
test('Dialogue knowledge longitudinal actual answers, scope and revision',()=>modes('ON','ON',async()=>{
 const r1=await turn(null,a,'a',true);const r2=await turn(r1.state,b,'b',true);
 const r3=await turn(r2.state,q,'q');assert.equal(status(r3.result.answer),'DERIVED');assert.match(r3.result.answer,new RegExp('user:dialogue-'+sha(a)));assert.match(r3.result.answer,new RegExp('user:dialogue-'+sha(b)));
 assert.equal(status((await turn(r3.state,qIt,'it')).result.answer),'DERIVED');
 assert.equal(status((await turn(r3.state,q.replace('lab','foreign'),'foreign')).result.answer),'UNKNOWN');
 const r4=await turn(r3.state,n,'negative',true);const r5=await turn(r4.state,q,'q2');assert.equal(status(r5.result.answer),'CONTESTED');
 const retracted=retractSourceFamily(r5.state,{sourceFingerprint:sha(b)},P,S).state;
 assert.equal(status((await turn(retracted,q,'q3')).result.answer),'UNKNOWN');
 assert.equal(acquireDialogueKnowledge(retracted,b,{now:NOW,remember:true}),null);
 const restored=await turn(retracted,'Within model lab, supplier requires cloud.','restore',true);
 assert.equal(status((await turn(restored.state,q,'q4')).result.answer),'CONTESTED');
 const clean=retractSourceFamily(restored.state,{sourceFingerprint:sha(n)},P,S).state;
 assert.equal(status((await turn(clean,q,'q5')).result.answer),'DERIVED');
 assert.equal(answerDialogueKnowledge(initialState(P,S),q,NOW)?.includes('does not determine'),true);
}));
test('Dialogue knowledge local durable surface parity',t=>modes('ON','ON',async()=>{
 t.mock.timers.enable({apis:['Date'],now:new Date(NOW)});
 const d=mkdtempSync(join(tmpdir(),'ikant-dialogue-'));const x=new StateVault({dbPath:join(d,'chat.db')}),y=new StateVault({dbPath:join(d,'mcp.db')});
 const h=createSessionChatRuntime({vault:x,principal:P,allowDurable:true,allowAdvanced:true}),m=createMcpRuntime({vault:y,principal:P,allowPersistentWrites:true});
 try{
  for(const [i,text,remember,expected] of [[0,a,true,'OTHER'],[1,b,true,'OTHER'],[2,q,false,'DERIVED'],[3,n,true,'OTHER'],[4,q,false,'CONTESTED']]){
   const args={text,requestId:'k'+i,session:S,...(remember?{remember:true}:{persist:true})};
   const u=await (remember?h.advancedTurn(args):h.turn(args)),v=await m.callTool('ikant_turn',args);
   assert.equal(u.answer,v.answer);assert.deepEqual(u.receipt,v.receipt);assert.equal(status(u.answer),expected);
  }
  assert.deepEqual(x.load(P,S),y.load(P,S));assert.equal(Object.keys(x.load(P,S).claims).length,3);
 }finally{h.close();y.close();rmSync(d,{recursive:true,force:true});}
}));
test('Dialogue knowledge contract is scoped and all required campaign gates are named',()=>{
 const c=JSON.parse(readFileSync('contracts/dialogue-knowledge.json','utf8'));assert.equal(c.authority,'NONE');assert.equal(c.default,'OFF');assert.equal(c.base,'a1de0c22ef591d4710f3684240ddef902046ba39');assert.equal(c.logic,'AND');assert.deepEqual(c.campaigns.map(x=>x.cases),[100000,100000,100000]);assert.equal(c.alternatives,100);assert.equal(c.external,'BLOCKED_EXTERNAL');
});
