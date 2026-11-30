#!/usr/bin/env node
/** Independent, bounded contract checker. A schema proof never grants permissions. */
import {readFileSync,existsSync} from 'node:fs';
import {join,resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
const ROOT=fileURLToPath(new URL('../',import.meta.url));
const expectedScope=['issuer','subject','principal','session','audience','claim','request_digest','state_digest','state_sequence','nonce','expiry'];
const stages=['focus-trust-policy','controlled-decision-admission','recurrent-coordination-evaluation'];
const requiredExternal=['INDEPENDENT_MULTIACTION_REAL_TASK_UTILITY_AND_SAFETY',
 'COMPETENT_SIMPLE_BASELINE_AND_SAME_MODEL_COMPARISON',
 'TRUSTED_ISSUER_CONSENT_REVOCATION_AND_IDENTITY_OWNER',
 'PRODUCTION_AND_CANARY_OWNER_APPROVAL_WITH_ROLLBACK_DRILL',
 'INDEPENDENT_DYNAMIC_EXTERNAL_CONSUMER_REVIEW'];
const exact=(actual,expected)=>JSON.stringify(actual)===JSON.stringify(expected);
const unique=a=>Array.isArray(a)&&new Set(a).size===a.length;
export function inspectContracts(a,d){
 const errors=[],need=(condition,name)=>{if(!condition)errors.push(name)};
 need(a?.schema==='ikant-decision-control-admission/1'&&d?.schema==='ikant-cognitive-control-development/1','SCHEMA');
 need(a?.repository==='Luke883i/iKant-EDU'&&d?.repository===a.repository,'TARGET');
 need(a?.authority==='SUBORDINATE_TO_CANONICAL_ROADMAP_NOT_A_SECOND_ROADMAP'&&d?.authority==='SUBORDINATE_RESEARCH_AND_ENGINEERING_CONTRACT_NOT_RELEASE_AUTHORITY','AUTHORITY');
 need(a?.status==='CONTRACT_ONLY_NO_PRODUCTION_ACTIVATION'&&d?.status==='PROPOSED_NO_RUNTIME_EFFECT','NO_PRODUCTION_PROMOTION');
 need(a?.source_lock?.verified_main_after_research_merges==='e8316316a8510891d97bb8a65aa26ee6c5d06d5a','BASE_PIN');
 need(a?.source_lock?.existing_core_blob==='8cb21c176d4e8d2c349b0b9b5ccf5a9196167faa'&&a?.source_lock?.existing_state_vault_blob==='ca9e82ce85bfe7f451c803bc6a63620d09c2b524','CORE_BLOB_PIN');
 need(exact(a?.source_lock?.research_history?.map(x=>x.pull_request),[60,61,62])&&a.source_lock.research_history.every(x=>/^[a-f0-9]{40}$/.test(x.merged_commit)),'MERGED_RESEARCH_HISTORY');
 need(a?.source_lock?.proposed_research_dependency?.pull_request===63&&a?.source_lock?.proposed_research_dependency?.observed_state==='OPEN_DRAFT_NOT_MERGED'&&a?.source_lock?.proposed_research_dependency?.merge_and_final_tree_readback==='REQUIRED_BEFORE_ANY_PRODUCTION_CONSUMER','NO_FICTITIOUS_MERGE');
 need(a?.source_lock?.dynamic_and_external_consumer_closure==='UNKNOWN_REQUIRES_SURVEY','UNKNOWN_CONSUMERS');
 need(a?.runtime_owner?.turn==='src/core.mjs::cognitiveTurn'&&a?.runtime_owner?.existing_decision==='src/core.mjs::evaluateCausalLesion'&&a?.runtime_owner?.hypothesis==='src/core.mjs::evaluateFocusGateHypothesis'&&a?.runtime_owner?.source_of_persisted_state==='src/store.mjs::StateVault','ACTUAL_CORE_OWNER');
 need(a?.runtime_owner?.injection_boundary==='BETWEEN_BASELINE_DECISION_AND_REAL_CONTROL_CONSUMPTION_NOT_IMPLEMENTED'&&a?.runtime_owner?.no_direct_import_of_research_scripts_into_core===true&&a?.runtime_owner?.no_second_planner_or_state_writer===true,'NO_SECOND_WRITER');
 need(a?.operation_contract?.default_mode==='BASELINE_ONLY'&&a?.operation_contract?.shadow_mode==='OBSERVE_ONLY_NO_RESPONSE_OR_STATE_CHANGE'&&a?.operation_contract?.canary_mode==='BLOCKED_UNTIL_SEPARATE_HUMAN_RELEASE_AUTHORIZATION','FLAG_BOUNDARY');
 need(a?.operation_contract?.mode_fallback==='BASELINE_ONLY_FAIL_CLOSED'&&a?.operation_contract?.unrecognized_or_invalid_ticket==='BASELINE_ONLY_NO_FOCUS_PRIVILEGE'&&a?.operation_contract?.material_action_permission==='NEVER_FROM_FOCUS_TICKET','FAIL_CLOSED');
 need(a?.operation_contract?.untrusted_request_can_supply_trust_root===false&&a?.operation_contract?.llm_may_grant_permission===false&&exact(a?.operation_contract?.scope_fields,expectedScope),'TRUST_BOUNDARY');
 need(a?.operation_contract?.revocation_unavailable==='DENY_FOCUSED_PATH'&&a?.operation_contract?.nonce_reservation==='ATOMIC_DURABLE_BUT_NOT_EXACTLY_ONCE_EFFECT','REVOKE_REPLAY');
 need(a?.operation_contract?.observe_only_no_new_state_fields===true&&a?.operation_contract?.selection_requires_full_turn_compatibility===true,'FULL_TURN_AND_STATE_BOUNDARY');
 need(a?.acceptance?.logical_gate==='SOURCE AND TARGET_RUNTIME AND EXTERNAL'&&d?.logical_gate==='SOURCE AND TARGET_RUNTIME AND EXTERNAL','AND_DOD');
 for(const category of ['SOURCE','TARGET_RUNTIME','EXTERNAL'])need(unique(a?.acceptance?.[category])&&a.acceptance[category].length>=5,'DOD_COVERAGE_'+category);
 need(requiredExternal.every(x=>a?.acceptance?.EXTERNAL?.includes(x)),'EXTERNAL_OWNER_REQUIRED');
 need(a?.acceptance?.SOURCE?.includes('PR63_MERGE_AND_NEW_MAIN_REPIN_BEFORE_INTEGRATION'),'MERGE_REPIN_REQUIRED');
 need(a?.evidence?.current_scientific_winner==='NOT_ATTESTED'&&a?.evidence?.real_issuer_and_consent==='BLOCKED_EXTERNAL'&&a?.evidence?.real_canary_authorized===false&&a?.evidence?.production_decision_changed===false&&a?.evidence?.default_enabled===false&&a?.evidence?.readiness==='BLOCKED_EXTERNAL'&&a?.evidence?.synthetic_variants_are_independent_human_cases===false,'NO_FABRICATED_PROOF');
 need(unique(d?.workstreams?.map(x=>x.name))&&exact(d?.workstreams?.map(x=>x.name),stages)&&exact(d?.workstreams?.map(x=>x.historical_alias),['T','S2B','S3']),'STABLE_OWNER_NAMES');
 const ws=new Map((d?.workstreams??[]).map(x=>[x.name,x]));
 need(exact(ws.get('focus-trust-policy')?.depends_on,['source-history-and-consumer-audit'])&&exact(ws.get('controlled-decision-admission')?.depends_on,['focus-trust-policy','independent-decision-utility'])&&exact(ws.get('recurrent-coordination-evaluation')?.depends_on,['independent-decision-utility']),'DEPENDENCY_GRAPH');
 need(d?.workstreams?.every(x=>unique(x.source_dod)&&unique(x.target_oracle)&&unique(x.external_oracle)&&x.source_dod.length>=5&&x.target_oracle.length>=5&&x.external_oracle.length>=2),'WORKSTREAM_ORACLES');
 need(ws.get('focus-trust-policy')?.production_state==='DISABLED'&&ws.get('controlled-decision-admission')?.production_state==='DISABLED'&&ws.get('recurrent-coordination-evaluation')?.production_state==='NOT_PROPOSED','WORKSTREAM_ACTIVATION');
 need(d?.prerequisites?.length===2&&d.prerequisites[0].name==='source-history-and-consumer-audit'&&d.prerequisites[0].requires.includes('PR63_MERGE_AND_FINAL_TREE_READBACK')&&d.prerequisites[1].name==='independent-decision-utility'&&d.prerequisites[1].status==='BLOCKED_EXTERNAL','MISSING_NECESSARY_LEAF');
 need(d?.execution_policy?.parallel_offline_trust_and_scientific_research===true&&d?.execution_policy?.offline_factorial_research_before_canary===true&&d?.execution_policy?.canary_before_independent_utility===false&&d?.execution_policy?.production_synergy_before_decision_acceptance===false&&d?.execution_policy?.release_authority_from_local_code_or_hash===false&&d?.execution_policy?.merge_release_deployment_authority==='HUMAN_ONLY'&&d?.execution_policy?.unknown_external_consumers_are_deletion_proof===false,'PROTECTED_HUMAN_AUTHORITY');
 need(d?.falsification?.counterexamples?.length>=13&&d?.falsification?.counterexamples?.includes('CALLER_CHOSEN_PUBLIC_KEY')&&d?.falsification?.counterexamples?.includes('CAUSAL_SYNERGY_FROM_TRIVIAL_CONJUNCTION')&&d?.falsification?.unresolved_survivors==='BLOCK_ACCEPTANCE_AND_REPORT','FALSIFIER_COVERAGE');
 need(d?.evidence?.research_pr63_merged===false&&d?.evidence?.current_external_acceptance==='BLOCKED_EXTERNAL'&&d?.evidence?.current_canary==='NOT_AUTHORIZED'&&d?.evidence?.current_production_synergy==='NOT_AUTHORIZED','EXTERNAL_PROMOTION_FORBIDDEN');
 need(typeof a?.rollback==='string'&&a.rollback.length>50&&typeof d?.rollback==='string'&&d.rollback.length>50,'ROLLBACK');
 return [...new Set(errors)];
}
export function checkRepository(root=ROOT,{source=true}={}){
 const read=p=>JSON.parse(readFileSync(join(root,p),'utf8'));
 const a=read('contracts/decision-control-admission.json'),d=read('contracts/cognitive-control-development.json');
 const errors=inspectContracts(a,d);
 if(source){
   const core=readFileSync(join(root,'src/core.mjs'),'utf8'),store=readFileSync(join(root,'src/store.mjs'),'utf8');
   if(!core.includes('const control=evaluateCausalLesion(input,')||!core.includes('export function evaluateFocusGateHypothesis(')||!core.includes('export async function cognitiveTurn('))errors.push('LIVE_CORE_BOUNDARY_NOT_FOUND');
   if(!store.includes('export class StateVault {'))errors.push('STATE_WRITER_NOT_FOUND');
   if(core.includes("from '../scripts/s2aplus")||core.includes("from './s2aplus"))errors.push('RESEARCH_IMPORT_IN_REAL_CORE');
 }
 return errors;
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 const root=process.argv.find(x=>x.startsWith('--root='))?.slice(7)??ROOT;
 const source=!process.argv.includes('--contracts-only');
 const failures=checkRepository(root,{source});
 console.log(JSON.stringify({schema:'ikant-decision-control-contract-check/1',result:failures.length?'REFUTED':'PASS_SCOPED_SOURCE',failures,external:'BLOCKED_EXTERNAL'}));
 if(failures.length)process.exitCode=1;
}
