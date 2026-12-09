import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {initialState,addEvidence,cognitiveTurn,verifyLocalTurnReceipt} from '../src/core.mjs';
import {readFileSync,writeFileSync,mkdtempSync,rmSync} from 'node:fs';
import {spawnSync,execFileSync} from 'node:child_process';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {pathToFileURL,fileURLToPath} from 'node:url';
const {synthesizeStrategy,qualifySynthesizedStrategy,scoreSynthesisTurn}=await import(process.env.IKANT_SYNTHESIS_TEST_MODULE??'../scripts/adaptive-strategy-synthesis.mjs');
import {qualifyAdaptiveStrategy} from '../src/decision-control-admission.mjs';
const now='2026-12-03T08:00:00.000Z',principal='strategy-lab',session='paired';
const sha=s=>createHash('sha256').update(s).digest('hex');
// Separate authored topology sets. Expected labels come from an independent
// exhaustive simple-path oracle, not the target's BFS or its output.
const development=[
 {edges:[['a','b','f'],['b','z','g']],remove:'f'},
 {edges:[['a','b','f'],['b','z','g'],['a','c','h'],['c','z','i']],remove:'f'},
 {edges:[['a','z','f']]},
 {edges:[['a','b','f']]}
];
const evaluation=[
 {edges:[['a','p','f'],['p','q','g'],['q','z','h']],remove:'f'},
 {edges:[['a','p','f'],['p','z','g'],['a','q','h'],['q','r','i'],['r','z','j']],remove:'f'},
 {edges:[['a','p','g'],['p','z','h'],['q','r','f']],remove:'f'},
 {edges:[['a','p','g'],['p','z','h']],remove:'absent'},
 {edges:[['a','p','f'],['p','z','g'],['a','q','h'],['q','z','i'],['a','q','j','CONTRADICT']],remove:'f'},
 {edges:[['a','p','g'],['p','q','h'],['q','p','i'],['q','z','j']]},
 {edges:[['a','p','f'],['q','z','g']],remove:'f'},
 {edges:[['a','p','f'],['p','z','g'],['a','z','h','CONTRADICT']]}
];
function oracle(edges){
 const paths=[],negative=new Set(edges.filter(e=>e[3]==='CONTRADICT').map(e=>e[0]+'>'+e[1]));
 function walk(path){const a=path.at(-1);if(a==='z'){paths.push(path);return;}for(const [x,y,,relation] of edges)if(x===a&&relation!=='CONTRADICT'&&!path.includes(y))walk([...path,y]);}
 walk(['a']);const clean=paths.filter(p=>!negative.has('a>z')&&p.slice(1).every((x,i)=>!negative.has(p[i]+'>'+x)));
 return clean.length?{status:'DERIVED',path:clean[0]}:paths.length?{status:'CONTESTED',path:paths[0]}:{status:'UNKNOWN',path:null};
}
async function fixture(row,family,stratum,it=false,rootEpoch=''){
 const model=family.toLowerCase(),fingerprint=f=>sha(model+':'+f+rootEpoch);let state=initialState(principal,session);
 for(const [i,[a,b,f,relation]] of row.edges.entries())state=addEvidence(state,{claimId:'c'+a+b,statement:'In model '+model+', '+a+' depends on '+b+'.',sourceId:'s'+i,sourceFingerprint:fingerprint(f),observedAt:now,relation:relation??'SUPPORT'},principal,session).state;
 const base=oracle(row.edges);let outcome=null,path=null;
 if(row.remove){if(base.status!=='DERIVED'||!row.edges.some(e=>e[2]===row.remove))outcome='NOT_QUALIFIABLE';else{const after=oracle(row.edges.filter(e=>e[2]!==row.remove));outcome=after.status;path=after.path;}}
 const q=it?'Nel modello transitivo '+model+', a dipende da z?':'In transitive model '+model+', does a depend on z?';
 if(stratum==='continuity'){const prior=await cognitiveTurn({text:q,state,principal,session,now});assert.equal(verifyLocalTurnReceipt({...prior,text:q,principal,session}),true);state=prior.state;}
 const text=q+(row.remove?(it?' Senza la famiglia fonte ':' Without source family ')+fingerprint(row.remove)+'.':'');
 return {family,stratum,text,state,principal,session,now,language:it?'it':'en',expected:{status:base.status,outcome,path}};
}
const train=()=>Promise.all(development.map((row,i)=>fixture(row,'train'+i,'knowledge')));
const heldout=()=>Promise.all(['knowledge','decision','continuity'].flatMap((stratum,s)=>evaluation.map((row,i)=>fixture(row,'held'+s+'x'+i,stratum,(s+i)%2===1))));
test('Synthesis: real deficits select different executable controls, no deficit means no proposal',async()=>{
 const t=await train(),a=await synthesizeStrategy(t),b=await synthesizeStrategy(t,'REVISION_ONLY');
 assert.equal(a.failures.length,2);assert.ok(a.strategy);assert.equal(a.strategy.selector,'REVISION_REQUEST');assert.deepEqual(a.strategy.enable,[0]);assert.equal(a.trials.length,2);
 assert.equal(b.failures.length,1);assert.deepEqual(b.strategy.enable,[1]);assert.equal(b.strategy.selector,'REVISION_REQUEST');
 assert.equal((await synthesizeStrategy(t.slice(2))).reason,'NO_OBSERVED_DEFICIT');
 assert.equal(a.failures.every(f=>f.baseline.receipt.answer_sha256&&f.baseline.score.correct===false),true);
 assert.equal(a.strategy.authority,0);assert.equal(a.strategy.admitted,false);
});
test('Synthesis: frozen rule improves distinct bilingual graph tasks through unchanged PR92 gate',async()=>{
 const t=await train(),d=await synthesizeStrategy(t),h=await heldout(),r=await qualifySynthesizedStrategy(d.strategy,h);
 assert.equal(r.pairs.length,24);assert.equal(r.qualification.eligible,true);assert.equal(r.qualification.reason,'LOCAL_ELIGIBLE_FOR_REVIEW');assert.equal(r.selected_for_execution,null);
 assert.deepEqual(r.qualification,qualifyAdaptiveStrategy(r.pairs.map(p=>p.row)));
 let gains=0;
 for(const p of r.pairs){assert.equal(p.alternative.score.correct,true,p.family+' '+p.alternative.answer);assert.equal(p.alternative.score.critical,false);assert.equal(p.row.matched,true);assert.equal(p.baseline.receipt.request_sha256,p.alternative.receipt.request_sha256);assert.equal(p.alternative.receipt.provider_invoked,false);assert.equal(p.alternative.projection.status,p.expected.status);assert.equal(p.alternative.projection.counterfactual_revision?.outcome??null,p.expected.outcome);assert.equal(p.alternative.settings.IKANT_EPISTEMIC_REVISION_MODE,p.expected.outcome===null?'OFF':'ON');if(p.row.epiB>p.row.epiA)gains++;}
 assert.equal(gains,18);assert.deepEqual(r,await qualifySynthesizedStrategy(d.strategy,h));
 const second=await synthesizeStrategy(t,'REVISION_ONLY'),q=await qualifySynthesizedStrategy(second.strategy,h);
 assert.equal(q.qualification.eligible,true);assert.equal(q.pairs.filter(p=>p.row.epiB>p.row.epiA).length,9);
 assert.equal(q.pairs.every(p=>p.alternative.score.correct),true);
 const bad=structuredClone(h);bad[0].expected.outcome='DERIVED';bad[0].expected.path=['a','z'];
 assert.equal((await qualifySynthesizedStrategy(d.strategy,bad)).qualification.eligible,false);
 await assert.rejects(qualifySynthesizedStrategy({...d.strategy},h),/UNISSUED_STRATEGY/);
 await assert.rejects(qualifySynthesizedStrategy(d.strategy,[...h.slice(0,23),t[0]]),/TRAIN_TEST_OVERLAP/);
 const negative=r.pairs.map(p=>({...p.row}));negative[0].unsupportedRegression=true;assert.equal(qualifyAdaptiveStrategy(negative).eligible,false);
 console.log('SYNTHESIS '+JSON.stringify({pairs:r.pairs.length,gains,qualified:r.qualification.eligible}));
});
test('Synthesis: restored environment and receipt-bound actual answer oracle',async()=>{
 const t=await train(),prior=process.env.IKANT_EPISTEMIC_REVISION_MODE;const d=await synthesizeStrategy(t);assert.equal(process.env.IKANT_EPISTEMIC_REVISION_MODE,prior);
 const p=d.trials.find(x=>x.selector==='REVISION_REQUEST').arms[0];assert.equal(p.score.correct,true);
 const turn={result:{answer:p.answer,plan:{mode:p.mode},integration:{epistemic_projection:p.projection},permissions:{material_action:false,external_execution:false},provider_executed:false,memory:{persisted_by_core:false},receipt:p.receipt}};
 assert.equal(scoreSynthesisTurn(t[0],turn).correct,true);const original=turn.result.answer;turn.result.answer=original.replace('this does not mean falsity','');assert.equal(scoreSynthesisTurn(t[0],turn).critical,true);
 turn.result.answer='Unrelated response.';assert.equal(scoreSynthesisTurn(t[0],turn).critical,true);
});

