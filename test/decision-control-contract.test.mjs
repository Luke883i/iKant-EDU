import {loadSourceManifest,resolveEngineeringPin} from '../scripts/recurrent-integral-completion.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {inspectContracts,checkRepository,hasBoundAdmissionConsumer} from '../scripts/decision-control-contract-check.mjs';
import {initialState,addEvidence,deriveSelfLens,evaluateFocusGateHypothesis,understandIntent,cognitiveTurn,validateState} from '../src/core.mjs';
const read=path=>JSON.parse(readFileSync(new URL('../'+path,import.meta.url),'utf8'));
const snapshot=()=>[read('contracts/decision-control-admission.json'),read('contracts/cognitive-control-development.json')];
const mut=(which,path,value)=>{const a=snapshot(),parts=path.split('.');let obj=a[which];for(const k of parts.slice(0,-1))obj=obj[k];obj[parts.at(-1)]=value;return a;};
test('DECISION-CONTRACT source and governance invariants use real target owners',()=>{
 assert.deepEqual(checkRepository(new URL('../',import.meta.url).pathname),[]);
 const [a,d]=snapshot();assert.deepEqual(inspectContracts(a,d),[]);
 assert.equal(a.operation_contract.default_mode,'SHADOW_EVALUATE_BASELINE_SELECTED');
 assert.equal(a.operation_contract.default_decision_effect,'NO_OVERRIDE');
 assert.equal(a.evidence.default_enabled,true);
 assert.equal(a.evidence.default_effect_enabled,false);
 assert.equal(a.source_lock.integrated_core_blob.length,40);
 assert.equal(d.workstreams[2].production_state,'NOT_PROPOSED');
 assert.equal(d.evidence.research_pr63_merged,true);
 assert.equal(d.next_pull_request.ready_for_production,'NO_NOT_UNTIL_EXTERNAL_AND_TARGET_RUNTIME_GATES');
 assert.equal(a.next_pull_request_contract.default_selection,'BASELINE_ONLY');
});
test('DECISION-CONTRACT rotating reader preserves real consumer and pre-turn binding',()=>{
 const core=readFileSync(new URL('../src/core.mjs',import.meta.url),'utf8');
 assert.equal(hasBoundAdmissionConsumer(core),true);
 for(const [from,to] of [
  ['readOperatorFocusContext({principal,session,claimId:focusCandidate.id,','readOperatorFocusContext({principal,session,claimId:callerClaim,'],
  ['requestSha256:sha(msg),stateSha256:preTurnLens.state_sha256','requestSha256:sha(msg),stateSha256:callerDigest'],
  ['stateSeq:preTurnLens.seq,now}):null;','stateSeq:next.seq,now}):null;'],
  ['readOperatorTrustWitnesses(scopedFocus)','readOperatorTrustWitnesses(null)'],
  ['?null:scopedFocus,selfLens:centralSelfLens,','?null:operatorFocus,selfLens:centralSelfLens,'],
  ['reservation:trusted?.reservation??null,','reservation:null,']
 ]){const bad=core.replace(from,to);assert.notEqual(bad,core);assert.equal(hasBoundAdmissionConsumer(bad),false,from);}
});
test('DECISION-CONTRACT actual Git blob IDs pin the unchanged core and sole StateVault',()=>{
 const [a]=snapshot();const root=new URL('../',import.meta.url);
 assert.equal(execFileSync('git',['rev-parse',a.source_lock.dialogue_core_successor_base+':src/core.mjs'],{cwd:root,encoding:'utf8'}).trim(),a.source_lock.active_ranked_core_blob);
 for(const [path,sha] of [['src/core.mjs',a.source_lock.active_cognitive_utility_core_blob],['src/store.mjs',a.source_lock.active_state_vault_blob]]){
  const actual=execFileSync('git',['hash-object',path],{cwd:root,encoding:'utf8'}).trim();
  if(path==='src/core.mjs'){assert.equal(execFileSync('git',['rev-parse','9e82609f8c7a60e8e5712415169b9a57914ebd6a:src/core.mjs'],{cwd:root,encoding:'utf8'}).trim(),sha);const compact=a.source_lock.compact_proof_successor;assert.equal(execFileSync('git',['rev-parse',compact.base+':'+path],{cwd:root,encoding:'utf8'}).trim(),compact.previous);assert.equal(compact.previous,'9bc336ecad246b5b796473b8ca111f0d11aad192');assert.equal(execFileSync('git',['rev-parse','2299a055d64be5c975485f67874cad0281b415ef:src/core.mjs'],{cwd:root,encoding:'utf8'}).trim(),compact.active);const epoch=loadSourceManifest().experimental_self_source_transitions,row=epoch.files.find(x=>x.path===path);assert.equal(row.previous_active_blob_sha,'43724c995fd0c2e2f818592f0a90920685eedbbe');assert.equal(execFileSync('git',['rev-parse',epoch.source_base_sha+':'+path],{cwd:root,encoding:'utf8'}).trim(),row.previous_active_blob_sha);const method=loadSourceManifest().method_effect_source_transitions,effect=method.files.find(x=>x.path===path);assert.equal(method.source_base_sha,'a4220342d9d841fa7c08e45fa7521c7a49772e0d');assert.equal(method.external_release,'BLOCKED_EXTERNAL');assert.equal(effect.previous_active_blob_sha,row.allowed_blob_sha);assert.equal(execFileSync('git',['rev-parse',method.source_base_sha+':'+path],{cwd:root,encoding:'utf8'}).trim(),row.allowed_blob_sha);assert.equal(actual,resolveEngineeringPin(loadSourceManifest(),path,effect.allowed_blob_sha),'CORE_OR_WRITER_BLOB_CHANGED:'+path);}else {const q=a.source_lock.durable_export_successor;assert.equal(execFileSync('git',['rev-parse',q.base+':'+path],{cwd:root,encoding:'utf8'}).trim(),sha);assert.equal(q.previous,sha);const epoch=loadSourceManifest().constitutional_integrity_source_transitions,row=epoch.files.find(x=>x.path===path);assert.equal(row.previous_active_blob_sha,q.active);assert.equal(execFileSync('git',['rev-parse',epoch.source_base_sha+':'+path],{cwd:root,encoding:'utf8'}).trim(),q.active);assert.equal(actual,resolveEngineeringPin(loadSourceManifest(),path,row.allowed_blob_sha),'CORE_OR_WRITER_BLOB_CHANGED:'+path);}
 }
});
test('DECISION-CONTRACT real focused counterfactual cannot change cognitiveTurn',async()=>{
 const P='decision-contract',S='one',NOW='2026-11-30T12:00:00.000Z';
 const claim='Case Beta has an ordinary independent attestation',question=`Explain ${claim}`;
 let state=initialState(P,S);
 const add=(id,statement,sourceId,relation='SUPPORT')=>{
  state=addEvidence(state,{claimId:id,statement,sourceId,sourceType:'document',relation},P,S).state;
 };
 add('case-beta',claim,'beta-support');
 add('case-alpha','Case Alpha shows a disputed operational record','alpha-conflict','CONTRADICT');
 const before=structuredClone(state);
 const lens=deriveSelfLens(state,{principal:P,session:S,now:NOW,focusClaimId:'case-beta',query:question});
 const hypothetical=evaluateFocusGateHypothesis({state,intent:understandIntent(question),psyche:state.psyche,now:NOW},{focusClaimId:'case-beta',localBinding:lens.focus.local_binding});
 assert.equal(hypothetical.baseline_gate_mode,'VERIFY');
 assert.equal(hypothetical.counterfactual_gate_mode,'ANSWER');
 assert.equal(hypothetical.real_turn_mode_changed,false);
 assert.equal(hypothetical.permission_granted,false);
 assert.deepEqual(state,before);
 assert.equal(validateState(state,P,S),true);
 const turn=await cognitiveTurn({text:question,state,principal:P,session:S,now:NOW});
 assert.equal(turn.result.plan.mode,'VERIFY');
});
test('DECISION-CONTRACT negative semantics: 39 independent contract lesions are rejected',()=>{
 const samples=[
  [0,'status','PRODUCTION_ENABLED','NO_PRODUCTION_PROMOTION'],
  [0,'source_lock.verified_main_after_research_merges','0'.repeat(40),'BASE_PIN'],
  [0,'source_lock.existing_core_blob','0'.repeat(40),'CORE_BLOB_PIN'],
  [0,'source_lock.active_state_vault_blob','0'.repeat(40),'STATE_VAULT_SUCCESSOR_PIN'],
  [0,'source_lock.active_voice_core_blob','0'.repeat(40),'VOICE_CORE_SUCCESSOR_PIN'],
  [0,'source_lock.active_semantic_core_blob','0'.repeat(40),'SEMANTIC_CORE_SUCCESSOR_PIN'],
  [0,'source_lock.active_qualified_core_blob','0'.repeat(40),'QUALIFICATION_CORE_SUCCESSOR_PIN'],
  [0,'source_lock.active_ranked_core_blob','0'.repeat(40),'RANKING_CORE_SUCCESSOR_PIN'],
  [0,'source_lock.ranking_core_successor_base','0'.repeat(40),'RANKING_CORE_SUCCESSOR_PIN'],
  [0,'source_lock.qualification_core_successor_base','0'.repeat(40),'QUALIFICATION_CORE_SUCCESSOR_PIN'],
  [0,'source_lock.semantic_core_successor_base','0'.repeat(40),'SEMANTIC_CORE_SUCCESSOR_PIN'],
  [0,'source_lock.voice_core_successor_base','0'.repeat(40),'VOICE_CORE_SUCCESSOR_PIN'],
  [0,'source_lock.integrated_core_blob','0'.repeat(40),'VOICE_CORE_SUCCESSOR_PIN'],
  [0,'source_lock.state_vault_successor_base','0'.repeat(40),'STATE_VAULT_SUCCESSOR_PIN'],
  [0,'source_lock.relevance_assurance_dependency.observed_state','OPEN_DRAFT_NOT_MERGED','NO_FICTITIOUS_MERGE'],
  [0,'source_lock.dynamic_and_external_consumer_closure','KNOWN_ALL','UNKNOWN_CONSUMERS'],
  [0,'runtime_owner.source_of_persisted_state','src/other.mjs::Writer','ACTUAL_CORE_OWNER'],
  [0,'runtime_owner.no_second_planner_or_state_writer',false,'NO_SECOND_WRITER'],
  [0,'operation_contract.default_mode','CANDIDATE','FLAG_BOUNDARY'],
  [0,'operation_contract.shadow_mode','APPLY_CANDIDATE','FLAG_BOUNDARY'],
  [0,'operation_contract.mode_fallback','ALLOW','FAIL_CLOSED'],
  [0,'operation_contract.untrusted_request_can_supply_trust_root',true,'TRUST_BOUNDARY'],
  [0,'operation_contract.llm_may_grant_permission',true,'TRUST_BOUNDARY'],
  [0,'operation_contract.revocation_unavailable','ALLOW','REVOKE_REPLAY'],
  [0,'operation_contract.nonce_reservation','BEST_EFFORT','REVOKE_REPLAY'],
  [0,'operation_contract.observe_only_no_new_state_fields',false,'FULL_TURN_AND_STATE_BOUNDARY'],
  [0,'evidence.current_scientific_winner','C','NO_FABRICATED_PROOF'],
  [0,'evidence.real_canary_authorized',true,'NO_FABRICATED_PROOF'],
  [1,'workstreams.1.production_state','ENABLED','WORKSTREAM_ACTIVATION'],
  [1,'workstreams.2.production_state','ENABLED','WORKSTREAM_ACTIVATION'],
  [1,'execution_policy.canary_before_independent_utility',true,'PROTECTED_HUMAN_AUTHORITY'],
  [1,'execution_policy.release_authority_from_local_code_or_hash',true,'PROTECTED_HUMAN_AUTHORITY'],
  [1,'execution_policy.unknown_external_consumers_are_deletion_proof',true,'PROTECTED_HUMAN_AUTHORITY'],
  [1,'evidence.research_pr63_merged',false,'EXTERNAL_PROMOTION_FORBIDDEN'],
  [1,'evidence.current_external_acceptance','PASS','EXTERNAL_PROMOTION_FORBIDDEN'],
  [0,'next_pull_request_contract.default_selection','CANDIDATE','NEXT_PR_INTERFACE'],
  [0,'next_pull_request_contract.external_witness_status','PASS','NEXT_PR_INTERFACE'],
  [0,'next_pull_request_contract.effect_boundary','TICKET_GRANTS_ACTION','NEXT_PR_TRUST_AND_CANARY'],
  [1,'next_pull_request.ready_for_production','YES','NEXT_PR_HANDOFF']
 ];
 for(const [which,path,value,code] of samples){
  const pair=snapshot(),keys=path.split('.');let obj=pair[which];for(const k of keys.slice(0,-1))obj=obj[k];obj[keys.at(-1)]=value;
  assert.ok(inspectContracts(...pair).includes(code),`SURVIVOR:${which}:${path}`);
 }
 assert.equal(samples.length,39);
});

