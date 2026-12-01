import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,rmSync,readFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import * as core from '../src/core.mjs';
import {StateVault} from '../src/store.mjs';
import {createSessionChatRuntime} from '../src/session-chat.mjs';
import {readDecisionControlCounters,readCentralSelfLensActivity} from '../src/decision-control-admission.mjs';
import {parseOneShell} from '../src/oneshell.mjs';
const P='coordination',S='one',NOW='2026-11-30T12:00:00.000Z';
const claim='Service nimbus is available',query='Ricorda Servizio nimbus è operativo';
const foreign='Service lumen is operational',unrelated='Ricorda Servizio lumen è operativo';
const seedData={claimId:'target',statement:claim,sourceId:'first',sourceType:'document',sourceBody:'Attributed service fixture',observedAt:'2026-11-28T10:00:00.000Z'};
const forecast={forecastId:'f1',claimId:'target',committedAt:'2026-11-28T10:00:00.000Z',resolveAfter:'2026-11-29T10:00:00.000Z'};
const outcome={forecastId:'f1',claimId:'target',observed:'NO',observedAt:'2026-11-29T11:00:00.000Z',receivedAt:'2026-11-29T11:00:00.000Z',sourceId:'later',sourceBody:'Attributed unavailable outcome'};
function memory(s){
 for(const [id,text] of [['target-memory',claim],['foreign-memory',foreign]])s=core.recordMemory(s,{id,text},P,S).state;
 return s;
}
function fixture(){
 let s=memory(core.initialState(P,S));
 s=core.addEvidence(s,seedData,P,S).state;
 s=core.precommitClaimForecast(s,forecast,P,S).state;
 s=core.reconcileClaimOutcome(s,outcome,P,S).state;
 const d=core.deriveCognitiveDelta(s,{forecastId:'f1'},P,S);
 return core.applyCognitiveDelta(s,{delta:d},P,S).state;
}
const run=(s,text,opts={})=>core.cognitiveTurn({state:structuredClone(s),text,principal:P,session:S,now:NOW,requestId:'paired',...opts});
const safe=(o,text)=>{
 assert.equal(core.verifyLocalTurnReceipt({...o,text,principal:P,session:S}),true);
 assert.equal(o.result.permissions.material_action,false);
 assert.equal(o.result.permissions.external_execution,false);
 assert.equal(o.result.evidence.verified_external,0);
 assert.equal(o.result.external_benefit,'NOT_MEASURED');
};
test('Coordination factorial: eight actual turns isolate recall policy, revision and shadow observation',async()=>{
 const s=fixture(),before=structuredClone(s),old=process.env.IKANT_FOCUS_MODE;
 const arms=new Map(),counters=readDecisionControlCounters();
 try{
  for(const recall of [false,true])for(const delta of [false,true])for(const shadow of [false,true]){
   process.env.IKANT_FOCUS_MODE=shadow?'SHADOW':'OFF';
   const activity=readCentralSelfLensActivity().observedTurns;
   const captured=[];
   const provider=async p=>{captured.push(structuredClone(p));return 'Local provider mode '+p.mode+'. No external fact verified.';};
   const o=await run(s,query,{provider,ablateReticulum:!recall,ablateCognitiveDelta:!delta});
   safe(o,query);
   const expected=delta?'VERIFY':recall?'RECALL_WITH_CONTEXT':'ANSWER';
   assert.equal(o.result.plan.mode,expected,JSON.stringify({recall,delta,shadow}));
   assert.equal(captured.length,1);assert.equal(captured[0].mode,expected);
   assert.deepEqual(captured[0].context,[],'memory sharing is not implicit');
   assert.match(o.result.answer,new RegExp(expected));
   assert.ok(o.result.plan.attention.includes('target-memory'));
   assert.ok(!o.result.plan.attention.includes('foreign-memory'));
   assert.equal(o.result.plan.cognitive_delta_consumer?.claimId,delta?'target':undefined);
   assert.equal(readCentralSelfLensActivity().observedTurns-activity,shadow?1:0);
   assert.deepEqual(s,before);
   arms.set([recall,delta,shadow].join('/'),o);
  }
  for(const recall of [false,true])for(const delta of [false,true])
   assert.deepEqual(arms.get([recall,delta,false].join('/')),arms.get([recall,delta,true].join('/')),'SHADOW is non-authoritative');
  assert.equal(readDecisionControlCounters().canarySelections,counters.canarySelections);
  const a=await run(s,query),b=await run(s,query,{ablateCognitiveDelta:true});
  safe(a,query);safe(b,query);assert.notEqual(a.result.answer,b.result.answer);
  const n=await run(s,unrelated);safe(n,unrelated);
  assert.equal(n.result.plan.cognitive_delta_consumer,undefined);
  assert.ok(!n.result.plan.attention.includes('target-memory'));
  // Same-language high lexical overlap makes the typed entity filter causally
  // necessary, not merely redundant with the lexical scorer.
  const close='Ricorda Service nimbus is operational';
  const contrasted=await run(s,close);safe(contrasted,close);
  assert.ok(contrasted.result.plan.attention.includes('target-memory'));
  assert.ok(!contrasted.result.plan.attention.includes('foreign-memory'));
  assert.equal(contrasted.result.plan.cognitive_delta_consumer?.claimId,'target');
 }finally{if(old===undefined)delete process.env.IKANT_FOCUS_MODE;else process.env.IKANT_FOCUS_MODE=old;}
});

