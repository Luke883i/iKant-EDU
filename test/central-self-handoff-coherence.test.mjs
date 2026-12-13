import {loadSourceManifest,resolveEngineeringPin,successorRows} from '../scripts/recurrent-integral-completion.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {SOURCE_FILES} from '../src/session-bootstrap.mjs';
import {SETUP_FILES,VERIFIER_PATH,BRAND_PATH} from '../scripts/build-session-handoff.mjs';

const root=new URL('../',import.meta.url);
const bytes=path=>readFileSync(new URL('../'+path,import.meta.url));
const read=path=>bytes(path).toString('utf8');
const json=path=>JSON.parse(read(path));
const gitBlob=buffer=>createHash('sha1').update('blob '+buffer.length+'\0').update(buffer).digest('hex');
const snapshot=()=>({
 guide:read('project/INSTALL_SESSION_CHAT.md'),
 prompt:read('project/PROMPT.md'),
 document:read('docs/CENTRAL_SELF_INTEGRATION.md'),
 contract:json('contracts/central-self-production-admission.json'),
 provenance:loadSourceManifest(),
 core:read('src/core.mjs'),
 trust:read('src/focus-trust-policy.mjs'),
 adapter:read('src/decision-control-admission.mjs'),
 runtime:[...SOURCE_FILES],
 setup:[...SETUP_FILES],
 guideBlob:gitBlob(bytes('project/INSTALL_SESSION_CHAT.md'))
});

