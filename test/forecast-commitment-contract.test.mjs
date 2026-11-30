import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {verifyK22} from '../scripts/k2-precommit-check.mjs';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
const input=()=>JSON.parse(read('contracts/k2-precommit-dod.json'));
const run=x=>verifyK22(x,JSON.parse(read('contracts/audit4-reflection2-source.json')),
 JSON.parse(read('contracts/canonical-roadmap.json')),read('test/k2-precommit.test.mjs'),read('src/core.mjs'));
test('K22 CONTRACT 01: exact local and global AND graph retains all 8 leaves and 5 owners',()=>{
 assert.deepEqual(run(input()),[]);
});
test('K22 CONTRACT 02: removing a leaf is not compensated by other green oracles',()=>{
 const x=input();x.local.pop();assert.match(run(x).join('|'),/K22_DOD_LEAF_LOSS/);
});
test('K22 CONTRACT 03: signature claim or external self-approval fails closed',()=>{
 const x=input();x.global_and[2].status='PASS';assert.match(run(x).join('|'),/K22_EXTERNAL_TRUTH_FORGED/);
 x.global_and[2].status='BLOCKED_EXTERNAL';x.global_and[2].requires=[];
 assert.match(run(x).join('|'),/K22_GLOBAL_AND_LOSS/);
});
test('K22 CONTRACT 04: R10-R16-R23 truth and semantic gaps may not disappear',()=>{
 const x=input();x.inherited_audit4.global_pending=['R10'];
 assert.match(run(x).join('|'),/K22_AUDIT4_OWNER_DRIFT/);
});
