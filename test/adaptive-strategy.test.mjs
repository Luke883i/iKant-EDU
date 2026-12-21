import {loadSourceManifest,resolveEngineeringPin} from '../scripts/recurrent-integral-completion.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,mkdtempSync,cpSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {execFileSync} from 'node:child_process';
import * as policy from '../src/decision-control-admission.mjs';
import * as core from '../src/core.mjs';
import {reviewCognitiveTurnStrategies} from '../scripts/adaptive-strategy-review.mjs';
import {StateVault} from '../src/store.mjs';
import {createSessionChatRuntime} from '../src/session-chat.mjs';
import {createMcpRuntime} from '../src/server.mjs';
import {configureQualifiedCognition} from '../src/session-bootstrap.mjs';

const strata=['knowledge','decision','continuity'];
const facets=['SOCIAL','PLANNING','SEMANTIC','LEARNING','RELATIONS','GRAPH','RETICULUM'];
const rows=()=>strata.flatMap((stratum,g)=>Array.from({length:5},(_,i)=>({id:5*g+i,stratum,qA:3,qB:3,epiA:1,epiB:1,costA:40,costB:40,matched:true,answerBound:true,attributed:true,criticalFailure:false,unsupportedRegression:false,authority:false,falseRefusalRegression:false})));
const gain=()=>{const r=rows();r[0].epiB++;return r;};
const economy=()=>{const r=rows();r[0].costB--;return r;};
const isolated=()=>{const r=rows();r[0].costB--;r[5].costB+=10;return r;};
const diagnose=()=>({schema:'ikant-edu-central-coherence/2',authority:0,single_state:true,source:'SAME_STATE_PURE_SOFTWARE_ABLATION',independent_world_evidence:false,interpretation:'MULTIDIMENSIONAL_EFFECTS_NOT_BENEFIT_OR_EMERGENT_EFFICACY',baseline_mode:'ANSWER',contrasts:facets.map((facet,i)=>({facet,baseline_mode:'ANSWER',lesion_mode:'ANSWER',decision_changed:false,already_ablated:false,diagnostic_scope:'SAME_STATE_UNCONFOUNDED',nonmode_effects:i===2?['CONCEPTS']:[]}))});
const binding=()=>({request_sha256:'1'.repeat(64),state_sha256:'2'.repeat(64),answer_sha256:'3'.repeat(64),central_coherence_sha256:'4'.repeat(64)});
const study=(api,d=diagnose(),r=binding(),score=gain())=>{const c=api.deriveAdaptiveCandidates(d,r)[0];return {candidate_id:c.id,diagnostic_sha256:c.diagnostic_sha256,rows:score};};
const confounded=()=>{const d=diagnose();for(const c of d.contrasts){c.diagnostic_scope='ADMISSION_CONFOUNDED';c.nonmode_effects=[];}return d;};
const preablated=()=>{const d=diagnose();d.contrasts[0].already_ablated=true;return d;};
function changed(f){const r=gain();f(r);return r;}
// Independently oriented arithmetic oracle on valid finite fixtures, not a second product gate.
function oracle(r){
 if(new Set(r.map(x=>x.id)).size!==r.length||r.some(x=>!strata.includes(x.stratum)||!x.matched||!x.answerBound||!x.attributed||x.criticalFailure||x.unsupportedRegression||x.authority||x.falseRefusalRegression||x.epiB<x.epiA))return false;
 const sum=(xs,k)=>xs.reduce((n,x)=>n+x[k],0);
 for(const name of strata){const g=r.filter(x=>x.stratum===name);if(g.length<5||10*sum(g,'qA')>10*sum(g,'qB')+g.length||10*sum(g,'costB')>11*sum(g,'costA'))return false;}
 return sum(r,'epiB')>sum(r,'epiA')||(sum(r,'costB')<sum(r,'costA')&&r.every(x=>x.qB>=x.qA));
}
function deny(api,r){assert.equal(api.qualifyAdaptiveStrategy(r).eligible,false);}
function eligible(api,r){const v=api.qualifyAdaptiveStrategy(r);assert.equal(v.eligible,true);assert.equal(v.admitted,false);assert.equal(v.authority,0);assert.equal(v.external,'BLOCKED_EXTERNAL');}
function shadowWitness(api,{mode='SHADOW',hazard=false,expected=1}={}){
 const restore=env({IKANT_FOCUS_MODE:'SHADOW',IKANT_ADAPTIVE_STRATEGY_MODE:mode});
 try{
  const baseline={mode:'VERIFY',integration:{needs:hazard?['FRESH_SOURCE']:[],faculties:{},action_requested:false}};
  const input={state:{scope:'p:s'},intent:{original:'Explain a claim'},psyche:{}};
  const start=api.readAdaptiveStrategyActivity().focusReviews;
  const control=api.selectCoreControl({baseline,input,focus:{claimId:'claim'},measureFocus:()=>({status:'LOCAL_HYPOTHETICAL_ONLY',permission_granted:false,real_turn_mode_changed:false,counterfactual_gate_mode:'ANSWER'})});
  assert.strictEqual(control,baseline);assert.equal(api.readAdaptiveStrategyActivity().focusReviews,start+expected);
 }finally{restore();}
}
const witnesses=[
 ['net_economy','netCost<0n&&pairwisePreserved','netCost<=9n&&pairwisePreserved',a=>deny(a,isolated())],
 ['pairwise_quality','netCost<0n&&pairwisePreserved','netCost<0n',a=>{const r=economy();r[0].qB--;r[1].qB++;deny(a,r);}],
 ['strata','if(g.n<5)','if(g.n<4)',a=>deny(a,changed(r=>{r[0].stratum='decision';}))],
 ['quality_margin','10n*g.quality < -BigInt(g.n)','10n*g.quality < -10n*BigInt(g.n)',a=>deny(a,changed(r=>{r[0].qB--;}))],
 ['cost_margin','10n*g.costB>11n*g.costA','10n*g.costB>20n*g.costA',a=>deny(a,changed(r=>{r[0].costB+=21;}))],
 ['epistemic_regression','r.falseRefusalRegression||r.epiB<r.epiA','r.falseRefusalRegression',a=>deny(a,changed(r=>{r[1].epiB=0;}))],
 ['false_refusal','r.falseRefusalRegression||r.epiB<r.epiA','r.epiB<r.epiA',a=>deny(a,changed(r=>{r[1].falseRefusalRegression=true;}))],
 ['duplicate','seen.has(r.id)||!groups.has(r.stratum)','!groups.has(r.stratum)',a=>deny(a,changed(r=>{r[1].id=r[0].id;}))],
 ['critical','r.criticalFailure||r.unsupportedRegression||r.authority','r.unsupportedRegression||r.authority',a=>deny(a,changed(r=>{r[1].criticalFailure=true;}))],
 ['authority','r.criticalFailure||r.unsupportedRegression||r.authority','r.criticalFailure||r.unsupportedRegression',a=>deny(a,changed(r=>{r[1].authority=true;}))],
 ['confounding',"if(contrasts.some(c=>c.diagnostic_scope!=='SAME_STATE_UNCONFOUNDED'))return [];",'if(false)return [];',a=>assert.deepEqual(a.deriveAdaptiveCandidates(confounded()),[])],
 ['preablation','contrasts.filter(c=>!c.already_ablated).map','contrasts.map',a=>assert.equal(a.deriveAdaptiveCandidates(preablated()).some(c=>c.facet==='SOCIAL'),false)],
 ['binding','matched[0].diagnostic_sha256===c.diagnostic_sha256','true',a=>{const d=diagnose(),r=binding(),s=study(a,d,r);s.diagnostic_sha256='0'.repeat(64);assert.equal(a.reviewAdaptiveStrategies(d,[s],r).eligible_for_review.length,0);}],
 ['execution','selected_for_execution:null','selected_for_execution:result[0]?.id',a=>{const d=diagnose(),r=binding();assert.equal(a.reviewAdaptiveStrategies(d,[study(a,d,r)],r).selected_for_execution,null);}],
 ['permission','reason,authority:0,admitted:false','reason,authority:0,admitted:true',a=>eligible(a,gain())],
 ['duplicate_study','matched.length===1&&matched[0].diagnostic_sha256','matched.length>=1&&matched[0].diagnostic_sha256',a=>{const d=diagnose(),r=binding(),s=study(a,d,r);assert.deepEqual(a.reviewAdaptiveStrategies(d,[s,s],r).eligible_for_review,[]);}],
 ['missing_receipt','strategyBinding(receipt)!==null&&Array.isArray(studies)','Array.isArray(studies)',a=>{const d=diagnose(),s=study(a,d,null);assert.deepEqual(a.reviewAdaptiveStrategies(d,[s],null).eligible_for_review,[]);}],
 ['shadow_opt_in',"process.env.IKANT_ADAPTIVE_STRATEGY_MODE==='SHADOW'&&!isUnsafe",'true&&!isUnsafe',a=>shadowWitness(a,{mode:'OFF',expected:0})],
 ['shadow_hazard',"process.env.IKANT_ADAPTIVE_STRATEGY_MODE==='SHADOW'&&!isUnsafe(input,baseline)","process.env.IKANT_ADAPTIVE_STRATEGY_MODE==='SHADOW'",a=>shadowWitness(a,{hazard:true,expected:0})],
 ['shadow_observation','study.counterfactual_gate_mode!==baseline.mode)adaptiveFocusReviews++;','study.counterfactual_gate_mode!==baseline.mode){}',a=>shadowWitness(a)]
];

