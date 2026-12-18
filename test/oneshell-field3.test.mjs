import test from 'node:test';
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
const root=fileURLToPath(new URL('../',import.meta.url));
test('FIELD/3 exact package-only adoption, negative controls and restored physical mutants',{timeout:120000},()=>{
 const r=spawnSync('python3',['-B','test/oneshell-field3-test.py'],{cwd:root,encoding:'utf8',timeout:110000,maxBuffer:2**21});
 assert.equal(r.status,0,r.error?.message??r.stderr??r.stdout);
 const v=JSON.parse(r.stdout.trim().split('\n').at(-1));
 assert.equal(v.turns.length,3);assert.ok(v.checks.length>=74);
 assert.equal(v.physical_mutants.length,8);assert.ok(v.physical_mutants.every(x=>x.status==='KILLED'));
 assert.equal(v.equivalent_preserved,true);assert.equal(v.native_chatgpt,'BLOCKED_EXTERNAL');
});
