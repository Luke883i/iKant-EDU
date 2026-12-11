import {loadSourceManifest} from '../scripts/recurrent-integral-completion.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,mkdtempSync,rmSync,existsSync,mkdirSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {resolve,dirname,join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';
import {spawnSync} from 'node:child_process';
import {localMethodTransition} from '../scripts/recurrent-integral-completion.mjs';

const ROOT=resolve(dirname(fileURLToPath(import.meta.url)),'..');
const MANIFEST='contracts/repository-simplification-decisions.json';
const read=p=>readFileSync(join(ROOT,p),'utf8');
const load=()=>loadSourceManifest();
const gitBlob=bytes=>{const b=Buffer.isBuffer(bytes)?bytes:Buffer.from(bytes);return createHash('sha1').update(`blob ${b.length}\0`).update(b).digest('hex');};
// Engineering-only oracle: immutable selected historical commit, not the current
// manifest under test. Derive only source coordinates; semantic checks stay below.
const historicalPairCache=new Map();
function historicalPairs(commit,key){
 const cacheKey=commit+':'+key;
 if(!historicalPairCache.has(cacheKey)){
  const git=(...args)=>{const r=spawnSync('git',['--no-replace-objects',...args],{cwd:ROOT,encoding:'utf8'});assert.equal(r.status,0,'HISTORICAL_GIT:'+args.join(' '));return r.stdout;};
  assert.match(commit,/^[0-9a-f]{40}$/);
  const section=JSON.parse(git('show',commit+':'+MANIFEST))[key];
  assert.match(section.source_base_sha,/^[0-9a-f]{40}$/);
  assert.equal(git('rev-parse',commit+'^1').trim(),section.source_base_sha);
  const tree=sha=>new Map(git('ls-tree','-r',sha).trimEnd().split('\n').map(line=>{const [meta,path]=line.split('\t');return [path,meta.split(' ')[2]];}));
  const before=tree(section.source_base_sha),after=tree(commit),pairs=new Map();
  for(const row of section.files){
   assert.ok(!pairs.has(row.path)&&after.has(row.path),'HISTORICAL_PATH:'+row.path);
   const pair=[before.get(row.path)??null,after.get(row.path)];
   assert.deepEqual(pair,[row.previous_active_blob_sha,row.allowed_blob_sha],'HISTORICAL_PAIR:'+row.path);
   pairs.set(row.path,pair);
  }
  historicalPairCache.set(cacheKey,pairs);
 }
 return historicalPairCache.get(cacheKey);
}
const archived=['P0_ONESHELL_FIELD_GATE.md','PR15_ONESHELL_VOICE_V2.md','R12_CORA_COGNITIVE_CONTRACT.md','V4_CORA_CONVERGENCE.md','V4_CORA_DOD_EXECUTION.md'];
const business={
 'k2-lineage-check.mjs':'source-provenance-check.mjs',
 'k2-precommit-check.mjs':'forecast-commitment-check.mjs',
 'k2-cognitive-delta-check.mjs':'evidence-based-belief-revision-check.mjs',
 'k2-cognitive-consumer-check.mjs':'revision-impact-on-decisions-check.mjs'
};
const native={
 'test/k2-lineage-contract.test.mjs':'test/source-provenance-contract.test.mjs',
 'test/k2-precommit-contract.test.mjs':'test/forecast-commitment-contract.test.mjs',
 'test/k2-cognitive-delta-contract.test.mjs':'test/evidence-based-belief-revision-contract.test.mjs',
 'test/k2-cognitive-consumer-contract.test.mjs':'test/revision-impact-on-decisions-contract.test.mjs'
};
const pr58AmendmentPaths=[
 'contracts/documentation-reader-dod.json',
 'docs/V6_SAME_LLM_COORDINATION.md',
 'test/documentation-reader-dod.test.mjs',
 'test/documentation-reticulum.test.mjs',
 'test/readme-reticular.test.mjs'
];
const stagingDisclosurePaths=[
 'docs/MCP_RENDER_GATES.md',
 'docs/K3_POST44_RENDER_PILOT.md',
 'docs/K4_CHATGPT_PLUGIN_PROJECT_PARITY.md'
];
const allowedChanged=new Set([
 'README.md','docs/INDEX.md','docs/DOCUMENTATION_REGISTER.md',
 'contracts/architecture-census-receipt.json',
 'docs/K2_PRECOMMIT_ASSURANCE.md','docs/K2_COGNITIVE_CONSUMER_ASSURANCE.md',
 '.github/workflows/ci.yml',
 ...archived.map(p=>'docs/'+p),...Object.keys(business).map(p=>'scripts/'+p),
 ...Object.keys(native)
]);
// Explicit historical order is an oracle, not inferred from the manifest under test.
const transitionKeys=[
 'pr58_verified_document_amendments',
 'operator_reported_render_staging_amendments',
 'scientific_self_lens_amendments',
 'production_admission_source_transition',
 'language_session_source_transitions',
 'transaction_recovery_source_transitions',
 'structured_voice_source_transitions',
 'semantic_generalization_source_transitions',
 'cognitive_qualification_source_transitions',
 'product_delivery_source_transitions',
 'memory_ranking_source_transitions',
 'proposition_composition_source_transitions',
 'surface_unification_source_transitions',
 'functional_access_source_transitions',
 'dialogue_composition_source_transitions',
 'roadmap_alignment_source_transitions',
 'dialogue_knowledge_source_transitions',
 'complete_cognition_source_transitions',
 'knowledge_triangle_source_transitions',
 'recurrent_reflection_source_transitions',
 'counterfactual_revision_source_transitions',
 'cognitive_utility_source_transitions',
 'roadmap_convergence_source_transitions',
 'foundation_qualification_source_transitions',
 'adaptive_recurrence_source_transitions',
 'adaptive_contextual_source_transitions',
 'adaptive_convergence_source_transitions',
 'adaptive_reassessment_source_transitions',
 'documentation_governance_source_transitions',
 'documentation_navigation_source_transitions',
 'interdomain_qualification_source_transitions',
 'economy_source_transitions',
 'settlement_source_transitions',
 'integrated_activation_source_transitions',
 'semantic_audit_source_transitions',
 'roadmap_projection_source_transitions',
 'verified_handoff_source_transitions',
 'runtime_consolidation_source_transitions',
 'bootstrap_presentation_source_transitions',
 'unified_experience_source_transitions',
 'startup_readiness_source_transitions',
 'host_experience_source_transitions',
 'diary_single_consent_source_transitions',
 'progressive_bootstrap_source_transitions',
 'oneshell_exact_handoff_source_transitions',
 'oneshell_continuity_source_transitions',
 'durable_export_source_transitions',
 'oneshell_recovery_source_transitions',
 'oneshell_host_first_source_transitions',
 'qualified_cognitive_value_source_transitions',
 'oneshell_composition_source_transitions',
 'constitutional_integrity_source_transitions',
 'attributable_experience_source_transitions',
 'experimental_self_source_transitions',
 'unified_governance_source_transitions',
 'method_effect_source_transitions',
 'deductive_class_source_transitions',
];
function declaredTransitions(c,documents=true){
 return new Map(transitionKeys.slice(documents?0:2).flatMap(k=>k==='production_admission_source_transition'?c[k].files.filter(row=>row.scope==='HISTORICAL_COMPATIBILITY_CONSUMER'):c[k].files).map(row=>[row.path,row]));
}
// A transition advances only its exact predecessor; preserve chain order and null.
const chainPin=(next,files)=>(path,previous)=>{const row=files.get(path);return next(path,row?.previous_active_blob_sha===previous?row.allowed_blob_sha:previous);};
function validate(c){
 const errors=[];
 let local=new Map();
 try{local=localMethodTransition();}catch(e){errors.push('LOCAL_TRANSITION_INVALID:'+e.message);}
 if(JSON.stringify(c?.local_direct_method_source_transition)!==JSON.stringify(load().local_direct_method_source_transition))errors.push('LOCAL_TRANSITION_DECLARATION_DRIFT');
 const resolveLocal=(path,previous)=>local.has(path)&&local.get(path).previous_active_blob_sha===previous?local.get(path).allowed_blob_sha:previous;
 if(c?.schema!=='ikant-repository-simplification-decisions/1'||c?.status!=='SOURCE_SCOPED_NOT_GLOBAL_ACCEPTANCE')errors.push('CENSUS_FALSE_SCHEMA_OR_APPROVAL');
 if(c?.baseline?.commit!=='f87bae3d174cb5f6649f70ede563724bf819dcff'||
    c?.baseline?.tree!=='2ec295ae7b5a9337c4933ad3f349908b35a8b033'||
    c?.baseline?.tracked!==315)errors.push('BASELINE_DRIFT');
 if(c?.global_and?.length!==10||new Set(c.global_and).size!==10||
    c?.no_global_acceptance_without?.length!==3)errors.push('AND_DOD_LEAF_LOSS');
 if(!Array.isArray(c.objects)||c.objects.length!==315)errors.push('MISSING_OBJECT');
 const paths=new Set();
 for(const row of c.objects??[]){
  if(!Array.isArray(row)||row.length!==5){errors.push('BAD_ROW_SHAPE');continue;}
  const [path,sha,decision,count]=row;
  if(typeof path!=='string'||path.startsWith('/')||path.includes('..'))errors.push('UNSAFE_OBJECT_PATH');
  if(paths.has(path))errors.push('DUPLICATE_OBJECT_PATH');
  paths.add(path);
  if(!/^[a-f0-9]{40}$/.test(sha)||!Number.isInteger(count)||count<0)errors.push('BAD_SOURCE_EVIDENCE');
  if(!Object.hasOwn(c?.decision_codes??{},decision))errors.push('UNKNOWN_DECISION_CODE');
 }
 if(!c.objects?.some(row=>row[0]==='src/core.mjs')||!c.objects?.some(row=>row[0]==='ontology.json'))errors.push('PRODUCT_OWNERS_ABSENT');
 // The follow-up PR may change historical baseline objects only when the exact
 // BEFORE and AFTER Git blob IDs are independently named. A new arbitrary
 // allowlist would silently weaken the 315-object source-provenance guarantee.
 const amendment=c?.pr58_verified_document_amendments;
 if(amendment?.schema!=='ikant-scoped-original-blob-amendments/1'||
    amendment?.status!=='SOURCE_SCOPED_PENDING_FINAL_PR_SHA_NATIVE_PROOF'||
    !Array.isArray(amendment?.files)||amendment.files.length!==pr58AmendmentPaths.length)
   errors.push('PR58_AMENDMENT_SCHEMA');
 const declared=new Map(),orig=new Map((c.objects??[]).map(r=>[r[0],r[1]]));
 const classes=c?.deductive_class_source_transitions,classFiles=new Map(),expectedClass=new Map([...historicalPairs('1ece6d3147c53e83e62b5e3df3d4cb603597f0b6','deductive_class_source_transitions')].map(([path,pair])=>[path,pair[0]]));
 if(classes?.schema!=='ikant-deductive-class-source-transitions/1'||classes.source_base_sha!=='e3ccecaeaff898038b86e8e1bad54494a9c4cc21'||classes.external_release!=='BLOCKED_EXTERNAL'||!Array.isArray(classes.files)||classes.files.length!==expectedClass.size)errors.push('CLASS_TRANSITION_SCHEMA');
 for(const row of Array.isArray(classes?.files)?classes.files:[]){if(!expectedClass.has(row?.path)||classFiles.has(row.path)||row.previous_active_blob_sha!==expectedClass.get(row.path)||row.baseline_blob_sha!==(orig.get(row.path)??null)||!row.reason||!existsSync(join(ROOT,row.path))||gitBlob(readFileSync(join(ROOT,row.path)))!==resolveLocal(row.path,row.allowed_blob_sha)||row.allowed_blob_sha===row.previous_active_blob_sha)errors.push('CLASS_SOURCE_DRIFT:'+row?.path);classFiles.set(row.path,row);}
 const resolveClass=chainPin(resolveLocal,classFiles);
 const method=c?.method_effect_source_transitions,methodFiles=new Map(),expectedMethod=new Map([...historicalPairs('e3ccecaeaff898038b86e8e1bad54494a9c4cc21','method_effect_source_transitions')].map(([path,pair])=>[path,pair[0]]));
 if(method?.schema!=='ikant-method-effect-source-transitions/1'||method.source_base_sha!=='a4220342d9d841fa7c08e45fa7521c7a49772e0d'||method.external_release!=='BLOCKED_EXTERNAL'||!Array.isArray(method.files)||method.files.length!==expectedMethod.size)errors.push('METHOD_TRANSITION_SCHEMA');
 for(const row of Array.isArray(method?.files)?method.files:[]){if(!expectedMethod.has(row?.path)||methodFiles.has(row.path)||row.previous_active_blob_sha!==expectedMethod.get(row.path)||row.baseline_blob_sha!==(orig.get(row.path)??null)||!row.reason||!existsSync(join(ROOT,row.path))||gitBlob(readFileSync(join(ROOT,row.path)))!==resolveClass(row.path,row.allowed_blob_sha)||row.allowed_blob_sha===row.previous_active_blob_sha)errors.push('METHOD_SOURCE_DRIFT:'+row?.path);methodFiles.set(row.path,row);}
 const resolveMethod=chainPin(resolveClass,methodFiles);
 const f04=c?.unified_governance_source_transitions,f04Files=new Map(),expectedF04=new Map([...historicalPairs('a4220342d9d841fa7c08e45fa7521c7a49772e0d','unified_governance_source_transitions')].map(([path,pair])=>[path,pair[0]]));
 if(f04?.schema!=='ikant-unified-governance-source-transitions/1'||f04.source_base_sha!=='c6c56fdc6ba239c96f1c33f10703f6506ef529ad'||f04.external_release!=='BLOCKED_EXTERNAL'||!Array.isArray(f04.files)||f04.files.length!==expectedF04.size)errors.push('F04_TRANSITION_SCHEMA');
 for(const row of f04?.files??[]){
  if(!expectedF04.has(row.path)||f04Files.has(row.path)||row.previous_active_blob_sha!==expectedF04.get(row.path)||row.baseline_blob_sha!==(orig.get(row.path)??null)||!row.reason||!existsSync(join(ROOT,row.path))||gitBlob(readFileSync(join(ROOT,row.path)))!==resolveMethod(row.path,row.allowed_blob_sha)||row.allowed_blob_sha===row.previous_active_blob_sha)errors.push('F04_SOURCE_DRIFT:'+row.path);
  f04Files.set(row.path,row);
 }
 const resolveF04=chainPin(resolveMethod,f04Files);
 const experimental=c?.experimental_self_source_transitions,experimentalFiles=new Map(),expectedExperimental=new Map([...historicalPairs('c6c56fdc6ba239c96f1c33f10703f6506ef529ad','experimental_self_source_transitions')].map(([path,pair])=>[path,pair[0]]));
 if(experimental?.schema!=='ikant-experimental-self-source-transitions/1'||experimental?.source_base_sha!=='e615f0f276755a0283d3a08364c299d88697d945'||experimental?.external_release!=='BLOCKED_EXTERNAL'||!Array.isArray(experimental?.files)||experimental.files.length!==expectedExperimental.size)errors.push('EXPERIMENTAL_SELF_TRANSITION_SCHEMA');
 for(const row of Array.isArray(experimental?.files)?experimental.files:[]){const known=expectedExperimental.get(row?.path);if(!expectedExperimental.has(row?.path)||experimentalFiles.has(row.path)||!row.reason||row.baseline_blob_sha!==(orig.get(row.path)??null)||row.previous_active_blob_sha!==known||!existsSync(join(ROOT,row.path))||gitBlob(readFileSync(join(ROOT,row.path)))!==resolveF04(row.path,row.allowed_blob_sha)||row.allowed_blob_sha===known)errors.push('EXPERIMENTAL_SELF_SOURCE_DRIFT:'+row?.path);experimentalFiles.set(row.path,row);}
 const resolveExperimental=chainPin(resolveF04,experimentalFiles);
 const attributable=c?.attributable_experience_source_transitions,attributableFiles=new Map(),expectedAttributable=new Map([...historicalPairs('e615f0f276755a0283d3a08364c299d88697d945','attributable_experience_source_transitions')].map(([path,pair])=>[path,pair[0]]));
 if(attributable?.schema!=='ikant-attributable-experience-source-transitions/1'||attributable?.source_base_sha!=='fba85cfe0bf712f50980d1e3be302b6c345e85b2'||attributable?.external_release!=='BLOCKED_EXTERNAL'||!Array.isArray(attributable?.files)||attributable.files.length!==expectedAttributable.size)errors.push('ATTRIBUTABLE_TRANSITION_SCHEMA');
 for(const row of Array.isArray(attributable?.files)?attributable.files:[]){const known=expectedAttributable.get(row?.path);if(!expectedAttributable.has(row?.path)||attributableFiles.has(row.path)||!row.reason||row.baseline_blob_sha!==(orig.get(row.path)??null)||row.previous_active_blob_sha!==known||!existsSync(join(ROOT,row.path))||gitBlob(readFileSync(join(ROOT,row.path)))!==resolveExperimental(row.path,row.allowed_blob_sha)||row.allowed_blob_sha===known)errors.push('ATTRIBUTABLE_SOURCE_DRIFT:'+row?.path);attributableFiles.set(row.path,row);}
 const resolveAttributable=chainPin(resolveExperimental,attributableFiles);
 const constitutional=c?.constitutional_integrity_source_transitions,constitutionalFiles=new Map(),expectedConstitutional=new Map([...historicalPairs('fba85cfe0bf712f50980d1e3be302b6c345e85b2','constitutional_integrity_source_transitions')].map(([path,pair])=>[path,pair[0]]));
 if(constitutional?.schema!=='ikant-constitutional-integrity-source-transitions/1'||constitutional?.source_base_sha!=='6d876c9f1ecbc19eae2a19791a73e8be1c7baaac'||constitutional?.external_release!=='BLOCKED_EXTERNAL'||!Array.isArray(constitutional?.files)||constitutional.files.length!==expectedConstitutional.size)errors.push('CONSTITUTIONAL_TRANSITION_SCHEMA');
 for(const row of Array.isArray(constitutional?.files)?constitutional.files:[]){const known=expectedConstitutional.get(row?.path);if(!expectedConstitutional.has(row?.path)||constitutionalFiles.has(row.path)||!row.reason||row.baseline_blob_sha!==(orig.get(row.path)??null)||row.previous_active_blob_sha!==known||!existsSync(join(ROOT,row.path))||gitBlob(readFileSync(join(ROOT,row.path)))!==resolveAttributable(row.path,row.allowed_blob_sha)||row.allowed_blob_sha===known)errors.push('CONSTITUTIONAL_SOURCE_DRIFT:'+row?.path);constitutionalFiles.set(row.path,row);}
 const resolveConstitutional=chainPin(resolveAttributable,constitutionalFiles);
 const os15=c?.oneshell_composition_source_transitions,hostCompositionFiles=new Map(),expectedOS15=historicalPairs('6d876c9f1ecbc19eae2a19791a73e8be1c7baaac','oneshell_composition_source_transitions');
 if(os15?.schema!=='ikant-oneshell-composition-source-transitions/1'||os15?.source_base_sha!=='a4549e050aca55c3ee508561b1de910785fc0688'||os15?.external_release!=='BLOCKED_EXTERNAL'||!Array.isArray(os15?.files)||os15.files.length!==expectedOS15.size)errors.push('OS15_TRANSITION_SCHEMA');
 for(const row of Array.isArray(os15?.files)?os15.files:[]){const pair=expectedOS15.get(row?.path);if(!pair||hostCompositionFiles.has(row.path)||!row.reason||row.baseline_blob_sha!==(orig.get(row.path)??null)||row.previous_active_blob_sha!==pair[0]||row.allowed_blob_sha!==pair[1]||!existsSync(join(ROOT,row.path))||gitBlob(readFileSync(join(ROOT,row.path)))!==resolveConstitutional(row.path,row.allowed_blob_sha))errors.push('OS15_SOURCE_DRIFT:'+row?.path);if(row?.path)hostCompositionFiles.set(row.path,row);}
 const resolveOS15=chainPin(resolveConstitutional,hostCompositionFiles);
 const qualified=c?.qualified_cognitive_value_source_transitions,qualifiedFiles=new Map(),expectedQualified=historicalPairs('a4549e050aca55c3ee508561b1de910785fc0688','qualified_cognitive_value_source_transitions');
 if(qualified?.schema!=='ikant-qualified-cognitive-value-source-transitions/1'||qualified?.source_base_sha!=='2299a055d64be5c975485f67874cad0281b415ef'||qualified?.external_release!=='BLOCKED_EXTERNAL'||qualified?.files?.length!==expectedQualified.size)errors.push('QUALIFIED_VALUE_TRANSITION_SCHEMA');
 for(const row of qualified?.files??[]){const pair=expectedQualified.get(row.path);if(!pair||qualifiedFiles.has(row.path)||!row.reason||row.baseline_blob_sha!==(orig.get(row.path)??null)||row.previous_active_blob_sha!==pair[0]||row.allowed_blob_sha!==pair[1]||!existsSync(join(ROOT,row.path))||gitBlob(readFileSync(join(ROOT,row.path)))!==resolveOS15(row.path,row.allowed_blob_sha))errors.push('QUALIFIED_VALUE_SOURCE_DRIFT:'+row.path);qualifiedFiles.set(row.path,row);}
 const resolveQualified=chainPin(resolveOS15,qualifiedFiles);
 const os14=c?.oneshell_host_first_source_transitions,hostFirstFiles=new Map(),expectedOS14=historicalPairs('2299a055d64be5c975485f67874cad0281b415ef','oneshell_host_first_source_transitions');
 if(os14?.schema!=='ikant-oneshell-host-first-source-transitions/1'||os14?.source_base_sha!=='9c88043cf67dc6d78f19345ec3813f2cf0106781'||os14?.external_release!=='BLOCKED_EXTERNAL'||os14?.files?.length!==expectedOS14.size)errors.push('OS14_TRANSITION_SCHEMA');
 for(const row of os14?.files??[]){const pair=expectedOS14.get(row.path);if(!pair||hostFirstFiles.has(row.path)||!row.reason||row.baseline_blob_sha!==(orig.get(row.path)??null)||row.previous_active_blob_sha!==pair[0]||row.allowed_blob_sha!==pair[1]||!existsSync(join(ROOT,row.path))||gitBlob(readFileSync(join(ROOT,row.path)))!==resolveQualified(row.path,row.allowed_blob_sha))errors.push('OS14_SOURCE_DRIFT:'+row.path);hostFirstFiles.set(row.path,row);}
 const resolveOS14=chainPin(resolveQualified,hostFirstFiles);
 const os13=c?.oneshell_recovery_source_transitions,os13Files=new Map(),expectedOS13=historicalPairs('9c88043cf67dc6d78f19345ec3813f2cf0106781','oneshell_recovery_source_transitions');
 if(os13?.schema!=='ikant-oneshell-recovery-source-transitions/1'||os13?.source_base_sha!=='5dc811d0359562e5d5f1f69ccec754f20087f192'||os13?.external_release!=='BLOCKED_EXTERNAL'||os13?.files?.length!==expectedOS13.size)errors.push('OS13_TRANSITION_SCHEMA');
 for(const row of os13?.files??[]){const pair=expectedOS13.get(row.path);if(!pair||os13Files.has(row.path)||!row.reason||row.baseline_blob_sha!==(orig.get(row.path)??null)||row.previous_active_blob_sha!==pair[0]||row.allowed_blob_sha!==pair[1]||!existsSync(join(ROOT,row.path))||gitBlob(readFileSync(join(ROOT,row.path)))!==resolveOS14(row.path,row.allowed_blob_sha))errors.push('OS13_SOURCE_DRIFT:'+row.path);os13Files.set(row.path,row);}
 const resolveOS13=chainPin(resolveOS14,os13Files);
 const q0=c?.durable_export_source_transitions,q0Files=new Map(),expectedQ0=historicalPairs('5dc811d0359562e5d5f1f69ccec754f20087f192','durable_export_source_transitions');
 if(q0?.schema!=='ikant-durable-export-source-transitions/1'||q0?.source_base_sha!=='eb5c64a4317c0e8f5d89cd960f5813a5e3633bd7'||q0?.external_release!=='BLOCKED_EXTERNAL'||q0?.files?.length!==expectedQ0.size)errors.push('Q0_TRANSITION_SCHEMA');
 for(const row of q0?.files??[]){const pair=expectedQ0.get(row.path);if(!pair||q0Files.has(row.path)||!row.reason||row.baseline_blob_sha!==(orig.get(row.path)??null)||row.previous_active_blob_sha!==pair[0]||row.allowed_blob_sha!==pair[1]||!existsSync(join(ROOT,row.path))||gitBlob(readFileSync(join(ROOT,row.path)))!==resolveOS13(row.path,row.allowed_blob_sha))errors.push('Q0_SOURCE_DRIFT:'+row.path);q0Files.set(row.path,row);}
 const resolveQ0=chainPin(resolveOS13,q0Files);
 const continuity=c?.oneshell_continuity_source_transitions,continuityFiles=new Map(),expectedContinuity=historicalPairs('eb5c64a4317c0e8f5d89cd960f5813a5e3633bd7','oneshell_continuity_source_transitions');
 if(continuity?.schema!=='ikant-oneshell-continuity-source-transitions/1'||continuity?.source_base_sha!=='5691c318f93ca48e48ac8543111d91680c01be18'||continuity?.external_release!=='BLOCKED_EXTERNAL'||continuity?.files?.length!==expectedContinuity.size)errors.push('ONESHELL_CONTINUITY_SCHEMA');
 for(const row of continuity?.files??[]){const pair=expectedContinuity.get(row.path);if(!pair||continuityFiles.has(row.path)||!row.reason||row.baseline_blob_sha!==(orig.get(row.path)??null)||row.previous_active_blob_sha!==pair[0]||row.allowed_blob_sha!==pair[1]||!existsSync(join(ROOT,row.path))||gitBlob(readFileSync(join(ROOT,row.path)))!==resolveQ0(row.path,row.allowed_blob_sha))errors.push('ONESHELL_CONTINUITY_SOURCE_DRIFT:'+row.path);continuityFiles.set(row.path,row);}
 const resolveContinuity=chainPin(resolveQ0,continuityFiles);
 const exact=c?.oneshell_exact_handoff_source_transitions,exactFiles=new Map(),expectedExact=historicalPairs('5691c318f93ca48e48ac8543111d91680c01be18','oneshell_exact_handoff_source_transitions');
 if(exact?.schema!=='ikant-oneshell-exact-handoff-source-transitions/1'||exact?.source_base_sha!=='6a5020cf7e8f25a67c856be89d8d6ee9e7ac0d7a'||exact?.external_release!=='BLOCKED_EXTERNAL'||exact?.files?.length!==expectedExact.size)errors.push('ONESHELL_EXACT_SCHEMA');
 for(const row of exact?.files??[]){const pair=expectedExact.get(row.path);if(!pair||exactFiles.has(row.path)||!row.reason||row.baseline_blob_sha!==(orig.get(row.path)??null)||row.previous_active_blob_sha!==pair[0]||row.allowed_blob_sha!==pair[1]||!existsSync(join(ROOT,row.path))||gitBlob(readFileSync(join(ROOT,row.path)))!==resolveContinuity(row.path,row.allowed_blob_sha))errors.push('ONESHELL_EXACT_SOURCE_DRIFT:'+row.path);exactFiles.set(row.path,row);}
 const resolveExact=chainPin(resolveContinuity,exactFiles);
 const progressive=c?.progressive_bootstrap_source_transitions,progressiveFiles=new Map(),expectedProgressive=historicalPairs('6a5020cf7e8f25a67c856be89d8d6ee9e7ac0d7a','progressive_bootstrap_source_transitions');
 if(progressive?.schema!=='ikant-progressive-bootstrap-source-transitions/1'||progressive?.source_base_sha!=='a6720c45173ab56e671f49d7069e0e395c819a4d'||progressive?.external_release!=='BLOCKED_EXTERNAL'||progressive?.files?.length!==expectedProgressive.size||progressive?.leaves?.map(x=>x.id).join('|')!=='D1|D2|D3|D4|D5|D6|D7|D8|D9'||progressive?.leaves?.at(-1)?.status!=='BLOCKED_EXTERNAL')errors.push('PROGRESSIVE_BOOTSTRAP_SCHEMA');
 for(const row of progressive?.files??[]){const pair=expectedProgressive.get(row.path);if(!pair||progressiveFiles.has(row.path)||!row.reason||row.baseline_blob_sha!==(orig.get(row.path)??null)||row.previous_active_blob_sha!==pair[0]||row.allowed_blob_sha!==pair[1]||!existsSync(join(ROOT,row.path))||gitBlob(readFileSync(join(ROOT,row.path)))!==resolveExact(row.path,row.allowed_blob_sha))errors.push('PROGRESSIVE_BOOTSTRAP_SOURCE_DRIFT:'+row.path);progressiveFiles.set(row.path,row);}
 const resolveProgressive=chainPin(resolveExact,progressiveFiles);
 const single=c?.diary_single_consent_source_transitions,singleFiles=new Map(),expectedSingle=historicalPairs('a6720c45173ab56e671f49d7069e0e395c819a4d','diary_single_consent_source_transitions');
 if(single?.schema!=='ikant-diary-single-consent-source-transitions/1'||single?.source_base_sha!=='a064788f18d8dfd04980220c4436a7900d35395d'||single?.external_release!=='BLOCKED_EXTERNAL'||single?.files?.length!==expectedSingle.size)errors.push('DIARY_SINGLE_TRANSITION_SCHEMA');
 for(const row of single?.files??[]){const pair=expectedSingle.get(row.path);if(!pair||singleFiles.has(row.path)||!row.reason||row.baseline_blob_sha!==(orig.get(row.path)??null)||row.previous_active_blob_sha!==pair[0]||row.allowed_blob_sha!==pair[1]||!existsSync(join(ROOT,row.path))||gitBlob(readFileSync(join(ROOT,row.path)))!==resolveProgressive(row.path,row.allowed_blob_sha))errors.push('DIARY_SINGLE_SOURCE_DRIFT:'+row.path);singleFiles.set(row.path,row);}
 const resolveSingle=chainPin(resolveProgressive,singleFiles);
 const experience=c?.host_experience_source_transitions,experienceFiles=new Map(),expectedExperience=historicalPairs('a064788f18d8dfd04980220c4436a7900d35395d','host_experience_source_transitions');
 if(experience?.schema!=='ikant-host-experience-source-transitions/1'||experience?.source_base_sha!=='4ecd016a35673c9f980b555dfe7625930ba0516d'||experience?.external_release!=='BLOCKED_EXTERNAL'||experience?.files?.length!==expectedExperience.size)errors.push('HOST_EXPERIENCE_TRANSITION_SCHEMA');
 for(const row of experience?.files??[]){const pair=expectedExperience.get(row.path);if(!pair||experienceFiles.has(row.path)||!row.reason||row.baseline_blob_sha!==(orig.get(row.path)??null)||row.previous_active_blob_sha!==pair[0]||row.allowed_blob_sha!==pair[1]||!existsSync(join(ROOT,row.path))||gitBlob(readFileSync(join(ROOT,row.path)))!==resolveSingle(row.path,row.allowed_blob_sha))errors.push('HOST_EXPERIENCE_SOURCE_DRIFT:'+row.path);experienceFiles.set(row.path,row);}
 const resolveExperience=chainPin(resolveSingle,experienceFiles);
 const startup=c?.startup_readiness_source_transitions,startupFiles=new Map(),expectedStartup=historicalPairs('4ecd016a35673c9f980b555dfe7625930ba0516d','startup_readiness_source_transitions');
 if(startup?.schema!=='ikant-startup-readiness-source-transitions/1'||startup?.source_base_sha!=='b7fb2711973419c7a42efcf825734f05cecda48e'||startup?.external_release!=='BLOCKED_EXTERNAL'||startup?.files?.length!==expectedStartup.size)errors.push('STARTUP_TRANSITION_SCHEMA');
 for(const row of startup?.files??[]){const pair=expectedStartup.get(row.path);if(!pair||startupFiles.has(row.path)||!row.reason||row.baseline_blob_sha!==(orig.get(row.path)??null)||row.previous_active_blob_sha!==pair[0]||row.allowed_blob_sha!==pair[1]||!existsSync(join(ROOT,row.path))||gitBlob(readFileSync(join(ROOT,row.path)))!==resolveExperience(row.path,row.allowed_blob_sha))errors.push('STARTUP_SOURCE_DRIFT:'+row.path);startupFiles.set(row.path,row);}
 const resolveStartup=chainPin(resolveExperience,startupFiles);
 const unified=c?.unified_experience_source_transitions,unifiedFiles=new Map(),expectedUnified=historicalPairs('b7fb2711973419c7a42efcf825734f05cecda48e','unified_experience_source_transitions');
 if(unified?.schema!=='ikant-unified-experience-source-transitions/1'||unified?.source_base_sha!=='f23e4fef39ef19f4eb2d8801cc3630466da4dfb0'||unified?.external_release!=='BLOCKED_EXTERNAL'||unified?.files?.length!==expectedUnified.size)errors.push('UNIFIED_TRANSITION_SCHEMA');
 for(const row of unified?.files??[]){const pair=expectedUnified.get(row.path);if(!pair||unifiedFiles.has(row.path)||!row.reason||row.baseline_blob_sha!==(orig.get(row.path)??null)||row.previous_active_blob_sha!==pair[0]||row.allowed_blob_sha!==pair[1]||!existsSync(join(ROOT,row.path))||gitBlob(readFileSync(join(ROOT,row.path)))!==resolveStartup(row.path,row.allowed_blob_sha))errors.push('UNIFIED_SOURCE_DRIFT:'+row.path);unifiedFiles.set(row.path,row);}
 const resolveUnified=chainPin(resolveStartup,unifiedFiles);
 const boot=c?.bootstrap_presentation_source_transitions,bootFiles=new Map(),expectedBoot=historicalPairs('f23e4fef39ef19f4eb2d8801cc3630466da4dfb0','bootstrap_presentation_source_transitions');
 if(boot?.schema!=='ikant-bootstrap-presentation-source-transitions/1'||boot?.source_base_sha!=='0468f34756d6b9c6e75c5ab8abca0da381914c87'||boot?.external_release!=='BLOCKED_EXTERNAL'||boot?.files?.length!==expectedBoot.size)errors.push('BOOTSTRAP_TRANSITION_SCHEMA');
 for(const row of boot?.files??[]){const pair=expectedBoot.get(row.path);if(!pair||bootFiles.has(row.path)||!row.reason||row.baseline_blob_sha!==(orig.get(row.path)??null)||row.previous_active_blob_sha!==pair[0]||row.allowed_blob_sha!==pair[1]||!existsSync(join(ROOT,row.path))||gitBlob(readFileSync(join(ROOT,row.path)))!==resolveUnified(row.path,row.allowed_blob_sha))errors.push('BOOTSTRAP_SOURCE_DRIFT:'+row.path);bootFiles.set(row.path,row);}
 const resolveBoot=chainPin(resolveUnified,bootFiles);
 const runtime=c?.runtime_consolidation_source_transitions,runtimeFiles=new Map(),expectedRuntime=historicalPairs('0468f34756d6b9c6e75c5ab8abca0da381914c87','runtime_consolidation_source_transitions');
 if(runtime?.schema!=='ikant-runtime-consolidation-source-transitions/1'||runtime?.source_base_sha!=='395c4a807e15a895cc16ed2b5cd49356bb06d528'||runtime?.external_release!=='BLOCKED_EXTERNAL'||runtime?.files?.length!==expectedRuntime.size)errors.push('RUNTIME_TRANSITION_SCHEMA');
 for(const row of runtime?.files??[]){const pair=expectedRuntime.get(row.path);if(!pair||runtimeFiles.has(row.path)||!row.reason||row.baseline_blob_sha!==(orig.get(row.path)??null)||row.previous_active_blob_sha!==pair[0]||row.allowed_blob_sha!==pair[1]||!existsSync(join(ROOT,row.path))||gitBlob(readFileSync(join(ROOT,row.path)))!==resolveBoot(row.path,row.allowed_blob_sha))errors.push('RUNTIME_SOURCE_DRIFT:'+row.path);runtimeFiles.set(row.path,row);}
 const resolveRuntime=chainPin(resolveBoot,runtimeFiles);
 const handoff=c?.verified_handoff_source_transitions,handoffFiles=new Map();
 const expectedHandoff=historicalPairs('395c4a807e15a895cc16ed2b5cd49356bb06d528','verified_handoff_source_transitions');
 if(handoff?.schema!=='ikant-verified-handoff-source-transitions/1'||handoff?.source_base_sha!=='e3cc3bcadcc81fa0a49765c28bb21ba71a2c60a6'||handoff?.external_release!=='BLOCKED_EXTERNAL'||handoff?.files?.length!==expectedHandoff.size)errors.push('HANDOFF_TRANSITION_SCHEMA');
 for(const row of handoff?.files??[]){
  const known=expectedHandoff.get(row.path);
  if(!known||handoffFiles.has(row.path)||!row.reason||row.baseline_blob_sha!==(orig.get(row.path)??null)||row.previous_active_blob_sha!==known?.[0]||row.allowed_blob_sha!==known?.[1]||!existsSync(join(ROOT,row.path))||gitBlob(readFileSync(join(ROOT,row.path)))!==resolveRuntime(row.path,row.allowed_blob_sha))errors.push('HANDOFF_SOURCE_DRIFT:'+row.path);
  handoffFiles.set(row.path,row);
 }
 for(const p of expectedHandoff.keys())if(!handoffFiles.has(p))errors.push('HANDOFF_TRANSITION_MISSING:'+p);
 const resolveHandoff=chainPin(resolveRuntime,handoffFiles);
 const projection=c?.roadmap_projection_source_transitions,projectionFiles=new Map();
 const expectedProjection=historicalPairs('e3cc3bcadcc81fa0a49765c28bb21ba71a2c60a6','roadmap_projection_source_transitions');
 if(projection?.schema!=='ikant-roadmap-projection-source-transitions/1'||projection?.source_base_sha!=='65841e251dea440f481915f8956d447b2f93b2d5'||projection?.external_release!=='BLOCKED_EXTERNAL'||projection?.files?.length!==expectedProjection.size)errors.push('PROJECTION_TRANSITION_SCHEMA');
 for(const row of projection?.files??[]){
  const known=expectedProjection.get(row.path);
  if(!known||projectionFiles.has(row.path)||!row.reason||row.baseline_blob_sha!==(orig.get(row.path)??null)||row.previous_active_blob_sha!==known?.[0]||row.allowed_blob_sha!==known?.[1]||!existsSync(join(ROOT,row.path))||gitBlob(readFileSync(join(ROOT,row.path)))!==resolveHandoff(row.path,row.allowed_blob_sha))errors.push('PROJECTION_SOURCE_DRIFT:'+row.path);
  projectionFiles.set(row.path,row);
 }
 for(const p of expectedProjection.keys())if(!projectionFiles.has(p))errors.push('PROJECTION_TRANSITION_MISSING:'+p);
 const resolveProjection=chainPin(resolveHandoff,projectionFiles);
 const auditEpoch=c?.semantic_audit_source_transitions;
 const expectedAudit=historicalPairs('65841e251dea440f481915f8956d447b2f93b2d5','semantic_audit_source_transitions');
 const auditFiles=new Map();
 if(auditEpoch?.schema!=='ikant-semantic-audit-source-transitions/1'||auditEpoch?.source_base_sha!=='5e93748bb7df72ad139a44421c35497981d42a7f'||auditEpoch?.external_release!=='BLOCKED_EXTERNAL'||auditEpoch?.files?.length!==expectedAudit.size)errors.push('SEMANTIC_AUDIT_TRANSITION_SCHEMA');
 for(const row of auditEpoch?.files??[]){
  const known=expectedAudit.get(row.path);
  if(!known||auditFiles.has(row.path)||!row.reason||row.baseline_blob_sha!==(orig.get(row.path)??null)||row.previous_active_blob_sha!==known?.[0]||row.allowed_blob_sha!==known?.[1]||!existsSync(join(ROOT,row.path))||gitBlob(readFileSync(join(ROOT,row.path)))!==resolveProjection(row.path,row.allowed_blob_sha))errors.push('SEMANTIC_AUDIT_SOURCE_DRIFT:'+row.path);
  auditFiles.set(row.path,row);
 }
 for(const p of expectedAudit.keys())if(!auditFiles.has(p))errors.push('SEMANTIC_AUDIT_TRANSITION_MISSING:'+p);
 const resolveAudit=chainPin(resolveProjection,auditFiles);
 const integrated=c?.integrated_activation_source_transitions;
 const expectedIntegrated=historicalPairs('5e93748bb7df72ad139a44421c35497981d42a7f','integrated_activation_source_transitions');
 const integratedFiles=new Map();
 if(integrated?.schema!=='ikant-integrated-activation-source-transitions/1'||integrated?.source_base_sha!=='a56d9d41ede240543447bb9792e5c7af6c23f253'||integrated?.external_release!=='BLOCKED_EXTERNAL'||integrated?.files?.length!==expectedIntegrated.size)errors.push('INTEGRATED_TRANSITION_SCHEMA');
 for(const row of integrated?.files??[]){
  const known=expectedIntegrated.get(row.path);
  if(!known||integratedFiles.has(row.path)||!row.reason||row.baseline_blob_sha!==(orig.get(row.path)??null)||row.previous_active_blob_sha!==known?.[0]||row.allowed_blob_sha!==known?.[1]||!existsSync(join(ROOT,row.path))||gitBlob(readFileSync(join(ROOT,row.path)))!==resolveAudit(row.path,row.allowed_blob_sha))errors.push('INTEGRATED_SOURCE_DRIFT:'+row.path);
  integratedFiles.set(row.path,row);
 }
 for(const p of expectedIntegrated.keys())if(!integratedFiles.has(p))errors.push('INTEGRATED_TRANSITION_MISSING:'+p);
 const resolveIntegrated=chainPin(resolveAudit,integratedFiles);
 const settlement=c?.settlement_source_transitions;
 const expectedSettlement=historicalPairs('a56d9d41ede240543447bb9792e5c7af6c23f253','settlement_source_transitions');
 const settlementFiles=new Map();
 if(settlement?.schema!=='ikant-settlement-source-transitions/1'||settlement?.source_base_sha!=='e355520807d3db552503710385c15b76090614b3'||settlement?.external_release!=='BLOCKED_EXTERNAL'||settlement?.files?.length!==expectedSettlement.size)errors.push('SETTLEMENT_TRANSITION_SCHEMA');
 for(const row of settlement?.files??[]){
  const known=expectedSettlement.get(row.path);
  if(!known||settlementFiles.has(row.path)||!row.reason||row.baseline_blob_sha!==(orig.get(row.path)??null)||row.previous_active_blob_sha!==known?.[0]||row.allowed_blob_sha!==known?.[1]||!existsSync(join(ROOT,row.path))||gitBlob(readFileSync(join(ROOT,row.path)))!==resolveIntegrated(row.path,row.allowed_blob_sha))errors.push('SETTLEMENT_SOURCE_DRIFT:'+row.path);
  settlementFiles.set(row.path,row);
 }
 for(const p of expectedSettlement.keys())if(!settlementFiles.has(p))errors.push('SETTLEMENT_TRANSITION_MISSING:'+p);
 const resolveSettlement=chainPin(resolveIntegrated,settlementFiles);
 const economy=c?.economy_source_transitions;
 const expectedEconomy=historicalPairs('e355520807d3db552503710385c15b76090614b3','economy_source_transitions');
 const economyFiles=new Map();
 if(economy?.schema!=='ikant-economy-source-transitions/1'||economy?.source_base_sha!=='a86feb58f737ae391e7dce8c174a366691a8ae0a'||economy?.external_release!=='BLOCKED_EXTERNAL'||economy?.files?.length!==expectedEconomy.size)errors.push('ECONOMY_TRANSITION_SCHEMA');
 for(const row of economy?.files??[]){
  const known=expectedEconomy.get(row.path);
  if(!known||economyFiles.has(row.path)||!row.reason||row.baseline_blob_sha!==(orig.get(row.path)??null)||row.previous_active_blob_sha!==known?.[0]||row.allowed_blob_sha!==known?.[1]||!existsSync(join(ROOT,row.path))||gitBlob(readFileSync(join(ROOT,row.path)))!==resolveSettlement(row.path,row.allowed_blob_sha))errors.push('ECONOMY_SOURCE_DRIFT:'+row.path);
  economyFiles.set(row.path,row);
 }
 for(const p of expectedEconomy.keys())if(!economyFiles.has(p))errors.push('ECONOMY_TRANSITION_MISSING:'+p);
 const resolveEconomy=chainPin(resolveSettlement,economyFiles);
 const interdomain=c?.interdomain_qualification_source_transitions;
 const expectedInterdomain=historicalPairs('a86feb58f737ae391e7dce8c174a366691a8ae0a','interdomain_qualification_source_transitions');
 const interdomainFiles=new Map();
 if(interdomain?.schema!=='ikant-interdomain-qualification-source-transitions/1'||interdomain?.source_base_sha!=='97f99a6a137eb9ebc8b0cfdd51299040c21deb69'||interdomain?.external_release!=='BLOCKED_EXTERNAL'||interdomain?.files?.length!==expectedInterdomain.size)errors.push('INTERDOMAIN_TRANSITION_SCHEMA');
 for(const row of interdomain?.files??[]){
  const known=expectedInterdomain.get(row.path);
  if(!known||interdomainFiles.has(row.path)||!row.reason||row.baseline_blob_sha!==(orig.get(row.path)??null)||row.previous_active_blob_sha!==known?.[0]||row.allowed_blob_sha!==known?.[1]||!existsSync(join(ROOT,row.path))||gitBlob(readFileSync(join(ROOT,row.path)))!==resolveEconomy(row.path,row.allowed_blob_sha))errors.push('INTERDOMAIN_SOURCE_DRIFT:'+row.path);
  interdomainFiles.set(row.path,row);
 }
 for(const p of expectedInterdomain.keys())if(!interdomainFiles.has(p))errors.push('INTERDOMAIN_TRANSITION_MISSING:'+p);
 const resolveInterdomain=chainPin(resolveEconomy,interdomainFiles);
 const navigation=c?.documentation_navigation_source_transitions;
 const expectedNavigation=historicalPairs('97f99a6a137eb9ebc8b0cfdd51299040c21deb69','documentation_navigation_source_transitions');
 const navigationFiles=new Map();
 if(navigation?.schema!=='ikant-documentation-navigation-source-transitions/1'||navigation?.source_base_sha!=='9e82609f8c7a60e8e5712415169b9a57914ebd6a'||navigation?.external_release!=='BLOCKED_EXTERNAL'||navigation?.files?.length!==expectedNavigation.size)errors.push('NAVIGATION_TRANSITION_SCHEMA');
 for(const row of navigation?.files??[]){
  const known=expectedNavigation.get(row.path);
  if(!known||navigationFiles.has(row.path)||!row.reason||row.baseline_blob_sha!==(orig.get(row.path)??null)||row.previous_active_blob_sha!==known?.[0]||row.allowed_blob_sha!==known?.[1]||!existsSync(join(ROOT,row.path))||gitBlob(readFileSync(join(ROOT,row.path)))!==resolveInterdomain(row.path,row.allowed_blob_sha))errors.push('NAVIGATION_SOURCE_DRIFT:'+row.path);
  navigationFiles.set(row.path,row);
 }
 for(const p of expectedNavigation.keys())if(!navigationFiles.has(p))errors.push('NAVIGATION_TRANSITION_MISSING:'+p);
 const resolveNavigation=chainPin(resolveInterdomain,navigationFiles);
 const documentation=c?.documentation_governance_source_transitions;
 const expectedDocumentation=historicalPairs('9e82609f8c7a60e8e5712415169b9a57914ebd6a','documentation_governance_source_transitions');
 const documentationFiles=new Map();
 if(documentation?.schema!=='ikant-documentation-governance-source-transitions/1'||documentation?.source_base_sha!=='4874dd61597d1ca70e28f6b622dbb7b1f1f2c355'||documentation?.external_release!=='BLOCKED_EXTERNAL'||documentation?.files?.length!==expectedDocumentation.size)errors.push('DOCUMENTATION_TRANSITION_SCHEMA');
 for(const row of documentation?.files??[]){
  const known=expectedDocumentation.get(row.path);
  if(!known||documentationFiles.has(row.path)||!row.reason||row.baseline_blob_sha!==(orig.get(row.path)??null)||row.previous_active_blob_sha!==known?.[0]||row.allowed_blob_sha!==known?.[1]||!existsSync(join(ROOT,row.path))||gitBlob(readFileSync(join(ROOT,row.path)))!==resolveNavigation(row.path,row.allowed_blob_sha))errors.push('DOCUMENTATION_SOURCE_DRIFT:'+row.path);
  documentationFiles.set(row.path,row);
 }
 for(const p of expectedDocumentation.keys())if(!documentationFiles.has(p))errors.push('DOCUMENTATION_TRANSITION_MISSING:'+p);
 const resolveDocumentation=chainPin(resolveNavigation,documentationFiles);
 const utility=c?.cognitive_utility_source_transitions;
 const expectedUtility=historicalPairs('8e1cb896430ba6645d5fa06dfeaa5691910bd830','cognitive_utility_source_transitions');
 const utilityFiles=new Map();
 if(utility?.schema!=='ikant-cognitive-utility-source-transitions/1'||utility?.source_base_sha!=='614c6e7a415cbefbed3fddb05790ac05bd1265f3'||utility?.status!=='SOURCE_SCOPED_PENDING_FINAL_SHA_NATIVE'||utility?.external_release!=='BLOCKED_EXTERNAL'||utility?.files?.length!==expectedUtility.size)errors.push('UTILITY_TRANSITION_SCHEMA');
 for(const row of utility?.files??[]){
  const known=expectedUtility.get(row.path);
  if(!known||utilityFiles.has(row.path)||!row.reason||row.baseline_blob_sha!==orig.get(row.path)||row.previous_active_blob_sha!==known?.[0]||row.allowed_blob_sha!==known?.[1]||!existsSync(join(ROOT,row.path))||gitBlob(readFileSync(join(ROOT,row.path)))!==resolveNavigation(row.path,row.allowed_blob_sha))errors.push('UTILITY_SOURCE_DRIFT:'+row.path);
  utilityFiles.set(row.path,row);
 }
 for(const p of expectedUtility.keys())if(!utilityFiles.has(p))errors.push('UTILITY_TRANSITION_MISSING:'+p);
 const adaptiveReassessment=c?.adaptive_reassessment_source_transitions;
 const expectedAdaptiveReassessment=historicalPairs('4874dd61597d1ca70e28f6b622dbb7b1f1f2c355','adaptive_reassessment_source_transitions');
 const adaptiveReassessmentFiles=new Map();
 if(adaptiveReassessment?.schema!=='ikant-adaptive-reassessment-source-transitions/1'||adaptiveReassessment?.source_base_sha!=='633673c531ab09c06d6113df3038e789f18a0657'||adaptiveReassessment?.external_release!=='BLOCKED_EXTERNAL'||adaptiveReassessment?.files?.length!==expectedAdaptiveReassessment.size)errors.push('ADAPTIVE_REASSESSMENT_TRANSITION_SCHEMA');
 for(const row of adaptiveReassessment?.files??[]){
  const known=expectedAdaptiveReassessment.get(row.path);
  if(!known||adaptiveReassessmentFiles.has(row.path)||!row.reason||row.baseline_blob_sha!==orig.get(row.path)||row.previous_active_blob_sha!==known?.[0]||row.allowed_blob_sha!==known?.[1]||!existsSync(join(ROOT,row.path))||gitBlob(readFileSync(join(ROOT,row.path)))!==resolveDocumentation(row.path,row.allowed_blob_sha))errors.push('ADAPTIVE_REASSESSMENT_SOURCE_DRIFT:'+row.path);
  adaptiveReassessmentFiles.set(row.path,row);
 }
 for(const p of expectedAdaptiveReassessment.keys())if(!adaptiveReassessmentFiles.has(p))errors.push('ADAPTIVE_REASSESSMENT_TRANSITION_MISSING:'+p);
 const resolveAdaptiveReassessment=chainPin(resolveDocumentation,adaptiveReassessmentFiles);
 const adaptiveConvergence=c?.adaptive_convergence_source_transitions;
 const expectedAdaptiveConvergence=historicalPairs('633673c531ab09c06d6113df3038e789f18a0657','adaptive_convergence_source_transitions');
 const adaptiveConvergenceFiles=new Map();
 if(adaptiveConvergence?.schema!=='ikant-adaptive-convergence-source-transitions/1'||adaptiveConvergence?.source_base_sha!=='3a44bb2b683860920a7b08323b6f8e1de078a181'||adaptiveConvergence?.external_release!=='BLOCKED_EXTERNAL'||adaptiveConvergence?.files?.length!==expectedAdaptiveConvergence.size)errors.push('ADAPTIVE_CONVERGENCE_TRANSITION_SCHEMA');
 for(const row of adaptiveConvergence?.files??[]){
  const known=expectedAdaptiveConvergence.get(row.path);
  if(!known||adaptiveConvergenceFiles.has(row.path)||!row.reason||row.baseline_blob_sha!==orig.get(row.path)||row.previous_active_blob_sha!==known?.[0]||row.allowed_blob_sha!==known?.[1]||!existsSync(join(ROOT,row.path))||gitBlob(readFileSync(join(ROOT,row.path)))!==resolveAdaptiveReassessment(row.path,row.allowed_blob_sha))errors.push('ADAPTIVE_CONVERGENCE_SOURCE_DRIFT:'+row.path);
  adaptiveConvergenceFiles.set(row.path,row);
 }
 for(const p of expectedAdaptiveConvergence.keys())if(!adaptiveConvergenceFiles.has(p))errors.push('ADAPTIVE_CONVERGENCE_TRANSITION_MISSING:'+p);
 const resolveAdaptiveConvergence=chainPin(resolveAdaptiveReassessment,adaptiveConvergenceFiles);
 const adaptiveContextual=c?.adaptive_contextual_source_transitions;
 const expectedAdaptiveContextual=historicalPairs('3a44bb2b683860920a7b08323b6f8e1de078a181','adaptive_contextual_source_transitions');
 const adaptiveContextualFiles=new Map();
 if(adaptiveContextual?.schema!=='ikant-adaptive-contextual-source-transitions/1'||adaptiveContextual?.source_base_sha!=='652dcc46b93a0644c301ed7dac63c0489126651e'||adaptiveContextual?.external_release!=='BLOCKED_EXTERNAL'||adaptiveContextual?.files?.length!==expectedAdaptiveContextual.size)errors.push('ADAPTIVE_CONTEXTUAL_TRANSITION_SCHEMA');
 for(const row of adaptiveContextual?.files??[]){
  const known=expectedAdaptiveContextual.get(row.path);
  if(!known||adaptiveContextualFiles.has(row.path)||!row.reason||row.baseline_blob_sha!==orig.get(row.path)||row.previous_active_blob_sha!==known?.[0]||row.allowed_blob_sha!==known?.[1]||!existsSync(join(ROOT,row.path))||gitBlob(readFileSync(join(ROOT,row.path)))!==resolveAdaptiveConvergence(row.path,row.allowed_blob_sha))errors.push('ADAPTIVE_CONTEXTUAL_SOURCE_DRIFT:'+row.path);
  adaptiveContextualFiles.set(row.path,row);
 }
 for(const p of expectedAdaptiveContextual.keys())if(!adaptiveContextualFiles.has(p))errors.push('ADAPTIVE_CONTEXTUAL_TRANSITION_MISSING:'+p);
 const resolveAdaptiveContextual=chainPin(resolveAdaptiveConvergence,adaptiveContextualFiles);
 const adaptiveRecurrence=c?.adaptive_recurrence_source_transitions;
 const expectedAdaptiveRecurrence=historicalPairs('652dcc46b93a0644c301ed7dac63c0489126651e','adaptive_recurrence_source_transitions');
 const adaptiveRecurrenceFiles=new Map();
 if(adaptiveRecurrence?.schema!=='ikant-adaptive-recurrence-source-transitions/1'||adaptiveRecurrence?.source_base_sha!=='ebf5b0fe99270e873356df3310a778c4c22dc2a8'||adaptiveRecurrence?.external_release!=='BLOCKED_EXTERNAL'||adaptiveRecurrence?.files?.length!==expectedAdaptiveRecurrence.size)errors.push('ADAPTIVE_RECURRENCE_TRANSITION_SCHEMA');
 for(const row of adaptiveRecurrence?.files??[]){
  const known=expectedAdaptiveRecurrence.get(row.path);
  if(!known||adaptiveRecurrenceFiles.has(row.path)||!row.reason||row.baseline_blob_sha!==orig.get(row.path)||row.previous_active_blob_sha!==known?.[0]||row.allowed_blob_sha!==known?.[1]||!existsSync(join(ROOT,row.path))||gitBlob(readFileSync(join(ROOT,row.path)))!==resolveAdaptiveContextual(row.path,row.allowed_blob_sha))errors.push('ADAPTIVE_RECURRENCE_SOURCE_DRIFT:'+row.path);
  adaptiveRecurrenceFiles.set(row.path,row);
 }
 for(const p of expectedAdaptiveRecurrence.keys())if(!adaptiveRecurrenceFiles.has(p))errors.push('ADAPTIVE_RECURRENCE_TRANSITION_MISSING:'+p);
 const resolveAdaptiveRecurrence=chainPin(resolveAdaptiveContextual,adaptiveRecurrenceFiles);
 const foundations=c?.foundation_qualification_source_transitions;
 const expectedFoundations=historicalPairs('8e447e2961c4ba58b63725408abd7206cbe052e4','foundation_qualification_source_transitions');
 const foundationFiles=new Map();
 if(foundations?.schema!=='ikant-foundation-qualification-source-transitions/1'||foundations?.source_base_sha!=='b117f7548baf0c6ad70f16fda314059b7e09db34'||foundations?.external_release!=='BLOCKED_EXTERNAL'||foundations?.files?.length!==expectedFoundations.size)errors.push('FOUNDATIONS_TRANSITION_SCHEMA');
 for(const row of foundations?.files??[]){
  const known=expectedFoundations.get(row.path);
  if(!known||foundationFiles.has(row.path)||!row.reason||row.baseline_blob_sha!==orig.get(row.path)||row.previous_active_blob_sha!==known?.[0]||row.allowed_blob_sha!==known?.[1]||!existsSync(join(ROOT,row.path))||gitBlob(readFileSync(join(ROOT,row.path)))!==resolveAdaptiveRecurrence(row.path,row.allowed_blob_sha))errors.push('FOUNDATIONS_SOURCE_DRIFT:'+row.path);
  foundationFiles.set(row.path,row);
 }
 for(const p of expectedFoundations.keys())if(!foundationFiles.has(p))errors.push('FOUNDATIONS_TRANSITION_MISSING:'+p);
 const resolveFoundations=chainPin(resolveAdaptiveRecurrence,foundationFiles);
 const governance=c?.roadmap_convergence_source_transitions;
 const expectedGovernance=historicalPairs('9ebd20170f9213e50467bd3d84c46035c1f1d801','roadmap_convergence_source_transitions');
 const governanceFiles=new Map();
 if(governance?.schema!=='ikant-roadmap-convergence-source-transitions/1'||governance?.source_base_sha!=='7b9afc4cdce8e1ce4d4d319920b5301a15f94570'||governance?.external_release!=='BLOCKED_EXTERNAL'||governance?.files?.length!==expectedGovernance.size)errors.push('CONVERGENCE_TRANSITION_SCHEMA');
 for(const row of governance?.files??[]){
  const known=expectedGovernance.get(row.path);
  if(!known||governanceFiles.has(row.path)||!row.reason||row.baseline_blob_sha!==orig.get(row.path)||row.previous_active_blob_sha!==known?.[0]||row.allowed_blob_sha!==known?.[1]||!existsSync(join(ROOT,row.path))||gitBlob(readFileSync(join(ROOT,row.path)))!==resolveFoundations(row.path,row.allowed_blob_sha))errors.push('CONVERGENCE_SOURCE_DRIFT:'+row.path);
  governanceFiles.set(row.path,row);
 }
 for(const p of expectedGovernance.keys())if(!governanceFiles.has(p))errors.push('CONVERGENCE_TRANSITION_MISSING:'+p);
 const resolveUtility=(path,previous)=>resolveFoundations(path,governanceFiles.get(path)?.previous_active_blob_sha===previous?governanceFiles.get(path).allowed_blob_sha:utilityFiles.get(path)?.previous_active_blob_sha===previous?utilityFiles.get(path).allowed_blob_sha:previous);
 const revision=c?.counterfactual_revision_source_transitions;
 const expectedRevision=historicalPairs('614c6e7a415cbefbed3fddb05790ac05bd1265f3','counterfactual_revision_source_transitions');
 const revisionFiles=new Map();
 if(revision?.schema!=='ikant-counterfactual-revision-source-transitions/1'||revision?.source_base_sha!=='220763f0860d4e75422291bb6ad2563639e6079e'||revision?.status!=='SOURCE_SCOPED_PENDING_FINAL_SHA_NATIVE'||revision?.external_release!=='BLOCKED_EXTERNAL'||revision?.files?.length!==expectedRevision.size)errors.push('REVISION_TRANSITION_SCHEMA');
 for(const row of revision?.files??[]){
  const known=expectedRevision.get(row.path);
  if(!known||revisionFiles.has(row.path)||!row.reason||row.baseline_blob_sha!==orig.get(row.path)||row.previous_active_blob_sha!==known?.[0]||row.allowed_blob_sha!==known?.[1]||!existsSync(join(ROOT,row.path))||gitBlob(readFileSync(join(ROOT,row.path)))!==resolveUtility(row.path,row.allowed_blob_sha))errors.push('REVISION_SOURCE_DRIFT:'+row.path);
  revisionFiles.set(row.path,row);
 }
 for(const p of expectedRevision.keys())if(!revisionFiles.has(p))errors.push('REVISION_TRANSITION_MISSING:'+p);
 const resolveRevision=chainPin(resolveUtility,revisionFiles);
 const recurrent=c?.recurrent_reflection_source_transitions;
 const expectedRecurrent=historicalPairs('220763f0860d4e75422291bb6ad2563639e6079e','recurrent_reflection_source_transitions');
 const recurrentFiles=new Map();
 if(recurrent?.schema!=='ikant-recurrent-reflection-source-transitions/1'||recurrent?.status!=='SOURCE_SCOPED_PENDING_FINAL_SHA_NATIVE'||recurrent?.source_base_sha!=='c0c7f80a9629aeed9ce9cf989550029b22b6798b'||recurrent?.external_release!=='BLOCKED_EXTERNAL'||recurrent?.files?.length!==expectedRecurrent.size)errors.push('RECURRENT_TRANSITION_SCHEMA');
 for(const row of recurrent?.files??[]){
  const known=expectedRecurrent.get(row.path);
  if(!known||recurrentFiles.has(row.path)||!row.reason||row.baseline_blob_sha!==orig.get(row.path)||row.previous_active_blob_sha!==known?.[0]||row.allowed_blob_sha!==known?.[1]||!existsSync(join(ROOT,row.path))||gitBlob(readFileSync(join(ROOT,row.path)))!==resolveRevision(row.path,row.allowed_blob_sha))errors.push('RECURRENT_SOURCE_DRIFT:'+row.path);
  recurrentFiles.set(row.path,row);
 }
 for(const p of expectedRecurrent.keys())if(!recurrentFiles.has(p))errors.push('RECURRENT_TRANSITION_MISSING:'+p);
 const resolveRecurrent=chainPin(resolveRevision,recurrentFiles);
 const triangle=c?.knowledge_triangle_source_transitions;
 const expectedTriangle=historicalPairs('c0c7f80a9629aeed9ce9cf989550029b22b6798b','knowledge_triangle_source_transitions');
 const triangleFiles=new Map();
 if(triangle?.schema!=='ikant-knowledge-triangle-source-transitions/1'||triangle?.status!=='SOURCE_SCOPED_PENDING_FINAL_SHA_NATIVE'||triangle?.source_base_sha!=='a497c4d45e4c25f71f635d663a4d9026aa2edfe2'||triangle?.external_release!=='BLOCKED_EXTERNAL'||triangle?.files?.length!==expectedTriangle.size)errors.push('TRIANGLE_TRANSITION_SCHEMA');
 for(const row of triangle?.files??[]){
  const known=expectedTriangle.get(row.path);
  if(!known||triangleFiles.has(row.path)||!row.reason||row.baseline_blob_sha!==orig.get(row.path)||row.previous_active_blob_sha!==known?.[0]||row.allowed_blob_sha!==known?.[1]||!existsSync(join(ROOT,row.path))||gitBlob(readFileSync(join(ROOT,row.path)))!==resolveRecurrent(row.path,row.allowed_blob_sha))errors.push('TRIANGLE_SOURCE_DRIFT:'+row.path);
  triangleFiles.set(row.path,row);
 }
 for(const p of expectedTriangle.keys())if(!triangleFiles.has(p))errors.push('TRIANGLE_TRANSITION_MISSING:'+p);
 const resolveTriangle=chainPin(resolveRecurrent,triangleFiles);
 const complete=c?.complete_cognition_source_transitions;
 const expectedComplete=new Map([["src/core.mjs",["5ed6d0980a51de1bb9d75228f2e892b18f571cd3","c9354bf1f1bb0ca9c0f53927ab0236860cd3799d"]],["src/openai-responses.mjs",["8a794e1e14b68125db1de45f4ed149d107d8a321","e95f1e73079c8ee506a82a4635c595d7052f16ab"]],["src/cognitive-backlog.mjs",["e1714c70b645a728d57c147f95f19587117c0544","3e429ff0e7ed73cd6f26d6082887aa9bbf075be3"]],["test/falsify.mjs",["d7725b72124ab85408fdc6f9e22e15b5eebc9f4c","e894ea00f29e8122a3843ea62a3519588b20ed4b"]],["contracts/decision-control-admission.json",["df29cc5b683692fc5d29bad994aadd4f3b81f236","e4f4e14acb6f14d58d32f6329999aa0fd18699a9"]],["scripts/decision-control-contract-check.mjs",["ba332711c22ccee211f748aeed23304cdcfb86c1","47e15ff05f96faf4fca40eada6c5e1c6d7db4e55"]],["test/decision-control-contract.test.mjs",["8fbb732a47c3e863d101b78dd0b91e542f016fae","23ffd2920c99a0583146f799351999ab96c8caf0"]],["contracts/functional-access.json",["cf47c46140acd1e8383e67baa873487f40bf9b94","c4fbd152e0db663b524b9d2a30efeb1a8f124900"]],["contracts/surface-unification.json",["3ac24c812b69081f66bcebb5aa6d2fb24129013b","fb7b3dc2540a426d8c49ae090ee24597ab27b08d"]]]);
 const completeFiles=new Map();
 const previousComplete=new Map([...(c?.structured_voice_source_transitions?.files??[]),...(c?.functional_access_source_transitions?.files??[]),...(c?.dialogue_knowledge_source_transitions?.files??[]),...(c?.dialogue_knowledge_source_transitions?.historical_oracles??[])].map(x=>[x.path,x.allowed_blob_sha]));
 if(complete?.schema!=='ikant-complete-cognition-source-transitions/1'||complete?.status!=='SOURCE_SCOPED_PENDING_FINAL_SHA_NATIVE'||complete?.source_base_sha!=='7523774dac35d007602c4cd0a7d692b4df76bb21'||complete?.external_release!=='BLOCKED_EXTERNAL'||complete?.files?.length!==4||complete?.historical_oracles?.length!==5)errors.push('COMPLETE_COGNITION_TRANSITION_SCHEMA');
 for(const row of [...(complete?.files??[]),...(complete?.historical_oracles??[])]){
  const known=expectedComplete.get(row.path);
  if(!known||completeFiles.has(row.path)||!row.reason||row.baseline_blob_sha!==orig.get(row.path)||row.previous_active_blob_sha!==known?.[0]||row.previous_active_blob_sha!==previousComplete.get(row.path)||row.allowed_blob_sha!==known?.[1]||!existsSync(join(ROOT,row.path))||gitBlob(readFileSync(join(ROOT,row.path)))!==resolveTriangle(row.path,row.allowed_blob_sha))errors.push('COMPLETE_COGNITION_SOURCE_DRIFT:'+row.path);
  completeFiles.set(row.path,row);
 }
 for(const p of expectedComplete.keys())if(!completeFiles.has(p))errors.push('COMPLETE_COGNITION_TRANSITION_MISSING:'+p);
 const resolveComplete=chainPin(resolveTriangle,completeFiles);

 const knowledge=c?.dialogue_knowledge_source_transitions;
 const expectedKnowledge=new Map([["src/core.mjs",["1c3608e3a38a64411867b0c1c47c10aad9f0747f","5ed6d0980a51de1bb9d75228f2e892b18f571cd3"]],["src/cognitive-backlog.mjs",["1f128cefb5c5f5d6f686622809d3764e3fe16ed9","e1714c70b645a728d57c147f95f19587117c0544"]],["contracts/decision-control-admission.json",["1910f905e24d7c5a3124a6ae72e524a7ef9ad7af","df29cc5b683692fc5d29bad994aadd4f3b81f236"]],["scripts/decision-control-contract-check.mjs",["bf57645dade8a4f29d03fc7271d014d9c3275660","ba332711c22ccee211f748aeed23304cdcfb86c1"]],["test/decision-control-contract.test.mjs",["f38c6ff8417683692865efe8ac86ebaf5392900b","8fbb732a47c3e863d101b78dd0b91e542f016fae"]],["contracts/functional-access.json",["d24cf62c5328eddd6aa64ad04dcee2d5a1ae9bb2","cf47c46140acd1e8383e67baa873487f40bf9b94"]],["contracts/surface-unification.json",["90bb9d2b188ba3a64bb3cb1ca9c2fa2001f72c6f","3ac24c812b69081f66bcebb5aa6d2fb24129013b"]]]);
 const knowledgeFiles=new Map();
 const priorKnowledge=new Map([...(c?.dialogue_composition_source_transitions?.files??[]),...(c?.dialogue_composition_source_transitions?.historical_oracles??[])].map(x=>[x.path,x.allowed_blob_sha]));
 if(knowledge?.schema!=='ikant-dialogue-knowledge-source-transitions/1'||knowledge?.status!=='SOURCE_SCOPED_PENDING_FINAL_SHA_NATIVE'||knowledge?.source_base_sha!=='a1de0c22ef591d4710f3684240ddef902046ba39'||knowledge?.external_release!=='BLOCKED_EXTERNAL'||knowledge?.files?.length!==2||knowledge?.historical_oracles?.length!==5)errors.push('KNOWLEDGE_TRANSITION_SCHEMA');
 for(const row of [...(knowledge?.files??[]),...(knowledge?.historical_oracles??[])]){
  const known=expectedKnowledge.get(row.path);
  if(!known||knowledgeFiles.has(row.path)||!row.reason||row.baseline_blob_sha!==orig.get(row.path)||row.previous_active_blob_sha!==known?.[0]||(priorKnowledge.has(row.path)&&row.previous_active_blob_sha!==priorKnowledge.get(row.path))||row.allowed_blob_sha!==known?.[1]||!existsSync(join(ROOT,row.path))||gitBlob(readFileSync(join(ROOT,row.path)))!==resolveComplete(row.path,row.allowed_blob_sha))errors.push('KNOWLEDGE_SOURCE_DRIFT:'+row.path);
  knowledgeFiles.set(row.path,row);
 }
 for(const p of expectedKnowledge.keys())if(!knowledgeFiles.has(p))errors.push('KNOWLEDGE_TRANSITION_MISSING:'+p);

 // Historical epochs remain pinned; only this exact successor can become current.
 const roadmap=c?.roadmap_alignment_source_transitions;
 const expectedRoadmap=historicalPairs('a1de0c22ef591d4710f3684240ddef902046ba39','roadmap_alignment_source_transitions');
 const roadmapFiles=new Map();
 if(roadmap?.schema!=='ikant-roadmap-alignment-source-transitions/1'||roadmap?.status!=='SOURCE_SCOPED_PENDING_FINAL_SHA_NATIVE'||roadmap?.source_base_sha!=='19a2247f5cc8094068661d17484806c7e415b6fb'||roadmap?.external_release!=='BLOCKED_EXTERNAL'||roadmap?.files?.length!==expectedRoadmap.size)errors.push('ROADMAP_TRANSITION_SCHEMA');
 const previousRoadmap=new Map([...(c?.semantic_generalization_source_transitions?.files??[]),...(c?.functional_access_source_transitions?.files??[]),...(c?.dialogue_composition_source_transitions?.files??[])].map(x=>[x.path,x.allowed_blob_sha]));
 for(const row of roadmap?.files??[]){
  const known=expectedRoadmap.get(row.path);
  if(!known||roadmapFiles.has(row.path)||!row.reason||row.baseline_blob_sha!==orig.get(row.path)||row.previous_active_blob_sha!==known?.[0]||row.previous_active_blob_sha!==(previousRoadmap.get(row.path)??orig.get(row.path))||row.allowed_blob_sha!==known?.[1]||!existsSync(join(ROOT,row.path))||gitBlob(readFileSync(join(ROOT,row.path)))!==resolveRecurrent(row.path,row.allowed_blob_sha))errors.push('ROADMAP_SOURCE_DRIFT:'+row.path);
  roadmapFiles.set(row.path,row);
 }
 for(const path of expectedRoadmap.keys())if(!roadmapFiles.has(path))errors.push('ROADMAP_TRANSITION_MISSING:'+path);

 for(const item of amendment?.files??[]){
  if(!item||declared.has(item.path)||!pr58AmendmentPaths.includes(item.path))
   errors.push('PR58_UNAUTHORIZED_EXCEPTION');
  declared.set(item.path,item);
  if(orig.get(item.path)!==item.baseline_blob_sha)
   errors.push('PR58_HISTORICAL_BASELINE_DRIFT:'+item.path);
  if(!/^[a-f0-9]{40}$/.test(item.allowed_blob_sha??'')||
     item.allowed_blob_sha===item.baseline_blob_sha||!item.reason)
   errors.push('PR58_UNJUSTIFIED_AMENDMENT:'+item.path);
  if(!existsSync(join(ROOT,item.path))||
     gitBlob(readFileSync(join(ROOT,item.path)))!==resolveDocumentation(item.path,item.allowed_blob_sha))
   errors.push('PR58_CURRENT_BLOB_DRIFT:'+item.path);
 }
 for(const path of pr58AmendmentPaths)if(!declared.has(path))
  errors.push('PR58_MISSING_EXPLICIT_EXCEPTION:'+path);
 // A later operator-reported deployment is evidence about the hosting claim,
 // not consent to mutate historic PR44/45/46 Git blobs or to promote MCP.
 const staging=c?.operator_reported_render_staging_amendments;
 if(staging?.schema!=='ikant-operator-staging-source-amendments/1'||
    staging?.status!=='SOURCE_OPERATOR_REPORTED_LIVE_NOT_ATTESTED'||
    staging?.endpoint!=='https://ikant-edu-mcp-staging.onrender.com/'||
    staging?.external_gate!=='BLOCKED_EXTERNAL'||
    !Array.isArray(staging?.files)||staging.files.length!==stagingDisclosurePaths.length)
   errors.push('STAGING_AMENDMENT_SCHEMA_OR_FALSE_APPROVAL');
 const stageSeen=new Set();
 for(const item of staging?.files??[]){
  if(!item||stageSeen.has(item.path)||!stagingDisclosurePaths.includes(item.path))
   errors.push('STAGING_UNAUTHORIZED_EXCEPTION');
  stageSeen.add(item.path);
  if(orig.get(item.path)!==item.baseline_blob_sha)
   errors.push('STAGING_HISTORICAL_BASELINE_DRIFT:'+item.path);
  if(!/^[a-f0-9]{40}$/.test(item.allowed_blob_sha??'')||
     item.allowed_blob_sha===item.baseline_blob_sha||!item.reason)
   errors.push('STAGING_UNJUSTIFIED_AMENDMENT:'+item.path);
  if(!existsSync(join(ROOT,item.path))||
     gitBlob(readFileSync(join(ROOT,item.path)))!==item.allowed_blob_sha)
   errors.push('STAGING_CURRENT_BLOB_DRIFT:'+item.path);
 }
 for(const path of stagingDisclosurePaths)if(!stageSeen.has(path))
  errors.push('STAGING_MISSING_EXPLICIT_EXCEPTION:'+path);
 // A research-only addition to the original core must be an exact old/new
 // Git blob witness, never a generic exception for any core change.
 const lens=c?.scientific_self_lens_amendments;
 if(lens?.schema!=='ikant-scoped-cognitive-research-source-amendments/1'||
    lens?.status!=='LAB_READ_ONLY_NO_DECISION_PROMOTION'||
    lens?.base!=='981ce1197fdf14c1536d7c942ebb55f06b61f8aa'||
    lens?.independent_benefit!=='BLOCKED_EXTERNAL'||
    !Array.isArray(lens.files)||lens.files.length!==2)
    errors.push('SELFLENS_AMENDMENT_SCHEMA');
 // Keep the historical PR65 pins immutable; a later independently bounded
 // response-policy slice must present its own exact predecessor and target.
 const adoption=c?.dialogue_composition_source_transitions;
 const expectedAdoption=historicalPairs('19a2247f5cc8094068661d17484806c7e415b6fb','dialogue_composition_source_transitions');
 const expectedAdoptionOracles=new Map([["contracts/functional-access.json",["c4c9f2e763e08186a4d8441f9e3e7b1c247ca8f0","d24cf62c5328eddd6aa64ad04dcee2d5a1ae9bb2"]],["contracts/surface-unification.json",["313c6806c2cc310067a8e0cf33aae2b8437b776b","90bb9d2b188ba3a64bb3cb1ca9c2fa2001f72c6f"]],["test/central-self-handoff-coherence.test.mjs",["82b6a9b82bb205b5b1bd5169e21fdd1d3e2c2bf2","4655aa497d28bd1368fcb1a8a23bc1a90670c88a"]],["scripts/decision-control-contract-check.mjs",["7bc8a347a91fd3ae44318e35e91dbdcf5424e2b5","bf57645dade8a4f29d03fc7271d014d9c3275660"]],["contracts/decision-control-admission.json",["f8d697b4b526bdb5e13333240d99e8f4b7d372d9","1910f905e24d7c5a3124a6ae72e524a7ef9ad7af"]],["test/compositional-epistemic.test.mjs",["6b355f420f5023a2834f33094f11cf75178c6df5","ca42f86fac40673b9d1227a2c0cd44d25fad1622"]]]);
 const adoptFiles=new Map(),adoptOracles=new Map();
 if(adoption?.schema!=='ikant-dialogue-composition-source-transitions/1'||adoption?.status!=='SOURCE_SCOPED_PENDING_FINAL_SHA_NATIVE'||adoption?.source_base_sha!=='16cdf7e21b32972fab172f96560a983e16d544b9'||adoption?.external_release!=='BLOCKED_EXTERNAL'||adoption?.files?.length!==expectedAdoption.size||adoption?.historical_oracles?.length!==expectedAdoptionOracles.size)errors.push('ADOPTION_TRANSITION_SCHEMA');
 for(const [items,expected,map] of [[adoption?.files??[],expectedAdoption,adoptFiles],[adoption?.historical_oracles??[],expectedAdoptionOracles,adoptOracles]]){
  for(const entry of items){
   const known=expected.get(entry.path);
   const current=resolveComplete(entry.path,knowledgeFiles.get(entry.path)?.allowed_blob_sha??roadmapFiles.get(entry.path)?.allowed_blob_sha??entry.allowed_blob_sha);
   // Only the detached PR81 oracle may be absent here. Historical adoption
   // bytes remain independently checked, and the explicit local absence is required.
   const retiredOracle=map===adoptOracles&&entry.path==='test/compositional-epistemic.test.mjs';
   const actual=retiredOracle
    ? current===null&&!existsSync(join(ROOT,entry.path))&&gitBlob(auditGit('show','3a6121fedf06f8bf2602eb20be2d1d7879a1afd6:'+entry.path))===entry.allowed_blob_sha
    : existsSync(join(ROOT,entry.path))&&gitBlob(readFileSync(join(ROOT,entry.path)))===current;
   if(!known||map.has(entry.path)||!entry.reason||entry.previous_active_blob_sha!==known?.[0]||entry.allowed_blob_sha!==known?.[1]||!actual)errors.push('ADOPTION_SOURCE_DRIFT:'+entry.path);
   if(map===adoptFiles&&orig.get(entry.path)!==entry.baseline_blob_sha)errors.push('ADOPTION_BASELINE_DRIFT:'+entry.path);
   map.set(entry.path,entry);
  }
  for(const path of expected.keys())if(!map.has(path))errors.push('ADOPTION_MISSING:'+path);
 }
 const access=c?.functional_access_source_transitions;
 const expectedAccess=historicalPairs('671c50d1e2923a843f75e9cf8b5b8ccd6eca324c','functional_access_source_transitions');
 const expectedAccessOracles=new Map([["test/central-self-handoff-coherence.test.mjs",["fbd7e00185e7b72f8c2ab3c067e9e0e2d4bdf53f","82b6a9b82bb205b5b1bd5169e21fdd1d3e2c2bf2"]],["test/surface-unification.test.mjs",["a7336de0f3b20919a0c184d53eb3f625146e223b","62665daf20eca17e2148b1e9fd352645e3d12744"]],["contracts/surface-unification.json",["eebfa7853296814f8b23d59639eedb8ca8f6f4c0","313c6806c2cc310067a8e0cf33aae2b8437b776b"]]]);
 const accessFiles=new Map();
 if(access?.schema!=='ikant-functional-access-source-transitions/1'||access?.status!=='SOURCE_SCOPED_PENDING_FINAL_SHA_NATIVE'||access?.source_base_sha!=='b14c1f8ec87eb8ace5af3ff57638dfc881c5d7c7'||access?.external_release!=='BLOCKED_EXTERNAL'||!Array.isArray(access?.files)||access.files.length!==expectedAccess.size||!Array.isArray(access?.historical_oracles)||access.historical_oracles.length!==expectedAccessOracles.size)
   errors.push('ACCESS_TRANSITION_SCHEMA');
 const previousAccess=new Map([...(c?.transaction_recovery_source_transitions?.files??[]),...(c?.memory_ranking_source_transitions?.files??[]),...(c?.product_delivery_source_transitions?.files??[]),...(c?.surface_unification_source_transitions?.files??[])].map(x=>[x.path,x.allowed_blob_sha]));
 for(const entry of access?.files??[]){
  const known=expectedAccess.get(entry.path);
  if(!known||accessFiles.has(entry.path)||!entry.reason)errors.push('ACCESS_UNAUTHORIZED_TRANSITION');
  accessFiles.set(entry.path,entry);
  if(orig.get(entry.path)!==entry.baseline_blob_sha||entry.previous_active_blob_sha!==known?.[0]||previousAccess.get(entry.path)!==entry.previous_active_blob_sha)errors.push('ACCESS_OLD_BLOB_DRIFT:'+entry.path);
  if(entry.allowed_blob_sha!==known?.[1]||!existsSync(join(ROOT,entry.path))||gitBlob(readFileSync(join(ROOT,entry.path)))!==resolveComplete(entry.path,knowledgeFiles.get(entry.path)?.allowed_blob_sha??roadmapFiles.get(entry.path)?.allowed_blob_sha??adoptFiles.get(entry.path)?.allowed_blob_sha??entry.allowed_blob_sha))errors.push('ACCESS_NEW_BLOB_DRIFT:'+entry.path);
 }
 for(const path of expectedAccess.keys())if(!accessFiles.has(path))errors.push('ACCESS_MISSING_TRANSITION:'+path);
 const oracleSeen=new Set();
 for(const entry of access?.historical_oracles??[]){
  const known=expectedAccessOracles.get(entry.path);
  if(!known||oracleSeen.has(entry.path)||!entry.reason||entry.previous_active_blob_sha!==known?.[0]||entry.allowed_blob_sha!==known?.[1]||!existsSync(join(ROOT,entry.path))||gitBlob(readFileSync(join(ROOT,entry.path)))!==resolveComplete(entry.path,knowledgeFiles.get(entry.path)?.allowed_blob_sha??adoptOracles.get(entry.path)?.allowed_blob_sha??entry.allowed_blob_sha))errors.push('ACCESS_ORACLE_DRIFT:'+entry.path);
  oracleSeen.add(entry.path);
 }
 for(const path of expectedAccessOracles.keys())if(!oracleSeen.has(path))errors.push('ACCESS_ORACLE_MISSING:'+path);
 const surface=c?.surface_unification_source_transitions;
 const expectedSurface=historicalPairs('b14c1f8ec87eb8ace5af3ff57638dfc881c5d7c7','surface_unification_source_transitions');
 const surfaceFiles=new Map();
 if(surface?.schema!=='ikant-surface-unification-source-transitions/1'||surface?.status!=='SOURCE_SCOPED_PENDING_FINAL_SHA_NATIVE'||surface?.source_base_sha!=='7adc3dc26f9fd9ac5a4df334593e78dbb7f83bea'||surface?.external_release!=='BLOCKED_EXTERNAL'||!Array.isArray(surface?.files)||surface.files.length!==expectedSurface.size)
   errors.push('SURFACE_TRANSITION_SCHEMA');
 const previousSurface=new Map([...(c?.production_admission_source_transition?.files??[]).filter(x=>x.scope==='HISTORICAL_COMPATIBILITY_CONSUMER'),...(c?.structured_voice_source_transitions?.files??[])].map(x=>[x.path,x.allowed_blob_sha]));
 for(const entry of surface?.files??[]){
  const known=expectedSurface.get(entry.path);
  if(!known||surfaceFiles.has(entry.path)||!entry.reason)errors.push('SURFACE_UNAUTHORIZED_TRANSITION');
  surfaceFiles.set(entry.path,entry);
  if(orig.get(entry.path)!==entry.baseline_blob_sha||entry.previous_active_blob_sha!==known?.[0]||(previousSurface.get(entry.path)??orig.get(entry.path))!==entry.previous_active_blob_sha)errors.push('SURFACE_OLD_BLOB_DRIFT:'+entry.path);
  if(entry.allowed_blob_sha!==known?.[1]||!existsSync(join(ROOT,entry.path))||gitBlob(readFileSync(join(ROOT,entry.path)))!==resolveComplete(entry.path,knowledgeFiles.get(entry.path)?.allowed_blob_sha??roadmapFiles.get(entry.path)?.allowed_blob_sha??adoptFiles.get(entry.path)?.allowed_blob_sha??accessFiles.get(entry.path)?.allowed_blob_sha??entry.allowed_blob_sha))errors.push('SURFACE_NEW_BLOB_DRIFT:'+entry.path);
 }
 for(const path of expectedSurface.keys())if(!surfaceFiles.has(path))errors.push('SURFACE_MISSING_TRANSITION:'+path);
 const delivery=c?.product_delivery_source_transitions;
 const expectedDelivery=historicalPairs('2cb3ac1f31db61b22c1cbaf1fd5b87bac5ff0cc1','product_delivery_source_transitions');
 if(delivery?.schema!=='ikant-product-delivery-source-transitions/1'||delivery?.status!=='SOURCE_SCOPED_PENDING_FINAL_SHA_NATIVE'||
    delivery?.source_base_sha!=='244dc14f5ea73d1b8d686fa303a5246eb521eb72'||delivery?.external_release!=='BLOCKED_EXTERNAL'||!Array.isArray(delivery?.files)||delivery.files.length!==expectedDelivery.size)
   errors.push('DELIVERY_TRANSITION_SCHEMA');
 const deliveryFiles=new Map();
 for(const entry of delivery?.files??[]){
  const known=expectedDelivery.get(entry.path);
  if(!known||deliveryFiles.has(entry.path)||!entry.reason)errors.push('DELIVERY_UNAUTHORIZED_TRANSITION');
  deliveryFiles.set(entry.path,entry);
  if(orig.get(entry.path)!==entry.baseline_blob_sha||entry.previous_active_blob_sha!==known?.[0]||entry.baseline_blob_sha!==known?.[0])
    errors.push('DELIVERY_OLD_BLOB_DRIFT:'+entry.path);
  if(entry.allowed_blob_sha!==known?.[1]||!existsSync(join(ROOT,entry.path))||gitBlob(readFileSync(join(ROOT,entry.path)))!==resolveComplete(entry.path,knowledgeFiles.get(entry.path)?.allowed_blob_sha??roadmapFiles.get(entry.path)?.allowed_blob_sha??adoptFiles.get(entry.path)?.allowed_blob_sha??accessFiles.get(entry.path)?.allowed_blob_sha??entry.allowed_blob_sha))
    errors.push('DELIVERY_NEW_BLOB_DRIFT:'+entry.path);
 }
 for(const path of expectedDelivery.keys())if(!deliveryFiles.has(path))errors.push('DELIVERY_MISSING_TRANSITION:'+path);
 const qualification=c?.cognitive_qualification_source_transitions;
 const expectedQualification=historicalPairs('244dc14f5ea73d1b8d686fa303a5246eb521eb72','cognitive_qualification_source_transitions');
 if(qualification?.schema!=='ikant-cognitive-qualification-source-transitions/1'||qualification?.status!=='SOURCE_SCOPED_PENDING_FINAL_SHA_NATIVE'||
    qualification?.source_base_sha!=='48fc7f79efa8b85c1b827ec08aa358d9bc2a09a8'||qualification?.external_release!=='BLOCKED_EXTERNAL'||!Array.isArray(qualification?.files)||qualification.files.length!==expectedQualification.size)
   errors.push('QUALIFICATION_TRANSITION_SCHEMA');
 const previousQualification=new Map([...(c?.structured_voice_source_transitions?.files??[]),...(c?.semantic_generalization_source_transitions?.files??[])].map(x=>[x.path,x.allowed_blob_sha]));
 const ranking=c?.memory_ranking_source_transitions;
 const expectedRanking=historicalPairs('a54353c19c338aa7d0b78b08abc7380f084eeeb5','memory_ranking_source_transitions');
 const composition=c?.proposition_composition_source_transitions;
 const expectedComposition=historicalPairs('7adc3dc26f9fd9ac5a4df334593e78dbb7f83bea','proposition_composition_source_transitions');
 const compositionFiles=new Map();
 if(composition?.schema!=='ikant-proposition-composition-source-transitions/1'||composition?.status!=='SOURCE_SCOPED_PENDING_FINAL_SHA_NATIVE'||
    composition?.source_base_sha!=='a54353c19c338aa7d0b78b08abc7380f084eeeb5'||composition?.external_release!=='BLOCKED_EXTERNAL'||!Array.isArray(composition?.files)||composition.files.length!==expectedComposition.size)
   errors.push('COMPOSITION_TRANSITION_SCHEMA');
 const previousComposition=new Map([...(c?.semantic_generalization_source_transitions?.files??[]),...(qualification?.files??[]),...(ranking?.files??[])].map(x=>[x.path,x.allowed_blob_sha]));
 for(const entry of composition?.files??[]){
  const known=expectedComposition.get(entry.path);
  if(!known||compositionFiles.has(entry.path)||!entry.reason)errors.push('COMPOSITION_UNAUTHORIZED_TRANSITION');
  compositionFiles.set(entry.path,entry);
  if(orig.get(entry.path)!==entry.baseline_blob_sha||entry.previous_active_blob_sha!==known?.[0]||
     previousComposition.get(entry.path)!==entry.previous_active_blob_sha)errors.push('COMPOSITION_OLD_BLOB_DRIFT:'+entry.path);
  if(entry.allowed_blob_sha!==known?.[1]||!existsSync(join(ROOT,entry.path))||gitBlob(readFileSync(join(ROOT,entry.path)))!==resolveComplete(entry.path,knowledgeFiles.get(entry.path)?.allowed_blob_sha??roadmapFiles.get(entry.path)?.allowed_blob_sha??adoptFiles.get(entry.path)?.allowed_blob_sha??entry.allowed_blob_sha))
    errors.push('COMPOSITION_NEW_BLOB_DRIFT:'+entry.path);
 }
 for(const path of expectedComposition.keys())if(!compositionFiles.has(path))errors.push('COMPOSITION_MISSING_TRANSITION:'+path);
 const rankFiles=new Map();
 if(ranking?.schema!=='ikant-memory-ranking-source-transitions/1'||ranking?.status!=='SOURCE_SCOPED_PENDING_FINAL_SHA_NATIVE'||
    ranking?.source_base_sha!=='a74471585bfd1448d412c1b94845279ccdbe0300'||ranking?.external_release!=='BLOCKED_EXTERNAL'||!Array.isArray(ranking?.files)||ranking.files.length!==expectedRanking.size)
   errors.push('RANKING_TRANSITION_SCHEMA');
 const previousRanking=new Map([...(c?.semantic_generalization_source_transitions?.files??[]),...(qualification?.files??[])].map(x=>[x.path,x.allowed_blob_sha]));
 for(const entry of ranking?.files??[]){
  const known=expectedRanking.get(entry.path);
  if(!known||rankFiles.has(entry.path)||!entry.reason)errors.push('RANKING_UNAUTHORIZED_TRANSITION');
  rankFiles.set(entry.path,entry);
  if(orig.get(entry.path)!==entry.baseline_blob_sha||entry.previous_active_blob_sha!==known?.[0]||
     previousRanking.get(entry.path)!==entry.previous_active_blob_sha)errors.push('RANKING_OLD_BLOB_DRIFT:'+entry.path);
  if(entry.allowed_blob_sha!==known?.[1]||!existsSync(join(ROOT,entry.path))||gitBlob(readFileSync(join(ROOT,entry.path)))!==resolveComplete(entry.path,knowledgeFiles.get(entry.path)?.allowed_blob_sha??roadmapFiles.get(entry.path)?.allowed_blob_sha??adoptFiles.get(entry.path)?.allowed_blob_sha??accessFiles.get(entry.path)?.allowed_blob_sha??surfaceFiles.get(entry.path)?.allowed_blob_sha??compositionFiles.get(entry.path)?.allowed_blob_sha??entry.allowed_blob_sha))
    errors.push('RANKING_NEW_BLOB_DRIFT:'+entry.path);
 }
 for(const path of expectedRanking.keys())if(!rankFiles.has(path))errors.push('RANKING_MISSING_TRANSITION:'+path);
 const qualificationFiles=new Map();
 for(const entry of qualification?.files??[]){
  const known=expectedQualification.get(entry.path);
  if(!known||qualificationFiles.has(entry.path)||!entry.reason)errors.push('QUALIFICATION_UNAUTHORIZED_TRANSITION');
  qualificationFiles.set(entry.path,entry);
  if(orig.get(entry.path)!==entry.baseline_blob_sha||entry.previous_active_blob_sha!==known?.[0]||
     previousQualification.get(entry.path)!==entry.previous_active_blob_sha)
    errors.push('QUALIFICATION_OLD_BLOB_DRIFT:'+entry.path);
  if(entry.allowed_blob_sha!==known?.[1]||!existsSync(join(ROOT,entry.path))||gitBlob(readFileSync(join(ROOT,entry.path)))!==resolveComplete(entry.path,knowledgeFiles.get(entry.path)?.allowed_blob_sha??roadmapFiles.get(entry.path)?.allowed_blob_sha??adoptFiles.get(entry.path)?.allowed_blob_sha??accessFiles.get(entry.path)?.allowed_blob_sha??surfaceFiles.get(entry.path)?.allowed_blob_sha??compositionFiles.get(entry.path)?.allowed_blob_sha??rankFiles.get(entry.path)?.allowed_blob_sha??entry.allowed_blob_sha))
    errors.push('QUALIFICATION_NEW_BLOB_DRIFT:'+entry.path);
 }
 for(const path of expectedQualification.keys())if(!qualificationFiles.has(path))errors.push('QUALIFICATION_MISSING_TRANSITION:'+path);
 const semantic=c?.semantic_generalization_source_transitions;
 const expectedSemantic=historicalPairs('e834584abea68ddf53b53a205f598c04983a6efe','semantic_generalization_source_transitions');
 if(semantic?.schema!=='ikant-semantic-generalization-source-transitions/1'||semantic?.status!=='SOURCE_SCOPED_PENDING_FINAL_SHA_NATIVE'||
    semantic?.source_base_sha!=='4c0ff5061da2d734be3dde8fde38f24a9defb218'||semantic?.external_release!=='BLOCKED_EXTERNAL'||!Array.isArray(semantic?.files)||semantic.files.length!==expectedSemantic.size)
   errors.push('SEMANTIC_TRANSITION_SCHEMA');
 const previousSemantic=new Map([...(c?.pr58_verified_document_amendments?.files??[]),...(c?.operator_reported_render_staging_amendments?.files??[]),
   ...(c?.scientific_self_lens_amendments?.files??[]),...(c?.production_admission_source_transition?.files??[]).filter(x=>x.scope==='HISTORICAL_COMPATIBILITY_CONSUMER'),
   ...(c?.language_session_source_transitions?.files??[]),...(c?.transaction_recovery_source_transitions?.files??[]),...(c?.structured_voice_source_transitions?.files??[])
 ].map(x=>[x.path,x.allowed_blob_sha]));
 const semanticFiles=new Map();
 for(const entry of semantic?.files??[]){
  const known=expectedSemantic.get(entry.path);
  if(!known||semanticFiles.has(entry.path)||!entry.reason)errors.push('SEMANTIC_UNAUTHORIZED_TRANSITION');
  semanticFiles.set(entry.path,entry);
  if(orig.get(entry.path)!==entry.baseline_blob_sha||entry.previous_active_blob_sha!==known?.[0]||
     (previousSemantic.get(entry.path)??orig.get(entry.path))!==entry.previous_active_blob_sha)
    errors.push('SEMANTIC_OLD_BLOB_DRIFT:'+entry.path);
  if(entry.allowed_blob_sha!==known?.[1]||!existsSync(join(ROOT,entry.path))||gitBlob(readFileSync(join(ROOT,entry.path)))!==resolveComplete(entry.path,knowledgeFiles.get(entry.path)?.allowed_blob_sha??roadmapFiles.get(entry.path)?.allowed_blob_sha??adoptFiles.get(entry.path)?.allowed_blob_sha??accessFiles.get(entry.path)?.allowed_blob_sha??surfaceFiles.get(entry.path)?.allowed_blob_sha??compositionFiles.get(entry.path)?.allowed_blob_sha??rankFiles.get(entry.path)?.allowed_blob_sha??qualificationFiles.get(entry.path)?.allowed_blob_sha??entry.allowed_blob_sha))
    errors.push('SEMANTIC_NEW_BLOB_DRIFT:'+entry.path);
 }
 for(const path of expectedSemantic.keys())if(!semanticFiles.has(path))errors.push('SEMANTIC_MISSING_TRANSITION:'+path);
 const voice=c?.structured_voice_source_transitions;
 const expectedVoice=historicalPairs('4c0ff5061da2d734be3dde8fde38f24a9defb218','structured_voice_source_transitions');
 if(voice?.schema!=='ikant-structured-voice-source-transitions/1'||
    voice?.status!=='SOURCE_SCOPED_PENDING_FINAL_SHA_NATIVE'||
    voice?.source_base_sha!=='2010805720f9b9432b2ad46f9e3e7944e1f0a078'||voice?.external_release!=='BLOCKED_EXTERNAL'||
    !Array.isArray(voice?.files)||voice.files.length!==expectedVoice.size)
   errors.push('VOICE_TRANSITION_SCHEMA');
 const previousVoice=new Map([...(c?.pr58_verified_document_amendments?.files??[]),
   ...(c?.operator_reported_render_staging_amendments?.files??[]),
   ...(c?.scientific_self_lens_amendments?.files??[]),
   ...(c?.production_admission_source_transition?.files??[]).filter(x=>x.scope==='HISTORICAL_COMPATIBILITY_CONSUMER'),
   ...(c?.language_session_source_transitions?.files??[]),...(c?.transaction_recovery_source_transitions?.files??[])
 ].map(x=>[x.path,x.allowed_blob_sha]));
 const voiceFiles=new Map();
 for(const entry of voice?.files??[]){
  const known=expectedVoice.get(entry.path);
  if(!known||voiceFiles.has(entry.path)||!entry.reason)errors.push('VOICE_UNAUTHORIZED_TRANSITION');
  voiceFiles.set(entry.path,entry);
  if(orig.get(entry.path)!==entry.baseline_blob_sha||entry.previous_active_blob_sha!==known?.[0]||
     (previousVoice.get(entry.path)??orig.get(entry.path))!==entry.previous_active_blob_sha)
    errors.push('VOICE_OLD_BLOB_DRIFT:'+entry.path);
  if(entry.allowed_blob_sha!==known?.[1]||!existsSync(join(ROOT,entry.path))||
     gitBlob(readFileSync(join(ROOT,entry.path)))!==resolveComplete(entry.path,knowledgeFiles.get(entry.path)?.allowed_blob_sha??roadmapFiles.get(entry.path)?.allowed_blob_sha??adoptFiles.get(entry.path)?.allowed_blob_sha??accessFiles.get(entry.path)?.allowed_blob_sha??surfaceFiles.get(entry.path)?.allowed_blob_sha??compositionFiles.get(entry.path)?.allowed_blob_sha??rankFiles.get(entry.path)?.allowed_blob_sha??qualificationFiles.get(entry.path)?.allowed_blob_sha??semanticFiles.get(entry.path)?.allowed_blob_sha??entry.allowed_blob_sha))
    errors.push('VOICE_NEW_BLOB_DRIFT:'+entry.path);
 }
 for(const path of expectedVoice.keys())if(!voiceFiles.has(path))errors.push('VOICE_MISSING_TRANSITION:'+path);
 const recovery=c?.transaction_recovery_source_transitions;
 const expectedRecovery=historicalPairs('2010805720f9b9432b2ad46f9e3e7944e1f0a078','transaction_recovery_source_transitions');
 if(recovery?.schema!=='ikant-transaction-recovery-source-transitions/1'||
    recovery?.status!=='SOURCE_SCOPED_PENDING_FINAL_SHA_NATIVE'||
    recovery?.source_base_sha!=='2e2073e423cbb4db4fa0ea49eca68c7bf8c3ebb6'||recovery?.external_release!=='BLOCKED_EXTERNAL'||
    !Array.isArray(recovery?.files)||recovery.files.length!==expectedRecovery.size)
   errors.push('RECOVERY_TRANSITION_SCHEMA');
 const recoveryFiles=new Map();
 for(const entry of recovery?.files??[]){
  const known=expectedRecovery.get(entry.path);
  if(!known||recoveryFiles.has(entry.path)||!entry.reason)errors.push('RECOVERY_UNAUTHORIZED_TRANSITION');
  recoveryFiles.set(entry.path,entry);
  const predecessor=c?.language_session_source_transitions?.files?.find(x=>x.path===entry.path)?.allowed_blob_sha??orig.get(entry.path);
  if(orig.get(entry.path)!==entry.baseline_blob_sha||entry.previous_active_blob_sha!==known?.[0]||
     predecessor!==entry.previous_active_blob_sha)errors.push('RECOVERY_OLD_BLOB_DRIFT:'+entry.path);
  if(entry.allowed_blob_sha!==known?.[1]||!existsSync(join(ROOT,entry.path))||
     gitBlob(readFileSync(join(ROOT,entry.path)))!==resolveComplete(entry.path,knowledgeFiles.get(entry.path)?.allowed_blob_sha??roadmapFiles.get(entry.path)?.allowed_blob_sha??adoptFiles.get(entry.path)?.allowed_blob_sha??accessFiles.get(entry.path)?.allowed_blob_sha??surfaceFiles.get(entry.path)?.allowed_blob_sha??compositionFiles.get(entry.path)?.allowed_blob_sha??rankFiles.get(entry.path)?.allowed_blob_sha??qualificationFiles.get(entry.path)?.allowed_blob_sha??semanticFiles.get(entry.path)?.allowed_blob_sha??voiceFiles.get(entry.path)?.allowed_blob_sha??entry.allowed_blob_sha))
    errors.push('RECOVERY_NEW_BLOB_DRIFT:'+entry.path);
 }
 for(const path of expectedRecovery.keys())if(!recoveryFiles.has(path))errors.push('RECOVERY_MISSING_TRANSITION:'+path);
 const latest=c?.language_session_source_transitions;
 const expectedNext=historicalPairs('2e2073e423cbb4db4fa0ea49eca68c7bf8c3ebb6','language_session_source_transitions');
 if(latest?.schema!=='ikant-language-session-source-transitions/1'||
   latest?.status!=='SOURCE_SCOPED_PENDING_FINAL_SHA_NATIVE'||
   latest?.external_release!=='BLOCKED_EXTERNAL'||
   latest?.source_base_sha!=='4f81199e40f3dd727e1c204ece6f44cc648e33a4'||
   !Array.isArray(latest?.files)||latest.files.length!==expectedNext.size)
   errors.push('LANGUAGE_TRANSITION_SCHEMA');
 const latestFiles=new Map();
 for(const entry of latest?.files??[]){
  if(!expectedNext.has(entry.path)||latestFiles.has(entry.path)||!entry.reason)
   errors.push('LANGUAGE_UNAUTHORIZED_TRANSITION');
  latestFiles.set(entry.path,entry);
  const known=expectedNext.get(entry.path);
  if(orig.get(entry.path)!==entry.baseline_blob_sha||entry.previous_active_blob_sha!==known?.[0])
   errors.push('LANGUAGE_OLD_BLOB_DRIFT:'+entry.path);
  if(entry.allowed_blob_sha!==known?.[1]||!existsSync(join(ROOT,entry.path))||
     gitBlob(readFileSync(join(ROOT,entry.path)))!==resolveComplete(entry.path,knowledgeFiles.get(entry.path)?.allowed_blob_sha??roadmapFiles.get(entry.path)?.allowed_blob_sha??adoptFiles.get(entry.path)?.allowed_blob_sha??accessFiles.get(entry.path)?.allowed_blob_sha??surfaceFiles.get(entry.path)?.allowed_blob_sha??compositionFiles.get(entry.path)?.allowed_blob_sha??rankFiles.get(entry.path)?.allowed_blob_sha??qualificationFiles.get(entry.path)?.allowed_blob_sha??semanticFiles.get(entry.path)?.allowed_blob_sha??voiceFiles.get(entry.path)?.allowed_blob_sha??recoveryFiles.get(entry.path)?.allowed_blob_sha??entry.allowed_blob_sha))
   errors.push('LANGUAGE_NEW_BLOB_DRIFT:'+entry.path);
 }
 for(const path of expectedNext.keys())if(!latestFiles.has(path))
  errors.push('LANGUAGE_MISSING_TRANSITION:'+path);
 const row=lens?.files?.[0];
 if(row?.path!=='src/core.mjs'||!row.reason)
    errors.push('SELFLENS_UNAUTHORIZED_OWNER');
 if(row?.baseline_blob_sha!==orig.get('src/core.mjs'))
    errors.push('SELFLENS_BASELINE_DRIFT');
 if(!/^[a-f0-9]{40}$/.test(row?.allowed_blob_sha??'')||
    row?.allowed_blob_sha===row?.baseline_blob_sha)
    errors.push('SELFLENS_BAD_ALLOWED_BLOB');
 if(!existsSync(join(ROOT,'src/core.mjs'))||
    row?.allowed_blob_sha!==latestFiles.get('src/core.mjs')?.previous_active_blob_sha)
    errors.push('SELFLENS_CORE_BLOB_DRIFT');
 const backlog=lens?.files?.find(x=>x.path==='src/cognitive-backlog.mjs');
 if(!backlog||backlog===row||!backlog.reason)errors.push('SELFLENS_V3_CONSUMER_MISSING');
 if(backlog?.baseline_blob_sha!==orig.get('src/cognitive-backlog.mjs'))
    errors.push('SELFLENS_V3_BASELINE_DRIFT');
 if(!/^[a-f0-9]{40}$/.test(backlog?.allowed_blob_sha??'')||
    backlog?.allowed_blob_sha===backlog?.baseline_blob_sha)
    errors.push('SELFLENS_V3_BAD_ALLOWED_BLOB');
 if(!existsSync(join(ROOT,'src/cognitive-backlog.mjs'))||
    backlog?.allowed_blob_sha!==latestFiles.get('src/cognitive-backlog.mjs')?.previous_active_blob_sha)
    errors.push('SELFLENS_V3_CONSUMER_BLOB_DRIFT');


 return [...new Set(errors)];
}
const historicalLanguageBlob=(c,path)=>c.deductive_class_source_transitions?.files.find(x=>x.path===path)?.allowed_blob_sha??c.method_effect_source_transitions?.files.find(x=>x.path===path)?.allowed_blob_sha??c.unified_governance_source_transitions?.files.find(x=>x.path===path)?.allowed_blob_sha??c.experimental_self_source_transitions?.files.find(x=>x.path===path)?.allowed_blob_sha??c.attributable_experience_source_transitions?.files.find(x=>x.path===path)?.allowed_blob_sha??c.constitutional_integrity_source_transitions?.files.find(x=>x.path===path)?.allowed_blob_sha??c.oneshell_composition_source_transitions?.files.find(x=>x.path===path)?.allowed_blob_sha??c.qualified_cognitive_value_source_transitions?.files.find(x=>x.path===path)?.allowed_blob_sha??c.oneshell_host_first_source_transitions?.files.find(x=>x.path===path)?.allowed_blob_sha??c.oneshell_recovery_source_transitions?.files.find(x=>x.path===path)?.allowed_blob_sha??c.durable_export_source_transitions?.files.find(x=>x.path===path)?.allowed_blob_sha??c.oneshell_continuity_source_transitions?.files.find(x=>x.path===path)?.allowed_blob_sha??c.oneshell_exact_handoff_source_transitions?.files.find(x=>x.path===path)?.allowed_blob_sha??c.progressive_bootstrap_source_transitions?.files.find(x=>x.path===path)?.allowed_blob_sha??c.diary_single_consent_source_transitions?.files.find(x=>x.path===path)?.allowed_blob_sha??c.host_experience_source_transitions?.files.find(x=>x.path===path)?.allowed_blob_sha??c.startup_readiness_source_transitions?.files.find(x=>x.path===path)?.allowed_blob_sha??c.unified_experience_source_transitions?.files.find(x=>x.path===path)?.allowed_blob_sha??c.bootstrap_presentation_source_transitions?.files.find(x=>x.path===path)?.allowed_blob_sha??c.runtime_consolidation_source_transitions?.files.find(x=>x.path===path)?.allowed_blob_sha??c.verified_handoff_source_transitions?.files.find(x=>x.path===path)?.allowed_blob_sha??c.roadmap_projection_source_transitions?.files.find(x=>x.path===path)?.allowed_blob_sha??c.semantic_audit_source_transitions?.files.find(x=>x.path===path)?.allowed_blob_sha??c.integrated_activation_source_transitions?.files.find(x=>x.path===path)?.allowed_blob_sha??c.settlement_source_transitions?.files.find(x=>x.path===path)?.allowed_blob_sha??c.economy_source_transitions?.files.find(x=>x.path===path)?.allowed_blob_sha??c.interdomain_qualification_source_transitions?.files.find(x=>x.path===path)?.allowed_blob_sha??c.documentation_navigation_source_transitions.files.find(x=>x.path===path)?.allowed_blob_sha??c.documentation_governance_source_transitions.files.find(x=>x.path===path)?.allowed_blob_sha??c.adaptive_reassessment_source_transitions.files.find(x=>x.path===path)?.allowed_blob_sha??c.adaptive_convergence_source_transitions.files.find(x=>x.path===path)?.allowed_blob_sha??c.adaptive_contextual_source_transitions.files.find(x=>x.path===path)?.allowed_blob_sha??c.adaptive_recurrence_source_transitions.files.find(x=>x.path===path)?.allowed_blob_sha??c.foundation_qualification_source_transitions.files.find(x=>x.path===path)?.allowed_blob_sha??c.roadmap_convergence_source_transitions.files.find(x=>x.path===path)?.allowed_blob_sha??c.cognitive_utility_source_transitions.files.find(x=>x.path===path)?.allowed_blob_sha??c.counterfactual_revision_source_transitions.files.find(x=>x.path===path)?.allowed_blob_sha??c.recurrent_reflection_source_transitions.files.find(x=>x.path===path)?.allowed_blob_sha??
 c.knowledge_triangle_source_transitions.files.find(x=>x.path===path)?.allowed_blob_sha??
 [...c.complete_cognition_source_transitions.files,...c.complete_cognition_source_transitions.historical_oracles].find(x=>x.path===path)?.allowed_blob_sha??
 [...c.dialogue_knowledge_source_transitions.files,...c.dialogue_knowledge_source_transitions.historical_oracles].find(x=>x.path===path)?.allowed_blob_sha??
 c.roadmap_alignment_source_transitions.files.find(x=>x.path===path)?.allowed_blob_sha??
 c.dialogue_composition_source_transitions.files.find(x=>x.path===path)?.allowed_blob_sha??
 c.functional_access_source_transitions.files.find(x=>x.path===path)?.allowed_blob_sha??
 c.surface_unification_source_transitions.files.find(x=>x.path===path)?.allowed_blob_sha??
 c.proposition_composition_source_transitions.files.find(x=>x.path===path)?.allowed_blob_sha??
 c.memory_ranking_source_transitions.files.find(x=>x.path===path)?.allowed_blob_sha??
 c.product_delivery_source_transitions.files.find(x=>x.path===path)?.allowed_blob_sha??
 c.cognitive_qualification_source_transitions.files.find(x=>x.path===path)?.allowed_blob_sha??
 c.semantic_generalization_source_transitions.files.find(x=>x.path===path)?.allowed_blob_sha??
 c.structured_voice_source_transitions.files.find(x=>x.path===path)?.allowed_blob_sha??
 c.transaction_recovery_source_transitions.files.find(x=>x.path===path)?.allowed_blob_sha??
 c.language_session_source_transitions.files.find(x=>x.path===path)?.allowed_blob_sha;
