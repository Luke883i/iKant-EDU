// 5.E.4: independent, finite cross-domain qualification of EXISTING owners.
// This is an executable counterexample suite, not a second runtime or learned policy.
import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {cpSync,readFileSync,writeFileSync,mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
import * as core from '../src/core.mjs';

const now='2026-12-03T08:00:00.000Z',before='2026-12-01T08:00:00.000Z',due='2026-12-02T08:00:00.000Z';
const sha=s=>createHash('sha256').update(s).digest('hex');
const env={IKANT_COGNITION_MODE:'COMPLETE',IKANT_COMPOSITION_MODE:'ON',IKANT_DIALOGUE_KNOWLEDGE_MODE:'ON',IKANT_EPISTEMIC_REVISION_MODE:'ON',IKANT_COGNITIVE_UTILITY_MODE:'ON',IKANT_FOCUS_MODE:'OFF'};
async function profile(fn){const old=Object.fromEntries(Object.keys(env).map(k=>[k,process.env[k]]));Object.assign(process.env,env);try{return await fn();}finally{for(const [k,v] of Object.entries(old))if(v===undefined)delete process.env[k];else process.env[k]=v;}}
const ev=(api,s,id,statement,relation='SUPPORT',at=before)=>api.addEvidence(s,{claimId:id,statement,sourceId:id,sourceType:'document',sourceFingerprint:sha(id),observedAt:at,relation}).state;
const status=x=>x.result.integration.epistemic_projection?.status;
const word={DERIVED:'In the stated model a supported derivation exists.',UNKNOWN:'The stated evidence does not determine the conclusion.',CONTESTED:'In the stated model the conclusion is contested.'};
async function turn(api,s,text,opts={}){
 const snapshot=structuredClone(s),x=await api.cognitiveTurn({state:s,text,now,...opts});
 assert.deepEqual(s,snapshot,'immutable input');
 assert.equal(api.verifyLocalTurnReceipt({...x,text}),true,'receipt');
 assert.equal(x.result.provider_executed,false);assert.equal(x.result.receipt.external_truth,'NOT_ATTESTED');
 assert.deepEqual(x.result.permissions,{material_action:false,external_execution:false});
 assert.deepEqual(x.state.claims,s.claims);assert.deepEqual(x.state.episodes,s.episodes);
 return x;
}
function proof(x,expected,sources=[]){
 assert.equal(status(x),expected,'semantic status');assert.ok(x.result.answer.startsWith(word[expected]),'actual answer');
 assert.ok(x.result.answer.includes('No external truth attested.'));
 for(const source of sources)assert.ok(x.result.answer.includes('document:'+source),'actual attributed source '+source);
 if(expected!=='DERIVED')assert.equal(x.result.plan.mode,'VERIFY');
}
// Finite scenarios fixed before runtime. Scientific: alternative causal
// support; normative: explicit relation license and premise order; economic:
// chronological forecast/outcome, not graph reachability. No real-world claims.
const science=[['assay','reagent','sample','control'],['signal','detector','calibration','reference'],['experiment','sensor','standard','replicate']];
const norms=[['permit','rule','schedule'],['contract','clause','annex'],['approval','policy','register']];
const finance=['Il margine aumenta','Il ricavo cresce','Il saldo migliora'];
async function scientific(api,terms){
 const [a,b,z,c]=terms,model='science',q=`In transitive model ${model}, does ${a} depend on ${z}?`;
 let s=api.initialState();for(const [id,statement] of [['s1',`${a} depends on ${b}`],['s2',`${b} depends on ${z}`],['s3',`${a} depends on ${c}`],['s4',`${c} depends on ${z}`],['foreign',`${a} depends on ${z}`]])s=ev(api,s,id,`In model ${id==='foreign'?'foreign':model}, ${statement}.`);
 const original=await turn(api,s,q);proof(original,'DERIVED',['s1','s2']);
 const one=api.retractSourceFamily(s,{sourceFingerprint:sha('s1')}).state;
 const residual=await turn(api,one,q);proof(residual,'DERIVED',['s3','s4']);assert.ok(!residual.result.answer.includes('document:s1'));
 const two=api.retractSourceFamily(one,{sourceFingerprint:sha('s3')}).state;
 proof(await turn(api,two,q),'UNKNOWN'); // foreign evidence must not rescue the result
 const neg=ev(api,s,'contrary',`In model ${model}, ${a} does not depend on ${z}.`);proof(await turn(api,neg,q),'CONTESTED',['contrary']);
 assert.notEqual(original.result.answer,residual.result.answer);
 return 4;
}
async function normative(api,terms){
 const [a,b,z]=terms,model='normative',plain=`In transitive model ${model}, does ${a} depend on ${z}?`,licensed=plain.replace(`${model},`,`${model} with constraints,`);
 let s=ev(api,api.initialState(),'n1',`In model ${model}, ${a} depends on ${b}.`);s=ev(api,s,'n2',`In model ${model}, ${b} constrains ${z}.`);
 proof(await turn(api,s,plain),'UNKNOWN');proof(await turn(api,s,licensed),'DERIVED',['n1','n2']);
 let wrong=ev(api,api.initialState(),'n3',`In model ${model}, ${a} constrains ${b}.`);wrong=ev(api,wrong,'n4',`In model ${model}, ${b} depends on ${z}.`);
 proof(await turn(api,wrong,licensed),'UNKNOWN');
 const denied=ev(api,s,'n5',`In model ${model}, ${b} does not constrain ${z}.`);proof(await turn(api,denied,licensed),'CONTESTED',['n5']);
 return 4;
}
async function economic(api,claim){
 let s=api.addEvidence(api.initialState(),{claimId:'economic',statement:claim,sourceId:'forecast',sourceType:'document',sourceBody:'Attributed forecast: '+claim,observedAt:before}).state;
 s=api.precommitClaimForecast(s,{forecastId:'f1',claimId:'economic',committedAt:before,resolveAfter:due}).state;
 assert.throws(()=>api.reconcileClaimOutcome(s,{forecastId:'f1',claimId:'economic',observed:'NO',observedAt:before,receivedAt:before,sourceId:'premature',sourceBody:'Premature outcome'}));
 s=api.reconcileClaimOutcome(s,{forecastId:'f1',claimId:'economic',observed:'NO',observedAt:now,receivedAt:now,sourceId:'outcome',sourceBody:'Attributed disagreement: '+claim}).state;
 const delta=api.deriveCognitiveDelta(s,{forecastId:'f1'}),treated=api.applyCognitiveDelta(s,{delta}).state;
 const baseline=await turn(api,treated,claim,{ablateCognitiveDelta:true}),actual=await turn(api,treated,claim);
 assert.equal(baseline.result.plan.mode,'ANSWER','ablated control');assert.equal(actual.result.plan.mode,'VERIFY','observed discrepancy must change the later choice');
 assert.notEqual(actual.result.answer,baseline.result.answer);assert.match(actual.result.answer,/fonte verificabile|riscontro|verificare/i);
 const unrelated='Spiegami la differenza tra memoria e identita software';
 const foreign=await turn(api,treated,unrelated),control=await turn(api,treated,unrelated,{ablateCognitiveDelta:true});
 assert.equal(foreign.result.answer,control.result.answer,'foreign context must not inherit revision');
 const reverted=api.revertCognitiveDelta(treated,{deltaId:delta.id}).state;
 assert.equal((await turn(api,reverted,claim)).result.answer,baseline.result.answer,'reversible');
 return 5;
}
test('Interdomain transfer: predeclared semantic operators, actual answers and negative controls',()=>profile(async()=>{
 let observations=0;for(const x of science)observations+=await scientific(core,x);for(const x of norms)observations+=await normative(core,x);for(const x of finance)observations+=await economic(core,x);
 assert.equal(observations,39);console.log('INTERDOMAIN bounded obligations 39/39; 3 operators, 9 scenarios; no independent utility or adaptive admission');
}));
test('Interdomain transfer: typed counterfactual is bounded, reversible and disabled by OFF',()=>profile(async()=>{
 const s=ev(core,ev(core,core.initialState(),'n1','In model normative, permit depends on rule.'),'n2','In model normative, rule constrains schedule.');
 const q='In transitive model normative with constraints, does permit depend on schedule?';
 proof(await turn(core,s,q),'DERIVED',['n1','n2']);
 const x=await turn(core,s,q+' Without source family '+sha('n1')+'.');
 assert.equal(x.result.integration.epistemic_projection?.counterfactual_revision?.outcome,'UNKNOWN');
 assert.match(x.result.answer,/No source was actually revoked/);
 const old=process.env.IKANT_EPISTEMIC_REVISION_MODE;process.env.IKANT_EPISTEMIC_REVISION_MODE='OFF';
 try{assert.equal((await turn(core,s,q+' Without source family '+sha('n1')+'.')).result.integration.epistemic_projection?.counterfactual_revision,undefined);}finally{process.env.IKANT_EPISTEMIC_REVISION_MODE=old;}
}));
// A genuine causal transfer of an existing learned strategy: train only in
// one field, then vary topic and surface vocabulary in unseen fields. This
// qualifies the finite concept gate, not unrestricted semantic transfer.
const transfers=[
 ['Explain the budget estimate.','COST',['Explain the cost of a scientific assay.','Explain the price of regulatory compliance.'],'Explain the evidence for the assay.'],
 ['Explain the evidence for the assay.','EVIDENCE',['Explain the proof for the permit.','Explain the evidence for the forecast.'],'Explain the cost of the permit.']
];
async function learnedTransfer(api,row){
 const [training,concept,targets,unrelated]=row;
 const a=await turn(api,api.initialState(),training),b=await turn(api,a.state,training,{feedback:{turn:a.result.turn,correct:false}}),c=await turn(api,b.state,training,{feedback:{turn:b.result.turn,correct:false}});
 assert.equal(c.state.procedural.context_losses['EXPLAIN:'+concept],2);
 const note=/relevant counterexample before relying on the conclusion/;
 for(const q of targets){
  const actual=await turn(api,c.state,q),baseline=await turn(api,c.state,q,{ablateFaculties:{learning:true}}),fresh=await turn(api,api.initialState(),q);
  assert.equal(actual.result.reflection.recurrent_review,'ATTRIBUTED_CONTEXT_RECHECK','transfer');
  assert.ok(actual.result.reflection.operations.includes('COUNTEREXAMPLE'));assert.match(actual.result.answer,note);
  for(const x of [baseline,fresh]){assert.equal(x.result.reflection.recurrent_review,undefined);assert.doesNotMatch(x.result.answer,note);}
  assert.notEqual(actual.result.answer,baseline.result.answer);
 }
 const no=await turn(api,c.state,unrelated);assert.equal(no.result.reflection.recurrent_review,undefined,'mismatched concept');assert.doesNotMatch(no.result.answer,note);
 const unknown=await turn(api,c.state,'Explain the permit rule.');assert.equal(unknown.result.reflection.recurrent_review,undefined,'unknown concept');assert.doesNotMatch(unknown.result.answer,note);
 return 2;
}
test('Interdomain transfer: prior attributed errors change actual later answers in other domains, only under the shared concept',()=>profile(async()=>{
 let gained=0;for(const row of transfers)gained+=await learnedTransfer(core,row);assert.equal(gained,4);
 console.log('INTERDOMAIN learned reflection 4/4 paired transfers; 2 concept-mismatch refusals; finite vocabulary only');
}));
const lesions=[
 ['foreign scope',"if(!prefix||prefix[1].toLowerCase()!==model)continue;","if(!prefix)continue;",api=>scientific(api,science[0]),/actual attributed source s1/],
 ['relation license',"!license.has(e.relation)","false",api=>normative(api,norms[0]),/semantic status/],
 ['first premise',"!path.length?e.relation!=='DEPENDS_ON'", "!path.length?false",api=>normative(api,norms[0]),/semantic status/],
 ['learning scope',"if(!active||!frame?.faculties?.procedural?.caution||!matching||r.operations.length>=3||","if(!active||!frame?.faculties?.procedural?.caution||r.operations.length>=3||",api=>learnedTransfer(api,transfers[0]),/unknown concept/],
 ['delta scope',"return c&&relevant.length===1&&relevant[0].id===c.id;","return !!c;",api=>economic(api,finance[0]),/foreign context must not inherit revision/]
];
test('Interdomain transfer: physical source lesions fail semantic oracles; neutral control passes',()=>profile(async()=>{
 const source=new URL('../src/core.mjs',import.meta.url),original=readFileSync(source,'utf8'),root=mkdtempSync(join(tmpdir(),'ikant-interdomain-'));
 try{
  cpSync(new URL('../src/',import.meta.url),join(root,'src'),{recursive:true});cpSync(new URL('../ontology.json',import.meta.url),join(root,'ontology.json'));
  for(const [i,[id,from,to,witness,expectedFailure]] of lesions.entries()){
   assert.equal(original.split(from).length,2,id);await witness(core);
   const path=join(root,'src','core-'+i+'.mjs');writeFileSync(path,original.replace(from,to));const api=await import(pathToFileURL(path).href);
   await assert.rejects(()=>witness(api),e=>e.code==='ERR_ASSERTION'&&expectedFailure.test(e.message),id+' survived or wrong failure');
  }
  const neutral=join(root,'src','neutral.mjs');writeFileSync(neutral,original.replace('const key=e=>JSON.stringify([e.a,e.b,e.relation]);','const key = e => JSON.stringify([e.a,e.b,e.relation]);'));
  const api=await import(pathToFileURL(neutral).href);for(const [,,,witness] of lesions)await witness(api);
 }finally{rmSync(root,{recursive:true,force:true});}
 assert.equal(readFileSync(source,'utf8'),original);console.log('INTERDOMAIN physical lesions 5/5, neutral retained, source restored');
}));

test('Interdomain transfer: same learned strategy, actual Session Chat and MCP receipt parity and retry',async t=>{
 t.mock.timers.enable({apis:['Date'],now:new Date(now)});
 await profile(async()=>{
  const {createSessionChatRuntime}=await import('../src/session-chat.mjs'),{createMcpRuntime}=await import('../src/server.mjs'),{StateVault}=await import('../src/store.mjs');
  const v=new StateVault({dbPath:':memory:'}),w=new StateVault({dbPath:':memory:'});
  const h=createSessionChatRuntime({vault:v,principal:'local',allowDurable:true,allowAdvanced:true,allowFeedback:true}),m=createMcpRuntime({vault:w,principal:'local',allowPersistentWrites:true,allowFeedback:true});
  let id=0;
  async function both(args){const a=await (args.feedback?h.advancedTurn(args):h.turn(args));const rpc=await m.handle({jsonrpc:'2.0',id:++id,method:'tools/call',params:{name:'ikant_turn',arguments:args}});assert.ok(!rpc.error,JSON.stringify(rpc.error));const b=rpc.result.structuredContent;assert.equal(a.answer,b.answer);assert.deepEqual(a.receipt,b.receipt);assert.equal(a.oneshell.slots.A,a.answer);assert.equal(b.oneshell.slots.A,b.answer);assert.deepEqual(v.load('local',args.session),w.load('local',args.session));assert.deepEqual(b.permissions,{material_action:false,external_execution:false});return b;}
  try{
   const session='transfer',text=transfers[0][0];
   await both({text,requestId:'t1',session});await both({text,requestId:'t2',session,feedback:{turn:1,requestId:'t1',correct:false}});await both({text,requestId:'t3',session,feedback:{turn:2,requestId:'t2',correct:false}});
   const args={text:transfers[0][2][0],requestId:'t4',session};
   const x=await both(args);assert.equal(x.reflection.recurrent_review,'ATTRIBUTED_CONTEXT_RECHECK');assert.match(x.answer,/relevant counterexample before relying on the conclusion/);
   const snapshot=structuredClone(v.load('local',session));assert.equal((await h.turn(args)).status,'ALREADY_APPLIED');assert.equal((await m.callTool('ikant_turn',args)).status,'ALREADY_APPLIED');assert.deepEqual(v.load('local',session),snapshot);assert.deepEqual(w.load('local',session),snapshot);
  }finally{v.close();w.close();}
 });
});

// Finite product acceptance corpus from R087: independent DFS oracle, no external truth.
async function boundedReticula(core,deriveGroundedTask){
const cases=[
 ['chain-cut',[['a','b','f'],['b','z','g','T']]],
 ['diamond-independent',[['a','b','f'],['b','z','g','T'],['a','c','h'],['c','z','i','T']]],
 ['diamond-shared-family',[['a','b','f'],['b','z','g','T'],['a','c','f'],['c','z','i','T']]],
 ['irrelevant-removal',[['a','b','g'],['b','z','h','T'],['c','d','f']]],
 ['contested-residual',[['a','b','f'],['b','z','g','T'],['a','c','h'],['c','z','i','T'],['a','c','j','D',false]]],
 ['contested-initial',[['a','b','f'],['b','z','g','T'],['a','b','h','D',false]]],
 ['absent-family',[['a','b','g'],['b','z','h','T']]],
 ['disconnected',[['a','b','f'],['c','z','g','T']]],
 ['cycle-with-exit',[['a','b','f'],['b','z','g','T'],['a','c','h'],['c','d','i','T'],['d','c','j','T'],['d','z','k','T']]],
 ['shared-suffix',[['a','b','f'],['b','z','g','T'],['a','c','h'],['c','b','i','T']]],
 ['shared-prefix',[['a','b','f'],['b','c','g','T'],['c','z','h','T'],['b','d','i','T'],['d','z','j','T']]],
 ['shorter-direct',[['a','z','f'],['a','b','g'],['b','z','h','T']]],
 ['reverse-edge',[['a','b','f'],['z','b','g','T']]],
 ['foreign-model',[['a','b','f'],['b','z','g','T'],['a','z','h','D',true,'foreign']]],
 ['first-relation-license',[['a','b','f','T'],['b','z','g'],['a','c','h'],['c','z','i','T']]],
 ['direct-denial',[['a','b','f'],['b','z','g','T'],['a','z','h','D',false]]],
 ['opposition-removed',[['a','b','g'],['b','z','h','T'],['a','c','i'],['c','z','j','T'],['a','c','f','D',false]]],
 ['deep-fork',[['a','b','f'],['b','c','g','T'],['c','z','h','T'],['a','d','i'],['d','e','j','T'],['e','v','k','T'],['v','z','l','T']]],
 ['two-families-same-premise',[['a','b','f'],['a','b','h'],['b','z','g','T']]],
 ['no-residual-licensed-path',[['a','b','f'],['b','z','g','T'],['a','c','h','T'],['c','z','i']]]
];
const profiles=[['plain-en','en','D',false],['plain-it','it','D',false],['constraints-en','en','C',false],['parts-en','en','P',false],['multiword-en','en','D',true]];
// Independent exhaustive simple-path oracle (not the native BFS). No source
// code or output from the product enters the reference calculation.
function reference(edges,from,to,license){
 const active=edges.filter(e=>e.scope==='local');const neg=new Set(active.filter(e=>!e.sign).map(e=>[e.a,e.b,e.type].join('|')));
 const positive=active.filter(e=>e.sign);const paths=[];
 function dfs(at,visited,path){if(at===to){paths.push(path);return;}for(const e of positive){if(e.a!==at||visited.has(e.b)||(!path.length?e.type!=='D':!license.includes(e.type)))continue;dfs(e.b,new Set([...visited,e.b]),[...path,e]);}}
 dfs(from,new Set([from]),[]);
 if(!paths.length)return 'UNKNOWN';
 const denied=neg.has([from,to,'D'].join('|'));return !denied&&paths.some(p=>p.every(e=>!neg.has([e.a,e.b,e.type].join('|'))))?'DERIVED':'CONTESTED';
}
const verbs={D:['depends on','does not depend on'],C:['constrains','does not constrain'],P:['is part of','is not part of']};
const rows=[];for(const [name,raw] of cases)for(const [profile,lang,typed,multi] of profiles){
 const id=name+'-'+profile, model='lab'+rows.length, entity=x=>multi?'node '+x:x;
 const edges=raw.map(([a,b,f,t='D',sign=true,scope='local'])=>({a:entity(a),b:entity(b),family:f,type:t==='T'?typed:t,sign,scope}));
 const from=entity('a'),to=entity('z'),license=typed==='D'?['D']:['D',typed];
 const before=reference(edges,from,to,license),after=before==='DERIVED'&&edges.some(e=>e.scope==='local'&&e.family==='f')?reference(edges.filter(e=>e.family!=='f'),from,to,license):'NOT_QUALIFIABLE';
 let state=core.initialState();for(const [i,e] of edges.entries()){
  const statement=`In model ${e.scope==='local'?model:'other'}, ${e.a} ${verbs[e.type][e.sign?0:1]} ${e.b}.`;
  state=core.addEvidence(state,{claimId:'c'+i,statement,sourceId:'s'+i,sourceType:'user',sourceFingerprint:sha(model+':'+e.family),observedAt:now}).state;
 }
 const query=lang==='it'?`Nel modello transitivo ${model}, ${from} dipende da ${to}?`:`In transitive model ${model}${typed==='C'?' with constraints':typed==='P'?' with parts':''}, does ${from} depend on ${to}?`;
 const text=query+(lang==='it'?' Senza la famiglia fonte ':' Without source family ')+sha(model+':f')+'.';
 const preserved=JSON.stringify(state);let grounded;try{const g=deriveGroundedTask({text,requestId:'r'+rows.length,language:lang,proofRequired:false,maxAnswerBytes:8192},state,now);grounded={status:'ACCEPTED',expected:g.task.expected,match:g.task.expected.status===before&&g.task.expected.outcome===after};}catch(e){grounded={status:'REFUSED',reason:e.message};}
 const start=performance.now();const cpu=process.cpuUsage();
 let x;try{x=await core.cognitiveTurn({state,text,now,provider:null});}catch(e){rows.push({id,profile,edges,expected:{before,after},grounded,error:e.message,pass:false});continue;}
 const elapsed=performance.now()-start,usage=process.cpuUsage(cpu),p=x.result.integration.epistemic_projection,r=p?.counterfactual_revision;
 const keys=['claims','episodes','revokedSourceFingerprints','revokedSourceAliases','forecasts','cognitiveDeltas','tasks','k2CommandKeys'];
 const invariant={inputUnchanged:JSON.stringify(state)===preserved,durableUnchanged:keys.every(k=>JSON.stringify(state[k])===JSON.stringify(x.state[k])),turnOnce:x.state.seq===state.seq+1,receipt:core.verifyLocalTurnReceipt({...x,text}),noAuthority:x.result.permissions.material_action===false&&x.result.permissions.external_execution===false&&x.result.provider_executed===false&&x.result.receipt.external_truth==='NOT_ATTESTED',noRealRevocation:x.result.answer.includes(lang==='it'?'Nessuna fonte e stata realmente revocata.':'No source was actually revoked.')};
 const match=p?.status===before&&r?.outcome===after&&r?.family_sha256===sha(model+':f');
 rows.push({id,profile,edges,query:text,expected:{before,after},observed:{before:p?.status??null,after:r?.outcome??null,answer:x.result.answer,receipt:x.result.receipt},grounded,invariant,wallMs:elapsed,cpuMs:(usage.user+usage.system)/1000,bytes:Buffer.byteLength(x.result.answer),pass:match&&Object.values(invariant).every(Boolean)});
}

 assert.equal(rows.length,100);for(const r of rows){assert.equal(r.pass,true,r.id);const negative=r.edges.some(e=>!e.sign);assert.equal(r.grounded.status==='REFUSED',negative,r.id);if(!negative)assert.equal(r.grounded.match,true,r.id);}
 return rows;
}
test('Operational baseline: 100 typed reticula, actual answers, independent ground and invariants',()=>profile(async()=>{
 const {deriveGroundedTask}=await import('../scripts/adaptive-recurrent-learning.mjs');const rows=await boundedReticula(core,deriveGroundedTask);assert.equal(rows.filter(r=>r.grounded.match===true).length,80);
}));
