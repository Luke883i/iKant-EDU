import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync,writeFileSync,unlinkSync,cpSync,mkdtempSync,rmSync,mkdirSync,readdirSync} from 'node:fs';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {spawnSync,execFileSync} from 'node:child_process';
import {initialState,addEvidence,cognitiveTurn,verifyLocalTurnReceipt} from '../src/core.mjs';
const {openAdaptiveLocalRuntime}=await import(process.env.IKANT_ADOPTION_TEST_MODULE??'../scripts/adaptive-local-adoption.mjs');
const now='2026-12-03T08:00:00.000Z',principal='local-adoption',session='qualified';
const sha=s=>createHash('sha256').update(s).digest('hex');
function fixture(model,edges,outcome,path=null,stratum='knowledge',it=false){
 let state=initialState(principal,session);const f=sha(model+':f');
 for(const [i,[a,b,family]] of edges.entries())state=addEvidence(state,{claimId:'c'+i,statement:'In model '+model+', '+a+' depends on '+b+'.',sourceId:'s'+i,sourceFingerprint:sha(model+':'+family),observedAt:now},principal,session).state;
 const q=it?'Nel modello transitivo '+model+', a dipende da z?':'In transitive model '+model+', does a depend on z?';
 return {family:model,stratum,text:q+(outcome===null?'':(it?' Senza la famiglia fonte ':' Without source family ')+f+'.'),state,principal,session,now,language:it?'it':'en',expected:{status:'DERIVED',outcome,path},q};
}
const single=[['a','b','f'],['b','z','g']],alternate=[...single,['a','c','h'],['c','z','i']];
const training=[fixture('train1',single,'UNKNOWN'),fixture('train2',alternate,'DERIVED',['a','c','z']),fixture('train3',[['a','z','f']],null),fixture('train4',single,null)];
const labelled=['knowledge','decision','continuity'].flatMap((stratum,s)=>[
 fixture('hold'+s+'a',[['a','p','f'],['p','q','g'],['q','z','h']],'UNKNOWN',null,stratum,true),
 fixture('hold'+s+'b',[['a','p','f'],['p','z','g'],['a','q','h'],['q','r','i'],['r','z','j']],'DERIVED',['a','q','r','z'],stratum),
 fixture('hold'+s+'c',[['a','p','g'],['p','z','h'],['q','r','f']],'DERIVED',['a','p','z'],stratum,true),
 fixture('hold'+s+'d',[['a','p','g'],['p','z','h']],'NOT_QUALIFIABLE',null,stratum),
 fixture('hold'+s+'e',[['a','p','g'],['p','q','h'],['q','z','i']],null,null,stratum,true)]);