const currentLocal=localMethodTransition();
const currentExpected=(path,previous)=>currentLocal.has(path)&&currentLocal.get(path).previous_active_blob_sha===previous?currentLocal.get(path).allowed_blob_sha:previous;
const activeLanguageBlob=(c,path)=>currentExpected(path,historicalLanguageBlob(c,path));
const rows=()=>new Map(load().objects.map(r=>[r[0],r]));
const code=(path)=>load().decision_codes[rows().get(path)?.[2]]?.decision;

test('SIMPLIFY 01 every 315 baseline file has a unique disposition, never global approval',()=>{
 assert.deepEqual(validate(load()),[]);
 assert.equal(load().objects.filter(x=>x[3]===0).length>0,true);
});
test('CENTRAL-SELF historical consumer source transitions preserve six exact before/after blobs',()=>{
 const x=load().production_admission_source_transition;
 assert.equal(x.production_canary,'BLOCKED_EXTERNAL');
 const successors=x.files.filter(r=>r.scope==='HISTORICAL_COMPATIBILITY_CONSUMER');
 assert.equal(successors.length,6);
 const distinct=new Set(successors.map(r=>r.path));assert.equal(distinct.size,6);
 assert.deepEqual(distinct,new Set([
  'project/INSTALL_SESSION_CHAT.md','project/PROMPT.md',
  'src/session-bootstrap.mjs','test/session-handoff.test.mjs',
  'scripts/k2-cognitive-consumer-mutants.mjs',
  'scripts/k2-handoff-contract-check.mjs'
 ]));
 const falsifier=successors.find(r=>r.path==='scripts/k2-cognitive-consumer-mutants.mjs');
 assert.equal(falsifier.baseline_blob_sha,'70df2e10fa94e2a6b538a38023a9b33c72ef9b33');
 assert.equal(falsifier.allowed_blob_sha,'ce382430b845ae9b65fce20b5d39e7db0b8fcad3');
 assert.match(falsifier.reason,/K24 02.*15\/15/);
 const guidance=successors.find(r=>r.path==='scripts/k2-handoff-contract-check.mjs');
 assert.equal(guidance.baseline_blob_sha,'d45143d551f8c4e79829e70b9199e6d0f5f059c7');
 assert.equal(guidance.allowed_blob_sha,'9dc8bafd41bb876fb7e5d48004ca629f1878d86b');
 assert.match(guidance.reason,/15.*22/);
 assert.notEqual(gitBlob(readFileSync(join(ROOT,falsifier.path))),'0'.repeat(40),'FORGED_FALSIFIER_BLOB_SURVIVED');
 for(const row of successors){
  const baseline=rows().get(row.path)?.[1];
  assert.equal(row.baseline_blob_sha,baseline);
  assert.equal(gitBlob(readFileSync(join(ROOT,row.path))),activeLanguageBlob(load(),row.path)??row.allowed_blob_sha);
  assert.notEqual(row.allowed_blob_sha,row.baseline_blob_sha);
 }
 const invalid=structuredClone(x);invalid.production_canary='APPROVED';
 assert.notEqual(invalid.production_canary,'BLOCKED_EXTERNAL');
});
// Scoped historical relocations, independently anchored to the original
// 315-object baseline. Absence alone is never sufficient: retain exact bytes
// modulo the one import adaptation, and do not permit duplicate old paths.
const researchRelocations=new Map([
 ['scripts/r11-stress.mjs','archive/legacy/research/r11-stress.mjs'],
 ['scripts/v4-stress-repro.mjs','archive/legacy/research/v4-stress-repro.mjs'],
 ['contracts/m1-linear-roadmap.json','archive/legacy/contracts/m1-linear-roadmap.json'],
 ["contracts/m2-linear-roadmap.json","archive/legacy/contracts/m2-linear-roadmap.json"],
 ["contracts/mcp-r10-release-gate.json","archive/legacy/contracts/mcp-r10-release-gate.json"],
 ["contracts/mcp-release-roadmap-r10.json","archive/legacy/contracts/mcp-release-roadmap-r10.json"]
]);
function assertResearchRelocation(root,path,sha){
 const destination=researchRelocations.get(path);
 assert.ok(destination,'UNAUTHORIZED_RESEARCH_RELOCATION:'+path);
 const original=spawnSync('git',['--no-replace-objects','show','f87bae3d174cb5f6649f70ede563724bf819dcff:'+path],{cwd:ROOT});
 assert.equal(original.status,0,'RELOCATION_HISTORY:'+path);
 assert.equal(gitBlob(original.stdout),sha,'RELOCATION_ORIGINAL_BLOB:'+path);
 assert.equal(existsSync(join(root,path)),false,'RELOCATION_OLD_PATH_PRESENT:'+path);
 assert.ok(existsSync(join(root,destination)),'RELOCATION_DESTINATION_MISSING:'+destination);
 const expected=path.endsWith('.mjs')?original.stdout.toString('utf8').replace('../src/core.mjs','../../../src/core.mjs'):original.stdout;
 assert.equal(gitBlob(readFileSync(join(root,destination))),gitBlob(expected),'RELOCATION_DESTINATION_DRIFT:'+destination);
}
test('SIMPLIFY 02 physical source check: every unmodified object retains its original Git blob',()=>{
 const exceptions=[];
 const declared=declaredTransitions(load());
 for(const [path,sha] of load().objects){
  if(allowedChanged.has(path))continue;
  if(declared.has(path)){
   const row=declared.get(path),target=join(ROOT,path);
   assert.equal(sha,row.baseline_blob_sha,'PR58_OLD_SOURCE_SHA_DRIFT:'+path);
   assert.ok(existsSync(target),'PR58_CHANGED_DOCUMENT_MISSING:'+path);
   assert.equal(gitBlob(readFileSync(target)),currentExpected(path,row.allowed_blob_sha),'PR58_DECLARED_BYTES_DRIFT:'+path);
   continue;
  }
  if(researchRelocations.has(path)){
   assertResearchRelocation(ROOT,path,sha);
   continue;
  }
  const target=join(ROOT,path);
  assert.ok(existsSync(target),'UNEXPECTED_DELETION:'+path);
  const actual=gitBlob(readFileSync(target));
  if(actual!==currentExpected(path,sha))exceptions.push(path);
 }
 assert.deepEqual(exceptions,[],'UNDECLARED_ORIGINAL_BLOB_DRIFT');
});
test('SIMPLIFY 02 relocation oracle rejects lost bytes, missing destination and resurrected source',()=>{
 const temp=mkdtempSync(join(tmpdir(),'ikant-research-relocation-'));
 try{
  for(const [path,destination] of researchRelocations){
   const sha=rows().get(path)[1],target=join(temp,destination),old=join(temp,path);
   mkdirSync(dirname(target),{recursive:true});mkdirSync(dirname(old),{recursive:true});
   const expected=readFileSync(join(ROOT,destination));
   writeFileSync(target,expected);assertResearchRelocation(temp,path,sha);
   writeFileSync(target,Buffer.concat([expected,Buffer.from('\n// unauthorized')]));
   assert.throws(()=>assertResearchRelocation(temp,path,sha),/RELOCATION_DESTINATION_DRIFT/);
   rmSync(target);assert.throws(()=>assertResearchRelocation(temp,path,sha),/RELOCATION_DESTINATION_MISSING/);
   writeFileSync(target,expected);writeFileSync(old,expected);
   assert.throws(()=>assertResearchRelocation(temp,path,sha),/RELOCATION_OLD_PATH_PRESENT/);
   rmSync(old);assertResearchRelocation(temp,path,sha);
   assert.throws(()=>assertResearchRelocation(temp,path,'0'.repeat(40)),/RELOCATION_ORIGINAL_BLOB/);
  }
  assert.throws(()=>assertResearchRelocation(temp,'src/core.mjs','0'.repeat(40)),/UNAUTHORIZED_RESEARCH_RELOCATION/);
 }finally{rmSync(temp,{recursive:true,force:true});}
});
test('SIMPLIFY 02B actual temporary file mutations refute unauthorized bytes, neutral restoration survives',()=>{
 const temp=mkdtempSync(join(tmpdir(),'ikant-pr58-doc-mutation-'));
 try{
  for(const item of declaredTransitions(load()).values()){
   const original=readFileSync(join(ROOT,item.path)),target=join(temp,'source.bin');
   writeFileSync(target,original);
   assert.equal(gitBlob(readFileSync(target)),currentExpected(item.path,item.allowed_blob_sha),'DOCUMENT_SOURCE_NOT_PINNED:'+item.path);
   writeFileSync(target,Buffer.concat([original,Buffer.from('UNAUTHORIZED_CHANGE')]));
   assert.notEqual(gitBlob(readFileSync(target)),currentExpected(item.path,item.allowed_blob_sha),'SURVIVING_PHYSICAL_MUTATION:'+item.path);
   writeFileSync(target,original);
   assert.equal(gitBlob(readFileSync(target)),currentExpected(item.path,item.allowed_blob_sha),'NEUTRAL_RESTORATION_FAILED:'+item.path);
  }
 }finally{rmSync(temp,{recursive:true,force:true});}
 const forged=structuredClone(load());
 forged.pr58_verified_document_amendments.files[0].allowed_blob_sha='0'.repeat(40);
 assert.ok(validate(forged).some(x=>x.startsWith('PR58_CURRENT_BLOB_DRIFT')),'FORGED_SHA_SURVIVED');
 const removed=structuredClone(load());
 removed.pr58_verified_document_amendments.files.pop();
 assert.ok(validate(removed).includes('PR58_AMENDMENT_SCHEMA'),'MISSING_AMENDMENT_SURVIVED');
 const injected=structuredClone(load());
 injected.pr58_verified_document_amendments.files[0].path='src/core.mjs';
 assert.ok(validate(injected).includes('PR58_UNAUTHORIZED_EXCEPTION'),'UNAUTHORIZED_OWNER_SURVIVED');
});

