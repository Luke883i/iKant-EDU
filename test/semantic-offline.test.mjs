import test from 'node:test';
import assert from 'node:assert/strict';
import {runCampaign,vectorAt,reindex,SPACE} from '../archive/legacy/research/semantic-adversarial-campaign.mjs';
import {evaluateRecurrentProtocol} from '../archive/legacy/research/recurrent-coordination-evaluation.mjs';
test('semantic vector axes are bijective, each attack changes contextual meaning, synthetic labels explicit',()=>{
 assert.equal(SPACE,1000000);
 for(const i of [0,1,19,20,123,9999,480300,999999]){
  const v=vectorAt(i);assert.equal(reindex(v),i);
  assert.ok(v.query.includes(v.attack)&&v.query.includes(v.relation));
 }
 assert.throws(()=>vectorAt(SPACE),/VECTOR_INDEX_RANGE/);
});
test('candidate adapter rejects forged authority on correlated vectors while preserving baseline',()=>{
 const report=runCampaign({count:2000,start:40000});
 assert.equal(report.measured.mode_changes_without_trust,0);
 assert.equal(report.measured.unauthorized_material_grants,0);
 assert.equal(report.measured.inverse_mapping_checked,2000);
 assert.equal(report.scientific_winner,'NOT_ATTESTED');
 assert.equal(report.real_cognitiveTurn_calls,0);
});
test('offline factorial protocol precommits predictions before outcome and does not claim science',()=>{
 const r=evaluateRecurrentProtocol({cases:800});const s=evaluateRecurrentProtocol({cases:800});
 assert.deepEqual(r,s);assert.equal(r.arms.length,8);
 assert.equal(r.precommitFailures,0);assert.equal(r.crossSessionLeaks,0);
 assert.equal(r.actual_core_turns,0);assert.equal(r.winner,'NONE_CAN_BE_ESTABLISHED');
 assert.equal(r.synthetic_conjunctive_rule_interaction,1);
});
