import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
import {spawnSync} from 'node:child_process';
const attacks=[
 ['foreign_scope','src/core.mjs','if(!p)return {...claimSummary(state,now),stale:assessFreshness(state,now).length};','if(true)return {...claimSummary(state,now),stale:assessFreshness(state,now).length};','foreign conflicts cannot contaminate'],
 ['mode','src/core.mjs',"if(frame.epistemic_projection&&frame.epistemic_projection.status!=='DERIVED')mode='VERIFY';","if(false)mode='VERIFY';",'scoped conclusion and central representation agree'],
 ['lexical','src/core.mjs','experimental?boundedRepairOracle(msg,revised)===true&&firstOracle===false:','false?boundedRepairOracle(msg,revised)===true&&firstOracle===false:','no lexical-only adoption'],
 ['freshness','src/openai-responses.mjs'," if(priority==='FRESH_SOURCE'||Number(control.stale_sources)>0||control.needs?.includes('FRESH_SOURCE'))"," else if(priority==='FRESH_SOURCE'||Number(control.stale_sources)>0||control.needs?.includes('FRESH_SOURCE'))",'joint obligations reach'],
 ['planning','src/openai-responses.mjs',"prompt.mode==='LONG_HORIZON_PLAN'||control.needs?.includes('LONG_HORIZON_CHECKPOINT_APPROVAL')","prompt.mode==='LONG_HORIZON_PLAN'",'joint obligations reach'],
 ['memory','src/openai-responses.mjs','map(x=>limit(x.text,4096))','map(x=>limit(x.text,250))','joint obligations reach'],
 ['qualifier','src/core.mjs','|reportedly|tomorrow|yesterday|today|currently|formerly|','|','unsupported temporal and reported qualifiers'],
 ['adaptive','src/core.mjs',"observer:!(mode==='ADAPTIVE'&&simple)","observer:true",'complete reference, optional contraction'],
 ['joint_local','src/core.mjs',"const missing=frame.needs.map(n=>priorityDisclosure(n,lang)).filter(note=>note&&!answer.includes(note));","const missing=[];",'local and provider obligations are jointly consumed'],
 ['joint_provider','src/openai-responses.mjs',"for(const need of needs)if(Object.hasOwn(JOINT_DUTIES,need))","for(const need of needs)if(false)",'local and provider obligations are jointly consumed'],
 ['depth','src/core.mjs',"if(e.b===b)return next;","if(e.b===b&&next.length<=4)return next;",'long chains, cycles'],
 ['relevant_freshness','src/core.mjs',"if(path)return answer('UNKNOWN',[],[],path.filter(e=>e.stale));","if(path)return answer('UNKNOWN');",'long chains, cycles'],
 ['signal','src/openai-responses.mjs',"if(m?.kind==='AUDIO_WAVEFORM'&&","if(false&&m?.kind==='AUDIO_WAVEFORM'&&",'consented local signal'],
 ['repair_wire','src/openai-responses.mjs',"if(prompt.repair?.schema==='ikant-edu-repair-request/1'&&typeof prompt.repair.previous_answer","if(false&&prompt.repair?.schema==='ikant-edu-repair-request/1'&&typeof prompt.repair.previous_answer",'optional repair consumes'],
 ['repair_failure','src/core.mjs',"catch(error){if(!experimental)throw error;repairFailed=true;}","catch(error){throw error;}",'optional repair consumes'],
 ['reflective_policy','src/core.mjs',"c.style!=='DETAILED'&&c.operations.length===0&&","c.style!=='DETAILED'&&",'reflective requests cannot be simplified'],
 ['reflective_wire','src/openai-responses.mjs',"if(Array.isArray(operations)&&operations.includes(operation))","if(false)",'reflective requests cannot be simplified'],
 ['diary_binding','src/cognitive-backlog.mjs',"if(matches(prefix)&&validAuxiliarySuffix(input.slice(at)))return prefix;","return prefix;",'exact original request is bound'],
 ['reported_margin','scripts/complete-cognition-evaluation.mjs',"estimate.ci95[0]>-MARGIN","estimate.ci95[0]>-2",'paired noninferiority is separate'],
 ['reported_critical','scripts/complete-cognition-evaluation.mjs',"&&criticalRegressions===0&&criticalFailures===0","",'paired noninferiority is separate'],
 ['reported_answer','scripts/complete-cognition-evaluation.mjs',"&&arm.answer_sha256===sha(arm.answer)","",'reject forged answers'],
 ['reported_resources','scripts/complete-cognition-evaluation.mjs',"&&a.resource_profile_sha256===report.resource_profile_sha256","",'reject forged answers'],
 ['joint_budget','src/core.mjs',"frame.needs.length>(frame.cognition_policy||frame.epistemic_projection?12:8)","frame.needs.length>8",'nine simultaneous duties'],
 ['joint_receipt','src/core.mjs',"result.plan?.mode!==result.central_coherence.baseline_mode||state.last?.mode!==result.plan?.mode||","false||",'nine simultaneous duties'],
 ['canonical_entity','src/core.mjs',"return value.length<=80&&DIALOGUE_ENTITY.test(value)&&!DIALOGUE_RESERVED.test(value)?value:null;","return value.length<=80&&DIALOGUE_ENTITY.test(value)?value:null;",'canonical model queries also respect']
];
const run=pattern=>spawnSync(process.execPath,['--test','--test-name-pattern='+pattern,'test/complete-cognition.test.mjs'],{encoding:'utf8',timeout:60000,maxBuffer:2**21});
for(const [id,path,anchor,lesion,pattern] of attacks){
 const source=readFileSync(path,'utf8');assert.equal(source.split(anchor).length,2,id);
 const green=run(pattern);assert.equal(green.status,0,green.stdout+green.stderr);assert.match(green.stdout,/# pass [1-9]/,id);
 try{
  writeFileSync(path,source.replace(anchor,()=>lesion));
  assert.equal(spawnSync(process.execPath,['--check',path]).status,0,id);
  const red=run(pattern);assert.ok(!red.error&&red.status!==0&&red.stdout.includes('not ok')&&/# fail [1-9]/.test(red.stdout),id+' SURVIVED\n'+red.stdout+red.stderr);
 }finally{writeFileSync(path,source);}
 const restored=run(pattern);assert.equal(restored.status,0,id+restored.stdout+restored.stderr);
 console.log(id+' KILLED');
}
console.log('COMPLETE_COGNITION_PHYSICAL '+attacks.length+'/'+attacks.length);