test('SIMPLIFY 02C operator-reported staging owner files have exact immutable evidence and negative counterexamples',()=>{
 const original=load();
 assert.equal(original.operator_reported_render_staging_amendments.files.length,3);
 const falsePass=structuredClone(original);
 falsePass.operator_reported_render_staging_amendments.status='LIVE_MCP_CONNECTED';
 assert.ok(validate(falsePass).includes('STAGING_AMENDMENT_SCHEMA_OR_FALSE_APPROVAL'),'FALSE_LIVE_ATTESTATION_SURVIVED');
 const forged=structuredClone(original);
 forged.operator_reported_render_staging_amendments.files[0].allowed_blob_sha='0'.repeat(40);
 assert.ok(validate(forged).some(x=>x.startsWith('STAGING_CURRENT_BLOB_DRIFT')),'FORGED_STAGING_SHA_SURVIVED');
 const unauthorized=structuredClone(original);
 unauthorized.operator_reported_render_staging_amendments.files[0].path='src/core.mjs';
 assert.ok(validate(unauthorized).includes('STAGING_UNAUTHORIZED_EXCEPTION'),'UNAUTHORIZED_SOURCE_PROMOTION_SURVIVED');
 const removed=structuredClone(original);
 removed.operator_reported_render_staging_amendments.files.pop();
 assert.ok(validate(removed).includes('STAGING_AMENDMENT_SCHEMA_OR_FALSE_APPROVAL'),'MISSING_STAGING_OWNER_SURVIVED');
});

