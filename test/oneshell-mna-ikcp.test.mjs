import {test} from 'node:test';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import assert from 'node:assert/strict';
test('MNA N2 carrier adoption: exact anchors, per-frame retirement, no native claim',()=>{
 const r=JSON.parse(execFileSync('python3',['-I',fileURLToPath(new URL('./oneshell-mna-ikcp-test.py',import.meta.url))],{encoding:'utf8'}));
 assert.equal(r.assertions,36);assert.equal(r.physical_carrier_killed.length,6);assert.deepEqual(r.survivors,[]);assert.equal(r.neutral_survived,true);assert.equal(r.native_visibility,'NOT_ATTESTED');console.log(JSON.stringify(r));
});
