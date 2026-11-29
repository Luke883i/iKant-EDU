#!/usr/bin/env node
/** K3 release candidate DoD source oracle. This never attests external OAuth,
 * live staging, release signature, a deployment, or independent acceptance. */
import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
const root=new URL('../',import.meta.url);
const read=path=>readFileSync(new URL(path,root),'utf8');
const ids=(prefix,n)=>Array.from({length:n},(_,i)=>prefix+String(i+1).padStart(2,'0'));
const required=[...ids('S',5),...ids('T',9),...ids('E',4)];
export function verifyK3ReleaseContract(c){
 const errors=[];
 if(c?.schema!=='ikant-k3-release-candidate-dod/1'||c?.authority!=='SUBORDINATE_TO_CANONICAL_K0_K5'||
    c?.base_main!=='38374dc27a26c661721b70c5c2ea67f2b229cbcc'||
    c?.base_tree!=='51834cde17d8a4bc48be9807f8bdf5dccff9cbd8'||
    c?.stage!=='K3.RELEASE_CANDIDATE')errors.push('K3R_SOURCE_PIN');
 if(c?.acceptance!=='STRICT_AND'||c?.global_k3!=='NOT_DEPLOYED'||
    c?.external_identity!=='BLOCKED_EXTERNAL'||c?.real_release!=='NOT_ATTESTED'||
    c?.release!=='NOT_AUTHORIZED'||c?.chatgpt!=='NOT_CONNECTED'||
    c?.restart_replay!=='EPHEMERAL_NOT_DURABLE')errors.push('K3R_FALSE_EXTERNAL_PASS');
 if(typeof c?.abstract_dod!=='string'||c.abstract_dod.length<220||
    typeof c?.global_engineering_dod!=='string'||c.global_engineering_dod.length<220)
    errors.push('K3R_GLOBAL_DOD_MISSING');
 const expectedGlobals=[['G_SOURCE','SOURCE',['I_PINNING','I_OWNERS']],
  ['G_RUNTIME','TARGET_RUNTIME',['I_BOOT','I_MCP','I_RECOVERY']],
  ['G_EXTERNAL','EXTERNAL',['I_EXTERNAL']]];
 if(JSON.stringify(c?.globals?.map(x=>[x.id,x.layer,x.intermediates]))!==JSON.stringify(expectedGlobals)||
    c.globals.some(x=>x.status!==(x.layer==='EXTERNAL'?'BLOCKED_EXTERNAL':'REQUIRES_NATIVE_ORACLES')))
  errors.push('K3R_GLOBAL_GRAPH');
 const expectedIntermediate=[
  ['I_PINNING','SOURCE',ids('S',3)],['I_OWNERS','SOURCE',['S04','S05']],
  ['I_BOOT','TARGET_RUNTIME',ids('T',3)],['I_MCP','TARGET_RUNTIME',['T04','T05','T06','T07']],
  ['I_RECOVERY','TARGET_RUNTIME',['T08','T09']],['I_EXTERNAL','EXTERNAL',ids('E',4)]];
 if(JSON.stringify(c?.intermediates?.map(x=>[x.id,x.layer,x.leaves]))!==JSON.stringify(expectedIntermediate))
  errors.push('K3R_INTERMEDIATE_GRAPH');
 if(JSON.stringify(c?.leaves?.map(x=>x.id))!==JSON.stringify(required))errors.push('K3R_LEAF_INVENTORY');
 for(const item of c?.leaves??[]){
  const allowed=['SOURCE','TARGET_RUNTIME','EXTERNAL'];
  if(!allowed.includes(item.layer)||item.status!==(item.layer==='EXTERNAL'?'BLOCKED_EXTERNAL':'REQUIRES_NATIVE_ORACLES'))
   errors.push('K3R_FALSE_LEAF:'+item.id);
  if(['owner','positive','negative','oracle','rollback'].some(k=>typeof item[k]!=='string'||item[k].length<(k==='owner'?10:18)))
   errors.push('K3R_UNTESTABLE_LEAF:'+item.id);
 }
 const deps=c?.dependencies;
 if(!deps?.reuse?.includes('src/m2-loopback.mjs')||!deps.reuse?.includes('scripts/k1-verify-build.mjs')||
    !deps.forbid?.includes('SECOND_WRITER')||!deps.forbid?.includes('PUBLIC_BIND'))
  errors.push('K3R_OWNER_DRIFT');
 return [...new Set(errors)];
}
export function verifyK3ReleaseFiles(){
 const errors=[];
 const c=JSON.parse(read('contracts/k3-release-candidate-dod.json'));
 errors.push(...verifyK3ReleaseContract(c));
 const roadmap=JSON.parse(read('contracts/canonical-roadmap.json')),
  r=roadmap.k3_release_candidate;
 if(roadmap.authority!=='SINGLE_LIVE_EXECUTION_PLAN'||roadmap.stop?.next!=='K1'||
    roadmap.stages?.find(s=>s.id==='K3')?.status!=='NOT_DEPLOYED'||
    roadmap.k3_hardening?.status!=='MERGED_PASS_SCOPED'||
    r?.schema!=='ikant-k3-local-release-candidate/1'||
    r?.authority!=='SUBORDINATE_TO_SINGLE_CANONICAL_ROADMAP'||
    r?.parent_main!==c.base_main||r?.parent_tree!==c.base_tree||
    r?.slice!==c.stage||r?.status!=='MERGED_PASS_SCOPED'||
    r?.merge_pr!==41||r?.merge_commit!=='d7630f615ab7a702cfb0b7bfb56b6098581ae8f3'||
    r?.merge_tree!=='094c44368816907fd970eeeabed253068ef4a6d7'||
    r?.contract!=='contracts/k3-release-candidate-dod.json'||
    r?.source_oracle!=='node scripts/k3-release-check.mjs'||
    r?.native_oracle!=='node --test test/k3-release-candidate.test.mjs'||
    r?.negative_oracle!=='node scripts/k3-release-mutants.mjs'||
    r?.source_scope!==c.source_scope||r?.global_k3!=='NOT_DEPLOYED'||
    r?.external_oauth!=='BLOCKED_EXTERNAL'||r?.public_ingress!=='NOT_DEPLOYED'||
    r?.signed_live_release!=='NOT_ATTESTED'||r?.rollback_real_image!=='NOT_RUN'||
    r?.human_release!=='NOT_GRANTED'||r?.no_second_roadmap!==true)
  errors.push('K3R_CANONICAL_ROADMAP_DRIFT');
 const ci=read('.github/workflows/ci.yml');
 for(const oracle of [c.oracles.source,c.oracles.falsification,c.oracles.native]){
  if(!ci.includes('run: '+oracle))errors.push('K3R_CI_GATE_MISSING:'+oracle);
 }
 const runtime=read('src/k3-release-candidate.mjs');
 for(const key of ["from './m2-loopback.mjs'","from './m2-identity.mjs'",
  "source_inventory:files.length","fail('SOURCE_BYTES_DRIFT')","fail('LOCAL_CONFIG_DENIED')",
  "status:'RUNNING_LOCAL_ONLY'","render:'NOT_DEPLOYED'"])
  if(!runtime.includes(key))errors.push('K3R_RUNTIME_OWNER_DRIFT');
 const guide=read('docs/MCP_RENDER_GATES.md');
 if(!guide.includes('K3.RELEASE_CANDIDATE')||!guide.includes('not a public Render service'))
  errors.push('K3R_RUNBOOK_MISSING');
 return [...new Set(errors)];
}
if(process.argv[1]===fileURLToPath(import.meta.url)){
 const errors=verifyK3ReleaseFiles();
 if(errors.length){console.error('K3_RELEASE_REFUTED '+errors.join(','));process.exitCode=1;}
 else console.log(JSON.stringify({schema:'ikant-k3-release-dod-check/1',
  result:'PASS_SCOPED_SOURCE_ONLY',global:3,intermediate:6,local:18,
  target:'K1_ARTIFACT_LOCAL_M2',external:'BLOCKED_EXTERNAL',deployment:'NOT_AUTHORIZED'}));
}
