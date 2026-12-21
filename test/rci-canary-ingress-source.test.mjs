import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,cpSync,copyFileSync,mkdirSync,rmSync,readFileSync,writeFileSync,symlinkSync} from 'node:fs';
import {join,dirname} from 'node:path';
import {tmpdir} from 'node:os';
import {fileURLToPath} from 'node:url';
import {execFileSync,spawnSync,spawn} from 'node:child_process';
import {once} from 'node:events';
import {createInterface} from 'node:readline';
import {SOURCE_FILES,prepareCheckoutFocusSource} from '../src/session-bootstrap.mjs';
import {fixture,configure,stateFor,P,S,HEAD,CLAIM,TEXT} from './rci-canary-fixture.mjs';
import {createSessionChatRuntime} from '../src/session-chat.mjs';
import {sha256} from '../src/focus-trust-policy.mjs';
const ROOT=fileURLToPath(new URL('../',import.meta.url));
function checkout(){
 const dir=mkdtempSync(join(tmpdir(),'rci-ingress-source-'));
 const git=(...args)=>execFileSync('git',args,{cwd:dir,encoding:'utf8',stdio:['ignore','pipe','pipe']}).trim();
 try{
  cpSync(join(ROOT,'src'),join(dir,'src'),{recursive:true});
  for(const path of SOURCE_FILES.filter(p=>!p.startsWith('src/'))){mkdirSync(dirname(join(dir,path)),{recursive:true});copyFileSync(join(ROOT,path),join(dir,path));}
  git('init','-q');git('add','--force','.');git('-c','user.name=Synthetic Lab','-c','user.email=synthetic@example.invalid','-c','commit.gpgsign=false','commit','-qm','Local synthetic source snapshot; no remote provenance');
  return {dir,head:git('rev-parse','HEAD'),tree:git('rev-parse','HEAD^{tree}'),git,close:()=>rmSync(dir,{recursive:true,force:true})};
 }catch(error){rmSync(dir,{recursive:true,force:true});throw error;}
}
function config(head){return {IKANT_FOCUS_MODE:'CANARY',...(head===undefined?{}:{IKANT_RUNNING_SOURCE_HEAD:head})};}
function denied(dir,head){const env=config(head);const a=prepareCheckoutFocusSource({directory:dir,env});assert.equal(a.status,'BASELINE_ONLY');assert.equal(env.IKANT_RUNNING_SOURCE_HEAD,undefined);return a.reason;}
test('CANARY checkout ingress binds actual source, including non-handoff modules, fails closed on drift',()=>{
 const r=checkout();try{
  const env=config();const a=prepareCheckoutFocusSource({directory:r.dir,env});assert.equal(a.status,'SOURCE_VERIFIED_SCOPED');assert.equal(a.head,r.head);assert.equal(a.tree,r.tree);assert.equal(env.IKANT_RUNNING_SOURCE_HEAD,r.head);assert.equal(Object.keys(env).length,2);
  assert.equal(denied(r.dir,HEAD),'RUNNING_SOURCE_HEAD_MISMATCH');
  const wrongRender=config();assert.equal(prepareCheckoutFocusSource({directory:r.dir,env:wrongRender,expectedHead:HEAD}).status,'BASELINE_ONLY');assert.equal(wrongRender.IKANT_RUNNING_SOURCE_HEAD,undefined);
  const path=join(r.dir,'src/render-ingress.mjs'),bytes=readFileSync(path);writeFileSync(path,Buffer.concat([bytes,Buffer.from('\n// mutation\n')]));assert.equal(denied(r.dir,r.head),'FOCUS_INGRESS_SOURCE_DRIFT');writeFileSync(path,bytes);
  const extra=join(r.dir,'src/extra.mjs');writeFileSync(extra,'export default 0');assert.equal(denied(r.dir,r.head),'FOCUS_INGRESS_SOURCE_INVENTORY');rmSync(extra);
  rmSync(path);symlinkSync('server.mjs',path);assert.equal(denied(r.dir,r.head),'SOURCE_UNTRUSTED_FILE');rmSync(path);writeFileSync(path,bytes);
  const core=join(r.dir,'src/core.mjs'),old=readFileSync(core);writeFileSync(core,Buffer.concat([old,Buffer.from('\n// drift\n')]));assert.equal(denied(r.dir,r.head),'SOURCE_TRACKED_DIRTY');writeFileSync(core,old);
  // A local replace ref may redirect Git tree reads while leaving the declared
  // commit ID intact. The verifier must read original objects, not the alias.
  const substituted=Buffer.concat([bytes,Buffer.from('\n// replacement tree\n')]);writeFileSync(path,substituted);r.git('add','src/render-ingress.mjs');r.git('-c','user.name=Synthetic Lab','-c','user.email=synthetic@example.invalid','-c','commit.gpgsign=false','commit','-qm','Mutated replacement');const replacement=r.git('rev-parse','HEAD');r.git('reset','--hard',r.head);r.git('replace',r.head,replacement);writeFileSync(path,substituted);assert.equal(denied(r.dir,r.head),'FOCUS_INGRESS_SOURCE_DRIFT');r.git('replace','-d',r.head);writeFileSync(path,bytes);
  const inactive={IKANT_FOCUS_MODE:'SHADOW',IKANT_RUNNING_SOURCE_HEAD:HEAD};assert.equal(prepareCheckoutFocusSource({directory:r.dir,env:inactive}).status,'NOT_REQUESTED');assert.equal(inactive.IKANT_RUNNING_SOURCE_HEAD,HEAD);
  rmSync(join(r.dir,'.git'),{recursive:true});assert.equal(denied(r.dir,r.head),'FOCUS_INGRESS_SOURCE_NOT_VERIFIED');
 }finally{r.close();}
});
const records=[{claimId:'beta',statement:CLAIM,sourceId:'beta-source',sourceType:'document',relation:'SUPPORT'},{claimId:'alpha',statement:'Case Alpha shows a disputed operational record',sourceId:'alpha-source',sourceType:'document',relation:'CONTRADICT'}];
const args={text:TEXT,session:S,requestId:'canary',persist:false};
const rpc=(name,a,id)=>({jsonrpc:'2.0',id,method:'tools/call',params:{name,arguments:a}});
const lines=items=>items.map(x=>JSON.stringify(x)).join('\n')+'\n';
function run(r,argv,items){const child=spawnSync(process.execPath,argv,{cwd:r.dir,env:{...process.env},input:lines(items),encoding:'utf8',timeout:15000,maxBuffer:8*1024*1024});assert.equal(child.status,0,child.stderr);return {events:child.stdout.trim().split('\n').map(l=>JSON.parse(l)),stderr:child.stderr};}
test('CANARY actual MCP stdio CLI uses authenticated local source; mismatched declared head falls back',()=>{
 const r=checkout(),f=fixture();try{
  const s=stateFor(),items=[...records.map((record,i)=>rpc('ikant_evidence',{...record,session:S},i+1)),rpc('ikant_turn',args,3),rpc('ikant_turn',args,4)];
  f.install(s,TEXT,{head:r.head,now:new Date().toISOString(),nonce:'stdio'});process.env.IKANT_PRINCIPAL=P;let result=run(r,['src/server.mjs','stdio'],items);const admitted=result.events[2].result.structuredContent;assert.equal(admitted.plan.mode,'ANSWER');assert.equal(admitted.answer,admitted.oneshell.slots.A);assert.equal(result.events[3].result.structuredContent.status,'ALREADY_APPLIED');assert.equal(f.count(),1);
  f.install(s,TEXT,{head:HEAD,now:new Date().toISOString(),nonce:'forged-head'});process.env.IKANT_PRINCIPAL=P;result=run(r,['src/server.mjs','stdio'],items);assert.match(result.stderr,/CANARY_BASELINE_ONLY: RUNNING_SOURCE_HEAD_MISMATCH/);assert.equal(result.events[2].result.structuredContent.plan.mode,'VERIFY');assert.equal(f.count(),1);
 }finally{f.close();r.close();}
});
const k2=records.map((record,i)=>({event:'k2_command',action:'ADD_EVIDENCE',data:record,session:S,requestId:'seed-'+i,ack:'CALLER_REQUESTED_LOCAL_HYPOTHESIS_ONLY'}));
async function sessionState(){configure();const rt=createSessionChatRuntime();try{for(const req of k2)assert.equal((await rt.command(req)).status,'PASS_SCOPED');return rt.vault.load('session-chat-local',S);}finally{rt.close();}}
test('CANARY verified local checkout bootstrap --run consumes exact signed focus and original A',async()=>{
 const r=checkout(),f=fixture();try{const s=await sessionState();f.install(s,TEXT,{principal:'session-chat-local',head:r.head,now:new Date().toISOString(),nonce:'direct-node'});const x=run(r,['src/session-bootstrap.mjs','--run',r.head],[...k2,args,args]);assert.equal(x.events[0].status,'PASS_SCOPED');assert.equal(x.events[0].expected_head,r.head);const a=x.events[3];assert.equal(a.status,'PASS_SCOPED');assert.equal(a.answer,a.oneshell.slots.A);assert.equal(a.answer,a.visual.slots.A);assert.match(a.answer,/Next, clarify the most decision-relevant missing information/);assert.equal(x.events[4].status,'ALREADY_APPLIED');assert.equal(f.count(),1);}
 finally{f.close();r.close();}
});
test('CANARY actual verified Host Language relay, correlated completion, original owner A and same-ID replay', {timeout:20000},async()=>{
 const r=checkout(),f=fixture();let child;
 try{
  const s=await sessionState();f.install(s,TEXT,{principal:'session-chat-local',head:r.head,now:new Date().toISOString(),nonce:'host-language'});process.env.IKANT_DIARY_AUTO_ENABLED='0';
  child=spawn(process.execPath,['src/session-bootstrap.mjs','--host-language',r.head],{cwd:r.dir,env:{...process.env},stdio:['pipe','pipe','pipe']});const close=once(child,'close');let stderr='';child.stderr.on('data',x=>stderr+=x);const rd=createInterface({input:child.stdout})[Symbol.asyncIterator]();
  const next=async()=>{const v=await rd.next();assert(!v.done,stderr);return JSON.parse(v.value);};const send=x=>child.stdin.write(JSON.stringify(x)+'\n');
  const intro=await next();assert.equal(intro.status,'PASS_SCOPED');assert.equal(intro.expected_head,r.head);
  send({event:'diary_opt_out',session:S,ack:'CALLER_REQUESTED_NO_DIARY'});assert.equal((await next()).status,'OPTED_OUT');
  for(const cmd of k2){send(cmd);assert.equal((await next()).status,'PASS_SCOPED');}
  send({event:'turn',...args});const pending=await next();assert.equal(pending.event,'host_language_request');assert.equal(pending.source_head,r.head);assert.equal(f.count(),1);
  // Fixed synthetic provider text, never an independent quality/authorization witness.
  const answer='Attributed evidence conflicts: verify before concluding. The claim is not independently verified.';
  send({event:'host_completion',requestId:pending.requestId,challenge:pending.challenge,prompt_sha256:pending.prompt_sha256,answer});const a=await next();assert.equal(a.status,'PASS_SCOPED');assert.equal(a.owner_receipt.answer_sha256,sha256(a.oneshell.slots.A));assert.equal(a.oneshell.slots.A,a.visual.slots.A);assert.equal(a.owner_receipt.request_id,args.requestId);assert.equal(a.owner_receipt.provider_invoked,true);assert.match(a.oneshell.slots.A,/not independently verified/);assert.equal(f.count(),1);
  // Diary opt-out may produce a separate explicit no-document observation.
  const delivery=await next();assert.equal(delivery.status,'DOCUMENT_NOT_CREATED');
  send({event:'turn',...args});const replay=await next();assert.equal(replay.owner_status,'ALREADY_APPLIED');assert.equal(replay.oneshell.slots.A,'');assert.equal(f.count(),1);
  child.stdin.end();assert.equal((await close)[0],0,stderr);
 }finally{if(child&&child.exitCode===null)child.kill();f.close();r.close();}
});