test('DECISION-CONTRACT dialogue successor cannot forge source epoch',()=>{for(const p of ['source_lock.active_dialogue_core_blob','source_lock.dialogue_core_successor_base'])assert.ok(inspectContracts(...mut(0,p,'0'.repeat(40))).includes('DIALOGUE_CORE_SUCCESSOR_PIN'));});

test('DECISION-CONTRACT knowledge successor preserves the previous core and rejects forged pins',()=>{for(const p of ['source_lock.active_dialogue_knowledge_core_blob','source_lock.dialogue_knowledge_successor_base'])assert.ok(inspectContracts(...mut(0,p,'0'.repeat(40))).includes('DIALOGUE_KNOWLEDGE_CORE_SUCCESSOR_PIN'));});

test('DECISION-CONTRACT complete cognition successor preserves earlier evidence and rejects forged pins',()=>{for(const p of ['source_lock.active_complete_cognition_core_blob','source_lock.complete_cognition_successor_base'])assert.ok(inspectContracts(...mut(0,p,'0'.repeat(40))).includes('COMPLETE_COGNITION_SUCCESSOR_PIN'));});

test('DECISION-CONTRACT knowledge triangle preserves prior source and rejects forged pins',()=>{for(const p of ['source_lock.active_knowledge_triangle_core_blob','source_lock.knowledge_triangle_successor_base'])assert.ok(inspectContracts(...mut(0,p,'0'.repeat(40))).includes('KNOWLEDGE_TRIANGLE_SUCCESSOR_PIN'));});

test('DECISION-CONTRACT recurrent reflection retains the exact knowledge-triangle predecessor and rejects forged pins',()=>{for(const p of ['source_lock.active_recurrent_reflection_core_blob','source_lock.recurrent_reflection_successor_base'])assert.ok(inspectContracts(...mut(0,p,'0'.repeat(40))).includes('RECURRENT_REFLECTION_SUCCESSOR_PIN'));});

test('DECISION-CONTRACT revision retains exact PR88 predecessor and rejects forged pins',()=>{for(const p of ['source_lock.active_counterfactual_revision_core_blob','source_lock.counterfactual_revision_successor_base'])assert.ok(inspectContracts(...mut(0,p,'0'.repeat(40))).includes('COUNTERFACTUAL_REVISION_SUCCESSOR_PIN'));});

test('DECISION-CONTRACT bounded cognitive utility retains exact PR89 predecessor and rejects forged pins',()=>{for(const p of ['source_lock.active_cognitive_utility_core_blob','source_lock.cognitive_utility_successor_base'])assert.ok(inspectContracts(...mut(0,p,'0'.repeat(40))).includes('COGNITIVE_UTILITY_SUCCESSOR_PIN'));});