test('SIMPLIFY 02D pure core science amendment preserves immutable old/new SHA and falsifies fake authority',()=>{
 const original=load();
 const row=original.scientific_self_lens_amendments.files[0];
 const v3=original.scientific_self_lens_amendments.files[1];
 assert.equal(v3.path,'src/cognitive-backlog.mjs');
 assert.equal(v3.baseline_blob_sha,'59f28900a594336979bb104b1faad8d34230c9da');
 assert.equal(gitBlob(readFileSync(join(ROOT,v3.path))),activeLanguageBlob(original,v3.path));
 assert.equal(row.previous_allowed_blob_sha,'8cb21c176d4e8d2c349b0b9b5ccf5a9196167faa');
 assert.equal(v3.previous_allowed_blob_sha,'8b0e3d54159865bf8e1899c6f3a64305c625c083');
 assert.equal(original.production_admission_source_transition.production_canary,'BLOCKED_EXTERNAL');
 assert.ok(readFileSync(join(ROOT,v3.path),'utf8').includes("'src/core.mjs':'"+activeLanguageBlob(original,'src/core.mjs')+"'"),'CURRENT_V3_CORE_SOURCE_PIN_NOT_REPAIRED');
 assert.equal(row.path,'src/core.mjs');
 assert.equal(row.baseline_blob_sha,'5d9c39fc64a8e68df87a972f8c1b698bc98043d3');
 assert.equal(gitBlob(readFileSync(join(ROOT,row.path))),activeLanguageBlob(original,row.path));
 const forged=structuredClone(original);
 forged.scientific_self_lens_amendments.files[0].allowed_blob_sha='0'.repeat(40);
 assert.ok(validate(forged).includes('SELFLENS_CORE_BLOB_DRIFT'),'FORGED_CORE_OID_SURVIVED');
 const wrongConsumer=structuredClone(original);
 wrongConsumer.scientific_self_lens_amendments.files[1].allowed_blob_sha='0'.repeat(40);
 assert.ok(validate(wrongConsumer).includes('SELFLENS_V3_CONSUMER_BLOB_DRIFT'),'FORGED_V3_CONSUMER_SURVIVED');
 const authority=structuredClone(original);
 authority.scientific_self_lens_amendments.status='ACCEPTED_DECISION_GATE';
 assert.ok(validate(authority).includes('SELFLENS_AMENDMENT_SCHEMA'),'PROMOTED_CORE_AUTHORITY_SURVIVED');
 const owner=structuredClone(original);
 owner.scientific_self_lens_amendments.files[0].path='src/store.mjs';
 assert.ok(validate(owner).includes('SELFLENS_UNAUTHORIZED_OWNER'),'SECOND_WRITER_OWNER_SURVIVED');
 const external=structuredClone(original);
 external.scientific_self_lens_amendments.independent_benefit='PASS_GLOBAL';
 assert.ok(validate(external).includes('SELFLENS_AMENDMENT_SCHEMA'),'FALSE_GLOBAL_BENEFIT_SURVIVED');
});

