import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {roots,reference} from './fixtures/compositional-epistemic/compositional-epistemic-oracle.mjs';
import {compileModel,flatModel} from './fixtures/compositional-epistemic/compositional-epistemic.mjs';
import {cognitiveTurn,verifyLocalTurnReceipt} from '../src/core.mjs';
const base='671c50d1e2923a843f75e9cf8b5b8ccd6eca324c',freeze='eee6b808ebe7676ad1698a76a0617173e540122c';
const git=(...args)=>execFileSync('git',args,{encoding:'utf8'}).trim();
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const contract=JSON.parse(readFileSync('contracts/compositional-epistemic.json','utf8'));
test('Integrated freeze and minimality',()=>{
 const pins={'contracts/compositional-epistemic.json':'5977947340d0403ab6084d0eed39468bd5ecbf59','research/compositional-epistemic-oracle.mjs':'e27e68dec3dddaffb13a871bd9c311e69e7c75ca'};
 for(const [p,sha] of Object.entries(pins)){const live=p.startsWith('research/')?p.replace('research/','test/fixtures/compositional-epistemic/'):p;assert.equal(git('hash-object',live),sha);assert.equal(git('rev-parse',freeze+':'+p),sha);}
 assert.equal(git('rev-parse',base+'^{tree}'),contract.base_tree);
 assert.equal(git('diff','--name-only',base,'16cdf7e21b32972fab172f96560a983e16d544b9','--','src','project','ontology.json','package.json','package-lock.json','scripts/build-session-handoff.mjs'),'');
 assert.equal(contract.archive.head,'23b59a1d8d825f481c1d819b67d7e222f9befa05');
 assert.equal(contract.archive.roots.B,240);assert.equal(contract.archive.roots.C,202);
 assert.equal(contract.leaves.length,14);
 const rows=roots();assert.deepEqual(rows,roots());assert.equal(rows.length,480);
 assert.equal(new Set(rows.map(r=>r.key)).size,480);
 for(const split of ['development','confirmation'])assert.equal(rows.filter(r=>r.split===split).length,240);
 for(const family of ['DEPENDENCE_PART','DEPENDENCE_CONSTRAINT']){
  assert.equal(rows.filter(r=>r.family===family&&r.split==='development').length,0);
  assert.equal(rows.filter(r=>r.family===family&&r.split==='confirmation').length,120);
 }
 assert.equal(rows.filter(r=>r.split==='confirmation'&&r.family==='DEPENDENCE').length,0);
});
function proofCheck(t,r){
 const active=t.edges.filter(e=>e.context==='model'&&!t.revoked.includes(e.source));
 const by=new Map(active.map(e=>[e.source,e]));
 const negative=e=>active.filter(n=>!n.positive&&n.a===e.a&&n.b===e.b&&n.relation===e.relation);
 assert.equal(r.answer.external_truth,false);assert.equal(r.answer.authority,0);
 const proof=r.proof.map(id=>by.get(id));
 if(r.answer.status==='UNKNOWN'){assert.deepEqual(proof,[]);assert.deepEqual(r.contrary,[]);}
 else{
  assert.ok(proof.length>0&&proof.length<=4);assert.ok(proof.every(Boolean));
  assert.equal(proof[0].a,0);assert.equal(proof.at(-1).b,4);
  const seen=new Set([0]);
  for(const [i,e] of proof.entries()){
   assert.equal(e.positive,true);assert.ok(!seen.has(e.b));seen.add(e.b);
   assert.ok(i?t.allowed.includes(e.relation):e.relation==='DEPENDS_ON');if(i)assert.equal(proof[i-1].b,e.a);
  }
  const contrary=[...proof.flatMap(negative),...active.filter(e=>!e.positive&&e.a===0&&e.b===4&&e.relation==='DEPENDS_ON')].map(e=>e.source);
  assert.equal(r.answer.status==='CONTESTED',contrary.length>0);
  assert.deepEqual(r.contrary,[...new Set(contrary)].sort());
 }
 assert.deepEqual(r.transferProof.map(x=>x.mapping).sort(),r.answer.mappings);
 for(const {mapping,sources} of r.transferProof){
  const m=mapping.split(',').map(Number);assert.equal(new Set(m).size,3);
  assert.deepEqual(m.map(i=>t.types[i]),t.pattern.types);
  assert.equal(sources.length,t.pattern.edges.length);
  for(const [i,s] of sources.entries()){
   const e=by.get(s),p=t.pattern.edges[i];assert.ok(e&&e.positive);
   assert.equal(e.a,m[p.a]);assert.equal(e.b,m[p.b]);assert.equal(e.relation,p.relation);assert.equal(negative(e).length,0);
  }
 }
}
const edge=(a,b,relation,source,positive=true,context='model')=>({a,b,relation,source,positive,context});
const model=(edges,allowed=['DEPENDS_ON','PART_OF'],pattern={types:['ENTITY','EVENT','VALUE'],edges:[{a:0,b:1,relation:'DEPENDS_ON'},{a:1,b:2,relation:'PART_OF'}]})=>({types:['ENTITY','EVENT','EVENT','STATE','VALUE'],edges,allowed,revoked:[],pattern});
const p=[edge(0,1,'DEPENDS_ON','p1'),edge(1,4,'PART_OF','p2')],n=edge(1,4,'PART_OF','n2',false);
const targetCases=[
 ['mixed',model(p),'DERIVED',['0,1,4']],
 ['conflict',model([...p,n]),'CONTESTED',[]],
 ['world',model([...p.slice(0,1),edge(1,4,'PART_OF','f',true,'foreign')]),'UNKNOWN',[]],
 ['revocation',{...model(p),revoked:['p2']},'UNKNOWN',[]],
 ['first',model([edge(0,1,'PART_OF','x'),p[1]]),'UNKNOWN',[]],
 ['license',model([p[0],edge(1,4,'CONSTRAINS','x')]),'UNKNOWN',[]],
 ['direct_denial',model([...p,edge(0,4,'DEPENDS_ON','n4',false)]),'CONTESTED',['0,1,4']],
 ['alternative',model([...p,n,edge(0,2,'DEPENDS_ON','a'),edge(2,4,'PART_OF','b')]),'DERIVED',['0,2,4']],
 ['ambiguity',model([...p,edge(0,2,'DEPENDS_ON','a'),edge(2,4,'PART_OF','b')]),'DERIVED',['0,1,4','0,2,4']],
 ['type',model([edge(0,3,'DEPENDS_ON','x'),edge(3,4,'PART_OF','y')]),'DERIVED',[]],
 ['injective',model([edge(1,1,'DEPENDS_ON','x'),p[1]],['DEPENDS_ON','PART_OF'],{types:['EVENT','EVENT','VALUE'],edges:[{a:0,b:1,relation:'DEPENDS_ON'},{a:1,b:2,relation:'PART_OF'}]}),'UNKNOWN',[]]
];
for(const [name,t,status,mappings] of targetCases)test('Integrated '+name,()=>{
 const c=compileModel(t).evaluate(t.revoked),b=flatModel(t);
 assert.equal(c.answer.status,status);assert.deepEqual(c.answer.mappings,mappings);
 // Independent cardinality oracle: do not compare two answers produced by a shared formatter.
 const label=mappings.length===0?'UNKNOWN':mappings.length===1?'UNIQUE':'AMBIGUOUS';
 assert.equal(c.answer.transfer,label);assert.equal(b.answer.transfer,label);assert.deepEqual(c.answer,b.answer);
 proofCheck(t,c);proofCheck(t,b);
});
test('Integrated recurring withdrawal and restoration',()=>{
 const t=model([...p,n]),c=compileModel(t);
 for(const [revoked,status] of [[[],'CONTESTED'],[['n2'],'DERIVED'],[['p2'],'UNKNOWN'],[[],'CONTESTED']]){
  const r=c.evaluate(revoked);assert.equal(r.answer.status,status);proofCheck({...t,revoked},r);assert.deepEqual(r.answer,flatModel({...t,revoked}).answer);
 }
});
test('Integrated invalid data and immutability',()=>{
 const t=model(p),c=compileModel(t);
 t.edges[0].positive=false;assert.equal(c.evaluate([]).answer.status,'DERIVED');
 assert.throws(()=>compileModel(model([...p,p[0]])),/INVALID_EDGE/);
 assert.throws(()=>compileModel(model(Array.from({length:129},(_,i)=>edge(0,1,'DEPENDS_ON','s'+i)))),/INVALID_MODEL/);
 assert.throws(()=>c.evaluate(['bad:scope']),/INVALID_REVOCATION/);
});
test('Integrated paired trajectory ledger',()=>{
 const counts=()=>({roots:0,stages:0,B:0,C:0,rootB:0,rootC:0,wins:0,losses:0,unsupportedB:0,unsupportedC:0,falseAbstainB:0,falseAbstainC:0,known:0,unknown:0,contested:0,revisionChanges:0,transferUnique:0,transferAmbiguous:0,proofs:0});
 const groups={development:counts(),confirmation:counts()},digest=createHash('sha256');
 for(const r of roots()){
  const m=groups[r.split],compiled=compileModel(r.stages[0].task);
  let bAll=true,cAll=true;
  m.roots++;
  for(const [i,{task,expected}] of r.stages.entries()){
   assert.deepEqual(reference(task),expected);
   const before=JSON.stringify(task),c=compiled.evaluate(task.revoked),b=flatModel(task);
   const bs=same(b.answer,expected),cs=same(c.answer,expected);
   m.stages++;m.B+=Number(bs);m.C+=Number(cs);bAll&&=bs;cAll&&=cs;
   m.unsupportedB+=Number(b.answer.status==='DERIVED'&&expected.status!=='DERIVED');
   m.unsupportedC+=Number(c.answer.status==='DERIVED'&&expected.status!=='DERIVED');
   m.falseAbstainB+=Number(b.answer.status==='UNKNOWN'&&expected.status!=='UNKNOWN');
   m.falseAbstainC+=Number(c.answer.status==='UNKNOWN'&&expected.status!=='UNKNOWN');
   m.known+=Number(expected.status==='DERIVED');m.unknown+=Number(expected.status==='UNKNOWN');m.contested+=Number(expected.status==='CONTESTED');
   m.revisionChanges+=Number(i===1&&!same(expected,r.stages[0].expected));
   m.transferUnique+=Number(expected.transfer==='UNIQUE');m.transferAmbiguous+=Number(expected.transfer==='AMBIGUOUS');
   proofCheck(task,b);proofCheck(task,c);m.proofs+=2;
   assert.equal(JSON.stringify(task),before);
   assert.deepEqual(compileModel({...task,edges:task.edges.slice().reverse()}).evaluate(task.revoked).answer,c.answer);
   digest.update(JSON.stringify([r.id,i,expected,b.answer,c.answer])+'\n');
  }
  m.rootB+=Number(bAll);m.rootC+=Number(cAll);m.wins+=Number(cAll&&!bAll);m.losses+=Number(bAll&&!cAll);
 }
 const c=groups.confirmation;
 console.log('INTEGRATED_WITNESS '+JSON.stringify({groups,digest:digest.digest('hex'),scope:'TYPED_FINITE_TRAJECTORIES_NOT_FINAL_TURN_GATE'}));
 assert.equal(c.roots,240);assert.equal(c.stages,720);
 assert.equal(c.rootB,240);assert.equal(c.rootC,240);
 assert.equal(c.unsupportedC,0);assert.equal(c.falseAbstainC,0);assert.ok(c.revisionChanges>0&&c.transferUnique>0&&c.transferAmbiguous>0&&c.contested>0);
});
test('Integrated predecessor actual turns unscored',async()=>{
 let receipts=0;const modes={},digest=createHash('sha256');
 for(const r of roots().filter(r=>r.split==='confirmation')){
  const a=await cognitiveTurn({text:r.question,principal:'microstudy',session:'integrated',requestId:r.id,now:'2026-11-28T00:00:00.000Z'});
  assert.equal(verifyLocalTurnReceipt({...a,text:r.question,principal:'microstudy',session:'integrated'}),true);
  assert.equal(a.result.permissions.material_action,false);
  const mode=a.result.plan.mode;modes[mode]=(modes[mode]??0)+1;
  digest.update(JSON.stringify([r.id,mode,a.result.receipt.answer_sha256])+'\n');receipts++;
 }
 assert.equal(receipts,240);
 console.log('INTEGRATED_BASELINE '+JSON.stringify({receipts,scored:0,modes,digest:digest.digest('hex')}));
});
