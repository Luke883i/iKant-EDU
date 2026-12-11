#!/usr/bin/env node
import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
const root=fileURLToPath(new URL('../',import.meta.url));
const read=p=>JSON.parse(readFileSync(resolve(root,p),'utf8'));
export function verifyM2Graph(c){
 const failures=[],nodes=new Map(),state=new Map();
 for(const [id,items] of Object.entries(c.gates??{}))nodes.set(id,items);
 for(const leaf of c.leaves??[]){
  if(nodes.has(leaf.id))failures.push('DUPLICATE_ID:'+leaf.id);
  nodes.set(leaf.id,leaf.depends_on);
  if(!leaf.positive||!leaf.negative||!leaf.owner||!leaf.kind)failures.push('MISSING_ORACLE:'+leaf.id);
  if(leaf.kind==='EXTERNAL'&&leaf.status!=='BLOCKED_EXTERNAL')failures.push('EXTERNAL_PROMOTED:'+leaf.id);
  if(leaf.status==='PASS_GLOBAL')failures.push('FALSE_PASS:'+leaf.id);
 }
 function walk(id){
  if(!nodes.has(id)){failures.push('MISSING_ID:'+id);return;}
  if(state.get(id)===1){failures.push('CYCLE:'+id);return;}
  if(state.get(id)===2)return;
  state.set(id,1);
  const ds=nodes.get(id);
  if(!Array.isArray(ds)||ds.length!==new Set(ds).size)failures.push('INVALID_EDGES:'+id);
  for(const x of ds??[])walk(x);
  state.set(id,2);
 }
 walk(c.root);
 for(const id of nodes.keys())if(!state.has(id))failures.push('UNREACHABLE:'+id);
 if((c.leaves??[]).length!==19)failures.push('LEAF_COUNT_DRIFT');
 if(JSON.stringify(c.gates?.M2_GLOBAL)!==JSON.stringify(['M2_LOCAL','EXTERNAL']))failures.push('GLOBAL_AND_DRIFT');
 if(JSON.stringify(c.gates?.M2_LOCAL)!==JSON.stringify(['PROVENANCE','PROTOCOL','IDENTITY','MINIMALITY','ADVERSARIAL_ORACLES']))failures.push('LOCAL_AND_DRIFT');
 if(c.acceptance?.m2_global!=='BLOCKED_EXTERNAL')failures.push('GLOBAL_CLAIM_FORGED');
 if(c.scope?.exposed_tools!==1||c.scope?.original_tools!==11||c.scope?.ephemeral_only!==true)failures.push('MINIMAL_SURFACE_DRIFT');
 return failures;
}
export function verifyM2Roadmap(r,c){
 const failures=[],s=r.slices??[],mapped=new Set();
 if(s.length!==5)failures.push('LINEAR_COUNT_DRIFT');
 for(let i=0;i<s.length;i++){
  const x=s[i];
  if(JSON.stringify(x.depends_on)!==JSON.stringify(i?[s[i-1].id]:[]))failures.push('NOT_LINEAR:'+x.id);
  if(!x.owner||!x.positive||!x.negative||!x.rollback)failures.push('INCOMPLETE_SLICE:'+x.id);
  for(const leaf of x.leaf_ids??[])mapped.add(leaf);
 }
 for(const leaf of c.leaves??[])if(!mapped.has(leaf.id))failures.push('UNMAPPED_LEAF:'+leaf.id);
 if(r.stop_rule?.includes('M2_GLOBAL remains blocked')!==true)failures.push('STOP_CLAIM_REMOVED');
 return failures;
}
if(process.argv.includes('--check')||process.argv[1]===fileURLToPath(import.meta.url)){
 const c=read('contracts/m2-security-protocol.json'),r=read('archive/legacy/contracts/m2-linear-roadmap.json');
 const fails=[...verifyM2Graph(c),...verifyM2Roadmap(r,c)];
 if(fails.length){console.error('M2_RETICULUM_REFUTED '+fails.join(','));process.exitCode=1;}
 else console.log(JSON.stringify({schema:'ikant-m2-reticulum-checked/1',leaf_count:c.leaves.length,stages:r.slices.length,status:'PASS_SCOPED_SOURCE_ONLY',external:'BLOCKED_EXTERNAL'}));
}
