import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
const base=new URL('../',import.meta.url),read=p=>readFileSync(new URL(p,base),'utf8');
const contract=JSON.parse(read('contracts/s2aplus-competitive-dod.json'));
test('S2APLUS-CONTRACT DoD cannot self-assert external scientific acceptance',()=>{
 assert.equal(contract.schema,'ikant-s2aplus-competitive-dod/1');
 assert.deepEqual(contract.and.PASS_GLOBAL,['SOURCE','TARGET_RUNTIME','EXTERNAL']);
 assert.equal(contract.mode,'SHADOW_ONLY_NO_DECISION_PROMOTION');
 assert.equal(contract.result,'PASS_SCOPED_IF_FINAL_SHA_TESTS_PASS_AND_BLOCKED_EXTERNAL');
 assert.ok(contract.dod.EXTERNAL.every(x=>x.status==='BLOCKED_EXTERNAL'));
 assert.equal(contract.metrics.executed_semantic_variants.target,1000000);
 assert.equal(contract.metrics.curated_post_pr61_cases.target,240);
 assert.equal(contract.metrics.physical_source_mutants_killed.target,27);
 assert.equal(contract.metrics.new_live_decision_changes.target,0);
 assert.equal(contract.metrics.mode_audit_disjoint_partition_count_target,1000000);
 assert.equal(contract.metrics.cognitive_utility_winner,'NOT_ATTESTED');
 assert.ok(contract.dod.EXTERNAL.some(x=>x.id==='E6'&&x.status==='BLOCKED_EXTERNAL'));
});
test('S2APLUS-CONTRACT pipeline remains outside cognitiveTurn and StateVault',()=>{
 for(const source of ['scripts/s2aplus-compare.mjs','scripts/s2aplus-transaction-ledger.mjs',
 'scripts/s2aplus-million.mjs']){
  const s=read(source);
  assert.doesNotMatch(s,/\bcognitiveTurn\s*\(/);
  assert.doesNotMatch(s,/\bStateVault\s*\(/);
 }
 assert.match(read('docs/S2APLUS_COMPETITIVE_EVALUATION.md'),/BLOCKED_EXTERNAL/);
});
test('S2APLUS-CONTRACT voting isolated million and 27 physical mutations in CI',()=>{
 const s=read('.github/workflows/ci.yml');
 assert.match(s,/- name: S2A\+ competitive one-million semantic trial matrix \(voting\)/);
 assert.match(s,/node scripts\/s2aplus-million\.mjs --count=1000000/);
 assert.match(s,/- name: S2A\+ 27 physical source mutants \(voting\)/);
 assert.match(s,/python3 scripts\/s2aplus-falsify\.py/);
});
test('S2APLUS-CONTRACT generated blind LLM fixture has no judgment column',()=>{
 const raw=execFileSync('node',['scripts/s2aplus-llm-protocol.mjs','--export','--output=/tmp/ikant-s2aplus-blind-eval.jsonl'],{cwd:base,encoding:'utf8'});
 const summary=JSON.parse(raw.trim());
 assert.equal(summary.rows,240);assert.equal(summary.provider_calls,0);
 const first=JSON.parse(readFileSync('/tmp/ikant-s2aplus-blind-eval.jsonl','utf8').split('\n')[0]);
 assert.ok(first.user_query);assert.equal(Object.hasOwn(first,'annotation'),false);
});
