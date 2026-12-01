import test from 'node:test';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {world,expected,variant,targeted} from '../research/micro-universe/epistemic-oracle.mjs';
import {governed,flatGoverned} from '../research/micro-universe/epistemic-composition.mjs';
import {probe} from '../research/micro-universe/typed-probe.mjs';
import {simple} from '../research/micro-universe/simple-comparator.mjs';
const git=(...args)=>execFileSync('git',args,{encoding:'utf8'}).trim();
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
test('Epistemic freeze and no production promotion',()=>{
 assert.equal(git('hash-object','research/micro-universe/epistemic-oracle.mjs'),'2f8245e3ff6bbed522d7849ee2b67dd4121fbc5d');
 assert.equal(git('hash-object','research/micro-universe/epistemic-protocol.json'),'1feaeca2b286685b4e912c78394b861bf07cc6d1');
 assert.equal(git('rev-parse','7ab04ed2423356a6244b016890bc0cc405727588:research/micro-universe/epistemic-oracle.mjs'),'2f8245e3ff6bbed522d7849ee2b67dd4121fbc5d');
 assert.equal(git('diff','--name-only','671c50d1e2923a843f75e9cf8b5b8ccd6eca324c','HEAD','--','src','project','ontology.json','package.json','package-lock.json'),'');
});
function witness(t,a){
 assert.equal(a.authority,0);assert.equal(a.external_truth,false);
 if(['DERIVED','CONTESTED'].includes(a.status)){
  assert.equal(a.proof[0].a,t.a);assert.equal(a.proof.at(-1).b,t.b);assert.ok(a.proof.length<=4);
  for(const [i,e] of a.proof.entries()){assert.ok(t.edges.some(x=>same(x,e)));assert.equal(e.polarity,true);assert.equal(e.world,t.world);assert.ok(!t.revoked.includes(e.source));if(i)assert.equal(a.proof[i-1].b,e.a);}
  const opposing=t.edges.filter(e=>e.world===t.world&&!t.revoked.includes(e.source)&&!e.polarity&&(e.a===t.a&&e.b===t.b||a.proof.some(p=>p.a===e.a&&p.b===e.b)));
  assert.equal(a.status==='CONTESTED',opposing.length>0);
  assert.ok(opposing.every(e=>a.contrary.some(x=>same(x,e))));
  assert.ok(a.contrary.every(e=>opposing.some(x=>same(x,e))));
 }else{assert.deepEqual(a.proof,[]);assert.deepEqual(a.contrary,[]);}
}
for(const [name,t,label] of targeted)test('Epistemic '+name,()=>{
 const before=JSON.stringify(t),a=governed(t);
 assert.equal(a.status,label);assert.equal(flatGoverned(t),label);witness(t,a);assert.equal(JSON.stringify(t),before);
});
test('Epistemic exhaustive finite worlds',()=>{
 const counts={A:0,B:0,C:0,D:0,wins:0,losses:0,worlds:4096,evaluations:0,unknown:0,contested:0,derived:0};
 for(let i=0;i<4096;i++){
  const {states,task}=world(i),label=expected(states);
  for(let k=0;k<4;k++){
   const t=variant(task,k),a=governed(t),b=flatGoverned(t);
   const p=probe(t).status,s=simple(t).status;
   counts.A+=Number(p===label);counts.B+=Number(s===label);counts.C+=Number(a.status===label);counts.D+=Number(b===label);
   counts.wins+=Number(a.status===label&&b!==label);counts.losses+=Number(a.status!==label&&b===label);
   counts.evaluations++;counts[label.toLowerCase()]++;
   assert.equal(a.status,label,'candidate '+i+'/'+k);assert.equal(b,label,'flat '+i+'/'+k);witness(t,a);
  }
 }
 console.log('EPISTEMIC_WITNESS '+JSON.stringify(counts));
 assert.equal(counts.evaluations,16384);
});
test('Epistemic budget and invalid world',()=>{
 const t={kind:'compose',a:'a',b:'missing',world:'w',relation:'DEPENDS_ON',revoked:[],edges:Array.from({length:60},(_,i)=>({a:'a',b:'n'+i,relation:'DEPENDS_ON',source:'s',world:'w',polarity:true}))};
 assert.equal(governed(t).status,'BUDGET_EXCEEDED');
 assert.throws(()=>governed({...t,edges:[{...t.edges[0],polarity:'yes'}]}),/INVALID_EDGE/);
});
