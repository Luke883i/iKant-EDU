#!/usr/bin/env node
// Independent source/semantic graph oracle; no model-generated PASS.
import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {resolve} from 'node:path';
const root=fileURLToPath(new URL('../',import.meta.url));
const read=p=>JSON.parse(readFileSync(resolve(root,p),'utf8'));
const contract=read('contracts/m1-turn-parity.json');
const roadmap=read('archive/legacy/contracts/m1-linear-roadmap.json');
export function verifyM1Graph(c){
 const failures=[],g=c.gates??{},all=new Map();
 for(const [k,v] of Object.entries(g))all.set(k,v);
 for(const leaf of c.leaves??[]){
  if(all.has(leaf.id))failures.push('DUPLICATE_ID:'+leaf.id);
  all.set(leaf.id,leaf.depends_on??[]);
  if(!leaf.positive||!leaf.negative||!leaf.owner||!leaf.metric||!leaf.kind)failures.push('MISSING_ORACLE:'+leaf.id);
  if(leaf.kind==='EXTERNAL'&&leaf.status!=='BLOCKED_EXTERNAL')failures.push('FALSE_EXTERNAL_PASS:'+leaf.id);
  if(leaf.status==='PASS_GLOBAL')failures.push('FALSE_PASS:'+leaf.id);
 }
 const state=new Map();
 function visit(id){
  if(!all.has(id)){failures.push('MISSING_ID:'+id);return;}
  if(state.get(id)===1){failures.push('CYCLE:'+id);return;}
  if(state.get(id)===2)return;
  state.set(id,1);const list=all.get(id);
  if(!Array.isArray(list)||new Set(list).size!==list.length)failures.push('BAD_DEPENDENCIES:'+id);
  for(const d of list??[])visit(d);
  state.set(id,2);
 }
 visit(c.root);
 for(const k of all.keys())if(!state.has(k))failures.push('UNREACHABLE:'+k);
 if(JSON.stringify(g.M1_PRODUCT)!==JSON.stringify(['M1_ENGINEERING','EXTERNAL']))failures.push('AND_ROOT_DRIFT');
 if(JSON.stringify(g.M1_ENGINEERING)!==JSON.stringify(['SOURCE','PARITY_RUNTIME','NEGATIVE_ORACLES']))failures.push('AND_ENGINEERING_DRIFT');
 if((c.leaves??[]).length!==16)failures.push('LEAF_COUNT_DRIFT');
 if(!c.acceptance?.product?.includes('BLOCKED_EXTERNAL'))failures.push('PRODUCT_CLAIM_PROMOTED');
 return failures;
}
export function verifyM1Roadmap(r,c){
 const failures=[],seen=new Set(),s=r.slices??[],leafIDs=new Set((c.leaves??[]).map(x=>x.id));
 if(s.length!==5)failures.push('SLICES_NOT_MINIMAL');
 for(let i=0;i<s.length;i++){
  const x=s[i];
  if(seen.has(x.id))failures.push('DUPLICATE_SLICE:'+x.id);
  if(JSON.stringify(x.depends_on)!==JSON.stringify(i?[s[i-1].id]:[]))failures.push('NOT_LINEAR:'+x.id);
  for(const id of x.dod??[])if(!leafIDs.has(id))failures.push('UNKNOWN_DOD:'+id);
  if(!x.positive||!x.negative||!x.owner||!x.rollback)failures.push('INCOMPLETE_SLICE:'+x.id);
  seen.add(x.id);
 }
 const covered=new Set(s.flatMap(x=>x.dod??[]));
 for(const leaf of c.leaves??[])if(leaf.kind!=='EXTERNAL'&&!covered.has(leaf.id))failures.push('UNMAPPED_LEAF:'+leaf.id);
 if(JSON.stringify(r.external_after_L4)!==JSON.stringify(['X01','X02','X03']))failures.push('EXTERNAL_PROMOTED');
 return failures;
}
if(process.argv.includes('--check')||process.argv[1]===fileURLToPath(import.meta.url)){
 const problems=[...verifyM1Graph(contract),...verifyM1Roadmap(roadmap,contract)];
 if(problems.length){console.error('M1_RETICULUM_REFUTED '+problems.join(' '));process.exitCode=1;}
 else console.log(JSON.stringify({schema:'ikant-m1-reticulum-checked/1',engineering:'CANDIDATE_ONLY',external:'BLOCKED_EXTERNAL',leaf_count:contract.leaves.length,slices:roadmap.slices.length,graph:'ACYCLIC_REACHABLE_AND',status:'PASS_SCOPED_SOURCE_ONLY'}));
}
