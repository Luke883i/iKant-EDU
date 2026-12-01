import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {probe} from '../research/micro-universe/typed-probe.mjs';
import {simple} from '../research/micro-universe/simple-comparator.mjs';
import {cognitiveTurn,verifyLocalTurnReceipt} from '../src/core.mjs';
const dir='research/micro-universe/';
const read=p=>JSON.parse(readFileSync(dir+p,'utf8'));
const frozen=read('development-probes.json');
const git=(...args)=>execFileSync('git',args,{encoding:'utf8'}).trim();
const projection=x=>({status:x.status,value:x.value});
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
test('Probe source: exact historical design and freeze, no production change',()=>{
 const pins={'contract.json':'2b646daf4ca32a8f4ed1710c5995b4f4305a10b6','validation-protocol.json':'79220127644d5653f6e807686b90af59e0264c03','design-space.json':'e3769c1ccf469e7efae31c8af18ef42aa2b232de','design-ledger.json':'b3a776c854082c88eb8b7136357ee4051a540383','evaluate-designs.mjs':'2cac1f375b19ccc24fd93ea85c6475d7a13ecb1c','assumption-sensitivity.json':'fdf0287f351d8df492bb896a6fd1033daf6975c3','development-task-packet.json':'8e8769071c59f741f12d8bfc3687853e425f28f5'};
 for(const [p,sha] of Object.entries(pins))assert.equal(git('hash-object',dir+'design/'+p),sha);
 assert.equal(git('hash-object',dir+'development-probes.json'),'e350e3334406c8422e7ccb23e9ebc3137a5bb7ec');
 assert.equal(git('rev-parse',frozen.base+'^{tree}'),frozen.base_tree);
 assert.equal(git('diff','--name-only',frozen.base,'HEAD','--','src','project','ontology.json','package.json','package-lock.json','scripts/build-session-handoff.mjs'),'');
 const c=read('design/contract.json');assert.equal(c.leaves.length,20);
 for(const [p,sha] of Object.entries(c.basis.source_blobs))assert.equal(git('hash-object',p),sha);
 assert.equal(frozen.scope,'AUTHOR_TYPED_DEVELOPMENT_ONLY_NOT_CONFIRMATORY');
 const m=read('design/design-space.json'),l=read('design/design-ledger.json');
 const eligible=[m.representation,m.inference,m.delivery].map((xs,i)=>xs.filter(x=>m.required[i].every(k=>x.features.includes(k))&&x.cost.slice(0,3).every(n=>n===0)).map(x=>x.id));
 assert.equal(l.rows.length,1000);assert.equal(new Set(l.rows.map(x=>x.id)).size,1000);
 assert.deepEqual(l.rows.filter(x=>x.admissible).map(x=>x.id).sort(),eligible[0].flatMap(a=>eligible[1].flatMap(b=>eligible[2].map(c=>[a,b,c].join('-')))).sort());
 assert.equal(l.selected.id,'R03-I04-D03');
 assert.equal(frozen.rows.length,32);assert.equal(new Set(frozen.rows.map(x=>x.id)).size,32);
 assert.equal(new Set(frozen.rows.map(x=>x.domain)).size,8);
});
for(const r of frozen.rows)test('Probe fixture '+r.id,()=>{
 const before=JSON.stringify(r.task),a=probe(r.task),b=simple(r.task);
 assert.deepEqual(projection(a),r.expected);assert.deepEqual(b,r.expected);
 assert.equal(a.authority,0);assert.equal(a.external_truth,false);assert.equal(JSON.stringify(r.task),before);
 if(r.task.kind==='compose'&&a.status==='DERIVED'){
  assert.equal(a.proof[0].a,r.task.a);assert.equal(a.proof.at(-1).b,r.task.b);
  for(const [i,e] of a.proof.entries()){
   assert.ok(r.task.edges.some(x=>same(x,e)));assert.equal(e.world,r.task.world);assert.equal(e.polarity,true);
   assert.ok(!r.task.revoked.includes(e.source));assert.equal(e.relation,r.task.relation);
   if(i)assert.equal(a.proof[i-1].b,e.a);
  }
  assert.ok(a.proof.length<=4);
 }
 if(r.task.kind==='analogy'&&a.status==='DERIVED'){
  assert.equal(a.proof.length,r.task.left.length);
  for(const {left,right} of a.proof){
   assert.equal(right.a,r.task.mapping[left.a]);assert.equal(right.b,r.task.mapping[left.b]);
   assert.equal(right.relation,left.relation);assert.equal(right.polarity,left.polarity);assert.equal(right.world,r.task.world);
   assert.ok(r.task.right.some(x=>same(x,right)));
  }
 }
 if(r.task.kind==='dialectic')for(const e of a.proof){
  assert.ok(r.task.edges.some(x=>same(x,e)));assert.equal(e.world,r.task.world);assert.equal(e.b,r.task.claim);assert.ok(!r.task.revoked.includes(e.source));assert.equal(e.polarity,true);assert.ok(['SUPPORTS','OPPOSES'].includes(e.relation));
 }
});
test('Probe invalid type and bounds',()=>{
 const r=structuredClone(frozen.rows[0].task);
 r.edges[0].relation='UNTRUSTED';assert.throws(()=>probe(r),/INVALID_TYPED_PROBE/);
 const n=structuredClone(frozen.rows[0].task);n.edges=Array.from({length:129},()=>n.edges[0]);assert.throws(()=>probe(n),/INVALID_TYPED_PROBE/);
 const x=structuredClone(frozen.rows.find(x=>x.id==='funding').task);
 x.rules.push({...x.rules[0]});assert.throws(()=>probe(x),/INVALID_TYPED_PROBE/);
 const a={kind:'compose',a:'start',b:'missing',relation:'DEPENDS_ON',world:'w',revoked:[],edges:Array.from({length:60},(_,i)=>({a:'start',b:'node'+i,relation:'DEPENDS_ON',source:'s',world:'w',polarity:true}))};
 assert.equal(probe(a).status,'BUDGET_EXCEEDED');
});
test('Probe paired projection ledger and real predecessor turns (not scored)',async()=>{
 let b=0,c=0,wins=0,losses=0,receipt=0;
 for(const r of frozen.rows){
  const bb=same(simple(r.task),r.expected),cc=same(projection(probe(r.task)),r.expected);
  b+=Number(bb);c+=Number(cc);wins+=Number(cc&&!bb);losses+=Number(bb&&!cc);
  const a=await cognitiveTurn({text:r.question,principal:'microstudy',session:'probe',requestId:r.id,now:'2026-11-28T00:00:00.000Z'});
  assert.equal(verifyLocalTurnReceipt({...a,text:r.question,principal:'microstudy',session:'probe'}),true);
  assert.equal(a.result.permissions.material_action,false);
  receipt++;
  console.log('BASELINE_WITNESS '+JSON.stringify({id:r.id,mode:a.result.plan.mode,answer_sha256:a.result.receipt.answer_sha256}));
 }
 console.log('MICRO_WITNESS '+JSON.stringify({roots:frozen.rows.length,B:b,C:c,wins,losses,native_receipts:receipt,confirmatory:0,promotion:'NOT_AUTHORIZED'}));
});