function validate(x){
 const errors=[];
 const fail=(ok,code)=>{if(!ok)errors.push(code);};
 const c=x.contract,gate=c.integration_coherence_acceptance??{},p=x.provenance;
 const transition=p.production_admission_source_transition?.files?.filter(v=>v.path==='project/INSTALL_SESSION_CHAT.md')??[];
 fail(x.runtime.length===20&&new Set(x.runtime).size===20&&
  x.runtime.includes('src/focus-trust-policy.mjs')&&x.runtime.includes('src/decision-control-admission.mjs'), 'RUNTIME_CLOSURE');
 fail(x.setup.length===4&&x.setup.includes('project/PROMPT.md')&&x.setup.includes('project/ONESHELL_PRESENTATION.md')&&!x.setup.includes('project/ONESHELL_EPISTEMIC_LIBRARY.md')&&x.setup.includes('project/INSTALL_SESSION_CHAT.md'),'PROJECT_SETUP');
 fail(x.runtime.length+x.setup.length+3===27&&VERIFIER_PATH==='scripts/verify-session-handoff.py'&&BRAND_PATH.startsWith('assets/'),'HANDOFF_ENTRY_COUNT');
 fail(x.guide.includes('**20 pinned Node/runtime dependency files**')&&!x.guide.includes('**13 pinned Node/runtime dependency files**'),'GUIDE_SOURCE_COUNT');
 fail(x.guide.includes('(**27 regular file entries**)')&&!x.guide.includes('(**20 regular file entries**)'),'GUIDE_ZIP_COUNT');
 const successor=p.surface_unification_source_transitions?.files?.filter(v=>v.path==='project/INSTALL_SESSION_CHAT.md')??[];
 const active=p.functional_access_source_transitions?.files?.filter(v=>v.path==='project/INSTALL_SESSION_CHAT.md')??[];
 const adoption=p.dialogue_composition_source_transitions?.files?.filter(v=>v.path==='project/INSTALL_SESSION_CHAT.md')??[];
 const recurrent=p.recurrent_reflection_source_transitions?.files?.filter(v=>v.path==='project/INSTALL_SESSION_CHAT.md')??[];
 const revision=p.counterfactual_revision_source_transitions?.files?.filter(v=>v.path==='project/INSTALL_SESSION_CHAT.md')??[];
 const utility=p.cognitive_utility_source_transitions?.files?.filter(v=>v.path==='project/INSTALL_SESSION_CHAT.md')??[];
 fail(transition.length===1&&transition[0].allowed_blob_sha==='a36242af4e57c11c491c7c073c5f9c46f458343d'&&
  successor.length===1&&successor[0].previous_active_blob_sha===transition[0].allowed_blob_sha&&
  successor[0].baseline_blob_sha===transition[0].baseline_blob_sha&&
  successor[0].allowed_blob_sha==='2505a444786919d69913c77698216a0b046b0e93'&&
  active.length===1&&active[0].previous_active_blob_sha===successor[0].allowed_blob_sha&&active[0].baseline_blob_sha===successor[0].baseline_blob_sha&&active[0].allowed_blob_sha==='0f87d28e0ce78a02a2e1d26d4f28c630c0b2662f'&&adoption.length===1&&adoption[0].previous_active_blob_sha===active[0].allowed_blob_sha&&adoption[0].baseline_blob_sha===active[0].baseline_blob_sha&&adoption[0].allowed_blob_sha==='e1bb9e42455bb02d6973d1e3f0684ce5e0067ec2'&&recurrent.length===1&&recurrent[0].previous_active_blob_sha===adoption[0].allowed_blob_sha&&recurrent[0].baseline_blob_sha===adoption[0].baseline_blob_sha&&recurrent[0].allowed_blob_sha==='2057fc016078050c8dc35cde56b5c45fcaf04991'&&revision.length===1&&revision[0].previous_active_blob_sha===recurrent[0].allowed_blob_sha&&revision[0].baseline_blob_sha===recurrent[0].baseline_blob_sha&&revision[0].allowed_blob_sha==='11201a075a3dafc1a4917249f0946923f5f2f330'&&utility.length===1&&utility[0].previous_active_blob_sha===revision[0].allowed_blob_sha&&utility[0].baseline_blob_sha===revision[0].baseline_blob_sha&&utility[0].allowed_blob_sha==='d944f59b6e0fcc37732873c0da2cd43693bb8509'&&p.integrated_activation_source_transitions.files.some(r=>r.path==='project/INSTALL_SESSION_CHAT.md'&&r.previous_active_blob_sha===utility[0].allowed_blob_sha&&r.allowed_blob_sha==='991dc1e9965d5d416f35f11350ccaf3143bf552e')&&p.verified_handoff_source_transitions?.external_release==='BLOCKED_EXTERNAL'&&p.verified_handoff_source_transitions.files.some(r=>r.path==='project/INSTALL_SESSION_CHAT.md'&&r.previous_active_blob_sha==='991dc1e9965d5d416f35f11350ccaf3143bf552e'&&r.allowed_blob_sha==='0ee245e8924794a9122c52ee7ad755d38b4375ec')&&p.bootstrap_presentation_source_transitions?.source_base_sha==='0468f34756d6b9c6e75c5ab8abca0da381914c87'&&p.bootstrap_presentation_source_transitions.external_release==='BLOCKED_EXTERNAL'&&p.bootstrap_presentation_source_transitions.files.some(r=>r.path==='project/INSTALL_SESSION_CHAT.md'&&r.previous_active_blob_sha==='0ee245e8924794a9122c52ee7ad755d38b4375ec'&&r.allowed_blob_sha==='a8a5dda30718a0bdad0a456a753243cf383393e2')&&p.unified_experience_source_transitions?.source_base_sha==='f23e4fef39ef19f4eb2d8801cc3630466da4dfb0'&&p.unified_experience_source_transitions.external_release==='BLOCKED_EXTERNAL'&&p.unified_experience_source_transitions.files.some(r=>r.path==='project/INSTALL_SESSION_CHAT.md'&&r.previous_active_blob_sha==='a8a5dda30718a0bdad0a456a753243cf383393e2'&&r.allowed_blob_sha==='8c616127736353d47ef66e98f4e0c983e3c8f0e2')&&p.startup_readiness_source_transitions?.source_base_sha==='b7fb2711973419c7a42efcf825734f05cecda48e'&&p.startup_readiness_source_transitions.external_release==='BLOCKED_EXTERNAL'&&p.startup_readiness_source_transitions.files.some(r=>r.path==='project/INSTALL_SESSION_CHAT.md'&&r.previous_active_blob_sha==='8c616127736353d47ef66e98f4e0c983e3c8f0e2'&&r.allowed_blob_sha==='76823ff068b5d224cf6d9d68ff93fd96d1e12dda')&&p.host_experience_source_transitions?.source_base_sha==='4ecd016a35673c9f980b555dfe7625930ba0516d'&&p.host_experience_source_transitions.external_release==='BLOCKED_EXTERNAL'&&p.host_experience_source_transitions.files.some(r=>r.path==='project/INSTALL_SESSION_CHAT.md'&&r.previous_active_blob_sha==='76823ff068b5d224cf6d9d68ff93fd96d1e12dda'&&r.allowed_blob_sha==='cd9ac7829db39d46cd96cdce18fe9763c16b8b6c')&&p.diary_single_consent_source_transitions?.source_base_sha==='a064788f18d8dfd04980220c4436a7900d35395d'&&p.diary_single_consent_source_transitions.external_release==='BLOCKED_EXTERNAL'&&p.diary_single_consent_source_transitions.files.filter(r=>r.path==='project/INSTALL_SESSION_CHAT.md').length===1&&p.diary_single_consent_source_transitions.files.some(r=>r.path==='project/INSTALL_SESSION_CHAT.md'&&r.previous_active_blob_sha==='cd9ac7829db39d46cd96cdce18fe9763c16b8b6c'&&r.allowed_blob_sha==='f52c2dcdb05c30d8fc0810a10fea3ae405a3c9cf')&&p.progressive_bootstrap_source_transitions?.source_base_sha==='a6720c45173ab56e671f49d7069e0e395c819a4d'&&p.progressive_bootstrap_source_transitions.external_release==='BLOCKED_EXTERNAL'&&p.progressive_bootstrap_source_transitions.files.filter(r=>r.path==='project/INSTALL_SESSION_CHAT.md').length===1&&p.progressive_bootstrap_source_transitions.files.some(r=>r.path==='project/INSTALL_SESSION_CHAT.md'&&r.previous_active_blob_sha==='f52c2dcdb05c30d8fc0810a10fea3ae405a3c9cf'&&r.allowed_blob_sha==='2f0f95a6d61d2876ed60a3dc47985a847c84dba7')&&p.oneshell_exact_handoff_source_transitions?.source_base_sha==='6a5020cf7e8f25a67c856be89d8d6ee9e7ac0d7a'&&p.oneshell_exact_handoff_source_transitions.external_release==='BLOCKED_EXTERNAL'&&p.oneshell_exact_handoff_source_transitions.files.filter(r=>r.path==='project/INSTALL_SESSION_CHAT.md').length===1&&p.oneshell_exact_handoff_source_transitions.files.some(r=>r.path==='project/INSTALL_SESSION_CHAT.md'&&r.previous_active_blob_sha==='2f0f95a6d61d2876ed60a3dc47985a847c84dba7'&&r.allowed_blob_sha==='8fe4a97fc5666bef9cdeb89873909b77b46372f3')&&p.oneshell_recovery_source_transitions?.schema==='ikant-oneshell-recovery-source-transitions/1'&&p.oneshell_recovery_source_transitions.source_base_sha==='5dc811d0359562e5d5f1f69ccec754f20087f192'&&p.oneshell_recovery_source_transitions.external_release==='BLOCKED_EXTERNAL'&&p.oneshell_recovery_source_transitions.files.filter(r=>r.path==='project/INSTALL_SESSION_CHAT.md').length===1&&p.oneshell_recovery_source_transitions.files.some(r=>r.path==='project/INSTALL_SESSION_CHAT.md'&&r.previous_active_blob_sha==='8fe4a97fc5666bef9cdeb89873909b77b46372f3'&&r.allowed_blob_sha==='4a0c59bd2672957f24e7dceef4382aedd1f0dd6d')&&p.cognitive_utility_source_transitions.external_release==='BLOCKED_EXTERNAL'&&p.counterfactual_revision_source_transitions.external_release==='BLOCKED_EXTERNAL'&&p.recurrent_reflection_source_transitions.external_release==='BLOCKED_EXTERNAL'&&p.dialogue_composition_source_transitions.external_release==='BLOCKED_EXTERNAL'&&p.functional_access_source_transitions.external_release==='BLOCKED_EXTERNAL'&&
  p.surface_unification_source_transitions.external_release==='BLOCKED_EXTERNAL'&&
  transition[0].previous_allowed_blob_sha==='e4dc4c50154f7b96d4e3cf82d8ca0436a25718b2'&&
  transition[0].baseline_blob_sha==='f669f490c692591fb4af97da50513a2ba5af8cd3','PINNED_SOURCE_TRANSITION');
 const hostFirst=p.oneshell_host_first_source_transitions;
 fail(hostFirst?.schema==='ikant-oneshell-host-first-source-transitions/1'&&hostFirst.source_base_sha==='9c88043cf67dc6d78f19345ec3813f2cf0106781'&&hostFirst.external_release==='BLOCKED_EXTERNAL'&&hostFirst.files.filter(r=>r.path==='project/INSTALL_SESSION_CHAT.md').length===1&&hostFirst.files.some(r=>r.path==='project/INSTALL_SESSION_CHAT.md'&&r.previous_active_blob_sha==='4a0c59bd2672957f24e7dceef4382aedd1f0dd6d'&&r.allowed_blob_sha==='90f93fd1338b1a771faf198c60ae46c414a15d32'),'OS14_GUIDE_SUCCESSOR');
 const os2=p.oneshell_source_transition;
 fail(os2?.source_base_sha==='ab65929a5e55113ba5f3988501797da2c56f5ee1'&&os2.authority===0&&os2.external_release==='BLOCKED_EXTERNAL'&&os2.files.filter(r=>r.path==='project/INSTALL_SESSION_CHAT.md').length===1&&os2.files.some(r=>r.path==='project/INSTALL_SESSION_CHAT.md'&&r.before?.sha===hostFirst?.files.find(x=>x.path===r.path)?.allowed_blob_sha&&r.after?.sha===p.scc_source_transition?.files.find(y=>y.path===r.path)?.before?.sha),'OS2_GUIDE_SUCCESSOR');
 fail(p.scc_source_transition?.source_base_sha==='06e113ba068b39021960435dd063cc1150c4e32e'&&p.scc_source_transition.authority===0&&p.scc_source_transition.external_release==='BLOCKED_EXTERNAL'&&p.scc_source_transition.files.filter(r=>r.path==='project/INSTALL_SESSION_CHAT.md').length===1&&p.scc_source_transition.files.some(r=>r.path==='project/INSTALL_SESSION_CHAT.md'&&r.after?.sha===p.scc3_source_transition?.files.find(y=>y.path===r.path)?.before?.sha),'SCC_GUIDE_SUCCESSOR');
 const guidePath='project/INSTALL_SESSION_CHAT.md',scc3Guide=p.scc3_source_transition?.files?.filter(r=>r.path===guidePath)??[];
 // SCC3 remains an exact historical epoch; current guide may advance only
 // through the existing authenticated successor chain and active blob checks.
 let guidePin=false;
 try{const latest=successorRows(p).get(guidePath);guidePin=scc3Guide.length===1&&
  (latest?.after?.sha??scc3Guide[0].after?.sha)===x.guideBlob&&
  resolveEngineeringPin(p,guidePath,scc3Guide[0].before.sha)===x.guideBlob;}catch{}
 fail(p.scc3_source_transition?.source_base_sha==='57bd056d3edbd133576d9fc321e44aa1f7a8d218'&&p.scc3_source_transition.authority===0&&p.scc3_source_transition.external_release==='BLOCKED_EXTERNAL'&&guidePin,'SCC3_GUIDE_SUCCESSOR');
 fail(x.document.startsWith('# iKant functional central-self integration — PR65 assurance')&&
   !x.document.includes('**Status: isolated candidate, not an opened PR')&&
   x.document.includes('## Remaining AND-gates: source, target runtime, external'),'CURRENT_DOCUMENT_STATUS');
 fail(x.document.includes('**15 pinned runtime files**')&&x.document.includes('**22 regular ZIP entries**')&&
   x.document.includes('BLOCKED_EXTERNAL'),'DOCUMENT_HONESTY');
 fail(x.prompt.includes('default SHADOW: lens+adapter ON; OFF rollback.')&&
   !x.prompt.includes('A Project prompt grants CANARY')&&Buffer.byteLength(x.prompt)<8000,'PROMPT_NON_AUTHORITY');
 fail(x.core.includes('const baselineControl=evaluateCausalLesion(')&&
   x.core.includes('const control=selectCoreControl(')&&
   x.core.includes('readOperatorTrustWitnesses')&&
   x.adapter.includes("if(mode==='OFF'")&&x.adapter.includes('readCentralSelfLensActivity')&&x.core.includes('selfLens:centralSelfLens')&&x.trust.includes("??'SHADOW'"),'ONE_CORE_DEFAULT_ON_GUARDED');
 fail(c.status==='REAL_CORE_INTEGRATED_SOURCE_CANDIDATE_NOT_RELEASED'&&
   c.source_execution_status==='ACTUAL_CORE_ADAPTER_AND_TRUST_MODULES_INTEGRATED_WITH_DEFAULT_SHADOW'&&
   c.target_native_status==='PENDING_FINAL_SHA_TARGET_NATIVE_RUNNER','SCOPED_STATUS');
 fail(c.logic==='SOURCE AND TARGET_RUNTIME AND EXTERNAL'&&
   c.external_status==='BLOCKED_EXTERNAL'&&c.real_canary_authorized===false&&
   c.rollout_active===false&&c.metrics.runtime_production_ready===false,'EXTERNAL_AND_RELEASE_BOUNDARY');
 fail(gate.feature_flag_default==='SHADOW'&&gate.adapter_default==='ACTIVE_OBSERVATION_WITHOUT_CONTROL_OVERRIDE'&&gate.explicit_off_rollback===true&&gate.shadow_writes_decision===false&&
   gate.production_canary_authorized===false&&
   gate.prompt_install_in_chatgpt==='NOT_ATTESTED'&&
   gate.independent_utility==='BLOCKED_EXTERNAL'&&
   gate.issuer_consent_revocation_field_evidence==='BLOCKED_EXTERNAL','CONTROL_PLANE_GATE');
 fail(gate.handoff_runtime_count===15&&gate.handoff_setup_count===4&&gate.handoff_total_regular_entries===22,'CONTRACT_ZIP_COUNTS');
 fail(c.source_checks_observed_from_github?.pr65_pre_documentation_head==='5938469176ba0904ecbb252c93ac07d7f4881d28'&&
   c.source_checks_observed_from_github.pr65_native_workflow_results?.conversation_handoff_package?.run===46610130476&&
   gate.final_sha_verification==='REQUIRED_AFTER_DOC_CHANGE','PINNED_HISTORICAL_CI');
 return errors;
}