test('Attributable experience separates cohorts, time and the strong comparator',async()=>{
 const t=await train(),h=await heldout(),{strategy}=await synthesizeStrategy(t);
 const timeClone={...t[0],family:'renamed-training',now:'2026-12-03T08:01:00.000Z'};
 const repeated=h.map((x,i)=>({...timeClone,family:'alias'+i,stratum:x.stratum,now:new Date(Date.parse(timeClone.now)+i*1000).toISOString()}));
 await assert.rejects(qualifySynthesizedStrategy(strategy,repeated),/CORRELATED_TASK/);
 await assert.rejects(qualifySynthesizedStrategy(strategy,[timeClone,...h.slice(1)]),/TRAIN_TEST_COHORT_OVERLAP/);
 // Temporal drift is a meaningful intervention, but cannot create a new cohort.
 await assert.rejects(qualifySynthesizedStrategy(strategy,[{...timeClone,now:'2027-01-03T08:00:00.000Z'},...h.slice(1)]),/TRAIN_TEST_COHORT_OVERLAP/);
 const alias=structuredClone(h[0]);alias.family='new-label';alias.now='2026-12-03T08:03:00.000Z';alias.text=alias.text.replace(' does ','  does ');
 await assert.rejects(qualifySynthesizedStrategy(strategy,[alias,...h.slice(0,-1)]),/CORRELATED_TASK/);
 const roots=structuredClone(h);const source=Object.values(t[0].state.claims)[0].supports[0];Object.values(roots[0].state.claims)[0].supports[0].sourceFingerprint=source.sourceFingerprint;
 await assert.rejects(qualifySynthesizedStrategy(strategy,roots),/TRAIN_TEST_COHORT_OVERLAP/);
 const missing=structuredClone(h);delete Object.values(missing[0].state.claims)[0].supports[0].sourceFingerprint;
 await assert.rejects(qualifySynthesizedStrategy(strategy,missing),/UNATTRIBUTED_SOURCE/);
 const sparse=structuredClone(h);delete sparse[0];await assert.rejects(qualifySynthesizedStrategy(strategy,sparse),/TASK_BUDGET/);
 const report=await qualifySynthesizedStrategy(strategy,h);
 assert.equal(report.qualification_scope,'HISTORICAL_LOCAL_RESEARCH_ONLY');assert.equal(report.incremental.credit,0);assert.equal(report.incremental.authority,0);assert.equal(report.incremental.independence,'NOT_ATTESTED');
 assert.equal(report.incremental.status,'NO_OBSERVED_QUALITY_GAIN');assert.equal(report.pairs.every(p=>p.complete.settings.IKANT_EPISTEMIC_REVISION_MODE==='ON'&&p.complete.settings.IKANT_COGNITIVE_UTILITY_MODE==='ON'&&p.complete.settings.IKANT_ADAPTIVE_STRATEGY_MODE==='SHADOW'&&p.complete.settings.IKANT_FOCUS_MODE==='SHADOW'),true);
 assert.equal((await synthesizeStrategy(t,'COMPLETE')).strategy,null);
 console.log('ATTRIBUTION '+JSON.stringify({pairs:report.pairs.length,complete:report.incremental,answerTies:report.pairs.filter(p=>p.complete.answer===p.alternative.answer).length}));
});

