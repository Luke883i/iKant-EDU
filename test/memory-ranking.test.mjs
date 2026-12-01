import test,{after} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,unlinkSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {join} from 'node:path';
import * as core from '../src/core.mjs';
import {makeFixture} from '../scripts/semantic-mutation-campaigns.mjs';
import {root,mutation,labels} from '../scripts/cognitive-relevance-protocol.mjs';
const ROOT=fileURLToPath(new URL('../',import.meta.url));
const contract=JSON.parse(readFileSync(join(ROOT,'contracts/memory-ranking.json'),'utf8'));
const git=(...args)=>execFileSync('git',args,{cwd:ROOT,encoding:'utf8'});
// Load the authentic predecessor, not a separately reimplemented baseline.
const previousPath=join(ROOT,'src','.memory-ranking-baseline-'+process.pid+'.mjs');
assert.equal(git('rev-parse',contract.base+':src/core.mjs').trim(),contract.predecessor_core_blob);
writeFileSync(previousPath,git('show',contract.base+':src/core.mjs'),{flag:'wx'});
after(()=>unlinkSync(previousPath));
const prior=await import(pathToFileURL(previousPath).href);
const relation=(q,h)=>core.compareBoundedPropositions(q,h.text);
const known=(q,h)=>['EQUIVALENT','CONTRADICTORY'].includes(relation(q,h));
const canonical=hits=>[...hits].sort((a,b)=>a.id.localeCompare(b.id));
const P='ranking',S='one',NOW='2026-12-01T12:00:00.000Z';
function memory(){
 let s=core.initialState(P,S);
 for(const [id,text] of [['opposite','Service atlas is not available'],['target','Service atlas is available'],['noise','Service atlas is available yesterday'],['other','Service orion is available']])
  s=core.recordMemory(s,{id,text,supports:[]},P,S).state;
 return s;
}
const QUERY='Explain service atlas is available';
test('Ranking frozen oracle: pinned source and historical studies',()=>{
 assert.equal(git('hash-object','test/memory-ranking.test.mjs').trim(),contract.oracle_blob);
 for(const [p,sha] of Object.entries(contract.historical_blobs))assert.equal(git('hash-object',p).trim(),sha);
 assert.equal(contract.external,'BLOCKED_EXTERNAL');
});
test('Ranking native: polarity ordering improves, membership and scores remain exact',()=>{
 const s=memory(),before=JSON.stringify(s);
 const a=prior.retrieveGraph(s,QUERY),b=core.retrieveGraph(s,QUERY);
 assert.equal(a[0].id,'opposite','predecessor must exhibit the rank defect');
 assert.equal(b[0].id,'target');
 assert.deepEqual(canonical(b),canonical(a));
 assert.ok(b.some(h=>h.id==='opposite'));assert.ok(b.some(h=>h.id==='noise'));
 assert.equal(JSON.stringify(s),before);
});
test('Ranking preservation: unknown syntax, unknown slots, limits and graph ablation',()=>{
 const s=memory();
 for(const q of ['Explain service atlas can currently be used','A witness quoted Service atlas is available','Explain invoice atlas is overdue',QUERY]){
  for(const limit of [1,2,4,8]){
   const a=prior.retrieveGraph(s,q,{limit}),b=core.retrieveGraph(s,q,{limit});
   assert.deepEqual(canonical(a),canonical(b));
   a.forEach((h,i)=>{if(!known(q,h))assert.deepEqual(b[i],h);});
   if(core.compareBoundedPropositions(q,q)==='UNKNOWN')assert.deepEqual(a,b);
   assert.deepEqual(prior.retrieveGraph(s,q,{limit,ablateGraph:true}),core.retrieveGraph(s,q,{limit,ablateGraph:true}));
  }
 }
});
test('Ranking paired corpus: complete semantic geometries, no lost episodes, no first-rank regression',()=>{
 let cases=0,win=0,loss=0,labeled=0;
 // 72 consecutive roots exhaust the 3 entity types x 3 relations x 8 contexts.
 for(let i=0;i<72;i++){
  const r=root(i),s=makeFixture('retrieval',r),before=JSON.stringify(s);
  for(let v=0;v<100;v++){
   const m=mutation(r,v),q=m.query,label=labels('retrieval',r,m);
   for(const limit of [1,4,8]){
    const a=prior.retrieveGraph(s,q,{limit}),b=core.retrieveGraph(s,q,{limit});cases++;
    assert.deepEqual(canonical(a),canonical(b),'lost or added episode');
    a.forEach((h,j)=>{if(!known(q,h))assert.deepEqual(b[j],h,'unknown slot displaced');});
    if(label===null)continue;
    labeled++;
    const score=h=>label.first.length?label.first.includes(h[0]?.id):h.length===0;
    win+=Number(!score(a)&&score(b));loss+=Number(score(a)&&!score(b));
   }
  }
  assert.equal(JSON.stringify(s),before);
 }
 assert.equal(cases,21600);assert.equal(labeled,11880);assert.ok(win>0,'NO_RANK_GAIN');assert.equal(loss,0,'RANK_REGRESSION');
 console.log('RANKING_PAIRED '+[cases,labeled,win,loss].join('/'));
});
test('Ranking turn: existing core consumes order, receipt and provider consent are preserved',async()=>{
 const s=memory(),before=structuredClone(s);
 const run=(owner,opts={})=>owner.cognitiveTurn({text:QUERY,state:structuredClone(s),principal:P,session:S,now:NOW,...opts});
 const a=await run(prior),b=await run(core);
 assert.equal(a.result.plan.attention[0],'opposite');assert.equal(b.result.plan.attention[0],'target');
 assert.equal(a.result.plan.mode,b.result.plan.mode);
 assert.deepEqual(a.result.permissions,b.result.permissions);
 assert.equal(b.result.permissions.material_action,false);
 assert.equal(core.verifyLocalTurnReceipt({...b,text:QUERY,principal:P,session:S}),true);
 assert.deepEqual(b.state.claims,a.state.claims);assert.deepEqual(b.state.episodes,a.state.episodes);
 assert.deepEqual(s,before);
 for(const shareMemoryWithProvider of [false,true]){
  let captured;
  const out=await run(core,{shareMemoryWithProvider,provider:async prompt=>{captured=prompt;return 'Local test answer, not externally verified.';}});
  assert.ok(captured);assert.equal(out.result.provider_memory_shared,shareMemoryWithProvider);
  if(shareMemoryWithProvider)assert.equal(captured.context[0].support,'target');
  else assert.deepEqual(captured.context,[]);
  assert.equal(core.verifyLocalTurnReceipt({...out,text:QUERY,principal:P,session:S}),true);
 }
});