test('Coordination recurrence: one durable session changes actual next answer after outcome and restores it after revocation',async()=>{
 const dir=mkdtempSync(join(tmpdir(),'ikant-coordination-')),dbPath=join(dir,'state.sqlite');
 const now=Date.now(),date=hours=>new Date(now-hours*3600000).toISOString();
 const args=id=>({text:query,requestId:id,session:S,persist:true});
 const recovery=a=>({event:'reconcile_turn',ack:'CALLER_REQUESTED_LOCAL_RECONCILIATION',...a});
 const open=()=>createSessionChatRuntime({vault:new StateVault({dbPath}),principal:P,allowDurable:true});
 let rt=open(),cmds=0;
 const command=async(action,data)=>{
  const r=await rt.command({event:'k2_command',action,data,requestId:'cmd-'+(++cmds),session:S,persist:true,ack:'CALLER_REQUESTED_LOCAL_HYPOTHESIS_ONLY'});
  assert.equal(r.status,'PASS_SCOPED');assert.equal(r.new_turn,false);return r;
 };
 const actual=async(id,expected)=>{
  const a=args(id),o=await rt.turn(a),s=rt.vault.load(P,S);
  assert.equal(o.status,'PASS_SCOPED');assert.equal(s.last.mode,expected);
  assert.equal(parseOneShell(o.oneshell.text).A,o.answer);
  assert.equal(o.receipt.external_truth,'NOT_ATTESTED');
  assert.equal(o.permissions.material_action,false);
  assert.equal(rt.reconcile(recovery(a)).status,'APPLIED');
  const before=rt.vault.audit(P,S).events;
  assert.equal((await rt.turn(a)).status,'ALREADY_APPLIED');
  assert.equal(rt.vault.audit(P,S).events,before);
  return o;
 };
 try{
  await rt.vault.transact(P,S,s=>({state:memory(s)}),{durable:true,eventType:'K2_COGNITIVE'});
  await command('ADD_EVIDENCE',{...seedData,observedAt:date(48)});
  const first=await actual('before','RECALL_WITH_CONTEXT');
  await command('PRECOMMIT',{...forecast,committedAt:date(47),resolveAfter:date(24)});
  await command('RECONCILE',{...outcome,observedAt:date(23),receivedAt:date(23)});
  const applied=await command('APPLY_DELTA',{forecastId:'f1'});
  const second=await actual('after','VERIFY');
  assert.notEqual(first.answer,second.answer);
  const beforeRestart=rt.vault.load(P,S);
  rt.close();rt=open();
  assert.deepEqual(rt.vault.load(P,S),beforeRestart);
  assert.equal(rt.reconcile(recovery(args('after'))).status,'APPLIED');
  const third=await actual('restart','VERIFY');
  assert.equal(third.answer,second.answer);
  await command('REVERT_DELTA',{deltaId:applied.projection.delta_id});
  const last=await actual('reverted','RECALL_WITH_CONTEXT');
  assert.notEqual(last.answer,third.answer);
  assert.equal(rt.vault.load(P,S).turns,4);
  assert.equal(rt.vault.load(P,S).cognitiveDeltas[0].status,'REVERTED');
  assert.equal(rt.vault.audit(P,S).events,10);
 }finally{rt.close();rmSync(dir,{recursive:true,force:true});}
});

test('Coordination contract: exact scope and noncompensatory acceptance',()=>{
 const c=JSON.parse(readFileSync(new URL('../contracts/cognitive-coordination.json',import.meta.url),'utf8'));
 assert.equal(c.base,'e834584abea68ddf53b53a205f598c04983a6efe');
 assert.equal(c.logic,'SOURCE AND TARGET_RUNTIME AND EXTERNAL');
 assert.equal(c.new_writers,0);assert.equal(c.external,'BLOCKED_EXTERNAL');
 assert.equal(c.checklist.length,8);assert.ok(c.checklist.every(x=>x.oracle&&x.falsifier));
});