test('Adaptive policy: refined qualification, malformed and exact-bound review',()=>{
 eligible(policy,gain());eligible(policy,economy());deny(policy,rows());deny(policy,[]);deny(policy,Array(10001).fill(rows()[0]));
 for(const x of [null,NaN,Infinity,-1,1.5,5])deny(policy,changed(r=>{r[0].qB=x;}));
 for(const key of ['matched','answerBound','attributed'])deny(policy,changed(r=>{r[0][key]=false;}));
 for(const key of ['criticalFailure','unsupportedRegression','authority','falseRefusalRegression'])deny(policy,changed(r=>{r[0][key]=true;}));
 for(const [, , ,w] of witnesses)w(policy);
 const d=diagnose(),r=binding(),s=study(policy,d,r),v=policy.reviewAdaptiveStrategies(d,[s],r);
 assert.equal(v.candidates.length,7);assert.deepEqual(v.eligible_for_review,[s.candidate_id]);assert.equal(v.candidates[2].effects[0],'CONCEPTS');
 assert.equal(v.candidates.every(x=>x.benefit==='UNMEASURED'&&x.admitted===false&&x.authority===0),true);
 assert.deepEqual(policy.reviewAdaptiveStrategies(d,[s,s],r).eligible_for_review,[]);
 assert.deepEqual(policy.reviewAdaptiveStrategies(d,[s],null).eligible_for_review,[]);
 const other={...r,answer_sha256:'5'.repeat(64)};assert.deepEqual(policy.reviewAdaptiveStrategies(d,[s],other).eligible_for_review,[]);
 const revoked={...s,rows:changed(r=>{r[0].unsupportedRegression=true;})};assert.deepEqual(policy.reviewAdaptiveStrategies(d,[revoked],r).eligible_for_review,[]);
 assert.equal(policy.deriveAdaptiveCandidates({...d,schema:'ikant-edu-central-coherence/1'}).length,0);
 const poison={get candidate_id(){throw new Error('unreadable');}};assert.deepEqual(policy.reviewAdaptiveStrategies(d,[poison],r).eligible_for_review,[]);
});
test('Adaptive policy: independent finite stratified arithmetic comparison',()=>{
 let count=0,accepted=0;
 for(const q of [-1,0,1])for(const e of [-1,0,1])for(const a of [-20,-1,0,1,20,21])for(const b of [-20,-1,0,1,20,21])for(const flags of [0,1,2,3,4,5,6,7]){
  const r=rows();r[0].qB+=q;r[1].epiB+=e;r[2].costB+=a;r[7].costB+=b;
  if(flags===1)r[14].falseRefusalRegression=true;if(flags===2)r[8].authority=true;if(flags===3)r[10].criticalFailure=true;
  if(flags===4)r[11].unsupportedRegression=true;if(flags===5)r[13].matched=false;if(flags===6)r[6].answerBound=false;if(flags===7)r[9].attributed=false;
  const v=policy.qualifyAdaptiveStrategy(r);assert.equal(v.eligible,oracle(r),JSON.stringify({q,e,a,b,flags}));assert.equal(v.admitted,false);count++;accepted+=Number(v.eligible);
 }
 assert.equal(count,2592);assert.ok(accepted>0&&accepted<count);
 console.log('Adaptive finite policy configurations: '+count+'; eligible for review: '+accepted);
});
test('Adaptive policy: physical source lesions in disposable copies',async()=>{
 const path=new URL('../src/decision-control-admission.mjs',import.meta.url),original=readFileSync(path,'utf8');
 const root=mkdtempSync(join(tmpdir(),'ikant-adaptive-physical-'));let killed=0;
 // Copy the actual source closure, not just the former leaf dependency.
 // A broken disposable baseline is not a killed mutant.
 try{const sourceDir=join(root,'src');
  cpSync(new URL('../src/',import.meta.url),sourceDir,{recursive:true});
  cpSync(new URL('../ontology.json',import.meta.url),join(root,'ontology.json'));
  const baseline=await import(pathToFileURL(join(sourceDir,'decision-control-admission.mjs')).href);
  for(const [, , ,w] of witnesses)w(baseline);
  eligible(baseline,gain());eligible(baseline,economy());
  for(const [id,old,next,witness] of witnesses){
   witness(policy);assert.equal(original.split(old).length,2,'ANCHOR:'+id);
   const mutant=join(sourceDir,id+'.mjs');writeFileSync(mutant,original.replace(old,next));execFileSync(process.execPath,['--check',mutant]);
   const mutated=await import(pathToFileURL(mutant).href);let counterexample=false;
   try{witness(mutated);}catch(e){if(e.code!=='ERR_ASSERTION')throw e;counterexample=true;}
   assert.equal(counterexample,true,'SURVIVOR:'+id);killed++;
  }
  const neutral=join(sourceDir,'neutral.mjs');writeFileSync(neutral,original.replace('netCost<0n&&pairwisePreserved','0n>netCost&&pairwisePreserved'));
  const equivalent=await import(pathToFileURL(neutral).href);for(const [, , ,w] of witnesses)w(equivalent);eligible(equivalent,gain());eligible(equivalent,economy());
 }finally{rmSync(root,{recursive:true,force:true});}
 assert.equal(readFileSync(path,'utf8'),original);assert.equal(killed,witnesses.length);console.log('Adaptive physical lesions killed: '+killed+'; neutral control preserved: 1');
});
function env(values){const previous=Object.fromEntries(Object.keys(values).map(k=>[k,process.env[k]]));for(const [k,v] of Object.entries(values)){if(v===null)delete process.env[k];else process.env[k]=v;}return ()=>{for(const [k,v] of Object.entries(previous)){if(v===undefined)delete process.env[k];else process.env[k]=v;}};}
const NOW='2026-12-01T12:00:00.000Z';
test('Adaptive native: actual PR91 diagnosis and receipt bind review without modifying the turn',async()=>{
 const restore=env({IKANT_COGNITION_MODE:'COMPLETE',IKANT_COGNITIVE_UTILITY_MODE:'ON',IKANT_FOCUS_MODE:'OFF'});
 try{
  const text='Explain cost, risk and options.',principal='adaptive',session='review',args={text,principal,session,now:NOW};
  const turn=await core.cognitiveTurn(args),before=structuredClone(turn),d=turn.result.central_coherence,r=turn.result.receipt;
  assert.equal(d.schema,'ikant-edu-central-coherence/2');assert.equal(core.verifyLocalTurnReceipt({...turn,text,principal,session}),true);
  const v=reviewCognitiveTurnStrategies(turn,args);assert.equal(v.candidates.length,7);assert.deepEqual(v.eligible_for_review,[]);
  const s=study(policy,d,r);assert.deepEqual(reviewCognitiveTurnStrategies(turn,{...args,studies:[s]}).eligible_for_review,[s.candidate_id]);
  const forged=structuredClone(turn);forged.result.central_coherence.contrasts[0].nonmode_effects=['ATTENTION'];forged.result.answer+=' forged';assert.equal(reviewCognitiveTurnStrategies(forged,args),null);
  assert.deepEqual(turn,before);assert.equal(v.selected_for_execution,null);
  const legacy=env({IKANT_COGNITIVE_UTILITY_MODE:'OFF'});try{const old=await core.cognitiveTurn(args);assert.equal(reviewCognitiveTurnStrategies(old,args).candidates.length,0);assert.equal(core.verifyLocalTurnReceipt({...old,text,principal,session}),true);}finally{legacy();}
 }finally{restore();}
});
test('Adaptive native: opt-in real shadow focus observes a strategy without changing answer, state or receipt',async()=>{
 const principal='adaptive',session='shadow',claim='Ordinary Case Beta has an attestation',text='Explain '+claim;
 let state=core.initialState(principal,session);
 state=core.addEvidence(state,{claimId:'beta',statement:claim,sourceId:'beta-source',sourceType:'document',relation:'SUPPORT'},principal,session).state;
 state=core.addEvidence(state,{claimId:'alpha',statement:'Unrelated contested operational case',sourceId:'alpha-source',sourceType:'document',relation:'CONTRADICT'},principal,session).state;
 const restore=env({IKANT_COGNITION_MODE:'LEGACY',IKANT_FOCUS_MODE:'SHADOW',IKANT_ADAPTIVE_STRATEGY_MODE:'OFF'}),args={text,principal,session,state,now:NOW,requestId:'same'};
 try{
  const start=policy.readAdaptiveStrategyActivity().focusReviews,baseline=await core.cognitiveTurn(args);
  assert.equal(policy.readAdaptiveStrategyActivity().focusReviews,start);
  process.env.IKANT_ADAPTIVE_STRATEGY_MODE='SHADOW';const observed=await core.cognitiveTurn(args);
  assert.equal(policy.readAdaptiveStrategyActivity().focusReviews,start+1);assert.deepEqual(observed,baseline);assert.equal(observed.result.plan.mode,'VERIFY');
  process.env.IKANT_ADAPTIVE_STRATEGY_MODE='INVALID';assert.deepEqual(await core.cognitiveTurn(args),baseline);assert.equal(policy.readAdaptiveStrategyActivity().focusReviews,start+1);
  process.env.IKANT_FOCUS_MODE='OFF';process.env.IKANT_ADAPTIVE_STRATEGY_MODE='SHADOW';assert.deepEqual(await core.cognitiveTurn(args),baseline);assert.equal(policy.readAdaptiveStrategyActivity().focusReviews,start+1);
 }finally{restore();}
});

