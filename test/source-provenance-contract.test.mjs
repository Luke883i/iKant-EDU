import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {checkK21} from '../scripts/k2-lineage-check.mjs';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
const c=()=>JSON.parse(read('contracts/k2-lineage-dod.json'));
const audit=()=>JSON.parse(read('contracts/audit4-reflection2-source.json'));
const verify=x=>checkK21(x,audit(),read('test/k2-lineage.test.mjs'),read('src/core.mjs'));
test('K21 CONTRACT 01: backward AND preserves every local, intermediate and external leaf',()=>{
 assert.deepEqual(verify(c()),[]);
});
test('K21 CONTRACT 02: missing local counterexample is detected rather than averaged away',()=>{
 const x=c();x.local.pop();assert.match(verify(x).join('|'),/K21_AND_LEAF_LOSS|K21_LEAF_COVERAGE_LOSS/);
});
test('K21 CONTRACT 03: fake global acceptance or removed issuer cannot pass',()=>{
 const x=c();x.global_and.external.status='PASS_GLOBAL';assert.match(verify(x).join('|'),/K21_EXTERNAL_FALSE_PASS/);
 x.global_and.external.status='BLOCKED_EXTERNAL';x.global_and.external.requires=[];
 assert.match(verify(x).join('|'),/K21_GLOBAL_AND_LOSS/);
});
test('K21 CONTRACT 04: owner crosswalk R07-R08-R21-X08 cannot drift',()=>{
 const x=c();x.inherited_audit4.target=['R07','R21'];
 assert.match(verify(x).join('|'),/K21_AUDIT_OWNER_DRIFT/);
});
