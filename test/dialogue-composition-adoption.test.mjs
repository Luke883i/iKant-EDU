import {loadSourceManifest} from '../scripts/recurrent-integral-completion.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync,mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {execFileSync,spawnSync} from 'node:child_process';
import {cognitiveTurn,verifyLocalTurnReceipt,addEvidence,retractSourceFamily,initialState} from '../src/core.mjs';
import {StateVault} from '../src/store.mjs';
import {createSessionChatRuntime,advancedFingerprint} from '../src/session-chat.mjs';
import {createMcpRuntime,TOOLS} from '../src/server.mjs';
import {buildFromGit,stagePayload} from '../scripts/build-session-handoff.mjs';
const P='composition_owner',S='lesson',NOW='2026-11-28T00:00:00.000Z';
const sha=x=>createHash('sha256').update(x).digest('hex');
const git=(...args)=>execFileSync('git',args,{encoding:'utf8'}).trim();
const BASE='16cdf7e21b32972fab172f96560a983e16d544b9';
const mode=async(value,fn)=>{const prev=process.env.IKANT_COMPOSITION_MODE;process.env.IKANT_COMPOSITION_MODE=value;try{return await fn();}finally{if(prev===undefined)delete process.env.IKANT_COMPOSITION_MODE;else process.env.IKANT_COMPOSITION_MODE=prev;}};
const source=(id,statement,relation='SUPPORT',extra={})=>({claimId:id,statement,sourceId:id,sourceType:'user',relation,sourceBody:'attributed source '+id,observedAt:NOW,...extra});
const add=(state,data)=>addEvidence(state,data,P,S).state;
const fact=(model,a,r,b,italian=false)=>italian?`Nel modello ${model}, ${a} ${r} ${b}.`:`In model ${model}, ${a} ${r} ${b}.`;
const query=(m,a,b,license='',it=false)=>it?`Nel modello transitivo ${m}${license}, ${a} dipende da ${b}?`:`In transitive model ${m}${license}, does ${a} depend on ${b}?`;
const answerStatus=(answer,it=false)=>{const prefix=it?['Nel modello dichiarato esiste una derivazione supportata.','Nel modello dichiarato la conclusione e contestata.','Le evidenze dichiarate non determinano la conclusione.']:['In the stated model a supported derivation exists.','In the stated model the conclusion is contested.','The stated evidence does not determine the conclusion.'];const n=prefix.findIndex(p=>answer.startsWith(p));return ['DERIVED','CONTESTED','UNKNOWN'][n]??'OTHER';};
const core=async(state,text,id,provider=null)=>{const r=await cognitiveTurn({state,text,requestId:id,principal:P,session:S,now:NOW,provider});assert.equal(verifyLocalTurnReceipt({...r,text,principal:P,session:S}),true);assert.equal(r.result.permissions.material_action,false);return r;};
// Independent finite comparator. Enumerates all paths in an explicitly supplied
// four-vertex model, not candidate parsing or answer generation. Source labels
// are assigned before any call. The actual final answer is scored separately.
function flat(edges,a,b,license){
 const positives=edges.filter(e=>e.positive),negative=e=>edges.some(n=>!n.positive&&n.a===e.a&&n.b===e.b&&n.r===e.r);
 let frontier=[{at:a,path:[],seen:[a]}],found=false,clean=false;
 for(let d=0;d<4;d++){
  const next=[];
  for(const x of frontier)for(const e of positives){
   if(e.a!==x.at||x.seen.includes(e.b)||(!d?e.r!=='D':!license.includes(e.r)))continue;
   const path=[...x.path,e];if(e.b===b){found=true;clean||=path.every(p=>!negative(p));}else next.push({at:e.b,path,seen:[...x.seen,e.b]});
  }
  frontier=next;
 }
 return !found?'UNKNOWN':clean&&!edges.some(e=>!e.positive&&e.a===a&&e.b===b&&e.r==='D')?'DERIVED':'CONTESTED';
}
test('Adoption source checkout and immutable predecessor',()=>{
 const c=JSON.parse(readFileSync('contracts/dialogue-composition-adoption.json','utf8'));
 assert.equal(git('rev-parse',BASE+'^{tree}'),c.base_tree);
 execFileSync('git',['merge-base','--is-ancestor',BASE,'HEAD']);
 assert.equal(git('rev-parse',BASE+':contracts/compositional-epistemic.json'),c.pr81.contract);
 // PR81 is an immutable historical study, not a required checkout artifact.
 const historicalStudy=execFileSync('git',['--no-replace-objects','show',BASE+':contracts/compositional-epistemic.json']);
 assert.equal(createHash('sha1').update('blob '+historicalStudy.length+'\0').update(historicalStudy).digest('hex'),c.pr81.contract);
 assert.throws(()=>readFileSync('contracts/compositional-epistemic.json'),{code:'ENOENT'});
 assert.equal(git('rev-parse',BASE+':src/store.mjs'),'8f9a2c573f83de1a21935a9b54ac57626e2dcadd');
 assert.equal(git('rev-parse','6a5020cf7e8f25a67c856be89d8d6ee9e7ac0d7a:src/store.mjs'),'8f9a2c573f83de1a21935a9b54ac57626e2dcadd');
 const epoch=loadSourceManifest().constitutional_integrity_source_transitions,row=epoch.files.find(x=>x.path==='src/store.mjs');
 assert.equal(row.previous_active_blob_sha,'2825ca69f1930c342f7a7c526df98a7d45f68e32');assert.equal(git('rev-parse',epoch.source_base_sha+':src/store.mjs'),row.previous_active_blob_sha);assert.equal(git('hash-object','src/store.mjs'),row.allowed_blob_sha);
 const originalPackage=execFileSync('git',['show',BASE+':package.json'],{encoding:'utf8'});
 const currentPackage=readFileSync('package.json','utf8');
 const aliases=JSON.parse(currentPackage).scripts;
 assert.equal(aliases['test:current'],"node --test --test-concurrency=2 test/pr3-session-chat.test.mjs test/pr3-continuity.test.mjs test/diary-single-consent.test.mjs test/diary-postturn-delivery.test.mjs test/w4-reader-provenance.test.mjs test/k2-session-handoff.test.mjs test/k2-cognitive-consumer.test.mjs test/k2-cognitive-delta.test.mjs test/k2-lineage.test.mjs test/k2-precommit.test.mjs test/central-self-active-default.test.mjs test/r11-self-regulation.test.mjs test/m1-parity.test.mjs test/m2-loopback.test.mjs test/m2-workos-identity.test.mjs test/render-ingress.test.mjs test/render-oauth-resource.test.mjs test/render-workos-ingress.test.mjs test/k4-plugin-project-shared-ux.test.mjs" );
 assert.equal(aliases['test:history'],"node --test test/repository-simplification-contract.test.mjs archive/legacy/research/pinned-migration.test.mjs archive/legacy/research/semantic-offline.test.mjs" );
 // Keep the entire historical package except the two explicit aliases and the
 // fail-closed admission check. The original voting invocation is unchanged.
 const originalTest=JSON.parse(originalPackage).scripts.test;
 const guard="node -e \"const fs=require('node:fs');if(!fs.existsSync('test')||!fs.lstatSync('test').isDirectory()||!fs.readdirSync('test',{withFileTypes:true}).some(f=>f.isFile()&&f.name.endsWith('.test.mjs'))){console.error('CHECKOUT_TESTS_REQUIRED');process.exit(1)}\"";
 assert.equal(aliases.test,guard+' && '+originalTest);
 assert.equal(currentPackage.replace(/^    "test:(?:current|history)": .*\n/gm,'').replace(JSON.stringify(aliases.test),JSON.stringify(originalTest)),originalPackage);
 assert.equal(TOOLS.length,11);
 assert.ok(Buffer.byteLength(readFileSync('project/PROMPT.md'))<=8000);
});
test('Adoption trajectories actual paired final answers',async()=>{
 let n=0,B=0,C=0,A=0,wins=0,losses=0,proofs=0,providerCalls=0;
 const provider=async()=>{providerCalls++;return 'The provider has no independently verified answer.';};
 for(let i=0;i<120;i++){
  const it=i%2===1,m='lab'+i,a='alpha'+i,b='beta'+i,z='omega'+i;
  const mixed=i%3,license=mixed===1?' with parts':mixed===2?' with constraints':'';
  // Italian dependency only: mixed semantics tested with English controlled clauses.
  const mixedActive=it?0:mixed,L=mixedActive===1?'P':mixedActive===2?'C':'D';
  const l=it?'':license,queryText=query(m,a,z,l,it);
  const r1=it?'dipende da':'depends on',r2=it?'dipende da':L==='P'?'is part of':L==='C'?'constrains':'depends on';
  const p1=source('p1',fact(m,a,r1,b,it)),p2=source('p2',fact(m,b,r2,z,it)),neg=source('p2',p2.statement,'CONTRADICT',{sourceId:'n2',sourceBody:'attributed opposition'});
  let s=initialState(P,S);s=add(add(s,p1),p2);
  const initial=s,contested=add(initial,neg);
  const revoked=retractSourceFamily(contested,{sourceFingerprint:sha(p2.sourceBody)},P,S).state;
  const edges=[{a,b,r:'D',positive:true},{a:b,b:z,r:L,positive:true}];
  const stages=[[initial,edges,'DERIVED'],[contested,[...edges,{a:b,b:z,r:L,positive:false}],'CONTESTED'],[revoked,[edges[0],{a:b,b:z,r:L,positive:false}],'UNKNOWN']];
  for(const [j,[state,es,expected]] of stages.entries()){
   const bb=flat(es,a,z,['D',L]);assert.equal(bb,expected);B++;
   const prior=await mode('OFF',()=>core(state,queryText,'r'+j));
   const next=await mode('ON',()=>core(state,queryText,'r'+j));
   assert.deepEqual(next.state,prior.state);
   if(i===0&&j===0){const relay=await mode('ON',()=>core(state,queryText,'r'+j,provider));assert.deepEqual(relay,next);}
   const c=answerStatus(next.result.answer,it),old=answerStatus(prior.result.answer,it);
   assert.equal(c,expected);assert.equal(next.result.receipt.provider_invoked,false);
   if(expected==='DERIVED'){assert.match(next.result.answer,/user:p1/);assert.match(next.result.answer,/user:p2/);}
   if(expected==='CONTESTED')assert.match(next.result.answer,/user:n2/);
   if(expected==='UNKNOWN')assert.doesNotMatch(next.result.answer,/user:p2/);
   assert.equal(next.result.receipt.external_truth,'NOT_ATTESTED');
   n++;C+=Number(c===expected);A+=Number(old===expected);wins+=Number(c===expected&&old!==expected);losses+=Number(c!==expected&&old===expected);proofs++;
  }
 }
 assert.equal(providerCalls,0);assert.equal(n,360);assert.equal(C,360);assert.equal(B,360);assert.equal(losses,0);assert.ok(wins>=60);
 console.log('ADOPTION_WITNESS '+[n,A,B,C,wins,losses,proofs,providerCalls].join('/'));
});
test('Adoption ordinary rollback control',async()=>{
 for(let i=0;i<24;i++){
  const s=initialState(P,S),q=['Explain a planning problem','What is water?','Chi sei?','Come posso studiare meglio?'][i%4];
  const a=await mode('OFF',()=>core(s,q,'ordinary'+i));
  const b=await mode('ON',()=>core(s,q,'ordinary'+i));
  assert.deepEqual(a,b);
 }
});
test('Adoption isolation licence and negative premise',async()=>{
 const q=query('one','alpha','omega'),d=source('a',fact('one','alpha','depends on','beta')),foreign=source('b',fact('other','beta','depends on','omega'));
 const s=add(add(initialState(P,S),d),foreign);
 const evalS=async(x,text=q)=>answerStatus((await mode('ON',()=>core(x,text,'probe'))).result.answer);
 assert.equal(await evalS(s),'UNKNOWN');
 const p=source('p',fact('one','beta','is part of','omega'));
 assert.equal(await evalS(add(s,p)),'UNKNOWN');
 assert.equal(await evalS(add(s,p),query('one','alpha','omega',' with parts')),'DERIVED');
 const st=add(add(s,source('b2',fact('one','beta','depends on','omega'))),source('denial',fact('one','alpha','does not depend on','omega')));
 assert.equal(await evalS(st),'CONTESTED');
 const exp=source('expired',fact('one','beta','depends on','omega'),'SUPPORT',{observedAt:'2026-11-01T00:00:00.000Z',expiresAt:'2026-11-02T00:00:00.000Z'});
 assert.equal(await evalS(add(s,exp)),'UNKNOWN');
 const opposite=source('neg',fact('one','beta','does not depend on','omega'),'CONTRADICT');
 assert.equal(await evalS(add(s,opposite)),'UNKNOWN');
});
test('Adoption actual local surfaces and advanced reconciliation',async()=>mode('ON',async()=>{
 const v=new StateVault(),w=new StateVault(),h=createSessionChatRuntime({vault:v,principal:P,allowAdvanced:true,allowFeedback:true}),m=createMcpRuntime({vault:w,principal:P,allowLocalK2:true,allowFeedback:true});
 const ack='CALLER_REQUESTED_LOCAL_HYPOTHESIS_ONLY';
 const cmd=(id,data)=>({event:'k2_command',action:'ADD_EVIDENCE',data,requestId:id,session:S,ack});
 try{
  for(const data of [source('a',fact('one','alpha','depends on','beta')),source('b',fact('one','beta','depends on','omega'))]){
   const x=cmd(data.claimId,data);await h.command(x);await m.callTool('ikant_k2',x);
  }
  const q={text:query('one','alpha','omega'),requestId:'q',session:S};
  const a=await h.turn(q),b=await m.callTool('ikant_turn',q);assert.equal(a.answer,b.answer);assert.deepEqual(a.receipt,b.receipt);assert.equal(answerStatus(a.answer),'DERIVED');
  const next={text:'Reconsider the explanation',requestId:'feedback',session:S,feedback:{turn:1,requestId:'q',correct:true}};
  const r=await h.advancedTurn(next),z=await m.callTool('ikant_turn',next);assert.equal(r.answer,z.answer);assert.deepEqual(r.receipt,z.receipt);
  const before=structuredClone(v.load(P,S));
  const rec={event:'reconcile_advanced_turn',ack:'CALLER_REQUESTED_LOCAL_RECONCILIATION',...next};
  const seen=h.reconcileAdvanced(rec);assert.equal(seen.status,'APPLIED');assert.equal(seen.new_turn,false);assert.equal(seen.answer,null);
  assert.equal(h.reconcileAdvanced({...rec,feedback:{...next.feedback,correct:false}}).status,'INDETERMINATE');
  assert.equal(h.reconcileAdvanced({...rec,session:'other'}).status,'INDETERMINATE');
  assert.throws(()=>h.reconcileAdvanced({...rec,principal:'foreign'}));
  assert.deepEqual(v.load(P,S),before);assert.deepEqual(v.load(P,S),w.load(P,S));
 }finally{h.close();m.close?.();w.close();}
}));
test('Adoption official verified handoff runs core',()=>{
 const dir=mkdtempSync(join(tmpdir(),'ikant-compose-'));
 try{
  const p=buildFromGit(),stage=join(dir,'stage'),zip=join(dir,'handoff.zip'),dest=join(dir,'verified');stagePayload(p.payload,stage);
  execFileSync('python3',['scripts/test-handoff-zip.py',stage,zip,'valid']);
  execFileSync('python3',['scripts/verify-session-handoff.py',zip,p.head,createHash('sha256').update(readFileSync(zip)).digest('hex'),dest]);
  const ack='CALLER_REQUESTED_LOCAL_HYPOTHESIS_ONLY';
  const events=[...['alpha','beta'].map((a,i)=>({event:'k2_command',action:'ADD_EVIDENCE',data:source('s'+i,fact('one',a,'depends on',i?'omega':'beta')),requestId:'s'+i,session:S,ack})),{text:query('one','alpha','omega'),requestId:'q',session:S}];
  const r=spawnSync(process.execPath,['src/session-bootstrap.mjs','--run',p.head,join(dest,'source-lock.json')],{cwd:dest,encoding:'utf8',timeout:30000,input:events.map(x=>JSON.stringify(x)).join('\n')+'\n',env:{...process.env,IKANT_COMPOSITION_MODE:'ON',IKANT_SESSION_PROVIDER_ENABLED:'0',IKANT_SESSION_ALLOW_DURABLE:'0',IKANT_SESSION_DB_PATH:''}});
  assert.equal(r.status,0,r.stderr);const lines=r.stdout.trim().split('\n').map(JSON.parse);assert.equal(lines.length,4);assert.equal(lines.at(-1).status,'PASS_SCOPED');assert.equal(answerStatus(lines.at(-1).answer),'DERIVED');assert.equal(lines.at(-1).answer,lines.at(-1).oneshell.slots.A);assert.equal(p.payload.has('src/server.mjs'),false);
  // Both remaining official session transports must consume the same verified
  // core; host-language needs no completion for a locally owned model answer.
  for(const route of ['--host-ingress','--host-language']){
   const wire=events.map((x,i)=>route==='--host-language'&&i===events.length-1?{event:'turn',...x}:x);
   const child=spawnSync(process.execPath,['src/session-bootstrap.mjs',route,p.head,join(dest,'source-lock.json')],{cwd:dest,encoding:'utf8',timeout:30000,input:wire.map(x=>JSON.stringify(x)).join('\n')+'\n',env:{...process.env,IKANT_COMPOSITION_MODE:'ON',IKANT_SESSION_PROVIDER_ENABLED:'0',IKANT_SESSION_ALLOW_DURABLE:'0',IKANT_SESSION_DB_PATH:'',IKANT_DIARY_AUTO_ENABLED:'0'}});
   assert.equal(child.status,0,child.stderr);
   const output=child.stdout.trim().split('\n').map(JSON.parse);
   const accepted=output.find(x=>x.schema==='ikant-edu-session-host-ingress/1'&&x.status==='PASS_SCOPED');
   assert.ok(accepted,JSON.stringify(output));
   assert.equal(accepted.oneshell.slots.A,lines.at(-1).answer);assert.equal(accepted.owner_receipt.provider_invoked,false);assert.equal(accepted.mcp_invoked,false);
   if(route==='--host-language'){
    assert.equal(accepted.language_transport,'LOCAL_CORE_ANSWER_NO_HOST_COMPLETION');
    assert.equal(output.at(-1).status,'DOCUMENT_NOT_CREATED');
   }
  }

 }finally{rmSync(dir,{recursive:true,force:true});}
});

