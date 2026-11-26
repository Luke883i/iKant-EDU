import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {interactionOf,runFactorial} from '../scripts/v5-causal-factorial.mjs';
const data=JSON.parse(readFileSync(new URL('../checks/v5-behavioral-corpus.json',import.meta.url),'utf8'));
const chosen=data.cases.filter(x=>['stakeholders','plan','social','emergence'].includes(x.id));
test('v5 2x2 contrasts are genuinely evaluated on the four same-state core conditions',async()=>{
 const r=await runFactorial({cases:chosen,axes:['social','planning']});
 assert.equal(r.conditions,4);assert.equal(r.case_count,4);assert.equal(r.rows.length,4);
 assert.equal(r.all_receipts_valid,true);
 assert.ok(r.rows.every(x=>Object.keys(x.conditions).length===4));
 assert.equal(r.evaluation,'SAME_STATE_SAME_PROVIDER_2X2');
 assert.equal(r.independent_semantic_benefit,'NOT_ATTESTED');
 assert.equal(r.emergent_function,'NOT_ATTESTED');
});
test('v5 interaction computation exact and its sign is not evidence of emergence',()=>{
 assert.equal(interactionOf({ALL_ON:1,A_OFF:0,B_OFF:0,BOTH_OFF:0}),1);
 assert.equal(interactionOf({ALL_ON:0,A_OFF:1,B_OFF:1,BOTH_OFF:1}),-1);
 assert.equal(interactionOf({ALL_ON:1,A_OFF:1,B_OFF:1,BOTH_OFF:1}),0);
 assert.throws(()=>interactionOf({ALL_ON:1,A_OFF:0,B_OFF:0,BOTH_OFF:NaN}),/V5_INVALID/);
});
test('v5 no-fake-synergy control: constant provider alone cannot certify benefit',async()=>{
 const item=data.cases.find(x=>x.id==='emergence');
 const result=await runFactorial({cases:[item],axes:['semantic','relations'],
  provider:async()=> 'Una possibile sinergia richiede ablazioni con controlli e verifica.'});
 assert.equal(result.all_receipts_valid,true);
 assert.equal(result.observed_mean_interaction,0);
 assert.equal(result.emergent_function,'NOT_ATTESTED');
});
test('v5 factorial rejects redundant or unknown interventions',async()=>{
 await assert.rejects(()=>runFactorial({cases:chosen,axes:['social','social']}),/V5_FACTORIAL/);
 await assert.rejects(()=>runFactorial({cases:chosen,axes:['phantom','planning']}),/V5_FACTORIAL/);
});