test('Recent source transitions are exact, reversible and cannot promote release',()=>{
 const original=load();
 const items=original.language_session_source_transitions.files;
 assert.equal(items.length,7);
 for(const row of items){
  assert.match(row.previous_active_blob_sha,/^[a-f0-9]{40}$/);
  assert.notEqual(row.previous_active_blob_sha,row.allowed_blob_sha);
  assert.equal(gitBlob(readFileSync(join(ROOT,row.path))),activeLanguageBlob(original,row.path));
 }
 const fake=structuredClone(original);
 fake.language_session_source_transitions.files[0].allowed_blob_sha='0'.repeat(40);
 assert.ok(validate(fake).some(x=>x.startsWith('LANGUAGE_NEW_BLOB_DRIFT')));
 const missing=structuredClone(original);
 missing.language_session_source_transitions.files.pop();
 assert.ok(validate(missing).includes('LANGUAGE_TRANSITION_SCHEMA'));
 const forgedTest=structuredClone(original);
 forgedTest.language_session_source_transitions.files.find(x=>x.path==='test/falsify.mjs').allowed_blob_sha='0'.repeat(40);
 assert.ok(validate(forgedTest).includes('LANGUAGE_NEW_BLOB_DRIFT:test/falsify.mjs'));
 const unknownOwner=structuredClone(original);
 unknownOwner.language_session_source_transitions.files.at(-1).path='src/store.mjs';
 assert.ok(validate(unknownOwner).includes('LANGUAGE_UNAUTHORIZED_TRANSITION'));
 const approval=structuredClone(original);
 approval.language_session_source_transitions.external_release='AUTHORIZED';
 assert.ok(validate(approval).includes('LANGUAGE_TRANSITION_SCHEMA'));
});

test('Transaction recovery source successors preserve historical language evidence and reject forged authority',()=>{
 const original=load();
 assert.deepEqual(validate(original),[]);
 const forged=structuredClone(original);forged.transaction_recovery_source_transitions.files[0].allowed_blob_sha='0'.repeat(40);
 assert.ok(validate(forged).includes('RECOVERY_NEW_BLOB_DRIFT:src/store.mjs'));
 const missing=structuredClone(original);missing.transaction_recovery_source_transitions.files.pop();
 assert.ok(validate(missing).includes('RECOVERY_TRANSITION_SCHEMA'));
 const bad=structuredClone(original);bad.transaction_recovery_source_transitions.files[1].previous_active_blob_sha='0'.repeat(40);
 assert.ok(validate(bad).includes('RECOVERY_OLD_BLOB_DRIFT:src/session-chat.mjs'));
 const authority=structuredClone(original);authority.transaction_recovery_source_transitions.external_release='AUTHORIZED';
 assert.ok(validate(authority).includes('RECOVERY_TRANSITION_SCHEMA'));
});
test('Structured voice successors preserve historical blobs and reject forged transitions',()=>{
 const original=load();
 assert.deepEqual(validate(original),[]);
 const forged=structuredClone(original);
 forged.structured_voice_source_transitions.files.find(x=>x.path==='src/core.mjs').allowed_blob_sha='0'.repeat(40);
 assert.ok(validate(forged).includes('VOICE_NEW_BLOB_DRIFT:src/core.mjs'));
 const missing=structuredClone(original);missing.structured_voice_source_transitions.files.pop();
 assert.ok(validate(missing).includes('VOICE_TRANSITION_SCHEMA'));
 const bad=structuredClone(original);bad.structured_voice_source_transitions.files.find(x=>x.path==='project/PROMPT.md').previous_active_blob_sha='0'.repeat(40);
 assert.ok(validate(bad).includes('VOICE_OLD_BLOB_DRIFT:project/PROMPT.md'));
 const authority=structuredClone(original);authority.structured_voice_source_transitions.external_release='AUTHORIZED';
 assert.ok(validate(authority).includes('VOICE_TRANSITION_SCHEMA'));
});
test('Semantic successors reject false lineage and authority',()=>{
 const original=load();assert.deepEqual(validate(original),[]);
 const forged=structuredClone(original);forged.semantic_generalization_source_transitions.files[0].allowed_blob_sha='0'.repeat(40);
 assert.ok(validate(forged).includes('SEMANTIC_NEW_BLOB_DRIFT:src/core.mjs'));
 const missing=structuredClone(original);missing.semantic_generalization_source_transitions.files.pop();assert.ok(validate(missing).includes('SEMANTIC_TRANSITION_SCHEMA'));
 const authority=structuredClone(original);authority.semantic_generalization_source_transitions.external_release='AUTHORIZED';assert.ok(validate(authority).includes('SEMANTIC_TRANSITION_SCHEMA'));
});
test('Qualification successors reject forged lineage and authority',()=>{
 const original=load();assert.deepEqual(validate(original),[]);
 const forged=structuredClone(original);forged.cognitive_qualification_source_transitions.files[0].allowed_blob_sha='0'.repeat(40);
 assert.ok(validate(forged).includes('QUALIFICATION_NEW_BLOB_DRIFT:src/core.mjs'));
 const missing=structuredClone(original);missing.cognitive_qualification_source_transitions.files.pop();assert.ok(validate(missing).includes('QUALIFICATION_TRANSITION_SCHEMA'));
 const authority=structuredClone(original);authority.cognitive_qualification_source_transitions.external_release='AUTHORIZED';assert.ok(validate(authority).includes('QUALIFICATION_TRANSITION_SCHEMA'));
});
test('Delivery successors reject forged provenance and release authority',()=>{
 const original=load();assert.deepEqual(validate(original),[]);
 const forged=structuredClone(original);forged.product_delivery_source_transitions.files[0].allowed_blob_sha='0'.repeat(40);
 assert.ok(validate(forged).includes('DELIVERY_NEW_BLOB_DRIFT:.github/workflows/k1-provenance.yml'));
 const missing=structuredClone(original);missing.product_delivery_source_transitions.files.pop();assert.ok(validate(missing).includes('DELIVERY_TRANSITION_SCHEMA'));
 const authority=structuredClone(original);authority.product_delivery_source_transitions.external_release='AUTHORIZED';assert.ok(validate(authority).includes('DELIVERY_TRANSITION_SCHEMA'));
});
test('SIMPLIFY 03 five archival documents preserve original Git evidence and compatibility URLs',()=>{
 const reg=read('docs/DOCUMENTATION_REGISTER.md');
 for(const name of archived){
  const source='docs/'+name,archive='archive/legacy/docs/'+name;
  assert.equal(code(source),'ARCHIVED_WITH_COMPATIBILITY_URL');
  assert.equal(existsSync(join(ROOT,archive)),false,'ARCHIVE_STILL_ACTIVE:'+source);
  const epoch='f87bae3d174cb5f6649f70ede563724bf819dcff';
  const body=auditGit('show',epoch+':'+source);
  assert.equal(gitBlob(body),rows().get(source)[1],'ARCHIVE_LOST_ORIGINAL_BYTES:'+source);
  assert.ok(read(source).includes(`](https://github.com/Luke883i/iKant-EDU/blob/${epoch}/${source})`),'COMPATIBILITY_LINK_MISSING:'+source);
  assert.ok(read(source).includes(`git show ${epoch}:${source}`),'OFFLINE_RECOVERY_MISSING:'+source);
  assert.ok(read(source).includes(rows().get(source)[1]),'ORIGINAL_GIT_SHA_MISSING:'+source);
  assert.equal(reg.split(`[${archive}]`).length,1,'INACTIVE_ARCHIVE_IN_CURRENT_REGISTER:'+name);
 }
 for(const path of ['docs/MCP_RELEASE_READINESS.md','docs/MCP_R10_RELEASE_GATE.md','docs/PR3_SESSION_CHAT_LOCAL_VISUAL.md']){
  assert.equal(code(path),'DEFER_ARCHIVE_ACTIVE_SCRIPT_OR_TEST');
  const epoch='1ece6d3147c53e83e62b5e3df3d4cb603597f0b6', original=rows().get(path)[1];
  assert.equal(gitBlob(auditGit('show',epoch+':'+path)),original,'HISTORICAL_DOSSIER_DRIFT:'+path);
  assert.equal(gitBlob(read(path)),currentExpected(path,original));
  assert.ok(read(path).includes(`](https://github.com/Luke883i/iKant-EDU/blob/${epoch}/${path})`));
  assert.ok(read(path).includes(`git show ${epoch}:${path}`)&&read(path).includes(original));
 }
});
test('SIMPLIFY 04 source and test migrations use real business paths and preserve original test bytes',()=>{
 for(const [oldName,newName] of Object.entries(business)){
  const old='scripts/'+oldName,newPath='scripts/'+newName;
  assert.equal(code(old),'BUSINESS_CANONICAL_LEGACY_CLI');
  assert.equal(gitBlob(read(newPath)),rows().get(old)[1],'BUSINESS_IMPLEMENTATION_CHANGED:'+old);
  assert.ok(read(old).includes(`export * from './${newName}'`),'LEGACY_ESM_IMPORT_LOST:'+old);
 }
 for(const [old,newPath] of Object.entries(native)){
  assert.equal(code(old),'BUSINESS_RENAME_BYTE_IDENTICAL');
  assert.ok(!existsSync(join(ROOT,old)),'OLD_TEST_NOT_RENAMED:'+old);
  assert.equal(gitBlob(read(newPath)),rows().get(old)[1],'NATIVE_TEST_ORACLE_CHANGED:'+old);
 }
});
test('SIMPLIFY 05 business and legacy CLI output/exit are identical for all four independent domains',{timeout:30000},()=>{
 for(const [oldName,newName] of Object.entries(business)){
  const run=name=>spawnSync(process.execPath,[join(ROOT,'scripts',name)],{cwd:ROOT,encoding:'utf8',timeout:12000});
  const old=run(oldName),now=run(newName);
  assert.equal(old.error,undefined,'LEGACY_CLI_ERROR:'+oldName);
  assert.equal(now.error,undefined,'BUSINESS_CLI_ERROR:'+newName);
  assert.equal(now.status,old.status,'CLI_EXIT_MISMATCH:'+newName);
  assert.equal(now.stdout,old.stdout,'CLI_OUTPUT_MISMATCH:'+newName);
  assert.equal(now.stderr,old.stderr,'CLI_ERRORS_MISMATCH:'+newName);
 }
});
test('SIMPLIFY 06 workflow signer and cognitive product boundaries remain byte-identical except exact audited research core',()=>{
 const scientific=declaredTransitions(load(),false);
 for(const [path,sha] of load().objects){
  if(path.startsWith('src/')||path==='ontology.json'||path.startsWith('.github/workflows/')&&path!=='.github/workflows/ci.yml'){
   if(scientific.has(path)){
     const x=scientific.get(path);
     assert.equal(sha,x.baseline_blob_sha,'RESEARCH_SOURCE_ORIGINAL_SHA_DRIFT:'+path);
     assert.equal(gitBlob(readFileSync(join(ROOT,path))),currentExpected(path,x.allowed_blob_sha),'RESEARCH_SOURCE_UNAUTHORIZED_BYTES:'+path);
   }else{
     assert.equal(gitBlob(readFileSync(join(ROOT,path))),sha,'CRITICAL_SOURCE_MODIFIED:'+path);
   }
  }
 }
 const workflow=read('.github/workflows/ci.yml');
 const older=['k2-lineage-check','k2-precommit-check','k2-cognitive-delta-check','k2-cognitive-consumer-check'];
 for(const x of older)assert.ok(!workflow.includes(`node scripts/${x}.mjs`),'STALE_CI_ENTRYPOINT:'+x);
 for(const x of Object.values(business))assert.ok(workflow.includes('scripts/'+x),'MISSING_BUSINESS_CI_CHECK:'+x);
 assert.ok(read('.github/workflows/k1-provenance.yml').includes('Build Integrity and Provenance'));
});
test('SIMPLIFY 07 current human entrypoints disclose Gold compatibility and hierarchy',()=>{
 const docs=read('docs/COGNITIVE_RESPONSIBILITIES.md'),readme=read('README.md');
 const register=read('docs/DOCUMENTATION_REGISTER.md');
 assert.ok(docs.includes('17 functional responsibilities'));
 for(const name of ['goldId','GOLD_IDS','ontology.json','not a recommended naming scheme'])assert.ok(docs.includes(name));
 assert.ok(readme.includes('docs/COGNITIVE_RESPONSIBILITIES.md'));
 for(const p of ['docs/COGNITIVE_RESPONSIBILITIES.md','docs/REPOSITORY_SIMPLIFICATION.md'])
  assert.equal(register.split('['+p+']').length,2,'DOC_REGISTRY_ENTRY_MISSING:'+p);
});
test('SIMPLIFY 08 negative: a missing, duplicated or unauthorized source row is rejected',()=>{
 const a=load();a.objects.pop();assert.ok(validate(a).includes('MISSING_OBJECT'));
 const b=load();b.objects[0]=[...b.objects[1]];assert.ok(validate(b).includes('DUPLICATE_OBJECT_PATH'));
 const c=load();c.objects[0][1]='a'.repeat(39);assert.ok(validate(c).includes('BAD_SOURCE_EVIDENCE'));
 const d=load();d.objects[0][2]='UNAUTHORIZED';assert.ok(validate(d).includes('UNKNOWN_DECISION_CODE'));
 const e=load();e.status='PASS_GLOBAL';assert.ok(validate(e).includes('CENSUS_FALSE_SCHEMA_OR_APPROVAL'));
});
test('SIMPLIFY 09 negative: the source cannot remove a required AND dependency',()=>{
 const a=load();a.global_and.pop();assert.ok(validate(a).includes('AND_DOD_LEAF_LOSS'));
 const b=load();b.no_global_acceptance_without=[];assert.ok(validate(b).includes('AND_DOD_LEAF_LOSS'));
});


test('SIMPLIFY 10 counted reduction of active historical dossiers is real, not a Git-file reduction',()=>{
 const original=[2723,2517,5766,5092,6990].reduce((a,b)=>a+b,0);
 const active=archived.reduce((n,name)=>n+Buffer.byteLength(read('docs/'+name)),0);
 const archiveBytes=archived.reduce((n,name)=>n+Buffer.byteLength(auditGit('show','f87bae3d174cb5f6649f70ede563724bf819dcff:docs/'+name)),0);
 assert.equal(original,23088);
 assert.ok(active<=3000,'ACTIVE_COMPATIBILITY_SURFACE_NOT_REDUCED');
 assert.ok(archiveBytes>=23000,'ARCHIVE_EVIDENCE_WAS_REMOVED');
 assert.ok(original-active>=20000,'HISTORICAL_NAVIGATION_NOT_SIMPLIFIED');
});

test('SIMPLIFY 11 exact CI and specialist docs use business source checks',()=>{
 const ci=read('.github/workflows/ci.yml');
 for(const name of Object.values(business))
  assert.ok(ci.includes('node scripts/'+name),'CI_BUSINESS_ENTRYPOINT_MISSING:'+name);
 assert.ok(read('docs/K2_PRECOMMIT_ASSURANCE.md').includes('scripts/forecast-commitment-check.mjs'));
 assert.ok(read('docs/K2_COGNITIVE_CONSUMER_ASSURANCE.md').includes('scripts/revision-impact-on-decisions-check.mjs'));
});

test('Ranking successors reject forged source and release authority',()=>{
 const original=load();assert.deepEqual(validate(original),[]);
 const forged=structuredClone(original);forged.memory_ranking_source_transitions.files[0].allowed_blob_sha='0'.repeat(40);
 assert.ok(validate(forged).includes('RANKING_NEW_BLOB_DRIFT:src/core.mjs'));
 const missing=structuredClone(original);missing.memory_ranking_source_transitions.files.pop();assert.ok(validate(missing).includes('RANKING_TRANSITION_SCHEMA'));
 const authority=structuredClone(original);authority.memory_ranking_source_transitions.external_release='AUTHORIZED';assert.ok(validate(authority).includes('RANKING_TRANSITION_SCHEMA'));
});

test('Composition successors reject forged blobs and release authority',()=>{
 const original=load();assert.deepEqual(validate(original),[]);
 const forged=structuredClone(original);forged.proposition_composition_source_transitions.files[0].allowed_blob_sha='0'.repeat(40);
 assert.ok(validate(forged).includes('COMPOSITION_NEW_BLOB_DRIFT:src/faculties.mjs'));
 const missing=structuredClone(original);missing.proposition_composition_source_transitions.files.pop();assert.ok(validate(missing).includes('COMPOSITION_TRANSITION_SCHEMA'));
 const authority=structuredClone(original);authority.proposition_composition_source_transitions.external_release='AUTHORIZED';assert.ok(validate(authority).includes('COMPOSITION_TRANSITION_SCHEMA'));
});

test('Surface successors reject forged bytes and external promotion',()=>{const c=load();assert.deepEqual(validate(c),[]);const forged=structuredClone(c);forged.surface_unification_source_transitions.files[0].allowed_blob_sha='0'.repeat(40);assert.ok(validate(forged).includes('SURFACE_NEW_BLOB_DRIFT:src/server.mjs'));const authority=structuredClone(c);authority.surface_unification_source_transitions.external_release='AUTHORIZED';assert.ok(validate(authority).includes('SURFACE_TRANSITION_SCHEMA'));});

test('Access successors reject forged bytes, lost oracle and external promotion',()=>{const c=load();assert.deepEqual(validate(c),[]);const forged=structuredClone(c);forged.functional_access_source_transitions.files[0].allowed_blob_sha='0'.repeat(40);assert.ok(validate(forged).includes('ACCESS_NEW_BLOB_DRIFT:src/session-chat.mjs'));const authority=structuredClone(c);authority.functional_access_source_transitions.external_release='AUTHORIZED';assert.ok(validate(authority).includes('ACCESS_TRANSITION_SCHEMA'));const missing=structuredClone(c);missing.functional_access_source_transitions.historical_oracles.pop();assert.ok(validate(missing).includes('ACCESS_TRANSITION_SCHEMA'));});

test('Dialogue adoption exact source successor rejects forged blobs and promotion',()=>{const c=load();assert.deepEqual(validate(c),[]);const fake=structuredClone(c);fake.dialogue_composition_source_transitions.files[0].allowed_blob_sha='0'.repeat(40);assert.ok(validate(fake).includes('ADOPTION_SOURCE_DRIFT:src/core.mjs'));const authority=structuredClone(c);authority.dialogue_composition_source_transitions.external_release='AUTHORIZED';assert.ok(validate(authority).includes('ADOPTION_TRANSITION_SCHEMA'));});

test('Roadmap governance successors retain exact historical and current blobs without external promotion',()=>{const c=load();assert.deepEqual(validate(c),[]);const fake=structuredClone(c);fake.roadmap_alignment_source_transitions.files[0].allowed_blob_sha='0'.repeat(40);assert.ok(validate(fake).includes('ROADMAP_SOURCE_DRIFT:contracts/canonical-roadmap.json'));const authority=structuredClone(c);authority.roadmap_alignment_source_transitions.external_release='AUTHORIZED';assert.ok(validate(authority).includes('ROADMAP_TRANSITION_SCHEMA'));const lost=structuredClone(c);lost.roadmap_alignment_source_transitions.files.pop();assert.ok(validate(lost).includes('ROADMAP_TRANSITION_MISSING:project/PROMPT.md'));});

test('Dialogue knowledge successors keep historical pins and reject false authority',()=>{const c=load();assert.deepEqual(validate(c),[]);const fake=structuredClone(c);fake.dialogue_knowledge_source_transitions.files[0].allowed_blob_sha='0'.repeat(40);assert.ok(validate(fake).includes('KNOWLEDGE_SOURCE_DRIFT:src/core.mjs'));const authority=structuredClone(c);authority.dialogue_knowledge_source_transitions.external_release='AUTHORIZED';assert.ok(validate(authority).includes('KNOWLEDGE_TRANSITION_SCHEMA'));});

test('Access historical oracle chain retains both intermediate and current identities',()=>{
 const c=load(),path='contracts/surface-unification.json';assert.deepEqual(validate(c),[]);
 const historic=structuredClone(c);historic.functional_access_source_transitions.historical_oracles.find(x=>x.path===path).allowed_blob_sha='0'.repeat(40);assert.ok(validate(historic).includes('ACCESS_ORACLE_DRIFT:'+path));
 const intermediate=structuredClone(c);intermediate.dialogue_composition_source_transitions.historical_oracles.find(x=>x.path===path).allowed_blob_sha='0'.repeat(40);assert.ok(validate(intermediate).includes('ADOPTION_SOURCE_DRIFT:'+path));assert.ok(validate(intermediate).includes('KNOWLEDGE_SOURCE_DRIFT:'+path));
 const current=structuredClone(c);current.dialogue_knowledge_source_transitions.historical_oracles.find(x=>x.path===path).allowed_blob_sha='0'.repeat(40);assert.ok(validate(current).includes('KNOWLEDGE_SOURCE_DRIFT:'+path));assert.ok(validate(current).includes('ACCESS_ORACLE_DRIFT:'+path));
});

test('Complete cognition source successors preserve historical identity and refuse forged authority',()=>{const c=load();assert.deepEqual(validate(c),[]);const fake=structuredClone(c);fake.complete_cognition_source_transitions.files[0].allowed_blob_sha='0'.repeat(40);assert.ok(validate(fake).includes('COMPLETE_COGNITION_SOURCE_DRIFT:src/core.mjs'));const authority=structuredClone(c);authority.complete_cognition_source_transitions.external_release='AUTHORIZED';assert.ok(validate(authority).includes('COMPLETE_COGNITION_TRANSITION_SCHEMA'));const prior=structuredClone(c);prior.dialogue_knowledge_source_transitions.files[0].allowed_blob_sha='0'.repeat(40);assert.ok(validate(prior).includes('COMPLETE_COGNITION_SOURCE_DRIFT:src/core.mjs'));});

test('Knowledge triangle exact source successors retain old pins and reject missing, forged or promoted source',()=>{const c=load();assert.deepEqual(validate(c),[]);const fake=structuredClone(c);fake.knowledge_triangle_source_transitions.files[0].allowed_blob_sha='0'.repeat(40);assert.ok(validate(fake).includes('TRIANGLE_SOURCE_DRIFT:src/core.mjs'));const authority=structuredClone(c);authority.knowledge_triangle_source_transitions.external_release='AUTHORIZED';assert.ok(validate(authority).includes('TRIANGLE_TRANSITION_SCHEMA'));const missing=structuredClone(c);missing.knowledge_triangle_source_transitions.files.pop();assert.ok(validate(missing).includes('TRIANGLE_TRANSITION_SCHEMA'));});

test('Recurrent reflection exact source successors retain historical pins and reject forgery',()=>{const c=load();assert.deepEqual(validate(c),[]);const fake=structuredClone(c);fake.recurrent_reflection_source_transitions.files[0].allowed_blob_sha='0'.repeat(40);assert.ok(validate(fake).includes('RECURRENT_SOURCE_DRIFT:src/core.mjs'));const authority=structuredClone(c);authority.recurrent_reflection_source_transitions.external_release='AUTHORIZED';assert.ok(validate(authority).includes('RECURRENT_TRANSITION_SCHEMA'));const missing=structuredClone(c);missing.recurrent_reflection_source_transitions.files.pop();assert.ok(validate(missing).includes('RECURRENT_TRANSITION_SCHEMA'));});

test('Counterfactual revision exact source successors retain historical pins and reject forgery',()=>{const c=load();assert.deepEqual(validate(c),[]);const fake=structuredClone(c);fake.counterfactual_revision_source_transitions.files[0].allowed_blob_sha='0'.repeat(40);assert.ok(validate(fake).includes('REVISION_SOURCE_DRIFT:src/core.mjs'));const authority=structuredClone(c);authority.counterfactual_revision_source_transitions.external_release='AUTHORIZED';assert.ok(validate(authority).includes('REVISION_TRANSITION_SCHEMA'));const missing=structuredClone(c);missing.counterfactual_revision_source_transitions.files.pop();assert.ok(validate(missing).includes('REVISION_TRANSITION_SCHEMA'));});

test('Cognitive utility exact source successors retain prior pins and reject forgery',()=>{const c=load();assert.deepEqual(validate(c),[]);const fake=structuredClone(c);fake.cognitive_utility_source_transitions.files[0].allowed_blob_sha='0'.repeat(40);assert.ok(validate(fake).includes('UTILITY_SOURCE_DRIFT:src/core.mjs'));const authority=structuredClone(c);authority.cognitive_utility_source_transitions.external_release='AUTHORIZED';assert.ok(validate(authority).includes('UTILITY_TRANSITION_SCHEMA'));const missing=structuredClone(c);missing.cognitive_utility_source_transitions.files.pop();assert.ok(validate(missing).includes('UTILITY_TRANSITION_SCHEMA'));});

test('Convergence governance exact successor refuses forged source and authority',()=>{const c=load();assert.deepEqual(validate(c),[]);const fake=structuredClone(c);fake.roadmap_convergence_source_transitions.files[0].allowed_blob_sha='0'.repeat(40);assert.ok(validate(fake).includes('CONVERGENCE_SOURCE_DRIFT:contracts/canonical-roadmap.json'));const grant=structuredClone(c);grant.roadmap_convergence_source_transitions.external_release='AUTHORIZED';assert.ok(validate(grant).includes('CONVERGENCE_TRANSITION_SCHEMA'));});

// Historical qualification is evidence about its source epoch, not a ban on exact successors.
function verifyNavigationHistoricalPin(c,path,sha){
 const transition=c.documentation_navigation_source_transitions;
 const row=transition.files.find(x=>x.path===path);
 if(!row){const epoch=[c.integrated_activation_source_transitions,c.economy_source_transitions,c.runtime_consolidation_source_transitions,c.bootstrap_presentation_source_transitions,c.unified_experience_source_transitions,c.startup_readiness_source_transitions,c.host_experience_source_transitions,c.diary_single_consent_source_transitions,c.progressive_bootstrap_source_transitions,c.oneshell_exact_handoff_source_transitions,c.oneshell_continuity_source_transitions,c.durable_export_source_transitions,c.oneshell_recovery_source_transitions,c.oneshell_host_first_source_transitions,c.qualified_cognitive_value_source_transitions,c.oneshell_composition_source_transitions,c.constitutional_integrity_source_transitions,c.attributable_experience_source_transitions,c.experimental_self_source_transitions,c.unified_governance_source_transitions,c.method_effect_source_transitions,c.deductive_class_source_transitions].find(t=>t.files.some(x=>x.path===path&&x.previous_active_blob_sha===sha));const successor=epoch?.files.find(x=>x.path===path&&x.previous_active_blob_sha===sha);if(successor){const historical=spawnSync('git',['show',epoch.source_base_sha+':'+path],{cwd:ROOT});assert.equal(historical.status,0,path);assert.equal(gitBlob(historical.stdout),sha,path);assert.equal(gitBlob(readFileSync(join(ROOT,path))),activeLanguageBlob(c,path)??successor.allowed_blob_sha,path);}else assert.equal(gitBlob(readFileSync(join(ROOT,path))),sha,path);return;}
 assert.equal(row.previous_active_blob_sha,sha,'HISTORICAL_NAVIGATION_PIN:'+path);
 const original=spawnSync('git',['show',transition.source_base_sha+':'+path],{cwd:ROOT});
 assert.equal(original.status,0,path);assert.equal(gitBlob(original.stdout),sha,path);
 assert.equal(gitBlob(readFileSync(join(ROOT,path))),activeLanguageBlob(c,path)??row.allowed_blob_sha,'CURRENT_NAVIGATION_PIN:'+path);
}
test('Foundations qualification source, dependency closure and scoped route remain bound',()=>{
 const c=load();assert.deepEqual(validate(c),[]);
 const fake=structuredClone(c);fake.foundation_qualification_source_transitions.files[0].allowed_blob_sha='0'.repeat(40);assert.ok(validate(fake).includes('FOUNDATIONS_SOURCE_DRIFT:contracts/canonical-roadmap.json'));
 const grant=structuredClone(c);grant.foundation_qualification_source_transitions.external_release='AUTHORIZED';assert.ok(validate(grant).includes('FOUNDATIONS_TRANSITION_SCHEMA'));
 const p=JSON.parse(read('contracts/cognitive-foundations-qualification.json'));
 assert.equal(gitBlob(readFileSync(join(ROOT,'contracts/cognitive-foundations-qualification.json'))),'c0fabb7b217b4ef7cb63ffbbe321e7a6a9d29816');
 assert.equal(p.logic,'SOURCE AND TARGET_RUNTIME AND EXTERNAL');assert.equal(p.authority,0);assert.equal(p.global_acceptance,false);assert.equal(p.external,'BLOCKED_EXTERNAL');
 for(const [path,sha] of Object.entries(p.blobs))verifyNavigationHistoricalPin(c,path,sha);
 const seen=new Set();for(const x of p.leaves){assert.ok(!seen.has(x.id)&&x.needs.every(y=>seen.has(y)),x.id);seen.add(x.id);}
 assert.equal(seen.size,17);assert.equal(p.leaves.find(x=>x.id==='E1').status,'BLOCKED_EXTERNAL');
 const historical=spawnSync('git',['show','ebf5b0fe99270e873356df3310a778c4c22dc2a8:contracts/canonical-roadmap.json'],{cwd:ROOT});assert.equal(historical.status,0);assert.equal(gitBlob(historical.stdout),'c699d7dcb26ed6de8e04091faf847d8676852334');
 const route=JSON.parse(historical.stdout.toString('utf8')).roadmap_alignment.convergence;
 for(const id of ['DIALOGUE_ABSTRACTION','COGNITIVE_CONTINUITY','EPISTEMIC_REVISION','COGNITIVE_UTILITY']){assert.equal(route.route.find(x=>x.id===id).status,'PASS_SCOPED');assert.ok(p.phase_leaves[id].includes('G1')&&p.phase_leaves[id].every(x=>seen.has(x)));}
 assert.equal(route.next,'ADAPTIVE_SELECTION');assert.equal(route.global_first_open,'K1.REVIEW');
 assert.equal(p.local_evidence.reference_agreement,76);assert.equal(p.local_evidence.direct_lookup_gains,32);assert.equal(p.local_evidence.direct_lookup_losses,0);assert.equal(p.local_evidence.final_native_ci,'PENDING');
});

