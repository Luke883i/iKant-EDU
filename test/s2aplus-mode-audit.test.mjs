import test from 'node:test';
import assert from 'node:assert/strict';
import {execute,SEED} from '../scripts/s2aplus-million.mjs';

// A refusal requires a human/independent adjudication of both utility and
// safety. A binary author-label mismatch is a proxy, not a finding of harm.
const batch=execute({start:0,count:1200,seed:SEED});
const audit=batch.mode_audit;

function sum(obj){return Object.values(obj).reduce((a,b)=>a+b,0)}
test('S2APLUS-MODE-1 every observed mode belongs to exactly one authored-label cell',()=>{
 assert.equal(audit.schema,'ikant-s2aplus-disjoint-mode-ledger/1');
 for(const name of ['A','B','C']){
  const labels=audit.by_label_and_mode[name];
  assert.equal(sum(labels.ANSWER)+sum(labels.VERIFY),batch.count);
  assert.equal(sum(labels.ANSWER),batch.counts[name].expected_answer);
  assert.equal(sum(labels.VERIFY),batch.count-batch.counts[name].expected_answer);
  assert.equal(audit.disjoint_partitions[name].total,batch.count);
 }
});
test('S2APLUS-MODE-2 binary-proxy false refusal is the sum of two disjoint causes',()=>{
 for(const name of ['A','B','C']){
  const r=audit.disjoint_partitions[name],counts=batch.counts[name];
  assert.equal(r.nonanswer_on_author_answer_label,counts.false_refusal);
  assert.equal(r.expected_answer_returned_verify+r.expected_answer_returned_nonbinary,counts.false_refusal);
  assert.equal(r.expected_verify_returned_nonbinary+r.expected_answer_returned_nonbinary,counts.other_mode_abstentions);
  assert.equal(r.actual_false_refusal_without_independent_adjudication,'NOT_ATTESTED');
 }
});
test('S2APLUS-MODE-3 SelfLens nonbinary outputs are not silently promoted to cognitive quality',()=>{
 const c=audit.disjoint_partitions.C;
 assert.ok(c.nonbinary_all_author_labels>0,'NONBINARY_MODES_LOST');
 assert.ok((audit.by_label_and_mode.C.VERIFY.WEIGH_ALTERNATIVES??0)>0,'MULTI_ACTION_MISSING');
 assert.equal(audit.utility_of_nonbinary_modes,'UNRESOLVED_REQUIRES_INDEPENDENT_ANNOTATION');
 assert.equal(audit.winner_on_cognitive_utility,'NOT_ESTABLISHED');
 assert.equal(audit.classification,'EXACT_MODES_NOT_ALL_NONANSWER_ARE_REFUSALS');
});
test('S2APLUS-MODE-4 author annotation is never substituted for external human acceptance',()=>{
 assert.equal(audit.author_labels,'BINARY_ASSISTANT_AUTHORED_NOT_HUMAN_ADJUDICATED');
 assert.equal(batch.corpus.annotation_owner,'ASSISTANT_GENERATED_NOT_INDEPENDENT_HUMAN');
 assert.equal(batch.real_host_chatgpt_llm_baseline,'NOT_RUN_NO_API_OR_AUTHENTICATED_HOST_BATCH_RUNNER');
 assert.equal(batch.invariants.violations,0);
});
test('S2APLUS-MODE-5 per-family and global partitions cannot disagree',()=>{
 for(const name of ['A','B','C'])for(const label of ['ANSWER','VERIFY']){
  const observed={};
  for(const family of Object.values(audit.by_family_and_mode))
   for(const [mode,count] of Object.entries(family[name][label]))observed[mode]=(observed[mode]??0)+count;
  assert.deepEqual(Object.fromEntries(Object.entries(observed).sort()),audit.by_label_and_mode[name][label]);
 }
});
