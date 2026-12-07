import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync,writeFileSync,unlinkSync,mkdtempSync,rmSync} from 'node:fs';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {execFileSync,spawnSync} from 'node:child_process';
import {createSessionChatRuntime} from '../src/session-chat.mjs';
import {createMcpRuntime} from '../src/server.mjs';
import {StateVault} from '../src/store.mjs';
import {buildResponseRequest} from '../src/openai-responses.mjs';
import {buildFromGit,stagePayload} from '../scripts/build-session-handoff.mjs';
const core=await import(process.env.IKANT_RECURRENT_TEST_CORE??'../src/core.mjs');
const ROOT=fileURLToPath(new URL('../',import.meta.url));
const NOW='2026-12-02T09:00:00.000Z';
const sha=x=>createHash('sha256').update(x).digest('hex');
const keys=['IKANT_COGNITION_MODE','IKANT_COMPOSITION_MODE','IKANT_DIALOGUE_KNOWLEDGE_MODE','IKANT_FOCUS_MODE'];
const prior='Explain the budget estimate.',next='Explain the price estimate.';
const note=/relevant counterexample before relying on the conclusion/;
const policy='ATTRIBUTED_CONTEXT_RECHECK';
async function profile(fn,mode='COMPLETE'){
 const old=keys.map(k=>process.env[k]);
 try{
  process.env[keys[0]]=mode;delete process.env[keys[1]];delete process.env[keys[2]];process.env[keys[3]]='SHADOW';
  return await fn();
 }finally{keys.forEach((k,i)=>old[i]===undefined?delete process.env[k]:process.env[k]=old[i]);}
}
async function turn(state,text,options={}){
 const x=await core.cognitiveTurn({state,text,now:NOW,...options});
 assert.equal(core.verifyLocalTurnReceipt({...x,text,media:options.media??null}),true);
 assert.equal(x.result.permissions.material_action,false);
 assert.equal(x.result.receipt.external_truth,'NOT_ATTESTED');
 return x;
}
async function train(){
 const a=await turn(null,prior);
 const b=await turn(a.state,prior,{feedback:{turn:a.result.turn,correct:false}});
 const c=await turn(b.state,prior,{feedback:{turn:b.result.turn,correct:false}});
 assert.equal(c.state.procedural.context_losses['EXPLAIN:COST'],2);
 assert.equal(c.state.procedural.source,'CALLER_ATTRIBUTED_FEEDBACK_ONLY');
 return c.state;
}
test('Recurrent native: context-bound revision changes later reflection and real local answer; controls preserve limits',()=>profile(async()=>{
 const s=await train(),frozen=JSON.stringify(s);
 const full=await turn(s,next),noHistory=await turn(null,next),ablated=await turn(s,next,{ablateFaculties:{learning:true}});
 assert.equal(full.result.reflection.recurrent_review,policy);
 assert.ok(full.result.reflection.operations.includes('COUNTEREXAMPLE'));
 assert.ok(full.result.reflection.obligations.includes('CONSIDER_VALID_COUNTEREXAMPLE'));
 assert.ok(full.result.integration.cognition_context.operations.includes('COUNTEREXAMPLE'));
 assert.match(full.result.answer,note);
 for(const x of [noHistory,ablated,await turn(s,'Explain the deadline.'),await turn(s,'Explain this concept.')]){
  assert.equal(x.result.reflection.recurrent_review,undefined);
  assert.doesNotMatch(x.result.answer,note);
 }
 const requested=await turn(s,'Explain the budget and compare a counterexample.');
 assert.equal(requested.result.reflection.operations.filter(x=>x==='COUNTEREXAMPLE').length,1);
 assert.equal(requested.result.reflection.recurrent_review,undefined);
 const saturated=await turn(s,'Explain the budget: deduce a consequence, give possible causes, abstract a common structure.');
 assert.equal(saturated.result.reflection.operations.length,3);
 assert.equal(saturated.result.reflection.recurrent_review,undefined);
 let positive=await turn(full.state,next,{feedback:{turn:full.result.turn,correct:true}});
 positive=await turn(positive.state,next,{feedback:{turn:positive.result.turn,correct:true}});
 assert.equal(positive.state.procedural.context_losses['EXPLAIN:COST'],1);
 assert.equal((await turn(positive.state,next)).result.reflection.recurrent_review,undefined);
 assert.equal(JSON.stringify(s),frozen);assert.deepEqual(full.state.claims,{});assert.deepEqual(full.state.episodes,[]);
 await assert.rejects(()=>turn(s,next,{feedback:{turn:1,correct:false}}),/feedback target turn mismatch/);
 const forged=structuredClone(full);forged.result.reflection.recurrent_review='WORLD_TRUTH';
 assert.equal(core.verifyLocalTurnReceipt({...forged,text:next}),false);
 await profile(async()=>assert.equal((await turn(s,next)).result.reflection.recurrent_review,undefined),'LEGACY');
}));
test('Recurrent native: a single selected profile activates consented dialogue and proof; OFF is authoritative',()=>profile(async()=>{
 const a='Within model lesson, service relies on supplier.',b='Within model lesson, supplier relies on cloud.';
 const q='Following dependencies in model lesson, does service rely on cloud?';
 const x=await turn(null,a,{remember:true}),y=await turn(x.state,b,{remember:true});
 const z=await turn(y.state,q);
 assert.equal(z.result.integration.cognition_policy.mode,'COMPLETE');
 assert.equal(z.result.integration.epistemic_projection?.status,'DERIVED');
 assert.match(z.result.answer,/supported derivation exists/);
 const ep=y.state.episodes.find(e=>e.text===a);assert.ok(ep);
 const ref='Following dependencies in model lesson, does the supported subject of memory '+ep.id+' rely on cloud?';
 assert.equal((await turn(y.state,ref)).result.integration.epistemic_projection?.status,'DERIVED');
 assert.equal(Object.keys((await turn(null,a)).state.claims).length,0);
 process.env.IKANT_DIALOGUE_KNOWLEDGE_MODE='OFF';
 assert.equal(Object.keys((await turn(null,a,{remember:true})).state.claims).length,0);
 delete process.env.IKANT_DIALOGUE_KNOWLEDGE_MODE;process.env.IKANT_COMPOSITION_MODE='OFF';
 assert.equal((await turn(y.state,q)).result.integration.epistemic_projection,undefined);
 assert.equal(Object.keys((await turn(null,a,{remember:true})).state.claims).length,0);
 process.env.IKANT_COMPOSITION_MODE='UNRECOGNIZED';
 assert.equal((await turn(y.state,q)).result.integration.epistemic_projection,undefined);
 delete process.env.IKANT_COMPOSITION_MODE;
 await profile(async()=>{
  assert.equal((await turn(null,a,{remember:true})).result.integration.cognition_policy,undefined);
 },'LEGACY');
}));
test('Recurrent native: actual provider compiler consumes learned reflection without promoting feedback to truth',()=>profile(async()=>{
 const s=await train(),seen=[];
 const provider=async p=>{const wire=buildResponseRequest(p);seen.push(wire);
  return wire.modelInstructions.includes('test the proposed conclusion against a relevant counterexample')?
   'A budget estimate may omit maintenance costs; test this counterexample before relying on the estimate.':
   'A budget estimate lists the expected expenses.';};
 const x=await turn(s,next,{provider}),y=await turn(s,next,{provider,ablateFaculties:{learning:true}});
 assert.match(seen[0].modelInstructions,/test the proposed conclusion against a relevant counterexample/);
 assert.doesNotMatch(seen[1].modelInstructions,/test the proposed conclusion against a relevant counterexample/);
 assert.notEqual(x.result.answer,y.result.answer);
 assert.equal(x.result.response_observation.semantic_correctness_attested,false);
 assert.equal(x.result.provider_executed,true);assert.equal(x.result.response_observation.repair_attempts,0);
}));
test('Recurrent surfaces: actual MCP JSON-RPC and session-chat consume the same complete profile, feedback and knowledge',async t=>{
 t.mock.timers.enable({apis:['Date'],now:new Date(NOW)});
 await profile(async()=>{
  const v=new StateVault({dbPath:':memory:'}),w=new StateVault({dbPath:':memory:'});
  const h=createSessionChatRuntime({vault:v,principal:'local',allowDurable:true,allowAdvanced:true,allowFeedback:true});
  const m=createMcpRuntime({vault:w,principal:'local',allowPersistentWrites:true,allowFeedback:true});
  let id=0;
  async function both(args){
   const a=await (args.feedback||args.remember||args.media?h.advancedTurn(args):h.turn(args));
   const rpc=await m.handle({jsonrpc:'2.0',id:++id,method:'tools/call',params:{name:'ikant_turn',arguments:args}});
   assert.ok(!rpc.error,JSON.stringify(rpc.error));const b=rpc.result.structuredContent;
   assert.equal(a.answer,b.answer);assert.deepEqual(a.receipt,b.receipt);
   assert.equal(a.oneshell.slots.A,a.answer);assert.equal(b.oneshell.slots.A,b.answer);assert.equal(a.visual.slots.A,a.answer);
   assert.deepEqual(v.load('local',args.session),w.load('local',args.session));
   assert.equal(b.permissions.material_action,false);assert.equal(b.receipt.external_truth,'NOT_ATTESTED');
   return b;
  }
  try{
   const session='reflection';
   await both({text:prior,requestId:'r1',session});
   await both({text:prior,requestId:'r2',session,feedback:{turn:1,requestId:'r1',correct:false}});
   await both({text:prior,requestId:'r3',session,feedback:{turn:2,requestId:'r2',correct:false}});
   const later={text:next,requestId:'r4',session},r=await both(later);
   assert.equal(r.reflection.recurrent_review,policy);assert.match(r.answer,note);
   const snapshot=structuredClone(v.load('local',session));
   assert.equal((await h.turn(later)).status,'ALREADY_APPLIED');
   assert.equal((await m.callTool('ikant_turn',later)).status,'ALREADY_APPLIED');
   assert.deepEqual(v.load('local',session),snapshot);assert.deepEqual(w.load('local',session),snapshot);
   const plan=await both({text:'Plan the project for customers and employees over the next 12 months and send the proposal.',requestId:'r5',session});
   for(const need of ['MULTI_STAKEHOLDER_IMPACT','LONG_HORIZON_CHECKPOINT_APPROVAL','EXPLICIT_AUTHORIZATION_FOR_MATERIAL_ACTION'])assert.ok(plan.integration.needs.includes(need),need);
   const first='Within model lesson, service relies on supplier.',second='Within model lesson, supplier relies on cloud.';
   await both({text:first,requestId:'k1',session:'knowledge',remember:true});
   await both({text:second,requestId:'k2',session:'knowledge',remember:true});
   const ep=v.load('local','knowledge').episodes.find(e=>e.text===first);assert.ok(ep);
   const q='Following dependencies in model lesson, does the supported subject of memory '+ep.id+' rely on cloud?';
   const answer=await both({text:q,requestId:'k3',session:'knowledge',persist:true});
   assert.equal(answer.integration.epistemic_projection.status,'DERIVED');
   assert.match(answer.answer,/supported derivation exists/);
   await both({text:'Correction: In model lesson, supplier no longer relies on cloud.',requestId:'k4',session:'knowledge',remember:true});
   const contested=await both({text:q,requestId:'k5',session:'knowledge',persist:true});
   assert.equal(contested.integration.epistemic_projection.status,'CONTESTED');
   assert.equal(v.audit('local','knowledge').events,5);assert.equal(w.audit('local','knowledge').events,5);
   const wave=Buffer.alloc(204);wave.write('RIFF',0);wave.writeUInt32LE(196,4);wave.write('WAVEfmt ',8);wave.writeUInt32LE(16,16);wave.writeUInt16LE(1,20);wave.writeUInt16LE(1,22);wave.writeUInt32LE(8000,24);wave.writeUInt32LE(16000,28);wave.writeUInt16LE(2,32);wave.writeUInt16LE(16,34);wave.write('data',36);wave.writeUInt32LE(160,40);
   const perceived=await both({text:'Describe the audio signal.',requestId:'sensor1',session:'sensor',media:{type:'audio/wav',base64:wave.toString('base64')}});
   assert.ok(perceived.integration.needs.includes('SENSOR_SEMANTICS_NOT_VERIFIED'));
   assert.equal(perceived.receipt.provider_invoked,false);
  }finally{h.close();w.close();}
 });
});
test('Recurrent handoff: one verified current ZIP, existing five setup files and actual local profile turn',()=>{
 const d=mkdtempSync(join(tmpdir(),'ikant-recurrent-'));
 try{
  const p=buildFromGit(),stage=join(d,'stage'),zip=join(d,'handoff.zip'),dest=join(d,'verified');
  assert.equal(p.files.length,20);assert.equal(p.payload.size,28);assert.equal(p.lock.handoff_setup.length,5);assert.equal(p.payload.has('src/server.mjs'),false);
  stagePayload(p.payload,stage);
  execFileSync('python3',['scripts/test-handoff-zip.py',stage,zip,'valid'],{cwd:ROOT});
  execFileSync('python3',['scripts/verify-session-handoff.py',zip,p.head,sha(readFileSync(zip)),dest],{cwd:ROOT});
  const prompt=readFileSync(join(dest,'project/PROMPT.md'),'utf8'),guide=readFileSync(join(dest,'project/INSTALL_SESSION_CHAT.md'),'utf8');
  assert.ok(Buffer.byteLength(prompt)<8000);assert.match(prompt,/IKANT_COGNITION_MODE=COMPLETE/);assert.match(guide,/IKANT_COGNITION_MODE=COMPLETE/);
  const env={...process.env,IKANT_COGNITION_MODE:'COMPLETE',IKANT_FOCUS_MODE:'SHADOW',IKANT_SESSION_PROVIDER_ENABLED:'0',IKANT_SESSION_ALLOW_DURABLE:'0',IKANT_SESSION_DB_PATH:'',IKANT_SESSION_ALLOW_ADVANCED:'1',IKANT_SESSION_ALLOW_FEEDBACK:'1',IKANT_DIARY_AUTO_ENABLED:'0'};
  delete env.IKANT_COMPOSITION_MODE;delete env.IKANT_DIALOGUE_KNOWLEDGE_MODE;
  const wire=[{text:prior,requestId:'r1'},{event:'advanced_turn',text:prior,requestId:'r2',feedback:{turn:1,requestId:'r1',correct:false}},{event:'advanced_turn',text:prior,requestId:'r3',feedback:{turn:2,requestId:'r2',correct:false}},{text:next,requestId:'r4'}];
  const r=spawnSync(process.execPath,['src/session-bootstrap.mjs','--run',p.head,join(dest,'source-lock.json')],{cwd:dest,encoding:'utf8',timeout:30000,env,input:wire.map(x=>JSON.stringify(x)).join('\n')+'\n'});
  assert.equal(r.status,0,r.stderr);
  const turns=r.stdout.trim().split('\n').map(JSON.parse).filter(x=>x.schema==='ikant-edu-session-chat-turn/1');
  assert.equal(turns.length,4,r.stdout);
  for(const x of turns){assert.equal(x.status,'PASS_SCOPED');assert.equal(x.answer,x.oneshell.slots.A);assert.equal(x.receipt.external_truth,'NOT_ATTESTED');}
  assert.match(turns.at(-1).answer,note);assert.equal(turns.at(-1).receipt.turn,4);
 }finally{rmSync(d,{recursive:true,force:true});}
});
test('Recurrent physical: six isolated native lesions with positive preimage and exact restoration',()=>{
 const file=join(ROOT,'src/core.mjs'),original=readFileSync(file),s=original.toString('utf8');
 const lesions=[
 ['scope','||!matching||r.operations.length>=3||','||r.operations.length>=3||'],
 ['operation',"return {...r,operations:[...r.operations,'COUNTEREXAMPLE'],","return {...r,operations:[...r.operations,'ABSTRACT'],"],
 ['local-consumer',"const reviewed=reflection.recurrent_review&&!plan.integration.epistemic_projection?fallback+' '+recurrentReviewNote(intent.language):fallback;","const reviewed=fallback;"],
 ['composition',"return mode==='ON'||(mode===undefined&&cognitionExperimentMode()!=='LEGACY');","return mode==='ON';"],
 ['dialogue',"return compositionEnabled()&&(mode==='ON'||(mode===undefined&&cognitionExperimentMode()!=='LEGACY'));","return compositionEnabled()&&mode==='ON';"],
 ['rollback',"return mode==='ON'||(mode===undefined&&cognitionExperimentMode()!=='LEGACY');","return mode==='ON'||cognitionExperimentMode()!=='LEGACY';"]
 ];
 const run=variant=>{
  const env={...process.env};
  // Node's test worker marks its own environment; a fresh child runner
  // otherwise skips its tests while exiting zero. Never count that as a kill.
  delete env.NODE_TEST_CONTEXT;delete env.IKANT_RECURRENT_TEST_CORE;
  if(variant)env.IKANT_RECURRENT_TEST_CORE=pathToFileURL(variant).href;
  return spawnSync(process.execPath,['--test','--test-name-pattern=^Recurrent native',fileURLToPath(import.meta.url)],{cwd:ROOT,encoding:'utf8',timeout:60000,maxBuffer:2**21,env});
 };
 const before=run();assert.equal(before.status,0,before.stdout+before.stderr);assert.match(before.stdout,/# pass 3/);
 const results=[];
 for(const [id,from,to] of lesions){
  assert.equal(s.split(from).length,2,id);const body=s.replace(from,()=>to),p=join(ROOT,'src','.recurrent-reflection-'+process.pid+'-'+id+'.mjs');
  try{writeFileSync(p,body,{flag:'wx'});execFileSync(process.execPath,['--check',p]);
   const bad=run(p),killed=!bad.error&&bad.status!==0&&bad.stdout.includes('not ok')&&bad.stdout.includes('AssertionError');
   results.push({id,killed,exit:bad.status,sha256:sha(body)});
  }finally{unlinkSync(p);}
 }
 assert.deepEqual(readFileSync(file),original);
 const after=run();assert.equal(after.status,0,after.stdout+after.stderr);
 console.log(JSON.stringify({scope:'NATIVE_PHYSICAL_RECURRENT_REFLECTION',total:results.length,killed:results.filter(x=>x.killed).length,restored:true,results}));
 assert.ok(results.every(x=>x.killed),JSON.stringify(results));
});
