import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {verifyM1Graph,verifyM1Roadmap} from '../scripts/m1-parity-contract-check.mjs';
const read=f=>JSON.parse(readFileSync(new URL('../'+f,import.meta.url),'utf8'));
const original=()=>read('contracts/m1-turn-parity.json');
const roadmap=()=>read('archive/legacy/contracts/m1-linear-roadmap.json');
test('M1 G1: complete acyclic 16-leaf AND graph and five-slice linear roadmap with distinct external gate',()=>{
 assert.deepEqual(verifyM1Graph(original()),[]);
 assert.deepEqual(verifyM1Roadmap(roadmap(),original()),[]);
});
test('M1 G2: source graph falsification kills deliberate cycles, unknown leaves and fake independent PASS',()=>{
 const cycle=original();cycle.gates.SOURCE.push('M1_PRODUCT');
 assert.match(verifyM1Graph(cycle).join(' '),/CYCLE:/);
 const missing=original();missing.leaves=missing.leaves.filter(x=>x.id!=='N04');
 assert.match(verifyM1Graph(missing).join(' '),/MISSING_ID:/);
 const fake=original();fake.leaves.find(x=>x.id==='X01').status='PASS_GLOBAL';
 assert.match(verifyM1Graph(fake).join(' '),/FALSE_EXTERNAL_PASS:/);
 const fork=roadmap();fork.slices[3].depends_on=['L1'];
 assert.match(verifyM1Roadmap(fork,original()).join(' '),/NOT_LINEAR:/);
});
test('M1 G3: mandatory CI path cannot silently skip scoped parity and physical negative oracles',()=>{
 const workflow=readFileSync(new URL('../.github/workflows/ci.yml',import.meta.url),'utf8');
 const required=['npm test','node scripts/m1-parity-contract-check.mjs --check','node scripts/m1-parity-mutants.mjs'];
 for(const token of required)assert.ok(workflow.includes(token),'missing voting CI command '+token);
 assert.doesNotMatch(workflow,/continue-on-error:\s*true/);
});
