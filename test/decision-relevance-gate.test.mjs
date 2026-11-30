import test from 'node:test';
import assert from 'node:assert/strict';
import {inspectDecisionRelevance} from '../scripts/decision-relevance-gate.mjs';

test('DECISION_RELEVANCE_GATE reads the unchanged real local gates, not a synthetic stub',()=>{
 const o=inspectDecisionRelevance({count:512});
 assert.equal(o.count,512);
 assert.equal(o.level,'ACTUAL_LOCAL_GATE_NOT_HUMAN_SEMANTIC_ORACLE');
 assert.equal(o.invariants.violations,0);
 for(const name of ['A','B','C'])assert.equal(o.mode_audit[name].total,512);
 assert.equal(o.production_enabled,false);
 assert.equal(o.cognitive_utility_winner,'NOT_ATTESTED');
});
