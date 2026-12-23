import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,mkdtempSync,rmSync,statSync,mkdirSync,writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {execFileSync,spawnSync} from 'node:child_process';
import {join,resolve,dirname} from 'node:path';
import {tmpdir} from 'node:os';
import {fileURLToPath} from 'node:url';
import {createSessionChatRuntime} from '../src/session-chat.mjs';
import {ONESHELL_BRAND} from '../src/oneshell-visual.mjs';
import {verifiedArtifactLink} from '../scripts/build-session-handoff.mjs';
import {inspectSessionChatReadiness} from '../scripts/session-chat-readiness.mjs';

const ROOT=resolve(fileURLToPath(new URL('..',import.meta.url)));
const HEAD=()=>execFileSync('git',['rev-parse','HEAD'],{cwd:ROOT,encoding:'utf8'}).trim();
const ACK='CALLER_REQUESTED_LOCAL_HYPOTHESIS_ONLY';
function runHostIngress(events,{dbPath=null,grant=false}={}){
 const env={...process.env,IKANT_SESSION_ALLOW_DURABLE:grant?'1':'',
  IKANT_SESSION_DB_PATH:dbPath??'',IKANT_SESSION_PROVIDER_ENABLED:'0'};
 const child=spawnSync(process.execPath,
  ['src/session-bootstrap.mjs','--host-ingress',HEAD()],
  {cwd:ROOT,env,encoding:'utf8',
   input:events.map(x=>JSON.stringify(x)).join('\n')+'\n',timeout:30000});
 assert.equal(child.status,0,child.stderr||String(child.error));
 const lines=child.stdout.trim().split('\n').filter(Boolean).map(JSON.parse);
 assert.equal(lines[0].schema,'ikant-session-bootstrap-receipt/1');
 assert.equal(lines[0].status,'PASS_SCOPED');
 return lines.slice(1);
}
test('K4E FIVE 00: five authoritative AND-DoD leaves, no hidden native ChatGPT acceptance',()=>{
 const actual=inspectSessionChatReadiness();
 assert.equal(actual.status,'PASS_SCOPED',JSON.stringify(actual.errors));
 assert.equal(actual.scope,'SOURCE_ONLY_NOT_CHATGPT');
 assert.equal(actual.external,'BLOCKED_EXTERNAL');
 assert.deepEqual(actual.priority_ids,['P1.K2','P1.DIARY','P1.ONESH','P2.HANDOFF','P2.RESTART']);
});
test('K4E FIVE 01: K2 explicit local command, consumed next turn and reversible delta; no Host A',async()=>{
 const r=createSessionChatRuntime();
 const cmd=(action,data,requestId)=>({event:'k2_command',action,data,requestId,
   session:'field',ack:ACK});
 const claim='Domani piovera';
 try{
  const a=await r.command(cmd('ADD_EVIDENCE',
   {claimId:'weather',statement:claim,sourceId:'doc1',sourceBody:'Prognosi attribuita',
    sourceType:'document',observedAt:'2026-11-28T10:00:00.000Z'},'e1'));
  const p=await r.command(cmd('PRECOMMIT',
   {forecastId:'w1',claimId:'weather',committedAt:'2026-11-28T10:00:00.000Z',
    resolveAfter:'2026-11-29T10:00:00.000Z'},'p1'));
  const o=await r.command(cmd('RECONCILE',
   {forecastId:'w1',claimId:'weather',observed:'NO',
    observedAt:'2026-11-29T11:00:00.000Z',receivedAt:'2026-11-29T11:00:00.000Z',
    sourceId:'doc2',sourceBody:'Rilevazione attribuita: asciutto'},'o1'));
  const d=await r.command(cmd('APPLY_DELTA',{forecastId:'w1'},'d1'));
  for(const e of [a,p,o,d]){
   assert.equal(e.status,'PASS_SCOPED');assert.equal(e.answer,null);
   assert.equal(e.oneshell,null);assert.equal(e.external_truth,'NOT_ATTESTED');
  }
  const turn=await r.turn({text:claim,requestId:'real-turn',session:'field'});
  assert.equal(turn.status,'PASS_SCOPED');
  assert.equal(turn.oneshell.slots.A,turn.answer);
  assert.equal(turn.visual.slots.A,turn.answer);
  const replay=await r.turn({text:claim,requestId:'real-turn',session:'field'});
  assert.equal(replay.status,'ALREADY_APPLIED');assert.equal(replay.answer,null);
  const undo=await r.command(cmd('REVERT_DELTA',{deltaId:d.projection.delta_id},'undo'));
  assert.equal(undo.status,'PASS_SCOPED');
  assert.equal(r.vault.load('session-chat-local','field').cognitiveDeltas[0].status,'REVERTED');
  await assert.rejects(r.command({...cmd('ADD_EVIDENCE',{claimId:'bad'},'bad'),ack:'FORGED'}),/K2_COMMAND_ACK_REQUIRED/);
 }finally{r.close();}
});
test('K4E FIVE 02: OneShell canonical logo bytes, exactly six unchanged regions',async()=>{
 const brand=readFileSync(join(ROOT,ONESHELL_BRAND.logo_path));
 const hash=createHash('sha256').update(brand).digest('hex');
 assert.equal(hash,ONESHELL_BRAND.logo_sha256);
 assert.equal(brand.subarray(0,8).toString('hex'),'89504e470d0a1a0a');
 const r=createSessionChatRuntime();
 try{
  const turn=await r.turn({text:'Chi sei?',requestId:'logo-case',session:'visual'});
  assert.deepEqual(Object.keys(turn.oneshell.slots),['ESITO','A','B','PROVA','EDGE','NEXT']);
  assert.equal(turn.oneshell.slots.A,turn.answer);
  assert.equal(turn.visual.slots.A,turn.answer);
  assert.equal(turn.native_chat_delivery,'NOT_ATTESTED');
 }finally{r.close();}
});
test('K4E FIVE 03: only exact-HEAD unexpired authenticated ZIP link, never forged public access',()=>{
 const head='a'.repeat(40),repo='Luke883i/iKant-EDU';
 const run={id:45882400136,name:'Conversation Handoff Package',path:'.github/workflows/session-handoff.yml',repository:{full_name:repo},head_sha:head,head_branch:'main',
   status:'completed',conclusion:'success'};
 const artifact={id:400001,name:'ikant-session-'+head,expired:false,
  expires_at:'2026-12-11T00:00:00Z',digest:'sha256:'+'e'.repeat(64),
  workflow_run:{id:run.id,head_sha:head,head_branch:'main'}};
 const base={run,artifact,pinnedHead:head,asOf:'2026-11-26T20:20:00Z'};
 const a=verifiedArtifactLink(base);
 assert.equal(a.access,'GITHUB_LOGIN_REQUIRED');
 assert.equal(a.direct_file_access,'NOT_ATTESTED');
 for(const damaged of [
  {...base,pinnedHead:'f'.repeat(40)},
  {...base,asOf:'2026-12-12T00:00:00Z'},
  {...base,artifact:{...artifact,expired:true}},
  {...base,artifact:{...artifact,digest:null}}
 ])assert.throws(()=>verifiedArtifactLink(damaged),/ARTIFACT_METADATA_NOT_VERIFIED/);
 const workflow=readFileSync(join(ROOT,'.github/workflows/session-handoff.yml'),'utf8');
 assert.match(workflow,/schedule:\s*\n\s*-\s*cron:\s*'17 4 \* \* 1'/);
 assert.match(workflow,/workflow_dispatch:/);
});
test('K4E FIVE 04: separate real Node process restarts recover only explicit SQLite consent',{timeout:120000},()=>{
 const temp=mkdtempSync(join(tmpdir(),'ikant-five-recovery-'));
 try{
  const ephemeral={text:'Prima',requestId:'ephemeral',session:'restart'};
  const first=runHostIngress([ephemeral]);
  const second=runHostIngress([ephemeral]);
  assert.equal(first[0].status,'PASS_SCOPED');
  assert.equal(second[0].status,'PASS_SCOPED');
  assert.equal(first[0].owner_receipt.turn,1);
  assert.equal(second[0].owner_receipt.turn,1);
  // A user-provided persist flag never grants durable storage.
  const refused=runHostIngress([{...ephemeral,persist:true}]);
  assert.equal(refused[0].status,'NO_VERIFIED_OWNER_ANSWER');
  assert.equal(refused[0].oneshell.slots.A,'');
  const dbPath=join(temp,'state.sqlite');
  const durable={text:'Prima',requestId:'approved-1',session:'approved',persist:true};
  const grantedFirst=runHostIngress([durable],{dbPath,grant:true});
  assert.equal(grantedFirst[0].status,'PASS_SCOPED');
  assert.equal(grantedFirst[0].owner_receipt.turn,1);
  const retryAndSecond=runHostIngress([durable,{...durable,text:'Seconda',requestId:'approved-2'}],{dbPath,grant:true});
  assert.equal(retryAndSecond.length,2);
  assert.equal(retryAndSecond[0].status,'NO_VERIFIED_OWNER_ANSWER');
  assert.equal(retryAndSecond[0].oneshell.slots.A,'');
  assert.equal(retryAndSecond[1].status,'PASS_SCOPED');
  assert.equal(retryAndSecond[1].owner_receipt.turn,2);
  assert.equal(statSync(dbPath).mode&0o777,0o600);
 }finally{rmSync(temp,{recursive:true,force:true});}
});

