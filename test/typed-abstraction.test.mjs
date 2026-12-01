import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {abstractGraph,instantiateGraph,transferGraph,flatTransfer} from '../research/micro-universe/typed-abstraction.mjs';
const path='research/micro-universe/abstraction-probes.json';
const cases=JSON.parse(readFileSync(path,'utf8')).rows;
const projection=x=>({status:x.status,count:x.count});
const normalize=g=>({nodes:g.nodes.map(n=>JSON.stringify(n)).sort(),edges:g.edges.map(e=>JSON.stringify(e)).sort()});
test('Abstraction freeze',()=>{
 const git=(...args)=>execFileSync('git',args,{encoding:'utf8'}).trim();
 assert.equal(git('hash-object',path),'7ece3a67784e837a9e870a391aa00c737b2b312f');
 assert.equal(git('rev-parse','173fe0dbb13120bd18f9bc10e42e03ed5fc3b90f:'+path),'7ece3a67784e837a9e870a391aa00c737b2b312f');
});
for(const r of cases)test('Abstraction '+r.id,()=>{
 const l=abstractGraph(r.left),rr=abstractGraph(r.right),c=transferGraph(r.left,r.right);
 assert.deepEqual(projection(c),r.expected);assert.deepEqual(flatTransfer(r.left,r.right),r.expected);
 assert.equal(l.canonical===rr.canonical,r.expected.count>0);
 assert.deepEqual(normalize(instantiateGraph(l)),normalize(r.left));assert.deepEqual(normalize(instantiateGraph(rr)),normalize(r.right));
 assert.equal(c.authority,0);assert.equal(c.external_truth,false);
 if(r.expected.count===1){
  assert.ok(c.mapping);assert.equal(new Set(Object.values(c.mapping)).size,r.left.nodes.length);
  for(const e of r.left.edges)assert.ok(r.right.edges.some(x=>x.a===c.mapping[e.a]&&x.b===c.mapping[e.b]&&x.relation===e.relation&&x.context===e.context&&x.from===e.from&&x.to===e.to&&x.polarity===e.polarity));
 }else assert.equal(c.mapping,null);
});
test('Abstraction alpha and order',()=>{
 for(const r of cases){
  const g=structuredClone(r.left),m=new Map(g.nodes.map((n,i)=>[n.id,'new'+(g.nodes.length-i)]));
  for(const n of g.nodes)n.id=m.get(n.id);
  for(const e of g.edges){e.a=m.get(e.a);e.b=m.get(e.b);}
  g.nodes.reverse();g.edges.reverse();
  assert.equal(abstractGraph(g).canonical,abstractGraph(r.left).canonical);
 }
});
test('Abstraction invalid interval and roundtrip drift',()=>{
 const g=structuredClone(cases[0].left);g.edges[0].from=3;assert.throws(()=>abstractGraph(g),/INVALID_RELATION/);
 const a=abstractGraph(cases[0].left);a.instance.edges[0].polarity=false;assert.throws(()=>instantiateGraph(a),/ABSTRACTION_DRIFT/);
});
test('Abstraction paired development ledger',()=>{
 let b=0,c=0,wins=0,losses=0;
 for(const r of cases){
  const x=JSON.stringify(projection(transferGraph(r.left,r.right)))===JSON.stringify(r.expected);
  const y=JSON.stringify(flatTransfer(r.left,r.right))===JSON.stringify(r.expected);
  b+=Number(y);c+=Number(x);wins+=Number(x&&!y);losses+=Number(y&&!x);
 }
 console.log('ABSTRACTION_WITNESS '+[cases.length,b,c,wins,losses].join('/'));
});
