import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

test('R29 RED: exactly one canonical executable roadmap with six ordered milestones',()=>{
 const c=JSON.parse(readFileSync(new URL('../contracts/canonical-roadmap.json',import.meta.url),'utf8'));
 assert.equal(c.schema,'ikant-edu-canonical-roadmap/1');
 assert.deepEqual(c.stages.map(x=>x.id),['K0','K1','K2','K3','K4','K5']);
});
