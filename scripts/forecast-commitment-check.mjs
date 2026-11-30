#!/usr/bin/env node
import {readFileSync} from 'node:fs';
import {dirname,resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
const root=resolve(dirname(fileURLToPath(import.meta.url)),'..');
const read=path=>readFileSync(resolve(root,path),'utf8');
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
export function verifyK22(dod,audit,roadmap,test,core){
 const problems=[],leaves=dod?.local??[],middle=dod?.intermediate??[],g=dod?.global_and??[];
 const ids=Array.from({length:8},(_,i)=>'K22.L'+(i+1));
 if(dod?.schema!=='ikant-k2-precommit-and-dod/1'||dod.authority!=='SUBORDINATE_TO_CANONICAL_ROADMAP'||dod.status!=='NOT_RUN_UNTIL_EXACT_HEAD_NATIVE')problems.push('K22_FAKE_LOCAL_PASS');
 if(!same(leaves.map(z=>z.id),ids)||!same(middle.map(z=>z.id),['K22.I1','K22.I2','K22.I3','K22.I4','K22.I5']))problems.push('K22_DOD_LEAF_LOSS');
 if(middle.flatMap(z=>z.requires).length!==10||ids.some(x=>!middle.flatMap(z=>z.requires).includes(x)))problems.push('K22_SEMANTIC_COVERAGE_LOSS');
 if(!same(g.map(z=>z.id),['K22.G.SOURCE','K22.G.RUNTIME','K22.G.EXTERNAL'])||
 !same(g[0]?.requires,['K22.I1','K22.I5'])||
 !same(g[1]?.requires,['K22.I2','K22.I3','K22.I4'])||
 !same(g[2]?.requires,['K2.PRECOMMIT:E','X08']))problems.push('K22_GLOBAL_AND_LOSS');
 if(g[2]?.status!=='BLOCKED_EXTERNAL'||dod?.limits?.truth!=='NOT_ATTESTED'||
 dod.limits.timestamps!=='CALLER_SUPPLIED_ISO_CLOCK_NO_INDEPENDENT_TIME_AUTHORITY'||
 dod.limits.second_writer!==false||dod.limits.new_gold!==false||
 dod.acceptance.global!=='NOT_ATTESTED'||dod.acceptance.external!=='BLOCKED_EXTERNAL'||dod.acceptance.release!=='NOT_AUTHORIZED')
 problems.push('K22_EXTERNAL_TRUTH_FORGED');
 if(!same(dod.inherited_audit4?.local_candidates,['R09'])||!same(dod.inherited_audit4?.global_pending,['R10','R16','R23'])||
 !same(dod.inherited_audit4?.external,['X08'])||
 ['R09','R10','R16','R23','X08'].some(id=>!audit?.dod?.some(z=>z.id===id)))problems.push('K22_AUDIT4_OWNER_DRIFT');
 if(!roadmap?.refactor_hypothesis?.sequence.some(s=>s.id==='K2.PRECOMMIT'&&
 s.gates.some(x=>x.id==='K2.PRECOMMIT:E'&&x.status==='BLOCKED_EXTERNAL'))||
 roadmap.stages[2].status!=='BLOCKED_EXTERNAL'||roadmap.stages[4].status!=='NOT_CONNECTED')
 problems.push('K22_SECOND_ROADMAP_OR_FALSE_GLOBAL');
 for(const item of leaves){
  if(!test.includes("test('"+item.oracle))problems.push('K22_MISSING_NATIVE_ORACLE:'+item.id);
  if(typeof item.owner!=='string'||item.owner.length<20||typeof item.counterexample!=='string'||item.counterexample.length<25)problems.push('K22_INCOMPLETE_NEGATIVE:'+item.id);
 }
 for(const fn of ['precommitClaimForecast','reconcileClaimOutcome']){
  if(!core.includes('export function '+fn+'('))problems.push('K22_MISSING_CORE_CONSUMER:'+fn);
 }
 if(dod.abstract_dod?.length<170||dod.global_engineering_dod?.length<300||
 !dod.reconcile_after_slice.includes('REFALSIFY_CANONICAL'))problems.push('K22_ABSTRACT_GLOBAL_OR_REPLAN_MISSING');
 return [...new Set(problems)];
}
if(process.argv[1]===fileURLToPath(import.meta.url)){
 const c=JSON.parse(read('contracts/k2-precommit-dod.json')),a=JSON.parse(read('contracts/audit4-reflection2-source.json'));
 const r=JSON.parse(read('contracts/canonical-roadmap.json'));
 const problems=verifyK22(c,a,r,read('test/k2-precommit.test.mjs'),read('src/core.mjs'));
 if(problems.length){console.error('K22_REFUTED '+problems.join(','));process.exitCode=1;}
 else console.log(JSON.stringify({schema:'ikant-k2-precommit-check/1',verdict:'PASS_SCOPED_SOURCE_ONLY',
 local_dod:8,intermediate_dod:5,global:'BLOCKED_EXTERNAL',issuer:'NOT_ATTESTED',next:'TARGET_NATIVE'}));
}
