import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync,writeFileSync,unlinkSync,mkdtempSync,rmSync} from 'node:fs';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {execFileSync,spawnSync} from 'node:child_process';
import {StateVault} from '../src/store.mjs';
import {createSessionChatRuntime} from '../src/session-chat.mjs';
import {createMcpRuntime} from '../src/server.mjs';
import {hostMethodOnlyFrame,projectOneShellVisual,renderOneShellReaderHtml,ONESHELL_BRAND} from '../src/oneshell-visual.mjs';
import {buildFromGit,stagePayload} from '../scripts/build-session-handoff.mjs';
const core=await import(process.env.IKANT_REVISION_TEST_CORE??'../src/core.mjs');
const ROOT=fileURLToPath(new URL('../',import.meta.url));
const NOW='2026-12-02T09:00:00.000Z';
const sha=s=>createHash('sha256').update(s).digest('hex');
const keys=['IKANT_COGNITION_MODE','IKANT_COMPOSITION_MODE','IKANT_DIALOGUE_KNOWLEDGE_MODE','IKANT_EPISTEMIC_REVISION_MODE','IKANT_FOCUS_MODE','IKANT_COGNITIVE_UTILITY_MODE'];
async function profile(fn){const old=keys.map(k=>process.env[k]);try{process.env[keys[0]]='COMPLETE';delete process.env[keys[1]];delete process.env[keys[2]];process.env[keys[3]]='ON';process.env[keys[4]]='SHADOW';delete process.env[keys[5]];return await fn();}finally{keys.forEach((k,i)=>old[i]===undefined?delete process.env[k]:process.env[k]=old[i]);}}
const request=(q,f,it=false)=>q+(it?' Senza la famiglia fonte ':' Without source family ')+f+'.';
const revision=x=>x.result.integration.epistemic_projection?.counterfactual_revision;
const cases=[
 ['single',[['a','b','f'],['b','z','g']],'DERIVED','UNKNOWN'],
 ['alternate',[['a','b','f'],['b','z','g'],['a','c','h'],['c','z','i']],'DERIVED','DERIVED'],
 ['alias',[['a','b','f'],['b','z','g'],['a','c','f'],['c','z','i']],'DERIVED','UNKNOWN'],
 ['irrelevant',[['a','b','g'],['b','z','h'],['c','d','f']],'DERIVED','DERIVED'],
 ['residual-conflict',[['a','b','f'],['b','z','g'],['a','c','h'],['c','z','i'],['a','c','j','CONTRADICT']],'DERIVED','CONTESTED'],
 ['initial-conflict',[['a','b','f'],['b','z','g'],['a','b','h','CONTRADICT']],'CONTESTED','NOT_QUALIFIABLE'],
 ['absent',[['a','b','g'],['b','z','h']],'DERIVED','NOT_QUALIFIABLE'],
 ['no-path',[['a','b','f'],['c','z','g']],'UNKNOWN','NOT_QUALIFIABLE']
];
function fixture(row,root,it=false,principal='local',session='default'){
 const [id,edges,before,outcome]=row,model='lab'+root,entity=x=>x+root;
 let state=core.initialState(principal,session);
 for(const [i,[a,b,family,relation]] of edges.entries()){
  const statement=it?`Nel modello ${model}, ${entity(a)} dipende da ${entity(b)}.`:`In model ${model}, ${entity(a)} depends on ${entity(b)}.`;
  state=core.addEvidence(state,{claimId:'c'+a+b,statement,sourceId:'s'+i,sourceFingerprint:sha(model+':'+family),observedAt:NOW,relation:relation??'SUPPORT'},principal,session).state;
 }
 const query=it?`Nel modello transitivo ${model}, ${entity('a')} dipende da ${entity('z')}?`:`In transitive model ${model}, does ${entity('a')} depend on ${entity('z')}?`;
 const fingerprint=sha(model+':f');return {id,state,query,text:request(query,fingerprint,it),fingerprint,before,outcome,principal,session,it};
}
function unchanged(before,after){for(const k of ['claims','episodes','revokedSourceFingerprints','revokedSourceAliases','forecasts','cognitiveDeltas','tasks','k2CommandKeys'])assert.deepEqual(after[k],before[k],k);}
async function run(f,options={}){
 const {state,text,principal,session}=f,original=JSON.stringify(state);let calls=0;
 const start=globalThis.__ikantRevisionProofCalls??0;
 const x=await core.cognitiveTurn({state,text,principal,session,now:NOW,provider:async()=>{calls++;return 'The provider should not replace this local result.';},...options});
 const count=(globalThis.__ikantRevisionProofCalls??0)-start;
 assert.equal(JSON.stringify(state),original);unchanged(state,x.state);
 assert.equal(x.state.turns,state.turns+1);assert.equal(x.state.seq,state.seq+1);
 assert.equal(calls,0);assert.equal(x.result.provider_executed,false);assert.equal(x.result.permissions.material_action,false);
 assert.equal(x.result.receipt.external_truth,'NOT_ATTESTED');
 assert.equal(core.verifyLocalTurnReceipt({...x,text,principal,session}),true);
 assert.equal(x.result.integration.epistemic_projection.status,f.before);
 const r=revision(x);assert.ok(r);assert.equal(r.family_sha256,f.fingerprint);assert.equal(r.outcome,f.outcome);assert.equal(r.extra_proofs,f.outcome==='NOT_QUALIFIABLE'?0:1);
 if(process.env.IKANT_REVISION_COUNT==='1')assert.equal(count,1+r.extra_proofs);
 const wording=f.it?{DERIVED:'la derivazione resta supportata',UNKNOWN:'questo non significa falsita',CONTESTED:'la conclusione risulta contestata',NOT_QUALIFIABLE:'non e qualificabile'}:{DERIVED:'the derivation remains supported',UNKNOWN:'this does not mean falsity',CONTESTED:'the conclusion is contested',NOT_QUALIFIABLE:'cannot be qualified'};
 assert.ok(x.result.answer.includes(wording[f.outcome]),x.result.answer);
 assert.ok(x.result.answer.includes(f.it?'Nessuna fonte e stata realmente revocata.':'No source was actually revoked.'));
 return x;
}
test('Revision native: 128 independently labelled bilingual proof families, state and actual answer',()=>profile(async()=>{
 let count=0;
 for(const it of [false,true])for(let n=0;n<8;n++)for(const row of cases){const f=fixture(row,n,it,'reviewer','lesson');await run(f);count++;}
 assert.equal(count,128);
}));
test('Revision native: explicit admission, freshness, foreign family, revocation and no consent inference',()=>profile(async()=>{
 const f=fixture(cases[0],0),base=fixture(cases[6],0);
 const add=(state,statement,extra={})=>core.addEvidence(state,{claimId:'foreign',statement,sourceId:'foreign',sourceFingerprint:f.fingerprint,observedAt:NOW,...extra}).state;
 await run({...base,state:add(base.state,'In model foreign, c depends on d.')});
 await run({...base,state:add(base.state,'In model lab0, c depends on d.',{observedAt:'2026-11-30T00:00:00.000Z',expiresAt:'2026-12-01T00:00:00.000Z'} )});
 await run({...base,state:add(base.state,'In model lab0, c depends on d.',{sourceType:'inference'})});
 const revoked=core.retractSourceFamily(add(base.state,'In model lab0, c depends on d.'),{sourceFingerprint:f.fingerprint}).state;
 await run({...base,state:revoked});
 const mem=core.recordMemory(core.recordMemory(f.state,{id:'own',text:'In model lab0, a0 depends on b0.'}).state,{id:'foreign',text:'In model foreign, a0 depends on b0.'}).state;
 const scoped=await run({...f,state:mem});assert.deepEqual(scoped.result.plan.attention,['own']);assert.equal(scoped.result.memory.retrieved,1);
 const initial=await run(f);
 const restored=await core.cognitiveTurn({state:initial.state,text:f.query,now:NOW});
 assert.equal(restored.result.integration.epistemic_projection.status,'DERIVED');
 const changed=structuredClone(initial);changed.result.integration.epistemic_projection.counterfactual_revision.outcome='DERIVED';
 assert.equal(core.verifyLocalTurnReceipt({...changed,text:f.text}),false);
 assert.equal(core.verifyLocalTurnReceipt({...initial,text:request(f.query,sha('wrong'))}),false);
 for(const [key,value] of [[keys[3],'OFF'],[keys[3],undefined],[keys[3],'INVALID'],[keys[0],'LEGACY'],[keys[0],'ADAPTIVE'],[keys[1],'OFF'],[keys[2],'OFF']]){
  const old=process.env[key];if(value===undefined)delete process.env[key];else process.env[key]=value;
  try{const x=await core.cognitiveTurn({state:f.state,text:f.text,now:NOW});assert.equal(revision(x),undefined);assert.equal(core.verifyLocalTurnReceipt({...x,text:f.text}),true);}finally{if(old===undefined)delete process.env[key];else process.env[key]=old;}
 }
 const opt=await core.cognitiveTurn({state:f.state,text:f.text,now:NOW,remember:true});assert.equal(revision(opt),undefined);
 for(const text of [f.text.replace('Without source family','Perhaps without source family'),f.text.replace('transitive model lab0','transitive model lab0 with unsupported relations'),f.text+' extra'])assert.equal(revision(await core.cognitiveTurn({state:f.state,text,now:NOW})),undefined);
 for(const modifier of [' with parts',' with constraints']){
  const text=f.text.replace('transitive model lab0','transitive model lab0'+modifier);
  await run({...f,text});
 }
 process.env[keys[3]]='OFF';assert.equal(core.verifyLocalTurnReceipt({...initial,text:f.text}),true,'replay is versioned, not current flag');
}));
test('Revision surfaces: actual session-chat and MCP, one writer, retry, verified logo',async t=>{
 t.mock.timers.enable({apis:['Date'],now:new Date(NOW)});
 await profile(async()=>{
  const v=new StateVault({dbPath:':memory:'}),w=new StateVault({dbPath:':memory:'});
  const h=createSessionChatRuntime({vault:v,principal:'local',allowDurable:true,allowAdvanced:true}),m=createMcpRuntime({vault:w,principal:'local',allowPersistentWrites:true});
  try{
   const session='revision',a='In model lab, service depends on supplier.',b='In model lab, supplier depends on cloud.';
   let id=0;
   async function both(args){const x=await(args.remember?h.advancedTurn(args):h.turn(args));const rpc=await m.handle({jsonrpc:'2.0',id:++id,method:'tools/call',params:{name:'ikant_turn',arguments:args}});assert.ok(!rpc.error,JSON.stringify(rpc.error));const y=rpc.result.structuredContent;assert.equal(x.answer,y.answer);assert.deepEqual(x.receipt,y.receipt);assert.equal(x.oneshell.slots.A,x.answer);assert.equal(y.oneshell.slots.A,y.answer);assert.deepEqual(v.load('local',session),w.load('local',session));return {x,y};}
   await both({text:a,requestId:'a1',session,remember:true});await both({text:b,requestId:'a2',session,remember:true});
   const prior=v.load('local',session),q='In transitive model lab, does service depend on cloud?',args={text:request(q,sha(a)),requestId:'a3',session,persist:true};
   const {x,y}=await both(args);assert.equal(y.integration.epistemic_projection.counterfactual_revision.outcome,'UNKNOWN');unchanged(prior,v.load('local',session));assert.equal(v.audit('local',session).events,3);assert.equal(w.audit('local',session).events,3);assert.equal(x.visual.slots.A,x.answer);logo(x.visual);
   const saved=v.load('local',session);assert.equal((await h.turn(args)).status,'ALREADY_APPLIED');assert.equal((await m.callTool('ikant_turn',args)).status,'ALREADY_APPLIED');assert.deepEqual(v.load('local',session),saved);assert.deepEqual(w.load('local',session),saved);
  }finally{h.close();w.close();}
 });
});
function logo(p){const data=p.header.logo_data_uri;assert.equal(p.header.logo_status,'VERIFIED');assert.ok(data.startsWith('data:image/png;base64,'));assert.equal(sha(Buffer.from(data.split(',')[1],'base64')),ONESHELL_BRAND.logo_sha256);const md=p.markdown_fallback_utf8;assert.equal(md.split('![Logo iKant]').length-1,0);const header='**OneShell v.1.0 — Ambiente: iKant-EDU**';assert.ok(md.includes(header));assert.ok(md.indexOf(header)<md.indexOf('**ESITO**'));assert.equal(p.header.title,'OneShell v.1.0 - iKant');assert.match(md,/byte logo verificati; immagine non resa in Markdown/);assert.equal(p.machine_order.join('|'),'ESITO|A|B|PROVA|EDGE|NEXT');}
test('Revision presentation: mandatory canonical R0 even without Node; no A invention',()=>{
 const p=projectOneShellVisual({frame:hostMethodOnlyFrame({edge:'No runner'}),route:'HOST_METHOD_ONLY'});logo(p);assert.equal(p.slots.A,'');const html=renderOneShellReaderHtml({projection:p});assert.match(html,/<img[^>]+data:image\/png;base64,/);assert.equal(p.native_ui_attested,false);
});
test('Revision comparison: same attributed state and proof, one turn instead of two',()=>profile(async()=>{
 let pairs=0,localMs=0,referenceMs=0,localCpu=0,referenceCpu=0;
 for(const it of [false,true])for(let n=0;n<8;n++)for(const row of cases.slice(0,5)){
  const f=fixture(row,n,it);let t=performance.now(),cpu=process.cpuUsage();const local=await core.cognitiveTurn({state:f.state,text:f.text,now:NOW});localMs+=performance.now()-t;let use=process.cpuUsage(cpu);localCpu+=use.user+use.system;
  t=performance.now();cpu=process.cpuUsage();const first=await core.cognitiveTurn({state:f.state,text:f.query,now:NOW});const shadow=core.retractSourceFamily(f.state,{sourceFingerprint:f.fingerprint}).state;const second=await core.cognitiveTurn({state:shadow,text:f.query,now:NOW});referenceMs+=performance.now()-t;use=process.cpuUsage(cpu);referenceCpu+=use.user+use.system;
  assert.equal(first.result.integration.epistemic_projection.status,f.before);assert.equal(second.result.integration.epistemic_projection.status,f.outcome);assert.equal(revision(local).outcome,f.outcome);assert.equal(local.state.turns,f.state.turns+1);assert.equal(revision(local).extra_proofs,1);pairs++;
 }
 assert.equal(pairs,80);console.log(JSON.stringify({scope:'LOCAL_PAIRED_WORK_COST_NOT_INDEPENDENT_UTILITY',pairs,localTurns:pairs,referenceTurns:2*pairs,localMs,referenceMs,localCpu,referenceCpu}));
}));
test('Revision historical: merged predecessor receipts and exact disabled behavior survive',async()=>profile(async()=>{
 const base='220763f0860d4e75422291bb6ad2563639e6079e',bytes=execFileSync('git',['show',base+':src/core.mjs'],{cwd:ROOT});
 assert.equal(createHash('sha1').update('blob '+bytes.length+'\0').update(bytes).digest('hex'),'3445eb9fd6a0b41a354f56765d0a2b744dbfac65');
 const p=join(ROOT,'src','.revision-historical-'+process.pid+'.mjs');
 try{writeFileSync(p,bytes,{flag:'wx'});const old=await import(pathToFileURL(p).href);process.env.IKANT_EPISTEMIC_REVISION_MODE='OFF';
 for(const it of [false,true])for(const row of cases){const f=fixture(row,0,it);for(const text of [f.query,f.text]){const args={state:f.state,text,now:NOW},a=await old.cognitiveTurn(args),b=await core.cognitiveTurn(args);assert.deepEqual(b,a);assert.equal(core.verifyLocalTurnReceipt({...a,text}),true);}}
 }finally{unlinkSync(p);}
}));
test('Revision handoff: current authenticated source lock, original local turns and mandatory R0',()=>{
 const d=mkdtempSync(join(tmpdir(),'ikant-revision-handoff-'));
 try{const p=buildFromGit({directory:ROOT}),stage=join(d,'stage'),zip=join(d,'handoff.zip'),dest=join(d,'verified');
 assert.equal(p.files.length,20);assert.equal(p.lock.handoff_setup.length,4);assert.equal(p.payload.size,27);stagePayload(p.payload,stage);
 execFileSync('python3',['scripts/test-handoff-zip.py',stage,zip,'valid'],{cwd:ROOT});execFileSync('python3',['scripts/verify-session-handoff.py',zip,p.head,sha(readFileSync(zip)),dest],{cwd:ROOT});
 const prompt=readFileSync(join(dest,'project/PROMPT.md'),'utf8'),owner=readFileSync(join(dest,'project/ONESHELL_PRESENTATION.md'),'utf8'),guide=readFileSync(join(dest,'project/INSTALL_SESSION_CHAT.md'),'utf8');
 assert.ok(Buffer.byteLength(prompt)<8000);assert.match(prompt,/R0:\*\* mandatory/);assert.match(owner,/R0 is mandatory/);assert.match(guide,/R0 is mandatory/);assert.match(guide,/IKANT_EPISTEMIC_REVISION_MODE=ON/);
 const a='In model lab, service depends on supplier.',b='In model lab, supplier depends on cloud.',q=request('In transitive model lab, does service depend on cloud?',sha(a));
 const wire=[{event:'advanced_turn',text:a,requestId:'a1',remember:true},{event:'advanced_turn',text:b,requestId:'a2',remember:true},{text:q,requestId:'a3',persist:true},{text:q,requestId:'a3',persist:true}];
 const env={...process.env,IKANT_FOCUS_MODE:'SHADOW',IKANT_SESSION_PROVIDER_ENABLED:'0',IKANT_SESSION_ALLOW_ADVANCED:'1',IKANT_SESSION_ALLOW_DURABLE:'1',IKANT_SESSION_DB_PATH:join(d,'state.sqlite'),IKANT_DIARY_AUTO_ENABLED:'0'};for(const k of ['IKANT_COGNITION_MODE','IKANT_EPISTEMIC_REVISION_MODE','IKANT_COGNITIVE_UTILITY_MODE','IKANT_COMPOSITION_MODE','IKANT_DIALOGUE_KNOWLEDGE_MODE'])delete env[k];
 const r=spawnSync(process.execPath,['src/session-bootstrap.mjs','--run',p.head,join(dest,'source-lock.json')],{cwd:dest,encoding:'utf8',timeout:30000,maxBuffer:2**21,env,input:wire.map(x=>JSON.stringify(x)).join('\n')+'\n'});assert.equal(r.status,0,r.stderr);
 const turns=r.stdout.trim().split('\n').map(JSON.parse).filter(x=>x.schema==='ikant-edu-session-chat-turn/1');assert.equal(turns.length,4,r.stdout);for(const x of turns.slice(0,3)){assert.equal(x.status,'PASS_SCOPED');assert.equal(x.answer,x.oneshell.slots.A);logo(x.visual);}assert.match(turns[2].answer,/this does not mean falsity/);assert.equal(turns[2].receipt.provider_invoked,false);assert.equal(turns[2].central_coherence.schema,'ikant-edu-central-coherence/2');assert.equal(turns[3].status,'ALREADY_APPLIED');assert.equal(turns[3].answer,null);
 }finally{rmSync(d,{recursive:true,force:true});}
});
test('Revision physical: native positive preimage, 11 isolated lesions, count instrumentation and restoration',()=>{
 const file=join(ROOT,'src/core.mjs'),original=readFileSync(file),s=original.toString('utf8');
 const lesions=[
 ['activation',"&&process.env.IKANT_EPISTEMIC_REVISION_MODE==='ON'",''],
 ['eligibility','&&family.length&&family.every(eligible)',''],
 ['clean',"base.projection.status==='DERIVED'&&family.length",'family.length'],
 ['shadow','shadow=retractSourceFamily(state,{sourceFingerprint:fingerprint},revisionScope.principal,revisionScope.session).state;','shadow=state;'],
 ['alternate','if(shadow)after=(residual=dialogueCompositionAnswer(query,shadow,now,revisionScope.witness?\'WITNESS\':true,replay)).projection.status;',"if(shadow)after='UNKNOWN';"],
 ['real-write','if(shadow)after=(residual=dialogueCompositionAnswer(query,shadow,now,revisionScope.witness?\'WITNESS\':true,replay)).projection.status;','if(shadow){Object.assign(state,shadow);after=dialogueCompositionAnswer(query,shadow,now,true,replay).projection.status;}'],
 ['answer','const ordinary=base.answer+\' \'+notes[outcome]+','const ordinary=base.answer+'],
 ['replay','state,p.as_of,true,true,revisionScope);','state,p.as_of,true,true,null);'],
 ['provider','provider:modelAnswer===null?provider:null,intent','provider,intent'],
 ['consent','&&remember!==true?{principal,session', '?{principal,session'],
 ['scope','const query=epistemicProjection?.counterfactual_revision?revisionRequest(intent.original)?.[1]??intent.original:intent.original;', 'const query=intent.original;']
 ];
 function launch(variant,count=false){const env={...process.env};delete env.NODE_TEST_CONTEXT;delete env.IKANT_REVISION_TEST_CORE;delete env.IKANT_REVISION_COUNT;if(variant)env.IKANT_REVISION_TEST_CORE=pathToFileURL(variant).href;if(count)env.IKANT_REVISION_COUNT='1';return spawnSync(process.execPath,['--test','--test-name-pattern=^Revision native',fileURLToPath(import.meta.url)],{cwd:ROOT,encoding:'utf8',timeout:90000,maxBuffer:2**21,env});}
 const pre=launch();assert.equal(pre.status,0,pre.stdout+pre.stderr);assert.match(pre.stdout,/# pass 2/);
 const results=[];
 for(const [id,from,to] of [...lesions,['instrument','function dialogueCompositionAnswer(msg,state,now,structured=false,replay=false,unresolvedReference=false){','function dialogueCompositionAnswer(msg,state,now,structured=false,replay=false,unresolvedReference=false){ globalThis.__ikantRevisionProofCalls=(globalThis.__ikantRevisionProofCalls??0)+1;']]){
  assert.equal(s.split(from).length,2,id);const body=s.replace(from,()=>to),p=join(ROOT,'src','.revision-'+process.pid+'-'+id+'.mjs');
  try{writeFileSync(p,body,{flag:'wx'});execFileSync(process.execPath,['--check',p]);const run=launch(p,id==='instrument');if(id==='instrument'){assert.equal(run.status,0,run.stdout+run.stderr);assert.match(run.stdout,/# pass 2/);}else{const killed=!run.error&&run.status!==0&&run.stdout.includes('not ok')&&(run.stdout.includes('AssertionError')||(id==='clean'&&run.stdout.includes('COGNITIVE_INTEGRATION_INVALID')));results.push({id,killed,exit:run.status});assert.ok(killed,id+' '+run.stdout+run.stderr);}}
  finally{unlinkSync(p);}
 }
 assert.deepEqual(readFileSync(file),original);const post=launch();assert.equal(post.status,0,post.stdout+post.stderr);console.log(JSON.stringify({scope:'NATIVE_PHYSICAL_COUNTERFACTUAL_REVISION',total:results.length,killed:results.filter(x=>x.killed).length,restored:true,results}));
});

test('Gold native: bilingual residual proof and historical receipt continuity',()=>profile(async()=>{
 for(const it of [false,true])for(let n=0;n<4;n++)for(const row of cases){
  const f=fixture(row,n,it);delete process.env[keys[5]];const prior=await run(f);process.env[keys[5]]='ON';const x=await run(f);
  assert.deepEqual(x.state,prior.state);assert.deepEqual(x.result.central_coherence.bounded_computation,prior.result.central_coherence.bounded_computation);
  const marker=it?' Fonti residue attribuite: ':' Residual sources: ',show=['DERIVED','CONTESTED'].includes(f.outcome);
  assert.equal(revision(x).schema,'ikant-counterfactual-epistemic-revision/'+(show?'3':'1'));
  assert.equal(x.result.answer.includes(marker),show);
  if(show){const residual=x.result.answer.split(marker)[1];const support=f.id==='irrelevant'?['s0','s1']:['s2','s3'];for(const id of support)assert.ok(residual.includes(':'+id));assert.ok(!residual.includes(':'+(f.id==='irrelevant'?'s2':'s0')));if(f.outcome==='CONTESTED')assert.ok(residual.includes(':s4'));assert.ok(residual.includes('a'+n+' -> '+(f.id==='irrelevant'?'b':'c')+n+' -> z'+n));}
  else assert.equal(x.result.answer,prior.result.answer);
  assert.equal(core.verifyLocalTurnReceipt({...prior,text:f.text}),true);
  delete process.env[keys[5]];assert.equal(core.verifyLocalTurnReceipt({...x,text:f.text}),true);
 }
}));
test('Gold native: multidimensional same-state diagnosis, no added lesions or benefit claim',()=>profile(async()=>{
 const text='Explain cost, risk and options.',state=core.initialState(),args={text,state,now:NOW};
 const count=async()=>{const before=globalThis.__ikantGoldLesions??0;const r=await core.cognitiveTurn(args);return {r,n:(globalThis.__ikantGoldLesions??0)-before};};
 const a=await count();process.env[keys[5]]='ON';const b=await count(),c=b.r.result.central_coherence;
 assert.equal(c.schema,'ikant-edu-central-coherence/2');assert.equal(c.interpretation,'MULTIDIMENSIONAL_EFFECTS_NOT_BENEFIT_OR_EMERGENT_EFFICACY');assert.equal(c.authority,0);
 const rel=c.contrasts.find(r=>r.facet==='RELATIONS');assert.equal(rel.decision_changed,false);assert.ok(rel.nonmode_effects.includes('RELATIONS'));assert.equal(rel.diagnostic_scope,'SAME_STATE_UNCONFOUNDED');
 assert.deepEqual(b.r.state,a.r.state);assert.equal(b.r.result.answer,a.r.result.answer);assert.deepEqual(b.r.result.integration,a.r.result.integration);assert.equal(b.n,a.n);if(process.env.IKANT_REVISION_COUNT==='1')assert.ok(b.n>0);
 const pre=await core.cognitiveTurn({...args,ablateFaculties:{semantic:true}});assert.deepEqual(pre.result.central_coherence.contrasts.find(r=>r.facet==='SEMANTIC').nonmode_effects,[]);
 const forged=structuredClone(pre.result.central_coherence);forged.contrasts.find(r=>r.facet==='SEMANTIC').nonmode_effects=['CONCEPTS'];assert.equal(core.validateCentralCoherence(forged),false);
 const input={state,intent:core.understandIntent(text),psyche:state.psyche,now:NOW,cognitionMode:'COMPLETE'},actual=core.evaluateCausalLesion(input),selected={...actual,mode:'VERIFY'};
 const conf=core.evaluateCentralCoherence(input,selected,{baselineControl:actual,utilityDiagnostic:true});assert.ok(conf.contrasts.every(x=>x.diagnostic_scope==='ADMISSION_CONFOUNDED'&&!x.nonmode_effects.length));
 assert.equal(core.verifyLocalTurnReceipt({...a.r,text}),true);assert.equal(core.verifyLocalTurnReceipt({...b.r,text}),true);
 for(const mode of ['LEGACY','ADAPTIVE']){process.env[keys[0]]=mode;assert.equal((await core.cognitiveTurn(args)).result.central_coherence.schema,'ikant-edu-central-coherence/1');}
 process.env[keys[0]]='COMPLETE';for(const flag of ['OFF','INVALID']){process.env[keys[5]]=flag;assert.deepEqual(await core.cognitiveTurn(args),a.r);}
}));
test('Gold surfaces: same receipt-bound diagnosis on Session Chat and MCP',async t=>{
 t.mock.timers.enable({apis:['Date'],now:new Date(NOW)});
 await profile(async()=>{process.env[keys[5]]='ON';const v=new StateVault({dbPath:':memory:'}),w=new StateVault({dbPath:':memory:'}),h=createSessionChatRuntime({vault:v,principal:'local'}),m=createMcpRuntime({vault:w,principal:'local'});
 try{const args={text:'Explain cost, risk and options.',requestId:'gold1',session:'gold'},a=await h.turn(args),b=(await m.handle({jsonrpc:'2.0',id:1,method:'tools/call',params:{name:'ikant_turn',arguments:args}})).result.structuredContent;
 assert.equal(a.answer,b.answer);assert.deepEqual(a.receipt,b.receipt);assert.deepEqual(a.central_coherence,b.central_coherence);assert.equal(a.central_coherence.schema,'ikant-edu-central-coherence/2');assert.deepEqual(v.load('local','gold'),w.load('local','gold'));assert.equal(a.oneshell.slots.A,a.answer);logo(a.visual);
 }finally{h.close();w.close();}});
});
test('Gold physical: reuse existing lesion and proof counts, reject new adversaries',()=>{
 const file=join(ROOT,'src/core.mjs'),original=readFileSync(file),s=original.toString('utf8');
 const lesions=[
 ['blind','Object.keys(before).filter(k=>stable(before[k])!==stable(after[k]))','[]'],
 ['confounded','const comparable=opts.baselineControl===actual;','const comparable=true;'],
 ['preablated-forged','d.nonmode_effects=preablated||!comparable?[]:',"d.nonmode_effects=preablated?['RELATIONS']:!comparable?[]:"],
 ['preablated-equivalent','d.nonmode_effects=preablated||!comparable?[]:','d.nonmode_effects=!comparable?[]:'],
 ['admission',"utilityDiagnostic:cognitionMode==='COMPLETE'&&process.env.IKANT_COGNITIVE_UTILITY_MODE==='ON'",'utilityDiagnostic:true'],
 ['wrong-witness',"+residual.proof_sources.join(', ')+","+'user:wrong'+"],
 ['wrong-path',"+residual.proof_path.join(' -> ')+'.':'';","+'invented'+'.':'';"],
 ['omit-witness',"const answer=ordinary+(include?witness:'');","const answer=ordinary;"],
 ['replay-witness',"witness:['ikant-counterfactual-epistemic-revision/2','ikant-counterfactual-epistemic-revision/3'].includes(p.counterfactual_revision.schema)","witness:false"],
 ['instrument','function dialogueCompositionAnswer(msg,state,now,structured=false,replay=false,unresolvedReference=false){','function dialogueCompositionAnswer(msg,state,now,structured=false,replay=false,unresolvedReference=false){ globalThis.__ikantRevisionProofCalls=(globalThis.__ikantRevisionProofCalls??0)+1;']
 ];
 function launch(variant,count=false){const env={...process.env};delete env.NODE_TEST_CONTEXT;delete env.IKANT_REVISION_TEST_CORE;delete env.IKANT_REVISION_COUNT;if(variant)env.IKANT_REVISION_TEST_CORE=pathToFileURL(variant).href;if(count)env.IKANT_REVISION_COUNT='1';return spawnSync(process.execPath,['--test','--test-name-pattern=^Gold native',fileURLToPath(import.meta.url)],{cwd:ROOT,encoding:'utf8',timeout:90000,maxBuffer:2**21,env});}
 const pre=launch();assert.equal(pre.status,0,pre.stdout+pre.stderr);
 const results=[];
 for(const [id,from,to] of lesions){assert.equal(s.split(from).length,2,id);let body=s.replace(from,()=>to);const p=join(ROOT,'src','.gold-'+process.pid+'-'+id+'.mjs');
  if(id==='instrument'){const anchor='export function evaluateCausalLesion(input,{ablateReticulum=false,ablateGraph=false,ablateFaculties={},ablateCognitiveDelta=false}={}) {';assert.equal(body.split(anchor).length,2);body=body.replace(anchor,anchor+' globalThis.__ikantGoldLesions=(globalThis.__ikantGoldLesions??0)+1;');}
  try{writeFileSync(p,body,{flag:'wx'});execFileSync(process.execPath,['--check',p]);const run=launch(p,id==='instrument');if(id==='instrument'||id==='preablated-equivalent'){assert.equal(run.status,0,run.stdout+run.stderr);}else{const killed=!run.error&&run.status!==0&&run.stdout.includes('not ok')&&(run.stdout.includes('AssertionError')||run.stdout.includes('CENTRAL_COHERENCE_INVALID'));results.push({id,killed,exit:run.status});assert.ok(killed,id+' '+run.stdout+run.stderr);}}
  finally{unlinkSync(p);}
 }
 assert.deepEqual(readFileSync(file),original);assert.equal(launch().status,0);console.log(JSON.stringify({scope:'GOLD_NATIVE_PHYSICAL',total:results.length,killed:results.filter(x=>x.killed).length,restored:true,results}));
});

test('Gold history: exact PR89 core receipts remain valid and OFF is byte-equivalent',()=>profile(async()=>{
 const sha1='2a7205d3c2742bdf4546db04c0327fb8890cfcc0',bytes=execFileSync('git',['cat-file','blob',sha1],{cwd:ROOT});
 assert.equal(createHash('sha1').update('blob '+bytes.length+'\0').update(bytes).digest('hex'),sha1);
 const p=join(ROOT,'src','.gold-history-'+process.pid+'.mjs');
 try{writeFileSync(p,bytes,{flag:'wx'});const old=await import(pathToFileURL(p).href);
  for(const it of [false,true])for(const row of cases){const f=fixture(row,0,it);for(const text of [f.query,f.text]){const args={state:f.state,text,now:NOW};delete process.env[keys[5]];const prior=await old.cognitiveTurn(args),off=await core.cognitiveTurn(args);assert.deepEqual(off,prior);process.env[keys[5]]='ON';assert.equal(core.verifyLocalTurnReceipt({...prior,text}),true);}}
 }finally{unlinkSync(p);}
}));
test('Gold native: bounded residual proof never overflows or creates an extra proof',()=>profile(async()=>{
 let state=core.initialState();const family=sha('long-family');
 for(const prefix of ['x','y'])for(let i=0;i<18;i++){
  const a=i===0?'start':prefix+i,b=i===17?'end':prefix+(i+1),sourceId=prefix+i+'a'.repeat(78);
  state=core.addEvidence(state,{claimId:prefix+i,statement:'In model lab, '+a+' depends on '+b+'.',sourceId,sourceFingerprint:prefix==='x'&&i===0?family:sha(prefix+i),observedAt:NOW}).state;
 }
 const query='In transitive model lab, does start depend on end?',f={state,text:request(query,family),principal:'local',session:'default',fingerprint:family,before:'DERIVED',outcome:'DERIVED',it:false};
 const prior=await run(f);process.env[keys[5]]='ON';const x=await run(f);assert.equal(revision(x).schema,'ikant-counterfactual-epistemic-revision/1');assert.equal(x.result.answer,prior.result.answer);assert.deepEqual(x.state,prior.state);
}));

// The predecessor is a Git witness, not a reconstruction from the new formatter.
test('Compact residual proof: native predecessor replay, scored consumer, no new authority',()=>profile(async()=>{
 const p=join(ROOT,'src','.compact-predecessor-'+process.pid+'.mjs');
 const {scoreSynthesisTurn}=await import('../scripts/adaptive-strategy-synthesis.mjs');
 const prior=execFileSync('git',['show','5691c318f93ca48e48ac8543111d91680c01be18:src/core.mjs'],{cwd:ROOT});
 try{writeFileSync(p,prior,{flag:'wx'});const old=await import(pathToFileURL(p));
  for(const it of [false,true])for(const row of cases){
   const f=fixture(row,7,it),args={state:f.state,text:f.text,principal:f.principal,session:f.session,now:NOW,remember:false};
   process.env[keys[5]]='OFF';const v1=await old.cognitiveTurn(args);
   process.env[keys[5]]='ON';const v2=await old.cognitiveTurn(args),v3=await run(f);
   const proof=['DERIVED','CONTESTED'].includes(f.outcome),expected={status:f.before,outcome:f.outcome,path:proof?['a7',f.id==='irrelevant'?'b7':'c7','z7']:null};
   const criterion={language:it?'it':'en',expected};
   assert.deepEqual(v3.state,v2.state);assert.deepEqual(v3.result.permissions,v2.result.permissions);
   assert.equal(core.verifyLocalTurnReceipt({...v1,text:f.text}),true);assert.equal(core.verifyLocalTurnReceipt({...v2,text:f.text}),true);
   assert.equal(scoreSynthesisTurn(criterion,v2).correct,true);assert.equal(scoreSynthesisTurn(criterion,v3).correct,true);
   if(proof){assert.equal(revision(v2).schema,'ikant-counterfactual-epistemic-revision/2');assert.equal(revision(v3).schema,'ikant-counterfactual-epistemic-revision/3');assert.ok(Buffer.byteLength(v3.result.answer)<Buffer.byteLength(v2.result.answer));
    const forged=structuredClone(v3);revision(forged).schema=revision(v2).schema;assert.equal(core.verifyLocalTurnReceipt({...forged,text:f.text}),false);
   }else assert.deepEqual(v3,v2);
  }
 }finally{unlinkSync(p);}
}));
