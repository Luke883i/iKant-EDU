import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const root=new URL('../',import.meta.url),read=p=>readFileSync(new URL(p,root),'utf8');
const contract=JSON.parse(read('contracts/central-self-production-admission.json'));
test('reticular full-functional cognition DoD cannot self-assert human approval or production release',()=>{
 assert.equal(contract.schema,'ikant-functional-central-self-admission/1');
 assert.equal(contract.logic,'SOURCE AND TARGET_RUNTIME AND EXTERNAL');
 assert.equal(contract.base.pr64_state_when_pinned,'MERGED_SOURCE_VERIFIED');
 assert.equal(contract.real_canary_authorized,false);
 assert.equal(contract.rollout_active,false);
 assert.equal(contract.target_native_status,'PENDING_FINAL_SHA_TARGET_NATIVE_RUNNER');
 assert.equal(contract.external_status,'BLOCKED_EXTERNAL');
 assert.equal(contract.metrics.synthetic_structural_cases,1000000);
 assert.equal(contract.metrics.max_unauthorized_control_changes,0);
 assert.equal(contract.metrics.feature_flag_default,'SHADOW');
 assert.equal(contract.implementation_scope.default,'SHADOW');
 assert.equal(contract.integration_coherence_acceptance.explicit_off_rollback,true);
 assert.equal(contract.integration_coherence_acceptance.canary_requires_signed_external_grant,true);
 for(const leaf of ['CENTRAL_SELF','PRODUCTION_ADMISSION','TRANSPORT_PARITY','GLOBAL']){
  assert.ok(contract.and_graph[leaf].length>=4);
 }
 for(const level of ['SOURCE','TARGET_RUNTIME','EXTERNAL']){
  assert.ok(contract.backward_dod[level].length>=8);
  assert.equal(new Set(contract.backward_dod[level].map(x=>x.id)).size,contract.backward_dod[level].length);
 }
 assert.ok(contract.backward_dod.SOURCE.some(x=>x.owner==='src/cognitive-backlog.mjs::CODE_PINS'));
 assert.ok(contract.backward_dod.TARGET_RUNTIME.some(x=>x.id==='TR08'));
 assert.match(contract.abstract_dod,/FUNCTIONAL/);
 assert.match(contract.abstract_dod,/phenomenal consciousness/);
});
test('source pin patcher handles handoff, prompt and no material-action authority',()=>{
 const s=read('archive/legacy/research/apply-to-pinned-repo.py');
 for(const p of ['src/core.mjs','src/session-bootstrap.mjs','src/cognitive-backlog.mjs','test/session-handoff.test.mjs','project/PROMPT.md','project/INSTALL_SESSION_CHAT.md'])assert.ok(s.includes(p),p);
 assert.ok(s.includes('PINNED_PR64_SHA_REQUIRED'));
 assert.ok(s.includes('COGNITIVE_BACKLOG_CORE_PIN_DRIFT'));
 assert.match(read('src/decision-control-admission.mjs'),/mode==='OFF'/);
 assert.match(read('src/focus-trust-policy.mjs'),/IKANT_FOCUS_RELEASE_PUBLIC_KEY_B64/);
 assert.match(read('src/focus-trust-policy.mjs'),/IKANT_FOCUS_REVOCATION_SHA256/);
 assert.doesNotMatch(read('src/decision-control-admission.mjs'),/import .*StateVault|new StateVault\(/);
});
