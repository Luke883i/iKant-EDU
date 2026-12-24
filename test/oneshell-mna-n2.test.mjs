import {test} from 'node:test';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import assert from 'node:assert/strict';
test('MNA N2: scoped owned egress and explicit bypass counterexamples, no native claim',()=>{
 const script=fileURLToPath(new URL('./oneshell-mna-n2-test.py',import.meta.url));
 const r=JSON.parse(execFileSync('python3',['-I',script,'--mutations'],{encoding:'utf8'}));
 assert.equal(r.counterexamples.length,6);
 assert.equal(r.owned_egress_rejected,35);
 assert.equal(r.native_visibility,'NOT_ATTESTED');
 assert.equal(r.physical_lab_harness_killed.length,3);
 assert.equal(r.survivors.length,0);assert.equal(r.neutral_survived,true);
 console.log(JSON.stringify(r));
});
