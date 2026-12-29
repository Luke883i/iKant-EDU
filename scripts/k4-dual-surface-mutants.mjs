#!/usr/bin/env node
/** Preserve domain-owned source lesions; reuse only isolated execution. */
import {fileURLToPath} from 'node:url';
import {resolve,dirname} from 'node:path';
import {runGitPhysicalMutants} from './physical-counterexample-laboratory.mjs';
import {readFileSync} from 'node:fs';
import {k4RouteHeading} from './k4-dual-surface-check.mjs';
const root=resolve(dirname(fileURLToPath(import.meta.url)),'..');
const file='contracts/k4-dual-surface-dod.json',roadmap='contracts/canonical-roadmap.json';
const routeHeading=k4RouteHeading(readFileSync(resolve(root,'project/PROMPT.md'),'utf8'));
if(!routeHeading)throw Error('K4_EDU_SURFACE_OR_HOOK_DRIFT');
const mutations=[
 {id:'UI_SECOND_COGNITIVE_TOOL',file:'contracts/k4-plugin-project-ux-parity.json',transform:x=>{x.mcp_apps.cognitive_tools=2;return x;},expected:'K4_MCP_APPS_PROFILE_DRIFT'},
 {id:'UI_EXTERNAL_FALSE_PASS',file:'contracts/k4-plugin-project-ux-parity.json',transform:x=>{x.mcp_apps.status='PASS';return x;},expected:'K4_MCP_APPS_PROFILE_DRIFT'},
 {id:'UI_HEADLESS_SCOPE_DRIFT',file:'contracts/k4-plugin-project-ux-parity.json',transform:x=>{x.mcp_apps.headless_tools.push('ikant_render');return x;},expected:'K4_MCP_APPS_PROFILE_DRIFT'},
 {id:'EDU_DEPENDS_ON_RENDER',file,transform:x=>{x.global_gates[0].requires_k3=true;return x;},expected:'K4_GATE_COVERAGE_OR_DEPENDENCY'},
 {id:'REAL_IDENTITY_DROPPED_FROM_MCP',file,transform:x=>{x.global_gates[1].requires=x.global_gates[1].requires.filter(i=>i!=='K2_OAUTH_REAL');return x;},expected:'K4_FALSE_EDU_RENDER_DEPENDENCY'},
 {id:'DUAL_SURFACE_GATE_ERASED',file,transform:x=>{x.global_gates.pop();return x;},expected:'K4_GATE_COVERAGE_OR_DEPENDENCY'},
 {id:'EDU_PROJECT_FALSE_SUCCESS',file,transform:x=>{x.leaves.find(y=>y.id==='E03').status='PASS_SCOPED';return x;},expected:'K4_LEAF_FALSE_PASS'},
 {id:'REAL_CHATGPT_WITNESS_OMITTED',file,transform:x=>{x.leaves=x.leaves.filter(y=>y.id!=='E05');return x;},expected:'K4_LEAF_COVERAGE_DRIFT'},
 {id:'M1_ALL_FEATURES_CLAIMED',file,transform:x=>{x.leaves.find(y=>y.id==='P01').positive='Every user feature is identically available in both products.';return x;},expected:'K4_RESTART_OR_SCOPE_OVERCLAIM'},
 {id:'EPHEMERAL_RESTART_MISREPRESENTED',file,transform:x=>{x.leaves.find(y=>y.id==='M05').negative='Durable replay is automatic after restart.';return x;},expected:'K4_RESTART_OR_SCOPE_OVERCLAIM'},
 {id:'M1_K2_BOUNDARY_DELETED',file:'contracts/m1-turn-parity.json',transform:x=>{x.scope.outside_common_parity=x.scope.outside_common_parity.filter(y=>y!=='K2_explicit_command_lane');return x;},expected:'K4_M1_FULL_PARITY_FORGED'},
 {id:'PROJECT_PROMPT_MODE_OVERCLAIM',file:'project/PROMPT.md',replace:[routeHeading,'## Four interchangeable products'],expected:'K4_EDU_SURFACE_OR_HOOK_DRIFT'},
 {id:'PRIVATE_MCP_TOOL_EXPOSED',file:'src/m2-loopback.mjs',replace:["name:'ikant_turn'","name:'ikant_export'"],expected:'K4_ADAPTER_BOUNDARY_DRIFT'},
 {id:'K2_INGRESS_REMOVED',file:'src/session-chat.mjs',replace:["raw=await (request?.event==='k2_command'?runtime.command(request):runtime.turn(request));","raw=await (request?.event==='not_k2_command'?runtime.command(request):runtime.turn(request));"],expected:'K4_ADAPTER_BOUNDARY_DRIFT'},
 {id:'K4_EDU_CROSSWALK_REMOVED',file:roadmap,transform:x=>{x.stages[4].covers=x.stages[4].covers.filter(y=>y!=='EDU_PROJECT_REAL_DELIVERY');return x;},expected:'K4_CANONICAL_PRODUCT_ERASURE'},
 {id:'PR41_MERGE_FORGED',file:roadmap,transform:x=>{x.k3_release_candidate.merge_commit='f'.repeat(40);return x;},expected:'K4_PR41_MERGE_OR_GLOBAL_DRIFT'},
 {id:'FIELD_WITNESS_DOC_ERASED',file:'docs/EDU_PROJECT_ACCEPTANCE.md',replace:['K4.EDU_PROJECT_FIELD_ACCEPTANCE','K4.UNKNOWN'],expected:'K4_NEXT_SLICE_RUNBOOK_MISSING'},
 {id:'CI_VOTING_GATE_REMOVED',file:'.github/workflows/ci.yml',replace:['run: node scripts/k4-dual-surface-mutants.mjs','run: echo DISABLED'],expected:'K4_CI_GATE_MISSING'}
];

const {survivors,killed}=runGitPhysicalMutants({root,mutations,
 checker:'scripts/k4-dual-surface-check.mjs',tempPrefix:'ikant-k4-dual-git-'});
const result={schema:'ikant-k4-dual-physical-mutations/1',total:mutations.length,
 killed:killed.length,survivors:survivors.map(({id,...rest})=>({mutant:id,...rest}))};
console.log(JSON.stringify(result));
if(survivors.length)process.exitCode=1;
