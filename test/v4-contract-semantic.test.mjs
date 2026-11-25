import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {validateV4,semanticV4} from '../scripts/v4-contract-check.mjs';
const m=JSON.parse(readFileSync(new URL('../contracts/v4-convergence-dod.json',import.meta.url),'utf8'));
// Independently pinned review baseline; changes require a second explicit edit.
const SEMANTIC_LOCK='b3be1b2504bf03f9d6dc2a12b0caf565b1a02c196514ca7dc7a514755611d6f9';
const mutate=change=>{const c=structuredClone(m);change(c);return c};
test('V4: semantic contract is pinned independently of its current checker',()=>{
 assert.equal(createHash('sha256').update(semanticV4(m)).digest('hex'),SEMANTIC_LOCK);
 assert.equal(validateV4(m).status,'VALID_CONTRACT_NOT_PRODUCT_PASS');
});
test('V4: six actual semantic mutations killed, no weakening of oracles',()=>{
 const flips=[
  x=>x.leaves[1].oracle='always pass',
  x=>x.leaves[3].requirement='Never check regressions',
  x=>x.leaves[5].owner='unverified-agent',
  x=>x.leaves[12].depends_on=[],
  x=>x.previous_gold_ids[0]='g_fake',
  x=>x.budget.revision_max=2,
  x=>x.a0='Any response is acceptable',
  x=>x.global_and='OR instead of AND',
  x=>x.inherited_v3_count_declared=0,
  x=>x.baseline_commit='0'.repeat(40)
 ];
 for(const flip of flips)assert.throws(()=>validateV4(mutate(flip)),/V4_/);
});
test('V4: neutral editor metadata survives; inherited 48 remain UNATTESTED',()=>{
 assert.equal(validateV4(mutate(x=>x.editor_note='readability only')).leaf_count,26);
 assert.throws(()=>validateV4(mutate(x=>x.inherited_v3_verified_here=true)),/UNATTESTED/);
});