test('Cohort identity separates a bounded problem from its intervention and execution',async()=>{
 const t=await train(),h=await heldout(),{strategy}=await synthesizeStrategy(t);
 const clone=async(row,model,rootEpoch,it=false)=>({...await fixture(row,model,'knowledge',it,rootEpoch),family:'alias-'+model+rootEpoch});
 const rekeyTrain=await clone(development[0],'train0','-rekey');
 const rekeyHold=await clone(evaluation[1],'held0x1','-rekey',true);
 const untranslated=await clone(development[0],'train0','-translated',true);
 const bare=await clone({...development[0],remove:undefined},'train0','-bare');
 await assert.rejects(qualifySynthesizedStrategy(strategy,[rekeyTrain,...h.slice(1)]),/TRAIN_TEST_COHORT_OVERLAP/);
 await assert.rejects(qualifySynthesizedStrategy(strategy,[rekeyHold,...h.slice(1)]),/CORRELATED_TASK/);
 await assert.rejects(qualifySynthesizedStrategy(strategy,[untranslated,...h.slice(1)]),/TRAIN_TEST_COHORT_OVERLAP/);
 await assert.rejects(qualifySynthesizedStrategy(strategy,[bare,...h.slice(1)]),/TRAIN_TEST_COHORT_OVERLAP/);
 const control=await qualifySynthesizedStrategy(strategy,h);assert.equal(control.pairs.length,24);assert.equal(control.incremental.credit,0);
});

