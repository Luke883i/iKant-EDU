import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {makeCorpus} from '../research/micro-universe/corpus-reference.mjs';
import {evaluateReference} from '../research/micro-universe/variant-reference.mjs';
import {OPERATORS,variantsFor} from '../research/micro-universe/corpus-variants.mjs';
const dir='research/micro-universe/';
const read=p=>JSON.parse(readFileSync(dir+p,'utf8'));
const git=(...args)=>execFileSync('git',args,{encoding:'utf8'}).trim();
const strata=['composition','analogy','dialectic','intervention'];
const rows=strata.flatMap(s=>read('corpus/'+s+'.json').rows);
const pins={'corpus-reference.mjs':'7be819c7cd7f4ca85d779da5560469498fd87196','corpus/composition.json':'36ee94b466f4868d8965b75a6a13c63d948dd918','corpus/analogy.json':'8c0c7f67a688421e8ed5cbc65cbdc39159ba7802','corpus/dialectic.json':'14d3207e2445215757a37fabb28deacaf3cbc2fb','corpus/intervention.json':'38b60d263528c0494d8d5549daef1c806409340a','corpus-freeze.json':'7e05bcccbacf76b16ae5cd093707877d65dd1e7f','variant-reference.mjs':'7f3681d49123754776cf3139c24ef445a9a32112','corpus-variants.mjs':'5484a3b912005a5950d705e9bcef838baf36c567'};
test('Corpus source freeze and reproducibility',()=>{
 for(const [p,sha] of Object.entries(pins))assert.equal(git('hash-object',dir+p),sha,p);
 const frozen='8cc6eca52d311729d5e74fac463bd4325ed0aa41';
 for(const [p,sha] of Object.entries(pins).slice(0,6))assert.equal(git('rev-parse',frozen+':'+dir+p),sha);
 assert.deepEqual(makeCorpus().rows,rows);
 const original=readFileSync(dir+'corpus-reference.mjs','utf8'),variant=readFileSync(dir+'variant-reference.mjs','utf8');
 const start=original.indexOf(' function compositionReference(t){'),end=original.indexOf(' function composition(split,i){');
 assert.ok(start>=0&&end>start);assert.ok(variant.includes(original.slice(start,end)));
});
test('Corpus structural uniqueness and split integrity',()=>{
 const m=read('corpus-freeze.json'),c=read('design/contract.json');
 assert.equal(c.leaves.length,20);assert.equal(rows.length,480);
 assert.equal(new Set(rows.map(r=>r.id)).size,480);
 assert.equal(new Set(rows.map(r=>r.structure_key)).size,480);
 assert.equal(new Set(rows.map(r=>r.question)).size,480);
 assert.equal(rows.filter(r=>r.split==='development').length,240);
 assert.equal(rows.filter(r=>r.split==='confirmation').length,240);
 assert.equal(rows.filter(r=>m.heldout_domains.includes(r.domain)).length,120);
 for(const d of m.domains){
  assert.equal(rows.filter(r=>r.domain===d).length,60);
  assert.equal(rows.filter(r=>r.domain===d&&r.split==='development').length,m.heldout_domains.includes(d)?0:40);
 }
 for(const s of strata)for(const split of ['development','confirmation'])assert.equal(rows.filter(r=>r.stratum===s&&r.split===split).length,60);
 for(const f of m.heldout_schema_combinations){
  assert.equal(rows.filter(r=>r.task.family===f&&r.split==='development').length,0);
  assert.ok(rows.some(r=>r.task.family===f&&r.split==='confirmation'));
 }
 for(const r of rows){assert.deepEqual(evaluateReference(r.task),r.expected);assert.equal(r.expected.world_truth,false);assert.ok(r.question.length<=4096);}
});
test('Corpus derived variants complete labeled replay',()=>{
 const digest=createHash('sha256'),ids=new Set(),counts=Object.fromEntries(OPERATORS.map(x=>[x,0])),labelChanges=Object.fromEntries(OPERATORS.map(x=>[x,0]));
 let dev=0,confirm=0,changed=0,invariant=0,worldClaims=0;
 for(const r of rows){
  const before=JSON.stringify(r),variants=[...variantsFor(r)],texts=new Set();
  assert.equal(variants.length,60);
  for(const v of variants){
   assert.equal(v.root,r.id);assert.equal(v.split,r.split);assert.ok(!ids.has(v.id));ids.add(v.id);
   assert.ok(!texts.has(v.question),'Duplicate rendering: '+v.id);texts.add(v.question);
   assert.ok(v.question.length<=4096,'Text bound: '+v.id);
   assert.deepEqual(v.expected,evaluateReference(v.task));
   assert.equal(v.changed_model,JSON.stringify(v.task)!==JSON.stringify(r.task),'Model change: '+v.id);
   assert.equal(v.changed_label,JSON.stringify(v.expected)!==JSON.stringify(r.expected));
   if(!v.changed_model){assert.deepEqual(v.expected,r.expected);invariant++;}
   if(v.changed_label){changed++;labelChanges[v.operator]++;}
   if(v.expected.world_truth!==false)worldClaims++;
   counts[v.operator]++;if(v.split==='development')dev++;else confirm++;
   digest.update(JSON.stringify(v)+'\n');
  }
  assert.equal(JSON.stringify(r),before);
 }
 assert.equal(ids.size,28800);assert.equal(dev,14400);assert.equal(confirm,14400);
 assert.equal(worldClaims,0);assert.ok(changed>0&&invariant>0);
 for(const op of OPERATORS)assert.equal(counts[op],2400);
 const d=digest.digest('hex');
 console.log('CORPUS_WITNESS '+JSON.stringify({roots:rows.length,development:240,confirmation:240,heldout:120,variants:ids.size,dev_variants:dev,confirmation_variants:confirm,changed,invariant,worldClaims,digest:d,counts,labelChanges,scope:'AUTHOR_CONTROLLED_CORPUS_REFERENCE_ONLY_NOT_CANDIDATE_EVALUATION'}));
});