// Former stand-alone physical runner, now a target-native independent test.
import {inspectSessionChatReadiness as inspectReadiness,FIELD_FILES} from '../scripts/session-chat-readiness.mjs';

test('SEMANTIC_REFACTOR physical source mutants: eight real bytes changes must be killed',()=>{
 const cases=[
  {id:'M1_K2',path:'src/session-chat.mjs',from:'runHostLanguageLines',to:'runHostLanguageLines_REMOVED'},
  {id:'M2_DIARY',path:'src/cognitive-backlog.mjs',from:'verifyCognitiveDiaryHostHandoff',to:'verifyCognitiveDiaryHostHandoff_REMOVED'},
  {id:'M3_BRAND',path:'src/oneshell-visual.mjs',from:'logo_sha256',to:'logo_digest_removed'},
  {id:'M4_SCHEDULE',path:'.github/workflows/session-handoff.yml',from:"cron: '17 4 * * 1'",to:"cron: '17 4 * * 2'"},
  {id:'M4_AUTH',path:'scripts/build-session-handoff.mjs',from:'GITHUB_LOGIN_REQUIRED',to:'PUBLIC_WITHOUT_AUTH'},
  {id:'M5_SQLITE',path:'src/store.mjs',from:'refreshDurableSnapshot',to:'refreshDurableSnapshot_REMOVED'},
  {id:'M5_CONSENT',path:'project/INSTALL_SESSION_CHAT.md',from:'IKANT_SESSION_ALLOW_DURABLE=1',to:'IKANT_SESSION_ALLOW_DURABLE=0'},
  {id:'M0_CONTRACT',path:'contracts/session-chat-readiness-dod.json',from:'P2.RESTART',to:'P2.FORGED'}
 ];
 const misses=[];
 for(const item of cases){
  const dir=mkdtempSync(join(tmpdir(),'ikant-five-mutant-'));
  try{
   for(const file of FIELD_FILES){
    const dest=join(dir,file);mkdirSync(dirname(dest),{recursive:true});
    writeFileSync(dest,readFileSync(join(ROOT,file)));
   }
   const target=join(dir,item.path),original=readFileSync(target,'utf8');
   if(!original.includes(item.from)){misses.push(item.id+':PREIMAGE_MISSING');continue;}
   writeFileSync(target,original.replaceAll(item.from,item.to));
   const observed=inspectReadiness({root:dir});
   if(observed.status!=='REFUTED'||observed.errors.length===0)
    misses.push(item.id+':SURVIVED');
  }finally{rmSync(dir,{recursive:true,force:true});}
 }
 assert.equal(misses.length,0,'survivors='+JSON.stringify(misses));
 assert.equal(cases.length,8);
});


