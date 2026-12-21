#!/usr/bin/env node
import {loadSourceManifest,resolveEngineeringPin} from './recurrent-integral-completion.mjs';
/** Independent, bounded contract checker. A schema proof never grants permissions. */
import {readFileSync,existsSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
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
 need(a?.status==='INTEGRATED_SHADOW_DEFAULT_NO_RELEASE_AUTHORITY'&&d?.status==='SOURCE_INTEGRATED_OFFLINE_RESEARCH_NOT_RELEASED','NO_PRODUCTION_PROMOTION');
 need(a?.source_lock?.verified_main_after_research_merges==='fb6a9b6b5d813976199f5d47d0cb8464fa337ccc','BASE_PIN');
 need(a?.source_lock?.existing_core_blob==='8cb21c176d4e8d2c349b0b9b5ccf5a9196167faa'&&/^[a-f0-9]{40}$/.test(a?.source_lock?.integrated_core_blob??'')&&a?.source_lock?.existing_state_vault_blob==='ca9e82ce85bfe7f451c803bc6a63620d09c2b524','CORE_BLOB_PIN');
 need(a?.source_lock?.active_voice_core_blob==='089318554f65f537feadf69d186a2de148f5431b'&&a?.source_lock?.integrated_core_blob==='bb7846584458a68327f6354d9ae76e16c0ba6da1'&&a?.source_lock?.voice_core_successor_base==='2010805720f9b9432b2ad46f9e3e7944e1f0a078','VOICE_CORE_SUCCESSOR_PIN');
 need(a?.source_lock?.active_semantic_core_blob==='d86d2904d7da349c0b6a9452daf8ca9b99c9c7c2'&&a?.source_lock?.semantic_core_successor_base==='4c0ff5061da2d734be3dde8fde38f24a9defb218','SEMANTIC_CORE_SUCCESSOR_PIN');
 need(a?.source_lock?.active_qualified_core_blob==='2e7488fc2ed9305e9fdd530139961a09ed382423'&&a?.source_lock?.qualification_core_successor_base==='48fc7f79efa8b85c1b827ec08aa358d9bc2a09a8','QUALIFICATION_CORE_SUCCESSOR_PIN');
 need(a?.source_lock?.active_complete_cognition_core_blob==='c9354bf1f1bb0ca9c0f53927ab0236860cd3799d'&&a?.source_lock?.complete_cognition_successor_base==='7523774dac35d007602c4cd0a7d692b4df76bb21','COMPLETE_COGNITION_SUCCESSOR_PIN');
 need(a?.source_lock?.active_knowledge_triangle_core_blob==='05708983c734356f67f466d1c4610cc5b785a4e2'&&a?.source_lock?.knowledge_triangle_successor_base==='a497c4d45e4c25f71f635d663a4d9026aa2edfe2','KNOWLEDGE_TRIANGLE_SUCCESSOR_PIN');
 need(a?.source_lock?.active_recurrent_reflection_core_blob==='3445eb9fd6a0b41a354f56765d0a2b744dbfac65'&&a?.source_lock?.recurrent_reflection_successor_base==='c0c7f80a9629aeed9ce9cf989550029b22b6798b','RECURRENT_REFLECTION_SUCCESSOR_PIN');
 need(a?.source_lock?.active_counterfactual_revision_core_blob==='2a7205d3c2742bdf4546db04c0327fb8890cfcc0'&&a?.source_lock?.counterfactual_revision_successor_base==='220763f0860d4e75422291bb6ad2563639e6079e','COUNTERFACTUAL_REVISION_SUCCESSOR_PIN');
 need(a?.source_lock?.active_cognitive_utility_core_blob==='f96acdae2fa6444687f07a4786ae0af64e09b3c9'&&a?.source_lock?.cognitive_utility_successor_base==='614c6e7a415cbefbed3fddb05790ac05bd1265f3','COGNITIVE_UTILITY_SUCCESSOR_PIN');
 need(a?.source_lock?.compact_proof_successor?.base==='5691c318f93ca48e48ac8543111d91680c01be18'&&a.source_lock.compact_proof_successor.previous==='9bc336ecad246b5b796473b8ca111f0d11aad192'&&a.source_lock.compact_proof_successor.active==='d08123039a5a51acfd9c6c7117c02140204d76b4'&&a.source_lock.compact_proof_successor.external==='BLOCKED_EXTERNAL','COMPACT_CORE_SUCCESSOR_PIN');
 need(a?.source_lock?.active_dialogue_knowledge_core_blob==='5ed6d0980a51de1bb9d75228f2e892b18f571cd3'&&a?.source_lock?.dialogue_knowledge_successor_base==='a1de0c22ef591d4710f3684240ddef902046ba39','DIALOGUE_KNOWLEDGE_CORE_SUCCESSOR_PIN');
 need(a?.source_lock?.active_dialogue_core_blob==='1c3608e3a38a64411867b0c1c47c10aad9f0747f'&&a?.source_lock?.dialogue_core_successor_base==='16cdf7e21b32972fab172f96560a983e16d544b9','DIALOGUE_CORE_SUCCESSOR_PIN');
 need(a?.source_lock?.active_ranked_core_blob==='04d1fff12be80eee85cc309a26a3c37bc77fbf58'&&a?.source_lock?.ranking_core_successor_base==='a74471585bfd1448d412c1b94845279ccdbe0300','RANKING_CORE_SUCCESSOR_PIN');
 need(a?.source_lock?.active_state_vault_blob==='8f9a2c573f83de1a21935a9b54ac57626e2dcadd'&&a?.source_lock?.state_vault_successor_base==='2e2073e423cbb4db4fa0ea49eca68c7bf8c3ebb6','STATE_VAULT_SUCCESSOR_PIN');
 need(a?.source_lock?.durable_export_successor?.base==='6a5020cf7e8f25a67c856be89d8d6ee9e7ac0d7a'&&a.source_lock.durable_export_successor.previous==='8f9a2c573f83de1a21935a9b54ac57626e2dcadd'&&a.source_lock.durable_export_successor.active==='2825ca69f1930c342f7a7c526df98a7d45f68e32'&&a.source_lock.durable_export_successor.external==='BLOCKED_EXTERNAL','Q0_STATE_VAULT_SUCCESSOR_PIN');
 need(exact(a?.source_lock?.research_history?.map(x=>x.pull_request),[60,61,62,63])&&a.source_lock.research_history.every(x=>/^[a-f0-9]{40}$/.test(x.merged_commit)),'MERGED_RESEARCH_HISTORY');
 need(a?.source_lock?.verified_main_tree==='ef4fdb41217774879b9eddf28eeaff1c6f34976b'&&a?.source_lock?.research_history?.at(-1)?.merged_commit==='8c4d86ec26e5938da3a91b02b77b6847d0869d49','MERGED_MAIN_TREE_AND_HISTORY');
 need(a?.source_lock?.relevance_assurance_dependency?.historical_pr===63&&a?.source_lock?.relevance_assurance_dependency?.observed_state==='MERGED_SOURCE_READ_BACK'&&a?.source_lock?.relevance_assurance_dependency?.merged_commit==='8c4d86ec26e5938da3a91b02b77b6847d0869d49'&&a?.source_lock?.relevance_assurance_dependency?.reader_blob_sha==='655e10134032e0cc53e8d11f3377bbf56e0e4e60'&&a?.source_lock?.relevance_assurance_dependency?.contract_blob_sha==='489a9bb5cb6671d2548514e3f1810891f862cc81'&&a?.source_lock?.relevance_assurance_dependency?.scientific_winner==='NOT_ATTESTED'&&a?.source_lock?.relevance_assurance_dependency?.production_consumer==='NOT_IMPLEMENTED','NO_FICTITIOUS_MERGE');
 need(a?.source_lock?.dynamic_and_external_consumer_closure==='UNKNOWN_REQUIRES_SURVEY','UNKNOWN_CONSUMERS');
 need(a?.runtime_owner?.turn==='src/core.mjs::cognitiveTurn'&&a?.runtime_owner?.existing_decision==='src/core.mjs::evaluateCausalLesion'&&a?.runtime_owner?.hypothesis==='src/core.mjs::evaluateFocusGateHypothesis'&&a?.runtime_owner?.source_of_persisted_state==='src/store.mjs::StateVault','ACTUAL_CORE_OWNER');
 need(a?.runtime_owner?.injection_boundary==='BETWEEN_BASELINE_DECISION_AND_REAL_CONTROL_CONSUMPTION_IMPLEMENTED'&&a?.runtime_owner?.no_direct_import_of_research_scripts_into_core===true&&a?.runtime_owner?.no_second_planner_or_state_writer===true,'NO_SECOND_WRITER');
 need(a?.operation_contract?.default_mode==='SHADOW_EVALUATE_BASELINE_SELECTED'&&a?.operation_contract?.default_projection==='READ_ONLY_SELF_LENS_EVERY_TURN'&&a?.operation_contract?.default_decision_effect==='NO_OVERRIDE'&&a?.operation_contract?.shadow_mode==='OBSERVE_ONLY_NO_RESPONSE_OR_STATE_CHANGE'&&a?.operation_contract?.canary_mode==='BLOCKED_UNTIL_SEPARATE_HUMAN_RELEASE_AUTHORIZATION','FLAG_BOUNDARY');
 need(a?.operation_contract?.mode_fallback==='BASELINE_ONLY_FAIL_CLOSED'&&a?.operation_contract?.unrecognized_or_invalid_ticket==='BASELINE_ONLY_NO_FOCUS_PRIVILEGE'&&a?.operation_contract?.material_action_permission==='NEVER_FROM_FOCUS_TICKET','FAIL_CLOSED');
 need(a?.operation_contract?.untrusted_request_can_supply_trust_root===false&&a?.operation_contract?.llm_may_grant_permission===false&&exact(a?.operation_contract?.scope_fields,expectedScope),'TRUST_BOUNDARY');
 need(a?.operation_contract?.revocation_unavailable==='DENY_FOCUSED_PATH'&&a?.operation_contract?.nonce_reservation==='ATOMIC_DURABLE_BUT_NOT_EXACTLY_ONCE_EFFECT','REVOKE_REPLAY');
 need(a?.operation_contract?.observe_only_no_new_state_fields===true&&a?.operation_contract?.selection_requires_full_turn_compatibility===true,'FULL_TURN_AND_STATE_BOUNDARY');
 need(a?.acceptance?.logical_gate==='SOURCE AND TARGET_RUNTIME AND EXTERNAL'&&d?.logical_gate==='SOURCE AND TARGET_RUNTIME AND EXTERNAL','AND_DOD');
 for(const category of ['SOURCE','TARGET_RUNTIME','EXTERNAL'])need(unique(a?.acceptance?.[category])&&a.acceptance[category].length>=5,'DOD_COVERAGE_'+category);
 need(requiredExternal.every(x=>a?.acceptance?.EXTERNAL?.includes(x)),'EXTERNAL_OWNER_REQUIRED');
 need(a?.acceptance?.SOURCE?.includes('PR64_MERGED_AND_CORE_SOURCE_REPINNED'),'MERGE_REPIN_REQUIRED');
 need(a?.evidence?.current_scientific_winner==='NOT_ATTESTED'&&a?.evidence?.real_issuer_and_consent==='BLOCKED_EXTERNAL'&&a?.evidence?.real_canary_authorized===false&&a?.evidence?.production_decision_changed===false&&a?.evidence?.default_enabled===true&&a?.evidence?.default_effect_enabled===false&&a?.evidence?.readiness==='BLOCKED_EXTERNAL'&&a?.evidence?.synthetic_variants_are_independent_human_cases===false,'NO_FABRICATED_PROOF');
 need(unique(d?.workstreams?.map(x=>x.name))&&exact(d?.workstreams?.map(x=>x.name),stages)&&exact(d?.workstreams?.map(x=>x.historical_alias),['T','S2B','S3']),'STABLE_OWNER_NAMES');
 const ws=new Map((d?.workstreams??[]).map(x=>[x.name,x]));
 need(exact(ws.get('focus-trust-policy')?.depends_on,['source-history-and-consumer-audit'])&&exact(ws.get('controlled-decision-admission')?.depends_on,['focus-trust-policy','independent-decision-utility'])&&exact(ws.get('recurrent-coordination-evaluation')?.depends_on,['independent-decision-utility']),'DEPENDENCY_GRAPH');
 need(d?.workstreams?.every(x=>unique(x.source_dod)&&unique(x.target_oracle)&&unique(x.external_oracle)&&x.source_dod.length>=5&&x.target_oracle.length>=5&&x.external_oracle.length>=2),'WORKSTREAM_ORACLES');
 need(ws.get('focus-trust-policy')?.production_state==='DISABLED'&&ws.get('controlled-decision-admission')?.production_state==='DISABLED'&&ws.get('recurrent-coordination-evaluation')?.production_state==='NOT_PROPOSED','WORKSTREAM_ACTIVATION');
 need(d?.prerequisites?.length===2&&d.prerequisites[0].name==='source-history-and-consumer-audit'&&d.prerequisites[0].requires.includes('PR60_PR61_PR62_PR63_MERGE_READBACK')&&d.prerequisites[0].requires.includes('FINAL_SHA_TARGET_NATIVE_PARITY')&&d.prerequisites[1].name==='independent-decision-utility'&&d.prerequisites[1].status==='BLOCKED_EXTERNAL','MISSING_NECESSARY_LEAF');
 need(d?.execution_policy?.parallel_offline_trust_and_scientific_research===true&&d?.execution_policy?.offline_factorial_research_before_canary===true&&d?.execution_policy?.canary_before_independent_utility===false&&d?.execution_policy?.production_synergy_before_decision_acceptance===false&&d?.execution_policy?.release_authority_from_local_code_or_hash===false&&d?.execution_policy?.merge_release_deployment_authority==='HUMAN_ONLY'&&d?.execution_policy?.unknown_external_consumers_are_deletion_proof===false,'PROTECTED_HUMAN_AUTHORITY');
 need(d?.falsification?.counterexamples?.length>=13&&d?.falsification?.counterexamples?.includes('CALLER_CHOSEN_PUBLIC_KEY')&&d?.falsification?.counterexamples?.includes('CAUSAL_SYNERGY_FROM_TRIVIAL_CONJUNCTION')&&d?.falsification?.unresolved_survivors==='BLOCK_ACCEPTANCE_AND_REPORT','FALSIFIER_COVERAGE');
 need(d?.evidence?.research_pr63_merged===true&&d?.evidence?.current_external_acceptance==='BLOCKED_EXTERNAL'&&d?.evidence?.current_canary==='NOT_AUTHORIZED'&&d?.evidence?.current_production_synergy==='NOT_AUTHORIZED','EXTERNAL_PROMOTION_FORBIDDEN');
 need(a?.next_pull_request_contract?.source_baseline==='fb6a9b6b5d813976199f5d47d0cb8464fa337ccc'&&a?.next_pull_request_contract?.default_selection==='BASELINE_ONLY'&&a?.next_pull_request_contract?.source_of_trust==='HOST_CONFIGURATION_AND_VERIFIED_ISSUER_NEVER_REQUEST_OR_LLM'&&a?.next_pull_request_contract?.allowed_pre_acceptance?.length===2&&a.next_pull_request_contract.allowed_pre_acceptance.every(x=>['BASELINE_ONLY','SHADOW_OBSERVE_ONLY'].includes(x))&&a?.next_pull_request_contract?.external_witness_status==='BLOCKED_EXTERNAL'&&a?.next_pull_request_contract?.runtime_consumer_installed===true,'NEXT_PR_INTERFACE');
 need(a?.next_pull_request_contract?.canary_requirements?.length>=5&&a?.next_pull_request_contract?.input_boundary?.includes('atomic_durable_nonce_reservation')&&a?.next_pull_request_contract?.reliability?.includes('REVOKE_AND_RESTART_FAIL_CLOSED')&&a?.next_pull_request_contract?.effect_boundary==='NO_FOCUS_TICKET_CAN_AUTHORIZE_MATERIAL_ACTION','NEXT_PR_TRUST_AND_CANARY');
 need(d?.next_pull_request?.baseline==='fb6a9b6b5d813976199f5d47d0cb8464fa337ccc'&&d?.next_pull_request?.ready_for_production==='NO_NOT_UNTIL_EXTERNAL_AND_TARGET_RUNTIME_GATES'&&d?.next_pull_request?.ready_for_next_source_pr==='SOURCE_IMPLEMENTED_PENDING_FINAL_SHA_NATIVE_AND_EXTERNAL_REVIEW'&&d?.next_pull_request?.source_dod?.includes('MCP_AND_CHAT_PRESERVE_PRIOR_OUTPUTS')&&d?.evidence?.core_integration_implemented===true&&d?.evidence?.production_release_readiness==='BLOCKED_EXTERNAL','NEXT_PR_HANDOFF');
 need(typeof a?.rollback==='string'&&a.rollback.length>50&&typeof d?.rollback==='string'&&d.rollback.length>50,'ROLLBACK');
 return [...new Set(errors)];
}
// Preserve the original real-consumer oracle and bind the rotating reader to
// the actual pre-turn lens, request, identity, and existing selector. This is
// source evidence only; the native CANARY tests exercise the effect boundary.
export function hasBoundAdmissionConsumer(core){
 const fragments=[
  'const baselineControl=evaluateCausalLesion(input,',
  "const focusCandidate=focusMode==='CANARY'&&shadowCandidates.length===1?shadowCandidates[0]:null;",
  'const preTurnLens=focusCandidate?deriveSelfLens(base,{principal,session,now,focusClaimId:focusCandidate.id,query:msg}):null;',
  'const operatorFocus=focusCandidate?readOperatorFocusContext({principal,session,claimId:focusCandidate.id,',
  'requestSha256:sha(msg),stateSha256:preTurnLens.state_sha256,stateSeq:preTurnLens.seq,now}):null;',
  "const scopedFocus=focusMode==='CANARY'?(focusCandidate&&operatorFocus?.claimId===focusCandidate.id?operatorFocus:null):",
  "const trusted=focusMode==='CANARY'&&scopedFocus?readOperatorTrustWitnesses(scopedFocus):null;",
  'const control=selectCoreControl({baseline:baselineControl,',
  '?null:scopedFocus,selfLens:centralSelfLens,',
  'authorizationStateSha256:authoritativePreTurn?.state_sha256??null,',
  'authorizationStateSeq:authoritativePreTurn?.seq??null,',
  'revocations:trusted?.revocations??null,reservation:trusted?.reservation??null,'
 ];
 let cursor=0;
 for(const fragment of fragments){const at=core.indexOf(fragment,cursor);if(at<0)return false;cursor=at+fragment.length;}
 return true;
}
export function checkRepository(root=ROOT,{source=true}={}){
 const read=p=>JSON.parse(readFileSync(join(root,p),'utf8'));
 const a=read('contracts/decision-control-admission.json'),d=read('contracts/cognitive-control-development.json');
 const errors=inspectContracts(a,d);
 if(source){
   const core=readFileSync(join(root,'src/core.mjs'),'utf8'),store=readFileSync(join(root,'src/store.mjs'),'utf8');
   if(!core.includes('const baselineControl=evaluateCausalLesion(input,')||!core.includes('export function evaluateFocusGateHypothesis(')||!core.includes('export async function cognitiveTurn('))errors.push('LIVE_CORE_BOUNDARY_NOT_FOUND');
   if(!store.includes('export class StateVault {'))errors.push('STATE_WRITER_NOT_FOUND');
   try{
     const active=execFileSync('git',['hash-object','src/store.mjs'],{cwd:root,encoding:'utf8'}).trim();
     const predecessor=execFileSync('git',['rev-parse',a.source_lock.state_vault_successor_base+':src/store.mjs'],{cwd:root,encoding:'utf8'}).trim();
     const q=a.source_lock.durable_export_successor;
     const qPrevious=execFileSync('git',['rev-parse',q.base+':src/store.mjs'],{cwd:root,encoding:'utf8'}).trim();
     const epoch=loadSourceManifest(root).constitutional_integrity_source_transitions,row=epoch.files.find(x=>x.path==='src/store.mjs');
     if(epoch.source_base_sha!=='6d876c9f1ecbc19eae2a19791a73e8be1c7baaac'||epoch.external_release!=='BLOCKED_EXTERNAL'||row?.previous_active_blob_sha!==q.active||execFileSync('git',['rev-parse',epoch.source_base_sha+':src/store.mjs'],{cwd:root,encoding:'utf8'}).trim()!==q.active||active!==resolveEngineeringPin(loadSourceManifest(root),'src/store.mjs',row.allowed_blob_sha,root)||qPrevious!==a.source_lock.active_state_vault_blob||qPrevious!==q.previous||predecessor!==a.source_lock.existing_state_vault_blob)errors.push('STATE_VAULT_SOURCE_TRANSITION_DRIFT');
   }catch{errors.push('STATE_VAULT_SOURCE_TRANSITION_UNREADABLE')}
   if(!hasBoundAdmissionConsumer(core))errors.push('REAL_ADMISSION_CONSUMER_MISSING');
   try{const actual=execFileSync('git',['hash-object','src/core.mjs'],{cwd:root,encoding:'utf8'}).trim();const docPredecessor=execFileSync('git',['rev-parse','9e82609f8c7a60e8e5712415169b9a57914ebd6a:src/core.mjs'],{cwd:root,encoding:'utf8'}).trim();const compact=a.source_lock.compact_proof_successor;const epoch=loadSourceManifest(root).qualified_cognitive_value_source_transitions,row=epoch.files.find(x=>x.path==='src/core.mjs');const successor=loadSourceManifest(root).experimental_self_source_transitions,current=successor.files.find(x=>x.path==='src/core.mjs');if(successor.source_base_sha!=='e615f0f276755a0283d3a08364c299d88697d945'||successor.external_release!=='BLOCKED_EXTERNAL'||current.previous_active_blob_sha!==row.allowed_blob_sha||execFileSync('git',['rev-parse',successor.source_base_sha+':src/core.mjs'],{cwd:root,encoding:'utf8'}).trim()!==row.allowed_blob_sha)errors.push('EXPERIMENTAL_SELF_SOURCE_DRIFT');const method=loadSourceManifest(root).method_effect_source_transitions,effect=method.files.find(x=>x.path==='src/core.mjs');if(method.source_base_sha!=='a4220342d9d841fa7c08e45fa7521c7a49772e0d'||method.external_release!=='BLOCKED_EXTERNAL'||effect.previous_active_blob_sha!==current.allowed_blob_sha||execFileSync('git',['rev-parse',method.source_base_sha+':src/core.mjs'],{cwd:root,encoding:'utf8'}).trim()!==current.allowed_blob_sha||actual!==resolveEngineeringPin(loadSourceManifest(root),'src/core.mjs',effect.allowed_blob_sha,root))errors.push('METHOD_SOURCE_DRIFT');if(epoch.source_base_sha!=='2299a055d64be5c975485f67874cad0281b415ef'||epoch.external_release!=='BLOCKED_EXTERNAL'||row?.previous_active_blob_sha!==compact.active||row.allowed_blob_sha!=='43724c995fd0c2e2f818592f0a90920685eedbbe'||execFileSync('git',['rev-parse',epoch.source_base_sha+':src/core.mjs'],{cwd:root,encoding:'utf8'}).trim()!==compact.active||execFileSync('git',['rev-parse',compact.base+':src/core.mjs'],{cwd:root,encoding:'utf8'}).trim()!==compact.previous||docPredecessor!==a.source_lock.active_cognitive_utility_core_blob)errors.push('INTEGRATED_CORE_DRIFT');const utilityPrevious=execFileSync('git',['rev-parse',a.source_lock.cognitive_utility_successor_base+':src/core.mjs'],{cwd:root,encoding:'utf8'}).trim();if(utilityPrevious!==a.source_lock.active_counterfactual_revision_core_blob)errors.push('COGNITIVE_UTILITY_PREDECESSOR_DRIFT');const revisionPrevious=execFileSync('git',['rev-parse',a.source_lock.counterfactual_revision_successor_base+':src/core.mjs'],{cwd:root,encoding:'utf8'}).trim();if(revisionPrevious!==a.source_lock.active_recurrent_reflection_core_blob)errors.push('COUNTERFACTUAL_REVISION_PREDECESSOR_DRIFT');const recurrentPrevious=execFileSync('git',['rev-parse',a.source_lock.recurrent_reflection_successor_base+':src/core.mjs'],{cwd:root,encoding:'utf8'}).trim();if(recurrentPrevious!==a.source_lock.active_knowledge_triangle_core_blob)errors.push('RECURRENT_REFLECTION_PREDECESSOR_DRIFT');const trianglePrevious=execFileSync('git',['rev-parse',a.source_lock.knowledge_triangle_successor_base+':src/core.mjs'],{cwd:root,encoding:'utf8'}).trim();if(trianglePrevious!==a.source_lock.active_complete_cognition_core_blob)errors.push('KNOWLEDGE_TRIANGLE_PREDECESSOR_DRIFT');const completePrevious=execFileSync('git',['rev-parse',a.source_lock.complete_cognition_successor_base+':src/core.mjs'],{cwd:root,encoding:'utf8'}).trim();if(completePrevious!==a.source_lock.active_dialogue_knowledge_core_blob)errors.push('COMPLETE_COGNITION_PREDECESSOR_DRIFT');const knowledgePrevious=execFileSync('git',['rev-parse',a.source_lock.dialogue_knowledge_successor_base+':src/core.mjs'],{cwd:root,encoding:'utf8'}).trim();if(knowledgePrevious!==a.source_lock.active_dialogue_core_blob)errors.push('DIALOGUE_KNOWLEDGE_PREDECESSOR_DRIFT');const dialoguePrevious=execFileSync('git',['rev-parse',a.source_lock.dialogue_core_successor_base+':src/core.mjs'],{cwd:root,encoding:'utf8'}).trim();if(dialoguePrevious!==a.source_lock.active_ranked_core_blob)errors.push('DIALOGUE_CORE_PREDECESSOR_DRIFT');const rankingPrevious=execFileSync('git',['rev-parse',a.source_lock.ranking_core_successor_base+':src/core.mjs'],{cwd:root,encoding:'utf8'}).trim();if(rankingPrevious!==a.source_lock.active_qualified_core_blob)errors.push('RANKING_CORE_PREDECESSOR_DRIFT');const semanticPrevious=execFileSync('git',['rev-parse',a.source_lock.qualification_core_successor_base+':src/core.mjs'],{cwd:root,encoding:'utf8'}).trim();if(semanticPrevious!==a.source_lock.active_semantic_core_blob)errors.push('QUALIFICATION_CORE_PREDECESSOR_DRIFT');const voicePrevious=execFileSync('git',['rev-parse',a.source_lock.semantic_core_successor_base+':src/core.mjs'],{cwd:root,encoding:'utf8'}).trim();if(voicePrevious!==a.source_lock.active_voice_core_blob)errors.push('SEMANTIC_CORE_PREDECESSOR_DRIFT');const previous=execFileSync('git',['rev-parse',a.source_lock.voice_core_successor_base+':src/core.mjs'],{cwd:root,encoding:'utf8'}).trim();if(previous!==a.source_lock.integrated_core_blob)errors.push('VOICE_CORE_PREDECESSOR_DRIFT')}catch{errors.push('INTEGRATED_CORE_UNREADABLE')}
   if(core.includes("from '../scripts/s2aplus")||core.includes("from './s2aplus")||core.includes("from '../scripts/decision-relevance")||core.includes("from './decision-relevance"))errors.push('RESEARCH_IMPORT_IN_REAL_CORE');
   // These exact PR63 research sources are compatibility ancestors, not executable core imports.
   const reader='scripts/decision-relevance-gate.mjs',researchContract='contracts/decision-relevance-assurance.json';
   for(const [p,sha] of [[reader,a.source_lock.relevance_assurance_dependency.reader_blob_sha],[researchContract,a.source_lock.relevance_assurance_dependency.contract_blob_sha]]){
     try {const actual=execFileSync('git',['hash-object',p],{cwd:root,encoding:'utf8'}).trim();if(actual!==sha)errors.push('PR63_SOURCE_BLOB_DRIFT:'+p)}
     catch {errors.push('PR63_SOURCE_MISSING:'+p)}
   }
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