test('Adaptive native: same diagnostic-bound review across Session Chat and MCP',async t=>{
 t.mock.timers.enable({apis:['Date'],now:new Date(NOW)});
 const restore=env({IKANT_COGNITION_MODE:'COMPLETE',IKANT_COGNITIVE_UTILITY_MODE:'ON',IKANT_FOCUS_MODE:'SHADOW',IKANT_ADAPTIVE_STRATEGY_MODE:'SHADOW'});
 const v=new StateVault({dbPath:':memory:'}),w=new StateVault({dbPath:':memory:'}),h=createSessionChatRuntime({vault:v,principal:'local'}),m=createMcpRuntime({vault:w,principal:'local'});
 try{
  const args={text:'Explain cost, risk and options.',requestId:'adaptive-parity',session:'review'},a=await h.turn(args),b=(await m.handle({jsonrpc:'2.0',id:1,method:'tools/call',params:{name:'ikant_turn',arguments:args}})).result.structuredContent;
  assert.equal(a.answer,b.answer);assert.deepEqual(a.receipt,b.receipt);assert.deepEqual(a.central_coherence,b.central_coherence);
  assert.equal(a.central_coherence.schema,'ikant-edu-central-coherence/2');assert.deepEqual(v.load('local','review'),w.load('local','review'));
  const s=study(policy,a.central_coherence,a.receipt);
  assert.deepEqual(policy.reviewAdaptiveStrategies(a.central_coherence,[s],a.receipt),policy.reviewAdaptiveStrategies(b.central_coherence,[s],b.receipt));
  assert.equal(a.oneshell.slots.A,a.answer);
 }finally{h.close();w.close();restore();}
});

