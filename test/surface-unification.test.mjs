import {loadSourceManifest,resolveEngineeringPin} from '../scripts/recurrent-integral-completion.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync,mkdtempSync,rmSync} from 'node:fs';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {execFileSync,spawnSync} from 'node:child_process';
import {createMcpRuntime,TOOLS} from '../src/server.mjs';
import {createSessionChatRuntime} from '../src/session-chat.mjs';
import {StateVault} from '../src/store.mjs';
import {evaluateCognitiveDeltaAblation,understandIntent} from '../src/core.mjs';
import {buildFromGit,stagePayload} from '../scripts/build-session-handoff.mjs';
const c=JSON.parse(readFileSync(new URL('../contracts/surface-unification.json',import.meta.url)));
const git=(...a)=>execFileSync('git',a,{encoding:'utf8'}).trim();
const P='parity_owner',S='lesson',ACK='CALLER_REQUESTED_LOCAL_HYPOTHESIS_ONLY';
const T0='2026-11-28T10:00:00.000Z',T1='2026-11-29T10:00:00.000Z',T2='2026-11-29T11:00:00.000Z';
const claim='Domani piovera',source='Bolletino attribuito che prevede pioggia',outcome='Fixture locale: nessuna pioggia riportata';
const hash=x=>createHash('sha256').update(x).digest('hex');
const cmd=(action,data,requestId,session=S)=>({event:'k2_command',action,data,requestId,session,ack:ACK});
const commands=[
 cmd('ADD_EVIDENCE',{claimId:'weather',statement:claim,sourceId:'prior_doc',sourceType:'document',sourceBody:source,observedAt:T0},'add1'),
 cmd('PRECOMMIT',{forecastId:'f1',claimId:'weather',committedAt:T0,resolveAfter:T1},'pre1'),
 cmd('RECONCILE',{forecastId:'f1',claimId:'weather',observed:'NO',observedAt:T2,receivedAt:T2,sourceId:'later_doc',sourceBody:outcome},'rec1'),
 cmd('APPLY_DELTA',{forecastId:'f1'},'apply1'),
 cmd('FAMILY_SUMMARY',{now:T2},'summary')
];
const rpc=(r,name,args)=>r.handle({jsonrpc:'2.0',id:1,method:'tools/call',params:{name,arguments:args}});
const call=async(r,a)=>{const x=await rpc(r,'ikant_k2',a);assert.ok(!x.error,JSON.stringify(x.error));return x.result.structuredContent;};
test('Surface frozen: exact oracle and historical owners',()=>{
 const manifest=loadSourceManifest();
 const pin=(path,previous)=>{for(const epoch of [manifest.constitutional_integrity_source_transitions,manifest.experimental_self_source_transitions,manifest.method_effect_source_transitions,manifest.deductive_class_source_transitions]){const row=epoch.files.find(x=>x.path===path);if(!row)continue;assert.equal(row.previous_active_blob_sha,previous);assert.equal(git('rev-parse',epoch.source_base_sha+':'+path),previous);previous=row.allowed_blob_sha;}return resolveEngineeringPin(manifest,path,previous);};
 assert.equal(git('hash-object','test/surface-unification.test.mjs'),pin('test/surface-unification.test.mjs',c.oracle_blob));
 for(const [path,sha] of Object.entries(c.unchanged_blobs)){
  assert.equal(git('rev-parse',c.base+':'+path),sha);
  assert.equal(git('hash-object',path),pin(path,c.authorized_successor?.[path]??sha));
 }
 assert.equal(c.external,'BLOCKED_EXTERNAL');assert.equal(c.next,'4.4-fork:B');
});
test('Surface default: no K2 tool without explicit local operator gate',async()=>{
 const v=new StateVault(),r=createMcpRuntime({vault:v,principal:P});
 try{
  const list=await r.handle({jsonrpc:'2.0',id:1,method:'tools/list'});
  assert.equal(TOOLS.length,11);assert.equal(list.result.tools.length,11);
  assert.ok(!list.result.tools.some(x=>x.name==='ikant_k2'));
  assert.ok((await rpc(r,'ikant_k2',{...commands[0],allowLocalK2:true})).error);
  assert.equal(v.load(P,S).seq,0);
 }finally{v.close();}
});
test('Surface K2: independent JSON-RPC and session-chat cycles produce identical state and projections',async()=>{
 const m=new StateVault(),s=new StateVault(),r=createMcpRuntime({vault:m,principal:P,allowLocalK2:true}),h=createSessionChatRuntime({vault:s,principal:P});
 try{
  const list=await r.handle({jsonrpc:'2.0',id:1,method:'tools/list'});
  assert.equal(list.result.tools.length,12);assert.ok(list.result.tools.some(t=>t.name==='ikant_k2'));
  let delta;
  for(const a of commands){
   const b=await call(r,a),d=await h.command(a);
   assert.equal(b.origin,'LOCAL_MCP_SOFTWARE');assert.equal(b.mcp_invoked,true);
   assert.equal(d.origin,'SESSION_CHAT_LOCAL_NODE');assert.equal(d.mcp_invoked,false);
   for(const k of ['status','action','projection','new_turn','answer','oneshell','external_truth','state_seq','projection_sha256'])assert.deepEqual(b[k],d[k],a.action+':'+k);
   assert.equal(b.new_turn,false);assert.equal(b.answer,null);assert.equal(b.oneshell,null);
   assert.deepEqual(m.load(P,S),s.load(P,S));
   if(a.action==='APPLY_DELTA')delta=d.projection.delta_id;
  }
  const state=m.load(P,S),lesion=evaluateCognitiveDeltaAblation({state,intent:understandIntent(claim),psyche:state.psyche,now:T2});
  assert.equal(lesion.actual_mode,'VERIFY');assert.equal(lesion.lesion_mode,'ANSWER');
  const q={text:claim,requestId:'turn1',session:S};
  const b=(await rpc(r,'ikant_turn',q)).result.structuredContent,d=await h.turn(q);
  assert.equal(b.answer,d.answer);assert.deepEqual(b.receipt,d.receipt);assert.deepEqual(m.load(P,S),s.load(P,S));
  for(const a of [cmd('REVERT_DELTA',{deltaId:delta},'undo1'),cmd('REVOKE_FAMILY',{sourceFingerprint:hash(outcome)},'revoke1')]){
   const b=await call(r,a),d=await h.command(a);assert.deepEqual(b.projection,d.projection);assert.deepEqual(m.load(P,S),s.load(P,S));
  }
 }finally{h.close();m.close();}
});
test('Surface replay: one shared vault, cross-route retry and denied effects',async()=>{
 const v=new StateVault(),r=createMcpRuntime({vault:v,principal:P,allowLocalK2:true}),h=createSessionChatRuntime({vault:v,principal:P});
 try{
  const a=commands[0];assert.equal((await h.command(a)).status,'PASS_SCOPED');
  const before=structuredClone(v.load(P,S));
  assert.equal((await call(r,a)).status,'ALREADY_APPLIED');
  for(const invalid of [{...a,ack:'YES'},{...a,principal:'foreign'},{...a,persist:true},{...a,data:{...a.data,sourceId:'changed'}},cmd('APPLY_DELTA',{forecastId:'f1'},'cross','foreign')]){
   assert.ok((await rpc(r,'ikant_k2',invalid)).error);
   assert.deepEqual(v.load(P,S),before);
  }
  assert.equal(v.load(P,'foreign').seq,0);
 }finally{h.close();}
});
test('Surface bundle: verified offline ZIP carries current prompt and runs K2 plus original turn',()=>{
 const dir=mkdtempSync(join(tmpdir(),'ikant-surface-'));
 try{
  const p=buildFromGit(),stage=join(dir,'stage'),zip=join(dir,'handoff.zip'),dest=join(dir,'verified');
  stagePayload(p.payload,stage);
  execFileSync('python3',['scripts/test-handoff-zip.py',stage,zip,'valid']);
  const digest=hash(readFileSync(zip));
  execFileSync('python3',['scripts/verify-session-handoff.py',zip,p.head,digest,dest]);
  const prompt=readFileSync(join(dest,'project/PROMPT.md'),'utf8');
  assert.match(prompt,/Capability routing/);
  assert.match(prompt,/--host-language/);
  assert.match(prompt,/no OneShell A/);
  assert.ok(Buffer.byteLength(prompt)<=8000);
  assert.equal(p.payload.has('src/server.mjs'),false);
  const a=spawnSync(process.execPath,['src/session-bootstrap.mjs','--run',p.head,join(dest,'source-lock.json')],{cwd:dest,encoding:'utf8',timeout:30000,input:[...commands,{text:claim,requestId:'turn1',session:S},commands[0]].map(x=>JSON.stringify(x)).join('\n')+'\n',env:{...process.env,IKANT_SESSION_PROVIDER_ENABLED:'0',IKANT_SESSION_ALLOW_DURABLE:'0',IKANT_SESSION_DB_PATH:''}});
  assert.equal(a.status,0,a.stderr);
  const lines=a.stdout.trim().split('\n').map(JSON.parse);
  assert.equal(lines.length,8);
  for(const x of lines.slice(1,6)){assert.equal(x.status,'PASS_SCOPED');assert.equal(x.answer,null);}
  assert.equal(lines[6].status,'PASS_SCOPED');assert.equal(lines[6].oneshell.slots.A,lines[6].answer);
  assert.equal(lines[6].receipt.turn,1);assert.equal(lines[7].status,'ALREADY_APPLIED');
 }finally{rmSync(dir,{recursive:true,force:true});}
});