test('Adoption opt-in and provider boundary',async()=>{
 const q=query('one','alpha','omega'),s=add(add(initialState(P,S),source('a',fact('one','alpha','depends on','beta'))),source('b',fact('one','beta','depends on','omega')));
 const prev=await mode('OFF',()=>core(s,q,'r'));
 const on=await mode('ON',()=>core(s,q,'r',async()=>{throw Error('MODEL_PROVIDER_INVOKED');}));
 assert.equal(answerStatus(prev.result.answer),'OTHER');assert.equal(answerStatus(on.result.answer),'DERIVED');
 assert.match(on.result.answer,/user:a/);assert.match(on.result.answer,/user:b/);
 assert.equal(on.result.receipt.provider_invoked,false);assert.deepEqual(on.state,prev.state);
});
test('Adoption live contradiction and revocation',async()=>{
 const q=query('one','alpha','omega'),a=source('a',fact('one','alpha','depends on','beta')),b=source('b',fact('one','beta','depends on','omega'));
 const s=add(add(initialState(P,S),a),b),n=source('b',b.statement,'CONTRADICT',{sourceId:'n',sourceBody:'opposition'});
 const contested=add(s,n);
 const r=await mode('ON',()=>core(contested,q,'c'));assert.equal(answerStatus(r.result.answer),'CONTESTED');assert.match(r.result.answer,/user:n/);
 const revised=retractSourceFamily(contested,{sourceFingerprint:sha(b.sourceBody)},P,S).state;
 const z=await mode('ON',()=>core(revised,q,'c'));assert.equal(answerStatus(z.result.answer),'UNKNOWN');assert.doesNotMatch(z.result.answer,/user:b/);
});
test('Adoption advanced reconciliation denied without grant',()=>{
 const h=createSessionChatRuntime({principal:P});
 try{assert.throws(()=>h.reconcileAdvanced({event:'reconcile_advanced_turn',ack:'CALLER_REQUESTED_LOCAL_RECONCILIATION',text:'Question',requestId:'r',session:S,feedback:{turn:1,requestId:'prior',correct:true}}),/LOCAL_ADVANCED_DISABLED/);}
 finally{h.close();}
});