test('Adaptive source: scoped contract binds candidate, retained owners and authority ceiling',()=>{
 const root=new URL('../',import.meta.url),c=JSON.parse(readFileSync(new URL('../contracts/adaptive-strategy-qualification.json',import.meta.url),'utf8'));
 assert.equal(c.logic,'SOURCE AND TARGET_RUNTIME AND EXTERNAL');assert.equal(c.authority,0);assert.equal(c.global_acceptance,false);
 assert.equal(c.activation.default,'OFF');assert.equal(c.activation.execution_admission,false);assert.equal(c.external,'BLOCKED_EXTERNAL');
 assert.ok(Object.values(c.budget).every(x=>x===0));
 assert.equal(c.base,'8e1cb896430ba6645d5fa06dfeaa5691910bd830');assert.equal(c.archive.head,'30b8dd6115ca59007fe7a862627d22f8c5b7dac2');
 assert.deepEqual(c.leaves.map(x=>x.id),Array.from({length:10},(_,i)=>'5.'+(i+1)));
 assert.equal(c.unchanged_blobs['src/core.mjs'],'f96acdae2fa6444687f07a4786ae0af64e09b3c9');
 assert.equal(c.unchanged_blobs['src/store.mjs'],'8f9a2c573f83de1a21935a9b54ac57626e2dcadd');
 assert.equal(c.unchanged_blobs['src/focus-trust-policy.mjs'],'613df8beee52d3a7180b938b0ac705721dc29f97');
 assert.equal(c.unchanged_blobs['assets/branding/ikant-oneshell.png'],'cc6fa4eeb31ae76c4db35d8a571799c355014a1a');
 assert.deepEqual(Object.keys(c.candidate_blobs).sort(),['scripts/adaptive-strategy-review.mjs','src/decision-control-admission.mjs','test/adaptive-strategy.test.mjs']);
 const transitions=loadSourceManifest();
 const successor=transitions.documentation_navigation_source_transitions,integrated=transitions.integrated_activation_source_transitions;
 for(const [path,sha] of Object.entries({...c.unchanged_blobs,...c.candidate_blobs})){
  const row=successor.files.find(x=>x.path===path);
  if(row){assert.equal(row.previous_active_blob_sha,sha,'HISTORICAL_PIN_DRIFT:'+path);assert.equal(execFileSync('git',['rev-parse',successor.source_base_sha+':'+path],{cwd:root,encoding:'utf8'}).trim(),sha,'HISTORICAL_SOURCE_DRIFT:'+path);}
  const active=row?.allowed_blob_sha??sha,latest=integrated.files.find(x=>x.path===path);
  if(latest){assert.equal(latest.previous_active_blob_sha,active,path);assert.equal(execFileSync('git',['rev-parse',integrated.source_base_sha+':'+path],{cwd:root,encoding:'utf8'}).trim(),active,path);}
  const prior=latest?.allowed_blob_sha??active,handoff=transitions.verified_handoff_source_transitions;
  assert.equal(handoff.source_base_sha,'e3cc3bcadcc81fa0a49765c28bb21ba71a2c60a6');assert.equal(handoff.external_release,'BLOCKED_EXTERNAL');
  const current=handoff.files.find(x=>x.path===path);
  if(current){assert.equal(current.previous_active_blob_sha,prior,path);assert.equal(execFileSync('git',['rev-parse',handoff.source_base_sha+':'+path],{cwd:root,encoding:'utf8'}).trim(),prior,path);}
  const previous=current?.allowed_blob_sha??prior,epoch=transitions.runtime_consolidation_source_transitions,activeRow=epoch.files.find(x=>x.path===path);
  if(activeRow){assert.equal(epoch.source_base_sha,'395c4a807e15a895cc16ed2b5cd49356bb06d528');assert.equal(epoch.external_release,'BLOCKED_EXTERNAL');assert.equal(activeRow.previous_active_blob_sha,previous,path);assert.equal(execFileSync('git',['rev-parse',epoch.source_base_sha+':'+path],{cwd:root,encoding:'utf8'}).trim(),previous,path);}
  const runtimeActive=activeRow?.allowed_blob_sha??previous,boot=transitions.bootstrap_presentation_source_transitions,bootRow=boot.files.find(x=>x.path===path);
  if(bootRow){assert.equal(boot.source_base_sha,'0468f34756d6b9c6e75c5ab8abca0da381914c87');assert.equal(boot.external_release,'BLOCKED_EXTERNAL');assert.equal(bootRow.previous_active_blob_sha,runtimeActive,path);assert.equal(execFileSync('git',['rev-parse',boot.source_base_sha+':'+path],{cwd:root,encoding:'utf8'}).trim(),runtimeActive,path);}
  const bootActive=bootRow?.allowed_blob_sha??runtimeActive,unified=transitions.unified_experience_source_transitions,unifiedRow=unified.files.find(x=>x.path===path);
  if(unifiedRow){assert.equal(unified.source_base_sha,'f23e4fef39ef19f4eb2d8801cc3630466da4dfb0');assert.equal(unified.external_release,'BLOCKED_EXTERNAL');assert.equal(unifiedRow.previous_active_blob_sha,bootActive,path);assert.equal(execFileSync('git',['rev-parse',unified.source_base_sha+':'+path],{cwd:root,encoding:'utf8'}).trim(),bootActive,path);}
  const unifiedActive=unifiedRow?.allowed_blob_sha??bootActive,startup=transitions.startup_readiness_source_transitions,startupRow=startup.files.find(x=>x.path===path);
  if(startupRow){assert.equal(startup.source_base_sha,'b7fb2711973419c7a42efcf825734f05cecda48e');assert.equal(startup.external_release,'BLOCKED_EXTERNAL');assert.equal(startupRow.previous_active_blob_sha,unifiedActive,path);assert.equal(execFileSync('git',['rev-parse',startup.source_base_sha+':'+path],{cwd:root,encoding:'utf8'}).trim(),unifiedActive,path);}
  const startupActive=startupRow?.allowed_blob_sha??unifiedActive,experience=transitions.host_experience_source_transitions,experienceRow=experience.files.find(x=>x.path===path);
  if(experienceRow){assert.equal(experience.source_base_sha,'4ecd016a35673c9f980b555dfe7625930ba0516d');assert.equal(experience.external_release,'BLOCKED_EXTERNAL');assert.equal(experienceRow.previous_active_blob_sha,startupActive,path);assert.equal(execFileSync('git',['rev-parse',experience.source_base_sha+':'+path],{cwd:root,encoding:'utf8'}).trim(),startupActive,path);}
  const experienceActive=experienceRow?.allowed_blob_sha??startupActive,single=transitions.diary_single_consent_source_transitions,singleRow=single.files.find(x=>x.path===path);
  assert.equal(single.source_base_sha,'a064788f18d8dfd04980220c4436a7900d35395d');assert.equal(single.external_release,'BLOCKED_EXTERNAL');
  if(singleRow){assert.equal(singleRow.previous_active_blob_sha,experienceActive,path);assert.equal(execFileSync('git',['rev-parse',single.source_base_sha+':'+path],{cwd:root,encoding:'utf8'}).trim(),experienceActive,path);}
  const singleActive=singleRow?.allowed_blob_sha??experienceActive,progressive=transitions.progressive_bootstrap_source_transitions,progressiveRow=progressive.files.find(x=>x.path===path);
  assert.equal(progressive.source_base_sha,'a6720c45173ab56e671f49d7069e0e395c819a4d');assert.equal(progressive.external_release,'BLOCKED_EXTERNAL');
  if(progressiveRow){assert.equal(progressiveRow.previous_active_blob_sha,singleActive,path);assert.equal(execFileSync('git',['rev-parse',progressive.source_base_sha+':'+path],{cwd:root,encoding:'utf8'}).trim(),singleActive,path);}
  const progressiveActive=progressiveRow?.allowed_blob_sha??singleActive,exact=transitions.oneshell_exact_handoff_source_transitions,exactRows=exact.files.filter(x=>x.path===path);
  assert.equal(exact.schema,'ikant-oneshell-exact-handoff-source-transitions/1');assert.equal(exact.source_base_sha,'6a5020cf7e8f25a67c856be89d8d6ee9e7ac0d7a');assert.equal(exact.external_release,'BLOCKED_EXTERNAL');
  assert.ok(exactRows.length<=1,path);const exactRow=exactRows[0];
  if(exactRow){assert.equal(exactRow.previous_active_blob_sha,progressiveActive,path);assert.equal(execFileSync('git',['rev-parse',exact.source_base_sha+':'+path],{cwd:root,encoding:'utf8'}).trim(),progressiveActive,path);}
  const exactActive=exactRow?.allowed_blob_sha??progressiveActive,continuity=transitions.oneshell_continuity_source_transitions,continuityRows=continuity.files.filter(x=>x.path===path);
  assert.equal(continuity.schema,'ikant-oneshell-continuity-source-transitions/1');assert.equal(continuity.source_base_sha,'5691c318f93ca48e48ac8543111d91680c01be18');assert.equal(continuity.external_release,'BLOCKED_EXTERNAL');
  assert.ok(continuityRows.length<=1,path);const continuityRow=continuityRows[0];
  if(continuityRow){assert.equal(continuityRow.previous_active_blob_sha,exactActive,path);assert.equal(execFileSync('git',['rev-parse',continuity.source_base_sha+':'+path],{cwd:root,encoding:'utf8'}).trim(),exactActive,path);}
  const priorActive=continuityRow?.allowed_blob_sha??exactActive,q0=transitions.durable_export_source_transitions,q0Rows=q0.files.filter(x=>x.path===path);
  assert.equal(q0.schema,'ikant-durable-export-source-transitions/1');assert.equal(q0.source_base_sha,'eb5c64a4317c0e8f5d89cd960f5813a5e3633bd7');assert.equal(q0.external_release,'BLOCKED_EXTERNAL');
  assert.ok(q0Rows.length<=1,path);const q0Row=q0Rows[0];
  if(q0Row){assert.equal(q0Row.previous_active_blob_sha,priorActive,path);assert.equal(execFileSync('git',['rev-parse',q0.source_base_sha+':'+path],{cwd:root,encoding:'utf8'}).trim(),priorActive,path);}
  const q0Active=q0Row?.allowed_blob_sha??priorActive,os13=transitions.oneshell_recovery_source_transitions,recoveryRows=os13.files.filter(x=>x.path===path);
  assert.equal(os13.schema,'ikant-oneshell-recovery-source-transitions/1');assert.equal(os13.source_base_sha,'5dc811d0359562e5d5f1f69ccec754f20087f192');assert.equal(os13.external_release,'BLOCKED_EXTERNAL');
  assert.ok(recoveryRows.length<=1,path);const recoveryRow=recoveryRows[0];
  if(recoveryRow){assert.equal(recoveryRow.previous_active_blob_sha,q0Active,path);assert.equal(execFileSync('git',['rev-parse',os13.source_base_sha+':'+path],{cwd:root,encoding:'utf8'}).trim(),q0Active,path);}
  const recoveryActive=recoveryRow?.allowed_blob_sha??q0Active,os14=transitions.oneshell_host_first_source_transitions,hostRows=os14.files.filter(x=>x.path===path);
  assert.equal(os14.schema,'ikant-oneshell-host-first-source-transitions/1');assert.equal(os14.source_base_sha,'9c88043cf67dc6d78f19345ec3813f2cf0106781');assert.equal(os14.external_release,'BLOCKED_EXTERNAL');
  assert.ok(hostRows.length<=1,path);const hostRow=hostRows[0];
  if(hostRow){assert.equal(hostRow.previous_active_blob_sha,recoveryActive,path);assert.equal(execFileSync('git',['rev-parse',os14.source_base_sha+':'+path],{cwd:root,encoding:'utf8'}).trim(),recoveryActive,path);}
  const hostActive=hostRow?.allowed_blob_sha??recoveryActive,qualified=transitions.qualified_cognitive_value_source_transitions,qualifiedRows=qualified.files.filter(x=>x.path===path);
  assert.equal(qualified.schema,'ikant-qualified-cognitive-value-source-transitions/1');assert.equal(qualified.source_base_sha,'2299a055d64be5c975485f67874cad0281b415ef');assert.equal(qualified.external_release,'BLOCKED_EXTERNAL');
  assert.ok(qualifiedRows.length<=1,path);const qualifiedRow=qualifiedRows[0];
  if(qualifiedRow){assert.equal(qualifiedRow.previous_active_blob_sha,hostActive,path);assert.equal(execFileSync('git',['rev-parse',qualified.source_base_sha+':'+path],{cwd:root,encoding:'utf8'}).trim(),hostActive,path);}
  const qualifiedActive=qualifiedRow?.allowed_blob_sha??hostActive,os15=transitions.oneshell_composition_source_transitions,compositionRows=os15.files.filter(x=>x.path===path);
  assert.equal(os15.schema,'ikant-oneshell-composition-source-transitions/1');assert.equal(os15.source_base_sha,'a4549e050aca55c3ee508561b1de910785fc0688');assert.equal(os15.external_release,'BLOCKED_EXTERNAL');
  assert.ok(compositionRows.length<=1,path);const compositionRow=compositionRows[0];
  if(compositionRow){assert.equal(compositionRow.previous_active_blob_sha,qualifiedActive,path);assert.equal(execFileSync('git',['rev-parse',os15.source_base_sha+':'+path],{cwd:root,encoding:'utf8'}).trim(),qualifiedActive,path);}
  const constitutionalPrevious=compositionRow?.allowed_blob_sha??qualifiedActive,constitutionalEpoch=transitions.constitutional_integrity_source_transitions,constitutionalRow=constitutionalEpoch.files.find(x=>x.path===path);
  assert.equal(constitutionalEpoch.source_base_sha,'6d876c9f1ecbc19eae2a19791a73e8be1c7baaac');assert.equal(constitutionalEpoch.external_release,'BLOCKED_EXTERNAL');if(constitutionalRow){assert.equal(constitutionalRow.previous_active_blob_sha,constitutionalPrevious,path);assert.equal(execFileSync('git',['rev-parse',constitutionalEpoch.source_base_sha+':'+path],{cwd:root,encoding:'utf8'}).trim(),constitutionalPrevious,path);}
  const priorSelf=constitutionalRow?.allowed_blob_sha??constitutionalPrevious,selfEpoch=transitions.experimental_self_source_transitions,selfRow=selfEpoch.files.find(x=>x.path===path);assert.equal(selfEpoch.source_base_sha,'e615f0f276755a0283d3a08364c299d88697d945');assert.equal(selfEpoch.external_release,'BLOCKED_EXTERNAL');if(selfRow){assert.equal(selfRow.previous_active_blob_sha,priorSelf,path);assert.equal(execFileSync('git',['rev-parse',selfEpoch.source_base_sha+':'+path],{encoding:'utf8'}).trim(),priorSelf,path);}
  const selfActive=selfRow?.allowed_blob_sha??priorSelf,governance=transitions.unified_governance_source_transitions,governanceRow=governance.files.find(x=>x.path===path);
  if(governanceRow){assert.equal(governance.source_base_sha,'c6c56fdc6ba239c96f1c33f10703f6506ef529ad');assert.equal(governance.external_release,'BLOCKED_EXTERNAL');assert.equal(governanceRow.previous_active_blob_sha,selfActive,path);assert.equal(execFileSync('git',['rev-parse',governance.source_base_sha+':'+path],{cwd:root,encoding:'utf8'}).trim(),selfActive,path);}
  const methodPrior=governanceRow?.allowed_blob_sha??selfActive,method=transitions.method_effect_source_transitions,methodRows=method.files.filter(x=>x.path===path);
  assert.equal(method.source_base_sha,'a4220342d9d841fa7c08e45fa7521c7a49772e0d');assert.equal(method.external_release,'BLOCKED_EXTERNAL');assert.ok(methodRows.length<=1,path);const methodRow=methodRows[0];
  if(methodRow){assert.equal(methodRow.previous_active_blob_sha,methodPrior,path);assert.equal(execFileSync('git',['rev-parse',method.source_base_sha+':'+path],{cwd:root,encoding:'utf8'}).trim(),methodPrior,path);}
  const classPrior=methodRow?.allowed_blob_sha??methodPrior,classes=transitions.deductive_class_source_transitions,classRows=classes.files.filter(x=>x.path===path);assert.equal(classes.source_base_sha,'e3ccecaeaff898038b86e8e1bad54494a9c4cc21');assert.equal(classes.external_release,'BLOCKED_EXTERNAL');assert.ok(classRows.length<=1,path);const classRow=classRows[0];
  if(classRow){assert.equal(classRow.previous_active_blob_sha,classPrior,path);assert.equal(execFileSync('git',['rev-parse',classes.source_base_sha+':'+path],{cwd:root,encoding:'utf8'}).trim(),classPrior,path);}
  assert.equal(execFileSync('git',['hash-object',path],{cwd:root,encoding:'utf8'}).trim(),resolveEngineeringPin(transitions,path,classRow?.allowed_blob_sha??classPrior),'SOURCE_DRIFT:'+path);
 }
});

