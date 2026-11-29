#!/usr/bin/env node
/** K3.HARDEN is an evidence graph under the existing canonical roadmap.
 * No source receipt, test or local readiness authorizes public deployment. */
import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
const root=new URL('../',import.meta.url);
const source=path=>readFileSync(new URL(path,root),'utf8');
const required=[...Array.from({length:4},(_,n)=>'S0'+(n+1)),
 ...Array.from({length:6},(_,n)=>'T0'+(n+1)),...Array.from({length:4},(_,n)=>'E0'+(n+1))];
export function verifyK3Hardening(c){
 const errors=[];
 if(c?.schema!=='ikant-k3-staging-hardening-dod/1'||c?.authority!=='SUBORDINATE_TO_CANONICAL_K0_K5'||
    c?.base_main!=='b4b87d4e87689ca02db13aa73c847cd2f89089bc'||
    c?.base_tree!=='16b44d8a21fc55e560c6a1d6802d67ac9f2806b6')errors.push('BASE_OR_AUTHORITY');
 if(c?.stage!=='K3.HARDEN'||c?.acceptance!=='STRICT_AND'||
    c?.global_status!=='BLOCKED_EXTERNAL_NOT_DEPLOYED'||c?.release!=='NOT_AUTHORIZED')errors.push('FALSE_GLOBAL_PASS');
 if(c?.exclusions?.restart_idempotency!=='NOT_ATTESTED'||c.exclusions.public_release!=='NOT_AUTHORIZED'||
    c.exclusions.native_chatgpt!=='NOT_CONNECTED')errors.push('FALSE_RESTART_CLAIM');
 const global=c?.globals??[];
 if(JSON.stringify(global.map(x=>[x.id,x.layer,x.intermediates]))!==JSON.stringify([
  ['G_SOURCE','SOURCE',['I_SOURCE']],['G_RUNTIME','TARGET_RUNTIME',['I_READY','I_REPLAY']],
  ['G_EXTERNAL','EXTERNAL',['I_EXTERNAL_ID','I_EXTERNAL_DEPLOY']]
 ]))errors.push('GLOBAL_AND_DRIFT');
 if(global.some(x=>x.status!==(x.layer==='EXTERNAL'?'BLOCKED_EXTERNAL':'REQUIRES_NATIVE_ORACLES')))errors.push('FALSE_GLOBAL_LEAF');
 const intermediate=c?.intermediates??[],leaves=c?.leaves??[];
 if(intermediate.length!==5||new Set(intermediate.map(x=>x.id)).size!==5)errors.push('INTERMEDIATE_SET');
 if(JSON.stringify(leaves.map(x=>x.id))!==JSON.stringify(required))errors.push('LEAF_INVENTORY');
 const seen=[];
 for(const i of intermediate){
  for(const leaf of i.leaves??[]){seen.push(leaf);
   if(leaves.find(x=>x.id===leaf)?.layer!==i.layer)errors.push('LEAF_LAYER:'+leaf);
  }
 }
 if(JSON.stringify([...seen].sort())!==JSON.stringify([...required].sort()))errors.push('MISSING_LEAF');
 for(const l of leaves){
  if(typeof l.owner!=='string'||l.owner.length<10||!l.positive?.length||!l.negative?.length||!l.oracle?.length||!l.rollback?.length)
   errors.push('UNTESTABLE_LEAF:'+l.id);
  if(l.status!==(l.layer==='EXTERNAL'?'BLOCKED_EXTERNAL':'REQUIRES_NATIVE_ORACLES'))errors.push('FALSE_ACCEPTANCE:'+l.id);
 }
 if(typeof c?.abstract_dod!=='string'||c.abstract_dod.length<180||
    typeof c?.global_engineering_dod!=='string'||c.global_engineering_dod.length<180)errors.push('DOD_INCOMPLETE');
 return [...new Set(errors)];
}
export function verifyK3HardeningFiles(){
 const errors=[];
 const c=JSON.parse(source('contracts/k3-staging-hardening-dod.json'));
 errors.push(...verifyK3Hardening(c));
 const canonical=JSON.parse(source('contracts/canonical-roadmap.json'));
 if(canonical.authority!=='SINGLE_LIVE_EXECUTION_PLAN'||canonical.k3_hardening?.contract!=='contracts/k3-staging-hardening-dod.json'||
    canonical.k3_hardening?.status!=='MERGED_PASS_SCOPED'||
    canonical.k3_hardening?.merge_commit!=='0a86f6ba4791450d3fc7c00f7e1d164cbd8671a8'||
    canonical.k3_hardening?.postmerge_ci?.runtime_witness!=='PASS_SCOPED_GITHUB_CI'||
    canonical.stages.find(x=>x.id==='K3')?.status!=='NOT_DEPLOYED'||
    canonical.k3_preflight.status!=='MERGED_PASS_SCOPED'||
    canonical.local_delivery.current_candidate.status!=='MERGED_PASS_SCOPED')errors.push('CANONICAL_ROADMAP_DRIFT');
 const ci=source('.github/workflows/ci.yml');
 for(const cmd of ['node scripts/k3-hardening-check.mjs','node scripts/k3-hardening-mutants.mjs'])
  if(!ci.includes(cmd))errors.push('CI_GATE_MISSING:'+cmd);
 const loopback=source('src/m2-loopback.mjs');
 if(!loopback.includes("if(!healthy||active>=maxInFlight){send(503,{ready:false});return;}")||
    !loopback.includes('if(host!==\'127.0.0.1\')'))errors.push('READINESS_OWNER_DRIFT');
 const guide=source('docs/MCP_RENDER_GATES.md');
 if(!guide.includes("MCP_PROTOCOL_VERSION='2026-07-28'"))errors.push('PROTOCOL_DOC_DRIFT');
 const installation=source('project/INSTALL_SESSION_CHAT.md');
 if(!installation.includes('Repository visibility is PUBLIC')||installation.includes('Repository visibility is PRIVATE'))errors.push('VISIBILITY_DOC_DRIFT');
 return [...new Set(errors)];
}
if(process.argv[1]===fileURLToPath(import.meta.url)){
 const errors=verifyK3HardeningFiles();
 if(errors.length){console.error('K3_HARDEN_REFUTED '+errors.join(','));process.exitCode=1;}
 else console.log(JSON.stringify({schema:'ikant-k3-hardening-check/1',source:'PASS_SCOPED_SOURCE_ONLY',
  globals:3,intermediates:5,leaves:14,external:'BLOCKED_EXTERNAL',release:'NOT_AUTHORIZED'}));
}