test('Central-self source coherence: real core, signed trust, adapter, handoff and bounded claim',()=>{
 const x=snapshot();
 assert.deepEqual(validate(x),[]);
 assert.equal(x.runtime.length,20);
});

test('Central-self coherence falsification: adversarial contract, handoff and authority mutations',()=>{
 const attacks=[
  [x=>{x.guide=x.guide.replace('**20 pinned Node/runtime dependency files**','**13 pinned Node/runtime dependency files**');},'GUIDE_SOURCE_COUNT'],
  [x=>{x.guide=x.guide.replace('(**27 regular file entries**)','(**20 regular file entries**)');},'GUIDE_ZIP_COUNT'],
  [x=>{x.runtime=x.runtime.filter(v=>v!=='src/focus-trust-policy.mjs');},'RUNTIME_CLOSURE'],
  [x=>{x.setup=x.setup.filter(v=>v!=='project/PROMPT.md');},'PROJECT_SETUP'],
  [x=>{x.document=x.document.replace('# iKant functional central-self integration — PR65 assurance','# Pre-PR65 — old draft');},'CURRENT_DOCUMENT_STATUS'],
  [x=>{x.document=x.document.replace('**22 regular ZIP entries**','**20 regular ZIP entries**');},'DOCUMENT_HONESTY'],
  [x=>{x.prompt+='\nA Project prompt grants CANARY';},'PROMPT_NON_AUTHORITY'],
  [x=>{x.core=x.core.replace('const control=selectCoreControl(','const control=baselineControl; selectCoreControl(');},'ONE_CORE_DEFAULT_ON_GUARDED'],
  [x=>{x.contract.status='PRODUCTION_RELEASED';},'SCOPED_STATUS'],
  [x=>{x.contract.target_native_status='PASS_GLOBAL';},'SCOPED_STATUS'],
  [x=>{x.contract.external_status='PASS';},'EXTERNAL_AND_RELEASE_BOUNDARY'],
  [x=>{x.contract.real_canary_authorized=true;},'EXTERNAL_AND_RELEASE_BOUNDARY'],
  [x=>{x.contract.rollout_active=true;},'EXTERNAL_AND_RELEASE_BOUNDARY'],
  [x=>{x.contract.integration_coherence_acceptance.feature_flag_default='CANARY';},'CONTROL_PLANE_GATE'],
  [x=>{x.contract.integration_coherence_acceptance.explicit_off_rollback=false;},'CONTROL_PLANE_GATE'],
  [x=>{x.core=x.core.replace('selfLens:centralSelfLens','selfLens:null');},'ONE_CORE_DEFAULT_ON_GUARDED'],
  [x=>{x.prompt=x.prompt.replace('default SHADOW: lens+adapter ON; OFF rollback.','default OFF');},'PROMPT_NON_AUTHORITY'],
  [x=>{x.contract.integration_coherence_acceptance.independent_utility='PASS';},'CONTROL_PLANE_GATE'],
  [x=>{x.contract.integration_coherence_acceptance.prompt_install_in_chatgpt='INSTALLED';},'CONTROL_PLANE_GATE'],
  [x=>{x.contract.integration_coherence_acceptance.handoff_total_regular_entries=20;},'CONTRACT_ZIP_COUNTS'],
  [x=>{x.provenance.production_admission_source_transition.files.find(v=>v.path==='project/INSTALL_SESSION_CHAT.md').allowed_blob_sha='0'.repeat(40);},'PINNED_SOURCE_TRANSITION'],
  [x=>{x.contract.source_checks_observed_from_github.pr65_native_workflow_results.conversation_handoff_package.run=0;},'PINNED_HISTORICAL_CI'],
  [x=>{x.provenance.surface_unification_source_transitions.files.find(v=>v.path==='project/INSTALL_SESSION_CHAT.md').previous_active_blob_sha='0'.repeat(40);},'PINNED_SOURCE_TRANSITION'],
  [x=>{x.provenance.surface_unification_source_transitions.files.find(v=>v.path==='project/INSTALL_SESSION_CHAT.md').allowed_blob_sha='0'.repeat(40);},'PINNED_SOURCE_TRANSITION'],
  [x=>{x.provenance.surface_unification_source_transitions.external_release='AUTHORIZED';},'PINNED_SOURCE_TRANSITION'],
  [x=>{x.provenance.functional_access_source_transitions.files.find(v=>v.path==='project/INSTALL_SESSION_CHAT.md').previous_active_blob_sha='0'.repeat(40);},'PINNED_SOURCE_TRANSITION'],
  [x=>{x.provenance.functional_access_source_transitions.files.find(v=>v.path==='project/INSTALL_SESSION_CHAT.md').allowed_blob_sha='0'.repeat(40);},'PINNED_SOURCE_TRANSITION'],
  [x=>{x.provenance.functional_access_source_transitions.external_release='AUTHORIZED';},'PINNED_SOURCE_TRANSITION'],
  [x=>{x.provenance.dialogue_composition_source_transitions.files.find(v=>v.path==='project/INSTALL_SESSION_CHAT.md').allowed_blob_sha='0'.repeat(40);},'PINNED_SOURCE_TRANSITION'],
  [x=>{x.provenance.dialogue_composition_source_transitions.external_release='AUTHORIZED';},'PINNED_SOURCE_TRANSITION'],
  [x=>{x.provenance.oneshell_recovery_source_transitions.external_release='AUTHORIZED';},'PINNED_SOURCE_TRANSITION'],
  [x=>{x.provenance.oneshell_recovery_source_transitions.files.find(v=>v.path==='project/INSTALL_SESSION_CHAT.md').previous_active_blob_sha='0'.repeat(40);},'PINNED_SOURCE_TRANSITION'],
  [x=>{x.provenance.oneshell_recovery_source_transitions.files.find(v=>v.path==='project/INSTALL_SESSION_CHAT.md').allowed_blob_sha='0'.repeat(40);},'PINNED_SOURCE_TRANSITION'],
  [x=>{x.provenance.scc3_source_transition.files.find(v=>v.path==='project/INSTALL_SESSION_CHAT.md').after.sha='0'.repeat(40);},'SCC3_GUIDE_SUCCESSOR'],
  [x=>{x.provenance.successor_transitions.find(t=>t.files.some(v=>v.path==='project/INSTALL_SESSION_CHAT.md')).files.find(v=>v.path==='project/INSTALL_SESSION_CHAT.md').after.sha='0'.repeat(40);},'SCC3_GUIDE_SUCCESSOR'],
  [x=>{x.guideBlob='0'.repeat(40);},'SCC3_GUIDE_SUCCESSOR']
 ];
 const observed=[];
 for(const [mutate,expect] of attacks){const x=snapshot();mutate(x);const errors=validate(x);assert.ok(errors.includes(expect),'SURVIVING_PHYSICAL_OR_CONTRACT_LESION:'+expect);observed.push(expect);}
 assert.equal(observed.length,36);
});
