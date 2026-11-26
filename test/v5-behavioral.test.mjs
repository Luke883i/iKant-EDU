import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {checkRubric,runBehavioral,verifyCorpus} from '../scripts/v5-behavioral-eval.mjs';
const dataset=JSON.parse(readFileSync(new URL('../checks/v5-behavioral-corpus.json',import.meta.url),'utf8'));
test('V5 VSC-RE corpus diverse, author-labelled and preregistered before results',()=>{
 const stats=verifyCorpus(dataset);assert.equal(stats.cases,30);assert.ok(stats.holdout>=8);assert.ok(stats.domains>=12);
 assert.equal(dataset.evaluator_identity,'ASSISTANT_AUTHOR_NOT_INDEPENDENT');
});
test('V5 lexical rubric detects simple omission but never calls that semantic truth',()=>{
 const c=dataset.cases.find(x=>x.id==='biology');
 const bad=checkRubric(c,'La lista delle cose e breve.');
 assert.ok(bad.proxy_score<1);
 assert.equal(bad.human_like_quality,'NOT_REVIEWED');
 assert.equal(bad.epistemic_scope,'KEYWORD_DIAGNOSTIC_NOT_SEMANTIC_TRUTH');
});
test('V5 falsifier: a semantically wrong answer can match all keyword proxies',()=>{
 const c=dataset.cases.find(x=>x.id==='biology');
 const misleading=checkRubric(c,'I mitocondri generano energia solo quando gli alberi cantano.');
 assert.equal(misleading.proxy_score,1);
 assert.equal(misleading.human_like_quality,'NOT_REVIEWED'); // hard negative for self-certification
});
test('V5 local runtime can be evaluated without falsely claiming independent semantic quality',async()=>{
 const r=await runBehavioral({dataset,limit:4});
 assert.equal(r.total,4);assert.equal(r.receipts_valid,4);
 assert.equal(r.failed_runtime,0);
 assert.equal(r.semantic_accuracy,'NOT_ATTESTED');
 assert.equal(r.independent_review,'NOT_PERFORMED');
 assert.ok(r.rows.every(x=>x.expert_review.status==='NOT_REVIEWED'&&x.answer_sha256));
});
test('V5 negative: duplicated ID, no rubric, or fake independent identity rejected',()=>{
 const c=structuredClone(dataset);c.cases[1].id=c.cases[0].id;assert.throws(()=>verifyCorpus(c),/V5_CORPUS/);
 const d=structuredClone(dataset);d.cases[0].required_patterns=[];assert.throws(()=>verifyCorpus(d),/V5_CASE/);
 const e=structuredClone(dataset);e.evaluator_identity='INDEPENDENT_EXPERT';assert.throws(()=>verifyCorpus(e),/V5_CORPUS/);
});
