import test from 'node:test';
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
const root=fileURLToPath(new URL('../',import.meta.url));
test('CANARY human veto: correlated one-way local Core denial and original follow-up',{timeout:120000},()=>{
 const r=spawnSync('python3',['-I','-B','test/canary-human-veto-falsify.py'],{cwd:root,encoding:'utf8',timeout:110000,maxBuffer:2*1024*1024});
 assert.equal(r.status,0,r.error?.message??r.stderr??r.stdout);
 const q=JSON.parse(r.stdout);assert.equal(q.baseline.protocol,71);assert.equal(q.baseline.node,23);
 assert.deepEqual(q.baseline,q.restored);assert.deepEqual(q.baseline,q.neutral);
 assert.equal(q.mutants.length,21);assert.ok(q.mutants.every(x=>x.status==='KILLED'));
 assert.equal(q.sources_unchanged,true);assert.equal(q.positive_grant,'NOT_RUN');
});
