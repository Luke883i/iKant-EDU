import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync,writeFileSync,unlinkSync,mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {spawnSync,execFileSync} from 'node:child_process';
import {initialState,addEvidence,cognitiveTurn,verifyLocalTurnReceipt} from '../src/core.mjs';
const {createRecurrentLocalLearning,replayLearningHistory}=await import(process.env.IKANT_LEARNING_TEST_MODULE??'../scripts/adaptive-recurrent-learning.mjs');
const now='2026-12-03T08:00:00.000Z',principal='recurrent-local',session='qualified';
const sha=s=>createHash('sha256').update(s).digest('hex');
const digest=x=>sha(JSON.stringify(x));
const single=[['a','b','f'],['b','z','g']],alternate=[...single,['a','c','h'],['c','z','i']];
function fixture(model,edges,outcome,path=null,stratum='knowledge',it=false,rootEpoch=''){
 let state=initialState(principal,session);const f=sha(model+':f'+rootEpoch);
 for(const [i,[a,b,family]] of edges.entries())state=addEvidence(state,{claimId:'c'+i,statement:'In model '+model+', '+a+' depends on '+b+'.',sourceId:'s'+i,sourceFingerprint:sha(model+':'+family+rootEpoch),observedAt:now},principal,session).state;
 const q=it?'Nel modello transitivo '+model+', a dipende da z?':'In transitive model '+model+', does a depend on z?';
 return {family:model,stratum,text:q+(outcome===null?'':(it?' Senza la famiglia fonte ':' Without source family ')+f+'.'),state,principal,session,now,language:it?'it':'en',expected:{status:'DERIVED',outcome,path},q};
}
async function data(prefix,profile='REVISION_ONLY'){
 const training=[fixture(prefix+'train1',single,'UNKNOWN'),fixture(prefix+'train2',alternate,'DERIVED',['a','c','z']),fixture(prefix+'train3',[['a','z','f']],null),fixture(prefix+'train4',single,null)];
 const labelled=['knowledge','decision','continuity'].flatMap((stratum,s)=>[
 fixture(prefix+'hold'+s+'a',[['a','p','f'],['p','q','g'],['q','z','h']],'UNKNOWN',null,stratum,true),
 fixture(prefix+'hold'+s+'b',[['a','p','f'],['p','z','g'],['a','q','h'],['q','r','i'],['r','z','j']],'DERIVED',['a','q','r','z'],stratum),
 fixture(prefix+'hold'+s+'c',[['a','p','g'],['p','z','h'],['q','r','f']],'DERIVED',['a','p','z'],stratum,true),
 fixture(prefix+'hold'+s+'d',[['a','p','g'],['p','z','h']],'NOT_QUALIFIABLE',null,stratum),
 fixture(prefix+'hold'+s+'e',[['a','p','g'],['p','q','h'],['q','z','i']],null,null,stratum,true)]);
 const heldout=await Promise.all(labelled.map(async t=>{if(t.stratum==='continuity'){const prior=await cognitiveTurn({text:t.q,state:t.state,principal,session,now});assert.equal(verifyLocalTurnReceipt({...prior,text:t.q,principal,session}),true);return {...t,state:prior.state};}return t;}));return {profile,training,heldout};
}
const targetEdges=[['a','u','f'],['u','v','g'],['v','z','h'],['a','w','i'],['w','z','j']];
function seed(shortSource=false){let state=initialState(principal,session);for(let n=0;n<8;n++)for(const [i,[a,b,f]] of targetEdges.entries()){const model='target'+n;state=addEvidence(state,{claimId:'t'+n+'c'+i,statement:'In model '+model+', '+a+' depends on '+b+'.',sourceId:'s'+n+'x'+i+(shortSource?'':'-attributed-support'),sourceFingerprint:sha(model+':'+f),observedAt:now},principal,session).state;}return state;}
function task(n,id,path=['a','w','z'],maxAnswerBytes=8192,it=false){const f=fixture('target'+n,targetEdges,'DERIVED',path,'knowledge',it);return {text:f.text,requestId:id,language:f.language,expected:f.expected,maxAnswerBytes};}
const grant=(q,extra={})=>({ack:'LOCAL_OPERATOR_ADOPT_QUALIFIED_STRATEGY',scope:q.scope,qualification_sha256:q.qualification_sha256,ttlMs:600000,maxTurns:8,...extra});
function host(state=seed()){return createRecurrentLocalLearning({principal,session,state});}
const rehash=r=>{let tail='0'.repeat(64);for(const event of r.history){delete event.digest;event.previous=tail;tail=digest(event);event.digest=tail;}r.tail=tail;return r;};
test('Problem cohorts stay disjoint across local recurrent rounds',async()=>{
 for(const kind of ['rekey-evaluation','translate-live-task']){
  const h=createRecurrentLocalLearning({principal,session,state:seed(),contextual:true,qualified:true});
  try{
   const first=await data('prior');await h.startRound({...first,tasks:[task(0,'first')]});await h.observe('mcp');
   const before=h.snapshot(),state=await h.readState(),fresh=await data('fresh');
   if(kind==='rekey-evaluation')fresh.heldout[0]={...fixture('priorhold0a',[['a','p','f'],['p','q','g'],['q','z','h']],'UNKNOWN',null,'knowledge',true,'-rekey'),family:'rekeyed-prior-holdout'};
   await assert.rejects(h.startRound({...fresh,tasks:[task(kind==='translate-live-task'?0:1,'second',['a','w','z'],8192,kind==='translate-live-task')]}),/LEARNING_PROBLEM_OVERLAP/);
   assert.deepEqual(h.snapshot(),before);assert.deepEqual(await h.readState(),state);assert.equal(replayLearningHistory(before),true);
   await h.startRound({...await data('control'),tasks:[task(2,'control')]});assert.equal(h.snapshot().round,2);
  }finally{await h.close();}
 }
});
test('Learning recurrent causal memory, degradation and selective future veto',async()=>{
 const h=host(),initial=await h.readState();let contrast;
 try{
  const d1=await data('r1'),p1=task(0,'first'),r1=await h.startRound({...d1,tasks:[p1]});assert.equal(r1.qualification.eligible,true);assert.equal(r1.learned.status,'UNOBSERVED');assert.equal(r1.mayRequestGrant,true);
  await h.authorize(grant(r1.qualification));const a=await h.observe('chat');assert.equal(a.selected,true);assert.equal(a.classification,'BENEFIT');assert.equal(a.baselineMeasurement.accepted,false);assert.equal(a.actualMeasurement.accepted,true);assert.equal(a.learned.status,'RETAIN');assert.equal(a.learned.positive,1);
  const state1=await h.readState();assert.equal(state1.turns,initial.turns+1);
  const d2=await data('r2'),tight=task(1,'tight',null,280),after=task(2,'after',null,8192,true);const r2=await h.startRound({...d2,tasks:[tight,after]});assert.equal(r2.qualification.eligible,true);assert.equal(r2.learned.status,'RETAIN');assert.equal(r2.learned.positive,1);assert.deepEqual(await h.readState(),state1);
  await assert.rejects(h.authorize(grant(r1.qualification)),/ADOPTION_GRANT_REJECTED/);await h.authorize(grant(r2.qualification));const b=await h.observe('mcp');assert.equal(b.selected,true);assert.equal(b.classification,'DEGRADATION_OR_UNSAFE');assert.equal(b.baselineMeasurement.semantic,true);assert.equal(b.actualMeasurement.semantic,true);assert.equal(b.baselineMeasurement.accepted,true);assert.equal(b.actualMeasurement.accepted,false);assert.ok(b.baselineMeasurement.bytes<=280&&b.actualMeasurement.bytes>280);assert.equal(b.learned.status,'SUSPENDED');assert.equal(b.learned.negative,1);assert.equal(b.learned.positive,1);
  const c=await h.observe('chat');assert.equal(c.selected,false);assert.equal(c.classification,'BASELINE_ONLY');assert.equal(c.learned.negative,1);assert.equal(c.learned.status,'SUSPENDED');assert.equal(c.actualMeasurement.accepted,true);
  const state2=await h.readState(),d3=await data('r3'),p3=task(3,'blocked',null,280);const r3=await h.startRound({...d3,tasks:[p3]});assert.equal(r3.qualification.eligible,true);assert.equal(r3.learned.status,'SUSPENDED');assert.equal(r3.mayRequestGrant,false);await assert.rejects(h.authorize(grant(r3.qualification)),/LEARNING_SUSPENDED/);
  // Matched fresh host has the same state and request, but lacks learned history.
  contrast=host(state2);const fresh=await contrast.startRound({...d3,tasks:[p3]});assert.equal(fresh.qualification.eligible,true);assert.equal(fresh.mayRequestGrant,true);await contrast.authorize(grant(fresh.qualification));const x=await contrast.observe('mcp'),y=await h.observe('mcp');assert.equal(x.selected,true);assert.equal(y.selected,false);assert.equal(x.actualMeasurement.accepted,false);assert.equal(y.actualMeasurement.accepted,true);assert.notEqual(x.result.answer,y.result.answer);assert.equal(x.result.receipt.request_sha256,y.result.receipt.request_sha256);assert.deepEqual((await contrast.readState()).claims,(await h.readState()).claims);
  const d4=await data('r4','PR93'),r4=await h.startRound({...d4,tasks:[task(4,'other',null,8192,true)]});assert.equal(r4.qualification.eligible,true);assert.equal(r4.learned.status,'UNOBSERVED');assert.equal(r4.mayRequestGrant,true);await h.authorize(grant(r4.qualification));const z=await h.observe('chat');assert.equal(z.selected,true);assert.equal(z.classification,'BENEFIT');assert.equal(z.learned.status,'RETAIN');
  const final=await h.readState();assert.equal(final.turns,initial.turns+5);assert.deepEqual(final.claims,initial.claims);assert.deepEqual(final.episodes,initial.episodes);
  const report=h.snapshot();assert.equal(report.round,4);assert.equal(report.history.filter(e=>e.type==='OBSERVATION').length,5);assert.equal(Object.values(report.knowledge).filter(k=>k.status==='SUSPENDED').length,1);assert.equal(replayLearningHistory(report),true);
  const changed=structuredClone(report);changed.history.find(e=>e.type==='OBSERVATION').actual.answer='forged';assert.equal(replayLearningHistory(changed),false);const forged=structuredClone(report);forged.history.find(e=>e.type==='OBSERVATION').learned.positive=999;assert.equal(replayLearningHistory(rehash(forged)),false);const changedPlan=structuredClone(report);changedPlan.history.find(e=>e.type==='OBSERVATION').task.maxAnswerBytes=1;assert.equal(replayLearningHistory(rehash(changedPlan)),false);
  report.knowledge={};assert.equal(replayLearningHistory(report),false);assert.equal(replayLearningHistory(h.snapshot()),true);
  console.log('LEARNING '+JSON.stringify({rounds:4,observations:5,retained:2,suspended:1,baselineBytes:b.baselineMeasurement.bytes,selectedBytes:b.actualMeasurement.bytes,causalVeto:true}));
 }finally{if(contrast)await contrast.close();await h.close();}
});
test('Learning compact proof preserves the former tight task without false degradation',async()=>{
 const h=host(seed(true));try{const d=await data('compact-fit'),r=await h.startRound({...d,tasks:[task(1,'compact-fit',null,280)]});assert.equal(r.qualification.eligible,true);await h.authorize(grant(r.qualification));const a=await h.observe('mcp');assert.equal(a.selected,true);assert.equal(a.baselineMeasurement.semantic,true);assert.equal(a.actualMeasurement.semantic,true);assert.equal(a.baselineMeasurement.accepted,true);assert.equal(a.actualMeasurement.accepted,true);assert.ok(a.actualMeasurement.bytes<=280);assert.equal(a.classification,'NO_NET_BENEFIT');assert.equal(a.learned.negative,0);assert.equal(replayLearningHistory(h.snapshot()),true);console.log('COMPACT_FIT '+JSON.stringify({baseline:a.baselineMeasurement.bytes,selected:a.actualMeasurement.bytes}));}finally{await h.close();}
});
test('Learning neutral tail suspends rather than inventing benefit',async()=>{
 const h=host();try{const d=await data('neutral'),r=await h.startRound({...d,tasks:[task(0,'n1',null),task(1,'n2',null),task(2,'n3',null)]});await h.authorize(grant(r.qualification));const a=await h.observe('chat');assert.equal(a.classification,'NO_NET_BENEFIT');assert.equal(a.learned.status,'UNOBSERVED');assert.equal(a.learned.neutralTail,1);const b=await h.observe('mcp');assert.equal(b.classification,'NO_NET_BENEFIT');assert.equal(b.learned.status,'SUSPENDED');assert.equal(b.learned.neutralTail,2);const c=await h.observe('chat');assert.equal(c.selected,false);assert.equal(c.learned.neutral,2);assert.equal(replayLearningHistory(h.snapshot()),true);}finally{await h.close();}
});
test('Learning precommitted plan, no grant, replay and fresh evidence boundaries',async()=>{
 const h=host();try{const d=await data('bounds'),p=task(0,'p');await assert.rejects(h.startRound({...d,tasks:[{...p,score:1}]}),/LEARNING_PLAN_SCOPE/);await assert.rejects(h.startRound({...d,tasks:[p,{...p,requestId:'duplicate-text'}]}),/LEARNING_PLAN_SCOPE/);
  await assert.rejects(h.startRound({...d,tasks:[{...p,text:d.heldout[0].text,language:'it'}]}),/LEARNING_PLAN_SCOPE/);const r=await h.startRound({...d,tasks:[p]});p.expected.path=null;p.maxAnswerBytes=1;const a=await h.observe('mcp');assert.equal(a.selected,false);assert.equal(a.classification,'BASELINE_ONLY');assert.equal(a.learned.status,'UNOBSERVED');assert.equal(Object.keys(h.snapshot().knowledge).length,0);assert.equal(h.snapshot().history[0].plan[0].maxAnswerBytes,8192);await assert.rejects(h.observe(),/LEARNING_NO_PLANNED_TASK/);
  await assert.rejects(h.startRound({...d,tasks:[task(1,'new')]}),/LEARNING_PRIOR_EVIDENCE_OVERLAP/);const d2=await data('bounds2');await assert.rejects(h.startRound({...d2,tasks:[task(0,'p')]}),/LEARNING_REPLAY/);await assert.rejects(h.authorize(grant(r.qualification,{qualification_sha256:'0'.repeat(64)})),/ADOPTION_GRANT_REJECTED/);assert.equal(replayLearningHistory(h.snapshot()),true);
 }finally{await h.close();}
});
test('Learning physical source lesions',()=>{
 const root=fileURLToPath(new URL('../',import.meta.url)),source=join(root,'scripts/adaptive-recurrent-learning.mjs'),original=readFileSync(source,'utf8');
 const recurrent='recurrent causal',neutral='neutral tail',bounds='precommitted plan';
 const attacks=[
 ['forget',"round++;current={runtime,profile,...frozen,planned,key,index:0,requested};","knowledge.clear();round++;current={runtime,profile,...frozen,planned,key,index:0,requested};",recurrent],
 ['veto',"&&knowledge.get(current.key)?.status!=='SUSPENDED'",'',recurrent],
 ['revoke',"if(next.status==='SUSPENDED'||classification==='NO_QUALIFIED_CREDIT')await c.runtime.revoke();","if(false)await c.runtime.revoke();",recurrent],
 ['budget',"accepted:semantic&&size<=task.maxAnswerBytes","accepted:semantic",recurrent],
 ['neutral',"if(next.neutralTail>=2)next.status='SUSPENDED';","if(next.neutralTail>=3)next.status='SUSPENDED';",neutral],
 ['unselected',"if(b.selected){must(c.key,'LEARNING_UNBOUND_SELECTION');","if(true){must(c.key,'LEARNING_UNBOUND_SELECTION');",bounds],
 ['replay',"must(classification===row.classification&&sha(expected)===sha(row.learned),'LEARNING_REDUCTION');",'',recurrent],
 ['precommit','return structuredClone(tasks);','return tasks;',bounds],
 ['fresh',"must([...frozen.training,...frozen.heldout].every(t=>!priorTasks.has(t.text))&&frozen.heldout.every(t=>!priorEvaluation.has(t.text)&&!corpus.has(t.text)),'LEARNING_PRIOR_EVIDENCE_OVERLAP');",'',bounds]
 ];
 const run=(pattern,file)=>{const env={...process.env};delete env.NODE_TEST_CONTEXT;delete env.IKANT_LEARNING_TEST_MODULE;if(file)env.IKANT_LEARNING_TEST_MODULE=pathToFileURL(file).href;return spawnSync(process.execPath,['--test','--test-name-pattern=Learning '+pattern,fileURLToPath(import.meta.url)],{env,encoding:'utf8',timeout:60000});};
 for(const pattern of [recurrent,neutral,bounds]){const green=run(pattern);assert.equal(green.status,0,green.stdout+green.stderr);}
 for(const [id,from,to,pattern] of [...attacks,['equivalent','next.neutralTail>=2','2<=next.neutralTail',neutral]]){assert.equal(original.split(from).length,2,id);const p=join(root,'scripts/.learning-'+process.pid+'-'+id+'.mjs');try{writeFileSync(p,original.replace(from,()=>to),{flag:'wx'});execFileSync(process.execPath,['--check',p]);const red=run(pattern,p);if(id==='equivalent')assert.equal(red.status,0,red.stdout+red.stderr);else assert.ok(!red.error&&red.status===1&&red.stdout.includes('AssertionError')&&/# fail [1-9]/.test(red.stdout),'SURVIVOR '+id+' '+red.stdout+red.stderr);console.log('LEARNING_PHYSICAL '+id+' '+(id==='equivalent'?'PRESERVED':'KILLED'));}finally{unlinkSync(p);}}
 for(const pattern of [recurrent,neutral,bounds])assert.equal(run(pattern).status,0,'restoration '+pattern);assert.equal(readFileSync(source,'utf8'),original);
});

// PR98's fixtures and native harness are reused; the default v1 policy stays
// intact. Contextual transfer is across task requirements, not model names.
function contextSeed(){let state=seed();const edges=[['a','b','f'],['b','z','g'],['a','k','h'],['k','m','i'],['m','z','j']];for(const [i,[a,b,f]] of edges.entries())state=addEvidence(state,{claimId:'transfer'+i,statement:'In model transfer, '+a+' depends on '+b+'.',sourceId:'transfer'+i,sourceFingerprint:sha('transfer:'+f),observedAt:now},principal,session).state;return state;}
const contextHost=(state=contextSeed())=>createRecurrentLocalLearning({principal,session,state,contextual:true});
function transferTask(){const f=fixture('transfer',[['a','b','f'],['b','z','g'],['a','k','h'],['k','m','i'],['m','z','j']],'DERIVED',['a','k','m','z'],'knowledge',true);return {text:f.text,requestId:'ctx-transfer',language:f.language,expected:f.expected,maxAnswerBytes:8192};}
async function grantAndObserve(h,r,surface='chat'){await h.authorize(grant(r.qualification));return h.observe(surface);}
test('Contextual learning distinguishes proof and concise tasks against the coarse veto',async()=>{
 const contextual=contextHost(),coarse=host(contextSeed());try{
  const d1=await data('ctx1'),p1=task(0,'ctx-proof');
  for(const h of [contextual,coarse]){const r=await h.startRound({...d1,tasks:[p1]});const a=await grantAndObserve(h,r);assert.equal(a.classification,'BENEFIT');}
  const d2=await data('ctx2'),p2=task(1,'ctx-tight',null,280);
  for(const h of [contextual,coarse]){const r=await h.startRound({...d2,tasks:[p2]});const b=await grantAndObserve(h,r,'mcp');assert.equal(b.classification,'DEGRADATION_OR_UNSAFE');assert.equal(b.actualMeasurement.semantic,true);assert.equal(b.baselineMeasurement.accepted,true);assert.equal(b.actualMeasurement.accepted,false);assert.equal(b.learned.status,'SUSPENDED');}
  assert.deepEqual(await contextual.readState(),await coarse.readState());
  const d3=await data('ctx3'),p3=transferTask(),r3=await contextual.startRound({...d3,tasks:[p3]}),c3=await coarse.startRound({...d3,tasks:[p3]});
  assert.equal(r3.learned.status,'RETAIN');assert.equal(r3.mayRequestGrant,true);assert.equal(c3.learned.status,'SUSPENDED');assert.equal(c3.mayRequestGrant,false);await assert.rejects(coarse.authorize(grant(c3.qualification)),/LEARNING_SUSPENDED/);
  const useful=await grantAndObserve(contextual,r3,'mcp'),lost=await coarse.observe('mcp');assert.equal(useful.selected,true);assert.equal(useful.actualMeasurement.accepted,true);assert.equal(lost.selected,false);assert.equal(lost.actualMeasurement.accepted,false);assert.equal(useful.result.receipt.request_sha256,lost.result.receipt.request_sha256);
  const d4=await data('ctx4'),r4=await contextual.startRound({...d4,tasks:[task(3,'ctx-reject',null,280)]});assert.equal(r4.learned.status,'SUSPENDED');assert.equal(r4.globalBlocked,false);await assert.rejects(contextual.authorize(grant(r4.qualification)),/LEARNING_SUSPENDED/);const concise=await contextual.observe('chat');assert.equal(concise.selected,false);assert.equal(concise.actualMeasurement.accepted,true);
  const d5=await data('ctx5');await assert.rejects(contextual.startRound({...d5,tasks:[task(4,'mix-a'),task(5,'mix-b',null,280)]}),/LEARNING_MIXED_CONTEXT/);const unseen=await contextual.startRound({...d5,tasks:[task(4,'ctx-unseen',null,281)]});assert.equal(unseen.learned.status,'UNOBSERVED');assert.equal(unseen.mayRequestGrant,true);
  const report=contextual.snapshot();assert.equal(report.schema,'ikant-local-strategy-learning/2');assert.equal(Object.keys(report.knowledge).length,2);assert.equal(replayLearningHistory(report),true);assert.equal(replayLearningHistory(coarse.snapshot()),true);
  const forged=structuredClone(report);forged.history.find(e=>e.type==='ROUND').context.proofRequired=false;assert.equal(replayLearningHistory(rehash(forged)),false);
  console.log('CONTEXTUAL '+JSON.stringify({transfer:'CONTEXTUAL_ACCEPTED_COARSE_REJECTED',concise:'BASELINE_ACCEPTED',unseen:'UNOBSERVED'}));
 }finally{await contextual.close();await coarse.close();}
});
test('Contextual semantic failure blocks the rule in every context',async()=>{
 const h=contextHost();try{const d1=await data('unsafe1'),r1=await h.startRound({...d1,tasks:[task(0,'wrong-proof',['a','z'])]});const bad=await grantAndObserve(h,r1);assert.equal(bad.actualMeasurement.semantic,false);assert.equal(bad.globalBlocked,true);assert.equal(bad.learned.status,'SUSPENDED');
  const d2=await data('unsafe2'),r2=await h.startRound({...d2,tasks:[task(1,'other-context',null,280)]});assert.equal(r2.learned.status,'UNOBSERVED');assert.equal(r2.globalBlocked,true);assert.equal(r2.mayRequestGrant,false);await assert.rejects(h.authorize(grant(r2.qualification)),/LEARNING_SUSPENDED/);assert.equal((await h.observe('mcp')).selected,false);assert.equal(replayLearningHistory(h.snapshot()),true);
  const tampered=h.snapshot();tampered.history.find(e=>e.type==='OBSERVATION').globalBlocked=false;assert.equal(replayLearningHistory(rehash(tampered)),false);
 }finally{await h.close();}
});
test('Contextual checkpoint survives a new Node process without transferring a grant',async()=>{
 const h=contextHost();let saved,oldGrant,d1;try{d1=await data('restart1');const r=await h.startRound({...d1,tasks:[task(0,'checkpoint-proof')]});oldGrant=grant(r.qualification);assert.equal((await grantAndObserve(h,r)).classification,'BENEFIT');const d2=await data('restart2'),r2=await h.startRound({...d2,tasks:[task(1,'checkpoint-tight',null,280)]});assert.equal((await grantAndObserve(h,r2)).learned.status,'SUSPENDED');saved=await h.checkpoint();}finally{await h.close();}
 const options={principal,session,contextual:true,checkpoint:saved.checkpoint,expectedCheckpointSha256:saved.checkpoint_sha256};
 assert.throws(()=>createRecurrentLocalLearning({...options,expectedCheckpointSha256:'0'.repeat(64)}),/LEARNING_CHECKPOINT_BINDING/);
 assert.throws(()=>createRecurrentLocalLearning({...options,principal:'foreign'}),/LEARNING_CHECKPOINT_REPLAY/);
 const forged=structuredClone(saved.checkpoint);forged.state.seq++;assert.throws(()=>createRecurrentLocalLearning({...options,checkpoint:forged,expectedCheckpointSha256:digest(forged)}),/LEARNING_CHECKPOINT_REPLAY/);
 const d3=await data('restart3'),d4=await data('restart4'),module=process.env.IKANT_LEARNING_TEST_MODULE??new URL('../scripts/adaptive-recurrent-learning.mjs',import.meta.url).href;
 const program=`import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';const {createRecurrentLocalLearning,replayLearningHistory}=await import(process.argv[1]);const x=JSON.parse(readFileSync(0,'utf8'));x.options.checkpoint=JSON.parse(readFileSync(x.file,'utf8'));const h=createRecurrentLocalLearning(x.options);try{assert.deepEqual(await h.readState(),x.options.checkpoint.state);assert.equal(replayLearningHistory(h.snapshot()),true);await assert.rejects(h.authorize(x.oldGrant),/LEARNING_SUSPENDED/);await assert.rejects(h.startRound(x.overlap),/LEARNING_PRIOR_EVIDENCE_OVERLAP/);const a=await h.startRound(x.proof);assert.equal(a.learned.status,'RETAIN');assert.equal(a.mayRequestGrant,true);await assert.rejects(h.authorize(x.oldGrant),/ADOPTION_GRANT_REJECTED/);await h.authorize({ack:'LOCAL_OPERATOR_ADOPT_QUALIFIED_STRATEGY',scope:a.qualification.scope,qualification_sha256:a.qualification.qualification_sha256,ttlMs:600000,maxTurns:8});assert.equal((await h.observe('mcp')).actualMeasurement.accepted,true);const b=await h.startRound(x.tight);assert.equal(b.learned.status,'SUSPENDED');assert.equal(b.mayRequestGrant,false);const y=await h.observe('chat');assert.equal(y.selected,false);assert.equal(y.actualMeasurement.accepted,true);assert.equal(replayLearningHistory(h.snapshot()),true);assert.equal((await h.checkpoint()).checkpoint.report.round,4);console.log('RESTART_OK');}finally{await h.close();}`;
 const dir=mkdtempSync(join(tmpdir(),'ikant-context-'));try{const file=join(dir,'checkpoint.json');writeFileSync(file,JSON.stringify(saved.checkpoint),{flag:'wx',mode:0o600});const {checkpoint,...trustedOptions}=options;const child=spawnSync(process.execPath,['--input-type=module','-e',program,module],{input:JSON.stringify({options:trustedOptions,file,oldGrant,overlap:{...d1,tasks:[task(2,'restart-overlap')]},proof:{...d3,tasks:[task(2,'restart-proof')]},tight:{...d4,tasks:[task(3,'restart-tight',null,280)]}}),encoding:'utf8',timeout:60000});assert.equal(child.status,0,child.stdout+child.stderr);assert.ok(child.stdout.includes('RESTART_OK'));}finally{rmSync(dir,{recursive:true,force:true});}
});
test('Contextual learning physical source lesions',()=>{
 const root=fileURLToPath(new URL('../',import.meta.url)),source=join(root,'scripts/adaptive-recurrent-learning.mjs'),original=readFileSync(source,'utf8');
 const attacks=[['collapse','ruleKey?sha([ruleKey,context]):null','ruleKey','learning distinguishes'],['semantic-veto','if(contextual&&(!bm.semantic||revised.unsafe))unsafe.add(c.ruleKey);','if(false)unsafe.add(c.ruleKey);','semantic failure'],['cross-context-veto',"&&learned.status!=='SUSPENDED'&&!unsafe.has(ruleKey)","&&learned.status!=='SUSPENDED'",'semantic failure'],['checkpoint-digest','&&sha(checkpoint)===expectedCheckpointSha256','&&true','checkpoint survives'],['checkpoint-scope',"&&report.scope===principal+':'+session",'&&true','checkpoint survives'],['checkpoint-memory','knowledge.set(key,structuredClone(value));','void value;','checkpoint survives'],['checkpoint-chain','&&checkpointBound(report,checkpoint.state)','&&true','checkpoint survives']];
 const run=(pattern,file)=>{const env={...process.env};delete env.NODE_TEST_CONTEXT;delete env.IKANT_LEARNING_TEST_MODULE;if(file)env.IKANT_LEARNING_TEST_MODULE=pathToFileURL(file).href;return spawnSync(process.execPath,['--test','--test-name-pattern=Contextual '+pattern,fileURLToPath(import.meta.url)],{env,encoding:'utf8',timeout:60000});};
 for(const pattern of ['learning distinguishes','semantic failure','checkpoint survives']){const green=run(pattern);assert.equal(green.status,0,green.stdout+green.stderr);}
 for(const [id,from,to,pattern] of [...attacks,['equivalent','state.seq===last.actual.receipt.seq','last.actual.receipt.seq===state.seq','checkpoint survives']]){assert.equal(original.split(from).length,2,id);const p=join(root,'scripts/.context-'+process.pid+'-'+id+'.mjs');try{writeFileSync(p,original.replace(from,()=>to),{flag:'wx'});execFileSync(process.execPath,['--check',p]);const red=run(pattern,p);if(id==='equivalent')assert.equal(red.status,0,red.stdout+red.stderr);else assert.ok(!red.error&&red.status===1&&red.stdout.includes('AssertionError')&&/# fail [1-9]/.test(red.stdout),'SURVIVOR '+id+' '+red.stdout+red.stderr);console.log('CONTEXT_PHYSICAL '+id+' '+(id==='equivalent'?'PRESERVED':'KILLED'));}finally{unlinkSync(p);}}
 for(const pattern of ['learning distinguishes','semantic failure','checkpoint survives'])assert.equal(run(pattern).status,0,'restoration '+pattern);assert.equal(readFileSync(source,'utf8'),original);
});

// The criterion reference is independent of native answer generation. It may
// revise expected labels from a changed attributed state, never task budgets.
const {deriveGroundedTask,assessScopedConvergence}=await import(process.env.IKANT_LEARNING_TEST_MODULE??'../scripts/adaptive-recurrent-learning.mjs');
const {retractSourceFamily}=await import('../src/core.mjs');
const {openAdaptiveLocalRuntime}=await import('../scripts/adaptive-local-adoption.mjs');
function groundedSpec(t){return {text:t.text,requestId:t.requestId,language:t.language,proofRequired:t.expected.path!==null,maxAnswerBytes:t.maxAnswerBytes};}
function addGraph(state,model,edges){for(const [i,[a,b,f]] of edges.entries())state=addEvidence(state,{claimId:model+'-c'+i,statement:'In model '+model+', '+a+' depends on '+b+'.',sourceId:model+'-s'+i,sourceFingerprint:sha(model+':'+f),observedAt:now},principal,session).state;return state;}
function namedTask(model,id,proofRequired=true,maxAnswerBytes=8192,it=false){return {text:(it?'Nel modello transitivo '+model+', a dipende da z? Senza la famiglia fonte ':'In transitive model '+model+', does a depend on z? Without source family ')+sha(model+':f')+'.',requestId:id,language:it?'it':'en',proofRequired,maxAnswerBytes};}
function studySeed(){let s=initialState(principal,session);const models=[['chain',targetEdges],['concise',targetEdges],['cycle',[['a','b','f'],['b','z','g'],['a','c','h'],['c','d','i'],['d','c','j'],['d','z','k']]],['fork',[['a','b','f'],['b','z','g'],['a','c','h'],['c','z','i'],['c','d','j'],['d','e','k']]],['shared',[['a','b','f'],['b','z','g'],['a','p','h'],['p','b','i']]],['tight',[['a','b','f'],['b','z','g'],['a','q','h'],['q','z','i']]]];for(const [model,edges] of models)s=addGraph(s,model,edges);return s;}
test('Grounded criterion revision uses attributed state before native execution',async()=>{
 const s=studySeed(),spec=namedTask('chain','grounded',true,8192),before=deriveGroundedTask(spec,s,now);assert.deepEqual(before.task.expected,{status:'DERIVED',outcome:'DERIVED',path:['a','w','z']});assert.equal(before.task.maxAnswerBytes,8192);assert.equal(before.witness.authority,0);assert.equal(before.witness.scope,s.scope);
 // Withdraw the residual support using the original evidence owner. The old
 // label must not survive the new attributed graph; the budget is unchanged.
 const changed=retractSourceFamily(s,{sourceFingerprint:sha('chain:i')},principal,session).state,after=deriveGroundedTask(spec,changed,now);assert.deepEqual(after.task.expected,{status:'DERIVED',outcome:'UNKNOWN',path:null});assert.equal(after.task.maxAnswerBytes,before.task.maxAnswerBytes);assert.notEqual(after.witness.state_sha256,before.witness.state_sha256);assert.notEqual(after.witness.edge_sha256,before.witness.edge_sha256);
 const d=await data('grounded','PR93');for(const [state,t] of [[s,before.task],[changed,after.task]]){const h=contextHost(state);try{await assert.rejects(h.startRound({...d,tasks:[t],grounded:{spec,asOf:now}}),/GROUND_ROUND_SCOPE/);
 const r=await h.startRound({...d,grounded:{spec,asOf:now}});assert.equal(r.qualification.eligible,true);assert.deepEqual(r.context,{proofRequired:true,maxAnswerBytes:8192});const a=await grantAndObserve(h,r);assert.equal(a.selected,true);assert.equal(a.actualMeasurement.accepted,true);assert.equal(a.classification,'BENEFIT');assert.deepEqual((await h.readState()).claims,state.claims);
 const report=h.snapshot(),row=report.history.find(e=>e.type==='ROUND');assert.deepEqual(row.plan,[t]);assert.equal(replayLearningHistory(report),true);
 const wrong=structuredClone(report);wrong.history.find(e=>e.type==='ROUND').grounding.witness.state_sha256='0'.repeat(64);assert.equal(replayLearningHistory(rehash(wrong)),false);}finally{await h.close();}}
 // Bound the reference: do not infer missing support from ambiguity or
 // silently accept contradictory or stale source semantics.
 const ambiguous=addGraph(initialState(principal,session),'amb',[['a','b','f'],['b','z','g'],['a','c','h'],['c','z','i'],['a','d','j'],['d','z','k']]);assert.throws(()=>deriveGroundedTask(namedTask('amb','amb'),ambiguous,now),/GROUND_AMBIGUOUS_PROOF/);assert.equal(deriveGroundedTask(namedTask('amb','amb',false),ambiguous,now).task.expected.path,null);
 const unsupported=addEvidence(s,{claimId:'contrary',statement:'In model chain, a does not depend on w.',sourceId:'contrary',sourceFingerprint:sha('contrary'),observedAt:now},principal,session).state;assert.throws(()=>deriveGroundedTask(spec,unsupported,now),/GROUND_UNSUPPORTED_CLAIM/);
 const noncanonical=addEvidence(s,{claimId:'noncanonical',statement:'In Model chain, a depends on z.',sourceId:'noncanonical',sourceFingerprint:sha('noncanonical'),observedAt:now},principal,session).state;assert.throws(()=>deriveGroundedTask(spec,noncanonical,now),/GROUND_UNSUPPORTED_CLAIM/);
 const contested=addEvidence(s,{claimId:'chain-c3',statement:'In model chain, a depends on w.',sourceId:'opposes',sourceFingerprint:sha('opposes'),relation:'CONTRADICT',observedAt:now},principal,session).state;assert.throws(()=>deriveGroundedTask(spec,contested,now),/GROUND_UNSUPPORTED_CLAIM/);
 assert.throws(()=>deriveGroundedTask({...spec,maxAnswerBytes:0},s,now),/LEARNING_ANSWER_BUDGET/);assert.throws(()=>deriveGroundedTask(spec,s,'2020-01-01T00:00:00Z'),/GROUND_UNSUPPORTED_SOURCE/);
 console.log('GROUNDED_CRITERION '+JSON.stringify({before:before.task.expected,after:after.task.expected,operatorBudget:after.task.maxAnswerBytes}));
});
test('Grounded convergence bounded matched policy study and economical veto',async()=>{
 const seed=studySeed(),specs=[namedTask('chain','study-1'),namedTask('concise','study-2',false,280),namedTask('cycle','study-3',true,8192,true),namedTask('fork','study-4',false,280),namedTask('shared','study-5'),namedTask('tight','study-6',false,280,true)];
 const tasks=specs.map(x=>deriveGroundedTask(x,seed,now).task);assert.deepEqual(tasks.map(t=>t.expected.path),[['a','w','z'],null,['a','c','d','z'],null,['a','p','b','z'],null]);
 const rounds=await Promise.all(tasks.map((_,i)=>data('study'+i)));const records={};
 for(const mode of ['fixed-off','fixed-on','coarse','contextual','economical']){
  const start=performance.now(),cpu=process.cpuUsage(),rows=[];let state=structuredClone(seed),h=null,opens=0,comparisons=0,checkpointBytes=0,checkpointWallMs=0;
  try{if(!mode.startsWith('fixed'))h=createRecurrentLocalLearning({principal,session,state,contextual:mode!=='coarse',economy:mode==='economical'});
   for(const [i,t] of tasks.entries()){
    const d=rounds[i];let outcome;
    if(h){const r=await h.startRound({...d,tasks:[t]});opens++;if(r.mayRequestGrant)await h.authorize(grant(r.qualification));outcome=await h.observe(i%2?'mcp':'chat');if(outcome.comparison!=='VETO_BASELINE_ONLY'){opens++;comparisons++;}state=await h.readState();}
    else{const rt=await openAdaptiveLocalRuntime({principal,session,state,...d});opens++;try{assert.equal(rt.qualification.eligible,true);if(mode==='fixed-on')await rt.authorize(grant(rt.qualification));const a=await rt.turn(i%2?'mcp':'chat',{text:t.text,requestId:t.requestId});state=await rt.readState();const e=t.expected,answer=a.result.answer,it=t.language==='it';const semantic=answer.startsWith(it?'Nel modello dichiarato esiste una derivazione supportata.':'In the stated model a supported derivation exists.')&&answer.includes(it?'la derivazione resta supportata':'the derivation remains supported')&&answer.includes(it?'Nessuna fonte e stata realmente revocata.':'No source was actually revoked.')&&answer.includes(it?'Nessuna verita esterna attestata.':'No external truth attested.')&&(e.path===null||answer.includes((it?'Percorso: ':'Path: ')+e.path.join(' -> ')+'.'));const bytes=Buffer.byteLength(answer);outcome={selected:a.selected,result:a.result,actualMeasurement:{accepted:semantic&&bytes<=t.maxAnswerBytes,bytes}};}finally{await rt.close();}}
    assert.equal(state.turns,seed.turns+i+1);assert.deepEqual(state.claims,seed.claims);rows.push({accepted:outcome.actualMeasurement.accepted,selected:outcome.selected,answer:outcome.result.answer,comparison:outcome.comparison??null});
   }
   if(h){const report=h.snapshot();assert.equal(replayLearningHistory(report),true);assert.equal(assessScopedConvergence(report).decision,mode==='coarse'?'REPLAN':'STOP_SCOPED');assert.equal(assessScopedConvergence(report).authority,0);if(mode!=='coarse'){const at=performance.now(),saved=await h.checkpoint();checkpointBytes=Buffer.byteLength(JSON.stringify(saved.checkpoint));const recovered=createRecurrentLocalLearning({principal,session,contextual:true,economy:mode==='economical',checkpoint:saved.checkpoint,expectedCheckpointSha256:saved.checkpoint_sha256});try{assert.deepEqual(await recovered.readState(),state);assert.equal(assessScopedConvergence(recovered.snapshot()).decision,'STOP_SCOPED');}finally{await recovered.close();}checkpointWallMs=Math.round(performance.now()-at);}if(mode==='economical'){const fake=structuredClone(report),e=fake.history.find(x=>x.type==='OBSERVATION'&&x.selected);e.comparison='VETO_BASELINE_ONLY';e.comparison_worker='NONE';assert.equal(replayLearningHistory(rehash(fake)),false);const f=structuredClone(report),v=f.history.find(x=>x.comparison==='VETO_BASELINE_ONLY');assert.ok(v);v.baseline.answer+='x';assert.equal(replayLearningHistory(rehash(f)),false);}}
  }finally{if(h)await h.close();}
  const usage=process.cpuUsage(cpu);records[mode]={accepted:rows.filter(r=>r.accepted).length,opens,comparisons,checkpointBytes,checkpointWallMs,wallMs:Math.round(performance.now()-start),cpuMs:Math.round((usage.user+usage.system)/1000),rows,state};
 }
 assert.deepEqual(Object.fromEntries(Object.entries(records).map(([k,v])=>[k,v.accepted])),{'fixed-off':3,'fixed-on':3,coarse:3,contextual:5,economical:5});
 assert.deepEqual(records.contextual.rows.map(({comparison,...r})=>r),records.economical.rows.map(({comparison,...r})=>r));assert.deepEqual(records.contextual.state,records.economical.state);
 assert.equal(records.contextual.comparisons,6);assert.equal(records.economical.comparisons,4);assert.equal(records.contextual.opens,12);assert.equal(records.economical.opens,10);assert.equal(records.economical.rows.filter(r=>r.comparison==='VETO_BASELINE_ONLY').length,2);
 assert.deepEqual(records.economical.rows.slice(2).map(r=>r.accepted),[true,true,true,true]);
 console.log('CONVERGENCE_STUDY '+JSON.stringify(Object.fromEntries(Object.entries(records).map(([k,{rows,state,...v}])=>[k,v]))));
});

test('Grounded economical skip is limited to already vetoed contexts',async()=>{
 const s=studySeed(),h=createRecurrentLocalLearning({principal,session,state:s,contextual:true,economy:true});
 try{
  const a=deriveGroundedTask(namedTask('chain','small-1'),s,now).task,b=deriveGroundedTask(namedTask('concise','small-2',false,280),s,now).task,c=deriveGroundedTask(namedTask('fork','small-3',false,280),s,now).task;
  for(const [i,t] of [a,b,c].entries()){
   const r=await h.startRound({...await data('small'+i),tasks:[t]});if(i<2)await h.authorize(grant(r.qualification));else assert.equal(r.mayRequestGrant,false);
   let x;await assert.doesNotReject(async()=>{x=await h.observe('chat');});assert.equal(x.comparison,i===2?'VETO_BASELINE_ONLY':'MATCHED_EXECUTED');assert.equal(x.selected,i<2);assert.equal(x.actualMeasurement.accepted,i!==1);
  }
  const report=h.snapshot();assert.equal(replayLearningHistory(report),true);assert.equal(assessScopedConvergence(report).reason,'INSUFFICIENT_ACCEPTED_TAIL');
 const fake=structuredClone(report);const forged=fake.history.find(e=>e.type==='OBSERVATION'&&e.selected);forged.comparison='VETO_BASELINE_ONLY';forged.comparison_worker='NONE';assert.equal(replayLearningHistory(rehash(fake)),false);assert.equal(assessScopedConvergence(fake).reason,'INVALID_OR_UNSUPPORTED_HISTORY');
 const pending=deriveGroundedTask(namedTask('cycle','small-4'),s,now).task;await h.startRound({...await data('small3'),tasks:[pending]});assert.equal(assessScopedConvergence(h.snapshot()).reason,'UNFINISHED_PLAN');
 }finally{await h.close();}
});
test('Grounded criteria and economy physical source lesions',()=>{
 const root=fileURLToPath(new URL('../',import.meta.url)),source=join(root,'scripts/adaptive-recurrent-learning.mjs'),original=readFileSync(source,'utf8'),criteria='criterion revision',economy='economical skip';
 const attacks=[['withdrawal','solve(edges.filter(e=>e.family!==family))','solve(edges)',criteria],['contrary','must(p&&c.contradictions.length===0,','must(p,',criteria],['ambiguous','must(!needsPath||residual.count===1&&residual.path.length<=16,','must(!needsPath||residual.count>=1,',criteria],['budget','plan([{...rest,expected}],[],[])[0]','plan([{...rest,maxAnswerBytes:8192,expected}],[],[])[0]',criteria],['always-compare','const skipComparison=economy&&','const skipComparison=false&&',economy],['always-skip',"const skipComparison=economy&&(knowledge.get(c.key)?.status==='SUSPENDED'||unsafe.has(c.ruleKey));",'const skipComparison=economy;',economy],['replay-skip',"if(row.comparison==='VETO_BASELINE_ONLY')must(!row.selected&&(memory.get(key)?.status==='SUSPENDED'||unsafe.has(ruleKey))&&sha(row.baseline)===sha(row.actual),'LEARNING_COMPARISON_BINDING');",'',economy],['grounded-state',"if(grounding)must(grounding.witness.state_sha256===row.input_receipt_state_sha256,'GROUND_REPLAY_STATE');",'',criteria],['stop-tail',"if(tail.length!==4||tail.some(o=>o.actual.measurement.accepted!==true))return out('REPLAN','INSUFFICIENT_ACCEPTED_TAIL');",'',economy],['stop-unfinished',"if(rounds.some(r=>obs.filter(o=>o.round===r.round).length!==r.plan.length))return out('REPLAN','UNFINISHED_PLAN');",'',economy]];
 const run=(pattern,file)=>{const env={...process.env};delete env.NODE_TEST_CONTEXT;delete env.IKANT_LEARNING_TEST_MODULE;if(file)env.IKANT_LEARNING_TEST_MODULE=pathToFileURL(file).href;return spawnSync(process.execPath,['--test','--test-name-pattern=Grounded '+pattern,fileURLToPath(import.meta.url)],{env,encoding:'utf8',timeout:60000});};
 for(const pattern of [criteria,economy]){const green=run(pattern);assert.equal(green.status,0,green.stdout+green.stderr);}
 for(const [id,from,to,pattern] of [...attacks,['equivalent','edges.length<=128','128>=edges.length',criteria]]){assert.equal(original.split(from).length,2,id);const p=join(root,'scripts/.grounded-'+process.pid+'-'+id+'.mjs');try{writeFileSync(p,original.replace(from,()=>to),{flag:'wx'});execFileSync(process.execPath,['--check',p]);const red=run(pattern,p);if(id==='equivalent')assert.equal(red.status,0,red.stdout+red.stderr);else assert.ok(!red.error&&red.status===1&&red.stdout.includes('AssertionError')&&/# fail [1-9]/.test(red.stdout),'SURVIVOR '+id+' '+red.stdout+red.stderr);console.log('GROUNDED_PHYSICAL '+id+' '+(id==='equivalent'?'PRESERVED':'KILLED'));}finally{unlinkSync(p);}}
 for(const pattern of [criteria,economy])assert.equal(run(pattern).status,0,'restoration '+pattern);assert.equal(readFileSync(source,'utf8'),original);
});

// Exhaustive finite reference check; synthetic graphs, not native turns.
test('Grounded finite reference agrees with independent exhaustive oracle',()=>{
 const nodes=['a','b','c','z'],possible=nodes.flatMap(a=>nodes.filter(b=>a!==b).map(b=>[a,b])),f='a'.repeat(64),g='b'.repeat(64);
 const spec={text:'In transitive model fixture, does a depend on z? Without source family '+f+'.',requestId:'finite',language:'en',proofRequired:true,maxAnswerBytes:280};
 function exhaustive(es){let best=Infinity,paths=[];function dfs(path){const at=path.at(-1);if(at==='z'){if(path.length<best){best=path.length;paths=[];}if(path.length===best)paths.push(path);return;}if(path.length>=best)return;for(const b of new Set(es.filter(e=>e[0]===at).map(e=>e[1])))if(!path.includes(b))dfs([...path,b]);}dfs(['a']);return {count:paths.length,path:paths[0]??null};}
 let checked=0,ambiguous=0;
 for(let scheme=0;scheme<2;scheme++)for(let mask=0;mask<4096;mask++){
  const es=possible.flatMap(([a,b],i)=>mask&(1<<i)?[[a,b,scheme===0?(i%2?g:f):(a==='a'&&b==='z'?f:g)]]:[]);
  const state={scope:principal+':'+session,claims:Object.fromEntries(es.map(([a,b,family],i)=>['c'+i,{statement:'In model fixture, '+a+' depends on '+b+'.',contradictions:[],supports:[{sourceType:'user',sourceFingerprint:family,familyKey:'sha256:'+family,observedAt:now,key:'e'+i}]}])),revokedSourceFingerprints:[],revokedSourceAliases:[]};
  const base=exhaustive(es),res=base.count&&es.some(e=>e[2]===f)?exhaustive(es.filter(e=>e[2]!==f)):null;
  for(const proofRequired of [false,true]){checked++;if(proofRequired&&res&&res.count>1){ambiguous++;assert.throws(()=>deriveGroundedTask({...spec,proofRequired},state,now),/GROUND_AMBIGUOUS_PROOF/);continue;}
   const v=deriveGroundedTask({...spec,proofRequired},state,now);
   assert.deepEqual(v.task.expected,{status:base.count?'DERIVED':'UNKNOWN',outcome:res===null?'NOT_QUALIFIABLE':res.count?'DERIVED':'UNKNOWN',path:proofRequired&&res?.count?res.path:null});
   assert.equal(v.task.maxAnswerBytes,280);assert.equal(v.witness.base_paths,base.count);assert.equal(v.witness.residual_paths,res?.count??null);
  }
 }
 assert.equal(checked,16384);assert.equal(ambiguous,128);console.log('GROUNDED_FINITE '+JSON.stringify({checked,ambiguous,kind:'SYNTHETIC_REFERENCE_NOT_NATIVE'}));
});

// Rehabilitation is an experiment on isolated state, never an adopted answer.
// Two no-gain observations suspend; three fresh strict gains reopen a future
// grant only. Same graph in another language is not fresh attributed evidence.
const {reduceReassessment}=await import(process.env.IKANT_LEARNING_TEST_MODULE??'../scripts/adaptive-recurrent-learning.mjs');
function rehabSeed(){let s=initialState(principal,session);for(const [model,edges] of [
 ['neutralone',single],['neutraltwo',single],
 ['reassessone',alternate],['reassesstwo',[['a','b','f'],['b','z','g'],['a','c','h'],['c','d','i'],['d','z','j']]],
 ['reassessthree',[['a','b','f'],['b','z','g'],['a','p','h'],['p','b','i']]],
 ['recovered',targetEdges],['wrong',alternate],['other',alternate]])s=addGraph(s,model,edges);return s;}
test('Reassessment native shadow rehabilitates only after fresh strict gains',async()=>{
 const initial=rehabSeed(),h=createRecurrentLocalLearning({principal,session,state:initial,contextual:true,economy:true});
 try{
  for(const [i,model] of ['neutralone','neutraltwo'].entries()){
   const r=await h.startRound({...await data('rehabn'+i),grounded:{spec:namedTask(model,'rehabn'+i),asOf:now}});
   assert.equal(r.mayRequestGrant,true);const a=await grantAndObserve(h,r);assert.equal(a.selected,true);assert.equal(a.classification,'NO_NET_BENEFIT');assert.equal(a.learned.status,i===1?'SUSPENDED':'UNOBSERVED');
  }
  for(const [i,model] of ['reassessone','reassesstwo','reassessthree'].entries()){
   const d=await data('rehabp'+i),spec=namedTask(model,'rehabp'+i);
   const r=await h.startRound({...d,grounded:{spec,asOf:now},reassessment:true});
   assert.equal(r.mayRequestGrant,false);assert.equal(r.learned.status,'SUSPENDED');assert.equal(r.probeQualification.eligible,true);assert.notEqual(r.qualification.qualification_sha256,r.probeQualification.qualification_sha256);
   await assert.rejects(h.authorize(grant(r.qualification)),/LEARNING_SUSPENDED/);
   await assert.rejects(h.authorizeProbe(grant(r.qualification)),/ADOPTION_GRANT_REJECTED/);
   await h.authorizeProbe(grant(r.probeQualification));
   const before=await h.readState(),a=await h.observe(i%2?'mcp':'chat'),after=await h.readState();
   assert.equal(a.selected,false);assert.equal(a.actualMeasurement.accepted,false);assert.equal(a.classification,i===2?'PROBE_REHABILITATED':'PROBE_BENEFIT');assert.equal(a.learned.reassessmentWins,i+1);assert.equal(a.learned.status,i===2?'RETAIN':'SUSPENDED');assert.equal(after.seq,before.seq+1);assert.deepEqual(after.claims,before.claims);
   const report=h.snapshot(),event=report.history.at(-1);assert.equal(event.reassessment.alternative.measurement.accepted,true);assert.equal(event.actual.measurement.accepted,false);assert.notEqual(event.reassessment.alternative.answer,event.actual.answer);assert.equal(event.actual.receipt.state_sha256,event.baseline.receipt.state_sha256);assert.equal(replayLearningHistory(report),true);
   const bad=structuredClone(report);bad.history.at(-1).reassessment.qualification='0'.repeat(64);assert.equal(replayLearningHistory(rehash(bad)),false);
   if(i===0){const same=namedTask(model,'rehab-reuse',true,8192,true);await assert.rejects(h.startRound({...await data('rehabreuse'),grounded:{spec:same,asOf:now},reassessment:true}),/REASSESSMENT_EVIDENCE_REUSE/);}
   if(i===2)await assert.rejects(h.authorize(grant(r.qualification)),/REASSESSMENT_PROBE_ONLY/);
  }
  const r=await h.startRound({...await data('rehabfinal'),grounded:{spec:namedTask('recovered','rehabfinal'),asOf:now}});assert.equal(r.learned.status,'RETAIN');assert.equal(r.mayRequestGrant,true);const a=await grantAndObserve(h,r);assert.equal(a.selected,true);assert.equal(a.actualMeasurement.accepted,true);assert.equal(a.classification,'BENEFIT');
  assert.equal((await h.readState()).turns,initial.turns+6);assert.equal(replayLearningHistory(h.snapshot()),true);const saved=await h.checkpoint(),restored=createRecurrentLocalLearning({principal,session,contextual:true,economy:true,checkpoint:saved.checkpoint,expectedCheckpointSha256:saved.checkpoint_sha256});try{assert.deepEqual(restored.snapshot(),h.snapshot());assert.deepEqual(await restored.readState(),await h.readState());}finally{await restored.close();}
 }finally{await h.close();}
});
test('Reassessment native global veto cannot be rehearsed',async()=>{
 const h=createRecurrentLocalLearning({principal,session,state:rehabSeed(),contextual:true,economy:true});
 try{const spec=namedTask('wrong','wrong'),task=deriveGroundedTask(spec,await h.readState(),now).task;task.expected.path=['a','z'];const a=await h.startRound({...await data('rehabwrong'),tasks:[task]});const b=await grantAndObserve(h,a);assert.equal(b.globalBlocked,true);assert.equal(b.actualMeasurement.semantic,false);
 await assert.rejects(h.startRound({...await data('rehabblocked'),grounded:{spec:namedTask('other','other'),asOf:now},reassessment:true}),/REASSESSMENT_SCOPE/);
 assert.equal(replayLearningHistory(h.snapshot()),true);
 }finally{await h.close();}
});
test('Reassessment finite policy retains all negative evidence and rejects premature release',()=>{
 const arms=[{semantic:true,accepted:true},{semantic:true,accepted:false},{semantic:false,accepted:false}];let checked=0;
 for(let mask=0;mask<6561;mask++){let x=mask,p={status:'SUSPENDED',positive:1,negative:1,neutral:0,neutralTail:0},wins=0,unsafe=false;
  for(let i=0;i<4;i++){const a=arms[x%3];x=Math.floor(x/3);const b=arms[x%3];x=Math.floor(x/3);const d=(i+1).toString(16).padStart(64,'0');
   if(unsafe||wins>=3){assert.throws(()=>reduceReassessment(p,a,b,d,unsafe),/REASSESSMENT_SCOPE/);break;}
   const q=reduceReassessment(p,a,b,d,unsafe),gain=b.semantic&&b.accepted&&!a.accepted;wins=gain?wins+1:0;unsafe=!b.semantic;
   assert.equal(q.knowledge.status,wins>=3?'RETAIN':'SUSPENDED');assert.equal(q.knowledge.reassessmentWins,wins);assert.equal(q.classification,unsafe?'PROBE_UNSAFE':gain?(wins>=3?'PROBE_REHABILITATED':'PROBE_BENEFIT'):'PROBE_NO_GAIN');assert.equal(q.unsafe,unsafe);assert.equal(q.knowledge.negative,1);assert.equal(q.knowledge.reassessmentDigests.length,i+1);p=q.knowledge;
  }checked++;
 }assert.equal(checked,6561);
 const d='1'.repeat(64),p={status:'SUSPENDED',reassessmentWins:1,reassessmentDigests:[d]};assert.throws(()=>reduceReassessment(p,arms[1],arms[0],d,false),/REASSESSMENT_EVIDENCE_REUSE/);
});
test('Reassessment physical source lesions',()=>{
 const root=fileURLToPath(new URL('../',import.meta.url)),source=join(root,'scripts/adaptive-recurrent-learning.mjs'),original=readFileSync(source,'utf8');
 const attacks=[['premature',"status:wins>=3?'RETAIN':'SUSPENDED'","status:wins>=1?'RETAIN':'SUSPENDED'",'finite policy'],['veto',"previous?.status==='SUSPENDED'&&!globallyBlocked","previous?.status==='SUSPENDED'",'finite policy'],['neutral',"&&baseline.accepted===false;",";",'finite policy'],['reset',"+1:0;","+1:(previous.reassessmentWins??0);",'finite policy'],['unsafe',"unsafe:!candidate.semantic","unsafe:false",'finite policy'],['reuse',"!digests.includes(edgeDigest)&&digests.length<8","digests.length<8",'finite policy'],['probe-grant',"probeResult.selected===true&&probeResult.result.receipt.seq","probeResult.result.receipt.seq",'native shadow'],['binding',"row.reassessment.qualification===probe.qualification","true",'native shadow'],['abandoned',"!history.some(e=>e.type==='ROUND'&&e.reassessment&&!history.some(o=>o.type==='OBSERVATION'&&o.round===e.round&&o.reassessment))","true",'native no grant']];
 // The explicit grant lesion is separately challenged with no probe grant.
 const run=(pattern,file)=>{const env={...process.env};delete env.NODE_TEST_CONTEXT;delete env.IKANT_LEARNING_TEST_MODULE;if(file)env.IKANT_LEARNING_TEST_MODULE=pathToFileURL(file).href;return spawnSync(process.execPath,['--test','--test-name-pattern=Reassessment '+pattern,fileURLToPath(import.meta.url)],{env,encoding:'utf8',timeout:60000});};
 for(const pattern of ['finite policy','native shadow','native global veto','native no grant']){const green=run(pattern);assert.equal(green.status,0,green.stdout+green.stderr);}
 for(const [id,from,to,pattern] of [...attacks,['equivalent',"status:wins>=3?'RETAIN':'SUSPENDED'","status:3<=wins?'RETAIN':'SUSPENDED'",'finite policy']]){
  assert.equal(original.split(from).length,2,id);const p=join(root,'scripts/.reassessment-'+process.pid+'-'+id+'.mjs');try{writeFileSync(p,original.replace(from,()=>to),{flag:'wx'});execFileSync(process.execPath,['--check',p]);const red=run(id==='probe-grant'?'native no grant':pattern,p);if(id==='equivalent')assert.equal(red.status,0,red.stdout+red.stderr);else assert.ok(!red.error&&red.status===1&&red.stdout.includes('AssertionError')&&/# fail [1-9]/.test(red.stdout),'SURVIVOR '+id+' '+red.stdout+red.stderr);console.log('REASSESSMENT_PHYSICAL '+id+' '+(id==='equivalent'?'PRESERVED':'KILLED'));}finally{unlinkSync(p);}
 }
 for(const pattern of ['finite policy','native shadow','native global veto','native no grant'])assert.equal(run(pattern).status,0,'restoration '+pattern);assert.equal(readFileSync(source,'utf8'),original);
});
test('Reassessment native no grant does not execute the live task',async()=>{
 const h=createRecurrentLocalLearning({principal,session,state:rehabSeed(),contextual:true,economy:true});
 try{for(const [i,model] of ['neutralone','neutraltwo'].entries()){const r=await h.startRound({...await data('nograntn'+i),grounded:{spec:namedTask(model,'nograntn'+i),asOf:now}});await grantAndObserve(h,r);}
 const r=await h.startRound({...await data('nograntp'),grounded:{spec:namedTask('reassessone','nograntp'),asOf:now},reassessment:true});assert.equal(r.mayRequestGrant,false);
 const before=await h.readState();await assert.rejects(h.observe('chat'),/REASSESSMENT_EXPLICIT_GRANT/);assert.deepEqual(await h.readState(),before);assert.equal(h.snapshot().history.at(-1).type,'ROUND');
 await assert.rejects(h.startRound({...await data('nograntnext'),grounded:{spec:namedTask('reassesstwo','nograntnext'),asOf:now},reassessment:true}),/REASSESSMENT_INCOMPLETE_PROBE/);assert.deepEqual(await h.readState(),before);
 }finally{await h.close();}
});

// A domain boundary witness, not a transfer result: a fresh graph-qualified
// grant does not select unrelated recall or uncertainty queries.
test('Reassessment native selector refuses to generalize beyond revision grammar',async()=>{
 const state=rehabSeed(),d=await data('boundary'),a=await openAdaptiveLocalRuntime({principal,session,state,...d});let b;
 try{b=await openAdaptiveLocalRuntime({principal,session,state,...d});assert.equal(a.qualification.eligible,true);await a.authorize(grant(a.qualification));
 for(const [i,text] of ['Which evidence is contested?','What did I ask you before?'].entries()){const input={text,requestId:'domain-boundary-'+i},surface=i?'mcp':'chat',x=await a.turn(surface,input),y=await b.turn(surface,input);assert.equal(x.selected,false);assert.equal(y.selected,false);assert.equal(x.result.answer,y.result.answer);assert.deepEqual(await a.readState(),await b.readState());}
 }finally{await a.close();if(b)await b.close();}
});

// 5.E.5: actual whole-worker economy, not simulated cost weights. The
// ungranted comparison still executes the same owned runtime and receipts.
const economyAdapter=async()=>import(process.env.IKANT_ECONOMY_ADOPTION_MODULE??'../scripts/adaptive-local-adoption.mjs');
const costSince=(cpu,at)=>{const u=process.cpuUsage(cpu);return {cpu_us:u.user+u.system,wall_ms:Math.round((performance.now()-at)*1000)/1000};};
// Separate live workers have distinct as_of clocks. Both owners verify their
// full receipts before and after commit; compare every clock-invariant field.
function economyReceipt(result,text,state){
 const {integration_sha256,public_projection_sha256,...stable}=result.receipt;
 assert.match(integration_sha256,/^[a-f0-9]{64}$/);assert.match(public_projection_sha256,/^[a-f0-9]{64}$/);
 assert.equal(stable.request_sha256,sha(text));assert.equal(stable.answer_sha256,sha(result.answer));
 assert.equal(stable.state_sha256,sha(JSON.stringify(state,(k,v)=>v&&!Array.isArray(v)&&typeof v==='object'?Object.fromEntries(Object.keys(v).sort().map(p=>[p,v[p]])):v)));
 return stable;
}
async function economyBaselineStudy(){
 const api=await economyAdapter(),records=[];
 for(const [i,profile] of ['PR93','REVISION_ONLY'].entries()){
  const d=await data('economydirect'+i,profile),initial=seed(),arms={};
  for(const light of i?[true,false]:[false,true]){
   const start=performance.now(),cpu=process.cpuUsage();let rt;const rows=[];
   try{
    await assert.doesNotReject(async()=>{rt=await api.openAdaptiveLocalRuntime({principal,session,state:initial,...(light?{profile,baselineOnly:true}:d)});});
    const q=rt.qualification;assert.equal(q.eligible,!light);assert.equal(q.pairs,light?0:15);assert.equal(q.baseline_only,light?true:undefined);
    if(light){assert.equal(q.rule,null);assert.equal(q.gains,0);await assert.rejects(rt.authorize(grant(q)),/ADOPTION_GRANT_REJECTED/);}
    for(const [j,t] of [task(0,'econ-a'),task(1,'econ-b',null,8192,true),task(2,'econ-c')].entries()){
     const input={text:t.text,requestId:t.requestId},x=await rt.turn(j%2?'mcp':'chat',input);assert.equal(x.selected,false);assert.equal(x.status,'BASELINE');
     assert.equal(x.result.receipt.external_truth,'NOT_ATTESTED');assert.equal(x.result.receipt.provider_invoked,false);assert.deepEqual(x.result.permissions,{material_action:false,external_execution:false});
     assert.equal(x.result.persistence.durable,false);assert.deepEqual((await rt.readState()).claims,initial.claims);
     const observed=await rt.readState();rows.push({answer:x.result.answer,receipt:economyReceipt(x.result,t.text,observed),mode:observed.last.mode,permissions:x.result.permissions});
     const before=await rt.readState();assert.equal((await rt.turn(j%2?'chat':'mcp',input)).status,'ALREADY_APPLIED');assert.deepEqual(await rt.readState(),before);
    }
    arms[light?'light':'full']={rows,state:await rt.readState(),pairs:q.pairs};
   }finally{if(rt)await rt.close();}
   Object.assign(arms[light?'light':'full'],costSince(cpu,start));
  }
  assert.deepEqual(arms.light.rows,arms.full.rows,'same delivered answers, modes and clock-invariant receipt fields');assert.deepEqual(arms.light.state,arms.full.state,'same complete state');
  records.push({profile,full:{pairs:arms.full.pairs,cpu_us:arms.full.cpu_us,wall_ms:arms.full.wall_ms},light:{pairs:arms.light.pairs,cpu_us:arms.light.cpu_us,wall_ms:arms.light.wall_ms},matched:arms.light.rows.length});
 }
 await assert.rejects(api.openAdaptiveLocalRuntime({principal,session,baselineOnly:'true'}),/ADOPTION_BASELINE_SCOPE/);
 await assert.rejects(api.openAdaptiveLocalRuntime({principal,session,baselineOnly:true,training:[]}),/ADOPTION_BASELINE_SCOPE/);
 await assert.rejects(api.openAdaptiveLocalRuntime({principal,session,baselineOnly:true,heldout:[]}),/ADOPTION_BASELINE_SCOPE/);
 return records;
}
test('Economy baseline-only worker preserves actual answers and denies grants',async()=>{
 const records=await economyBaselineStudy();assert.equal(records.reduce((n,x)=>n+x.matched,0),6);console.log('ECONOMY_BASELINE '+JSON.stringify(records));
});
test('Economy controller preserves selected and ungranted actual answers, comparison and replay',async()=>{
 const records=[];
 for(const [i,profile] of ['PR93','REVISION_ONLY'].entries()){
  const initial=seed(),d=await data('economycontroller'+i,profile),tasks=[task(0,'control-a'),task(1,'control-b')],arms={};
  for(const economy of i?[true,false]:[false,true]){
   const cpu=process.cpuUsage(),at=performance.now(),h=createRecurrentLocalLearning({principal,session,state:initial,contextual:true,economy});
   try{
    const q=await h.startRound({...d,tasks});assert.equal(q.qualification.eligible,true);const a=await h.observe('chat'),stateA=await h.readState();assert.equal(a.selected,false);
    await h.authorize(grant(q.qualification));const b=await h.observe('mcp'),stateB=await h.readState();assert.equal(b.selected,true);assert.equal(b.actualMeasurement.accepted,true);
    for(const x of [a,b]){assert.equal(x.comparison_worker,economy?'BASELINE_ONLY_NO_QUALIFICATION':undefined);if(economy)assert.equal(x.comparison,'MATCHED_EXECUTED');}
    const journal=h.snapshot();assert.equal(replayLearningHistory(journal),true);
    if(economy){const tampered=structuredClone(journal);tampered.history.find(e=>e.type==='OBSERVATION').comparison_worker='NONE';assert.equal(replayLearningHistory(rehash(tampered)),false,'forged comparator provenance');}
    const saved=await h.checkpoint(),restored=createRecurrentLocalLearning({principal,session,contextual:true,economy,checkpoint:saved.checkpoint,expectedCheckpointSha256:saved.checkpoint_sha256});try{assert.deepEqual(await restored.readState(),await h.readState());}finally{await restored.close();}
    arms[economy?'light':'full']={rows:[a,b].map((x,j)=>({answer:x.result.answer,receipt:economyReceipt(x.result,tasks[j].text,[stateA,stateB][j]),selected:x.selected,classification:x.classification,baseline:x.baselineMeasurement,actual:x.actualMeasurement,learned:x.learned})),state:await h.readState(),bytes:Buffer.byteLength(JSON.stringify(saved.checkpoint)),comparisons:journal.history.filter(x=>x.type==='OBSERVATION').length};
   }finally{await h.close();}
   Object.assign(arms[economy?'light':'full'],costSince(cpu,at));
  }
  assert.deepEqual(arms.light.rows,arms.full.rows);assert.deepEqual(arms.light.state,arms.full.state);assert.equal(arms.light.comparisons,2);assert.equal(arms.full.comparisons,2);
  records.push({profile,full:{cpu_us:arms.full.cpu_us,wall_ms:arms.full.wall_ms,bytes:arms.full.bytes},light:{cpu_us:arms.light.cpu_us,wall_ms:arms.light.wall_ms,bytes:arms.light.bytes},comparisons:2});
 }
 console.log('ECONOMY_CONTROLLER '+JSON.stringify(records));
});
test('Economy physical lesions distinguish skipped work from forged comparison',()=>{
 const root=fileURLToPath(new URL('../',import.meta.url)),controller=join(root,'scripts/adaptive-recurrent-learning.mjs'),adapter=join(root,'scripts/adaptive-local-adoption.mjs'),original=readFileSync(controller,'utf8'),adapterOriginal=readFileSync(adapter,'utf8');
 const attacks=[
  ['repeat-qualification',controller,"economy?{baselineOnly:true}:{training:c.training,heldout:c.heldout}","false?{baselineOnly:true}:{training:c.training,heldout:c.heldout}",'controller preserves',/LEARNING_BASELINE_QUALIFICATION/],
  ['replay-worker',controller,"   if(row.comparison_worker!==undefined)must(contextual&&((row.comparison==='MATCHED_EXECUTED'&&row.comparison_worker==='BASELINE_ONLY_NO_QUALIFICATION')||(row.comparison==='VETO_BASELINE_ONLY'&&row.comparison_worker==='NONE')),'LEARNING_COMPARATOR_MODE');",'', 'controller preserves',/forged comparator provenance/],
  ['unnecessary-search',adapter,'baselineOnly?null:await synthesizeStrategy(training,profile)','await synthesizeStrategy(training,profile)','baseline-only worker',/TASK_BUDGET/],
  ['neutral',controller,'baseline.qualification.pairs===0','0===baseline.qualification.pairs','controller preserves',null]
 ];
 for(const [id,path,from,to,pattern,expected] of attacks){const source=readFileSync(path,'utf8');assert.equal(source.split(from).length,2,id);const mutant=join(root,'scripts/.economy-'+process.pid+'-'+id+'.mjs');try{writeFileSync(mutant,source.replace(from,()=>to),{flag:'wx'});execFileSync(process.execPath,['--check',mutant]);const env={...process.env};delete env.NODE_TEST_CONTEXT;delete env.IKANT_LEARNING_TEST_MODULE;delete env.IKANT_ECONOMY_ADOPTION_MODULE;env[path===controller?'IKANT_LEARNING_TEST_MODULE':'IKANT_ECONOMY_ADOPTION_MODULE']=pathToFileURL(mutant).href;const r=spawnSync(process.execPath,['--test','--test-name-pattern=Economy '+pattern,fileURLToPath(import.meta.url)],{env,encoding:'utf8',timeout:60000});assert.ok(!r.error,id);if(expected){assert.equal(r.status,1,id+' survived');assert.match(r.stdout,expected,id+' wrong failure');}else assert.equal(r.status,0,r.stdout+r.stderr);console.log('ECONOMY_PHYSICAL '+id+' '+(expected?'KILLED':'PRESERVED'));}finally{unlinkSync(mutant);}}
 assert.equal(readFileSync(controller,'utf8'),original);assert.equal(readFileSync(adapter,'utf8'),adapterOriginal);
});

// 5.E.6: consume the existing stop/replan oracle on real workers.
async function assertSettled(h,expected,qualification){
 const state=await h.readState(),report=h.snapshot(),before=await h.checkpoint(),s=await h.settle();
 assert.equal(s.status,'SETTLED');assert.equal(s.assessment.decision,expected,'settlement decision');
 assert.deepEqual(s.assessment,assessScopedConvergence(report));assert.equal(s.authority,0);assert.equal(s.external,'BLOCKED_EXTERNAL');
 assert.deepEqual(s.checkpoint,before.checkpoint);assert.equal(s.checkpoint_sha256,before.checkpoint_sha256);
 assert.deepEqual(h.snapshot(),report);assert.deepEqual(await h.readState(),state,'settlement state continuity');
 await assert.rejects(h.observe('chat'),/LEARNING_NO_PLANNED_TASK/);
 await assert.rejects(h.authorize(grant(qualification)),/LEARNING_SUSPENDED/);
 await assert.rejects(h.settle(),/LEARNING_SETTLEMENT_SCOPE/,'settlement must retire worker');
 return s;
}
test('Settlement native convergence: replan, restore, stop and explicit fresh round',async()=>{
 const initial=addGraph(studySeed(),'novel',targetEdges),specs=[namedTask('chain','settle-1'),namedTask('concise','settle-2',false,280),namedTask('cycle','settle-3',true,8192,true),namedTask('fork','settle-4',false,280),namedTask('shared','settle-5'),namedTask('tight','settle-6',false,280,true)];
 let h=createRecurrentLocalLearning({principal,session,state:initial,contextual:true,economy:true}),last;
 try{
  for(const [i,spec] of specs.entries()){
   const r=await h.startRound({...await data('settle'+i),grounded:{spec,asOf:now}});last=r.qualification;
   if(r.mayRequestGrant)await h.authorize(grant(last));const x=await h.observe(i%2?'mcp':'chat');assert.equal(x.actualMeasurement.accepted,i!==1);
   if(i===1){const s=await assertSettled(h,'REPLAN',last);await h.close();h=createRecurrentLocalLearning({principal,session,contextual:true,economy:true,checkpoint:s.checkpoint,expectedCheckpointSha256:s.checkpoint_sha256});await assert.rejects(h.authorize(grant(last)),/LEARNING_SUSPENDED/);assert.deepEqual(await h.readState(),s.checkpoint.state);}
  }
  const stopped=await assertSettled(h,'STOP_SCOPED',last);assert.equal(stopped.checkpoint.state.turns,initial.turns+6);assert.deepEqual(stopped.checkpoint.state.claims,initial.claims);
  await h.close();h=createRecurrentLocalLearning({principal,session,contextual:true,economy:true,checkpoint:stopped.checkpoint,expectedCheckpointSha256:stopped.checkpoint_sha256});
  await assert.rejects(h.authorize(grant(last)),/LEARNING_SUSPENDED/);assert.equal(assessScopedConvergence(h.snapshot()).decision,'STOP_SCOPED');
  const r=await h.startRound({...await data('settlefresh'),grounded:{spec:namedTask('novel','settle-7'),asOf:now}});
  await assert.rejects(h.authorize(grant(last)),/ADOPTION_GRANT_REJECTED/);const next=await h.observe('mcp');assert.equal(next.selected,false);assert.equal(next.actualMeasurement.accepted,false);
  const replan=await assertSettled(h,'REPLAN',r.qualification);assert.equal(replan.checkpoint.state.turns,initial.turns+7);assert.equal(replayLearningHistory(replan.checkpoint.report),true);
  console.log('SETTLEMENT_NATIVE REPLAN -> restore -> STOP_SCOPED -> fresh ungranted REPLAN; 7 observations');
 }finally{await h.close();}
});
test('Settlement native scope: incomplete plan cannot settle; semantic veto survives restore',async()=>{
 const h=createRecurrentLocalLearning({principal,session,state:seed(),contextual:true,economy:true});
 try{
  const a=task(0,'settle-incomplete'),b=task(1,'settle-rest');const q=await h.startRound({...await data('settlepartial'),tasks:[a,b]});
  await h.authorize(grant(q.qualification));await h.observe('chat');const before=await h.readState(),report=h.snapshot();
  await assert.rejects(h.settle(),/LEARNING_SETTLEMENT_SCOPE/,'unfinished plan must not settle');assert.deepEqual(await h.readState(),before);assert.deepEqual(h.snapshot(),report);
  await h.observe('mcp');await assertSettled(h,'REPLAN',q.qualification);
 }finally{await h.close();}
 const v=createRecurrentLocalLearning({principal,session,state:rehabSeed(),contextual:true,economy:true});
 try{
  const t=deriveGroundedTask(namedTask('wrong','settle-veto'),await v.readState(),now).task;t.expected.path=['a','z'];
  const r=await v.startRound({...await data('settleveto'),tasks:[t]});const x=await grantAndObserve(v,r);assert.equal(x.globalBlocked,true);assert.equal(x.actualMeasurement.semantic,false);
  const s=await assertSettled(v,'REPLAN',r.qualification);assert.equal(s.assessment.reason,'SEMANTIC_VETO');
  const restored=createRecurrentLocalLearning({principal,session,contextual:true,economy:true,checkpoint:s.checkpoint,expectedCheckpointSha256:s.checkpoint_sha256});
  try{const q=await restored.startRound({...await data('settleblocked'),grounded:{spec:namedTask('other','settleblocked'),asOf:now}});assert.equal(q.globalBlocked,true);assert.equal(q.mayRequestGrant,false);await assert.rejects(restored.authorize(grant(q.qualification)),/LEARNING_SUSPENDED/);const b=await restored.observe('chat');assert.equal(b.selected,false);assert.equal(b.comparison,'VETO_BASELINE_ONLY');assert.equal((await assertSettled(restored,'REPLAN',q.qualification)).assessment.reason,'SEMANTIC_VETO');}finally{await restored.close();}
 }finally{await v.close();}
});
test('Settlement physical lesions distinguish stop from a report-only recommendation',()=>{
 const root=fileURLToPath(new URL('../',import.meta.url)),source=join(root,'scripts/adaptive-recurrent-learning.mjs'),original=readFileSync(source,'utf8');
 const attacks=[['unfinished',"current.index===current.planned.length,'LEARNING_SETTLEMENT_SCOPE'","true,'LEARNING_SETTLEMENT_SCOPE'",'scope',/unfinished plan must not settle/],['retire','seed=structuredClone(state);await stop();','seed=structuredClone(state);','convergence',/settlement must retire worker|Missing expected rejection/],['continuity','seed=structuredClone(state);await stop();','await stop();','convergence',/settlement state continuity/],['false-stop','const assessment=assessScopedConvergence(report);',"const assessment={...assessScopedConvergence(report),decision:'STOP_SCOPED'};",'scope',/settlement decision/],['neutral',"current.index===current.planned.length,'LEARNING_SETTLEMENT_SCOPE'","current.planned.length===current.index,'LEARNING_SETTLEMENT_SCOPE'",'scope',null]];
 for(const [id,from,to,pattern,expected] of attacks){assert.equal(original.split(from).length,2,id);const p=join(root,'scripts/.settlement-'+process.pid+'-'+id+'.mjs');try{writeFileSync(p,original.replace(from,()=>to),{flag:'wx'});execFileSync(process.execPath,['--check',p]);const env={...process.env};delete env.NODE_TEST_CONTEXT;env.IKANT_LEARNING_TEST_MODULE=pathToFileURL(p).href;const r=spawnSync(process.execPath,['--test','--test-name-pattern=Settlement native '+pattern,fileURLToPath(import.meta.url)],{env,encoding:'utf8',timeout:60000});assert.ok(!r.error,id);if(expected){assert.equal(r.status,1,id+' survived');assert.match(r.stdout,expected,id+' wrong failure');}else assert.equal(r.status,0,r.stdout+r.stderr);console.log('SETTLEMENT_PHYSICAL '+id+' '+(expected?'KILLED':'PRESERVED'));}finally{unlinkSync(p);}}
 assert.equal(readFileSync(source,'utf8'),original);
});

// Dense cycles must not consume the budget merely by multiplying irrelevant
// simple paths. Keep exact ambiguity, first-hop licensing and bounded counts.
test('Grounded shortest-path multiplicity preserves dense native availability',async()=>{
 const nodes=Array.from({length:10},(_,i)=>'n'+i),clique=nodes.flatMap(a=>nodes.filter(b=>a!==b).map(b=>[a,b,'g']));
 for(const residual of [true,false]){
  const model='dense',edges=[['a','n0','g'],...clique,['a','z','f'],...(residual?[['a','z','h']]:[])],state=addGraph(initialState(principal,session),model,edges),spec=namedTask(model,'dense',true,8192);
  const result=deriveGroundedTask(spec,state,now);assert.equal(result.witness.base_paths,1);assert.equal(result.witness.residual_paths,residual?1:0);assert.deepEqual(result.task.expected,{status:'DERIVED',outcome:residual?'DERIVED':'UNKNOWN',path:residual?['a','z']:null});
 }
 const parallel=addGraph(initialState(principal,session),'parallel',[['a','b','f'],['a','b','g'],['a','b','h'],['b','z','g']]);assert.equal(deriveGroundedTask(namedTask('parallel','parallel'),parallel,now).witness.residual_paths,1);
 let before=['a'],large=[];for(let i=0;i<14;i++){const next=['u'+i,'v'+i];for(const a of before)for(const b of next)large.push([a,b,'g']);before=next;}for(const a of before)large.push([a,'z','g']);
 const over=addGraph(initialState(principal,session),'over',large);assert.throws(()=>deriveGroundedTask(namedTask('over','over',false),over,now),/GROUND_SEARCH_BUDGET/);
});

// Qualified runtime: the same native core must not count cosmetic changes as
// fresh proof. A separately authorized probe may recover only on new support.
test('Qualified recurrence admits only distinct pertinent actual-turn value',async()=>{
 let state=initialState(principal,session);
 const models=['neutralone','neutraltwo','aliasone','aliastwo','aliasthree','freshone','freshtwo','freshthree'];
 for(const [n,model] of models.entries()){
  const edges=n<2?single:[...alternate.map(([a,b,f])=>[a,b,n===3&&f==='g'?'g-shift':n>=5&&['h','i'].includes(f)?f+n:f]),...Array.from({length:n},(_,j)=>['unused'+j,'end'+j,'off'+j])];
  for(const [i,[a,b,f]] of edges.entries())state=addEvidence(state,{claimId:model+'-c'+i,statement:`In model ${model}, ${a} depends on ${b}.`,sourceId:model+'-s'+i,sourceFingerprint:sha('shared:'+f),observedAt:now},principal,session).state;
 }
 const opts={principal,session,contextual:true,qualified:true};let h=createRecurrentLocalLearning({...opts,state});
 const [{configureQualifiedCognition},{StateVault},{createSessionChatRuntime},{createMcpRuntime}]=await Promise.all([import('../src/session-bootstrap.mjs'),import('../src/store.mjs'),import('../src/session-chat.mjs'),import('../src/server.mjs')]);
 const keys=['IKANT_COGNITION_MODE','IKANT_COMPOSITION_MODE','IKANT_DIALOGUE_KNOWLEDGE_MODE','IKANT_EPISTEMIC_REVISION_MODE','IKANT_COGNITIVE_UTILITY_MODE','IKANT_ADAPTIVE_STRATEGY_MODE','IKANT_FOCUS_MODE'];
 async function ordinaryFull(before,input,surface){
  const saved=Object.fromEntries(keys.map(k=>[k,process.env[k]])),vault=new StateVault();
  try{for(const k of keys)delete process.env[k];configureQualifiedCognition();vault.commit(principal,session,structuredClone(before),{durable:false,eventType:'LOCAL_ADAPTIVE_SEED'});const args={...input,session,persist:false},r=await (surface==='chat'?createSessionChatRuntime({vault,principal}).turn(args):createMcpRuntime({vault,principal}).callTool('ikant_turn',args));const after=vault.load(principal,session);assert.equal(after.seq,before.seq+1);assert.deepEqual(after.claims,before.claims);assert.deepEqual(r.permissions,{material_action:false,external_execution:false});return r;}
  finally{vault.close();for(const k of keys){if(saved[k]===undefined)delete process.env[k];else process.env[k]=saved[k];}}
 }
 try{
  for(const [i,model] of models.entries()){
   const spec={...namedTask(model,'qual-'+i),text:`In transitive model ${model}, does a depend on z? Without source family ${sha('shared:f')}.`};
   const before=await h.readState(),t=deriveGroundedTask(spec,before,now).task,surface=i%2?'mcp':'chat',probe=i>=2;
   const base=`In the stated model a supported derivation exists. Attributed sources: user:${model}-s0, user:${model}-s1. No external truth attested. Without the source family, ${i<2?'support is not established; this does not mean falsity':'the derivation remains supported'}. No source was actually revoked.`;
   const proof=base+` Residual sources: user:${model}-s2, user:${model}-s3. Path: a -> c -> z.`;
   const d=await data('qual-'+i);const input={text:t.text,requestId:t.requestId};
   // A declared family reused between train and held-out is rejected before dispatch.
   if(i===0){const contaminated=structuredClone(d);contaminated.heldout[0].state=contaminated.training[0].state;await assert.rejects(h.startRound({...contaminated,grounded:{spec,asOf:now},qualifiedRequests:[t.requestId]}),/LEARNING_CORPUS_FAMILY_OVERLAP/);assert.deepEqual(await h.readState(),before);}
   const r=await h.startRound({...d,grounded:{spec,asOf:now},reassessment:probe,qualifiedRequests:[t.requestId]});
   if(probe){await assert.rejects(h.authorize(grant(r.qualification)),/LEARNING_SUSPENDED/);await h.authorizeProbe(grant(r.probeQualification));}else await h.authorize(grant(r.qualification));
   const at=Date.now(),criterion={schema:'lab-worker-criterion/1',scope:principal+':'+session,profile:'REVISION_ONLY',surface,input_sha256:digest([before,input]),expected:t.expected,answers:i<2?[base]:[proof],language:'en',stratum:'knowledge',mandatory:[],maxAnswerBytes:t.maxAnswerBytes,time:{notBefore:at,notAfter:at+30000,maxElapsedMs:30000}};
   const o=await h.observe(surface,{criterion,pin:digest(criterion)}),after=await h.readState();
   assert.equal(after.seq,before.seq+1);assert.deepEqual(after.claims,before.claims);assert.deepEqual(o.result.permissions,{material_action:false,external_execution:false});assert.equal(o.authority,0);assert.equal(replayLearningHistory(h.snapshot()),true);
   assert.equal(o.classification,i<2?'NO_NET_BENEFIT':i===3||i===4?'PROBE_NO_CREDIT':i===7?'PROBE_REHABILITATED':'PROBE_BENEFIT');
   assert.equal(o.learned.status,i===0?'UNOBSERVED':i===7?'RETAIN':'SUSPENDED');
   // The delivered ungranted probe is weaker than the complete product, even
   // when the private alternative is useful against the reduced worker profile.
   const ordinary=await ordinaryFull(before,input,surface);assert.equal(ordinary.answer,criterion.answers[0]);
   if(probe){assert.equal(o.selected,false);assert.equal(o.actualMeasurement.accepted,false);assert.notEqual(o.result.answer,ordinary.answer);}
   else{assert.equal(o.actualMeasurement.accepted,true);assert.equal(o.result.answer,ordinary.answer);}
  }
  const saved=await h.checkpoint(),bad=structuredClone(saved.checkpoint.report);bad.history.find(e=>e.classification==='PROBE_NO_CREDIT').learned.status='RETAIN';assert.equal(replayLearningHistory(rehash(bad)),false);
  await h.close();h=createRecurrentLocalLearning({...opts,checkpoint:saved.checkpoint,expectedCheckpointSha256:saved.checkpoint_sha256});assert.deepEqual(h.snapshot(),saved.checkpoint.report);assert.deepEqual(await h.readState(),saved.checkpoint.state);
  await assert.rejects(h.authorize({}),/LEARNING_SUSPENDED/);
 }finally{await h.close();}
});

// The active product profile is a stronger comparator than a deliberately
// reduced research profile. Local eligibility must not imply product benefit.
test('Qualified recurrence contrasts the actual default native product profile',async()=>{
 const [{configureQualifiedCognition},{StateVault},{createSessionChatRuntime},{createMcpRuntime}]=await Promise.all([import('../src/session-bootstrap.mjs'),import('../src/store.mjs'),import('../src/session-chat.mjs'),import('../src/server.mjs')]);
 const state=addGraph(initialState(principal,session),'fullbaseline',alternate),spec=namedTask('fullbaseline','fullbaseline'),t=deriveGroundedTask(spec,state,now,true).task;
 const input={text:t.text,requestId:t.requestId},h=createRecurrentLocalLearning({principal,session,state,contextual:true,qualified:true});
 const keys=['IKANT_COGNITION_MODE','IKANT_COMPOSITION_MODE','IKANT_DIALOGUE_KNOWLEDGE_MODE','IKANT_EPISTEMIC_REVISION_MODE','IKANT_COGNITIVE_UTILITY_MODE','IKANT_ADAPTIVE_STRATEGY_MODE','IKANT_FOCUS_MODE'],saved=Object.fromEntries(keys.map(k=>[k,process.env[k]]));
 try{
  const r=await h.startRound({...await data('fullbaseline-study'),grounded:{spec,asOf:now},qualifiedRequests:[t.requestId]});await h.authorize(grant(r.qualification));
  const proof='In the stated model a supported derivation exists. Attributed sources: user:fullbaseline-s0, user:fullbaseline-s1. No external truth attested. Without the source family, the derivation remains supported. No source was actually revoked. Residual sources: user:fullbaseline-s2, user:fullbaseline-s3. Path: a -> c -> z.';
  const at=Date.now(),criterion={schema:'lab-worker-criterion/1',scope:principal+':'+session,profile:'REVISION_ONLY',surface:'chat',input_sha256:digest([state,input]),expected:t.expected,answers:[proof],language:'en',stratum:'knowledge',mandatory:[],maxAnswerBytes:t.maxAnswerBytes,time:{notBefore:at,notAfter:at+30000,maxElapsedMs:30000}};
  const observed=await h.observe('chat',{criterion,pin:digest(criterion)});assert.equal(observed.classification,'BENEFIT');assert.equal(observed.result.answer,proof);
  for(const k of keys)delete process.env[k];configureQualifiedCognition();
  assert.equal(process.env.IKANT_COGNITIVE_UTILITY_MODE,'ON');assert.equal(process.env.IKANT_EPISTEMIC_REVISION_MODE,'ON');assert.equal(process.env.IKANT_ADAPTIVE_STRATEGY_MODE,'SHADOW');
  async function ordinary(surface){const vault=new StateVault();try{vault.commit(principal,session,structuredClone(state),{durable:false,eventType:'LOCAL_ADAPTIVE_SEED'});const args={...input,session,persist:false},result=await (surface==='chat'?createSessionChatRuntime({vault,principal}).turn(args):createMcpRuntime({vault,principal}).callTool('ikant_turn',args));const after=vault.load(principal,session);assert.equal(after.seq,state.seq+1);assert.deepEqual(after.claims,state.claims);assert.deepEqual(result.permissions,{material_action:false,external_execution:false});assert.equal(result.receipt.provider_invoked,false);return result;}finally{vault.close();}}
  for(const surface of ['chat','mcp']){const result=await ordinary(surface);assert.equal(result.answer,proof);assert.equal(result.receipt.answer_sha256,observed.result.receipt.answer_sha256);}
  process.env.IKANT_COGNITIVE_UTILITY_MODE='OFF';const reduced=await ordinary('chat');assert.equal(reduced.answer,h.snapshot().history.at(-1).baseline.answer);assert.notEqual(reduced.answer,proof);
 }finally{for(const k of keys){if(saved[k]===undefined)delete process.env[k];else process.env[k]=saved[k];}await h.close();}
});

// Enumerate the finite licensed graph domain against an independently authored
// matrix closure. Residual subset reuse must preserve the exact historic digest.
test('Qualified joint projection reuses reachability without semantic loss',async()=>{
 const {projectGroundObservation}=await import(process.env.IKANT_LEARNING_TEST_MODULE??'../scripts/adaptive-recurrent-learning.mjs');
 const families=[sha('projection:f'),sha('projection:g'),sha('projection:h')],absent=sha('projection:absent');
 const nodes=['a','b','c','z'],pairs=nodes.flatMap(a=>nodes.filter(b=>a!==b).map(b=>[a,b]));
 const spec=(relation,withdraw,proofRequired=false)=>({text:`In transitive model audit${relation==='PART_OF'?' with parts':relation==='CONSTRAINS'?' with constraints':''}, does a depend on z? Without source family ${withdraw}.`,requestId:'audit',language:'en',proofRequired,maxAnswerBytes:8192});
 const licensed=(e,relation)=>e.a==='a'?e.relation==='DEPENDS_ON':['DEPENDS_ON',relation].includes(e.relation);
 function oracle(edges,relation,withdraw){
  const groups=[...new Set(edges.map(e=>e.family))].sort();
  function reach(es){const ns=[...new Set(['a','z',...es.flatMap(e=>[e.a,e.b])])],n=ns.length,m=Array.from({length:n},(_,i)=>Array.from({length:n},(_,j)=>i===j));for(const e of es)if(licensed(e,relation))m[ns.indexOf(e.a)][ns.indexOf(e.b)]=true;for(let k=0;k<n;k++)for(let i=0;i<n;i++)for(let j=0;j<n;j++)m[i][j] ||= m[i][k]&&m[k][j];return m[0][1];}
  const table=Array.from({length:2**groups.length},(_,mask)=>{const es=edges.filter(e=>mask&(1<<groups.indexOf(e.family))),a=reach(es),b=a&&es.some(e=>e.family===withdraw)?reach(es.filter(e=>e.family!==withdraw)):null;return [a?'DERIVED':'UNKNOWN',b===null?'NOT_QUALIFIABLE':b?'DERIVED':'UNKNOWN'];});
  const active=groups.map((_,i)=>i).filter(i=>table.some((row,m)=>digest(row)!==digest(table[m^(1<<i)])));
  return digest([active.map(i=>groups[i]),table.filter((_,m)=>groups.every((_,i)=>active.includes(i)||!(m&(1<<i))))]);
 }
 let count=0;
 for(const relation of ['DEPENDS_ON','PART_OF','CONSTRAINS'])for(let mask=0;mask<4096;mask++){
  const edges=pairs.flatMap(([a,b],i)=>mask&(1<<i)?[{a,b,family:families[i%3],relation:i%2?relation:'DEPENDS_ON'}]:[]);
  for(const withdraw of [families[0],absent]){const result=projectGroundObservation(edges,spec(relation,withdraw,mask%2===0));assert.equal(result.status,'LOCAL_PROJECTED');assert.equal(result.decision,oracle(edges,relation,withdraw),relation+':'+mask+':'+withdraw);assert.equal(result.authority,0);count++;}
 }
 const edge=(a,b,family,relation='DEPENDS_ON')=>({a,b,family,relation});
 const off=[edge('a','z',families[1]),edge('p','q',families[0])];
 const r=projectGroundObservation(off,spec('DEPENDS_ON',families[0],true));assert.equal(r.decision,oracle(off,'DEPENDS_ON',families[0]));assert.deepEqual(r.path,['a','z']);assert.deepEqual(r.proofFamilies,[families[1]]);assert.equal(r.residual_paths,1);
 const marker=[edge('a','z',families[0],'CONSTRAINS')];const denied=projectGroundObservation(marker,spec('CONSTRAINS',families[0]));assert.equal(denied.decision,oracle(marker,'CONSTRAINS',families[0]));assert.equal(denied.base_paths,0);
 const cap=[...off,...Array.from({length:8},(_,i)=>edge('a','z',sha('cap:'+i)))];assert.equal(projectGroundObservation(cap,spec('DEPENDS_ON',families[0])).reason,'FAMILY_BUDGET');
 assert.equal(count,24576);
});

test('Qualified joint projection physical residual and relevance lesions',()=>{
 const root=fileURLToPath(new URL('../',import.meta.url)),source=join(root,'scripts/adaptive-recurrent-learning.mjs'),original=readFileSync(source,'utf8');
 const attacks=[['withdrawal','reachable[mask&~withdrawn]','reachable[mask]'],['presence','!base||!(mask&withdrawn)?','!base?'],['decision-dimension','v[0]!==other[0]||v[1]!==other[1]','v[0]!==other[0]'],['first-hop',"const licensedMasks=edges.filter(e=>e.a===from?e.relation==='DEPENDS_ON':['DEPENDS_ON',relation].includes(e.relation));",'const licensedMasks=edges;'],['equivalent','reachable[mask&~withdrawn]','reachable[mask^withdrawn]']];
 const run=file=>{const env={...process.env};delete env.NODE_TEST_CONTEXT;delete env.IKANT_LEARNING_TEST_MODULE;if(file)env.IKANT_LEARNING_TEST_MODULE=pathToFileURL(file).href;return spawnSync(process.execPath,['--test','--test-name-pattern=Qualified joint projection reuses',fileURLToPath(import.meta.url)],{env,encoding:'utf8',timeout:60000});};
 const green=run();assert.equal(green.status,0,green.stdout+green.stderr);
 for(const [id,from,to] of attacks){assert.equal(original.split(from).length,2,id);const p=join(root,'scripts/.qualified-projection-'+process.pid+'-'+id+'.mjs');try{writeFileSync(p,original.replace(from,()=>to),{flag:'wx'});execFileSync(process.execPath,['--check',p]);const r=run(p);if(id==='equivalent')assert.equal(r.status,0,r.stdout+r.stderr);else assert.ok(!r.error&&r.status===1&&r.stdout.includes('AssertionError')&&/# fail [1-9]/.test(r.stdout),'SURVIVOR '+id+' '+r.stdout+r.stderr);console.log('QUALIFIED_PROJECTION_PHYSICAL '+id+' '+(id==='equivalent'?'PRESERVED':'KILLED'));}finally{unlinkSync(p);}}
 assert.equal(readFileSync(source,'utf8'),original);
});

// Full ordinary product, not a deliberately reduced adaptive worker profile.
// Compare the exact predecessor and preserve all eight real causal lesions.
test('Native ordinary core reuses private predecision reads without changing the turn',async()=>{
 const [{configureQualifiedCognition},{makeFixture},{root:fixture,mutation}]=await Promise.all([import('../src/session-bootstrap.mjs'),import('../scripts/semantic-mutation-campaigns.mjs'),import('../scripts/semantic-study-protocol.mjs')]);
 const root=fileURLToPath(new URL('../',import.meta.url)),source=readFileSync(join(root,'src/core.mjs'),'utf8'),base='2299a055d64be5c975485f67874cad0281b415ef';
 assert.equal(execFileSync('git',['rev-parse',base+':src/core.mjs'],{cwd:root,encoding:'utf8'}).trim(),'d08123039a5a51acfd9c6c7117c02140204d76b4');
 const predecessor=execFileSync('git',['show',base+':src/core.mjs'],{cwd:root,encoding:'utf8'});
 const files=[],keys=['IKANT_COGNITION_MODE','IKANT_COMPOSITION_MODE','IKANT_DIALOGUE_KNOWLEDGE_MODE','IKANT_EPISTEMIC_REVISION_MODE','IKANT_COGNITIVE_UTILITY_MODE','IKANT_ADAPTIVE_STRATEGY_MODE','IKANT_FOCUS_MODE','IKANT_CHARACTER_MODE','IKANT_NECESSITY_MODE'],saved=Object.fromEntries(keys.map(k=>[k,process.env[k]]));
 const load=async(text,tag)=>{const path=join(root,'src/.ordinary-predecision-'+process.pid+'-'+tag+'.mjs');writeFileSync(path,text,{flag:'wx'});files.push(path);return import(pathToFileURL(path).href);};
 const instrument=(text,tag)=>{const signatures=["export function retrieveGraph(state,query,{ablateGraph=false,limit=4}={}) {","export function retrieveGraph(state,query,{ablateGraph=false,limit=4,cognitionMode='LEGACY'}={}) {"].filter(anchor=>text.includes(anchor));assert.equal(signatures.length,1,'RETRIEVE_INSTRUMENT_SIGNATURE:'+tag);for(const [name,anchor] of [['retrieve',signatures[0]],['claims','function turnClaimSummary(state,now,p){']]){assert.equal(text.split(anchor).length,2);text=text.replace(anchor,anchor+'globalThis.__ikantReads_'+tag+'_'+name+'=(globalThis.__ikantReads_'+tag+'_'+name+'??0)+1;');}return text;};
 const reset=tag=>{for(const n of ['retrieve','claims'])globalThis['__ikantReads_'+tag+'_'+n]=0;};
 const counts=tag=>['retrieve','claims'].map(n=>globalThis['__ikantReads_'+tag+'_'+n]);
 const safeRun=async(owner,input)=>{try{return {out:await owner.cognitiveTurn(input)}}catch(e){return {error:e.name+':'+e.message}}};
 try{
  for(const k of keys)delete process.env[k];process.env.IKANT_CHARACTER_MODE='OFF';process.env.IKANT_NECESSITY_MODE='OFF';configureQualifiedCognition();
  const a=await load(predecessor,'prior'),b=await load(source,'current');
  const fixed='2026-11-30T12:00:00.000Z';let cases=0;
  for(let i=0;i<72;i++)for(const kind of ['retrieval','decision','revision'])for(const v of [0,23]){const r=fixture(i),state=makeFixture(kind,r),text=mutation(r,v).query,input={state,text,principal:'science',session:'one',now:fixed,requestId:'paired-'+i+'-'+kind+'-'+v};const before=digest(state),x=await safeRun(a,input),y=await safeRun(b,input);assert.deepEqual(y,x);assert.equal(digest(state),before);if(y.out)assert.equal(b.verifyLocalTurnReceipt({...y.out,text,principal:'science',session:'one'}),true);cases++;}
  assert.equal(cases,432);
  const P='economy',S='one',at='2026-12-03T08:00:00.000Z';let state=a.initialState(P,S);state=a.recordMemory(state,{id:'direct',text:'alpha'},P,S).state;state=a.recordMemory(state,{id:'linked',text:'zebra',supports:['direct']},P,S).state;state=a.addEvidence(state,{claimId:'stale',statement:'A stale attributed claim',sourceId:'first',sourceType:'document',observedAt:'2026-11-29T08:00:00.000Z',expiresAt:'2026-12-02T08:00:00.000Z'},P,S).state;
  const inputs=[{state,text:'Recall alpha',principal:P,session:S,now:at},{state,text:'Explain alpha',principal:P,session:S,now:at,remember:true}];
  assert.notDeepEqual(a.retrieveGraph(state,'Recall alpha'),a.retrieveGraph(state,'Recall alpha',{ablateGraph:true}));
  const opts=x=>({state:x.state,intent:a.understandIntent('Explain alpha'),psyche:x.state.psyche,now:at});
  const old=await load(instrument(predecessor,'old'),'old');reset('old');const oldTurn=await old.cognitiveTurn(inputs[0]);const oldReads=counts('old');assert.ok(oldReads.every(n=>n>2));
  async function qualify(text,tag){const owner=await load(instrument(text,tag),tag),errors=[];for(const input of inputs){reset(tag);const x=await a.cognitiveTurn(input),y=await owner.cognitiveTurn(input);if(digest(y)!==digest(x))errors.push('TURN_PARITY');if(counts(tag)[0]!==2||counts(tag)[1]!==1)errors.push('READ_COUNT');if(input.remember&&digest(a.integrateCognitiveFrame(opts(x)))!==digest(owner.integrateCognitiveFrame(opts(y))))errors.push('STALE_RETURNED_STATE');}return [...new Set(errors)];}
  assert.deepEqual(await qualify(source,'positive'),[]);assert.equal(oldTurn.result.central_coherence.bounded_computation.observed_lesion_evaluations,8);
  const lesions=[['graph','(ablatedMemory??=graphRead(true))','attention','TURN_PARITY'],['expiry','reads?reads.claims:turnClaimSummary','reads?{...reads.claims,stale:0}:turnClaimSummary','TURN_PARITY'],['lifetime','PREDECISION_READS.delete(next);','// lesion: retain stale read bundle','STALE_RETURNED_STATE'],['economy','const reads=cached&&cached.query===query&&cached.now===now&&cached.projection===epistemicProjection?cached:null;','const reads=null;','READ_COUNT'],['equivalent','cached&&cached.query===query&&cached.now===now&&cached.projection===epistemicProjection?cached:null','cached&&cached.projection===epistemicProjection&&cached.now===now&&cached.query===query?cached:null',null]];
  for(const [tag,from,to,oracle] of lesions){assert.equal(source.split(from).length,2,tag);const errors=await qualify(source.replace(from,to),tag);if(oracle)assert.ok(errors.includes(oracle),tag+':'+errors);else assert.deepEqual(errors,[]);}
  assert.equal(readFileSync(join(root,'src/core.mjs'),'utf8'),source);
  console.log('ORDINARY_PREDECISION '+JSON.stringify({cases,prior_reads:oldReads,active_reads:[2,1],physical_semantic_killed:3,physical_economy_killed:1,equivalent_preserved:1,authority:0}));
 }finally{for(const path of files)unlinkSync(path);for(const k of keys){if(saved[k]===undefined)delete process.env[k];else process.env[k]=saved[k];}for(const tag of ['old','positive','graph','expiry','lifetime','economy','equivalent'])for(const n of ['retrieve','claims'])delete globalThis['__ikantReads_'+tag+'_'+n];}
});

test('Attribution migration binds the exact predecessor and preserves historical veto scope',async()=>{
 const h=createRecurrentLocalLearning({principal,session,state:seed(),contextual:true,qualified:true});let saved;
 try{await h.startRound({...await data('migrationfixture'),tasks:[task(0,'first')]});await h.observe('mcp');saved=await h.checkpoint();}finally{await h.close();}
 // Simulate the predecessor envelope; the capsule separately replays an actual PR126 checkpoint.
 const checkpoint=structuredClone(saved.checkpoint);delete checkpoint.report.cohort_policy;checkpoint.source='2527b33428cfc132564ce7777e7ef338ed3074ac908badcf6ef0afa9431e8260';checkpoint.adoption='695c38b546fb3f29b80ae62b61b248c04b661fe0';
 const opts={principal,session,contextual:true,qualified:true,checkpoint,expectedCheckpointSha256:digest(checkpoint)};
 assert.throws(()=>createRecurrentLocalLearning(opts),/LEARNING_CHECKPOINT_BINDING/);
 const migration={...opts,migrateAttribution:true,expectedCurrentStateSha256:checkpoint.report.history.findLast(e=>e.type==='OBSERVATION').actual.receipt.state_sha256};
 assert.throws(()=>createRecurrentLocalLearning({...migration,expectedCurrentStateSha256:'0'.repeat(64)}),/LEARNING_ATTRIBUTION_CURRENT_STATE/);
 assert.throws(()=>createRecurrentLocalLearning({...migration,expectedCheckpointSha256:'0'.repeat(64)}),/LEARNING_CHECKPOINT_BINDING/);
 assert.throws(()=>createRecurrentLocalLearning({...migration,session:'foreign'}),/LEARNING_CHECKPOINT_REPLAY/);
 const q=createRecurrentLocalLearning(migration);try{
  const report=q.snapshot();assert.equal(report.history.at(-1).type,'COHORT_EPOCH');assert.deepEqual(report.history.slice(0,-1),checkpoint.report.history);assert.deepEqual(await q.readState(),checkpoint.state);assert.equal(replayLearningHistory(report),true);assert.ok(Object.values(report.knowledge).every(x=>x.positive===0));await assert.rejects(q.authorize({}),/LEARNING_SUSPENDED/);
  await q.startRound({...await data('migrationnew'),tasks:[task(1,'second')]});await q.observe('chat');assert.equal(replayLearningHistory(q.snapshot()),true);
  const forged=structuredClone(q.snapshot()),round=forged.history.find(e=>e.type==='ROUND'&&e.round===2);round.evaluationTexts[0]=round.trainingTexts[0];assert.equal(replayLearningHistory(rehash(forged)),false);
 }finally{await q.close();}
});

test('Experimental self source migration preserves an actual predecessor checkpoint',async()=>{
 const root=fileURLToPath(new URL('../',import.meta.url)), parent='d450c40ccbd5377a4b22c6b436525fdfc5827cc8';
 const work=mkdtempSync(join(tmpdir(),'ikant-self-epoch-'));
 try{
  execFileSync('git',['worktree','add','--detach',work,parent],{cwd:root,stdio:'ignore'});
  const prior=await import(pathToFileURL(join(work,'scripts/adaptive-recurrent-learning.mjs')).href);
  const old=prior.createRecurrentLocalLearning({principal,session,state:seed(),contextual:true,qualified:true});let saved;
  try{await old.startRound({...await data('selfepochprior'),tasks:[task(0,'first')]});await old.observe('mcp');saved=await old.checkpoint();}finally{await old.close();}
  const checkpoint=saved.checkpoint;assert.equal(checkpoint.source,'e9787708652f282eead0ddf7037d3d37dde35e495b073e44f1a7715611e69a0b');assert.equal(checkpoint.adoption,'6fcb8f8d8a7f8aa0fa93dd72d6e7345146c4e24f');
  const opts={principal,session,contextual:true,qualified:true,checkpoint,expectedCheckpointSha256:saved.checkpoint_sha256};
  assert.throws(()=>createRecurrentLocalLearning(opts),/LEARNING_CHECKPOINT_BINDING/);
  const current=checkpoint.report.history.findLast(e=>e.type==='OBSERVATION').actual.receipt.state_sha256;
  const migration={...opts,migrateSelf:true,expectedCurrentStateSha256:current};
  assert.throws(()=>createRecurrentLocalLearning({...migration,expectedCurrentStateSha256:'0'.repeat(64)}),/LEARNING_SELF_CURRENT_STATE/);
  assert.throws(()=>createRecurrentLocalLearning({...migration,expectedCheckpointSha256:'0'.repeat(64)}),/LEARNING_CHECKPOINT_BINDING/);
  assert.throws(()=>createRecurrentLocalLearning({...migration,migrateAttribution:true}),/LEARNING_ATTRIBUTION_MIGRATION_MODE/);
  assert.throws(()=>createRecurrentLocalLearning({...migration,session:'foreign'}),/LEARNING_CHECKPOINT_REPLAY/);
  const q=createRecurrentLocalLearning(migration);
  try{
   const r=q.snapshot();assert.equal(r.history.at(-1).type,'SELF_EPOCH');assert.deepEqual(r.history.slice(0,-1),checkpoint.report.history);assert.deepEqual(await q.readState(),checkpoint.state);assert.deepEqual(r.unsafe,checkpoint.report.unsafe);assert.ok(Object.values(r.knowledge).every(k=>k.positive===0));assert.equal(r.authority,0);assert.equal(replayLearningHistory(r),true);await assert.rejects(q.authorize({}),/LEARNING_SUSPENDED/);
   for(const mutate of [x=>x.source='0'.repeat(64),x=>x.state_sha256='0'.repeat(64),x=>x.adoption='0'.repeat(40)]){const f=structuredClone(r);mutate(f.history.at(-1));assert.equal(replayLearningHistory(rehash(f)),false);}
   const newer=await q.checkpoint();const restored=createRecurrentLocalLearning({principal,session,contextual:true,qualified:true,checkpoint:newer.checkpoint,expectedCheckpointSha256:newer.checkpoint_sha256});
   try{assert.deepEqual(restored.snapshot(),r);}finally{await restored.close();}
   await q.startRound({...await data('selfepochnew'),tasks:[task(1,'second')]});await q.observe('chat');assert.equal(replayLearningHistory(q.snapshot()),true);
  }finally{await q.close();}
 }finally{spawnSync('git',['worktree','remove','--force',work],{cwd:root,stdio:'ignore'});rmSync(work,{recursive:true,force:true});}
});

test('F05 method source migration preserves an actual predecessor checkpoint',async()=>{
 const root=fileURLToPath(new URL('../',import.meta.url)), parent='a4220342d9d841fa7c08e45fa7521c7a49772e0d';
 const work=mkdtempSync(join(tmpdir(),'ikant-method-epoch-'));
 try{
  execFileSync('git',['worktree','add','--detach',work,parent],{cwd:root,stdio:'ignore'});
  const prior=await import(pathToFileURL(join(work,'scripts/adaptive-recurrent-learning.mjs')).href);
  const old=prior.createRecurrentLocalLearning({principal,session,state:addGraph(seed(),'methodproof',alternate),contextual:true,qualified:true});let saved,oldGrant;
  try{
   const before=await old.readState(),spec=namedTask('methodproof','method-proof'),t=prior.deriveGroundedTask(spec,before,now,true).task;
   const r=await old.startRound({...await data('methodepochprior'),grounded:{spec,asOf:now},qualifiedRequests:[t.requestId]});oldGrant=grant(r.qualification);await old.authorize(oldGrant);
   const proof='In the stated model a supported derivation exists. Attributed sources: user:methodproof-s0, user:methodproof-s1. No external truth attested. Without the source family, the derivation remains supported. No source was actually revoked. Residual sources: user:methodproof-s2, user:methodproof-s3. Path: a -> c -> z.';
   const at=Date.now(),criterion={schema:'lab-worker-criterion/1',scope:principal+':'+session,profile:'REVISION_ONLY',surface:'chat',input_sha256:digest([before,{text:t.text,requestId:t.requestId}]),expected:t.expected,answers:[proof],language:'en',stratum:'knowledge',mandatory:[],maxAnswerBytes:t.maxAnswerBytes,time:{notBefore:at,notAfter:at+30000,maxElapsedMs:30000}};
   const good=await old.observe('chat',{criterion,pin:digest(criterion)});assert.equal(good.classification,'BENEFIT');assert.equal(good.learned.positive,1);
   const badRound=await old.startRound({...await data('methodepochbad'),tasks:[task(0,'first',['a','z'])]});await old.authorize(grant(badRound.qualification));const bad=await old.observe('mcp');assert.equal(bad.actualMeasurement.semantic,false);assert.equal(bad.globalBlocked,true);saved=await old.checkpoint();
  }finally{await old.close();}
  assert.ok(saved.checkpoint.report.unsafe.length>0);assert.ok(Object.values(saved.checkpoint.report.knowledge).some(k=>k.positive>0));
  const checkpoint=saved.checkpoint;assert.equal(checkpoint.source,'9158cf29af3431f90614486e3b3eab635f2280df8e7def4d1b4b3b3f8668a1b5');assert.equal(checkpoint.adoption,'ffcf9da06da1844794586faf98967ceffb9b7c69');
  const opts={principal,session,contextual:true,qualified:true,checkpoint,expectedCheckpointSha256:saved.checkpoint_sha256};
  assert.throws(()=>createRecurrentLocalLearning(opts),/LEARNING_CHECKPOINT_BINDING/);
  const current=checkpoint.report.history.findLast(e=>e.type==='OBSERVATION').actual.receipt.state_sha256;
  const migration={...opts,migrateMethod:true,expectedCurrentStateSha256:current};
  assert.throws(()=>createRecurrentLocalLearning({...migration,expectedCurrentStateSha256:'0'.repeat(64)}),/LEARNING_METHOD_CURRENT_STATE/);
  assert.throws(()=>createRecurrentLocalLearning({...migration,expectedCheckpointSha256:'0'.repeat(64)}),/LEARNING_CHECKPOINT_BINDING/);
  assert.throws(()=>createRecurrentLocalLearning({...migration,migrateAttribution:true}),/LEARNING_ATTRIBUTION_MIGRATION_MODE/);
  assert.throws(()=>createRecurrentLocalLearning({...migration,session:'foreign'}),/LEARNING_CHECKPOINT_REPLAY/);
  const q=createRecurrentLocalLearning(migration);
  try{
   const r=q.snapshot();assert.equal(r.history.at(-1).type,'METHOD_EPOCH');assert.deepEqual(r.history.slice(0,-1),checkpoint.report.history);assert.deepEqual(await q.readState(),checkpoint.state);assert.deepEqual(r.unsafe,checkpoint.report.unsafe);assert.ok(Object.values(r.knowledge).every(k=>k.positive===0));assert.equal(r.authority,0);assert.equal(replayLearningHistory(r),true);await assert.rejects(q.authorize({}),/LEARNING_SUSPENDED/);
   for(const mutate of [x=>x.source='0'.repeat(64),x=>x.state_sha256='0'.repeat(64),x=>x.adoption='0'.repeat(40),x=>x.round=0]){const f=structuredClone(r);mutate(f.history.at(-1));assert.equal(replayLearningHistory(rehash(f)),false);}
   const duplicate=structuredClone(r);duplicate.history.push(structuredClone(duplicate.history.at(-1)));assert.equal(replayLearningHistory(rehash(duplicate)),false);
   const newer=await q.checkpoint();const restored=createRecurrentLocalLearning({principal,session,contextual:true,qualified:true,checkpoint:newer.checkpoint,expectedCheckpointSha256:newer.checkpoint_sha256});
   try{assert.deepEqual(restored.snapshot(),r);}finally{await restored.close();}
   const fresh=await q.startRound({...await data('methodepochnew'),tasks:[task(1,'second')]});assert.equal(fresh.globalBlocked,true);await assert.rejects(q.authorize(oldGrant),/LEARNING_SUSPENDED/);assert.equal((await q.observe('chat')).selected,false);assert.equal(replayLearningHistory(q.snapshot()),true);
  }finally{await q.close();}
 }finally{spawnSync('git',['worktree','remove','--force',work],{cwd:root,stdio:'ignore'});rmSync(work,{recursive:true,force:true});}
});

// Physical source lesions, with a green neutral control; the child uses the
// exact predecessor checkout and an actually nonempty credit/veto history.
test('F05 method epoch physical falsifiers and neutral control',()=>{
 const root=fileURLToPath(new URL('../',import.meta.url)),source=readFileSync(join(root,'scripts/adaptive-recurrent-learning.mjs'),'utf8');
 const edits=[['reset',"if(method){requalifyMemory(knowledge);append(","if(method){append("],['veto','for(const key of report.unsafe)unsafe.add(key);','for(const key of report.unsafe)void key;'],['current-state',"stateDigest(checkpoint.state)===expectedCurrentStateSha256,'LEARNING_METHOD_CURRENT_STATE'","true,'LEARNING_METHOD_CURRENT_STATE'"],['neutral','// Local recurrent strategy controller.','// Local recurrent strategy controller (neutral control).']];
 for(const [tag,from,to] of edits){assert.equal(source.split(from).length,2,tag);const path=join(root,'scripts','.method-epoch-'+process.pid+'-'+tag+'.mjs');writeFileSync(path,source.replace(from,to),{flag:'wx'});try{
  const env={...process.env,IKANT_LEARNING_TEST_MODULE:pathToFileURL(path).href};delete env.NODE_TEST_CONTEXT;const child=spawnSync(process.execPath,['--test','--test-name-pattern=^F05 method source migration',fileURLToPath(import.meta.url)],{cwd:root,env,encoding:'utf8',timeout:60000});assert.equal(child.error,undefined,tag);assert.match(child.stdout,/F05 method source migration/);assert.equal(child.status,tag==='neutral'?0:1,tag+' '+child.stdout+' '+child.stderr);if(tag!=='neutral')assert.match(child.stdout,/AssertionError|LEARNING_HISTORY/);console.log('METHOD_EPOCH_PHYSICAL '+tag+' '+(tag==='neutral'?'PRESERVED':'KILLED'));
 }finally{unlinkSync(path);}}
});

// A real pre-method qualified controller can reach a scoped stop. A source
// migration must invalidate its convergence recommendation, not its journal.
test('F05 settlement requires fresh observations after method epoch',async()=>{
 const root=fileURLToPath(new URL('../',import.meta.url)),parent='a4220342d9d841fa7c08e45fa7521c7a49772e0d';
 const work=mkdtempSync(join(tmpdir(),'ikant-method-settle-'));
 try{
  execFileSync('git',['worktree','add','--detach',work,parent],{cwd:root,stdio:'ignore'});
  const prior=await import(pathToFileURL(join(work,'scripts/adaptive-recurrent-learning.mjs')).href);
  let state=initialState(principal,session);const models=Array.from({length:8},(_,i)=>'epochsettle'+i);
  for(const model of models)state=addGraph(state,model,alternate);
  const old=prior.createRecurrentLocalLearning({principal,session,state,contextual:true,qualified:true});let saved;
  try{
   for(const [i,model] of models.slice(0,6).entries()){
    const proofRequired=i===2||i===4,spec=namedTask(model,'epoch-settle-'+i,proofRequired),before=await old.readState(),t=prior.deriveGroundedTask(spec,before,now,true).task;
    const q=await old.startRound({...await data('epochsettledata'+i),grounded:{spec,asOf:now},qualifiedRequests:[t.requestId]});
    if(q.mayRequestGrant)await old.authorize(grant(q.qualification));
    const surface=i%2?'mcp':'chat',base=`In the stated model a supported derivation exists. Attributed sources: user:${model}-s0, user:${model}-s1. No external truth attested. Without the source family, the derivation remains supported. No source was actually revoked.`,proof=base+` Residual sources: user:${model}-s2, user:${model}-s3. Path: a -> c -> z.`;
    const input={text:t.text,requestId:t.requestId},at=Date.now(),criterion={schema:'lab-worker-criterion/1',scope:principal+':'+session,profile:'REVISION_ONLY',surface,input_sha256:digest([before,input]),expected:t.expected,answers:proofRequired?[proof]:[base,proof],language:'en',stratum:'knowledge',mandatory:[],maxAnswerBytes:t.maxAnswerBytes,time:{notBefore:at,notAfter:at+30000,maxElapsedMs:30000}};
    const o=await old.observe(surface,{criterion,pin:digest(criterion)});assert.equal(o.actualMeasurement.accepted,true);assert.equal(o.classification,i<2?'NO_NET_BENEFIT':proofRequired?'BENEFIT':'BASELINE_ONLY');
   }
   assert.equal(prior.assessScopedConvergence(old.snapshot()).decision,'STOP_SCOPED');saved=await old.checkpoint();
  }finally{await old.close();}
  const current=saved.checkpoint.report.history.findLast(e=>e.type==='OBSERVATION').actual.receipt.state_sha256;
  const h=createRecurrentLocalLearning({principal,session,contextual:true,qualified:true,checkpoint:saved.checkpoint,expectedCheckpointSha256:saved.checkpoint_sha256,migrateMethod:true,expectedCurrentStateSha256:current});
  try{
   const report=h.snapshot();assert.equal(replayLearningHistory(report),true);assert.deepEqual(report.history.slice(0,-1),saved.checkpoint.report.history);assert.deepEqual(await h.readState(),saved.checkpoint.state);
   assert.equal(assessScopedConvergence(report).decision,'REPLAN','stale STOP must not cross a source epoch');
   assert.equal(assessScopedConvergence(report).reason,'INSUFFICIENT_ACCEPTED_TAIL');
   for(const [j,model] of models.slice(6).entries()){
    const spec=namedTask(model,'epoch-settle-fresh-'+j),before=await h.readState(),t=deriveGroundedTask(spec,before,now,true).task;
    const round=await h.startRound({...await data('epochsettlefresh'+j),grounded:{spec,asOf:now},qualifiedRequests:[t.requestId]});assert.equal(round.mayRequestGrant,true);await h.authorize(grant(round.qualification));
    const proof=`In the stated model a supported derivation exists. Attributed sources: user:${model}-s0, user:${model}-s1. No external truth attested. Without the source family, the derivation remains supported. No source was actually revoked. Residual sources: user:${model}-s2, user:${model}-s3. Path: a -> c -> z.`;
    const input={text:t.text,requestId:t.requestId},at=Date.now(),criterion={schema:'lab-worker-criterion/1',scope:principal+':'+session,profile:'REVISION_ONLY',surface:'chat',input_sha256:digest([before,input]),expected:t.expected,answers:[proof],language:'en',stratum:'knowledge',mandatory:[],maxAnswerBytes:t.maxAnswerBytes,time:{notBefore:at,notAfter:at+30000,maxElapsedMs:30000}};
    const fresh=await h.observe('chat',{criterion,pin:digest(criterion)});assert.equal(fresh.classification,'BENEFIT');assert.equal(fresh.learned.positive,j+1);assert.equal(replayLearningHistory(h.snapshot()),true);
    assert.equal((await assertSettled(h,'REPLAN',round.qualification)).assessment.reason,j===0?'INSUFFICIENT_ACCEPTED_TAIL':'FINITE_BUDGET_EXHAUSTED');
   }
   const frozen=h.snapshot(),stateAfter=await h.readState();assert.equal(frozen.round,8);await assert.rejects(h.startRound(),/LEARNING_ROUND_BUDGET/);assert.deepEqual(h.snapshot(),frozen);assert.deepEqual(await h.readState(),stateAfter);
  }finally{await h.close();}
 }finally{spawnSync('git',['worktree','remove','--force',work],{cwd:root,stdio:'ignore'});rmSync(work,{recursive:true,force:true});}
});

test('F05 settlement epoch boundary physical falsifier and neutral control',()=>{
 const root=fileURLToPath(new URL('../',import.meta.url)),source=readFileSync(join(root,'scripts/adaptive-recurrent-learning.mjs'),'utf8'),anchor="['EPOCH','COHORT_EPOCH','SELF_EPOCH','METHOD_EPOCH'].includes(e.type)",budget="!roundBudgetAvailable(report.round,report.history)";
 assert.equal(source.split(anchor).length,2);assert.equal(source.split(budget).length,2);
 for(const [tag,from,to,expected,diagnostic] of [['stale-stop',anchor,"e.type==='EPOCH'",1,/stale STOP must not cross a source epoch/],['budget',budget,'false',1,/FINITE_BUDGET_EXHAUSTED/],['neutral',anchor,"['METHOD_EPOCH','SELF_EPOCH','COHORT_EPOCH','EPOCH'].includes(e.type)",0,null]]){
  const path=join(root,'scripts','.epoch-settlement-'+process.pid+'-'+tag+'.mjs');writeFileSync(path,source.replace(from,to),{flag:'wx'});try{
   const env={...process.env,IKANT_LEARNING_TEST_MODULE:pathToFileURL(path).href};delete env.NODE_TEST_CONTEXT;
   const child=spawnSync(process.execPath,['--test','--test-name-pattern=^F05 settlement requires',fileURLToPath(import.meta.url)],{cwd:root,env,encoding:'utf8',timeout:60000});assert.equal(child.error,undefined,tag);assert.equal(child.status,expected,child.stdout+child.stderr);if(expected)assert.match(child.stdout,diagnostic);console.log('F05_SETTLEMENT_PHYSICAL '+tag+' '+(expected?'KILLED':'PRESERVED'));
  }finally{unlinkSync(path);}
 }
 assert.equal(readFileSync(join(root,'scripts/adaptive-recurrent-learning.mjs'),'utf8'),source);
});

// Train the reduced local research profile on dependencies only. Typed live
// cases have distinct roots and source families; COMPLETE is the actual
// stronger comparator, so a tie cannot earn product admission.
test('F05 typed transfer contrasts granted local adaptation with ordinary COMPLETE',async()=>{
 const d=await data('f05typed'),rows=[];
 for(const [i,[modifier,verb]] of [[' with constraints','constrains'],[' with parts','is part of']].entries()){
  const model='f05typedlive'+i;let state=initialState(principal,session);
  for(const [n,[a,b,relation,f]] of [['a','b','depends on','f'],['b','z',verb,'g'],['a','c','depends on','h'],['c','z',verb,'i']].entries())state=addEvidence(state,{claimId:model+'-c'+n,statement:`In model ${model}, ${a} ${relation} ${b}.`,sourceId:model+'-s'+n,sourceFingerprint:sha(model+':'+f),observedAt:now},principal,session).state;
  const spec={...namedTask(model,'f05-typed-'+i),text:`In transitive model ${model}${modifier}, does a depend on z? Without source family ${sha(model+':f')}.`};
  const task=deriveGroundedTask(spec,state,now,true).task;assert.deepEqual(task.expected,{status:'DERIVED',outcome:'DERIVED',path:['a','c','z']});
  const input={text:task.text,requestId:task.requestId},surface=i?'mcp':'chat',arms={};
  for(const arm of ['reduced','selected','complete']){
   const start=performance.now(),cpu=process.cpuUsage();let rt;
   try{
    rt=await openAdaptiveLocalRuntime({principal,session,state,...(arm==='selected'?d:{profile:arm==='complete'?'COMPLETE':'REVISION_ONLY',baselineOnly:true})});
    if(arm==='selected'){assert.equal(rt.qualification.eligible,true);await rt.authorize(grant(rt.qualification));}
    const result=await rt.turn(surface,input),after=await rt.readState();assert.equal(result.selected,arm==='selected');assert.equal(result.result.receipt.provider_invoked,false);assert.deepEqual(result.result.permissions,{material_action:false,external_execution:false});assert.deepEqual(after.claims,state.claims);assert.equal(after.seq,state.seq+1);assert.equal(result.authority,0);
    arms[arm]={answer:result.result.answer,receipt:result.result.receipt.answer_sha256,accepted:result.result.answer.includes('Path: a -> c -> z.'),state:after};
   }finally{if(rt)await rt.close();}
   const u=process.cpuUsage(cpu);Object.assign(arms[arm],{cpu_us:u.user+u.system,wall_ms:performance.now()-start});
  }
  assert.equal(arms.reduced.accepted,false);assert.equal(arms.selected.accepted,true);assert.equal(arms.complete.accepted,true);assert.equal(arms.selected.answer,arms.complete.answer);assert.equal(arms.selected.receipt,arms.complete.receipt);
  rows.push({modifier,...Object.fromEntries(Object.entries(arms).map(([k,{answer,receipt,state,...v}])=>[k,v]))});
 }
 assert.equal(rows.length,2);console.log('F05_TYPED_TRANSFER '+JSON.stringify({rows,product_gain:'NO_OBSERVED_QUALITY_GAIN',authority:0,independence:'NOT_ATTESTED'}));
});

// Model scope is the same jurisdiction used by the ordinary core. Unrelated
// contradictions must not veto an otherwise supported local research task.
test('F05 mixed-model transfer preserves scoped grounding and relevant veto',async()=>{
 const clean=addGraph(initialState(principal,session),'scopeproof',alternate);
 let mixed=addGraph(clean,'foreignmodel',single);
 const claim='foreignmodel-c1',statement='In model foreignmodel, b depends on z.';
 mixed=addEvidence(mixed,{claimId:claim,statement,sourceId:'foreign-opposition',sourceFingerprint:sha('foreign-opposition'),relation:'CONTRADICT',observedAt:now},principal,session).state;
 mixed=addEvidence(mixed,{claimId:'foreign-neg',statement:'In model foreignmodel, a does not depend on z.',sourceId:'foreign-neg',sourceFingerprint:sha('foreign-neg'),observedAt:now},principal,session).state;
 const spec=namedTask('scopeproof','mixed-scope'),expected={status:'DERIVED',outcome:'DERIVED',path:['a','c','z']};
 const isolated=deriveGroundedTask(spec,clean,now,true),grounded=deriveGroundedTask(spec,mixed,now,true);
 assert.deepEqual(grounded.task.expected,expected);assert.deepEqual(grounded.projection,isolated.projection);assert.notEqual(grounded.witness.state_sha256,isolated.witness.state_sha256);
 assert.throws(()=>deriveGroundedTask(namedTask('foreignmodel','foreign-veto'),mixed,now,true),/GROUND_UNSUPPORTED_CLAIM/);
 const relevant=addEvidence(mixed,{claimId:'scopeproof-c1',statement:'In model scopeproof, b depends on z.',sourceId:'relevant-opposition',sourceFingerprint:sha('relevant-opposition'),relation:'CONTRADICT',observedAt:now},principal,session).state;
 assert.throws(()=>deriveGroundedTask(spec,relevant,now,true),/GROUND_UNSUPPORTED_CLAIM/);
 const unscoped=addEvidence(mixed,{claimId:'unscoped',statement:'A general assertion.',sourceId:'unscoped',sourceFingerprint:sha('unscoped'),observedAt:now},principal,session).state;
 assert.throws(()=>deriveGroundedTask(spec,unscoped,now,true),/GROUND_UNSUPPORTED_CLAIM/);
 const rt=await openAdaptiveLocalRuntime({principal,session,state:mixed,profile:'COMPLETE',baselineOnly:true});
 const h=createRecurrentLocalLearning({principal,session,state:mixed,contextual:true,qualified:true});
 try{
  const ordinary=await rt.turn('chat',{text:spec.text,requestId:spec.requestId});assert.match(ordinary.result.answer,/Path: a -> c -> z\./);
  const q=await h.startRound({...await data('mixedscope'),grounded:{spec,asOf:now},qualifiedRequests:[spec.requestId]});assert.equal(q.mayRequestGrant,true);await h.authorize(grant(q.qualification));
  const at=Date.now(),criterion={schema:'lab-worker-criterion/1',scope:principal+':'+session,profile:'REVISION_ONLY',surface:'mcp',input_sha256:digest([mixed,{text:spec.text,requestId:spec.requestId}]),expected,answers:['In the stated model a supported derivation exists. Attributed sources: user:scopeproof-s0, user:scopeproof-s1. No external truth attested. Without the source family, the derivation remains supported. No source was actually revoked. Residual sources: user:scopeproof-s2, user:scopeproof-s3. Path: a -> c -> z.'],language:'en',stratum:'knowledge',mandatory:[],maxAnswerBytes:spec.maxAnswerBytes,time:{notBefore:at,notAfter:at+30000,maxElapsedMs:30000}};
  const result=await h.observe('mcp',{criterion,pin:digest(criterion)});assert.equal(result.classification,'BENEFIT');assert.equal(result.learned.positive,1);const journal=h.snapshot();const row=journal.history.findLast(e=>e.type==='OBSERVATION');assert.equal(row.actual.receipt.answer_sha256,ordinary.result.receipt.answer_sha256);assert.deepEqual((await h.readState()).claims,mixed.claims);assert.equal(replayLearningHistory(journal),true);
  assert.equal(assessScopedConvergence(journal).decision,'REPLAN');console.log('F05_MIXED_SCOPE ordinary COMPLETE tie; scoped research admission recovered; relevant veto preserved');
 }finally{await h.close();await rt.close();}
});

test('F05 scope transfer across typed graphs and foreign source families',async()=>{
 const env={IKANT_COGNITION_MODE:'COMPLETE',IKANT_COMPOSITION_MODE:'ON',IKANT_DIALOGUE_KNOWLEDGE_MODE:'ON',IKANT_EPISTEMIC_REVISION_MODE:'ON',IKANT_COGNITIVE_UTILITY_MODE:'ON',IKANT_ADAPTIVE_STRATEGY_MODE:'SHADOW'},old=Object.fromEntries(Object.keys(env).map(k=>[k,process.env[k]]));Object.assign(process.env,env);
 try{
  let pairs=0;
  for(const [suffix,verb] of [['','depends on'],[' with constraints','constrains'],[' with parts','is part of']])for(const perturbation of ['positive-conflict','negative','foreign-case','shared-family']){
   const model='typed'+pairs,foreign='foreign'+pairs,base=initialState(principal,session);let clean=base;
   const edges=[['a','b','depends on','f'],['b','z',verb,'g'],['a','c','depends on','h'],['c','d',verb,'i'],['d','z',verb,'j']];
   for(const [i,[a,b,r,f]] of edges.entries())clean=addEvidence(clean,{claimId:model+'-c'+i,statement:`In model ${model}, ${a} ${r} ${b}.`,sourceId:model+'-s'+i,sourceFingerprint:sha(model+':'+f),observedAt:now},principal,session).state;
   const sameFamily=perturbation==='shared-family'?sha(model+':f'):sha(foreign+':f');
   const statement=perturbation==='foreign-case'?`Nel modello ${foreign.toUpperCase()}, a dipende da z.`:perturbation==='negative'?`In model ${foreign}, a does not depend on z.`:`In model ${foreign}, a depends on z.`;
   let mixed=addEvidence(clean,{claimId:foreign,statement,sourceId:foreign+'-s',sourceFingerprint:sameFamily,observedAt:now},principal,session).state;
   mixed=addEvidence(mixed,{claimId:foreign,statement,sourceId:foreign+'-opp',sourceFingerprint:sha(foreign+':opp'),relation:'CONTRADICT',observedAt:now},principal,session).state;
   const spec={...namedTask(model,'scope-pair-'+pairs),text:`In transitive model ${model}${suffix}, does a depend on z? Without source family ${sha(model+':f')}.`};
   const a=deriveGroundedTask(spec,clean,now,true),b=deriveGroundedTask(spec,mixed,now,true);
   assert.deepEqual(a.task.expected,{status:'DERIVED',outcome:'DERIVED',path:['a','c','d','z']});assert.deepEqual(a.projection,b.projection);assert.notEqual(a.witness.state_sha256,b.witness.state_sha256);
   const results=[];
   for(const state of [clean,mixed]){const before=JSON.stringify(state),r=await cognitiveTurn({text:spec.text,state,principal,session,now});assert.equal(verifyLocalTurnReceipt({...r,text:spec.text,principal,session}),true);assert.match(r.result.answer,/Path: a -> c -> d -> z\./);assert.deepEqual(r.state.claims,state.claims);assert.equal(JSON.stringify(state),before);assert.deepEqual(r.result.permissions,{material_action:false,external_execution:false});assert.equal(r.result.receipt.provider_invoked,false);results.push(r.result.answer);}
   assert.equal(results[0],results[1]);pairs++;
  }
  assert.equal(pairs,12);console.log('F05_SCOPE_TRANSFER '+JSON.stringify({pairs,native_turns:pairs*2,projection_matches:pairs,answer_matches:pairs,independence:'NOT_ATTESTED',authority:0}));
 }finally{for(const [k,v] of Object.entries(old))v===undefined?delete process.env[k]:process.env[k]=v;}
});

test('F05 scoped grounding physical boundary lesions and neutral control',()=>{
 const root=fileURLToPath(new URL('../',import.meta.url)),source=readFileSync(join(root,'scripts/adaptive-recurrent-learning.mjs'),'utf8'),anchor='if(scope&&scope[1].toLowerCase()!==model)continue;';assert.equal(source.split(anchor).length,2);
 const mutations=[['foreign-veto','if(false)continue;',1],['target-skip','if(scope)continue;',1],['neutral','if(scope&&model!==scope[1].toLowerCase())continue;',0]];
 for(const [tag,to,expected] of mutations){const path=join(root,'scripts','.scope-transfer-'+process.pid+'-'+tag+'.mjs');writeFileSync(path,source.replace(anchor,to),{flag:'wx'});try{const env={...process.env,IKANT_LEARNING_TEST_MODULE:pathToFileURL(path).href};delete env.NODE_TEST_CONTEXT;const child=spawnSync(process.execPath,['--test','--test-name-pattern=^F05 mixed-model transfer',fileURLToPath(import.meta.url)],{cwd:root,env,encoding:'utf8',timeout:60000});assert.equal(child.error,undefined,tag);assert.equal(child.status,expected,child.stdout+child.stderr);if(expected)assert.match(child.stdout,/AssertionError|GROUND_UNSUPPORTED_CLAIM/);console.log('F05_SCOPE_PHYSICAL '+tag+' '+(expected?'KILLED':'PRESERVED'));}finally{unlinkSync(path);}}
 assert.equal(readFileSync(join(root,'scripts/adaptive-recurrent-learning.mjs'),'utf8'),source);
});

// A precommitted task-specific byte ceiling is part of the local criterion,
// not an invitation to erase duties from COMPLETE. Compare both whole arms.
test('F05 integrated typed convergence against COMPLETE with fixed answer budgets',async()=>{
 const scenarios=[['','depends on',true,1],['','depends on',false,2],[' with constraints','constrains',true,2],[' with constraints','constrains',false,1],[' with parts','is part of',true,3],[' with parts','is part of',false,2],['','depends on',true,1]],cases=[];
 let state=initialState(principal,session);
 for(const [i,[suffix,relation,required,extra]] of scenarios.entries()){
  const model='budget'+i,mid=['c','d','e'].slice(0,extra),path=['a',...mid,'z'],edges=[['a','b','depends on','f'],['b','z',relation,'g'],...path.slice(0,-1).map((a,j)=>[a,path[j+1],j===0?'depends on':relation,'res'+j])];
  for(const [j,[a,b,r,f]] of edges.entries())state=addEvidence(state,{claimId:model+'-c'+j,statement:`In model ${model}, ${a} ${r} ${b}.`,sourceId:'b'+i+'s'+j,sourceFingerprint:sha(model+':'+f),observedAt:now},principal,session).state;
  const spec={...namedTask(model,'budget-round-'+i,required,required?8192:260),text:`In transitive model ${model}${suffix}, does a depend on z? Without source family ${sha(model+':f')}.`};
  const base=`In the stated model a supported derivation exists. Attributed sources: user:b${i}s0, user:b${i}s1. No external truth attested. Without the source family, the derivation remains supported. No source was actually revoked.`,proof=base+` Residual sources: ${edges.slice(2).map((_,j)=>'user:b'+i+'s'+(j+2)).join(', ')}. Path: ${path.join(' -> ')}.`;
  cases.push({spec,required,path,base,proof});
 }
 state=addEvidence(state,{claimId:'foreign-claim',statement:'In model foreignbudget, a does not depend on z.',sourceId:'foreign-budget',sourceFingerprint:sha('foreign-budget'),observedAt:now},principal,session).state;
 let h=createRecurrentLocalLearning({principal,session,state,contextual:true,qualified:true}),ordinary,last;
 const cost={adaptive:{cpu_us:0,wall_ms:0},complete:{cpu_us:0,wall_ms:0},fixed:{cpu_us:0,wall_ms:0}},rows=[];
 const measured=async(arm,fn)=>{const u=process.cpuUsage(),at=performance.now();try{return await fn();}finally{const d=process.cpuUsage(u);cost[arm].cpu_us+=d.user+d.system;cost[arm].wall_ms+=performance.now()-at;}};
 try{
  ordinary=await measured('complete',()=>openAdaptiveLocalRuntime({principal,session,state,profile:'COMPLETE',baselineOnly:true}));
  for(const [i,{spec,required,path,base,proof}] of cases.slice(0,6).entries()){
   const before=await h.readState();assert.deepEqual(await ordinary.readState(),before);const t=deriveGroundedTask(spec,before,now,true).task;
   assert.deepEqual(t.expected,{status:'DERIVED',outcome:'DERIVED',path:required?path:null});const input={text:t.text,requestId:t.requestId},surface=i%2?'mcp':'chat',d=await data('budgettyped'+i);
   const complete=await measured('complete',()=>ordinary.turn(surface,input));assert.equal(complete.selected,false);assert.equal(complete.result.answer,proof);
   // A non-learning comparator sees the very same precommitted proof requirement.
   const fixed=await measured('fixed',async()=>{const rt=await openAdaptiveLocalRuntime({principal,session,state:before,profile:required?'COMPLETE':'REVISION_ONLY',baselineOnly:true});try{const x=await rt.turn(surface,input);assert.equal(x.selected,false);assert.equal(x.result.permissions.material_action,false);assert.equal(x.result.receipt.provider_invoked,false);assert.deepEqual(await rt.readState(),await ordinary.readState());return x;}finally{await rt.close();}});assert.equal(fixed.result.answer,required?proof:base);
   const actual=await measured('adaptive',async()=>{const q=await h.startRound({...d,grounded:{spec,asOf:now},qualifiedRequests:[t.requestId]});last=q.qualification;if(q.mayRequestGrant)await h.authorize(grant(last));const at=Date.now(),criterion={schema:'lab-worker-criterion/1',scope:principal+':'+session,profile:'REVISION_ONLY',surface,input_sha256:digest([before,input]),expected:t.expected,answers:required?[proof]:[base,proof],language:'en',stratum:'knowledge',mandatory:[],maxAnswerBytes:t.maxAnswerBytes,time:{notBefore:at,notAfter:at+30000,maxElapsedMs:30000}};return h.observe(surface,{criterion,pin:digest(criterion)});});
   assert.ok([base,proof].includes(actual.result.answer));assert.equal(actual.actualMeasurement.semantic,true);assert.equal(actual.result.permissions.material_action,false);assert.equal(actual.result.receipt.provider_invoked,false);assert.deepEqual((await h.readState()).claims,state.claims);assert.deepEqual(await ordinary.readState(),await h.readState());
   rows.push({required,complete:Buffer.byteLength(complete.result.answer)<=spec.maxAnswerBytes,adaptive:actual.actualMeasurement.accepted,fixed:Buffer.byteLength(fixed.result.answer)<=spec.maxAnswerBytes,completeBytes:Buffer.byteLength(complete.result.answer),adaptiveBytes:Buffer.byteLength(actual.result.answer),fixedBytes:Buffer.byteLength(fixed.result.answer),selected:actual.selected,classification:actual.classification});
  }
  assert.deepEqual(rows.map(x=>x.complete),[true,false,true,false,true,false]);assert.deepEqual(rows.map(x=>x.adaptive),[true,false,true,true,true,true]);assert.deepEqual(rows.map(x=>x.fixed),[true,true,true,true,true,true]);
  assert.equal(assessScopedConvergence(h.snapshot()).decision,'STOP_SCOPED');assert.equal(replayLearningHistory(h.snapshot()),true);
  const saved=await measured('adaptive',()=>assertSettled(h,'STOP_SCOPED',last));await measured('adaptive',()=>h.close());await measured('complete',()=>ordinary.close());ordinary=null;
  console.log('F05_TYPED_CONVERGENCE '+JSON.stringify({rows,cost,scope:'LOCAL_CRITERION_WITH_PRECOMMITTED_BYTE_BUDGET_NOT_PRODUCT_ADMISSION',independence:'NOT_ATTESTED',authority:0}));
  h=createRecurrentLocalLearning({principal,session,contextual:true,qualified:true,checkpoint:saved.checkpoint,expectedCheckpointSha256:saved.checkpoint_sha256});await assert.rejects(h.authorize(grant(last)),/LEARNING_SUSPENDED/);assert.deepEqual(await h.readState(),saved.checkpoint.state);
  const next=await h.startRound({...await data('budgettypedfresh'),grounded:{spec:cases[6].spec,asOf:now}});await assert.rejects(h.authorize(grant(last)),/ADOPTION_GRANT_REJECTED/);const fresh=await h.observe('chat');assert.equal(fresh.selected,false);assert.equal((await assertSettled(h,'REPLAN',next.qualification)).assessment.reason,'INSUFFICIENT_ACCEPTED_TAIL');
 }finally{if(ordinary)await ordinary.close();await h.close();}
});

async function assertPinnedMethodMigration(parent,expectedSource,expectedAdoption){
 const root=fileURLToPath(new URL('../',import.meta.url));
 const work=mkdtempSync(join(tmpdir(),'ikant-method-epoch-'));
 try{
  execFileSync('git',['worktree','add','--detach',work,parent],{cwd:root,stdio:'ignore'});
  const prior=await import(pathToFileURL(join(work,'scripts/adaptive-recurrent-learning.mjs')).href);
  const old=prior.createRecurrentLocalLearning({principal,session,state:addGraph(seed(),'methodproof',alternate),contextual:true,qualified:true});let saved,oldGrant;
  try{
   const before=await old.readState(),spec=namedTask('methodproof','method-proof'),t=prior.deriveGroundedTask(spec,before,now,true).task;
   const r=await old.startRound({...await data('methodepochprior'),grounded:{spec,asOf:now},qualifiedRequests:[t.requestId]});oldGrant=grant(r.qualification);await old.authorize(oldGrant);
   const proof='In the stated model a supported derivation exists. Attributed sources: user:methodproof-s0, user:methodproof-s1. No external truth attested. Without the source family, the derivation remains supported. No source was actually revoked. Residual sources: user:methodproof-s2, user:methodproof-s3. Path: a -> c -> z.';
   const at=Date.now(),criterion={schema:'lab-worker-criterion/1',scope:principal+':'+session,profile:'REVISION_ONLY',surface:'chat',input_sha256:digest([before,{text:t.text,requestId:t.requestId}]),expected:t.expected,answers:[proof],language:'en',stratum:'knowledge',mandatory:[],maxAnswerBytes:t.maxAnswerBytes,time:{notBefore:at,notAfter:at+30000,maxElapsedMs:30000}};
   const good=await old.observe('chat',{criterion,pin:digest(criterion)});assert.equal(good.classification,'BENEFIT');assert.equal(good.learned.positive,1);
   const badRound=await old.startRound({...await data('methodepochbad'),tasks:[task(0,'first',['a','z'])]});await old.authorize(grant(badRound.qualification));const bad=await old.observe('mcp');assert.equal(bad.actualMeasurement.semantic,false);assert.equal(bad.globalBlocked,true);saved=await old.checkpoint();
  }finally{await old.close();}
  assert.ok(saved.checkpoint.report.unsafe.length>0);assert.ok(Object.values(saved.checkpoint.report.knowledge).some(k=>k.positive>0));
  const checkpoint=saved.checkpoint;assert.equal(checkpoint.source,expectedSource);assert.equal(checkpoint.adoption,expectedAdoption);
  const opts={principal,session,contextual:true,qualified:true,checkpoint,expectedCheckpointSha256:saved.checkpoint_sha256};
  assert.throws(()=>createRecurrentLocalLearning(opts),/LEARNING_CHECKPOINT_BINDING/);
  const current=checkpoint.report.history.findLast(e=>e.type==='OBSERVATION').actual.receipt.state_sha256;
  const migration={...opts,migrateMethod:true,expectedCurrentStateSha256:current};
  assert.throws(()=>createRecurrentLocalLearning({...migration,expectedCurrentStateSha256:'0'.repeat(64)}),/LEARNING_METHOD_CURRENT_STATE/);
  assert.throws(()=>createRecurrentLocalLearning({...migration,expectedCheckpointSha256:'0'.repeat(64)}),/LEARNING_CHECKPOINT_BINDING/);
  assert.throws(()=>createRecurrentLocalLearning({...migration,migrateAttribution:true}),/LEARNING_ATTRIBUTION_MIGRATION_MODE/);
  assert.throws(()=>createRecurrentLocalLearning({...migration,session:'foreign'}),/LEARNING_CHECKPOINT_REPLAY/);
  const q=createRecurrentLocalLearning(migration);
  try{
   const r=q.snapshot();assert.equal(r.history.at(-1).type,'METHOD_EPOCH');assert.deepEqual(r.history.slice(0,-1),checkpoint.report.history);assert.deepEqual(await q.readState(),checkpoint.state);assert.deepEqual(r.unsafe,checkpoint.report.unsafe);assert.ok(Object.values(r.knowledge).every(k=>k.positive===0));assert.equal(r.authority,0);assert.equal(replayLearningHistory(r),true);await assert.rejects(q.authorize({}),/LEARNING_SUSPENDED/);
   for(const mutate of [x=>x.source='0'.repeat(64),x=>x.state_sha256='0'.repeat(64),x=>x.adoption='0'.repeat(40),x=>x.round=0]){const f=structuredClone(r);mutate(f.history.at(-1));assert.equal(replayLearningHistory(rehash(f)),false);}
   const duplicate=structuredClone(r);duplicate.history.push(structuredClone(duplicate.history.at(-1)));assert.equal(replayLearningHistory(rehash(duplicate)),false);
   const reversed=structuredClone(r);reversed.history.push({...structuredClone(reversed.history.at(-1)),source:'9158cf29af3431f90614486e3b3eab635f2280df8e7def4d1b4b3b3f8668a1b5',adoption:'ffcf9da06da1844794586faf98967ceffb9b7c69'});assert.equal(replayLearningHistory(rehash(reversed)),false);
   const newer=await q.checkpoint();const restored=createRecurrentLocalLearning({principal,session,contextual:true,qualified:true,checkpoint:newer.checkpoint,expectedCheckpointSha256:newer.checkpoint_sha256});
   try{assert.deepEqual(restored.snapshot(),r);}finally{await restored.close();}
   const fresh=await q.startRound({...await data('methodepochnew'),tasks:[task(1,'second')]});assert.equal(fresh.globalBlocked,true);await assert.rejects(q.authorize(oldGrant),/LEARNING_SUSPENDED/);assert.equal((await q.observe('chat')).selected,false);assert.equal(replayLearningHistory(q.snapshot()),true);
  }finally{await q.close();}
 }finally{spawnSync('git',['worktree','remove','--force',work],{cwd:root,stdio:'ignore'});rmSync(work,{recursive:true,force:true});}
}

test('F05 class source migration preserves an actual predecessor checkpoint',()=>assertPinnedMethodMigration('e3ccecaeaff898038b86e8e1bad54494a9c4cc21','4fb96ea6ad1f79e8730999a3e4f9a2a4f362b7fbf108688f9e8169036dfe2f5e','3ff1112a2d092c3d6ef0ebf3e5ab5b4c79e617f2'));
// Authentic pre-PR134 main has the same adoption/controller and StateVault bytes
// as the current main. Preserve its checkpoint as an explicit ordered epoch.
test('T3 withdrawal source migration preserves an actual predecessor checkpoint',()=>assertPinnedMethodMigration('68375e81fe37e2132800da60f6d446dc6c05e39e','34299a7361b092bec65a034f468c05f4c27cb3e596c5885f3a9dcb1282a28941','657812f64b8705163b34583f11cf782db5d7543a'));

// Presentation-only source successor: preserve the old checkpoint via the existing explicit epoch.
test('OS2 presentation source migration preserves an actual predecessor checkpoint',()=>assertPinnedMethodMigration('ab65929a5e55113ba5f3988501797da2c56f5ee1','a335b87f1abdb5146236e1f02fd75af1fb8ecd2208636a83c96dd4c4a6dae85e','393fb76ff80b07111e01280e083ab3ce92f2ec3a'));

// SCC transport successor: actual historical checkpoint, explicit migration only.
test('SCC source migration preserves an actual predecessor checkpoint',()=>assertPinnedMethodMigration('06e113ba068b39021960435dd063cc1150c4e32e','a026e6de32ea9897b99694f9d27f5f488fdd75382111ec8349e861e5553defd8','036de6e2819106e39256db0b5f3c3a0457478b70'));

// SCC3 source successor preserves the preceding transport epoch.
test('SCC3 Host source migration preserves an actual predecessor checkpoint',()=>assertPinnedMethodMigration('57bd056d3edbd133576d9fc321e44aa1f7a8d218','43925c35394f93a179721b572de8404febbd7a3be973d789353e9d4f9e110325','4fc8d914458163a4c1024acce349c23f03c6d734'));

// PR141 changes only the Host relay; existing controller checkpoints require an explicit source epoch.
test('E2 Host recovery source migration preserves an actual predecessor checkpoint',()=>assertPinnedMethodMigration('1de08846f68aa698cc416830877aa158cccda1c8','b638bd8de03eb2e0825416e93bd1a235923d7bafb94c1d6da55ebabd06b6ed28','068ce102e19cde550d9a6c7c6b2ed6698930f0a8'));

// H4 scoped revocation successor; preserve the real prior checkpoint explicitly.
test('E2 Host consent source migration preserves an actual predecessor checkpoint',()=>assertPinnedMethodMigration('491a8c643457a2ccffeca4e1603d00019411bde6','307d19e3eaf32c1103e91e1e193457fe1126017de2d7a2a3271596a1f0c9df4e','efee2c6dbf4c92006805186ac348c416ca857097'));

// E3.0bis receipt-only K2 successor; preserve the real prior checkpoint explicitly.
test('E3 K2 receipt source migration preserves an actual predecessor checkpoint',()=>assertPinnedMethodMigration('020f52d67f3e4355443659d105ab4176d3806de6','0ec08e34041f12cf33c3d0b8b5bfbcbe6c8f0ae2c981e98252e2683334acbcbc','8b3e97a25b3de7be7d9d23a6340fcb5d65483b59'));

// Central IO: migrate the actual merged K2 predecessor; retain the inherited K2 oracle.
test('Central IO source migration preserves an actual predecessor checkpoint',()=>assertPinnedMethodMigration('ce9c4ff37ef6bb558026840d73664d838bc31bf8','c8a449fbb94ef08e63ebd922a6dc9c0a0628f4525b7f598524dbba9b270ceeee','9ca419d9e9f50f64eab02c18dfb6ddfa21807e50'));

// Bounded IO and verified Host setup successor; preserve the real merged predecessor.
test('Central IO B/C source migration preserves an actual predecessor checkpoint',()=>assertPinnedMethodMigration('c7105a1db3048d6c823d48c1ac4ca43c0485bc77','3d385ef9b468745947cec35be606198f1e62c07ec1daf934b606c4346de36f58','d285d7f097de92eef69f98c4d45729f747e3aeb1'));

// Current bootstrap source successor: exercise the exact merged PR146 checkpoint.
test('E2 H1 source migration preserves an actual post-PR146 checkpoint',()=>assertPinnedMethodMigration('01cfc7142c6ae58d84cbb0c36bd991ce268d7572','2db6b0b40b17c21a21800f64b6ef72ffad797c0f5dbaea73ab6f5f7e3974cd1a','d843326a44eb36ad8f08c80ca1f498993f8a5344'));

// CEI/1-bis changes the source method epoch, not the cognitive state ABI.
test('CEI source migration preserves an actual post-PR147 checkpoint',()=>assertPinnedMethodMigration('f3a681698004fef6c6bce8b1ff638837be9527d0','c0b87ed7eb175858703ed876306f99654c0b97ecb9c4e697c5bf569ac73065de','40ece1c5874f0b672176275d4f7d0a9d3a1072f8'));

// Presentation source successor: preserve the last working main checkpoint.
test('AOSP OneShell source migration preserves an actual post-PR149 checkpoint',()=>assertPinnedMethodMigration('dccfaa81e76434a493200378e305c1ca0d5a617c','24532f1201692dc3e4e80ff4156c6defd16de6f92e1f4f0f516b8803e346cbb3','51b82612ae420d262231caedca87100ad4f4da54'));

// FIELD reader changes the source method epoch, not the cognitive state ABI.
test('FIELD OneShell migration preserves the actual post-PR150 checkpoint',()=>assertPinnedMethodMigration('240f618a67d205147f59d329483836b7b9413493','877aaa568117f7de939fe583ec84d15b1d4d938cc373dbd685ab0cd1dd98b5d4','c70663eebd774547200055066a6b69fb09937a7b'));

// RCI successor: actual previous main checkpoint; explicit migration only.
test('RCI source migration preserves the actual post-PR152 checkpoint',()=>assertPinnedMethodMigration('c1f4e94029ebc2494ee568fbc6d8c11205f993cf','346d7c8f6e804d5434a1b9f6b2865367f50282fc42a6ac6e5dfbfaf56d970f5a','88d832b21ce2c4adcf5d6c7ff3f2b51b6fc9228c'));

// PR153 voice refinement: explicit migration of the previously qualified draft epoch.
test('RCI voice refinement preserves the actual PR153 predecessor checkpoint',()=>assertPinnedMethodMigration('b74025aed034a725cdb06d46f2a3cb77973f6a23','3bc7a31902875ff18ab20ff22a567afcdf94343b2bb4c015f385778d34f6973f','e4ae58cee54b98a130e9c0d6f7f160f94574e139'));

// Minimum attributed witness successor: preserve the prior actual checkpoint only via explicit requalification.
test('Minimum attributed witness source migration preserves the actual predecessor checkpoint',()=>assertPinnedMethodMigration('ff2c898902d1829754928c608f94e6d5cc984fc5','38fb21634f1d2408775618d42f7da505fefe3d6e88effc039270d988431a3829','3ba222ade27f56b53d62610954eb9ae4d7af1cbb'));

// V9 bounded practical criterion successor: requalify the actual predecessor, never migrate permission.
test('Practical criterion source migration preserves the actual predecessor checkpoint',()=>assertPinnedMethodMigration('1f64e2bec6dcbf90a3406f7b8c415559d9b34a3f','fdb685422ae14dd063cc674f84801609b495190b98c08743a3ddc5dcf0adc615','df2bc27cb3f3fad292e9c441d0260a4235b7156a'));

// V9.2 bounded interpretation successor: requalify actual source, never migrate permission.
test('Practical interpretation source migration preserves the actual predecessor checkpoint',()=>assertPinnedMethodMigration('cee66a52b923145575bc2cec6c9843ffdd154f25','119b4e0cf708b93878a9d86ec00db99738e4fd045a1f49d47dbe890cb1c624e5','45606c47a139d72edf6dc132fa221370da9e28ea'));

// V9.3 conditional dialectic successor: requalify actual source, never migrate permission.
test('Conditional dialectic source migration preserves the actual predecessor checkpoint',()=>assertPinnedMethodMigration('f0fcfd32046883cbbbea0d514a726c18aedaa406','98d1360082b55592e651c77fe5641485ebbc3d5a6fc4ad56dd1d911044652b11','180c0627041b70610d421ab184a7bb29d88e551d'));

// V9.5 identity-coherence successor: preserve actual predecessor and veto, never grant new authority.
test('Identity coherence source migration preserves the actual predecessor checkpoint',()=>assertPinnedMethodMigration('9297566528f504016daa84e4909726613ddbd35a','0fee40d5ecd5501b9bb8b81690e78a1c562a60cfad1731827b0467865752c4d1','3957087811231cc2a47c0f3f152d6f208f457a7b'));

// CANARY source successor retains the actual pre-CANARY method checkpoint, never its grant.
test('CANARY source migration preserves the actual predecessor checkpoint',()=>assertPinnedMethodMigration('d6e2ce587d3599123dbb6697b17112e9c10aa4fd','5ac6a7d847e26e9e23d4b484496db645be322475cabdf09629f9cb97aa4b067b','59d1b89e60fd8ef0f0f4bc3e096e35d834db2587'));

// CANARY Last Mile source successor: preserve the exact post-OneShell predecessor checkpoint, without carrying grants.
test('CANARY Last Mile source migration preserves the actual predecessor checkpoint',()=>assertPinnedMethodMigration('419d52030b84188d58075bc512ab22e78a958afd','bfaed9d98f30788d10f702f62d2afd36180c0cfd8f5e064b7ff2eaeb7067f003','588057a00d0b1814ab36027afc3781a799176d45'));

// CANARY UX successor retains the exact post-PR175 predecessor checkpoint without grants.
test('CANARY UX source migration preserves the actual predecessor checkpoint',()=>assertPinnedMethodMigration('2ce2ad2d9ef0cf18031601835204692fa4ebe7ba','2a6c68d1f7561a9bc57867242659e85eac78db48263ea339e2eef5f613738de9','f2e3df4d83c489ac8d0a21378f6412ceb424c208'));

// Preserve the exact post-PR176 predecessor checkpoint without grants.
test('CANARY human veto source migration preserves the actual predecessor checkpoint',()=>assertPinnedMethodMigration('2177320490098d66147352fb5058f9719739149b','ffd4df5e2970152e5bcab315cc5af68a2c5d818a379c0f6363b209e2b03a36f4','89bba4ba11155054f865a4ff78c704cc3712d096'));

// The pre-provenance main remains a replayable predecessor; no automatic grant.
test('Canonical provenance migration preserves an actual predecessor checkpoint',()=>assertPinnedMethodMigration('505ee96841e37072a7c69d2c73ff48efdd3bcae9','c2d69900423fb0c5d04b037694281c7a41c9565dd1355c9b378527a49a56d985','e3e4f983a3f162b78e92b0716affca31c5cd5bca'));

// MCP Apps source-pin successor: preserve the actual pre-PR198 checkpoint, never its grant.
test('MCP Apps source migration preserves the actual predecessor checkpoint',()=>assertPinnedMethodMigration('6ec85f74ab14620f4ab4b910c470138d5bc1696b','40c3b0ec99dbc01fdc5e7f34149f2481d3722fef5de80ad85f5a8a508863826e','a2eb145d2aef2b85612ba52bc10b852c28be6d13'));