test('Adoption complete authorized local access contract',async()=>{
 const v=new StateVault({dbPath:':memory:'}),w=new StateVault({dbPath:':memory:'});
 const seen=[];
 const authorizer=async x=>(seen.push(x),x.principal===P&&x.session===S&&x.purpose==='EXPORT_OWN_RECORDED_BACKLOG');
 const h=createSessionChatRuntime({vault:v,principal:P,allowDurable:true,allowAdvanced:true,allowFeedback:true,allowExport:true,exportAuthorizer:authorizer});
 const m=createMcpRuntime({vault:w,principal:P,allowPersistentWrites:true,allowFeedback:true,allowExport:true,exportAuthorizer:authorizer,allowLocalReconciliation:true});
 const cap=(action,data)=>({event:'capability',action,data,ack:'CALLER_REQUESTED_LOCAL_READ_ONLY'});
 const q={text:'Explain geometry',requestId:'first',session:S,persist:true};
 try{
  const a=await h.turn(q),b=await m.callTool('ikant_turn',q);assert.deepEqual(a.receipt,b.receipt);
  const x={text:'Reconsider geometry',requestId:'advanced',session:S,persist:true,feedback:{turn:1,requestId:'first',correct:true}};
  const d=await h.advancedTurn(x),e=await m.callTool('ikant_turn',x);assert.deepEqual(d.receipt,e.receipt);assert.equal(d.answer,e.answer);assert.deepEqual(v.load(P,S),w.load(P,S));
  assert.equal(d.persistence.durable,true);assert.equal(v.load(P,S).episodes.length,0);
  const r={event:'reconcile_advanced_turn',ack:'CALLER_REQUESTED_LOCAL_RECONCILIATION',...x};
  const u=h.reconcileAdvanced(r),z=await m.callTool('ikant_reconcile',r);assert.equal(u.status,'APPLIED');assert.equal(z.status,'APPLIED');assert.equal(u.turn,z.turn);assert.equal(z.new_turn,false);assert.equal(z.answer,null);
  assert.equal((await h.advancedTurn(x)).status,'ALREADY_APPLIED');assert.equal((await m.callTool('ikant_turn',x)).status,'ALREADY_APPLIED');
  const before=structuredClone(v.load(P,S));
  await assert.rejects(()=>h.advancedTurn({...x,persist:false}));await assert.rejects(()=>m.callTool('ikant_turn',{...x,persist:false}));
  const ex=await h.capability(cap('ikant_export',{session:S})),ey=await m.callTool('ikant_export',{session:S});
  assert.equal(ex.projection.recorded,true);assert.equal(ey.recorded,true);assert.equal(ex.projection.scope,ey.scope);assert.deepEqual(ex.projection.events.map(x=>x.record),ey.events.map(x=>x.record));
  await assert.rejects(()=>h.capability(cap('ikant_export',{session:'other'})));await assert.rejects(()=>m.callTool('ikant_export',{session:'other'}));await assert.rejects(()=>h.capability(cap('ikant_export',{session:S,approved:true})));
  assert.equal(seen.length,4);assert.ok(seen.every(x=>x.principal===P&&x.purpose==='EXPORT_OWN_RECORDED_BACKLOG'));
  const sx=await h.capability(cap('ikant_status',{})),sy=await m.callTool('ikant_status',{});
  assert.deepEqual(sx.projection.map(({mcp_execution,...x})=>x),sy.map(({mcp_execution,...x})=>x));
  assert.ok(sx.projection.every(x=>x.mcp_execution==='NOT_ATTESTED'));
  const engineering={view:'engineering',expectedHead:git('rev-parse','HEAD'),question:'core'};
  const g=await h.capability(cap('ikant_status',engineering)),j=await m.callTool('ikant_status',engineering);
  assert.deepEqual(g.projection,j);assert.equal(j.status,'SOURCE_REPLAYED_SCOPED');
  assert.deepEqual(v.load(P,S),before);assert.deepEqual(w.load(P,S),before);
  const tools=await m.handle({jsonrpc:'2.0',id:1,method:'tools/list'});assert.equal(tools.result.tools.length,12);assert.ok(tools.result.tools.some(x=>x.name==='ikant_reconcile'));
 }finally{h.close();w.close();}
 const denied=createSessionChatRuntime({principal:P,allowExport:true});
 const defaultMcp=createMcpRuntime({vault:new StateVault(),principal:P});
 try{await assert.rejects(()=>denied.capability(cap('ikant_export',{session:S})));await assert.rejects(()=>defaultMcp.callTool('ikant_reconcile',{}));}
 finally{denied.close();defaultMcp.vault.close();}
});

