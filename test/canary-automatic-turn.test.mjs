// Native voting wrapper for managed FIELD turn; protocol fixtures never attest a grant.
import test from 'node:test';
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
const root=fileURLToPath(new URL('../',import.meta.url));
test('CANARY managed FIELD: automatic original turn, durable uncertainty, no retry or grant',{timeout:120000},()=>{
 const r=spawnSync('python3',['-I','-B','test/canary-automatic-turn-falsify.py'],{cwd:root,encoding:'utf8',timeout:110000,maxBuffer:2*1024*1024});
 assert.equal(r.status,0,r.error?.message??r.stderr??r.stdout);
 const q=JSON.parse(r.stdout);
 assert.equal(q.baseline.assertions,189);assert.deepEqual(q.baseline,q.restored);assert.deepEqual(q.baseline,q.neutral);
 assert.equal(q.mutants.length,21);assert.ok(q.mutants.every(x=>x.status==='KILLED'));
 assert.equal(q.sources_unchanged,true);assert.equal(q.real_grant,'NOT_RUN');
});
