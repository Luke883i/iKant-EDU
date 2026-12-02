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
 ['adaptive','src/core.mjs',"observer:!(mode==='ADAPTIVE'&&simple)","observer:true",'complete reference, optional contraction']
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
