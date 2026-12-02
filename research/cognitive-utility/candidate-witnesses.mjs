import assert from 'node:assert/strict';
import {pathToFileURL} from 'node:url';
import {join} from 'node:path';
import * as base from '../../src/core.mjs';
const mod=await import(pathToFileURL(join(process.argv[2],'core.mjs'))),kind=process.argv[3],now='2026-12-02T09:00:00.000Z';
process.env.IKANT_COGNITION_MODE='COMPLETE';process.env.IKANT_FOCUS_MODE='SHADOW';process.env.IKANT_RESEARCH_UTILITY_DIAGNOSIS='ON';delete process.env.IKANT_COMPOSITION_MODE;delete process.env.IKANT_DIALOGUE_KNOWLEDGE_MODE;
const run=(text,opts={})=>mod.cognitiveTurn({text,now,...opts});
if(kind==='semantic'){
 for(const word of ['choice','choices']){const x=await run('Explain cost, risk and '+word+'.');assert.equal(x.result.plan.mode,'WEIGH_ALTERNATIVES');assert.match(x.result.answer,/TRADEOFF, UNCERTAINTY/);}
 for(const word of ['choiceful','choiceless','choicemaking'])assert.equal((await run('Explain cost, risk and '+word+'.')).result.plan.mode,'ANSWER');
}else if(kind==='recall'){
 const t='Recall what I told you about relay.';assert.equal((await run(t)).result.plan.mode,'ASK_FOR_CONTEXT');const s=base.recordMemory(base.initialState(),{id:'m',text:'Relay is used by service.'}).state;assert.equal((await run(t,{state:s})).result.intent.kind,'RECALL');for(const text of ['Recall what someone told you.','Explain recall what I told you.','If I ask: recall what I told you.'])assert.notEqual((await run(text)).result.intent.kind,'RECALL');
}else if(kind==='monitor'){
 const text='Explain cost, risk and options.',state=base.initialState();const a=await base.cognitiveTurn({text,state,now}),b=await run(text,{state});const c=b.result.central_coherence;assert.equal(c.schema,'ikant-edu-central-coherence/2');assert.deepEqual(a.state,b.state);assert.equal(a.result.answer,b.result.answer);const rel=c.contrasts.find(r=>r.facet==='RELATIONS');assert.equal(rel.decision_changed,false);assert.ok(rel.nonmode_effects.includes('RELATIONS'));assert.equal(mod.verifyLocalTurnReceipt({...a,text}),true);assert.equal(mod.verifyLocalTurnReceipt({...b,text}),true);const pre=await run(text,{state,ablateFaculties:{semantic:true}});assert.deepEqual(pre.result.central_coherence.contrasts.find(r=>r.facet==='SEMANTIC').nonmode_effects,[]);
 const forged=structuredClone(pre.result.central_coherence);forged.contrasts.find(r=>r.facet==='SEMANTIC').nonmode_effects=['CONCEPTS'];assert.equal(mod.validateCentralCoherence(forged),false);
 const input={state,intent:base.understandIntent(text),psyche:state.psyche,now,cognitionMode:'COMPLETE'};const actual=mod.evaluateCausalLesion(input);const selected={...actual,mode:'VERIFY'};const conf=mod.evaluateCentralCoherence(input,selected,{baselineControl:actual,utilityDiagnostic:true});assert.ok(conf.contrasts.every(x=>x.diagnostic_scope==='ADMISSION_CONFOUNDED'&&!x.nonmode_effects.length));
 process.env.IKANT_RESEARCH_UTILITY_DIAGNOSIS='OFF';assert.deepEqual(await run(text,{state}),a);
}else if(kind==='instrument'){
 const baseline=await import(pathToFileURL(join(process.argv[4],'core.mjs')));for(const text of ['Explain cost, risk and options.','Plan the project for customers and employees over the next 12 months.','Explain photosynthesis.','Recall the service.']){globalThis.__c=0;await baseline.cognitiveTurn({text,now});const n=globalThis.__c;globalThis.__c=0;const b=await run(text);assert.equal(globalThis.__c,n);assert.ok(n>0);console.log(JSON.stringify({text,baseline:n,candidate:globalThis.__c}));}
}else throw Error('unknown witness');
