#!/usr/bin/env node
/** One canonical K4 product contract: EDU Project, MCP client, bounded M1.
 * This is a SOURCE oracle; actual ChatGPT installation is EXTERNAL. */
import {readFileSync} from 'node:fs';
import {resolve,dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
const standardRoot=resolve(dirname(fileURLToPath(import.meta.url)),'..');
const rootArg=process.argv.find(x=>x.startsWith('--root='));
const root=rootArg?resolve(rootArg.slice('--root='.length)):standardRoot;
const read=path=>readFileSync(resolve(root,path),'utf8');
const json=path=>JSON.parse(read(path));
const expectedIds=[...Array.from({length:9},(_,i)=>`E${String(i+1).padStart(2,'0')}`),
 ...Array.from({length:5},(_,i)=>`M${String(i+1).padStart(2,'0')}`),
 ...Array.from({length:3},(_,i)=>`P${String(i+1).padStart(2,'0')}`)];
const intermediary=[
 ['I_E_INSTALL','K4.E',['E01','E02','E03']],
 ['I_E_EXEC','K4.E',['E04','E05']],
 ['I_E_COG','K4.E',['E06','E07']],
 ['I_E_UX','K4.E',['E08','E09']],
 ['I_M_CLIENT','K4.M',['M01','M02','M03']],
 ['I_M_RELIABILITY','K4.M',['M04','M05']],
 ['I_P_PARITY','K4.P',['P01','P02','P03']]
];
// Reviewed editorial equivalents; keep the two-product/four-route boundary
// and all original source markers within the same unique operative section.
export function k4RouteHeading(prompt){
 const headings=[...prompt.matchAll(/^## (?:Two products, four|2 products\/4) noninterchangeable routes$/gm)];
 if(headings.length!==1)return null;
 const heading=headings[0],body=prompt.slice(heading.index+heading[0].length).split(/^##[ \t]+/m)[0];
 return ['HOST_METHOD_ONLY','SESSION_CHAT_LOCAL_NODE','HOST_LANGUAGE_RELAY','LOCAL_MCP_SOFTWARE',
  'NO NATIVE CHATGPT HOOK','No observed runner => HOST_METHOD_ONLY'].every(s=>body.includes(s))?heading[0]:null;
}
export function verifyK4DualContract(c){
 const errors=[];
 if(c?.schema!=='ikant-k4-dual-surface-dod/1'||c?.authority!=='SUBORDINATE_TO_CANONICAL_K0_K5'||
  c?.base_main!=='d7630f615ab7a702cfb0b7bfb56b6098581ae8f3'||
  c?.base_tree!=='094c44368816907fd970eeeabed253068ef4a6d7')errors.push('K4_SOURCE_BASE_DRIFT');
 if(c?.acceptance!=='STRICT_AND_NO_WEIGHTING'||c?.global_result!=='NOT_CONNECTED'||
  c?.external!=='BLOCKED_EXTERNAL'||c?.human_release!=='NOT_GRANTED'||
  c?.next_safe_slice!=='K4.EDU_PROJECT_FIELD_ACCEPTANCE')errors.push('K4_GLOBAL_FALSE_PASS');
 if(typeof c?.abstract_dod!=='string'||c.abstract_dod.length<250||
  typeof c?.global_engineering_dod!=='string'||c.global_engineering_dod.length<400||
  !c.global_engineering_dod.includes('K4.E AND K4.M AND K4.P'))errors.push('K4_GLOBAL_DOD_MISSING');
 const expectedGlobal=[
  ['K4.E',['I_E_INSTALL','I_E_EXEC','I_E_COG','I_E_UX'],false],
  ['K4.M',['I_M_CLIENT','I_M_RELIABILITY'],true],
  ['K4.P',['I_P_PARITY'],false]
 ];
 if(JSON.stringify(c?.global_gates?.map(g=>[g.id,g.intermediates,g.requires_k3]))!==JSON.stringify(expectedGlobal)||
   c?.global_gates?.some(g=>g.status!=='BLOCKED_EXTERNAL'))errors.push('K4_GATE_COVERAGE_OR_DEPENDENCY');
 const e=c?.global_gates?.[0],m=c?.global_gates?.[1];
 if(e?.requires?.includes('K3_SIGNED_TLS_STAGING')||e?.requires?.includes('K2_OAUTH_REAL')||
    !m?.requires?.includes('K2_OAUTH_REAL')||!m?.requires?.includes('K3_SIGNED_TLS_STAGING'))
  errors.push('K4_FALSE_EDU_RENDER_DEPENDENCY');
 if(JSON.stringify(c?.intermediates?.map(x=>[x.id,x.gate,x.leaves]))!==JSON.stringify(intermediary))
  errors.push('K4_INTERMEDIATE_GRAPH_DRIFT');
 if(JSON.stringify(c?.leaves?.map(x=>x.id))!==JSON.stringify(expectedIds))errors.push('K4_LEAF_COVERAGE_DRIFT');
 const leafIds=new Set(expectedIds);
 for(const leaf of c?.leaves??[]){
  if(!leafIds.has(leaf.id)||!['SOURCE','TARGET_RUNTIME','EXTERNAL'].includes(leaf.layer)||
      leaf.status!==(leaf.layer==='EXTERNAL'?'BLOCKED_EXTERNAL':'REQUIRES_TARGET_NATIVE_ORACLE'))
   errors.push('K4_LEAF_FALSE_PASS:'+leaf.id);
  if(['owner','positive','negative','oracle','rollback'].some(k=>typeof leaf[k]!=='string'||leaf[k].length<(k==='owner'?10:18)))
   errors.push('K4_LEAF_ORACLE_MISSING:'+leaf.id);
 }
 if(c?.leaves?.find(x=>x.id==='M05')?.negative?.includes('Ephemeral restart')!==true||
    c?.leaves?.find(x=>x.id==='P01')?.positive?.includes('excluding UI, K2 commands')!==true)
  errors.push('K4_RESTART_OR_SCOPE_OVERCLAIM');
 for(const n of Array.from({length:9},(_,i)=>`F${String(i+1).padStart(2,'0')}`)){
  const refs=c?.finding_coverage?.[n];
  if(!Array.isArray(refs)||!refs.length||refs.some(x=>!leafIds.has(x)&&!['K4.E','K4.M','K4.P'].includes(x)))
   errors.push('K4_FINDING_NOT_RECONCILED:'+n);
 }
 if(!c?.source_owners?.includes('src/session-chat.mjs')||
    !c?.source_owners?.includes('src/m2-loopback.mjs')||
    !c?.explicit_nonclaims?.includes('M1_FULL_FEATURE_PARITY')||
    !c?.explicit_nonclaims?.includes('DURABLE_REPLAY_AFTER_EPHEMERAL_RESTART'))
  errors.push('K4_OWNER_OR_AUTHORITY_DRIFT');
 return [...new Set(errors)];
}
export function verifyK4DualFiles(){
 const errors=[];
 const c=json('contracts/k4-dual-surface-dod.json');
 errors.push(...verifyK4DualContract(c));
 const profile=json('contracts/k4-plugin-project-ux-parity.json').mcp_apps;
 if(profile?.authority!==0||profile?.status!=='REQUIRES_TARGET_NATIVE_ORACLE_AND_BLOCKED_EXTERNAL'||
    profile?.profile!=='P1_CURRENT_VIEW_CANDIDATE'||profile?.cognitive_tools!==1||
    profile?.canonical_ui_resources!==1||profile?.new_cognitive_writers!==0||
    JSON.stringify(profile?.headless_tools)!==JSON.stringify(['ikant_turn'])||
    JSON.stringify(profile?.ui_tools)!==JSON.stringify(['ikant_turn','ikant_render'])||
    !profile?.external?.some(s=>s.includes('Official SDK UI interoperability')&&s.includes('owner P1/P2 decision'))||
    !profile?.limits?.some(s=>s.includes('no durable continuity or cross-restart exactly-once')))
  errors.push('K4_MCP_APPS_PROFILE_DRIFT');
 const roadmap=json('contracts/canonical-roadmap.json');
 const k4=roadmap.stages?.find(s=>s.id==='K4');
 const p=roadmap.k4_dual_surface;
 if(roadmap.authority!=='SINGLE_LIVE_EXECUTION_PLAN'||roadmap.stages?.length!==6||
  roadmap.stop?.first_open_and!=='K1:R01_PUBLIC_RECEIPT'||k4?.status!=='NOT_CONNECTED'||
  !k4?.covers?.includes('EDU_PROJECT_REAL_DELIVERY')||!k4?.covers?.includes('M2_GLOBAL')||
  !k4?.positive?.includes('K4.E:')||!k4?.positive?.includes('K4.M:')||!k4?.positive?.includes('K4.P:')||
  p?.schema!=='ikant-k4-dual-surface-roadmap/1'||p?.contract!=='contracts/k4-dual-surface-dod.json'||
  p?.base_main!==c.base_main||p?.base_tree!==c.base_tree||
  p?.status!=='CANDIDATE_SOURCE_AND_RUNTIME_PROOFS_ONLY'||p?.edu_requires_k3!==false||
  p?.mcp_requires_k3!==true||p?.global_k4!=='NOT_CONNECTED'||
  p?.first_next_slice!==c.next_safe_slice||p?.release_authority!=='NOT_GRANTED')
  errors.push('K4_CANONICAL_PRODUCT_ERASURE');
 if(roadmap.k3_release_candidate?.status!=='MERGED_PASS_SCOPED'||
  roadmap.k3_release_candidate?.merge_pr!==41||
  roadmap.k3_release_candidate?.merge_commit!=='d7630f615ab7a702cfb0b7bfb56b6098581ae8f3'||
  roadmap.k3_release_candidate?.merge_tree!=='094c44368816907fd970eeeabed253068ef4a6d7'||
  roadmap.stages?.find(s=>s.id==='K3')?.status!=='NOT_DEPLOYED')
  errors.push('K4_PR41_MERGE_OR_GLOBAL_DRIFT');
 const prompt=read('project/PROMPT.md');
 if(Buffer.byteLength(prompt)>8000||!k4RouteHeading(prompt))
  errors.push('K4_EDU_SURFACE_OR_HOOK_DRIFT');
 const install=read('project/INSTALL_SESSION_CHAT.md');
 if(!install.includes('One manual handoff')||!install.includes('independently verify digest')&&
    !install.includes('independent digest')||!install.includes('K2 local command lane'))
  errors.push('K4_EDU_HANDOFF_OWNER_DRIFT');
 const session=read('src/session-chat.mjs'),mcp=read('src/m2-loopback.mjs');
 if(!session.includes("raw=await (request?.event==='k2_command'?runtime.command(request):runtime.turn(request));")||
  !session.includes("native_chat_delivery:'NOT_ATTESTED'")||
  !mcp.includes("name:'ikant_turn'")||!mcp.includes("if(body.params.name!=='ikant_turn')")||
  mcp.includes('k2_command'))errors.push('K4_ADAPTER_BOUNDARY_DRIFT');
 const m1=json('contracts/m1-turn-parity.json').scope;
 if(!m1?.outside_common_parity?.includes('ChatGPT_UI')||
  !m1.outside_common_parity.includes('MCP_other_tools')||
  !m1.outside_common_parity.includes('K2_explicit_command_lane')||
  !m1.outside_common_parity.includes('remote_OAuth')||
  !m1.included.includes('text_only'))errors.push('K4_M1_FULL_PARITY_FORGED');
 const docs=read('docs/EDU_PROJECT_ACCEPTANCE.md');
 if(!docs.includes('K4.EDU_PROJECT_FIELD_ACCEPTANCE')||
  !docs.includes('NOT_ATTESTED')||!docs.includes('NO_NATIVE_HOOK')||
  !docs.includes('K4.M')||!docs.includes('K4.P'))
  errors.push('K4_NEXT_SLICE_RUNBOOK_MISSING');
 const ci=read('.github/workflows/ci.yml');
 for(const cmd of [p.source_oracle,p.native_oracle,p.negative_oracle])
  if(!ci.includes('run: '+cmd))errors.push('K4_CI_GATE_MISSING:'+cmd);
 return [...new Set(errors)];
}
if(process.argv[1]===fileURLToPath(import.meta.url)){
 try{const errors=verifyK4DualFiles();
  if(errors.length){console.error('K4_DUAL_REFUTED '+errors.join(','));process.exitCode=1;}
  else console.log(JSON.stringify({schema:'ikant-k4-dual-surface-check/1',status:'PASS_SCOPED_SOURCE_ONLY',
   global_gates:3,intermediates:7,local_leaves:17,edu:'BLOCKED_EXTERNAL',mcp:'BLOCKED_EXTERNAL',
   parity:'PASS_SCOPED_COMMON_TEXT_ONLY',next:'K4.EDU_PROJECT_FIELD_ACCEPTANCE'}));
 }catch(e){console.error('K4_DUAL_REFUTED '+String(e?.message??e));process.exitCode=1;}
}
