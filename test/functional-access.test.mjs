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
import {buildFromGit,stagePayload} from '../scripts/build-session-handoff.mjs';
const c=JSON.parse(readFileSync(new URL('../contracts/functional-access.json',import.meta.url)));
const git=(...args)=>execFileSync('git',args,{encoding:'utf8'}).trim();
const P='functional',S='one',ACK='CALLER_REQUESTED_LOCAL_READ_ONLY';
const wav=Buffer.alloc(204);wav.write('RIFF',0);wav.writeUInt32LE(196,4);wav.write('WAVEfmt ',8);wav.writeUInt32LE(16,16);wav.writeUInt16LE(1,20);wav.writeUInt16LE(1,22);wav.writeUInt32LE(8000,24);wav.writeUInt32LE(16000,28);wav.writeUInt16LE(2,32);wav.writeUInt16LE(16,34);wav.write('data',36);wav.writeUInt32LE(160,40);for(let i=44;i<wav.length;i+=2)wav.writeInt16LE(i%4===0?1000:-1000,i);
const media={type:'audio/wav',base64:wav.toString('base64')};
const reads=[
 ['ikant_memory_view',{session:S}],
 ['ikant_forget_preview',{session:S,id:'missing'}],
 ['ikant_schedule_preview',{session:S,id:'task1',description:'Read the report',dueAt:'2030-01-01T00:00:00.000Z'}],
 ['ikant_due',{session:S,now:'2030-01-02T00:00:00.000Z'}],
 ['ikant_perceive',{media}],
 ['ikant_long_plan',{text:'Plan a study for the next year'}],
 ['ikant_replan_preview',{text:'Plan a study for the next year',checkpoint:'scope',outcome:'FAIL'}]
];
const event=(action,data)=>({event:'capability',action,data,ack:ACK});
const q=(text,requestId,extra={})=>({text,requestId,session:S,...extra});
test('Access frozen: provenance, no new core or writer, no public promotion',()=>{
 const manifest=loadSourceManifest();
 const pin=(path,previous)=>{for(const epoch of [manifest.constitutional_integrity_source_transitions,manifest.experimental_self_source_transitions,manifest.method_effect_source_transitions,manifest.deductive_class_source_transitions]){const row=epoch.files.find(x=>x.path===path);if(!row)continue;assert.equal(row.previous_active_blob_sha,previous);assert.equal(git('rev-parse',epoch.source_base_sha+':'+path),previous);previous=row.allowed_blob_sha;}return resolveEngineeringPin(manifest,path,previous);};
 assert.equal(git('hash-object','test/functional-access.test.mjs'),pin('test/functional-access.test.mjs',c.oracle_blob));
 assert.equal(git('rev-parse',c.base+'^{tree}'),c.base_tree);
 for(const [p,sha] of Object.entries(c.unchanged_blobs))assert.equal(git('hash-object',p),pin(p,sha));
 assert.equal(c.external,'BLOCKED_EXTERNAL');
});
test('Access reads: seven common read/preview operations, no state write',async()=>{
 const v=new StateVault(),w=new StateVault(),m=createMcpRuntime({vault:v,principal:P}),h=createSessionChatRuntime({vault:w,principal:P});
 try{
  await m.callTool('ikant_turn',q('Explain a planning problem','first'));
  await h.turn(q('Explain a planning problem','first'));
  const before=structuredClone(w.load(P,S));
  for(const [name,args] of reads){
   const b=await m.callTool(name,args),a=await h.capability(event(name,args));
   assert.equal(a.status,'PASS_SCOPED');assert.equal(a.new_turn,false);assert.equal(a.answer,null);assert.equal(a.oneshell,null);
   assert.deepEqual(a.projection,b,name);if(name==='ikant_forget_preview'){assert.equal(b.executed,false);assert.equal(b.authorization,'TRUSTED_USER_ACTION_REQUIRED');}if(name==='ikant_schedule_preview'){assert.equal(b.persisted,false);assert.equal(b.executed,false);}assert.deepEqual(w.load(P,S),before);assert.deepEqual(v.load(P,S),before);
  }
  for(const bad of [{...event(reads[0][0],reads[0][1]),ack:'YES'},event('ikant_export',{session:S}),event('ikant_memory_view',{session:S,principal:'foreign'}),event('ikant_schedule_preview',{...reads[2][1],approved:true}),event('ikant_memory_view',{session:'bad:scope'})])
   await assert.rejects(async()=>h.capability(bad));
  assert.deepEqual(w.load(P,S),before);
 }finally{h.close();v.close();}
});
test('Access advanced: media and attributed feedback use actual core with identical receipts',async()=>{
 const v=new StateVault(),w=new StateVault(),m=createMcpRuntime({vault:v,principal:P,allowFeedback:true}),h=createSessionChatRuntime({vault:w,principal:P,allowAdvanced:true,allowFeedback:true});
 try{
  const first=q('Explain the limits of perception','first',{media});
  const b=await m.callTool('ikant_turn',first),a=await h.advancedTurn(first);
  assert.equal(a.answer,b.answer);assert.deepEqual(a.receipt,b.receipt);assert.ok(a.receipt.media_sha256);assert.deepEqual(w.load(P,S),v.load(P,S));
  const next=q('Reconsider that explanation','second',{feedback:{turn:1,requestId:'first',correct:false}});
  const d=await h.advancedTurn(next),e=await m.callTool('ikant_turn',next);
  assert.deepEqual(d.receipt,e.receipt);assert.equal(d.answer,e.answer);assert.deepEqual(w.load(P,S),v.load(P,S));
  assert.equal((await h.advancedTurn(next)).status,'ALREADY_APPLIED');
  await assert.rejects(()=>h.advancedTurn({...next,feedback:{...next.feedback,correct:true}}));
  assert.ok(!JSON.stringify(w.load(P,S)).includes(media.base64));
 }finally{h.close();v.close();}
});
test('Access denial: advanced opt-in, sharing, feedback and identity fail closed',async()=>{
 const h=createSessionChatRuntime({principal:P}),g=createSessionChatRuntime({principal:P,allowAdvanced:true});
 try{
  await assert.rejects(()=>h.advancedTurn(q('Describe media','a',{media})));
  for(const x of [q('Describe media','a',{media,shareMedia:true}),q('Recall previous information','a',{shareMemory:true}),q('Review','a',{feedback:{turn:1,correct:true}}),q('Remember','a',{remember:true}),q('Review','a',{principal:'foreign'}),q('Review','a',{persist:true,media})])
   await assert.rejects(()=>g.advancedTurn(x));
  assert.equal(g.vault.load(P,S).seq,0);assert.equal(h.vault.load(P,S).seq,0);
  await g.turn(q('Explain a concept','prior'));const before=structuredClone(g.vault.load(P,S));
  await assert.rejects(()=>g.advancedTurn(q('Reconsider','denied',{feedback:{turn:1,requestId:'prior',correct:false}})));
  assert.deepEqual(g.vault.load(P,S),before);
 }finally{h.close();g.close();}
});
test('Access bundle: same current verified ZIP exposes read and advanced event without MCP',()=>{
 const dir=mkdtempSync(join(tmpdir(),'ikant-functional-'));
 try{
  const p=buildFromGit(),stage=join(dir,'stage'),zip=join(dir,'handoff.zip'),dest=join(dir,'verified');
  stagePayload(p.payload,stage);
  execFileSync('python3',['scripts/test-handoff-zip.py',stage,zip,'valid']);
  execFileSync('python3',['scripts/verify-session-handoff.py',zip,p.head,createHash('sha256').update(readFileSync(zip)).digest('hex'),dest]);
  const prompt=readFileSync(join(dest,'project/PROMPT.md'),'utf8');
  assert.match(prompt,/Capability routing/);assert.match(prompt,/capability/);assert.match(prompt,/advanced_turn/);assert.ok(Buffer.byteLength(prompt)<=8000);
  assert.equal(p.payload.has('src/server.mjs'),false);
  const a=spawnSync(process.execPath,['src/session-bootstrap.mjs','--run',p.head,join(dest,'source-lock.json')],{cwd:dest,encoding:'utf8',timeout:30000,input:[event('ikant_perceive',{media}),{event:'advanced_turn',...q('Describe perception','a',{media})},event('ikant_memory_view',{session:S})].map(x=>JSON.stringify(x)).join('\n')+'\n',env:{...process.env,IKANT_SESSION_PROVIDER_ENABLED:'0',IKANT_SESSION_ALLOW_DURABLE:'0',IKANT_SESSION_DB_PATH:'',IKANT_SESSION_ALLOW_ADVANCED:'1'}});
  assert.equal(a.status,0,a.stderr);const lines=a.stdout.trim().split('\n').map(JSON.parse);
  assert.equal(lines.length,4);assert.equal(lines[1].status,'PASS_SCOPED');assert.equal(lines[1].new_turn,false);
  assert.equal(lines[2].status,'PASS_SCOPED');assert.ok(lines[2].receipt.media_sha256);assert.equal(lines[2].answer,lines[2].oneshell.slots.A);
  assert.equal(lines[3].status,'PASS_SCOPED');assert.equal(lines[3].mcp_invoked,false);
 }finally{rmSync(dir,{recursive:true,force:true});}
});

