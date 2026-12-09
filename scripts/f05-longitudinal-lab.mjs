// Offline, bounded longitudinal experiment; never an admission policy.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync,writeFileSync} from 'node:fs';
import {initialProcedural,updateProcedural,proceduralCaution} from '../src/faculties.mjs';
import {initialState,cognitiveTurn,verifyLocalTurnReceipt} from '../src/core.mjs';
const holdout=process.argv.includes('--holdout'),n=process.argv.includes('--quick')?20:holdout?20000:200000,steps=10,seed=holdout?0x5ca1ab:0x13f05a,contexts=['COST','RISK'];
const arms=['never','always','contextPrior','lastTwo','native',...(holdout?['empirical']:[])];
const sha=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex');
const hashFile=path=>{const b=readFileSync(new URL('../'+path,import.meta.url));return createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex');};
let rng=seed;function rand(){rng^=rng<<13;rng^=rng>>>17;rng^=rng<<5;return (rng>>>0)/4294967296;}
const scenarios=['stableLow','stableHigh','latentContext','drift','corruptFeedback'];
// Loss is a declared model: verification costs 0.2 and prevents a potential
// error perfectly. Feedback reveals the counterfactual unchecked error to ALL
// arms, after selection. No actual provider, verification or truth acquisition.
const rows=[];let oracleMismatches=0,transitions=0;const digest=createHash('sha256');
for(const scenario of scenarios){
 const loss=Object.fromEntries(arms.map(a=>[a,0])),checks={...loss},misses={...loss};
 const phase=Array.from({length:steps},()=>Object.fromEntries(arms.map(a=>[a,0])));
 for(let seq=0;seq<n;seq++){
  let p=initialProcedural();const mirror=[0,0],history=[[],[]],hidden=rand()<.5?0:1;
  for(let t=0;t<steps;t++){
   const k=t%2,context=contexts[k],risk=scenario==='stableLow'?.1:scenario==='stableHigh'?.8:scenario==='latentContext'?(k===hidden?.8:.1):scenario==='drift'?((k===hidden)===(t<5)?.8:.1):(k===hidden?.8:.1);
   const error=rand()<(holdout?.05+.9*risk:risk),observed=scenario==='corruptFeedback'?(!error):error;
   const native=proceduralCaution(p,'EXPLAIN',[context]);
   const expected=mirror[k]>=1.5;if(native!==expected)oracleMismatches++;
   const decisions=[false,true,scenario!=='stableLow',history[k].length>=2&&history[k].slice(-2).every(Boolean),native,...(holdout?[(1+history[k].filter(Boolean).length)/(2+history[k].length)>=.4]:[])];
   for(let j=0;j<arms.length;j++){const a=arms[j],d=decisions[j],v=d?2:error?10:0;loss[a]+=v;phase[t][a]+=v;checks[a]+=Number(d);misses[a]+=Number(!d&&error);}
   const next=updateProcedural(p,{previousKind:'EXPLAIN',correct:!observed,contextKey:context});
   mirror[k]=Math.max(-2,Math.min(2,mirror[k]+(observed?1:-.5)));
   if((next.context_losses['EXPLAIN:'+context]??0)!==mirror[k]||next.feedback_count!==t+1||(p.context_losses['EXPLAIN:'+context]??0)!==history[k].reduce((v,e)=>Math.max(-2,Math.min(2,v+(e?1:-.5))),0))oracleMismatches++;
   history[k].push(observed);p=next;transitions++;
  }
  if(seq%1000===0)digest.update(JSON.stringify([scenario,seq,mirror,p.feedback_count]));
 }
 rows.push({scenario,episodes:n*steps,loss,checks,misses,phase});console.log(scenario,JSON.stringify(loss));
}
assert.equal(transitions,scenarios.length*n*steps);assert.equal(oracleMismatches,0);
// Native turn witnesses: same prompt, different observed history.
Object.assign(process.env,{IKANT_COGNITION_MODE:'COMPLETE',IKANT_COMPOSITION_MODE:'ON',IKANT_DIALOGUE_KNOWLEDGE_MODE:'ON',IKANT_EPISTEMIC_REVISION_MODE:'ON',IKANT_COGNITIVE_UTILITY_MODE:'ON',IKANT_ADAPTIVE_STRATEGY_MODE:'SHADOW'});
const now='2026-12-01T12:00:00.000Z',nativeRows=[];
for(let i=0;i<12;i++){
 const training=i%2?'Explain the risk estimate.':'Explain the budget estimate.',same=i%2?'Explain the danger estimate.':'Explain the price estimate.',foreign=i%2?'Explain the price estimate.':'Explain the danger estimate.';
 let state=initialState(),calls=0;
 const turn=async(text,state,feedback=null,ablateFaculties={})=>{const r=await cognitiveTurn({text,state,feedback,now,ablateFaculties});assert.equal(verifyLocalTurnReceipt({...r,text}),true);assert.deepEqual(r.result.permissions,{material_action:false,external_execution:false});assert.equal(r.result.receipt.provider_invoked,false);calls++;return r;};
 let r=await turn(training,state);for(let j=0;j<2;j++)r=await turn(training,r.state,{turn:r.result.turn,correct:false});
 const before=sha(r.state),learned=await turn(same,r.state),untrained=await turn(same,state),other=await turn(foreign,r.state),lesion=await turn(same,r.state,null,{learning:true});
 const note=x=>x.result.reflection.recurrent_review==='ATTRIBUTED_CONTEXT_RECHECK';assert.equal(note(learned),true);assert.equal(note(untrained),false);assert.equal(note(other),false);assert.equal(note(lesion),false);assert.equal(sha(r.state),before);
 nativeRows.push({i,calls,learned:learned.result.receipt.answer_sha256,untrained:untrained.result.receipt.answer_sha256,foreign:other.result.receipt.answer_sha256,lesion:lesion.result.receipt.answer_sha256,review:[note(learned),note(untrained),note(other),note(lesion)]});
}
const out={schema:'ikant-f05-longitudinal-lab/1',source:'67b5bac02870d534fd48c0207e6a3714a1fb0265',pins:Object.fromEntries(['src/core.mjs','src/faculties.mjs'].map(p=>[p,hashFile(p)])),seed,holdout,n,steps,transitions,oracleMismatches,lossUnit:0.1,rows,nativeRows,sampleStateDigest:digest.digest('hex'),scope:'NATIVE_PROCEDURAL_TRANSITIONS_WITH_SIMULATED_LOSS_AND_COUNTERFACTUAL_FEEDBACK; NATIVE_TURNS_NOT_WORLD_TRUTH; NO_PRODUCT_ADMISSION'};
if(process.argv[2]&&!process.argv[2].startsWith('--'))writeFileSync(process.argv[2],JSON.stringify(out,null,2)+'\n');console.log('DONE',transitions,nativeRows.reduce((n,r)=>n+r.calls,0));
