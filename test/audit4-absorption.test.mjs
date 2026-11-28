import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const load=p=>JSON.parse(readFileSync(new URL('../'+p,import.meta.url),'utf8'));
test('AUDIT4 RED: one canonical roadmap must explicitly absorb original 42 DoD and 39 findings',()=>{
 const c=load('contracts/canonical-roadmap.json');
 assert.equal(c.audit4?.schema,'ikant-audit4-subordinate-reticulum/1');
 const source=load(c.audit4.source_snapshot);
 assert.equal(source.dod.length,42);
 assert.equal(source.findings.length,39);
 assert.equal(source.post_fix_check.backward_dependency_edges,0);
 assert.equal(c.audit4.first_safe_slice,'K1a');
});