test('Access authorized: durable recall and provider context need both grants and matching receipt',async()=>{
 const v=new StateVault({dbPath:':memory:'}),w=new StateVault({dbPath:':memory:'}),seenM=[],seenS=[];
 const m=createMcpRuntime({vault:v,principal:P,allowPersistentWrites:true,allowProviderMemory:true,allowProviderMedia:true,provider:async p=>(seenM.push(p),'Risposta delimitata')});
 const h=createSessionChatRuntime({vault:w,principal:P,allowDurable:true,allowAdvanced:true,allowProviderMemory:true,allowProviderMedia:true,provider:async p=>(seenS.push(p),'Risposta delimitata')});
 try{
  const first=q('Ricorda geometria','remember',{remember:true});
  const a=await h.advancedTurn(first),b=await m.callTool('ikant_turn',first);
  assert.equal(a.persistence.durable,true);assert.deepEqual(a.receipt,b.receipt);assert.ok(w.load(P,S).episodes.some(x=>x.text.includes('geometria')));
  const second=q('Ricordi geometria?','share',{remember:true,shareMemory:true,media,shareMedia:true});
  const d=await h.advancedTurn(second),e=await m.callTool('ikant_turn',second);
  assert.deepEqual(d.receipt,e.receipt);assert.deepEqual(w.load(P,S),v.load(P,S));
  assert.deepEqual(seenS,seenM);assert.ok(seenS.at(-1).context.some(x=>x.text.includes('geometria')));
  assert.ok(!JSON.stringify(seenS).includes(media.base64));assert.equal(d.permissions.material_action,false);
 }finally{h.close();v.close();}
});
