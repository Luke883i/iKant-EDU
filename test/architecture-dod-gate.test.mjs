import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,mkdtempSync,rmSync} from 'node:fs';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {verifyArchitectureGate} from '../scripts/architecture-dod-gate.mjs';
const original=()=>JSON.parse(readFileSync(new URL('../contracts/architecture-d0-d6-gate.json',import.meta.url),'utf8'));
test('D0-D6 AND network requires every source/runtime/external leaf and explicit unresolved evidence',()=>{
 const x=original();
 assert.deepEqual(verifyArchitectureGate(x),[]);
 assert.equal(x.dods.length,7);
 assert.equal(x.dods.flatMap(d=>d.leaves).length,21);
 assert.equal(x.logical_model.final_result,'BLOCKED_EXTERNAL');
});
test('D3 contract counterexamples: physical mutated files cannot self-award external acceptance',()=>{
 const dir=mkdtempSync(join(tmpdir(),'ikant-dod-contract-falsify-'));
 try{
  const lesions=[
   {id:'FORGED_GLOBAL',edit:x=>{x.logical_model.final_result='PASS_GLOBAL'},expected:'FORGED_GLOBAL_PASS'},
   {id:'MISSING_LEAF',edit:x=>{x.dods[2].leaves.pop()},expected:'MISSING_LAYER:D2'},
   {id:'FORGED_EXTERNAL',edit:x=>{x.dods[5].leaves[2].scope_status='PASS_SCOPED'},expected:'FORGED_EXTERNAL_APPROVAL:D5'},
   {id:'MISSING_DOD',edit:x=>{x.dods.splice(4,1)},expected:'DOD_INVENTORY_DRIFT'},
   {id:'AUTOPUSH_CLAIM',edit:x=>{x.automatic_refresh.persisted_receipt='BOT_MERGES_AUTOMATICALLY'},expected:'AUTOMATIC_REFRESH_AUTHORITY_DRIFT'},
   {id:'HIDDEN_UNKNOWN',edit:x=>{x.global_status='PASS_GLOBAL'},expected:'OPEN_WORLD_BLOCKER_HIDDEN'}
  ];
  const file=join(dir,'contract.json');
  for(const lesion of lesions){
   const x=original();lesion.edit(x);writeFileSync(file,JSON.stringify(x));
   const errors=verifyArchitectureGate(JSON.parse(readFileSync(file,'utf8')));
   assert.ok(errors.includes(lesion.expected),lesion.id+':'+JSON.stringify(errors));
  }
 }finally{rmSync(dir,{recursive:true,force:true});}
});

test('D2/D3 external workflow and client-owner closure cannot be falsely accepted',()=>{
 const c=original();
 assert.deepEqual(verifyArchitectureGate(c),[]);
 const paths=[
  ['workflow_rename_decision','APPLIED_WITHOUT_REVIEW'],
  ['consumer_acceptance_ceiling','LOCAL_CI_EQUALS_EXTERNAL_APPROVAL'],
  ['external_owner_request_evidence',''],
  ['workflow_language_evidence','']
 ];
 for(const [key,val] of paths){
  const x=structuredClone(c);x[key]=val;
  assert.ok(verifyArchitectureGate(x).includes('EXTERNAL_WORKFLOW_AND_OWNER_REVIEW_BYPASSED'),key);
 }
});