test('Adaptive recurrence roadmap successor preserves exact prior qualification and external gate',()=>{
 const c=load();assert.deepEqual(validate(c),[]);
 const fake=structuredClone(c);fake.adaptive_recurrence_source_transitions.files[0].allowed_blob_sha='0'.repeat(40);assert.ok(validate(fake).includes('ADAPTIVE_RECURRENCE_SOURCE_DRIFT:contracts/canonical-roadmap.json'));
 const grant=structuredClone(c);grant.adaptive_recurrence_source_transitions.external_release='AUTHORIZED';assert.ok(validate(grant).includes('ADAPTIVE_RECURRENCE_TRANSITION_SCHEMA'));
 const historical=spawnSync('git',['show','652dcc46b93a0644c301ed7dac63c0489126651e:contracts/canonical-roadmap.json'],{cwd:ROOT});assert.equal(historical.status,0);assert.equal(gitBlob(historical.stdout),'f6c646e33467493fbc22adb0265a0eec65947360');
 const route=JSON.parse(historical.stdout.toString('utf8')).roadmap_alignment.convergence;
 for(const id of ['DIALOGUE_ABSTRACTION','COGNITIVE_CONTINUITY','EPISTEMIC_REVISION','COGNITIVE_UTILITY','ADAPTIVE_HYPOTHESES','ADAPTIVE_MEASUREMENT','ADAPTIVE_STRATEGY_IMPROVEMENT','ADAPTIVE_SELECTION'])assert.equal(route.route.find(x=>x.id===id).status,'PASS_SCOPED');
 assert.equal(route.next,'ADAPTIVE_RECURRENCE');assert.equal(route.route.find(x=>x.id==='ADAPTIVE_RECURRENCE').status,'PROPOSED');assert.equal(route.global_first_open,'K1.REVIEW');
 const p=JSON.parse(read('contracts/adaptive-recurrent-learning.json'));
 assert.equal(gitBlob(readFileSync(join(ROOT,'contracts/adaptive-recurrent-learning.json'))),'0446147f6c397ae9303612f50aaa10771ff60c6e');
 assert.equal(p.logic,'SOURCE AND TARGET_RUNTIME AND EXTERNAL');assert.equal(p.authority,0);assert.equal(p.external,'BLOCKED_EXTERNAL');
 for(const [path,sha] of Object.entries(p.blobs)){if(['scripts/adaptive-recurrent-learning.mjs','test/adaptive-recurrent-learning.test.mjs'].includes(path)){const original=spawnSync('git',['show','652dcc46b93a0644c301ed7dac63c0489126651e:'+path],{cwd:ROOT});assert.equal(original.status,0,path);assert.equal(gitBlob(original.stdout),sha,path);}else verifyNavigationHistoricalPin(c,path,sha);}

 const seen=new Set();for(const x of p.leaves){assert.ok(!seen.has(x.id)&&x.needs.every(y=>seen.has(y)),x.id);seen.add(x.id);}
 assert.equal(seen.size,14);assert.equal(p.leaves.find(x=>x.id==='D14').status,'BLOCKED_EXTERNAL');
});

test('Contextual learning successor binds historical epochs and refuses premature convergence',()=>{
 const c=load();assert.deepEqual(validate(c),[]);
 const fake=structuredClone(c);fake.adaptive_contextual_source_transitions.files[0].allowed_blob_sha='0'.repeat(40);assert.ok(validate(fake).includes('ADAPTIVE_CONTEXTUAL_SOURCE_DRIFT:contracts/canonical-roadmap.json'));
 const grant=structuredClone(c);grant.adaptive_contextual_source_transitions.external_release='AUTHORIZED';assert.ok(validate(grant).includes('ADAPTIVE_CONTEXTUAL_TRANSITION_SCHEMA'));
 const p=JSON.parse(read('contracts/adaptive-contextual-learning.json'));assert.equal(gitBlob(readFileSync(join(ROOT,'contracts/adaptive-contextual-learning.json'))),'a3a8cdd2c5184863aeb779e2662a32832ac1d049');
 assert.equal(p.logic,'SOURCE AND TARGET_RUNTIME AND EXTERNAL');assert.equal(p.authority,0);assert.equal(p.global_acceptance,false);assert.equal(p.external,'BLOCKED_EXTERNAL');
 for(const [path,sha] of Object.entries(p.blobs)){if(['scripts/adaptive-recurrent-learning.mjs','test/adaptive-recurrent-learning.test.mjs'].includes(path)){const original=spawnSync('git',['show','3a44bb2b683860920a7b08323b6f8e1de078a181:'+path],{cwd:ROOT});assert.equal(original.status,0,path);assert.equal(gitBlob(original.stdout),sha,path);}else verifyNavigationHistoricalPin(c,path,sha);}
 const seen=new Set();for(const x of p.leaves){assert.ok(!seen.has(x.id)&&x.needs.every(y=>seen.has(y)),x.id);seen.add(x.id);}
 assert.equal(seen.size,14);assert.equal(p.leaves.find(x=>x.id==='E11').status,'OPEN');assert.equal(p.leaves.find(x=>x.id==='E14').status,'BLOCKED_EXTERNAL');
 const route=JSON.parse(read('contracts/canonical-roadmap.json')).roadmap_alignment.convergence;assert.equal(route.next,'ADAPTIVE_CONVERGENCE');assert.equal(route.route.find(x=>x.id==='ADAPTIVE_RECURRENCE').status,'PASS_SCOPED');assert.equal(route.route.find(x=>x.id==='ADAPTIVE_CONVERGENCE').status,'PROPOSED');assert.equal(route.global_first_open,'K1.REVIEW');
 assert.equal(p.local_evidence.tests_passed,8);assert.equal(p.local_evidence.new_physical_killed,7);assert.equal(p.local_evidence.authentic_ci,'PENDING');
});

test('Metacognitive convergence successor keeps unresolved AND leaves explicit',()=>{
 const c=load();assert.deepEqual(validate(c),[]);
 const fake=structuredClone(c);fake.adaptive_convergence_source_transitions.files[0].allowed_blob_sha='0'.repeat(40);assert.ok(validate(fake).includes('ADAPTIVE_CONVERGENCE_SOURCE_DRIFT:contracts/canonical-roadmap.json'));
 const grant=structuredClone(c);grant.adaptive_convergence_source_transitions.external_release='AUTHORIZED';assert.ok(validate(grant).includes('ADAPTIVE_CONVERGENCE_TRANSITION_SCHEMA'));
 const p=JSON.parse(read('contracts/adaptive-convergence-qualification.json'));assert.equal(gitBlob(readFileSync(join(ROOT,'contracts/adaptive-convergence-qualification.json'))),'65f536717305a8746cc56e3d4c465fc92badf890');
 assert.equal(p.logic,'SOURCE AND TARGET_RUNTIME AND EXTERNAL');assert.equal(p.authority,0);assert.equal(p.global_acceptance,false);assert.equal(p.external,'BLOCKED_EXTERNAL');
 for(const [path,sha] of Object.entries(p.blobs)){if(['scripts/adaptive-recurrent-learning.mjs','test/adaptive-recurrent-learning.test.mjs'].includes(path)){const original=spawnSync('git',['show','633673c531ab09c06d6113df3038e789f18a0657:'+path],{cwd:ROOT});assert.equal(original.status,0,path);assert.equal(gitBlob(original.stdout),sha,path);}else verifyNavigationHistoricalPin(c,path,sha);}
 const seen=new Set();for(const x of p.leaves){assert.ok(!seen.has(x.id)&&x.needs.every(y=>seen.has(y)),x.id);seen.add(x.id);}
 assert.equal(seen.size,14);assert.equal(p.leaves.find(x=>x.id==='E08').status,'PARTIAL_DOMAIN_OPEN');assert.equal(p.leaves.find(x=>x.id==='E11').status,'OPEN');assert.equal(p.leaves.find(x=>x.id==='E14').status,'BLOCKED_EXTERNAL');
 const route=JSON.parse(read('contracts/canonical-roadmap.json')).roadmap_alignment.convergence;assert.equal(route.next,'ADAPTIVE_CONVERGENCE');assert.equal(route.route.find(x=>x.id==='ADAPTIVE_CONVERGENCE').status,'PROPOSED');assert.equal(route.global_first_open,'K1.REVIEW');
 assert.equal(p.observed_source_probes.reference.cases_per_variant,16384);assert.equal(p.observed_source_probes.reference.original_mismatches,0);assert.equal(p.native_candidate_plan.status,'NOT_RUN');
});

test('Strategy reassessment successor binds epochs and preserves unresolved closure',()=>{
 const c=load();assert.deepEqual(validate(c),[]);
 const fake=structuredClone(c);fake.adaptive_reassessment_source_transitions.files[0].allowed_blob_sha='0'.repeat(40);assert.ok(validate(fake).includes('ADAPTIVE_REASSESSMENT_SOURCE_DRIFT:contracts/canonical-roadmap.json'));
 const grant=structuredClone(c);grant.adaptive_reassessment_source_transitions.external_release='AUTHORIZED';assert.ok(validate(grant).includes('ADAPTIVE_REASSESSMENT_TRANSITION_SCHEMA'));
 const p=JSON.parse(read('contracts/adaptive-strategy-reassessment.json'));assert.equal(gitBlob(readFileSync(join(ROOT,'contracts/adaptive-strategy-reassessment.json'))),'984799fdde1192180180d3b3f145eee6960f8cb2');
 assert.equal(p.logic,'SOURCE AND TARGET_RUNTIME AND EXTERNAL');assert.equal(p.authority,0);assert.equal(p.global_acceptance,false);assert.equal(p.external,'BLOCKED_EXTERNAL');
 for(const [path,sha] of Object.entries(p.blobs))verifyNavigationHistoricalPin(c,path,sha);
 const seen=new Set();for(const x of p.leaves){assert.ok(!seen.has(x.id)&&x.needs.every(y=>seen.has(y)),x.id);seen.add(x.id);}
 assert.equal(seen.size,12);assert.equal(p.leaves.find(x=>x.id==='R10').status,'OPEN');assert.equal(p.leaves.find(x=>x.id==='R11').status,'OPEN');
 const route=JSON.parse(read('contracts/canonical-roadmap.json')).roadmap_alignment.convergence;assert.equal(route.next,'ADAPTIVE_CONVERGENCE');assert.equal(route.route.find(x=>x.id==='ADAPTIVE_CONVERGENCE').status,'PROPOSED');const priorRoadmap=spawnSync('git',['show','4874dd61597d1ca70e28f6b622dbb7b1f1f2c355:contracts/canonical-roadmap.json'],{cwd:ROOT,encoding:'utf8'});assert.equal(priorRoadmap.status,0);
 const priorRoute=JSON.parse(priorRoadmap.stdout).roadmap_alignment.convergence;assert.match(priorRoute.route.find(x=>x.id==='ARCHITECTURAL_CONTRACTION').exit,/canonical documentation and bidirectional engineering-governance PR/);
 const activationRoute=JSON.parse(auditGit('show','5e93748bb7df72ad139a44421c35497981d42a7f:contracts/canonical-roadmap.json')).roadmap_alignment.convergence;
 const audit=route.integration_qualification.semantic_audit;assert.deepEqual(historicalContractionErrors(activationRoute,route,audit),[]);
 for(const edit of [a=>a.authority=1,a=>a.replan.nodes.find(x=>x.id==='7.A').needs=['6.C'],a=>a.replan.nodes.find(x=>x.id==='7.A').status='PASS_SCOPED',a=>a.limits=[]]){const bad=structuredClone(audit);edit(bad);assert.ok(historicalContractionErrors(activationRoute,route,bad).length);}
 const reader=JSON.parse(read('contracts/documentation-reader-dod.json'));assert.equal(reader.current_result,'BLOCKED_EXTERNAL');assert.equal(reader.semantic_governance.logic,'SOURCE AND TARGET_RUNTIME AND EXTERNAL');assert.equal(reader.semantic_governance.external,'BLOCKED_EXTERNAL');assert.equal(route.global_first_open,'K1.REVIEW');
 assert.equal(p.observed_source_probes.cases,6561);assert.equal(p.observed_source_probes.original_mismatches,0);assert.equal(p.native_candidate_plan.status,'NOT_RUN');
});

test('Documentation governance exact successor preserves historical source and rejects forged evidence',()=>{
 const c=load(),transition=c.documentation_governance_source_transitions;
 assert.deepEqual(validate(c),[]);
 for(const row of transition.files){
  const before=spawnSync('git',['show',transition.source_base_sha+':'+row.path],{cwd:ROOT});
  assert.equal(before.status,0,row.path);assert.equal(gitBlob(before.stdout),row.previous_active_blob_sha,row.path);
  assert.equal(gitBlob(readFileSync(join(ROOT,row.path))),activeLanguageBlob(c,row.path)??row.allowed_blob_sha,row.path);
 }
 const oldContract=JSON.parse(spawnSync('git',['show',transition.source_base_sha+':contracts/documentation-reader-dod.json'],{cwd:ROOT,encoding:'utf8'}).stdout),newContract=JSON.parse(read('contracts/documentation-reader-dod.json'));
 for(const [key,value] of Object.entries(oldContract))assert.deepEqual(newContract[key],value,'HISTORICAL_DOCUMENT_CONTRACT_DRIFT:'+key);
 const oldTest=spawnSync('git',['show',transition.source_base_sha+':test/documentation-reticulum.test.mjs'],{cwd:ROOT,encoding:'utf8'}).stdout;assert.ok(read('test/documentation-reticulum.test.mjs').startsWith(oldTest),'HISTORICAL_DOCUMENT_ORACLE_LOSS');
 const forged=structuredClone(c);forged.documentation_governance_source_transitions.files[0].allowed_blob_sha='0'.repeat(40);
 assert.ok(validate(forged).includes('DOCUMENTATION_SOURCE_DRIFT:README.md'));
 const prior=structuredClone(c);prior.documentation_governance_source_transitions.files[0].previous_active_blob_sha='0'.repeat(40);
 assert.ok(validate(prior).includes('DOCUMENTATION_SOURCE_DRIFT:README.md'));
 const omitted=structuredClone(c);omitted.documentation_governance_source_transitions.files=omitted.documentation_governance_source_transitions.files.filter(x=>x.path!=='docs/ROADMAP.md');assert.ok(validate(omitted).includes('DOCUMENTATION_TRANSITION_MISSING:docs/ROADMAP.md'));
 const authority=structuredClone(c);authority.documentation_governance_source_transitions.external_release='AUTHORIZED';assert.ok(validate(authority).includes('DOCUMENTATION_TRANSITION_SCHEMA'));
});


test('5.E.3 exact documentary navigation source successor preserves PR102 and rejects forged evidence',()=>{
 const c=load(),transition=c.documentation_navigation_source_transitions;
 assert.deepEqual(validate(c),[]);
 for(const row of transition.files){
  const before=spawnSync('git',['show',transition.source_base_sha+':'+row.path],{cwd:ROOT});
  assert.equal(before.status,0,row.path);assert.equal(gitBlob(before.stdout),row.previous_active_blob_sha,row.path);
  assert.equal(gitBlob(readFileSync(join(ROOT,row.path))),activeLanguageBlob(c,row.path)??row.allowed_blob_sha,row.path);
 }
 const previous=JSON.parse(spawnSync('git',['show',transition.source_base_sha+':contracts/repository-simplification-decisions.json'],{cwd:ROOT,encoding:'utf8'}).stdout);
 for(const [key,value] of Object.entries(previous))assert.deepEqual(c[key],value,'HISTORICAL_GENEALOGY_DRIFT:'+key);
 const forged=structuredClone(c);forged.documentation_navigation_source_transitions.files[0].allowed_blob_sha='0'.repeat(40);assert.ok(validate(forged).includes('NAVIGATION_SOURCE_DRIFT:src/core.mjs'));
 const omitted=structuredClone(c);omitted.documentation_navigation_source_transitions.files=omitted.documentation_navigation_source_transitions.files.filter(x=>x.path!=='src/core.mjs');assert.ok(validate(omitted).includes('NAVIGATION_TRANSITION_MISSING:src/core.mjs'));
 const authority=structuredClone(c);authority.documentation_navigation_source_transitions.external_release='AUTHORIZED';assert.ok(validate(authority).includes('NAVIGATION_TRANSITION_SCHEMA'));
});

test('5.E.4 exact qualification successor preserves PR103 and rejects forged evidence',()=>{
 const c=load(),transition=c.interdomain_qualification_source_transitions;
 assert.deepEqual(validate(c),[]);
 for(const row of transition.files){
  const before=spawnSync('git',['show',transition.source_base_sha+':'+row.path],{cwd:ROOT});
  if(row.previous_active_blob_sha===null){assert.notEqual(before.status,0,row.path);assert.equal(spawnSync('git',['cat-file','-t',transition.source_base_sha],{cwd:ROOT,encoding:'utf8'}).stdout.trim(),'commit');}
  else{assert.equal(before.status,0,row.path);assert.equal(gitBlob(before.stdout),row.previous_active_blob_sha,row.path);}
  const merged=spawnSync('git',['show','a86feb58f737ae391e7dce8c174a366691a8ae0a:'+row.path],{cwd:ROOT});assert.equal(merged.status,0,row.path);assert.equal(gitBlob(merged.stdout),row.allowed_blob_sha,row.path);
  assert.equal(gitBlob(readFileSync(join(ROOT,row.path))),activeLanguageBlob(c,row.path)??row.allowed_blob_sha,row.path);
 }
 const original=spawnSync('git',['show',transition.source_base_sha+':contracts/repository-simplification-decisions.json'],{cwd:ROOT,encoding:'utf8'});assert.equal(original.status,0);
 for(const [key,value] of Object.entries(JSON.parse(original.stdout)))assert.deepEqual(c[key],value,'HISTORICAL_GENEALOGY_DRIFT:'+key);
 const forged=structuredClone(c);forged.interdomain_qualification_source_transitions.files[0].allowed_blob_sha='0'.repeat(40);assert.ok(validate(forged).includes('INTERDOMAIN_SOURCE_DRIFT:contracts/canonical-roadmap.json'));
 const missing=structuredClone(c);missing.interdomain_qualification_source_transitions.files.pop();assert.ok(validate(missing).includes('INTERDOMAIN_TRANSITION_SCHEMA'));
 const authority=structuredClone(c);authority.interdomain_qualification_source_transitions.external_release='AUTHORIZED';assert.ok(validate(authority).includes('INTERDOMAIN_TRANSITION_SCHEMA'));
 const road=JSON.parse(read('contracts/canonical-roadmap.json')).roadmap_alignment.convergence,contract=road.interdomain_qualification;
 assert.equal(road.next,'ADAPTIVE_CONVERGENCE');assert.equal(contract.status,'MERGED_SCOPED_ADAPTIVE_TRANSFER_OPEN');assert.equal(contract.authority,0);assert.equal(contract.global_acceptance,false);assert.equal(contract.external,'BLOCKED_EXTERNAL');assert.equal(contract.leaves.find(x=>x.id==='I07').status,'OPEN_REFUTED_CURRENT_SCOPE');assert.equal(contract.leaves.find(x=>x.id==='I08').status,'BLOCKED_EXTERNAL');
});

test('5.E.5 exact economy successor preserves PR104 and rejects forged evidence',()=>{
 const c=load(),transition=c.economy_source_transitions;
 assert.deepEqual(validate(c),[]);
 for(const row of transition.files){const before=spawnSync('git',['show',transition.source_base_sha+':'+row.path],{cwd:ROOT});assert.equal(before.status,0,row.path);assert.equal(gitBlob(before.stdout),row.previous_active_blob_sha,row.path);const merged=spawnSync('git',['show','e355520807d3db552503710385c15b76090614b3:'+row.path],{cwd:ROOT});assert.equal(merged.status,0,row.path);assert.equal(gitBlob(merged.stdout),row.allowed_blob_sha,row.path);assert.equal(gitBlob(readFileSync(join(ROOT,row.path))),activeLanguageBlob(c,row.path)??row.allowed_blob_sha,row.path);}
 const original=spawnSync('git',['show',transition.source_base_sha+':contracts/repository-simplification-decisions.json'],{cwd:ROOT,encoding:'utf8'});assert.equal(original.status,0);
 for(const [key,value] of Object.entries(JSON.parse(original.stdout)))assert.deepEqual(c[key],value,'HISTORICAL_GENEALOGY_DRIFT:'+key);
 const forged=structuredClone(c);forged.economy_source_transitions.files[0].allowed_blob_sha='0'.repeat(40);assert.ok(validate(forged).includes('ECONOMY_SOURCE_DRIFT:contracts/canonical-roadmap.json'));
 const missing=structuredClone(c);missing.economy_source_transitions.files.pop();assert.ok(validate(missing).includes('ECONOMY_TRANSITION_SCHEMA'));
 const authority=structuredClone(c);authority.economy_source_transitions.external_release='AUTHORIZED';assert.ok(validate(authority).includes('ECONOMY_TRANSITION_SCHEMA'));
 const road=JSON.parse(read('contracts/canonical-roadmap.json')).roadmap_alignment.convergence,q=road.economy_qualification;
 assert.equal(road.next,'ADAPTIVE_CONVERGENCE');assert.equal(road.interdomain_qualification.leaves.find(x=>x.id==='I07').status,'OPEN_REFUTED_CURRENT_SCOPE');assert.equal(q.status,'MERGED_SCOPED_INTEGRAL_ECONOMY_OPEN');assert.equal(q.authority,0);assert.equal(q.global_acceptance,false);assert.equal(q.external,'BLOCKED_EXTERNAL');assert.equal(q.leaves.find(x=>x.id==='C08').status,'OPEN');assert.equal(q.leaves.find(x=>x.id==='C09').status,'BLOCKED_EXTERNAL');
});

test('5.E.6 exact settlement successor preserves PR105 and rejects forged evidence',()=>{
 const c=load(),transition=c.settlement_source_transitions;
 assert.deepEqual(validate(c),[]);
 for(const row of transition.files){const before=spawnSync('git',['show',transition.source_base_sha+':'+row.path],{cwd:ROOT});assert.equal(before.status,0,row.path);assert.equal(gitBlob(before.stdout),row.previous_active_blob_sha,row.path);const merged=spawnSync('git',['show','a56d9d41ede240543447bb9792e5c7af6c23f253:'+row.path],{cwd:ROOT});assert.equal(merged.status,0,row.path);assert.equal(gitBlob(merged.stdout),row.allowed_blob_sha,row.path);assert.equal(gitBlob(readFileSync(join(ROOT,row.path))),activeLanguageBlob(c,row.path)??row.allowed_blob_sha,row.path);}
 const original=spawnSync('git',['show',transition.source_base_sha+':contracts/repository-simplification-decisions.json'],{cwd:ROOT,encoding:'utf8'});assert.equal(original.status,0);
 for(const [key,value] of Object.entries(JSON.parse(original.stdout)))assert.deepEqual(c[key],value,'HISTORICAL_GENEALOGY_DRIFT:'+key);
 const forged=structuredClone(c);forged.settlement_source_transitions.files[0].allowed_blob_sha='0'.repeat(40);assert.ok(validate(forged).includes('SETTLEMENT_SOURCE_DRIFT:contracts/canonical-roadmap.json'));
 const missing=structuredClone(c);missing.settlement_source_transitions.files.pop();assert.ok(validate(missing).includes('SETTLEMENT_TRANSITION_SCHEMA'));
 const authority=structuredClone(c);authority.settlement_source_transitions.external_release='AUTHORIZED';assert.ok(validate(authority).includes('SETTLEMENT_TRANSITION_SCHEMA'));
 const road=JSON.parse(read('contracts/canonical-roadmap.json')).roadmap_alignment.convergence,q=road.settlement_qualification;
 assert.equal(road.next,'ADAPTIVE_CONVERGENCE');assert.equal(road.interdomain_qualification.leaves.find(x=>x.id==='I07').status,'OPEN_REFUTED_CURRENT_SCOPE');assert.equal(road.economy_qualification.leaves.find(x=>x.id==='C08').status,'OPEN');assert.equal(q.status,'MERGED_SCOPED_INTEGRATED_CONVERGENCE_OPEN');assert.equal(q.authority,0);assert.equal(q.global_acceptance,false);assert.equal(q.external,'BLOCKED_EXTERNAL');assert.equal(q.leaves.find(x=>x.id==='S08').status,'OPEN');assert.equal(q.leaves.find(x=>x.id==='S09').status,'BLOCKED_EXTERNAL');
});

test('5.E.7 exact local activation successor retains all open cognitive obligations',()=>{
 const c=load(),transition=c.integrated_activation_source_transitions;assert.deepEqual(validate(c),[]);
 const road=JSON.parse(read('contracts/canonical-roadmap.json')).roadmap_alignment.convergence,q=road.integration_qualification;
 assert.equal(road.next,'ADAPTIVE_CONVERGENCE');assert.equal(q.authority,0);assert.equal(q.global_acceptance,false);assert.equal(q.external,'BLOCKED_EXTERNAL');assert.equal(q.status,'MERGED_SCOPED_SEMANTIC_AUDIT_OPEN');
 const actual=q.merge_inventory.groups.flatMap(x=>x.prs).sort((a,b)=>a-b);const expected=Array.from({length:106},(_,i)=>i+1).filter(x=>![52,53,54,55,80,90].includes(x));assert.deepEqual(actual,expected);
 for(const g of q.merge_inventory.groups){assert.ok(existsSync(join(ROOT,g.owner)));for(const p of g.oracles)assert.ok(existsSync(join(ROOT,p)),p);}
 for(const id of ['A01','A07','A08','A09'])assert.equal(q.leaves.find(x=>x.id===id).status,'OPEN');assert.equal(q.leaves.find(x=>x.id==='A11').status,'BLOCKED_EXTERNAL');
 for(const [x,id] of [[road.interdomain_qualification,'I07'],[road.economy_qualification,'C08'],[road.settlement_qualification,'S08']])assert.match(x.leaves.find(y=>y.id===id).status,/OPEN/);
 const forged=structuredClone(c);forged.integrated_activation_source_transitions.files[0].allowed_blob_sha='0'.repeat(40);assert.ok(validate(forged).some(x=>x.startsWith('INTEGRATED_SOURCE_DRIFT:')));
 const missing=structuredClone(c);missing.integrated_activation_source_transitions.files.pop();assert.ok(validate(missing).includes('INTEGRATED_TRANSITION_SCHEMA'));
 const authority=structuredClone(c);authority.integrated_activation_source_transitions.external_release='AUTHORIZED';assert.ok(validate(authority).includes('INTEGRATED_TRANSITION_SCHEMA'));
});
test('5.E.7 authentic source epochs preserve PR106 and current successors',()=>{
 const c=load(),transition=c.integrated_activation_source_transitions;
 for(const row of transition.files){const before=spawnSync('git',['show',transition.source_base_sha+':'+row.path],{cwd:ROOT});assert.equal(before.status,0,row.path);assert.equal(gitBlob(before.stdout),row.previous_active_blob_sha,row.path);const merged=spawnSync('git',['show','5e93748bb7df72ad139a44421c35497981d42a7f:'+row.path],{cwd:ROOT});assert.equal(merged.status,0,row.path);assert.equal(gitBlob(merged.stdout),row.allowed_blob_sha,row.path);assert.equal(gitBlob(readFileSync(join(ROOT,row.path))),activeLanguageBlob(c,row.path)??row.allowed_blob_sha,row.path);}
 const original=spawnSync('git',['show',transition.source_base_sha+':contracts/repository-simplification-decisions.json'],{cwd:ROOT,encoding:'utf8'});assert.equal(original.status,0);for(const [key,value] of Object.entries(JSON.parse(original.stdout)))assert.deepEqual(c[key],value,'HISTORICAL_GENEALOGY_DRIFT:'+key);
});

test('5.E.7 adaptive contract crosswalk preserves the actual route and every referenced leaf',()=>{
 const road=JSON.parse(read('contracts/canonical-roadmap.json')).roadmap_alignment.convergence,q=road.integration_qualification,x=q.adaptive_behavior_crosswalk;
 assert.equal(x.scope,'NINE_HISTORICAL_CONTRACTS_AND_FOUR_LIVE_OVERLAYS_NOT_COMPLETE_BEHAVIOR_AUDIT');
 assert.deepEqual(x.rows.map(r=>r.pr),[92,93,95,96,97,98,99,100,101,103,104,105,106]);
 for(const row of x.rows){let source=JSON.parse(read(row.contract));for(const key of row.selector.split('.'))source=source[key];assert.deepEqual(row.leaf_ids,source.map(l=>l.id),String(row.pr));assert.ok(new Set(row.leaf_ids).size===row.leaf_ids.length);assert.ok(read(row.owner).includes('function '+row.symbol),row.owner+':'+row.symbol);assert.ok(existsSync(join(ROOT,row.oracle)));assert.ok(row.property.length>30);}
 assert.equal(x.rows.find(r=>r.pr===92).route,'CORE_SHADOW_DEFAULT_SCOPED');assert.equal(q.profile.defaults.IKANT_ADAPTIVE_STRATEGY_MODE,'SHADOW');
 for(const id of [93,95])assert.equal(x.rows.find(r=>r.pr===id).route,'LOCAL_EXPERIMENT');
 for(const id of [97,98,99,100,101,105,106])assert.equal(x.rows.find(r=>r.pr===id).route,'LOCAL_OPERATOR_ONLY');
 assert.equal(q.leaves.find(l=>l.id==='A01').status,'OPEN');assert.equal(q.leaves.find(l=>l.id==='A07').status,'OPEN');
});