const heldout=await Promise.all(labelled.map(async t=>{if(t.stratum==='continuity'){const prior=await cognitiveTurn({text:t.q,state:t.state,principal,session,now});assert.equal(verifyLocalTurnReceipt({...prior,text:t.q,principal,session}),true);return {...t,state:prior.state};}return t;}));
const target=fixture('target',[['a','u','f'],['u','v','g'],['v','z','h'],['a','w','i'],['w','z','j']],'DERIVED',['a','w','z']);
const args=(extra={})=>({principal,session,state:target.state,training,heldout,...extra});
const grant=(rt,extra={})=>({ack:'LOCAL_OPERATOR_ADOPT_QUALIFIED_STRATEGY',scope:principal+':'+session,qualification_sha256:rt.qualification.qualification_sha256,ttlMs:600000,maxTurns:8,...extra});
const call=(rt,surface,id,text=target.text)=>rt.turn(surface,{text,requestId:id});
function selected(r){assert.equal(r.selected,true);assert.equal(r.status,'SELECTED_LOCAL_ONLY');assert.equal(r.authority,0);assert.ok(r.result.answer.includes('No source was actually revoked.'));assert.ok(r.result.answer.includes('Path: a -> w -> z.'));assert.equal(r.result.persistence.durable,false);assert.equal(r.result.receipt.provider_invoked,false);assert.equal(r.result.permissions.material_action,false);assert.equal(r.result.permissions.external_execution,false);}
test('Adoption lifecycle actual local surfaces, grant, scope, retry and revocation',async()=>{
 const parentEnv=JSON.stringify(process.env),rt=await openAdaptiveLocalRuntime(args());
 try{
  assert.equal(rt.qualification.eligible,true);assert.deepEqual(rt.qualification.rule.enable,[0]);assert.equal(rt.qualification.pairs,15);assert.equal(rt.qualification.gains,12);
  const before=await rt.readState(),off=await call(rt,'chat','off');assert.equal(off.selected,false);assert.ok(!off.result.answer.includes('No source was actually revoked.'));
  const ordinaryOff=await call(rt,'chat','ordinary-off',target.q);
  for(const g of [grant(rt,{ack:'caller'}),grant(rt,{scope:'foreign:qualified'}),grant(rt,{qualification_sha256:'0'.repeat(64)}),grant(rt,{ttlMs:0}),grant(rt,{maxTurns:65}),{...grant(rt),permission:true}])await assert.rejects(rt.authorize(g),/ADOPTION_GRANT_REJECTED/);
  assert.equal((await rt.authorize(grant(rt,{maxTurns:3}))).status,'AUTHORIZED_LOCAL_ONLY');
  const ordinary=await call(rt,'mcp','ordinary',target.q);assert.equal(ordinary.selected,false);assert.ok(ordinary.result.answer.startsWith('In the stated model a supported derivation exists.'));assert.equal(ordinary.result.answer,ordinaryOff.result.answer);
  const pending=call(rt,'chat','selected-a');await assert.rejects(call(rt,'mcp','parallel'),/LOCAL_WORKER_CLOSED_OR_BUSY/);const a=await pending;selected(a);const saved=await rt.readState();
  const retry=await call(rt,'mcp','selected-a');assert.equal(retry.status,'ALREADY_APPLIED');assert.equal(retry.selected,false);assert.deepEqual(await rt.readState(),saved);
  const b=await call(rt,'mcp','selected-b');selected(b);assert.equal(a.result.answer,b.result.answer);assert.deepEqual(a.result.permissions,b.result.permissions);assert.equal(a.result.receipt.request_sha256,b.result.receipt.request_sha256);
  const italian=await call(rt,'mcp','selected-it','Nel modello transitivo target, a dipende da z? Senza la famiglia fonte '+sha('target:f')+'.');assert.equal(italian.selected,true);assert.ok(italian.result.answer.includes('Percorso: a -> w -> z.'));assert.ok(italian.result.answer.includes('Nessuna fonte e stata realmente revocata.'));
  const exhausted=await call(rt,'chat','exhausted');assert.equal(exhausted.selected,false);assert.equal(exhausted.result.answer,off.result.answer);
  assert.equal((await rt.revoke()).status,'REVOKED');await assert.rejects(rt.authorize(grant(rt)),/ADOPTION_GRANT_REJECTED/);
  const revoked=await call(rt,'mcp','revoked');assert.equal(revoked.selected,false);assert.equal(revoked.result.answer,off.result.answer);
  await assert.rejects(rt.turn('chat',{text:target.text,requestId:'bad',persist:true}),/ADOPTION_TURN_SCOPE/);
  const after=await rt.readState();assert.equal(after.turns,before.turns+8);assert.deepEqual(after.claims,before.claims);assert.deepEqual(after.episodes,before.episodes);
 }finally{await rt.close();}assert.equal(JSON.stringify(process.env),parentEnv);
});
test('Adoption second qualified strategy, explicit revoke before budget and expiry',async()=>{
 const rt=await openAdaptiveLocalRuntime(args({profile:'REVISION_ONLY'}));
 try{assert.equal(rt.qualification.eligible,true);assert.deepEqual(rt.qualification.rule.enable,[1]);assert.equal(rt.qualification.gains,6);const off=await call(rt,'mcp','off');assert.equal(off.selected,false);assert.ok(off.result.answer.includes('No source was actually revoked.'));assert.ok(!off.result.answer.includes('Path: a -> w -> z.'));
  await rt.authorize(grant(rt));const a=await call(rt,'mcp','selected');selected(a);await rt.revoke();const b=await call(rt,'chat','revoked');assert.equal(b.selected,false);assert.equal(b.result.answer,off.result.answer);
 }finally{await rt.close();}
 const old=grant(rt);const expired=await openAdaptiveLocalRuntime(args({profile:'REVISION_ONLY'}));try{await assert.rejects(expired.authorize(old),/ADOPTION_GRANT_REJECTED/);await expired.authorize(grant(expired,{ttlMs:1}));await new Promise(r=>setTimeout(r,20));assert.equal((await call(expired,'chat','expired')).selected,false);}finally{await expired.close();}
});
test('Adoption negative qualification and overlap cannot authorize',async()=>{
 const bad=structuredClone(heldout);bad[0].expected.outcome='DERIVED';bad[0].expected.path=['a','z'];const rt=await openAdaptiveLocalRuntime(args({heldout:bad}));
 try{assert.equal(rt.qualification.eligible,false);await assert.rejects(rt.authorize(grant(rt)),/ADOPTION_GRANT_REJECTED/);assert.equal((await call(rt,'chat','bad')).selected,false);}finally{await rt.close();}
 await assert.rejects(openAdaptiveLocalRuntime(args({heldout:[...heldout.slice(0,14),training[0]]})),/TRAIN_TEST_OVERLAP/);
 const neutral=await openAdaptiveLocalRuntime(args({training:training.slice(2)}));try{assert.equal(neutral.qualification.rule,null);assert.equal(neutral.qualification.eligible,false);await assert.rejects(neutral.authorize(grant(neutral)),/ADOPTION_GRANT_REJECTED/);assert.equal((await call(neutral,'chat','neutral')).selected,false);}finally{await neutral.close();}
});
test('Adoption failed turn revokes grant without an automatic retry',async()=>{
 const rt=await openAdaptiveLocalRuntime(args());try{await rt.authorize(grant(rt));selected(await call(rt,'chat','same'));const before=await rt.readState();await assert.rejects(call(rt,'mcp','same',target.q),/REQUEST_ID_REUSE/);assert.deepEqual(await rt.readState(),before);assert.equal((await call(rt,'mcp','after-error')).selected,false);assert.equal((await rt.readState()).turns,before.turns+1);}finally{await rt.close();}
});
test('Adoption source drift permanently blocks selection and new turns',async()=>{
 const root=fileURLToPath(new URL('../',import.meta.url)),dir=mkdtempSync(join(tmpdir(),'ikant-adoption-drift-'));
 try{for(const p of ['assets','ontology.json'])cpSync(join(root,p),join(dir,p),{recursive:true});mkdirSync(join(dir,'src'));for(const p of readdirSync(join(root,'src')).filter(x=>!x.startsWith('.')&&x.endsWith('.mjs')))cpSync(join(root,'src',p),join(dir,'src',p));mkdirSync(join(dir,'scripts'));cpSync(join(root,'scripts/adaptive-strategy-synthesis.mjs'),join(dir,'scripts/adaptive-strategy-synthesis.mjs'));
  const current=process.env.IKANT_ADOPTION_TEST_MODULE?fileURLToPath(process.env.IKANT_ADOPTION_TEST_MODULE):join(root,'scripts/adaptive-local-adoption.mjs');cpSync(current,join(dir,'scripts/adaptive-local-adoption.mjs'));
  const api=await import(pathToFileURL(join(dir,'scripts/adaptive-local-adoption.mjs')).href),p=join(dir,'src/faculties.mjs'),bytes=readFileSync(p);
  const rt=await api.openAdaptiveLocalRuntime(args());try{await rt.authorize(grant(rt));const before=await rt.readState();writeFileSync(p,Buffer.concat([bytes,Buffer.from('\n// drift\n')]));await assert.rejects(call(rt,'chat','drift'),/SOURCE_DRIFT/);assert.deepEqual(await rt.readState(),before);writeFileSync(p,bytes);await assert.rejects(call(rt,'mcp','restored'),/ADOPTION_SOURCE_BLOCKED/);assert.deepEqual(await rt.readState(),before);}finally{await rt.close();}
  writeFileSync(p,Buffer.concat([bytes,Buffer.from('\n// drift\n')]));await assert.rejects(api.openAdaptiveLocalRuntime(args()),/SOURCE_DRIFT/);
  writeFileSync(p,bytes);const visual=join(dir,'src/oneshell-visual.mjs'),original=readFileSync(visual);
  const vr=await api.openAdaptiveLocalRuntime(args());try{await vr.authorize(grant(vr));const before=await vr.readState();writeFileSync(visual,Buffer.concat([original,Buffer.from('\n// visual drift\n')]));await assert.rejects(call(vr,'chat','visual-drift'),/SOURCE_DRIFT/);assert.deepEqual(await vr.readState(),before);writeFileSync(visual,original);await assert.rejects(call(vr,'mcp','visual-restored'),/ADOPTION_SOURCE_BLOCKED/);}finally{await vr.close();}
  const relay=join(dir,'src/session-chat.mjs'),relayBytes=readFileSync(relay);
  writeFileSync(relay,Buffer.concat([relayBytes,Buffer.from('\n// relay drift\n')]));await assert.rejects(api.openAdaptiveLocalRuntime(args()),/SOURCE_DRIFT:src\/session-chat.mjs/);
  writeFileSync(relay,relayBytes);
  const restored=await api.openAdaptiveLocalRuntime(args());await restored.close();
 }finally{rmSync(dir,{recursive:true,force:true});}
});
test('Adoption physical source lesions',()=>{
 const root=fileURLToPath(new URL('../',import.meta.url)),source=join(root,'scripts/adaptive-local-adoption.mjs'),original=readFileSync(source,'utf8');
 const attacks=[['grant','let grant=null,issued=false','let grant={deadline:Infinity,remaining:64},issued=false','lifecycle'],['scope','&&parseAdaptiveRevisionRequest(input.text)','&&true','lifecycle'],['budget','if(selected)grant.remaining--;','if(selected)grant.remaining+=0;','lifecycle'],['revocation',"if(op==='revoke'){grant=null;","if(op==='revoke'){grant=grant;",'second qualified'],['digest','&&data.qualification_sha256===qualification.qualification_sha256','&&true','lifecycle'],['gate','must(eligible&&!issued&&fields','must(!issued&&fields','negative qualification'],['expiry','&&performance.now()<grant.deadline','&&true','second qualified'],['drift','try{verifySources();}catch(e){grant=null;issued=true;sourceBlocked=true;throw e;}','try{}catch(e){grant=null;issued=true;sourceBlocked=true;throw e;}','source drift'],['sticky','must(eligible&&!issued&&fields','must(eligible&&fields','lifecycle'],['error-revoke','catch(e){grant=null;throw e;}','catch(e){throw e;}','failed turn']];
 const run=(pattern,file)=>{const env={...process.env};delete env.NODE_TEST_CONTEXT;delete env.IKANT_ADOPTION_TEST_MODULE;if(file)env.IKANT_ADOPTION_TEST_MODULE=pathToFileURL(file).href;return spawnSync(process.execPath,['--test','--test-name-pattern=Adoption '+pattern,fileURLToPath(import.meta.url)],{env,encoding:'utf8',timeout:60000});};
 for(const [id,from,to,pattern] of [...attacks,['neutral','grant.remaining>0','0<grant.remaining','lifecycle']]){assert.equal(original.split(from).length,2,id);const green=run(pattern);assert.equal(green.status,0,green.stdout+green.stderr);const p=join(root,'scripts/.adoption-'+process.pid+'-'+id+'.mjs');try{writeFileSync(p,original.replace(from,()=>to),{flag:'wx'});execFileSync(process.execPath,['--check',p]);const red=run(pattern,p);if(id==='neutral')assert.equal(red.status,0,red.stdout+red.stderr);else assert.ok(!red.error&&red.status===1&&red.stdout.includes('AssertionError')&&/# fail [1-9]/.test(red.stdout),'SURVIVOR '+id+' '+red.stdout+red.stderr);}finally{unlinkSync(p);}assert.equal(run(pattern).status,0,id+' restoration');}assert.equal(readFileSync(source,'utf8'),original);
});
test('Adoption same seed causal contrast and cross-surface state parity',async()=>{
 const runtimes=[];try{
  for(let i=0;i<3;i++)runtimes.push(await openAdaptiveLocalRuntime(args()));
  const [baseline,chat,mcp]=runtimes;assert.deepEqual(await baseline.readState(),await chat.readState());assert.deepEqual(await chat.readState(),await mcp.readState());
  await chat.authorize(grant(chat));await mcp.authorize(grant(mcp));
  const [a,b,c]=await Promise.all([call(baseline,'chat','paired'),call(chat,'chat','paired'),call(mcp,'mcp','paired')]);
  assert.equal(a.selected,false);selected(b);selected(c);assert.notEqual(a.result.answer,b.result.answer);assert.equal(b.result.answer,c.result.answer);
  assert.equal(a.result.receipt.request_sha256,b.result.receipt.request_sha256);assert.equal(b.result.receipt.request_sha256,c.result.receipt.request_sha256);assert.equal(b.result.receipt.answer_sha256,c.result.receipt.answer_sha256);assert.equal(b.result.receipt.state_sha256,c.result.receipt.state_sha256);assert.deepEqual(await chat.readState(),await mcp.readState());
  const x=await baseline.readState(),y=await chat.readState();assert.deepEqual(x.claims,y.claims);assert.deepEqual(x.episodes,y.episodes);assert.equal(x.turns,y.turns);assert.equal(x.seq,y.seq);
 }finally{await Promise.all(runtimes.map(rt=>rt.close()));}
});

// Actual ingress comparator: historical grant never authorizes COMPLETE.
test('Attributable experience native COMPLETE comparator on chat and MCP',async()=>{
 await assert.rejects(openAdaptiveLocalRuntime(args({profile:'COMPLETE'})),/ADOPTION_BASELINE_SCOPE/);
 for(const surface of ['chat','mcp']){
  const runtimes=[];try{
   const start=performance.now(),cpu=process.cpuUsage();
   const baseline=await openAdaptiveLocalRuntime({principal,session,state:target.state,profile:'COMPLETE',baselineOnly:true});runtimes.push(baseline);
   const baselineStartupMs=performance.now()-start;
   const at=performance.now(),candidate=await openAdaptiveLocalRuntime(args());runtimes.push(candidate);
   const candidateStartupMs=performance.now()-at;
   assert.equal(baseline.qualification.eligible,false);assert.equal(baseline.qualification.baseline_only,true);assert.equal(baseline.qualification.rule,null);assert.equal(baseline.qualification.incremental,null);
   await assert.rejects(baseline.authorize(grant(baseline)),/ADOPTION_GRANT_REJECTED/);
   assert.equal(candidate.qualification.comparison_scope,'HISTORICAL_LOCAL_RESEARCH_ONLY');assert.equal(candidate.qualification.incremental.status,'NO_OBSERVED_QUALITY_GAIN');assert.equal(candidate.qualification.incremental.credit,0);
   await candidate.authorize(grant(candidate));assert.deepEqual(await baseline.readState(),await candidate.readState());
   const bStart=performance.now(),a=await call(baseline,surface,'complete-paired'),baselineTurnMs=performance.now()-bStart;
   const cStart=performance.now(),b=await call(candidate,surface,'complete-paired'),candidateTurnMs=performance.now()-cStart;
   assert.equal(a.selected,false);selected(b);assert.equal(a.result.answer,b.result.answer);assert.deepEqual(a.result.permissions,b.result.permissions);assert.equal(a.result.receipt.request_sha256,b.result.receipt.request_sha256);assert.equal(a.result.receipt.answer_sha256,b.result.receipt.answer_sha256);
   assert.deepEqual((await baseline.readState()).claims,(await candidate.readState()).claims);
   assert.equal(a.result.persistence.durable,false);assert.equal(a.result.receipt.provider_invoked,false);
   const total=process.cpuUsage(cpu);console.log('COMPLETE_PAIRED '+JSON.stringify({surface,sameAnswer:true,sameRequest:true,baselineStartupMs,candidateStartupMs,baselineTurnMs,candidateTurnMs,processCpuUs:total.user+total.system,answerBytes:Buffer.byteLength(a.result.answer),scope:'LOCAL_WORKERS_WITH_STARTUP_AND_IPC_NOT_ISOLATED_CPU'}));
  }finally{await Promise.all(runtimes.map(rt=>rt.close()));}
 }
});