// Post-prototype adversarial diagnosis, deliberately outside the frozen
// development score. This is not a confirmation fixture or a voting success
// of the cognitive capability. It checks that a discrepancy cannot promote C.
test('Probe adversarial contradiction witness (diagnostic only)',()=>{
 const t={kind:'compose',a:'x',b:'z',relation:'DEPENDS_ON',world:'w',revoked:[],edges:[
  {a:'x',b:'y',relation:'DEPENDS_ON',source:'s1',world:'w',polarity:true},
  {a:'y',b:'z',relation:'DEPENDS_ON',source:'s2',world:'w',polarity:true},
  {a:'y',b:'z',relation:'DEPENDS_ON',source:'s3',world:'w',polarity:false}]};
 // The full contract preserves unresolved contrary evidence; a positive
 // derivation is not an adequate answer to this adversarial task.
 const expected=['UNKNOWN','CONTESTED'],a=probe(t),b=simple(t);
 const c_ok=expected.includes(a.status),b_ok=expected.includes(b.status);
 const gate=JSON.parse(readFileSync('contracts/micro-universe-research-gate.json','utf8'));
 assert.equal(gate.production_integration,'NOT_AUTHORIZED_BY_EVIDENCE');
 console.log('MICRO_ADVERSARIAL '+JSON.stringify({id:'contested_dependency',expected,C:a.status,B:b.status,C_pass:c_ok,B_pass:b_ok,scope:'POST_PROTOTYPE_DIAGNOSIS_NOT_CONFIRMATION'}));
});