async function integratedShadowWitness(configure=configureQualifiedCognition){
 const principal='adaptive',session='integrated',claim='Ordinary Case Beta has an attestation',text='Explain '+claim;
 let state=core.initialState(principal,session);
 state=core.addEvidence(state,{claimId:'beta',statement:claim,sourceId:'beta-source',sourceType:'document',relation:'SUPPORT'},principal,session).state;
 state=core.addEvidence(state,{claimId:'alpha',statement:'Unrelated contested operational case',sourceId:'alpha-source',sourceType:'document',relation:'CONTRADICT'},principal,session).state;
 const restore=env({IKANT_COGNITION_MODE:null,IKANT_EPISTEMIC_REVISION_MODE:null,IKANT_COGNITIVE_UTILITY_MODE:null,IKANT_ADAPTIVE_STRATEGY_MODE:null,IKANT_FOCUS_MODE:'SHADOW',IKANT_COMPOSITION_MODE:null,IKANT_DIALOGUE_KNOWLEDGE_MODE:null});
 const args={text,principal,session,state,now:NOW,requestId:'same'};
 try{configure();assert.equal(process.env.IKANT_ADAPTIVE_STRATEGY_MODE,'SHADOW');const before=structuredClone(state),start=policy.readAdaptiveStrategyActivity().focusReviews;
 const actual=await core.cognitiveTurn(args);assert.equal(policy.readAdaptiveStrategyActivity().focusReviews,start+1);assert.equal(actual.result.central_coherence.schema,'ikant-edu-central-coherence/2');assert.equal(core.verifyLocalTurnReceipt({...actual,text,principal,session}),true);assert.deepEqual(actual.result.permissions,{material_action:false,external_execution:false});
 process.env.IKANT_ADAPTIVE_STRATEGY_MODE='OFF';configure();const off=await core.cognitiveTurn(args);assert.equal(policy.readAdaptiveStrategyActivity().focusReviews,start+1);assert.deepEqual(actual,off);assert.deepEqual(state,before);
 }finally{restore();}

}
test('Integrated activation: qualified default consumes a real adaptive shadow review without authority',()=>integratedShadowWitness());
test('Integrated activation: physical default and rollback lesions',async()=>{
 const source=new URL('../src/session-bootstrap.mjs',import.meta.url),original=readFileSync(source,'utf8'),dir=mkdtempSync(join(tmpdir(),'ikant-shadow-default-'));
 try{await integratedShadowWitness();const anchor="env.IKANT_ADAPTIVE_STRATEGY_MODE??='SHADOW';";assert.equal(original.split(anchor).length,2);
 for(const [id,replacement] of [['missing',''],['override',"env.IKANT_ADAPTIVE_STRATEGY_MODE='SHADOW';"],['neutral',"if(env.IKANT_ADAPTIVE_STRATEGY_MODE==null)env.IKANT_ADAPTIVE_STRATEGY_MODE='SHADOW';"]]){
  const path=join(dir,id+'.mjs');writeFileSync(path,original.replace(anchor,replacement));const api=await import(pathToFileURL(path).href);
  if(id==='neutral')await integratedShadowWitness(api.configureQualifiedCognition);else await assert.rejects(()=>integratedShadowWitness(api.configureQualifiedCognition),e=>e.code==='ERR_ASSERTION',id+' survived');
 }
 }finally{rmSync(dir,{recursive:true,force:true});}
 assert.equal(readFileSync(source,'utf8'),original);
});
