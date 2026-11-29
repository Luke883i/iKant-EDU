#!/usr/bin/env node
// K3 post-PR44 measurable contract check, SOURCE only. No deployment, OAuth,
// ChatGPT connection, human approval or signed live image is asserted.
import {readFileSync} from 'node:fs';
import {resolve,dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
const defaultRoot=resolve(dirname(fileURLToPath(import.meta.url)),'..');
const root=process.argv.find(a=>a.startsWith('--root='))?.slice(7)??defaultRoot;
const rd=p=>readFileSync(resolve(root,p),'utf8');
const js=p=>JSON.parse(rd(p));
export function checkPost44({dir=root}={}){
 const read=p=>readFileSync(resolve(dir,p),'utf8');
 const json=p=>JSON.parse(read(p));
 const e=[];
 let c,canon;
 try{c=json('contracts/k3-post44-minimal-deploy-dod.json');canon=json('contracts/canonical-roadmap.json');}
 catch{return ['POST44_CONTRACT_MISSING'];}
 const phases=[['SEALED_RENDER',['P01','P02','P03','P04']],
  ['OAUTH_RESOURCE_SERVER',['A01','A02','A03','A04']],
  ['LIVE_ACCEPTANCE',['E01','E02','E03','E04']],
  ['RELIABLE_PRODUCT',['O01','O02']]];
 const ids=phases.flatMap(x=>x[1]);
 if(c.schema!=='ikant-k3-post44-minimal-deploy-dod/1'||
  c.authority!=='SUBORDINATE_TO_CANONICAL_K0_K5_NOT_SECOND_ROADMAP'||
  c.baseline?.head!=='aad9b720359211f8231bf33d84ea519e0fffc1c4'||
  c.baseline?.tree!=='3a624c3df6bb45c800c4cb3c1ed563f14887f39b'||
  c.abstract_dod?.length<200||c.engineering_dod?.length<200||
  c.semantics?.operator!=='AND'||c.semantics?.no_weighted_score!==true||
  c.semantics?.no_external_inference!==true||
  c.semantics?.new_core!==false||c.semantics?.new_writer!==false||
  c.semantics?.new_mcp_tools!==false)e.push('POST44_GLOBAL_DOD_DRIFT');
 if(JSON.stringify(c.goals?.map(x=>[x.id,x.leaves]))!==JSON.stringify(phases)||
  c.goals?.length!==4||c.goals?.[3]?.optional!==true||
  c.goals?.[2]?.requires?.includes('OAUTH_RESOURCE_SERVER')!==true)
  e.push('POST44_LATTICE_DRIFT');
 if(JSON.stringify(c.leaves?.map(x=>x.id))!==JSON.stringify(ids)||
  new Set(c.intermediates?.flatMap(x=>x.leaves)??[]).size!==ids.length||
  c.intermediates?.flatMap(x=>x.leaves).length!==ids.length)
  e.push('POST44_LATTICE_DRIFT');
 for(const leaf of c.leaves??[]){
  if(!['SOURCE','TARGET_RUNTIME','EXTERNAL','OPTIONAL'].includes(leaf.layer)||
   leaf.required!==!leaf.id.startsWith('O')||
   ['owner','metric','negative','oracle','rollback','positive'].some(k=>typeof leaf[k]!=='string'||leaf[k].length<(k==='owner'||k==='rollback'?8:18))||
   !Array.isArray(leaf.checklist)||leaf.checklist.length!==3||
   leaf.checklist.some(x=>x.checked!==false))
   e.push('POST44_METRIC_OR_CHECKLIST_DRIFT:'+leaf.id);
  if(leaf.layer==='EXTERNAL'&&leaf.status!=='BLOCKED_EXTERNAL')
   e.push('POST44_EXTERNAL_FORGED:'+leaf.id);
 }
 if(c.global_status?.external!=='BLOCKED_EXTERNAL'||c.global_status?.render_live!=='NOT_RUN'||
  c.global_status?.oauth_real!=='NOT_ATTESTED'||
  c.global_status?.chatgpt_client!=='NOT_CONNECTED'||
  c.global_status?.merge!=='NOT_GRANTED'||c.global_status?.deploy!=='NOT_GRANTED'||
  canon.stages?.[3]?.status!=='NOT_DEPLOYED'||canon.stages?.[4]?.status!=='NOT_CONNECTED')
  e.push('POST44_EXTERNAL_FORGED');
 const y=read('render.yaml');
 for(const v of ['runtime: node','region: frankfurt','plan: free','branch: main',
  'autoDeployTrigger: off','numInstances: 1','healthCheckPath: /healthz',
  'startCommand: node src/render-ingress.mjs'])
  if(!y.includes(v))e.push('POST44_BLUEPRINT_DRIFT:'+v);
 if(y.includes('IKANT_RENDER_MCP_MODE')||/private.?key|BEGIN PRIVATE|autoDeployTrigger: commit/i.test(y))
  e.push('POST44_BLUEPRINT_DRIFT:secret_or_auto');
 if(read('.node-version').trim()!=='22.22.0')e.push('POST44_NODE_DRIFT');
 const ingress=read('src/render-ingress.mjs');
 if(!ingress.includes("const METADATA_PATH='/.well-known/oauth-protected-resource'")||
  !ingress.includes("const resourceDiscovery=req.url===METADATA_PATH||req.url===METADATA_PATH+'/mcp'")||
  !ingress.includes("respond(res,200,{resource:policy.audience,authorization_servers:[policy.issuer]"))
  e.push('POST44_DISCOVERY_DRIFT');
 if(!ingress.includes("if(resourceDiscovery&&policy.mode==='sealed'){respond(res,404);return;}")||
  !ingress.includes("if(policy.mode==='sealed'){respond(res,503"))
  e.push('POST44_SEAL_DRIFT');
 if(!ingress.includes('audience!==`https://${publicHostname}/mcp`'))
  e.push('POST44_AUDIENCE_DRIFT');
 if(!ingress.includes("if(upstream.statusCode===401)passthrough['www-authenticate']=challenge;")||
  !ingress.includes('Bearer resource_metadata=')||
  !ingress.includes('scope='))
  e.push('POST44_CHALLENGE_DRIFT');
 if(!ingress.includes("host:'127.0.0.1'")||
  !read('src/m2-loopback.mjs').includes('M2_PUBLIC_BIND_FORBIDDEN'))
  e.push('POST44_LOOPBACK_OWNER_DRIFT');
 const ci=read('.github/workflows/ci.yml');
 if(!ci.includes('run: node scripts/k3-post44-gate.mjs')||
  !ci.includes('run: node scripts/k3-post44-mutants.mjs'))
  e.push('POST44_CI_ORACLE_REMOVED');
 const docs=read('docs/MCP_RENDER_GATES.md');
 if(!docs.includes('[post-PR44 minimal Render pilot DoDs]')||
  !read('docs/K3_POST44_RENDER_PILOT.md').includes('post-PR44'))
  e.push('POST44_DOC_NAVIGATION_MISSING');
 return [...new Set(e)];
}
if(process.argv[1]===fileURLToPath(import.meta.url)){
 try{const errors=checkPost44();
  if(errors.length){console.error('K3_POST44_REFUTED '+errors.join(','));process.exitCode=1;}
  else console.log(JSON.stringify({schema:'ikant-k3-post44-gate-check/1',
   status:'PASS_SCOPED_SOURCE_ONLY',goals:4,requiredLeaves:12,optionalLeaves:2,
   render:'NOT_RUN',oauth:'NOT_ATTESTED',chatgpt:'NOT_CONNECTED'}));
 }catch(err){console.error('K3_POST44_REFUTED '+String(err.message));process.exitCode=1;}
}
