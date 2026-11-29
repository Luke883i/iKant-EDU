import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,mkdtempSync,rmSync} from 'node:fs';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {checkContract} from '../scripts/semantic-refactoring-contract.mjs';
const contract=()=>JSON.parse(readFileSync(new URL('../contracts/semantic-refactoring-dod.json',import.meta.url),'utf8'));
test('R0-R7 contract: eight backward AND gates have independent numerical thresholds and checklists',()=>{
 const c=contract();
 assert.deepEqual(checkContract(c),[]);
 assert.equal(c.dod.length,8);
 assert.equal(c.dod.reduce((n,x)=>n+x.checklist.length,0)>=24,true);
 assert.equal(Object.keys(c.success_metrics).length,8);
 assert.equal(c.global_result,'BLOCKED_EXTERNAL');
});
test('R5 source mutations: reject fake approval, deleted gate, missing oracle, weakened numerical threshold and secret path rename',()=>{
 const cases=[
  [x=>{x.global_result='PASS_GLOBAL'},'FALSE_GLOBAL_ACCEPTANCE'],
  [x=>{x.dod.splice(1,1)},'GATE_INVENTORY_INCOMPLETE'],
  [x=>{delete x.dod[2].oracle},'MISSING_GATE_FIELD:R2:oracle'],
  [x=>{x.success_metrics.archive_byte_fidelity.target=0.7},'METRIC_THRESHOLD_WEAKENED:archive_byte_fidelity'],
  [x=>{x.dod[7].external='PASS'},'EXTERNAL_APPROVAL_FORGED:R7'],
  [x=>{x.scope.rename.workflow_file_rename='APPROVED'},'SOURCE_SAFETY_POLICY_WEAKENED']
 ];
 const dir=mkdtempSync(join(tmpdir(),'ikant-refactor-doD-lesion-'));
 try{for(const [mutate,expected] of cases){
  const c=contract();mutate(c);const f=join(dir,'contract.json');writeFileSync(f,JSON.stringify(c));
  assert.ok(checkContract(JSON.parse(readFileSync(f,'utf8'))).includes(expected),expected);
 }}finally{rmSync(dir,{recursive:true,force:true});}
});