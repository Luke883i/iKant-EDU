import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {validateV4} from '../scripts/v4-contract-check.mjs';
import {ONTOLOGY,cognitiveTurn,verifyLocalTurnReceipt} from '../src/core.mjs';
const m=JSON.parse(readFileSync(new URL('../contracts/v4-convergence-dod.json',import.meta.url),'utf8'));
const mutant=f=>{const x=structuredClone(m);f(x);return x};
test('V4 contract has 26 AND leaves, preserved 17 Gold, no product PASS',()=>{
 assert.equal(validateV4(m).status,'VALID_CONTRACT_NOT_PRODUCT_PASS');
 assert.deepEqual(new Set(m.previous_gold_ids),new Set(ONTOLOGY.gold.map(x=>x.id)));
 assert.equal(m.inherited_v3_verified_here,false);
});
test('V4 physical-contract negatives reject deletion, forged PASS, cycle and fake prior certification',()=>{
 assert.throws(()=>validateV4(mutant(x=>x.leaves.pop())),/MISSING_OR_DUPLICATE/);
 assert.throws(()=>validateV4(mutant(x=>x.leaves[2].status='PASS')),/FORGED/);
 assert.throws(()=>validateV4(mutant(x=>x.leaves[0].depends_on=['V4-R16'])),/CYCLE/);
 assert.throws(()=>validateV4(mutant(x=>x.inherited_v3_verified_here=true)),/UNATTESTED/);
});
test('V4 neutral metadata change survives the contract oracle',()=>{
 assert.equal(validateV4(mutant(x=>x.editor_note='neutral')).leaf_count,26);
});
test('V4 local Node receipt is not evidence of real Host or independent world truth',async()=>{
 const text='Spiega il limite di una ricevuta locale.';
 const x=await cognitiveTurn({text,principal:'v4contract',session:'q1'});
 assert.equal(verifyLocalTurnReceipt({state:x.state,result:x.result,text,principal:'v4contract',session:'q1'}),true);
 assert.equal(x.result.receipt.native_chat_delivery,'NOT_ATTESTED');
 assert.equal(x.result.receipt.external_truth,'NOT_ATTESTED');
 assert.equal(m.leaves.find(x=>x.id==='V4-R08').status,'UNPROVEN');
});
