import test from 'node:test';
import assert from 'node:assert/strict';
import {evaluate,physicallyFalsify,verifyScope} from '../scripts/semantic-refactoring-verify.mjs';
test('R0-R7 source: authentic Git workflow preimage and unchanged executable code',{timeout:60000},()=>{
 const result=evaluate();
 assert.deepEqual(result.errors,[],JSON.stringify(result.errors));
 assert.equal(result.metrics.base_blob_match,1);
 assert.equal(result.metrics.human_label_compliant,1);
 assert.equal(result.metrics.non_name_workflow_changes,0);
 assert.equal(result.metrics.known_broken_paths,0);
 assert.equal(result.metrics.archive_byte_fidelity,1);
 assert.equal(result.metrics.rollback_reconstruction,1);
 assert.equal(result.external,'BLOCKED_EXTERNAL');
});
test('R5: six physical source-copy mutants are independently killed by their own oracles',{timeout:60000},()=>{
 const r=physicallyFalsify();
 assert.equal(r.attempted,6);
 assert.equal(r.killed,6,JSON.stringify(r.survivors));
 assert.deepEqual(r.survivors,[]);
});
test('R6: all eight AND-gates, numerical metrics and scoped acceptance are machine-checked',{timeout:60000},()=>{
 const x=verifyScope();
 assert.equal(x.result,'PASS_SCOPED_SOURCE_RUNTIME_SLICE',JSON.stringify(x.errors));
 assert.equal(x.checklist.length,8);
 assert.ok(x.checklist.every(z=>z.check_count>=3&&z.local_status==='PASS_SCOPED'));
 assert.ok(x.checklist.every(z=>z.external==='BLOCKED_EXTERNAL'));
 assert.equal(x.metrics.mutation_kill_rate,1);
});