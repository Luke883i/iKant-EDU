import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {evaluateV4Global} from '../scripts/v4-global-gate.mjs';
const m=JSON.parse(readFileSync(new URL('../contracts/v4-convergence-dod.json',import.meta.url)));
test('V4 global AND cannot be faked by a green CI or an external user-provided string',()=>{
 const a=evaluateV4Global(m);
 assert.equal(a.status,'BLOCKED_EXTERNAL');
 assert.equal(a.root_and,'NOT_SATISFIED');
 assert.ok(a.unresolved.includes('V3-48-UNVERIFIED'));
 assert.ok(a.unresolved.includes('V4-E01'));
 assert.equal(a.unresolved.length,27);
 const forged=structuredClone(m);forged.leaves[0].status='PASS';
 assert.throws(()=>evaluateV4Global(forged),/V4_/);
});