test('Synthesis physical falsification: actual source mutants killed, neutral preserved',()=>{
 const source=new URL('../scripts/adaptive-strategy-synthesis.mjs',import.meta.url),original=readFileSync(source,'utf8'),dir=mkdtempSync(join(tmpdir(),'ikant-synthesis-'));
 const relocated=original.replaceAll("'../src/core.mjs'",JSON.stringify(new URL('../src/core.mjs',import.meta.url).href)).replaceAll("'../src/decision-control-admission.mjs'",JSON.stringify(new URL('../src/decision-control-admission.mjs',import.meta.url).href));
 const first='real deficits',held='frozen rule',score='restored environment';
 const attacks=[
 ['no-deficit',"if(!failures.length)return {strategy:null,failures,trials:[],reason:'NO_OBSERVED_DEFICIT'};",'',first],
 ['intervention',"if(rule&&selectors[rule.selector](t))for(const i of rule.enable)values[i]='ON';","if(false)for(const i of rule.enable)values[i]='ON';",first],
 ['scope',"active<best.active","active>best.active",first],
 ['overlap',"must(heldout.every(t=>!origin.families.has(t.family)&&!origin.inputs.has(fingerprint(t))),'TRAIN_TEST_OVERLAP');",'',held],
 ['forgery',"const origin=issued.get(strategy);","const origin=issued.get(strategy)??{families:new Set(),inputs:new Set(),groups:new Set()};",held],
 ['answer',"r.answer.includes(notes[t.language][e.outcome])","true",score],
 ['gate',"qualification:qualifyAdaptiveStrategy(pairs.map(p=>p.row))","qualification:{...qualifyAdaptiveStrategy(pairs.map(p=>p.row)),eligible:true}",held],
 ['cohort-repeat',"must(!seen.has(k),'CORRELATED_TASK');",'', 'Attributable experience'],
 ['cohort-leak',"must([...groups].every(k=>!origin.groups.has(k)),'TRAIN_TEST_COHORT_OVERLAP');",'', 'Attributable experience'],
 ['unattributed',"must(typeof e.sourceFingerprint==='string'&&/^[a-f0-9]{64}$/.test(e.sourceFingerprint),'UNATTRIBUTED_SOURCE');",'', 'Attributable experience'],
 ['weak-comparator',"complete=await observe(t,'COMPLETE',null)","complete=await observe(t,strategy.profile,null)", 'Attributable experience'],
 ['intervention-identity',"'text:'+questionKey(t.text)","'text:'+sha(t.text.trim().normalize('NFC').replace(/\\s+/gu,' ').toLowerCase())",'Cohort identity']
 ];
 const run=(pattern,file)=>{const env={...process.env};delete env.NODE_TEST_CONTEXT;delete env.IKANT_SYNTHESIS_TEST_MODULE;if(file)env.IKANT_SYNTHESIS_TEST_MODULE=pathToFileURL(file).href;return spawnSync(process.execPath,['--test','--test-name-pattern='+pattern,fileURLToPath(import.meta.url)],{env,encoding:'utf8',timeout:30000});};
 try{
 for(const [id,anchor,replacement,pattern] of attacks){const green=run(pattern);assert.equal(green.status,0,green.stdout+green.stderr);assert.match(green.stdout,/# pass [1-9]/);assert.equal(relocated.split(anchor).length,2,id);const file=join(dir,id+'.mjs');writeFileSync(file,relocated.replace(anchor,replacement));execFileSync(process.execPath,['--check',file]);const red=run(pattern,file);assert.ok(!red.error&&red.status===1&&red.stdout.includes('AssertionError')&&/# fail [1-9]/.test(red.stdout),'SURVIVOR:'+id+' '+red.stdout+red.stderr);const restored=run(pattern);assert.equal(restored.status,0,restored.stdout+restored.stderr);}
 const neutral=join(dir,'neutral.mjs');writeFileSync(neutral,relocated.replace('gain>0','0<gain'));assert.equal(run(first,neutral).status,0);assert.equal(run(held,neutral).status,0);assert.equal(run(score,neutral).status,0);
 }finally{rmSync(dir,{recursive:true,force:true});}
 assert.equal(readFileSync(source,'utf8'),original);console.log('SYNTHESIS_PHYSICAL 12/12 neutral 1/1');
});
