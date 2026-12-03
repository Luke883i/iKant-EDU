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
function fixture(model,edges,outcome,path=null,stratum='knowledge',it=false){
 let state=initialState(principal,session);const f=sha(model+':f');
 for(const [i,[a,b,family]] of edges.entries())state=addEvidence(state,{claimId:'c'+i,statement:'In model '+model+', '+a+' depends on '+b+'.',sourceId:'s'+i,sourceFingerprint:sha(model+':'+family),observedAt:now},principal,session).state;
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
function seed(){let state=initialState(principal,session);for(let n=0;n<8;n++)for(const [i,[a,b,f]] of targetEdges.entries()){const model='target'+n;state=addEvidence(state,{claimId:'t'+n+'c'+i,statement:'In model '+model+', '+a+' depends on '+b+'.',sourceId:'s'+n+'x'+i,sourceFingerprint:sha(model+':'+f),observedAt:now},principal,session).state;}return state;}
function task(n,id,path=['a','w','z'],maxAnswerBytes=8192,it=false){const f=fixture('target'+n,targetEdges,'DERIVED',path,'knowledge',it);return {text:f.text,requestId:id,language:f.language,expected:f.expected,maxAnswerBytes};}
const grant=(q,extra={})=>({ack:'LOCAL_OPERATOR_ADOPT_QUALIFIED_STRATEGY',scope:q.scope,qualification_sha256:q.qualification_sha256,ttlMs:600000,maxTurns:8,...extra});
function host(state=seed()){return createRecurrentLocalLearning({principal,session,state});}
const rehash=r=>{let tail='0'.repeat(64);for(const event of r.history){delete event.digest;event.previous=tail;tail=digest(event);event.digest=tail;}r.tail=tail;return r;};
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
 ['forget',"round++;current={runtime,profile,...frozen,planned,key,index:0};","knowledge.clear();round++;current={runtime,profile,...frozen,planned,key,index:0};",recurrent],
 ['veto',"&&knowledge.get(current.key)?.status!=='SUSPENDED'",'',recurrent],
 ['revoke',"if(next.status==='SUSPENDED')await c.runtime.revoke();","if(false)await c.runtime.revoke();",recurrent],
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
 const attacks=[['collapse','ruleKey?sha([ruleKey,context]):null','ruleKey','learning distinguishes'],['semantic-veto','if(contextual&&!bm.semantic)unsafe.add(c.ruleKey);','if(false)unsafe.add(c.ruleKey);','semantic failure'],['cross-context-veto',"&&learned.status!=='SUSPENDED'&&!unsafe.has(ruleKey)","&&learned.status!=='SUSPENDED'",'semantic failure'],['checkpoint-digest','&&sha(checkpoint)===expectedCheckpointSha256','&&true','checkpoint survives'],['checkpoint-scope',"&&report.scope===principal+':'+session",'&&true','checkpoint survives'],['checkpoint-memory','knowledge.set(key,structuredClone(value));','void value;','checkpoint survives'],['checkpoint-chain','&&checkpointBound(report,checkpoint.state)','&&true','checkpoint survives']];
 const run=(pattern,file)=>{const env={...process.env};delete env.NODE_TEST_CONTEXT;delete env.IKANT_LEARNING_TEST_MODULE;if(file)env.IKANT_LEARNING_TEST_MODULE=pathToFileURL(file).href;return spawnSync(process.execPath,['--test','--test-name-pattern=Contextual '+pattern,fileURLToPath(import.meta.url)],{env,encoding:'utf8',timeout:60000});};
 for(const pattern of ['learning distinguishes','semantic failure','checkpoint survives']){const green=run(pattern);assert.equal(green.status,0,green.stdout+green.stderr);}
 for(const [id,from,to,pattern] of [...attacks,['equivalent','state.seq===last.actual.receipt.seq','last.actual.receipt.seq===state.seq','checkpoint survives']]){assert.equal(original.split(from).length,2,id);const p=join(root,'scripts/.context-'+process.pid+'-'+id+'.mjs');try{writeFileSync(p,original.replace(from,()=>to),{flag:'wx'});execFileSync(process.execPath,['--check',p]);const red=run(pattern,p);if(id==='equivalent')assert.equal(red.status,0,red.stdout+red.stderr);else assert.ok(!red.error&&red.status===1&&red.stdout.includes('AssertionError')&&/# fail [1-9]/.test(red.stdout),'SURVIVOR '+id+' '+red.stdout+red.stderr);console.log('CONTEXT_PHYSICAL '+id+' '+(id==='equivalent'?'PRESERVED':'KILLED'));}finally{unlinkSync(p);}}
 for(const pattern of ['learning distinguishes','semantic failure','checkpoint survives'])assert.equal(run(pattern).status,0,'restoration '+pattern);assert.equal(readFileSync(source,'utf8'),original);
});