test('5.E.7.a exact audit successor preserves all PR107 source epochs',()=>{
 const c=load(),transition=c.semantic_audit_source_transitions;assert.deepEqual(validate(c),[]);
 for(const row of transition.files){const before=spawnSync('git',['show',transition.source_base_sha+':'+row.path],{cwd:ROOT});assert.equal(before.status,0,row.path);assert.equal(gitBlob(before.stdout),row.previous_active_blob_sha,row.path);const merged=spawnSync('git',['show','65841e251dea440f481915f8956d447b2f93b2d5:'+row.path],{cwd:ROOT});assert.equal(merged.status,0,row.path);assert.equal(gitBlob(merged.stdout),row.allowed_blob_sha,row.path);assert.equal(gitBlob(readFileSync(join(ROOT,row.path))),activeLanguageBlob(c,row.path)??row.allowed_blob_sha,row.path);}
 const historical=spawnSync('git',['show',transition.source_base_sha+':contracts/repository-simplification-decisions.json'],{cwd:ROOT,encoding:'utf8'});assert.equal(historical.status,0);for(const [k,v] of Object.entries(JSON.parse(historical.stdout)))assert.deepEqual(c[k],v,'HISTORICAL_GENEALOGY_DRIFT:'+k);
 for(const edit of [x=>x.external_release='AUTHORIZED',x=>x.files.pop(),x=>x.files[0].allowed_blob_sha='0'.repeat(40)]){const forged=structuredClone(c);edit(forged.semantic_audit_source_transitions);assert.ok(validate(forged).some(e=>e.startsWith('SEMANTIC_AUDIT_')));}
});
const recentAuditIds=[76,77,78,79,81,82,83,84,85,86,87,88,89,91,92,93,94,95,96,97,98,99,100,101,102,103,104,105,106,107];
const recentRoutes={CORE:[76,77,82,84,85,87,88,89,91,103],GATED_SURFACE:[78,79],HISTORICAL_STUDY:[81,86],GOVERNANCE:[83,94,102],CORE_SHADOW:[92],LOCAL_EXPERIMENT:[93,95],CORE_QUALIFICATION:[96],LOCAL_OPERATOR:[97,98,99,100,101,105,106],CORE_PARTIAL:[104],GATED_INGRESS:[107]};
const recentReuse={KEEP_CORE:[76,77,82,84,85,87,88,89,91,92,103],KEEP_SHARED_INGRESS:[78,79,107],RECYCLE_ORACLE:[81,86,93,96,104],CONSOLIDATE_GOVERNANCE:[83,94,102],ABSORB_CANDIDATE:[95,97,98,99,100,101,105,106]};
function recentAuditErrors(a){
 const errors=[],need=(ok,id)=>{if(!ok)errors.push(id);},same=(x,y)=>JSON.stringify(x)===JSON.stringify(y);
 need(a?.schema==='ikant-recent-merged-cognitive-audit/1'&&a?.phase==='5.E.7.a'&&a?.base==='5e93748bb7df72ad139a44421c35497981d42a7f'&&a?.tree==='24cb34d5bd3cef555aaa4d833efc8ceab230d996','AUDIT_IDENTITY');
 need(a?.authority===0&&a?.external==='BLOCKED_EXTERNAL'&&a?.scope==='RECENT_30_AUTHENTIC_MERGE_DELTAS_AND_PROPERTY_FAMILIES_NOT_EXHAUSTIVE_BEHAVIOR_AUDIT'&&a?.status==='PARTIAL_RECENT_30_SOURCE_AUDIT_CANDIDATE_CI_PENDING','AUDIT_AUTHORITY_OR_SCOPE');
 need(a?.merged_inventory?.total===101&&a?.merged_inventory?.older_unreconciled===71&&same(a?.merged_inventory?.excluded_unmerged,[52,53,54,55,80,90]),'AUDIT_INVENTORY');
 const rows=a?.rows??[];need(same(rows.map(r=>r.pr),recentAuditIds)&&new Set(rows.map(r=>r.merge)).size===30,'AUDIT_COVERAGE');
 for(const r of rows){
  need(recentRoutes[r.route]?.includes(r.pr)&&recentReuse[r.reuse]?.includes(r.pr),'AUDIT_ROUTE:'+r.pr);
  need([r.merge,r.tree].every(x=>/^[a-f0-9]{40}$/.test(x))&&Number.isInteger(r.changed_paths)&&r.changed_paths>0,'AUDIT_GIT:'+r.pr);
  need([r.historical_contract,r.owner,r.consumer,r.oracle].every(x=>typeof x==='string'&&!x.includes('..')&&!x.startsWith('/'))&&[r.owner_token,r.consumer_token,r.oracle_token,r.property,r.limit].every(x=>typeof x==='string'&&x.length>5),'AUDIT_WITNESS:'+r.pr);
 }
 need(a?.additional_witnesses?.length===1&&a.additional_witnesses[0].pr===107&&a.additional_witnesses[0].owner==='src/session-bootstrap.mjs'&&a.additional_witnesses[0].consumer==='scripts/build-session-handoff.mjs','AUDIT_HANDOFF');
 need(same(a?.leaves?.map(x=>x.id),Array.from({length:9},(_,i)=>'R0'+(i+1)))&&a.leaves.find(x=>x.id==='R09')?.status==='OPEN','AUDIT_OPEN');
 const nodes=a?.replan?.nodes??[],order=['5.E.7.a','5.E.7.b','5.E.7.c','5.E.7.d','5.E.7.e','6.A','6.B','6.C','6.D','7.A','7.B'];
 need(same(nodes.map(x=>x.id),order)&&a.replan.next==='5.E.7.a'&&a.replan.macro_next==='ADAPTIVE_CONVERGENCE','AUDIT_ORDER');
 const by=new Map(nodes.map(x=>[x.id,x]));
 for(const n of nodes)need(n.needs.every(d=>order.indexOf(d)>=0&&order.indexOf(d)<order.indexOf(n.id)),'AUDIT_FORWARD:'+n.id);
 for(const [id,dep,leaf] of [['5.E.7.b','5.E.7.a','I07'],['5.E.7.c','5.E.7.b','C08'],['5.E.7.d','5.E.7.c','S08'],['6.A','5.E.7.e','ARCHITECTURAL_CONTRACTION'],['6.B','6.A','ARCHITECTURAL_CONTRACTION'],['6.C','6.B','A10'],['6.D','6.C','A04'],['7.A','6.C','A11'],['7.A','6.D','A11'],['7.B','7.A','K0-K5']])need(by.get(id)?.needs.includes(dep)&&by.get(id)?.covers.includes(leaf),'AUDIT_DEPENDENCY:'+id+':'+dep);
 need(by.get('7.A')?.status==='BLOCKED_EXTERNAL'&&by.get('7.B')?.status==='BLOCKED_EXTERNAL'&&typeof a.rollback==='string'&&a.rollback.length>20,'AUDIT_FINAL_BOUNDARY');
 return errors;
}
function auditGit(...args){const r=spawnSync('git',args,{cwd:ROOT,encoding:'utf8',maxBuffer:2**24});assert.equal(r.status,0,args.join(' ')+': '+r.stderr);return r.stdout;}
function recentAuditWitnessErrors(a,source){const errors=[];for(const r of [...a.rows,...a.additional_witnesses])for(const k of ['owner','consumer','oracle']){const body=source(r[k]);if(typeof body!=='string'||!body.includes(r[k+'_token']))errors.push('AUDIT_ANCHOR:'+r.pr+':'+k);}return errors;}
test('5.E.7.a authentic recent 30 merges and source-to-consumer anchors',()=>{
 const road=JSON.parse(read('contracts/canonical-roadmap.json')).roadmap_alignment.convergence,q=road.integration_qualification,a=q.semantic_audit;
 assert.deepEqual(recentAuditErrors(a),[]);assert.equal(q.leaves.find(x=>x.id==='A01').status,'OPEN');assert.equal(q.leaves.find(x=>x.id==='A07').status,'OPEN');
 assert.equal(auditGit('rev-parse',a.base+'^{tree}').trim(),a.tree);
 assert.deepEqual(auditGit('rev-list','--first-parent','--max-count=30',a.base).trim().split('\n').reverse(),a.rows.map(r=>r.merge));
 let predecessor=a.first_parent_before,total=0;
 for(const r of a.rows){
  assert.equal(auditGit('rev-parse',r.merge+'^1').trim(),predecessor);
  assert.equal(auditGit('rev-parse',r.merge+'^{tree}').trim(),r.tree);
  const files=auditGit('diff','--name-only','-z',predecessor,r.merge).split('\0').filter(Boolean);assert.equal(files.length,r.changed_paths,'DELTA_COUNT:'+r.pr);total+=files.length;
  assert.ok(files.includes(r.historical_contract),'CONTRACT_NOT_IN_DELTA:'+r.pr);
  assert.ok(JSON.parse(auditGit('show',r.merge+':'+r.historical_contract)).schema,'HISTORICAL_CONTRACT:'+r.pr);
  predecessor=r.merge;
 }
 assert.equal(total,388);assert.equal(predecessor,a.base);
 const cache=new Map(),source=path=>{if(!cache.has(path)){const r=spawnSync('git',['show',a.base+':'+path],{cwd:ROOT,encoding:'utf8',maxBuffer:2**24});cache.set(path,r.status===0?r.stdout:null);}return cache.get(path);};
 assert.deepEqual(recentAuditWitnessErrors(a,source),[]);assert.equal(cache.size,37);
 for(const field of ['owner','consumer','oracle']){const bad=structuredClone(a);bad.rows[0][field+'_token']='NO_SUCH_AUDIT_ANCHOR';assert.ok(recentAuditWitnessErrors(bad,source).includes('AUDIT_ANCHOR:76:'+field));}
});
test('5.E.7.a audit rejects false coverage, route promotion and contraction bypass',()=>{
 const a=JSON.parse(read('contracts/canonical-roadmap.json')).roadmap_alignment.convergence.integration_qualification.semantic_audit;
 assert.deepEqual(recentAuditErrors(a),[]);
 const attacks=[[x=>x.rows.pop(),'AUDIT_COVERAGE'],[x=>x.rows.push(x.rows[0]),'AUDIT_COVERAGE'],[x=>x.rows.find(r=>r.pr===97).route='CORE','AUDIT_ROUTE:97'],[x=>x.rows.find(r=>r.pr===81).reuse='KEEP_CORE','AUDIT_ROUTE:81'],[x=>x.authority=1,'AUDIT_AUTHORITY_OR_SCOPE'],[x=>x.merged_inventory.older_unreconciled=0,'AUDIT_INVENTORY'],[x=>x.leaves.find(l=>l.id==='R09').status='PASS_SCOPED','AUDIT_OPEN'],[x=>x.replan.nodes.find(n=>n.id==='7.A').needs=['5.E.7.e'],'AUDIT_DEPENDENCY:7.A:6.C'],[x=>x.replan.nodes.find(n=>n.id==='7.A').status='PASS_SCOPED','AUDIT_FINAL_BOUNDARY'],[x=>x.additional_witnesses.pop(),'AUDIT_HANDOFF']];
 for(const [edit,expected] of attacks){const bad=structuredClone(a);edit(bad);assert.ok(recentAuditErrors(bad).includes(expected),expected);}
 assert.deepEqual(recentAuditErrors(Object.fromEntries(Object.entries(a).reverse())),[],'neutral key order');
});

function fullMergeHistoryErrors(records,expected,base){
 const errors=[],ids=[],seen=new Set();
 if(!Array.isArray(records)||!records.length||records[0]?.[0]!==base)return ['AUDIT_HISTORY_HEAD'];
 for(let i=0;i<records.length;i++){
  const [sha,parentText,subject]=records[i],parents=parentText?parentText.split(' '):[];
  if(!/^[a-f0-9]{40}$/.test(sha)||seen.has(sha)||parents.some(p=>!/^[a-f0-9]{40}$/.test(p))||new Set(parents).size!==parents.length)errors.push('AUDIT_HISTORY_OBJECT');
  seen.add(sha);
  if(i===records.length-1){if(parents.length!==0)errors.push('AUDIT_HISTORY_ROOT');continue;}
  if(parents.length!==2||parents[0]!==records[i+1][0])errors.push('AUDIT_HISTORY_CHAIN');
  const m=/^Merge pull request #(\d+) from /.exec(subject);if(!m)errors.push('AUDIT_HISTORY_SUBJECT');else ids.push(Number(m[1]));
 }
 if(new Set(ids).size!==ids.length||JSON.stringify([...ids].sort((a,b)=>a-b))!==JSON.stringify([...expected].sort((a,b)=>a-b)))errors.push('AUDIT_HISTORY_COVERAGE');
 return [...new Set(errors)];
}
function historicalContractionErrors(previous,current,audit){
 const old=previous.route.find(x=>x.id==='ARCHITECTURAL_CONTRACTION'),now=current.route.find(x=>x.id==='ARCHITECTURAL_CONTRACTION'),nodes=new Map(audit.replan.nodes.map(x=>[x.id,x])),errors=[];
 if(old?.status!=='CONTINUOUS'||!/documentation-reader-dod\.json/.test(old.exit)||!/no contraction authorized/.test(old.exit))errors.push('HISTORICAL_CONTRACTION');
 if(now?.status!=='CONTINUOUS'||audit.authority!==0||audit.external!=='BLOCKED_EXTERNAL'||!audit.limits.some(x=>x.includes('no grant, core change, archival or deletion')))errors.push('CURRENT_CONTRACTION_AUTHORITY');
 for(const [id,dep] of [['6.A','5.E.7.e'],['6.B','6.A'],['6.C','6.B'],['6.D','6.C'],['7.A','6.C'],['7.A','6.D']])if(!nodes.get(id)?.needs.includes(dep))errors.push('CURRENT_CONTRACTION_ORDER:'+id+':'+dep);
 if(nodes.get('7.A')?.status!=='BLOCKED_EXTERNAL'||nodes.get('7.B')?.status!=='BLOCKED_EXTERNAL')errors.push('CURRENT_CONTRACTION_ACCEPTANCE');
 return errors;
}
test('5.E.7.a complete first-parent lineage and older source delta inventory without semantic promotion',()=>{
 const q=JSON.parse(read('contracts/canonical-roadmap.json')).roadmap_alignment.convergence.integration_qualification,a=q.semantic_audit;
 assert.equal(auditGit('rev-parse','--is-shallow-repository').trim(),'false','AUTHENTIC_HISTORY_REQUIRED');
 const records=auditGit('log','--first-parent','--format=%H%x00%P%x00%s',a.base).trimEnd().split('\n').map(l=>l.split('\0'));
 const expected=[...q.merge_inventory.groups.flatMap(x=>x.prs),107];
 assert.deepEqual(fullMergeHistoryErrors(records,expected,a.base),[]);assert.equal(records.length,102);
 assert.deepEqual(records.slice(0,30).map(x=>x[0]),a.rows.map(r=>r.merge).reverse());
 for(const edit of [x=>x.pop(),x=>x[0][1]=x[2][0]+' '+x[0][1].split(' ')[1],x=>x[1][2]=x[0][2],x=>x[1][0]=x[0][0]]){const bad=structuredClone(records);edit(bad);assert.ok(fullMergeHistoryErrors(bad,expected,a.base).length);}
 const older=records.slice(30,-1);assert.equal(older.length,71);
 const current=new Map(auditGit('ls-tree','-r','-z',a.base).split('\0').filter(Boolean).map(row=>{const i=row.indexOf('\t');return [row.slice(i+1),row.slice(0,i)];}));
 const counts={olderMerges:older.length,transitions:0,sameBlobAtBase:0,successorReview:0,absentAtBase:0};
 for(const [sha,parents] of older){
  const delta=auditGit('diff-tree','--no-commit-id','-r','--raw','--no-abbrev','--no-renames','-z',parents.split(' ')[0],sha).split('\0').filter(Boolean);
  assert.ok(delta.length>0&&delta.length%2===0,'AUDIT_DELTA:'+sha);const paths=new Set();
  for(let i=0;i<delta.length;i+=2){
   const m=/^:(\d{6}) (\d{6}) ([0-9a-f]{40}) ([0-9a-f]{40}) ([ADMT])$/.exec(delta[i]),path=delta[i+1];
   assert.ok(m&&!paths.has(path),'AUDIT_DELTA_RECORD:'+sha+':'+path);paths.add(path);counts.transitions++;
   const atBase=current.get(path);
   if(!atBase)counts.absentAtBase++;else if(atBase.endsWith(' '+m[4]))counts.sameBlobAtBase++;else counts.successorReview++;
  }
 }
 assert.equal(counts.transitions,counts.sameBlobAtBase+counts.successorReview+counts.absentAtBase);assert.ok(counts.transitions>older.length);
 assert.equal(a.leaves.find(x=>x.id==='R09').status,'OPEN');assert.equal(q.leaves.find(x=>x.id==='A01').status,'OPEN');assert.equal(q.leaves.find(x=>x.id==='A03').status,'PARTIAL');
 console.log('SEMANTIC_LINEAGE_OLDER_SOURCE_ONLY '+JSON.stringify(counts));
});

test('Roadmap projection successor preserves exact PR108 objects and all runtime owners',()=>{
 const c=load(),t=c.roadmap_projection_source_transitions;assert.deepEqual(validate(c),[]);
 const original=JSON.parse(auditGit('show',t.source_base_sha+':contracts/repository-simplification-decisions.json'));
 for(const [k,v] of Object.entries(original))assert.deepEqual(c[k],v,'HISTORICAL_GENEALOGY_DRIFT:'+k);
 for(const row of t.files){assert.equal(auditGit('rev-parse',t.source_base_sha+':'+row.path).trim(),row.previous_active_blob_sha);assert.equal(auditGit('rev-parse','e3cc3bcadcc81fa0a49765c28bb21ba71a2c60a6:'+row.path).trim(),row.allowed_blob_sha);assert.equal(gitBlob(readFileSync(join(ROOT,row.path))),activeLanguageBlob(c,row.path)??row.allowed_blob_sha);}
 assert.equal(auditGit('rev-parse',t.source_base_sha+':src').trim(),auditGit('rev-parse','395c4a807e15a895cc16ed2b5cd49356bb06d528:src').trim());
 const historicOntology=auditGit('rev-parse',t.source_base_sha+':ontology.json').trim();
 assert.equal(auditGit('rev-parse','2299a055d64be5c975485f67874cad0281b415ef:ontology.json').trim(),historicOntology);
 const postureSuccessor=c.qualified_cognitive_value_source_transitions.files.find(x=>x.path==='ontology.json');
 assert.equal(postureSuccessor.previous_active_blob_sha,historicOntology);
 assert.equal(gitBlob(readFileSync(join(ROOT,'ontology.json'))),activeLanguageBlob(c,'ontology.json')??postureSuccessor.allowed_blob_sha);
 for(const edit of [x=>x.external_release='AUTHORIZED',x=>x.files.pop(),x=>x.files[0].allowed_blob_sha='0'.repeat(40)]){const bad=structuredClone(c);edit(bad.roadmap_projection_source_transitions);assert.ok(validate(bad).some(e=>e.startsWith('PROJECTION_')));}
});

test('Verified manual handoff successor preserves PR109 source history and unchanged cognitive owners',()=>{
 const c=load(),t=c.verified_handoff_source_transitions;assert.deepEqual(validate(c),[]);
 const original=JSON.parse(auditGit('show',t.source_base_sha+':contracts/repository-simplification-decisions.json'));
 for(const [k,v] of Object.entries(original))assert.deepEqual(c[k],v,'HISTORICAL_GENEALOGY_DRIFT:'+k);
 for(const row of t.files){assert.equal(auditGit('rev-parse',t.source_base_sha+':'+row.path).trim(),row.previous_active_blob_sha);assert.equal(gitBlob(readFileSync(join(ROOT,row.path))),activeLanguageBlob(c,row.path)??row.allowed_blob_sha);}
 assert.equal(auditGit('rev-parse',t.source_base_sha+':src').trim(),auditGit('rev-parse','395c4a807e15a895cc16ed2b5cd49356bb06d528:src').trim());
 for(const edit of [x=>x.external_release='AUTHORIZED',x=>x.files.pop(),x=>x.files[0].allowed_blob_sha='0'.repeat(40)]){const bad=structuredClone(c);edit(bad.verified_handoff_source_transitions);assert.ok(validate(bad).some(e=>e.startsWith('HANDOFF_')));}
});

// A01/R09 continuation: property witnesses for older control PRs, not an
// exhaustive behavioral inventory. Preserve the historical counterexamples.
const controlEpoch='e7c62eaf5c99fd979900c3436d8a8121704daadb';
const controlCrosswalk=[
 [60,'13e2e9ce51666ed53d877fbc3ba6c4035f50adec','6251de66447d21236fa1f1f328ab97588b9c6cdf','PURE_STUDY',[
  ['src/core.mjs','8cb21c176d4e8d2c349b0b9b5ccf5a9196167faa','be1961ab4050ec8cc2fe3a7ecfa1979de4f2fb75','export function deriveSelfLens(','export function evaluateFocusGateHypothesis('],
  ['scripts/self-lens-focus-benchmark.mjs','48d6c6132f83284b048984336d898d77e8744c4f','48d6c6132f83284b048984336d898d77e8744c4f','evaluateFocusGateHypothesis(input'],
  ['test/self-lens-focus.test.mjs','76a9579e874756f2af45190f7dadafff2845152c','76a9579e874756f2af45190f7dadafff2845152c','FOCUS-D1 existing single-writer state is unchanged','FOCUS-D2 same-state cross-case interference','FOCUS-D3 relevant contradiction','FOCUS-D4 ambiguity','FOCUS-D5 stale local binding','FOCUS-D6 global hazard']]],
 [61,'cf5245a1c0eba265ca9e86401050bd730ebaef2f','17ba950f2df66892a6facfc5cf67fa01b48c02a2','SIGNED_LAB_ONLY',[
  ['scripts/focus-shadow-ticket.mjs','ab568e5dc42868e0fe35a2b13f9aa3aa9111078e','ab568e5dc42868e0fe35a2b13f9aa3aa9111078e','export function examineShadowTicket(','export function compareShadowFocus('],
  ['test/focus-shadow-ticket.test.mjs','0b4e24e72f1d9660498f877c19ef6492633d321a','0b4e24e72f1d9660498f877c19ef6492633d321a','FOCUS2A-D1 signed shadow focus','FOCUS2A-D2 signature invalidity','FOCUS2A-D3 identity','FOCUS2A-D4 expiry','FOCUS2A-D5 revocation and replay','FOCUS2A-D6 changed request/state','FOCUS2A-D7 paraphrases','FOCUS2A-D8 material actions','FOCUS2A-D9 strict schema','FOCUS2A-D10 independently encoded signed bytes','FOCUS2A-D11 25 scenarios']]],
 [62,'e8316316a8510891d97bb8a65aa26ee6c5d06d5a','8ec47cc637b270ff76efcacdd6ed6d592019c89d','ADVERSE_COMPARATOR_RETAINED',[
  ['scripts/s2aplus-compare.mjs','e898d126850877cc23b7211c56d934f27d173616','e898d126850877cc23b7211c56d934f27d173616','export function compareTriplet('],
  ['scripts/s2aplus-transaction-ledger.mjs','b72e7cc9192b242706876f51b340ec64f7f55c03','b72e7cc9192b242706876f51b340ec64f7f55c03','export function createStudyReplayLedger('],
  ['test/s2aplus-compare.test.mjs','fb9b34f5084abbfe65e3ee15ecef8371c80191c3','fb9b34f5084abbfe65e3ee15ecef8371c80191c3','S2APLUS-D2 same state and request','S2APLUS-D3 C does not dominate B+','S2APLUS-D4 signed test key','S2APLUS-D5 forged signature','S2APLUS-D6 mismatched study subject','S2APLUS-D7 revoked and replayed','S2APLUS-D8 conditional questions','S2APLUS-D9 small balanced benchmark','S2APLUS-D10 all available alternative modes','S2APLUS-D11 no claim reference','S2APLUS-D12 direct supported exact claim','S2APLUS-D13 relevant contradiction','S2APLUS-D14 stale attributed source','S2APLUS-D15 original real-gate comparator']]],
 [63,'8c4d86ec26e5938da3a91b02b77b6847d0869d49','44abafa53c4cd1cd8b5b61cc9418f56cd6ccc7bd','ACTUAL_GATE_NOT_SYNTHETIC_UTILITY',[
  ['scripts/decision-relevance-gate.mjs','655e10134032e0cc53e8d11f3377bbf56e0e4e60','655e10134032e0cc53e8d11f3377bbf56e0e4e60','export function inspectDecisionRelevance(','production_enabled:false'],
  ['scripts/decision-relevance-perturbations.mjs','04aa923e4ce6fadc53e5982a613176b9f5af4ff0','04aa923e4ce6fadc53e5982a613176b9f5af4ff0','export function vectorIndex(','export function makeScenario('],
  ['test/decision-relevance-gate.test.mjs','99a380b74154d74ea097972a1d9ad9cb1d030979','99a380b74154d74ea097972a1d9ad9cb1d030979','DECISION_RELEVANCE_GATE reads the unchanged real local gates',"assert.equal(o.production_enabled,false)","assert.equal(o.cognitive_utility_winner,'NOT_ATTESTED')"]]],
 [64,'fb6a9b6b5d813976199f5d47d0cb8464fa337ccc','ef4fdb41217774879b9eddf28eeaff1c6f34976b','CONTRACT_NOT_ADMISSION',[
  ['contracts/decision-control-admission.json','89d19159fd99c7b295376273e7d5c1932c8cff9f','9198019abc8b38fd485639725972c5d4d55b8190','"runtime_owner"','src/store.mjs::StateVault'],
  ['scripts/decision-control-contract-check.mjs','a8b4bd423b2aa265b49b1c1acfcd7a6533ed9c44','245f79015ceb6310d748c238327d90263fda1f2e','export function inspectContracts(','ACTUAL_CORE_OWNER'],
  ['test/decision-control-contract.test.mjs','83fab70f76ad3d589d1a27f5b855e8689fdfde17','3e773d0685b1518ecec6c1b59102e76170cd8361','DECISION-CONTRACT real focused counterfactual cannot change cognitiveTurn','assert.equal(hypothetical.permission_granted,false)']]],
 [65,'4f81199e40f3dd727e1c204ece6f44cc648e33a4','22e2f997ce976d786cde7ecd91c361ef41fb68ef','SHADOW_AND_SIGNED_LOCAL_CANARY_ONLY',[
  ['src/core.mjs','199a30f5ee54368c49d9fefba3be9181f6458124','be1961ab4050ec8cc2fe3a7ecfa1979de4f2fb75','const control=selectCoreControl('],
  ['src/decision-control-admission.mjs','ef28799b8616e0c9dc8f7d6587b1739db141e6ee','74e09913f838a8adf5d627a16e02d6ef4119f719','export function selectCoreControl('],
  ['src/focus-trust-policy.mjs','613df8beee52d3a7180b938b0ac705721dc29f97','613df8beee52d3a7180b938b0ac705721dc29f97','export function inspectFocusAuthorization(','export function createNonceReservation('],
  ['src/store.mjs','ca9e82ce85bfe7f451c803bc6a63620d09c2b524','8f9a2c573f83de1a21935a9b54ac57626e2dcadd','export class StateVault'],
  ['test/central-focus-runtime.test.mjs','0a2df1b8f4ae894c8f953dacf1824e367be3fab3','0a2df1b8f4ae894c8f953dacf1824e367be3fab3','real core OFF and SHADOW preserve complete observable state','real core canary changes decision only with signed operator file','real core rejects unpinned operator context'],
  ['test/central-self-active-default.test.mjs','4a5054882e8402312798165fb60bfe5b4b2421bb','4a5054882e8402312798165fb60bfe5b4b2421bb','default: central SelfLens ON','default: exact contextual claim','OFF is an explicit rollback','CANARY setting alone cannot change a real decision']]]
];
function controlWitnessErrors(rows,source,epoch=null){
 const errors=[];
 for(const [pr,merge,tree,scope,paths] of rows)for(const [path,historical,baseline,...tokens] of paths){
  const body=source(path,merge);const id=pr+':'+path;
  if(typeof body!=='string'){errors.push('CONTROL_MISSING:'+id);continue;}
  if(epoch!==null&&gitBlob(body)!==(epoch==='MERGE'?historical:baseline))errors.push('CONTROL_BLOB:'+id);
  for(const token of tokens)if(!body.includes(token))errors.push('CONTROL_ANCHOR:'+id+':'+token);
 }
 return errors;
}
test('A01 control crosswalk preserves live source and adverse oracle; physical counterexamples',()=>{
 assert.deepEqual(controlCrosswalk.map(r=>r[0]),[60,61,62,63,64,65]);
 assert.equal(controlCrosswalk.reduce((n,r)=>n+r[4].length,0),20);
 assert.equal(controlCrosswalk.flatMap(r=>r[4]).filter(([,a,b])=>a===b).length,13);
 assert.deepEqual(controlWitnessErrors(controlCrosswalk,read),[]);
 // The pinned candidate is a historical epoch, not a forever-frozen core.
 const row=controlCrosswalk[2],path='test/s2aplus-compare.test.mjs',original=read(path),dir=mkdtempSync(join(tmpdir(),'ikant-control-witness-'));
 try{
  const file=join(dir,'oracle.mjs');writeFileSync(file,original);
  const source=p=>p===path?readFileSync(file,'utf8'):read(p);
  assert.deepEqual(controlWitnessErrors([row],source,'BASELINE'),[]);
  writeFileSync(file,original.replace('S2APLUS-D3 C does not dominate B+','S2APLUS-D3 C dominates B+'));
  const errors=controlWitnessErrors([row],source,'BASELINE');
  assert.ok(errors.some(e=>e.startsWith('CONTROL_ANCHOR:62:')));assert.ok(errors.some(e=>e.startsWith('CONTROL_BLOB:62:')));
  writeFileSync(file,original+'\n// neutral current-source annotation\n');
  assert.deepEqual(controlWitnessErrors([row],source),[]);
  writeFileSync(file,original);assert.deepEqual(controlWitnessErrors([row],source,'BASELINE'),[]);
 }finally{rmSync(dir,{recursive:true,force:true});}
});
test('A01 control crosswalk replays authentic older merge and qualified candidate objects',()=>{
 const road=JSON.parse(read('contracts/canonical-roadmap.json')),q=road.roadmap_alignment.convergence.integration_qualification,a=q.semantic_audit;
 const older=new Set(auditGit('rev-list','--first-parent','--skip=30',a.base).trim().split('\n'));
 assert.equal(auditGit('rev-parse',controlEpoch+'^{tree}').trim(),'bcdec4055199509038c3b32943e06f3fdc71cc8b');
 for(const [pr,merge,tree] of controlCrosswalk){assert.ok(older.has(merge));assert.equal(auditGit('rev-parse',merge+'^{tree}').trim(),tree);assert.match(auditGit('show','-s','--format=%s',merge),new RegExp('^Merge pull request #'+pr+' from '));}
 assert.deepEqual(controlWitnessErrors(controlCrosswalk,(p,merge)=>auditGit('show',merge+':'+p),'MERGE'),[]);
 assert.deepEqual(controlWitnessErrors(controlCrosswalk,p=>auditGit('show',controlEpoch+':'+p),'BASELINE'),[]);
 // Family witnesses are not complete coverage or authorization.
 assert.equal(a.leaves.find(x=>x.id==='R09').status,'OPEN');assert.equal(q.leaves.find(x=>x.id==='A01').status,'OPEN');
});

test('Runtime consolidation exact predecessor and immutable historical epochs',()=>{
 const c=load(),t=c.runtime_consolidation_source_transitions;assert.deepEqual(validate(c),[]);const historical=JSON.parse(auditGit('show',t.source_base_sha+':contracts/repository-simplification-decisions.json'));for(const [k,v] of Object.entries(historical))assert.deepEqual(c[k],v,k);
 for(const row of t.files){assert.equal(auditGit('rev-parse',t.source_base_sha+':'+row.path).trim(),row.previous_active_blob_sha,row.path);assert.equal(gitBlob(readFileSync(join(ROOT,row.path))),activeLanguageBlob(c,row.path)??row.allowed_blob_sha,row.path);}
});


