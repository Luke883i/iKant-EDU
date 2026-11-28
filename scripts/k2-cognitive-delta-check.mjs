#!/usr/bin/env node
// Exact SOURCE-only DoD guard: runtime execution, external witnesses separately required.
import {readFileSync} from 'node:fs';
import {resolve,dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
const root=resolve(dirname(fileURLToPath(import.meta.url)),'..');
const read=p=>readFileSync(resolve(root,p),'utf8');
const eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
export function verifyK23(dod,audit,roadmap,test,core){
 const errors=[],locals=dod?.local??[],middle=dod?.intermediate??[],g=dod?.global_and??[];
 const leafIds=Array.from({length:8},(_,i)=>'K23.L'+(i+1));
 if(dod?.schema!=='ikant-k2-cognitive-delta-dod/1'||dod?.authority!=='SUBORDINATE_TO_CANONICAL_ROADMAP_K0_K5'||
 dod?.status!=='NOT_ATTESTED_UNTIL_EXACT_HEAD_TARGET_NATIVE')errors.push('K23_FALSE_SCOPED_ACCEPTANCE');
 if(!eq(locals.map(x=>x.id),leafIds)||!eq(middle.map(x=>x.id),['K23.I1','K23.I2','K23.I3','K23.I4','K23.I5']))errors.push('K23_MISSING_LOCAL_OR_INTERMEDIATE_DOD');
 const used=middle.flatMap(x=>x.requires??[]);
 if(used.length!==10||leafIds.some(x=>!used.includes(x))||new Set(used).size!==8)errors.push('K23_BACKWARD_AND_COVERAGE_LOSS');
 if(!eq(g.map(x=>x.id),['K23.G.S','K23.G.T','K23.G.E'])||!eq(g[0]?.requires,['K23.I1','K23.I5'])||
 !eq(g[1]?.requires,['K23.I2','K23.I3','K23.I4'])||!eq(g[2]?.requires,['K2.DELTA:E','X08']))
 errors.push('K23_GLOBAL_AND_LOSS');
 if(g[2]?.status!=='BLOCKED_EXTERNAL'||dod?.acceptance?.global!=='BLOCKED_EXTERNAL'||
 dod?.acceptance?.release!=='NOT_AUTHORIZED'||dod?.confines?.real_world_truth!=='NOT_ATTESTED'||
 dod?.confines?.decision_consumer!=='K2.CONSUMER_NOT_IMPLEMENTED_IN_THIS_SLICE'||
 dod?.confines?.second_writer!==false||dod?.confines?.new_gold!==false||
 dod?.confines?.real_issuer!=='DEFERRED')errors.push('K23_EXTERNAL_TRUTH_OR_NEXT_CHOICE_FORGED');
 if(!eq(dod.inherited_audit4?.local_prototype,['R11'])||
 !eq(dod.inherited_audit4?.external_truth_prerequisites,['R10','X08'])||
 !eq(dod.inherited_audit4?.not_promoted,['R12','R13','R16','R23'])||
 ['R11','R10','X08','R12','R13','R16','R23'].some(id=>!audit?.dod?.some(z=>z.id===id)))
 errors.push('K23_AUDIT4_OWNER_DRIFT');
 const path=roadmap?.refactor_hypothesis?.sequence??[];
 if(!path.some(x=>x.id==='K2.DELTA'&&x.gates?.some(z=>z.id==='K2.DELTA:E'&&z.status==='BLOCKED_EXTERNAL'))||
 !path.some(x=>x.id==='K2.CONSUMER'&&x.status==='NOT_RUN')||
 roadmap?.stages?.[2]?.status!=='BLOCKED_EXTERNAL')errors.push('K23_SECOND_ROADMAP_OR_SKIP_CAUSAL_DOD');
 for(const leaf of locals){
  if(!test.includes("test('"+leaf.oracle))errors.push('K23_MISSING_NATIVE_ORACLE:'+leaf.id);
  if(typeof leaf.negative!=='string'||leaf.negative.length<24||typeof leaf.owner!=='string'||leaf.owner.length<19)errors.push('K23_UNDEFINED_COUNTEREXAMPLE:'+leaf.id);
 }
 if(!test.includes("test('K23 19: same-state cognitive integration"))errors.push('K23_PREMATURE_POLICY_ORACLE_MISSING');
 for(const name of ['deriveCognitiveDelta','applyCognitiveDelta','revertCognitiveDelta','cognitiveRevisionView'])
  if(!core.includes('export function '+name+'('))errors.push('K23_MISSING_EXISTING_CORE_CONSUMER:'+name);
 if(dod.abstract_dod?.length<200||dod.global_engineering_dod?.length<260||
 !dod.confines.reconciliation?.includes('AFTER_EVERY_SLICE'))errors.push('K23_RETICULUM_OR_REPLAN_MISSING');
 return [...new Set(errors)];
}
if(process.argv[1]===fileURLToPath(import.meta.url)){
 const c=JSON.parse(read('contracts/k2-cognitive-delta-dod.json'));
 const a=JSON.parse(read('contracts/audit4-reflection2-source.json'));
 const roadmap=JSON.parse(read('contracts/canonical-roadmap.json'));
 const errors=verifyK23(c,a,roadmap,read('test/k2-cognitive-delta.test.mjs'),read('src/core.mjs'));
 if(errors.length){console.error('K23_SOURCE_REFUTED '+errors.join(','));process.exitCode=1;}
 else console.log(JSON.stringify({schema:'ikant-k23-source-check/1',verdict:'PASS_SCOPED_SOURCE_ONLY',
  local_dod:8,intermediate_dod:5,global:'BLOCKED_EXTERNAL',external_issuer:'NOT_ATTESTED'}));
}
