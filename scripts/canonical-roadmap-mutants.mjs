#!/usr/bin/env node
// Physically alter isolated JSON/Markdown source copies, not logical in-memory masks.
// A green original file is required before each mutation; mutated runtime must fail its named gate.
import {readFileSync,writeFileSync,mkdirSync,copyFileSync,mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join,resolve,dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
import {spawnSync} from 'node:child_process';
const root=resolve(dirname(fileURLToPath(import.meta.url)),'..');
const script=join(root,'scripts/canonical-roadmap-check.mjs');
const contract='contracts/canonical-roadmap.json';
const archive='contracts/mcp-r10-release-gate.json';
const files=[contract,archive,'contracts/mcp-release-roadmap-r10.json',
  'contracts/m1-linear-roadmap.json','contracts/m2-linear-roadmap.json',
  'contracts/audit4-reflection2-source.json',
  'README.md','docs/INDEX.md','docs/ROADMAP.md'];
const changes=[
 ['engineering_route_removed',contract,c=>{delete c.roadmap_alignment.convergence.active_route.engineering;return c;},'ENGINEERING_ROUTE'],
 ['engineering_crosswalk_loss',contract,c=>{c.roadmap_alignment.convergence.active_route.engineering[0].covers.pop();return c;},'ENGINEERING_CROSSWALK'],
 ['engineering_false_pass',contract,c=>{c.roadmap_alignment.convergence.active_route.engineering[0].status='PASS_SCOPED';return c;},'ENGINEERING_UNATTESTED_PROMOTION'],
 ['engineering_external_bypass',contract,c=>{c.roadmap_alignment.convergence.active_route.engineering[2].status='OPEN';return c;},'ENGINEERING_UNATTESTED_PROMOTION'],
 ['engineering_competing_route',contract,c=>{c.roadmap_alignment.convergence.active_route.schema='ikant-operational-phase-route/1';return c;},'COMPETING_ENGINEERING_ROUTE'],
 ['active_route_removed',contract,c=>{delete c.roadmap_alignment.convergence.active_route;return c;},'ACTIVE_ROUTE_MISSING'],
 ['active_duplicate',contract,c=>{c.roadmap_alignment.convergence.active_route.phases[5].id='F04';return c;},'ACTIVE_PHASE_BINDING'],
 ['active_early_close',contract,c=>{c.roadmap_alignment.convergence.active_route.phases[4].closure.merge='0'.repeat(40);return c;},'ACTIVE_UNVERIFIED_CLOSURE'],
 ['active_crosswalk_loss',contract,c=>{c.roadmap_alignment.convergence.active_route.subphases.pop();return c;},'ACTIVE_SUBPHASE_CROSSWALK'],
 ['active_external_waiver',contract,c=>{c.roadmap_alignment.convergence.active_route.external='PASS';return c;},'ACTIVE_ROUTE_SCOPE'],
 ['stage_removed',contract,c=>{c.stages.pop();return c;},'STAGE_COUNT_DRIFT'],
 ['forward_cycle',contract,c=>{c.stages[3].needs=['K3'];return c;},'NOT_LINEAR'],
 ['fake_authorization_pass',contract,c=>{c.stages[2].status='PASS_SCOPED';return c;},'UNATTESTED_PASS'],
 ['fake_chatgpt_pass',contract,c=>{c.stages[4].status='PASS_SCOPED';return c;},'UNATTESTED_PASS'],
 ['forged_git_source',contract,c=>{c.baseline.main_head='0'.repeat(40);return c;},'UNPINNED_SOURCE'],
 ['global_m2_before_staging',contract,c=>{c.stages[4].covers=c.stages[4].covers.filter(x=>x!=='M2_GLOBAL');c.stages[3].covers.push('M2_GLOBAL');return c;},'M2_GLOBAL_BEFORE_STAGING'],
 ['w5_false_render_dependency',contract,c=>{c.stages[5].scientific_note='W5 requires Render';return c;},'W5_FALSE_RENDER_DEPENDENCY'],
 ['obsolete_roadmap_reactivated',archive,c=>{c.roadmap_authority='LIVE';return c;},'COMPETING_ACTIVE_ROADMAP'],
 ['generated_doc_drift','docs/ROADMAP.md',x=>x+'\nWRONG_STALE_OUTPUT\n','GENERATED_DOC_DRIFT'],
 ['readme_link_removed','README.md',x=>x.replaceAll('docs/ROADMAP.md','docs/DEPRECATED.md'),'CANONICAL_LINK_MISSING'],
 ['first_open_forged',contract,c=>{c.plan_semantics.first_open='K3';return c;},'FIRST_UNRESOLVED_DRIFT'],
 ['rollback_removed',contract,c=>{c.stages[1].rollback='';return c;},'MISSING_GATE'],
 ['w5_missing',contract,c=>{c.stages[5].covers=c.stages[5].covers.filter(x=>x!=='W5_SAME_LLM');return c;},'MISSING_CROSSWALK'],
 ['cognitive_consumer_removed',contract,c=>{c.refactor_hypothesis.sequence=c.refactor_hypothesis.sequence.filter(s=>s.id!=='K2.CONSUMER');return c;},'COGNITIVE_CONSUMER_MISSING'],
 ['cognitive_false_global_pass',contract,c=>{c.refactor_hypothesis.status='PASS_SCOPED';return c;},'REFACTOR_PREMATURE_PASS'],
 ['trusted_external_claim_forged',contract,c=>{c.refactor_hypothesis.sequence[1].gates[2].status='PASS_SCOPED';return c;},'REFACTOR_EXTERNAL_TRUST_FORGED'],
 ['evidence_oracle_removed',contract,c=>{c.refactor_hypothesis.sequence[4].gates[1].negative_oracle='';return c;},'REFACTOR_ORACLE_MISSING'],
 ['source_dependency_removed',contract,c=>{c.refactor_hypothesis.sequence[2].requires=[];return c;},'REFACTOR_CHAIN_BROKEN'],
 ['new_writer_smuggled',contract,c=>{c.refactor_hypothesis.invariants.single_writer=false;return c;},'REFACTOR_OWNER_DRIFT'],
 ['cognitive_owner_moved_before_evidence',contract,c=>{c.refactor_hypothesis.sequence[3].audit4_owner_ids=['R11'];return c;},'REFACTOR_AUDIT_OWNER_DRIFT'],
 ['global_one_leaf_dropped',contract,c=>{c.refactor_hypothesis.global_leaf_ids.pop();return c;},'REFACTOR_GLOBAL_LEAF_DRIFT'],
 ['fake_universal_minimum',contract,c=>{c.refactor_hypothesis.minimality.claim='UNIVERSAL_OPTIMUM_PROVEN';return c;},'REFACTOR_MINIMALITY_OVERCLAIM'],
 ['unblinded_self_scoring_promoted',contract,c=>{c.refactor_hypothesis.invariants.cognitive_benefit_requires_independent_same_llm=false;return c;},'REFACTOR_SELF_REVIEW'],
 ['real_chatgpt_stage_bypassed',contract,c=>{c.refactor_hypothesis.sequence[6].stage='K2';return c;},'REFACTOR_CHAIN_BROKEN'],
 ['early_cognitive_prototype_called_final',contract,c=>{c.refactor_hypothesis.early_study_rule='K2 local evidence alone proves benefit';return c;},'REFACTOR_EARLY_RESEARCH_PROMOTION'],
 ['disable_post_slice_gate',contract,c=>{c.refactor_hypothesis.continuation.gate='OPTIONAL';return c;},'CONTINUATION_GATE_MISSING'],
 ['fixed_eight_pr_forecast',contract,c=>{c.refactor_hypothesis.continuation.fixed_pr_count=true;return c;},'FIXED_PR_COUNT_FORBIDDEN'],
 ['drop_audit_scope',contract,c=>{c.refactor_hypothesis.continuation.coverage='24_ONLY';return c;},'CONTINUATION_AUDIT_COVERAGE_DRIFT'],
 ['skip_first_unresolved',contract,c=>{c.refactor_hypothesis.continuation.next_selection='FIRST_GREEN';return c;},'FIRST_UNRESOLVED_SELECTION_DISABLED'],
 ['disable_stall_replan',contract,c=>{c.refactor_hypothesis.continuation.no_progress='KEEP_GOING';return c;},'NO_PROGRESS_STOP_REMOVED'],
 ['self_reported_pass_proof',contract,c=>{c.refactor_hypothesis.continuation.evidence_authority='PASS_REPORTED';return c;},'UNVERIFIED_COMPLETION'],
 ['stale_sha_proof',contract,c=>{c.refactor_hypothesis.continuation.invalidation='NONE';return c;},'STALE_PROOF_ALLOWED'],
 ['external_gate_silently_removed',contract,c=>{c.refactor_hypothesis.local_work_policy.external_gate_ids.pop();return c;},'LOCAL_FIRST_DEFERRED_COVERAGE_LOSS'],
 ['operator_source_authority_waived',contract,c=>{c.refactor_hypothesis.local_work_policy.deferred_audit_ids=c.refactor_hypothesis.local_work_policy.deferred_audit_ids.filter(x=>x!=='S04');return c;},'LOCAL_FIRST_DEFERRED_COVERAGE_LOSS'],
 ['local_slice_skips_cognition',contract,c=>{c.refactor_hypothesis.local_work_policy.first_local_slice='K3.STAGING';return c;},'LOCAL_FIRST_NEXT_SELECTION_DRIFT'],
 ['external_global_pass_forged',contract,c=>{c.refactor_hypothesis.local_work_policy.global_gate='OPTIONAL';return c;},'LOCAL_FIRST_GLOBAL_AUTHORITY_FORGED'],
 ['remote_effects_implicitly_authorized',contract,c=>{c.refactor_hypothesis.local_work_policy.no_implicit_deployment=false;return c;},'LOCAL_FIRST_UNSAFE_SIDE_EFFECT'],
 ['eight_prs_reintroduced',contract,c=>{c.refactor_hypothesis.local_work_policy.no_fixed_pr_count=false;return c;},'LOCAL_FIRST_REPLAN_DISABLED'],
 ['local_negative_oracle_dropped',contract,c=>{c.refactor_hypothesis.local_work_policy.local_slices[0].negative_oracle='';return c;},'LOCAL_FIRST_OWNERS_OR_ORACLES_MISSING'],
 ['external_handoff_drift_undocumented',contract,c=>{c.refactor_hypothesis.local_work_policy.local_slices[2].external_deferred+=' UNSUPPORTED CHANGE';return c;},'GENERATED_DOC_DRIFT'],
 ['forged_local_history_global_pass',contract,c=>{c.refactor_hypothesis.local_work_policy.rounds=[{index:1,head_sha:'a'.repeat(40),selected_slice:'K2.LINEAGE',observations:[],rollback:'REVERT_LOCAL_ONLY',reported_global_pass:true}];return c;},'LOCAL_FIRST_HISTORY_FALSE_PASS']
];
function run(directory){
 const p=spawnSync(process.execPath,[script,'--check','--root='+directory],{cwd:root,timeout:10000,encoding:'utf8',maxBuffer:600000});
 return {exit:p.status,error:p.error?.message,output:(p.stdout??'')+(p.stderr??'')};
}
const outcomes=[];
for(const [name,path,mutate,expected] of changes){
 const dir=mkdtempSync(join(tmpdir(),'ikant-roadmap-physical-'));
 try{
  for(const file of files){const to=join(dir,file);mkdirSync(dirname(to),{recursive:true});copyFileSync(join(root,file),to);}
  const pre=run(dir);
  if(pre.exit!==0||!pre.output.includes('"six_stages":6')){outcomes.push({name,status:'BROKEN_GREEN_PREIMAGE'});continue;}
  const full=join(dir,path);
  let raw=readFileSync(full,'utf8');
  if(path.endsWith('.json'))raw=JSON.stringify(mutate(JSON.parse(raw)),null,2)+'\n';
  else raw=mutate(raw);
  writeFileSync(full,raw);
  const after=run(dir);
  outcomes.push({name,status:after.exit!==0&&after.output.includes(expected)?'KILLED':'SURVIVED',expected,actual:after.output.slice(0,180)});
 }finally{rmSync(dir,{recursive:true,force:true});}
}
const killed=outcomes.filter(x=>x.status==='KILLED').length;
console.log('ROADMAP_PHYSICAL_RESULTS='+JSON.stringify({schema:'ikant-roadmap-physical-falsification/1',total:changes.length,killed,outcomes}));
if(killed!==changes.length)process.exitCode=1;