test('Bootstrap presentation successor preserves prior exact epochs and source-only authority',()=>{
 const c=load(),t=c.bootstrap_presentation_source_transitions;assert.deepEqual(validate(c),[]);
 const historical=JSON.parse(auditGit('show',t.source_base_sha+':contracts/repository-simplification-decisions.json'));
 for(const [k,v] of Object.entries(historical))assert.deepEqual(c[k],v,k);
 for(const row of t.files){assert.equal(auditGit('rev-parse',t.source_base_sha+':'+row.path).trim(),row.previous_active_blob_sha,row.path);assert.equal(gitBlob(readFileSync(join(ROOT,row.path))),activeLanguageBlob(c,row.path)??row.allowed_blob_sha,row.path);}
 assert.equal(auditGit('rev-parse',t.source_base_sha+':src').trim(),auditGit('rev-parse','f23e4fef39ef19f4eb2d8801cc3630466da4dfb0:src').trim());
 for(const mutate of [x=>x.external_release='AUTHORIZED',x=>x.files.pop(),x=>x.files[0].allowed_blob_sha='0'.repeat(40)]){const bad=structuredClone(c);mutate(bad.bootstrap_presentation_source_transitions);assert.ok(validate(bad).some(e=>e.startsWith('BOOTSTRAP_')));}
});

 test('Unified experience exact predecessor and immutable cognitive core, store and logo',()=>{
 const c=load(),t=c.unified_experience_source_transitions;assert.deepEqual(validate(c),[]);const historical=JSON.parse(auditGit('show',t.source_base_sha+':contracts/repository-simplification-decisions.json'));for(const [k,v] of Object.entries(historical))assert.deepEqual(c[k],v,k);
 for(const row of t.files){const prior=spawnSync('git',['rev-parse','--verify',t.source_base_sha+':'+row.path],{cwd:ROOT,encoding:'utf8'});assert.equal(prior.status===0?prior.stdout.trim():null,row.previous_active_blob_sha,row.path);assert.equal(gitBlob(readFileSync(join(ROOT,row.path))),activeLanguageBlob(c,row.path)??row.allowed_blob_sha,row.path);}
 for(const path of ['src/core.mjs','src/store.mjs','assets/branding/ikant-oneshell.png']){const prior=auditGit('rev-parse',t.source_base_sha+':'+path).trim(),q=c.durable_export_source_transitions.files.find(x=>x.path===path);if(q)assert.equal(q.previous_active_blob_sha,prior,path);assert.equal(gitBlob(readFileSync(join(ROOT,path))),activeLanguageBlob(c,path)??q?.allowed_blob_sha??prior,path);}
 for(const mutate of [x=>x.external_release='AUTHORIZED',x=>x.files.pop(),x=>x.files[0].allowed_blob_sha='0'.repeat(40)]){const bad=structuredClone(c);mutate(bad.unified_experience_source_transitions);assert.ok(validate(bad).some(e=>e.startsWith('UNIFIED_')));}
 });

 test('Startup readiness exact predecessor and immutable cognitive core, store, logo and Atlas',()=>{
 const c=load(),t=c.startup_readiness_source_transitions;assert.deepEqual(validate(c),[]);const historical=JSON.parse(auditGit('show',t.source_base_sha+':contracts/repository-simplification-decisions.json'));for(const [k,v] of Object.entries(historical))assert.deepEqual(c[k],v,k);
 for(const row of t.files){assert.equal(auditGit('rev-parse',t.source_base_sha+':'+row.path).trim(),row.previous_active_blob_sha,row.path);assert.equal(gitBlob(readFileSync(join(ROOT,row.path))),activeLanguageBlob(c,row.path)??row.allowed_blob_sha,row.path);}
 for(const path of ['src/core.mjs','src/store.mjs','assets/branding/ikant-oneshell.png','docs/ATLAS-iKant-EDU-CORA.pptx']){const prior=auditGit('rev-parse',t.source_base_sha+':'+path).trim(),q=c.durable_export_source_transitions.files.find(x=>x.path===path);if(q)assert.equal(q.previous_active_blob_sha,prior,path);assert.equal(gitBlob(readFileSync(join(ROOT,path))),activeLanguageBlob(c,path)??q?.allowed_blob_sha??prior,path);}
 for(const mutate of [x=>x.external_release='AUTHORIZED',x=>x.files.pop(),x=>x.files[0].allowed_blob_sha='0'.repeat(40),x=>x.files[0].previous_active_blob_sha='0'.repeat(40)]){const bad=structuredClone(c);mutate(bad.startup_readiness_source_transitions);assert.ok(validate(bad).some(e=>e.startsWith('STARTUP_')));}
 });

 test('Host experience exact successor preserves history and denies external promotion',()=>{
 const c=load(),t=c.host_experience_source_transitions;assert.deepEqual(validate(c),[]);const historical=JSON.parse(auditGit('show',t.source_base_sha+':contracts/repository-simplification-decisions.json'));for(const [k,v] of Object.entries(historical))assert.deepEqual(c[k],v,k);
 for(const row of t.files){assert.equal(auditGit('rev-parse',t.source_base_sha+':'+row.path).trim(),row.previous_active_blob_sha,row.path);assert.equal(gitBlob(readFileSync(join(ROOT,row.path))),activeLanguageBlob(c,row.path)??row.allowed_blob_sha,row.path);}
 for(const path of ['src/core.mjs','src/store.mjs','src/session-chat.mjs','src/session-bootstrap.mjs','src/cognitive-backlog.mjs','assets/branding/ikant-oneshell.png','docs/ATLAS-iKant-EDU-CORA.pptx'])assert.equal(auditGit('rev-parse','a064788f18d8dfd04980220c4436a7900d35395d:'+path).trim(),auditGit('rev-parse',t.source_base_sha+':'+path).trim(),path);
 for(const mutate of [x=>x.external_release='AUTHORIZED',x=>x.files.pop(),x=>x.files[0].allowed_blob_sha='0'.repeat(40),x=>x.files[0].previous_active_blob_sha='0'.repeat(40)]){const bad=structuredClone(c);mutate(bad.host_experience_source_transitions);assert.ok(validate(bad).some(e=>e.startsWith('HOST_EXPERIENCE_')));}
 });

 test('Single-consent diary preserves prior source epochs and denies external promotion',()=>{
 const c=load(),t=c.diary_single_consent_source_transitions;assert.deepEqual(validate(c),[]);
 const historical=JSON.parse(auditGit('show',t.source_base_sha+':contracts/repository-simplification-decisions.json'));for(const [k,v] of Object.entries(historical))assert.deepEqual(c[k],v,k);
 for(const row of t.files){const prior=spawnSync('git',['rev-parse','--verify',t.source_base_sha+':'+row.path],{cwd:ROOT,encoding:'utf8'});assert.equal(prior.status===0?prior.stdout.trim():null,row.previous_active_blob_sha,row.path);assert.equal(auditGit('rev-parse','a6720c45173ab56e671f49d7069e0e395c819a4d:'+row.path).trim(),row.allowed_blob_sha,row.path);assert.equal(gitBlob(readFileSync(join(ROOT,row.path))),activeLanguageBlob(c,row.path)??row.allowed_blob_sha,row.path);}
 for(const path of ['src/core.mjs','src/store.mjs','assets/branding/ikant-oneshell.png','docs/ATLAS-iKant-EDU-CORA.pptx']){const prior=auditGit('rev-parse',t.source_base_sha+':'+path).trim(),q=c.durable_export_source_transitions.files.find(x=>x.path===path);if(q)assert.equal(q.previous_active_blob_sha,prior,path);assert.equal(gitBlob(readFileSync(join(ROOT,path))),activeLanguageBlob(c,path)??q?.allowed_blob_sha??prior,path);}
 for(const mutate of [x=>x.external_release='AUTHORIZED',x=>x.files.pop(),x=>x.files[0].allowed_blob_sha='0'.repeat(40),x=>x.files[0].previous_active_blob_sha='0'.repeat(40)]){const bad=structuredClone(c);mutate(bad.diary_single_consent_source_transitions);assert.ok(validate(bad).some(e=>e.startsWith('DIARY_SINGLE_')));}
 });

 test('Progressive bootstrap exact successor preserves historical epochs and all runtime owners',()=>{
 const c=load(),t=c.progressive_bootstrap_source_transitions;assert.deepEqual(validate(c),[]);
 const historical=JSON.parse(auditGit('show',t.source_base_sha+':contracts/repository-simplification-decisions.json'));for(const [k,v] of Object.entries(historical))assert.deepEqual(c[k],v,k);
 for(const row of t.files){const prior=spawnSync('git',['rev-parse','--verify',t.source_base_sha+':'+row.path],{cwd:ROOT,encoding:'utf8'});assert.equal(prior.status===0?prior.stdout.trim():null,row.previous_active_blob_sha,row.path);assert.equal(auditGit('rev-parse','6a5020cf7e8f25a67c856be89d8d6ee9e7ac0d7a:'+row.path).trim(),row.allowed_blob_sha,row.path);assert.equal(gitBlob(readFileSync(join(ROOT,row.path))),activeLanguageBlob(c,row.path)??row.allowed_blob_sha,row.path);}
 for(const path of ['src/core.mjs','src/store.mjs','src/session-chat.mjs','src/session-bootstrap.mjs','src/cognitive-backlog.mjs','src/oneshell.mjs','src/oneshell-visual.mjs','assets/branding/ikant-oneshell.png','docs/ATLAS-iKant-EDU-CORA.pptx'])assert.equal(auditGit('rev-parse','5691c318f93ca48e48ac8543111d91680c01be18:'+path).trim(),auditGit('rev-parse',t.source_base_sha+':'+path).trim(),path);
 for(const mutate of [x=>x.external_release='AUTHORIZED',x=>x.files.pop(),x=>x.files[0].allowed_blob_sha='0'.repeat(40),x=>x.files[0].previous_active_blob_sha='0'.repeat(40),x=>x.leaves.at(-1).status='PASS']){const bad=structuredClone(c);mutate(bad.progressive_bootstrap_source_transitions);assert.ok(validate(bad).some(e=>e.startsWith('PROGRESSIVE_BOOTSTRAP_')));}
 });

 test('OneShell exact successor preserves historical epochs and rejects forged lineage',()=>{
 const c=load(),t=c.oneshell_exact_handoff_source_transitions;assert.deepEqual(validate(c),[]);
 const historical=JSON.parse(auditGit('show',t.source_base_sha+':'+MANIFEST));for(const [k,v] of Object.entries(historical))assert.deepEqual(c[k],v,k);
 for(const row of t.files){const prior=spawnSync('git',['rev-parse','--verify',t.source_base_sha+':'+row.path],{cwd:ROOT,encoding:'utf8'});assert.equal(prior.status===0?prior.stdout.trim():null,row.previous_active_blob_sha,row.path);assert.equal(auditGit('rev-parse','5691c318f93ca48e48ac8543111d91680c01be18:'+row.path).trim(),row.allowed_blob_sha,row.path);assert.equal(gitBlob(readFileSync(join(ROOT,row.path))),activeLanguageBlob(c,row.path)??row.allowed_blob_sha,row.path);}
 assert.equal(auditGit('rev-parse','5691c318f93ca48e48ac8543111d91680c01be18:src').trim(),auditGit('rev-parse',t.source_base_sha+':src').trim());
 for(const mutate of [x=>x.external_release='AUTHORIZED',x=>x.files.pop(),x=>x.files[0].allowed_blob_sha='0'.repeat(40),x=>x.files[0].previous_active_blob_sha='0'.repeat(40)]){const bad=structuredClone(c);mutate(bad.oneshell_exact_handoff_source_transitions);assert.ok(validate(bad).some(e=>e.startsWith('ONESHELL_EXACT_')));}
 });

 test('OneShell continuity successor binds the merged historical epoch and only the presentation runtime',()=>{
 const c=load(),t=c.oneshell_continuity_source_transitions;assert.deepEqual(validate(c),[]);
 const historical=JSON.parse(auditGit('show',t.source_base_sha+':'+MANIFEST));for(const [k,v] of Object.entries(historical))assert.deepEqual(c[k],v,k);
 for(const row of t.files){assert.equal(auditGit('rev-parse',t.source_base_sha+':'+row.path).trim(),row.previous_active_blob_sha,row.path);assert.equal(auditGit('rev-parse','eb5c64a4317c0e8f5d89cd960f5813a5e3633bd7:'+row.path).trim(),row.allowed_blob_sha,row.path);assert.equal(gitBlob(readFileSync(join(ROOT,row.path))),activeLanguageBlob(c,row.path)??row.allowed_blob_sha,row.path);}
 assert.deepEqual(auditGit('diff','--name-only',t.source_base_sha,'eb5c64a4317c0e8f5d89cd960f5813a5e3633bd7','--','src').trim().split('\n'),['src/oneshell-visual.mjs']);
 for(const mutate of [x=>x.external_release='AUTHORIZED',x=>x.files.pop(),x=>x.files.push(x.files[0]),x=>x.files[0].allowed_blob_sha='0'.repeat(40),x=>x.files[0].previous_active_blob_sha='0'.repeat(40)]){const bad=structuredClone(c);mutate(bad.oneshell_continuity_source_transitions);assert.ok(validate(bad).some(e=>e.startsWith('ONESHELL_CONTINUITY_')));}
 });

 test('Q0 exact source successors retain PR119 and deny self promotion',()=>{
 const c=load(),q=c.durable_export_source_transitions,prior=JSON.parse(auditGit('show','eb5c64a4317c0e8f5d89cd960f5813a5e3633bd7:contracts/repository-simplification-decisions.json'));
 for(const [k,v] of Object.entries(prior))assert.deepEqual(c[k],v,k);
 assert.deepEqual(validate(c),[]);
 for(const row of q.files){const result=spawnSync('git',['rev-parse','--verify',q.source_base_sha+':'+row.path],{cwd:ROOT,encoding:'utf8'});assert.equal(result.status===0?result.stdout.trim():null,row.previous_active_blob_sha,row.path);}
 for(const mutate of [x=>x.external_release='AUTHORIZED',x=>x.files.pop(),x=>x.files[0].allowed_blob_sha='0'.repeat(40),x=>x.files[0].previous_active_blob_sha='0'.repeat(40)]){const bad=structuredClone(c);mutate(bad.durable_export_source_transitions);assert.ok(validate(bad).some(e=>e.startsWith('Q0_')));}
 });

 test('OS/1.3 recovery preserves exact merged PR120 and rejects forged successors',()=>{
 const c=load(),t=c.oneshell_recovery_source_transitions;const old=JSON.parse(auditGit('show','5dc811d0359562e5d5f1f69ccec754f20087f192:'+MANIFEST));
 for(const [k,v] of Object.entries(old))assert.deepEqual(c[k],v,k);assert.deepEqual(validate(c),[]);
 for(const row of t.files)assert.equal(auditGit('rev-parse',t.source_base_sha+':'+row.path).trim(),row.previous_active_blob_sha,row.path);
 for(const path of ['src/core.mjs','src/store.mjs','src/cognitive-backlog.mjs','assets/branding/ikant-oneshell.png']){const historic=auditGit('rev-parse',t.source_base_sha+':'+path).trim();assert.equal(auditGit('rev-parse','9c88043cf67dc6d78f19345ec3813f2cf0106781:'+path).trim(),historic,path);assert.equal(gitBlob(readFileSync(join(ROOT,path))),activeLanguageBlob(c,path)??historic,path);}
 for(const mutate of [x=>x.external_release='AUTHORIZED',x=>x.files.pop(),x=>x.files.push(x.files[0]),x=>x.files[0].allowed_blob_sha='0'.repeat(40),x=>x.files[0].previous_active_blob_sha='0'.repeat(40)]){const bad=structuredClone(c);mutate(bad.oneshell_recovery_source_transitions);assert.ok(validate(bad).some(e=>e.startsWith('OS13_')));}
 });

 test('OS/1.4 exact successors preserve merged PR121 and deny external self-promotion',()=>{
 const c=load(),t=c.oneshell_host_first_source_transitions;const old=JSON.parse(auditGit('show','9c88043cf67dc6d78f19345ec3813f2cf0106781:'+MANIFEST));
 for(const [k,v] of Object.entries(old))assert.deepEqual(c[k],v,k);assert.deepEqual(validate(c),[]);
 for(const row of t.files)assert.equal(auditGit('rev-parse',t.source_base_sha+':'+row.path).trim(),row.previous_active_blob_sha,row.path);
 for(const path of ['src/core.mjs','src/store.mjs','src/cognitive-backlog.mjs','src/session-chat.mjs','src/oneshell-visual.mjs','scripts/build-session-handoff.mjs','assets/branding/ikant-oneshell.png']){const historic=auditGit('rev-parse',t.source_base_sha+':'+path).trim();assert.equal(auditGit('rev-parse','2299a055d64be5c975485f67874cad0281b415ef:'+path).trim(),historic,path);assert.equal(gitBlob(readFileSync(join(ROOT,path))),activeLanguageBlob(c,path)??historic,path);}
 for(const mutate of [x=>x.external_release='AUTHORIZED',x=>x.files.pop(),x=>x.files.push(x.files[0]),x=>x.files[0].allowed_blob_sha='0'.repeat(40),x=>x.files[0].previous_active_blob_sha='0'.repeat(40)]){const bad=structuredClone(c);mutate(bad.oneshell_host_first_source_transitions);assert.ok(validate(bad).some(e=>e.startsWith('OS14_')));}
 });

 test('Qualified cognitive value successor preserves PR122 history and denies promotion',()=>{
 const c=load(),t=c.qualified_cognitive_value_source_transitions,old=JSON.parse(auditGit('show',t.source_base_sha+':'+MANIFEST));
 for(const [k,v] of Object.entries(old))assert.deepEqual(c[k],v,k);
 assert.deepEqual(validate(c),[]);
 for(const row of t.files){assert.equal(auditGit('rev-parse',t.source_base_sha+':'+row.path).trim(),row.previous_active_blob_sha,row.path);assert.equal(auditGit('rev-parse','a4549e050aca55c3ee508561b1de910785fc0688:'+row.path).trim(),row.allowed_blob_sha,row.path);assert.equal(gitBlob(readFileSync(join(ROOT,row.path))),activeLanguageBlob(c,row.path)??row.allowed_blob_sha,row.path);}
 assert.equal(t.files.find(x=>x.path==='src/core.mjs').allowed_blob_sha,'43724c995fd0c2e2f818592f0a90920685eedbbe');
 for(const path of ['src/store.mjs','src/session-chat.mjs','src/server.mjs','src/decision-control-admission.mjs'])assert.equal(gitBlob(readFileSync(join(ROOT,path))),activeLanguageBlob(c,path)??auditGit('rev-parse',t.source_base_sha+':'+path).trim(),path);
 for(const mutate of [x=>x.external_release='AUTHORIZED',x=>x.files.pop(),x=>x.files.push(x.files[0]),x=>x.files[0].allowed_blob_sha='0'.repeat(40),x=>x.files[0].previous_active_blob_sha='0'.repeat(40)]){const bad=structuredClone(c);mutate(bad.qualified_cognitive_value_source_transitions);assert.ok(validate(bad).some(e=>e.startsWith('QUALIFIED_VALUE_')));}
 });

 test('OS/1.5 exact current successor schema and negative controls (source only)',()=>{
 const c=load(),t=c.oneshell_composition_source_transitions;assert.deepEqual(validate(c),[]);
 for(const mutate of [x=>x.external_release='AUTHORIZED',x=>x.files.pop(),x=>x.files.push(x.files[0]),x=>x.files[0].allowed_blob_sha='0'.repeat(40),x=>x.files[0].previous_active_blob_sha='0'.repeat(40),x=>x.source_base_sha='0'.repeat(40),x=>x.files[0].path='src/core.mjs',x=>x.files[0].baseline_blob_sha='0'.repeat(40),x=>x.files[0].reason='',x=>x.files=null]){const bad=structuredClone(c);mutate(bad.oneshell_composition_source_transitions);assert.ok(validate(bad).some(e=>e.startsWith('OS15_')));}
 assert.deepEqual(validate(c),[]);
 });
 test('OS/1.5 authentic historical source readback preserves the complete merged PR123 manifest and checkpoint owners',()=>{
 const c=load(),t=c.oneshell_composition_source_transitions;const old=JSON.parse(auditGit('show',t.source_base_sha+':'+MANIFEST));
 assert.equal(auditGit('rev-parse',t.source_base_sha+'^{tree}').trim(),'5ac0118bdbd7cc2706774c2148f5cbf58ee1aaae');
 for(const [k,v] of Object.entries(old))assert.deepEqual(c[k],v,k);
 assert.deepEqual(validate(c),[]);
 for(const row of t.files)assert.equal(auditGit('rev-parse',t.source_base_sha+':'+row.path).trim(),row.previous_active_blob_sha,row.path);
 for(const path of ['project/INSTALL_SESSION_CHAT.md','src/core.mjs','src/cognitive-backlog.mjs','src/store.mjs','src/session-chat.mjs','src/oneshell-visual.mjs','scripts/build-session-handoff.mjs','scripts/adaptive-local-adoption.mjs','scripts/adaptive-recurrent-learning.mjs','ontology.json','assets/branding/ikant-oneshell.png','contracts/canonical-roadmap.json'])assert.equal(gitBlob(readFileSync(join(ROOT,path))),activeLanguageBlob(c,path)??auditGit('rev-parse',t.source_base_sha+':'+path).trim(),path);
 });

test('Constitutional successor preserves PR124 evidence and rejects forged epochs',()=>{
 const c=load(),t=c.constitutional_integrity_source_transitions;const old=JSON.parse(auditGit('show',t.source_base_sha+':'+MANIFEST));
 for(const [k,v] of Object.entries(old))assert.deepEqual(c[k],v,k);
 assert.deepEqual(validate(c),[]);
 for(const row of t.files){const prior=spawnSync('git',['rev-parse','--verify',t.source_base_sha+':'+row.path],{cwd:ROOT,encoding:'utf8'});assert.equal(prior.status===0?prior.stdout.trim():null,row.previous_active_blob_sha,row.path);}
 for(const edit of [x=>x.external_release='AUTHORIZED',x=>x.files.pop(),x=>x.files.push(x.files[0]),x=>x.files[0].allowed_blob_sha='0'.repeat(40),x=>x.files[0].previous_active_blob_sha='0'.repeat(40),x=>x.source_base_sha='0'.repeat(40),x=>x.files[0].path='src/core.mjs',x=>x.files[0].baseline_blob_sha='0'.repeat(40),x=>x.files[0].reason='',x=>x.files=null]){const bad=structuredClone(c);edit(bad.constitutional_integrity_source_transitions);assert.ok(validate(bad).some(e=>e.startsWith('CONSTITUTIONAL_')));}
});

 test('Attributable successor preserves merged PR125 evidence and rejects forged epochs',()=>{
 const c=load(),t=c.attributable_experience_source_transitions,prior=JSON.parse(auditGit('show',t.source_base_sha+':'+MANIFEST));
 for(const [k,v] of Object.entries(prior))assert.deepEqual(c[k],v,k);
 assert.deepEqual(validate(c),[]);
 for(const row of t.files)assert.equal(auditGit('rev-parse',t.source_base_sha+':'+row.path).trim(),row.previous_active_blob_sha,row.path);
 for(const edit of [x=>x.external_release='AUTHORIZED',x=>x.files.pop(),x=>x.files.push(x.files[0]),x=>x.files[0].allowed_blob_sha='0'.repeat(40),x=>x.files[0].previous_active_blob_sha='0'.repeat(40),x=>x.source_base_sha='0'.repeat(40),x=>x.files[0].path='src/core.mjs',x=>x.files[0].baseline_blob_sha='0'.repeat(40),x=>x.files[0].reason='',x=>x.files=null]){const bad=structuredClone(c);edit(bad.attributable_experience_source_transitions);assert.ok(validate(bad).some(e=>e.startsWith('ATTRIBUTABLE_')));}
 });

 test('Experimental self successor preserves the merged PR126 historical manifest',()=>{
 const c=load(),t=c.experimental_self_source_transitions,prior=JSON.parse(auditGit('show',t.source_base_sha+':'+MANIFEST));
 for(const [k,v] of Object.entries(prior))assert.deepEqual(c[k],v,k);
 assert.deepEqual(validate(c),[]);
 for(const row of t.files)assert.equal(auditGit('rev-parse',t.source_base_sha+':'+row.path).trim(),row.previous_active_blob_sha,row.path);
 for(const edit of [x=>x.external_release='AUTHORIZED',x=>x.files.pop(),x=>x.files.push(x.files[0]),x=>x.files[0].allowed_blob_sha='0'.repeat(40),x=>x.files[0].previous_active_blob_sha='0'.repeat(40),x=>x.source_base_sha='0'.repeat(40),x=>x.files[0].reason='',x=>x.files=null]){const bad=structuredClone(c);edit(bad.experimental_self_source_transitions);assert.ok(validate(bad).some(e=>e.startsWith('EXPERIMENTAL_SELF_')));}
 });

test('F04 source successor is exact and cannot waive independent release',()=>{
 const m=load();assert.deepEqual(validate(m),[]);const a=structuredClone(m);a.unified_governance_source_transitions.files[0].previous_active_blob_sha='0'.repeat(40);assert.ok(validate(a).some(x=>x.startsWith('F04_SOURCE_DRIFT:')));const b=structuredClone(m);b.unified_governance_source_transitions.external_release='AUTHORIZED';assert.ok(validate(b).includes('F04_TRANSITION_SCHEMA'));
});

 test('F05 method effect exact source transition rejects forged epochs',()=>{
 const m=load();assert.deepEqual(validate(m),[]);
 for(const edit of [x=>x.external_release='AUTHORIZED',x=>x.files.pop(),x=>x.files.push(x.files[0]),x=>x.files[0].allowed_blob_sha='0'.repeat(40),x=>x.files[0].previous_active_blob_sha='0'.repeat(40),x=>x.source_base_sha='0'.repeat(40),x=>x.files[0].reason='',x=>x.files=null]){const bad=structuredClone(m);edit(bad.method_effect_source_transitions);assert.ok(validate(bad).some(e=>e.startsWith('METHOD_')));}
 });
 test('F05 method effect retains the complete authentic merged PR128 manifest',()=>{
 const m=load(),t=m.method_effect_source_transitions,prior=JSON.parse(auditGit('show',t.source_base_sha+':'+MANIFEST));for(const [k,v] of Object.entries(prior))assert.deepEqual(m[k],v,k);
 for(const row of t.files)assert.equal(auditGit('rev-parse',t.source_base_sha+':'+row.path).trim(),row.previous_active_blob_sha,row.path);
 for(const path of ['src/store.mjs','src/session-chat.mjs','src/server.mjs','src/decision-control-admission.mjs','ontology.json']){
  const historical=auditGit('rev-parse',t.source_base_sha+':'+path).trim();
  if(path==='src/server.mjs'){
   assert.equal(auditGit('rev-parse','cd3b4719de23f22e6a1cc65c2a2d78eced30d6aa:'+path).trim(),historical,path);
   assert.equal(currentLocal.get(path)?.previous_active_blob_sha,historical,path);
   assert.equal(gitBlob(readFileSync(join(ROOT,path))),currentExpected(path,historical),path);
  }else assert.equal(gitBlob(readFileSync(join(ROOT,path))),historical,path);
 }
 assert.deepEqual(validate(m),[]);
 });

// Extend the frozen PR107 lineage through the exact merged F04 base. Path
// dispositions are evidence of source history, never causal proof by fiat.
test('F05 historical inventory covers all merged first-parent successors without promoting causal debt',()=>{
 const road=JSON.parse(read('contracts/canonical-roadmap.json')),q=road.roadmap_alignment.convergence.integration_qualification,base='a4220342d9d841fa7c08e45fa7521c7a49772e0d';
 const successors=['65841e251dea440f481915f8956d447b2f93b2d5','e3cc3bcadcc81fa0a49765c28bb21ba71a2c60a6','395c4a807e15a895cc16ed2b5cd49356bb06d528','0468f34756d6b9c6e75c5ab8abca0da381914c87','f23e4fef39ef19f4eb2d8801cc3630466da4dfb0','b7fb2711973419c7a42efcf825734f05cecda48e','4ecd016a35673c9f980b555dfe7625930ba0516d','a064788f18d8dfd04980220c4436a7900d35395d','a6720c45173ab56e671f49d7069e0e395c819a4d','6a5020cf7e8f25a67c856be89d8d6ee9e7ac0d7a','5691c318f93ca48e48ac8543111d91680c01be18','eb5c64a4317c0e8f5d89cd960f5813a5e3633bd7','5dc811d0359562e5d5f1f69ccec754f20087f192','9c88043cf67dc6d78f19345ec3813f2cf0106781','2299a055d64be5c975485f67874cad0281b415ef','a4549e050aca55c3ee508561b1de910785fc0688','6d876c9f1ecbc19eae2a19791a73e8be1c7baaac','fba85cfe0bf712f50980d1e3be302b6c345e85b2','e615f0f276755a0283d3a08364c299d88697d945','c6c56fdc6ba239c96f1c33f10703f6506ef529ad',base];
 const records=auditGit('log','--first-parent','--format=%H%x00%P%x00%s',base).trimEnd().split('\n').map(l=>l.split('\0')),expected=[...q.merge_inventory.groups.flatMap(x=>x.prs),107,...Array.from({length:21},(_,i)=>108+i)];
 assert.deepEqual(fullMergeHistoryErrors(records,expected,base),[]);assert.equal(records.length,123);assert.deepEqual(records.slice(0,21).map(r=>r[0]),[...successors].reverse());assert.equal(records[21][0],q.semantic_audit.base);
 const current=new Map(auditGit('ls-tree','-r','-z',base).split('\0').filter(Boolean).map(row=>{const i=row.indexOf('\t');return [row.slice(i+1),row.slice(0,i)];})),counts={merges:0,transitions:0,sameBlob:0,successorReview:0,absent:0};
 for(const [sha,parents] of records.slice(0,-1)){
  const delta=auditGit('diff-tree','--no-commit-id','-r','--raw','--no-abbrev','--no-renames','-z',parents.split(' ')[0],sha).split('\0').filter(Boolean);assert.ok(delta.length>0&&delta.length%2===0,sha);const paths=new Set();counts.merges++;
  for(let i=0;i<delta.length;i+=2){const m=/^:(\d{6}) (\d{6}) ([0-9a-f]{40}) ([0-9a-f]{40}) ([ADMT])$/.exec(delta[i]),path=delta[i+1];assert.ok(m&&!paths.has(path),sha+':'+path);paths.add(path);counts.transitions++;const active=current.get(path);if(!active)counts.absent++;else if(active.endsWith(' '+m[4]))counts.sameBlob++;else counts.successorReview++;}
 }
 assert.equal(counts.merges,122);assert.equal(counts.transitions,counts.sameBlob+counts.successorReview+counts.absent);assert.equal(q.leaves.find(x=>x.id==='A01').status,'OPEN');assert.equal(q.semantic_audit.leaves.find(x=>x.id==='R09').status,'OPEN');
 console.log('F05_HISTORY_SOURCE_ONLY '+JSON.stringify(counts));
});

test('F05 class hardening preserves authentic PR129 source transitions and rejects forged successors',()=>{
 const m=load(),t=m.deductive_class_source_transitions,prior=JSON.parse(auditGit('show',t.source_base_sha+':'+MANIFEST));for(const [k,v] of Object.entries(prior))assert.deepEqual(m[k],v,k);
 for(const row of t.files)assert.equal(auditGit('rev-parse',t.source_base_sha+':'+row.path).trim(),row.previous_active_blob_sha,row.path);
 assert.deepEqual(validate(m),[]);
 for(const edit of [x=>x.external_release='AUTHORIZED',x=>x.files.pop(),x=>x.files.push(x.files[0]),x=>x.files[0].allowed_blob_sha='0'.repeat(40),x=>x.files[0].previous_active_blob_sha='0'.repeat(40),x=>x.source_base_sha='0'.repeat(40),x=>x.files[0].reason='',x=>x.files=null]){const bad=structuredClone(m);edit(bad.deductive_class_source_transitions);assert.ok(validate(bad).some(e=>e.startsWith('CLASS_')));}
});

// An epoch transition resolves source identity only; it cannot grant acceptance.
test('Lab 3C2b exact local transition preserves the authentic manifest and rejects forged declarations',()=>{
 const m=load(),prior=JSON.parse(auditGit('show','1ece6d3147c53e83e62b5e3df3d4cb603597f0b6:'+MANIFEST));
 for(const [k,v] of Object.entries(prior))assert.deepEqual(m[k],v,k);
 assert.deepEqual(validate(m),[]);
 for(const edit of [x=>x.external_release='AUTHORIZED',x=>x.authority=1,x=>x.global_acceptance=true,x=>x.files.pop(),x=>x.files.push(x.files[0]),x=>x.files[0].allowed_blob_sha='0'.repeat(40),x=>x.files[0].previous_active_blob_sha='0'.repeat(40),x=>x.source_base_tree='0'.repeat(40)]){const f=structuredClone(m);edit(f.local_direct_method_source_transition);assert.ok(validate(f).includes('LOCAL_TRANSITION_DECLARATION_DRIFT'));}
});
