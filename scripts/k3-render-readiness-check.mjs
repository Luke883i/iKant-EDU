#!/usr/bin/env node
// Source-only AND contract for a sealed Render deployment route.
// A passing contract never attests actual Render, OAuth or ChatGPT execution.
import {readFileSync} from 'node:fs';
import {resolve,dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
const base=resolve(dirname(fileURLToPath(import.meta.url)),'..');
const rootArg=process.argv.find(x=>x.startsWith('--root='));
const root=rootArg?resolve(rootArg.slice(7)):base;
const read=p=>readFileSync(resolve(root,p),'utf8');
const obj=p=>JSON.parse(read(p));
const groups=[['I_BLUEPRINT',['S01','S04']],['I_PROVENANCE',['S02','S03']],
 ['I_SEALED',['T01']],['I_ADMISSION',['T02','T03']],
 ['I_BOUNDARY',['T04','T05','T06']],['I_EXTERNAL',['X01','X02','X03','X04']]];
const layers=[['SOURCE',['S01','S02','S03','S04']],
 ['TARGET_RUNTIME',['T01','T02','T03','T04','T05','T06']],
 ['EXTERNAL',['X01','X02','X03','X04']]];
export function checkRenderContract({rootDir=root}={}){
 const rd=p=>readFileSync(resolve(rootDir,p),'utf8');
 const json=p=>JSON.parse(rd(p));
 const e=[];
 let c,roadmap;
 try{c=json('contracts/k3-render-deployment-readiness-dod.json');roadmap=json('contracts/canonical-roadmap.json');}
 catch{return ['RENDER_CONTRACT_MISSING'];}
 if(c.schema!=='ikant-k3-render-deployment-readiness-dod/1'||c.authority!=='SUBORDINATE_TO_CANONICAL_K0_K5'||
   c.base_head!=='2192e4479e2bf737ffb634094e9d40d777d87f2f'||
   c.base_tree!=='5625f9db9afe8386804c756d65c5509eff81a62c'||
   c.slice!=='K3.RENDER_DEPLOYMENT_READINESS')e.push('RENDER_SOURCE_PIN_DRIFT');
 if(c.acceptance!=='STRICT_SOURCE_AND_RUNTIME_AND_EXTERNAL'||
   c.abstract_dod?.length<200||c.global_engineering_dod?.length<250||
   !c.global_engineering_dod.includes('SOURCE AND TARGET_RUNTIME AND EXTERNAL'))e.push('RENDER_GLOBAL_DOD_MISSING');
 if(JSON.stringify(c.global_gates?.map(x=>[x.id,x.leaves,x.status]))!==
    JSON.stringify(layers.map(([id,leaves])=>[id,leaves,id==='EXTERNAL'?'BLOCKED_EXTERNAL':'REQUIRES_TARGET_NATIVE_ORACLE'])))
    e.push('RENDER_AND_GATE_DRIFT');
 if(JSON.stringify(c.intermediates?.map(x=>[x.id,x.leaves]))!==JSON.stringify(groups))
    e.push('RENDER_INTERMEDIATE_GRAPH_DRIFT');
 const expected=layers.flatMap(([,ids])=>ids);
 if(JSON.stringify(c.leaves?.map(x=>x.id))!==JSON.stringify(expected))e.push('RENDER_LEAF_GRAPH_DRIFT');
 const groupMap=new Map(groups.flatMap(([id,ids])=>ids.map(x=>[x,id])));
 for(const leaf of c.leaves??[]){
  const layer=layers.find(([,ids])=>ids.includes(leaf.id))?.[0];
  if(leaf.layer!==layer||leaf.intermediate!==groupMap.get(leaf.id)||
     leaf.status!==(layer==='EXTERNAL'?'BLOCKED_EXTERNAL':'REQUIRES_TARGET_NATIVE_ORACLE')||
     ['owner','positive','negative','oracle','rollback'].some(k=>!leaf[k]||leaf[k].length<(k==='owner'?8:15)))
      e.push('RENDER_LEAF_UNATTESTED_OR_OWNER_MISSING:'+leaf.id);
 }
 if(c.global_k3!=='NOT_DEPLOYED'||c.global_k4!=='NOT_CONNECTED'||
  c.external_identity!=='BLOCKED_EXTERNAL'||c.real_deployment!=='NOT_RUN'||
  c.signed_live_digest!=='NOT_ATTESTED'||c.live_image_rollback!=='NOT_RUN'||
  c.human_release!=='NOT_GRANTED'||c.next_safe_step!=='K3.STAGING_EXTERNAL_GATE'||
  Object.entries(c.invariants??{}).some(([key,value])=>key==='ephemeral_restart_not_durable'||key==='no_second_roadmap'?value!==true:value!==false))
   e.push('RENDER_FALSE_EXTERNAL_PASS');
 const p=roadmap.k3_render_readiness;
 if(roadmap.authority!=='SINGLE_LIVE_EXECUTION_PLAN'||roadmap.stages?.length!==6||
    roadmap.stages[3]?.status!=='NOT_DEPLOYED'||roadmap.stages[4]?.status!=='NOT_CONNECTED'||
    roadmap.stop?.first_open_and!=='K1:R01_PUBLIC_RECEIPT'||
    p?.schema!=='ikant-k3-render-readiness-overlay/1'||
    p?.authority!=='SUBORDINATE_TO_SINGLE_CANONICAL_ROADMAP'||
    p?.base_head!==c.base_head||p?.base_tree!==c.base_tree||
    p?.contract!=='contracts/k3-render-deployment-readiness-dod.json'||
    p?.status!=='CANDIDATE_SOURCE_AND_RUNTIME_ONLY'||
    p?.default_admission!=='SEALED_MCP_503'||p?.deployment!=='NOT_RUN'||
    p?.live_signed_release!=='NOT_ATTESTED'||p?.external_oauth!=='BLOCKED_EXTERNAL'||
    p?.k3_global!=='NOT_DEPLOYED'||p?.k4_global!=='NOT_CONNECTED'||
    p?.user_reported_edu!=='DONE_REPORTED_NOT_INDEPENDENTLY_ATTESTED'||
    p?.next_external_step!=='K3.STAGING_EXTERNAL_GATE'||p?.no_second_roadmap!==true)
    e.push('RENDER_CANONICAL_OVERLAY_DRIFT');
 const blueprint=rd('render.yaml');
 for(const s of ['type: web','runtime: node','branch: main','buildCommand: npm ci --ignore-scripts',
  'startCommand: node src/render-ingress.mjs','healthCheckPath: /healthz',
  'autoDeployTrigger: off','numInstances: 1','maxShutdownDelaySeconds: 30'])
  if(!blueprint.includes(s))e.push('RENDER_BLUEPRINT_UNSAFE_OR_INCOMPLETE:'+s);
 if(/private.?key|BEGIN PRIVATE|autoDeployTrigger: (?:commit|checksPass)|generateValue:\s*true/i.test(blueprint)||
  blueprint.includes('IKANT_RENDER_MCP_MODE:'))e.push('RENDER_SECRET_OR_AUTOADMIT');
 if(rd('.node-version').trim()!=='22.22.0')e.push('RENDER_NODE_PIN_DRIFT');
 const source=rd('src/render-ingress.mjs');
 for(const [snippet,error] of [
  ["env.IKANT_RENDER_MCP_MODE??'sealed'",'RENDER_SEAL_DEFAULT_MISSING'],
  ["if(policy.mode==='sealed'){respond(res,503",'RENDER_SEALED_MCP_GUARD_REMOVED'],
  ["expectedHead!==sourceHead",'RENDER_SOURCE_PIN_GUARD_REMOVED'],
  ["env.IKANT_RENDER_OPERATOR_ACK!=='EXTERNAL_REVIEW_REQUIRED_AND_ACCEPTED_BY_OPERATOR'",'RENDER_OPERATOR_GATE_REMOVED'],
  ["if(req.headers.host?.toLowerCase()!==policy.publicHostname)",'RENDER_HOST_GUARD_REMOVED'],
  ["if(req.headers.origin&&!policy.allowedOrigins.includes(req.headers.origin))",'RENDER_ORIGIN_GUARD_REMOVED'],
  ["allowed.has(key)",'RENDER_PROXY_HEADER_ALLOWLIST_REMOVED'],
  ["if(size>MAX_BODY)throw ERR('BODY_LIMIT')",'RENDER_BODY_CAP_REMOVED'],
  ["host:'127.0.0.1'",'RENDER_LOOPBACK_OWNER_MISSING'],
  ["maxClients:64,maxInFlight:4",'RENDER_CAPACITY_BOUNDS_REMOVED'],
  ["mcpTools:gateway?gateway.exposedTools:[]",'RENDER_ONE_TOOL_SCOPE_LOST']]){
   if(!source.includes(snippet))e.push(error);
 }
 const legacy=rd('src/m2-loopback.mjs');
 if(!legacy.includes("if(host!=='127.0.0.1')throw new TypeError('M2_PUBLIC_BIND_FORBIDDEN')")||
    !legacy.includes("if(body.params.name!=='ikant_turn')"))e.push('RENDER_M2_OWNER_OR_MINIMALITY_LOST');
 const guide=rd('docs/MCP_RENDER_GATES.md');
 if(!guide.includes('DEFAULT_SEALED_NOT_DEPLOYED')||!guide.includes('K3.RENDER_DEPLOYMENT_READINESS')||
  !guide.includes('NOT a cryptographic receipt')||!guide.includes('K3 global remains `NOT_DEPLOYED`'))
  e.push('RENDER_BOUNDARY_DOC_DRIFT');
 const readme=rd('README.md');
 if(!readme.includes('[Blueprint](render.yaml)')||!rd('docs/INDEX.md').includes('Render deployment-ready sealed Blueprint'))
   e.push('RENDER_PRODUCT_REPO_DISCOVERY_MISSING');
 const ci=rd('.github/workflows/ci.yml');
 for(const cmd of ['node scripts/k3-render-readiness-check.mjs',
  'node --test test/render-ingress.test.mjs','node scripts/k3-render-readiness-mutants.mjs'])
  if(!ci.includes('run: '+cmd))e.push('RENDER_CI_GATE_MISSING:'+cmd);
 return [...new Set(e)];
}
if(process.argv[1]===fileURLToPath(import.meta.url)){
 try{const errors=checkRenderContract();
  if(errors.length){console.error('K3_RENDER_REFUTED '+errors.join(','));process.exitCode=1;}
  else console.log(JSON.stringify({schema:'ikant-k3-render-readiness-check/1',
   status:'PASS_SCOPED_SOURCE_ONLY',globals:3,intermediates:6,leaves:14,
   mode:'SEALED_DEFAULT',k3:'NOT_DEPLOYED',external:'BLOCKED_EXTERNAL'}));}
 catch(e){console.error('K3_RENDER_REFUTED '+String(e?.message??e));process.exitCode=1;}
}
