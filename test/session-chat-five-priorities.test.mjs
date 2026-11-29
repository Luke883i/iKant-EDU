import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,mkdtempSync,rmSync,statSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {execFileSync,spawnSync} from 'node:child_process';
import {join,resolve} from 'node:path';
import {tmpdir} from 'node:os';
import {fileURLToPath} from 'node:url';
import {createSessionChatRuntime} from '../src/session-chat.mjs';
import {ONESHELL_BRAND} from '../src/oneshell-visual.mjs';
import {verifiedArtifactLink} from '../scripts/build-session-handoff.mjs';
import {inspectSessionChatFive} from '../scripts/session-chat-five-check.mjs';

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
 const actual=inspectSessionChatFive();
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
 const run={id:45882400136,repository:{full_name:repo},head_sha:head,
   status:'completed',conclusion:'success'};
 const artifact={id:400001,name:'ikant-session-'+head,expired:false,
  expires_at:'2026-12-11T00:00:00Z',digest:'sha256:'+'e'.repeat(64),
  workflow_run:{id:run.id,head_sha:head}};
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
