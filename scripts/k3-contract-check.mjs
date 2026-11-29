#!/usr/bin/env node
import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
const contractPath=new URL('../contracts/k3-staging-preflight-dod.json',import.meta.url);
export function verifyK3Contract(c){
 const bad=[];
 if(c?.schema!=='ikant-k3-staging-preflight-dod/1'||c?.authority!=='SUBORDINATE_TO_CANONICAL_K0_K5'||c.stage!=='K3')bad.push('AUTHORITY');
 if(c.base_main!=='0ebdf8ab4a1e25faeb9e5907bfc28ac0c506b7f0'||c.base_tree!=='c03e5313177e35fc9566b5f57e1ba355fd7cb54f')bad.push('PIN');
 if(c.acceptance!=='STRICT_AND_NO_WEIGHTING'||c.global_result!=='BLOCKED_EXTERNAL_NOT_DEPLOYED'||c.release!=='NOT_AUTHORIZED')bad.push('FALSE_GLOBAL_PASS');
 if(c.abstract_dod?.length<250||c.global_engineering_dod?.length<250)bad.push('DOD_INCOMPLETE');
 if(c.in_scope!=='LOOPBACK_PREFLIGHT_ONLY_NO_DEPLOYMENT'||!c.exclusions?.includes('NO_PUBLIC_BIND')||!c.exclusions?.includes('NO_REAL_OAUTH'))bad.push('AUTHORITY_EXPANSION');
 const required=['S01','S02','S03','S04',...Array.from({length:8},(_,i)=>'T0'+(i+1)),'E01','E02','E03','E04'];
 if(JSON.stringify(c.local_leaves?.map(x=>x.id))!==JSON.stringify(required))bad.push('LEAF_SET_DRIFT');
 const ids=new Set(required),cross=new Set();
 const expected=[['G_SOURCE','SOURCE',['I_SOURCE']],['G_RUNTIME','TARGET_RUNTIME',['I_PROTOCOL','I_TENANCY','I_ROLLBACK']],['G_EXTERNAL','EXTERNAL',['I_EXTERNAL']]];
 if(JSON.stringify(c.global_gates?.map(x=>[x.id,x.layer,x.intermediates]))!==JSON.stringify(expected))bad.push('GLOBAL_AND_DRIFT');
 const intermediates=c.intermediate_gates??[];
 if(intermediates.length!==5||new Set(intermediates.map(x=>x.id)).size!==5)bad.push('INTERMEDIATE_SET_DRIFT');
 for(const intermediate of intermediates){
  if(!['SOURCE','TARGET_RUNTIME','EXTERNAL'].includes(intermediate.layer))bad.push('INTERMEDIATE_LAYER');
  for(const id of intermediate.leaves??[]){
   if(!ids.has(id)||cross.has(id))bad.push('MISSING_OR_DUPLICATE_LEAF:'+id);
   cross.add(id);
   if(c.local_leaves.find(x=>x.id===id)?.layer!==intermediate.layer)bad.push('LAYER_MISMATCH:'+id);
  }
 }
 if(cross.size!==required.length)bad.push('UNREACHABLE_LEAVES');
 for(const x of c.local_leaves??[]){
  if(typeof x.owner!=='string'||x.owner.length<12||typeof x.positive!=='string'||x.positive.length<40||typeof x.negative!=='string'||x.negative.length<40)bad.push('UNTESTABLE_LEAF:'+x.id);
  if(x.status!==(x.layer==='EXTERNAL'?'BLOCKED_EXTERNAL':'NOT_RUN_UNTIL_NATIVE_CI'))bad.push('FALSE_ACCEPTANCE:'+x.id);
 }
 if(c.global_gates?.some(x=>x.status!==(x.layer==='EXTERNAL'?'BLOCKED_EXTERNAL':'REQUIRES_NATIVE_CHECKS')))bad.push('FALSE_GLOBAL_GATE');
 for(const s of ['node scripts/k3-contract-check.mjs','node --test test/k3-staging-preflight.test.mjs','node scripts/k3-staging-preflight.mjs','node scripts/k3-preflight-mutants.mjs']){
  if(!Object.values(c.oracles??{}).includes(s))bad.push('MISSING_ORACLE:'+s);
 }
 return [...new Set(bad)];
}
if(process.argv[1]===fileURLToPath(import.meta.url)){
 const c=JSON.parse(readFileSync(contractPath,'utf8'));
 const failures=verifyK3Contract(c);
 if(failures.length){console.error('K3_CONTRACT_REFUTED '+failures.join(','));process.exitCode=1;}
 else console.log(JSON.stringify({schema:'ikant-k3-contract-check/1',source:'PASS_SCOPED_SOURCE_ONLY',global:'BLOCKED_EXTERNAL',intermediates:5,leaves:16}));
}