test('SEMANTIC_REFACTOR Cartesian registry covers tracked files and complete declared finite axes; stale consumers forbidden',()=>{
 const spec=JSON.parse(readFileSync(join(ROOT,'contracts/architecture-refactor-dod.json'),'utf8'));
 assert.equal(spec.schema,'ikant-architecture-refactor-reticulum/1');
 assert.equal(spec.baseline.source_tree,'616d2dadd603fe112e961482708b3ea9c045cc7e');
 const all=execFileSync('git',['ls-files','-z'],{cwd:ROOT}).toString('utf8').split('\0').filter(Boolean);
 const axes=spec.finite_cartesian_model.axes;
 const sizes=Object.values(axes).map(x=>{assert.ok(Array.isArray(x)&&x.length>0);return x.length});
 const modelCells=sizes.reduce((a,b)=>a*b,all.length);
 assert.equal(spec.finite_cartesian_model.baseline_logical_cells,307*4*5*3*2);
 // Enumerate every finite question tuple, not merely multiply axis lengths.
 // This is NOT execution of every program, a source mutation or a PASS oracle.
 for(const values of Object.values(axes))
  assert.equal(new Set(values).size,values.length,'repeated Cartesian axis label');
 const [operations,consumers,evidence,counterexamples]=Object.values(axes);
 const enumerated=new Set(),byEvidence=Object.fromEntries(evidence.map(x=>[x,0]));
 for(const path of all)
  for(const operation of operations)
   for(const consumer of consumers)
    for(const layer of evidence)
     for(const counterexample of counterexamples){
      const key=JSON.stringify([path,operation,consumer,layer,counterexample]);
      assert.ok(!enumerated.has(key),'duplicate Cartesian question');
      enumerated.add(key);
      byEvidence[layer]++;
     }
 assert.equal(enumerated.size,modelCells,'finite Cartesian product must be fully traversed');
 for(const layer of evidence)
  assert.equal(byEvidence[layer],all.length*operations.length*consumers.length*counterexamples.length);
 assert.equal(modelCells,all.length*120,'finite model enumerated, not executed');
 for(const old of spec.slices[0].old_paths)assert.ok(!all.includes(old),'stale path: '+old);
 for(const fresh of spec.slices[0].new_paths)assert.ok(all.includes(fresh),'missing canonical path: '+fresh);
 // Physically scan every tracked textual consumer. A historical path may be cited
 // only in this formal migration record, never in an active source/CI/docs/test.
 for(const path of all){
  if(path==='contracts/architecture-refactor-dod.json'||path.endsWith('.png'))continue;
  const content=readFileSync(join(ROOT,path),'utf8');
  for(const old of spec.slices[0].old_paths)
   assert.ok(!content.includes(old),'unmigrated consumer: '+path+' => '+old);
 }
 assert.equal(spec.acceptance.EXTERNAL,'BLOCKED_EXTERNAL');
 assert.ok(spec.blocked_slices.length>=5,'unknown external consumers cannot be silently deleted');
});