test('Adoption archive fingerprint binds durable intent',()=>{
 const a={text:'Question',remember:false,shareMemory:false,feedback:{turn:1,requestId:'prior',correct:true},persist:true};
 const material=[a.text,false,false,null,false,a.feedback];
 assert.equal(advancedFingerprint(a),sha(JSON.stringify([...material,'archive-only-v2'])));
 assert.equal(advancedFingerprint({...a,persist:false}),sha(JSON.stringify(material)));
});
test('Adoption export authorizer scope',async()=>{
 const v=new StateVault({dbPath:':memory:'}),seen=[];
 const h=createSessionChatRuntime({vault:v,principal:P,allowDurable:true,allowExport:true,exportAuthorizer:async a=>(seen.push(a),a.principal===P&&a.session===S&&a.purpose==='EXPORT_OWN_RECORDED_BACKLOG')});
 const cap=session=>({event:'capability',action:'ikant_export',data:{session},ack:'CALLER_REQUESTED_LOCAL_READ_ONLY'});
 try{
  await h.turn({text:'Explain geometry',requestId:'first',session:S,persist:true});
  assert.equal((await h.capability(cap(S))).projection.recorded,true);
  await assert.rejects(()=>h.capability(cap('other')),/EXPORT_TRUSTED_USER_APPROVAL_REQUIRED/);
  assert.deepEqual(seen,[{principal:P,session:S,purpose:'EXPORT_OWN_RECORDED_BACKLOG'},{principal:P,session:'other',purpose:'EXPORT_OWN_RECORDED_BACKLOG'}]);
 }finally{h.close();}
});
test('Adoption reconciliation catalog and default denial',async()=>{
 for(const enabled of [false,true]){
  const m=createMcpRuntime({vault:new StateVault(),principal:P,allowLocalReconciliation:enabled});
  try{
   const r=await m.handle({jsonrpc:'2.0',id:1,method:'tools/list'});
   assert.equal(r.result.tools.length,enabled?12:11);
   assert.equal(r.result.tools.some(x=>x.name==='ikant_reconcile'),enabled);
   if(!enabled)await assert.rejects(()=>m.callTool('ikant_reconcile',{event:'reconcile_turn',text:'Question',requestId:'r',session:S,ack:'CALLER_REQUESTED_LOCAL_RECONCILIATION'}));
  }finally{m.vault.close();}
 }
});
