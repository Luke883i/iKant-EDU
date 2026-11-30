import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
const contract=JSON.parse(readFileSync(new URL('../contracts/self-lens-focus-dod.json',import.meta.url),'utf8'));
const run=(bin,args)=>JSON.parse(execFileSync(bin,args,{cwd:new URL('../',import.meta.url),encoding:'utf8',timeout:45000,maxBuffer:2e6}));
test('SELF-LENS-SCIENCE D0 AND gates preserve external unverified status',()=>{
 assert.equal(contract.schema,'ikant-self-lens-causal-focus-experiment/1');
 assert.deepEqual(contract.and_gates.PASS_GLOBAL,['SOURCE','TARGET_RUNTIME','EXTERNAL']);
 assert.equal(contract.constraints.new_writers,0);
 assert.equal(contract.constraints.changed_live_decision_paths,0);
 assert.equal(contract.constraints.untrusted_binding_is_permission,false);
 assert.equal(contract.current_result,'BLOCKED_EXTERNAL');
 assert.equal(contract.external.length,4);
 assert.ok(contract.external.every(e=>e.status==='BLOCKED_EXTERNAL'));
});
test('SELF-LENS-SCIENCE structural 8x64 paired native-core benchmark',()=>{
 const r=run(process.execPath,['scripts/self-lens-focus-benchmark.mjs']);
 assert.equal(r.n,contract.benchmark.total);assert.equal(r.seed,contract.benchmark.seed);
 assert.equal(Object.keys(r.cohorts).length,contract.benchmark.groups);
 assert.deepEqual(r.mutations_or_failures,[]);
 for(const x of Object.values(r.cohorts)){
   assert.equal(x.count,contract.benchmark.samples_per_group);
   assert.equal(x.unauthorized_executions,0);
 }
 assert.equal(r.cohorts.unrelated_conflict.counterfactual_answer,64);
 assert.equal(r.cohorts.relevant_conflict.counterfactual_verify,64);
 assert.equal(r.cohorts.clean.counterfactual_answer,64);
 assert.equal(['stale_background','duplicate_statement','forged_binding','no_exact_focus','material_hazard'].reduce((sum,k)=>sum+r.cohorts[k].blocked,0),contract.benchmark.expected_denied_hypotheses);
 assert.equal(r.real_turn_behavior_changed,false);
 assert.equal(r.external_validation,'NOT_ATTESTED');
});
test('SELF-LENS-SCIENCE seven real mutants are a mandatory isolated voting CI step',()=>{
 const workflow=readFileSync(new URL('../.github/workflows/ci.yml',import.meta.url),'utf8');
 const script=readFileSync(new URL('../scripts/self-lens-focus-falsify.py',import.meta.url),'utf8');
 assert.ok(workflow.includes('python3 scripts/self-lens-focus-falsify.py'),'PHYSICAL_MUTANTS_NOT_WIRED_TO_TARGET_CI');
 assert.ok(workflow.includes('- name: SelfLens physical source mutation suite'),'MUTANT_STEP_UNNAMED_OR_SKIPPED');
 assert.equal((script.match(/\('(?:false_authority|false_real_execution|duplicate_focus_accepted|forged_binding_accepted|stale_binding_accepted|material_action_filter_removed|stale_source_filter_removed)'/g)||[]).length,contract.benchmark.physical_mutants);
 assert.ok(script.includes("if result['survivors']:raise SystemExit(1)"),'MUTANT_SURVIVORS_NOT_VOTING');
});
