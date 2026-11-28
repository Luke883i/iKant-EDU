#!/usr/bin/env node
// Source-only backward-AND and owner crosswalk; never promotes this to native or EXTERNAL.
import {readFileSync} from 'node:fs';
import {resolve,dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
const root=resolve(dirname(fileURLToPath(import.meta.url)),'..');
const read=p=>readFileSync(resolve(root,p),'utf8');
const eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
export function verifyK24(c,a,r,t,core){
 const errors=[],locals=c?.local??[],ints=c?.intermediate??[],g=c?.global_and??[];
 const ids=Array.from({length:8},(_,i)=>'K24.L'+(i+1));
 if(c?.schema!=='ikant-k2-cognitive-consumer-dod/1'||c?.authority!=='SUBORDINATE_TO_CANONICAL_K0_K5'||c?.status!=='NOT_ATTESTED_UNTIL_EXACT_HEAD_TARGET_NATIVE')
  errors.push('K24_SOURCE_FALSE_VERDICT');
 if(!eq(locals.map(x=>x.id),ids)||!eq(ints.map(x=>x.id),['K24.I1','K24.I2','K24.I3','K24.I4','K24.I5']))
  errors.push('K24_BACKWARD_DOD_LEAF_LOSS');
 const uses=ints.flatMap(x=>x.requires??[]);
 if(uses.length!==10||new Set(uses).size!==8||ids.some(id=>!uses.includes(id)))
  errors.push('K24_BACKWARD_AND_COVERAGE_LOSS');
 if(!eq(g.map(x=>x.id),['K24.G.S','K24.G.T','K24.G.E'])||
 !eq(g[0]?.requires,['K24.I1','K24.I5'])||
 !eq(g[1]?.requires,['K24.I2','K24.I3','K24.I4'])||
 !eq(g[2]?.requires,['K2.CONSUMER:E','X08','K5:BLINDED_BENEFIT']))errors.push('K24_GLOBAL_AND_LOSS');
 if(g[2]?.status!=='BLOCKED_EXTERNAL'||c?.acceptance?.global!=='BLOCKED_EXTERNAL'||
 c?.acceptance?.release!=='NOT_AUTHORIZED'||c?.confines?.world_truth!=='NOT_ATTESTED'||
 c?.confines?.independent_world_evidence!==false||c?.confines?.external_benefit!=='NOT_MEASURED'||
 c?.confines?.new_gold!==false||c?.confines?.second_writer!==false||
 c?.confines?.material_action!==false||c?.confines?.real_issuer!=='DEFERRED'||
 c?.confines?.blinded_benefit!=='K5_DEFERRED')
 errors.push('K24_TRUTH_OR_APPROVAL_FORGED');
 if(!eq(c?.inherited_audit4?.local_prototype,['R12','R13'])||
 !eq(c?.inherited_audit4?.external_truth_pending,['R10','R16','R23','X08'])||
 ['R12','R13','R10','R16','R23','X08','R14'].some(x=>!a?.dod?.some(z=>z.id===x)))
 errors.push('K24_AUDIT4_OWNER_MISSING');
 const path=r?.refactor_hypothesis?.sequence??[];
 if(!path.some(x=>x.id==='K2.CONSUMER'&&x.requires?.includes('K2.DELTA')&&
 x.gates?.some(z=>z.id==='K2.CONSUMER:E'&&z.status==='BLOCKED_EXTERNAL'))||
 !path.some(x=>x.id==='K2.DELTA')||r?.stages?.[2]?.status!=='BLOCKED_EXTERNAL'||
 r?.stages?.[5]?.status!=='BLOCKED_EXTERNAL')errors.push('K24_CANONICAL_GRAPH_DRIFT');
 for(const item of locals){
  if(!t.includes("test('"+item.oracle))errors.push('K24_TARGET_ORACLE_MISSING:'+item.id);
  if(typeof item.counterexample!=='string'||item.counterexample.length<25||
   typeof item.owner!=='string'||item.owner.length<23)errors.push('K24_NEGATIVE_LEAF_UNDEFINED:'+item.id);
 }
 for(const name of ['evaluateCausalLesion','evaluateCognitiveDeltaAblation','cognitiveTurn'])
  if(!core.includes('export function '+name+'(')&&!core.includes('export async function '+name+'('))
   errors.push('K24_CORE_DECISION_OWNER_MISSING:'+name);
 for(const field of ['ablateCognitiveDelta','cognitive_delta_consumer','deltaDecisionMode'])
  if(!core.includes(field))errors.push('K24_NO_ACTUAL_CAUSAL_CONSUMER:'+field);
 if(c?.abstract_dod?.length<180||c?.global_engineering_dod?.length<300||
 !c?.confines?.roadmap_recheck?.includes('AFTER_EVERY_SLICE'))errors.push('K24_GLOBAL_OR_REPLAN_UNDEFINED');
 return [...new Set(errors)];
}
if(process.argv[1]===fileURLToPath(import.meta.url)){
 const err=verifyK24(JSON.parse(read('contracts/k2-cognitive-consumer-dod.json')),
  JSON.parse(read('contracts/audit4-reflection2-source.json')),
  JSON.parse(read('contracts/canonical-roadmap.json')),
  read('test/k2-cognitive-consumer.test.mjs'),read('src/core.mjs'));
 if(err.length){console.error('K24_SOURCE_REFUTED '+err.join(','));process.exitCode=1;}
 else console.log(JSON.stringify({schema:'ikant-k24-source-check/1',
  verdict:'PASS_SCOPED_SOURCE_ONLY',local_dod:8,intermediate:5,global:'BLOCKED_EXTERNAL',
  k5_benefit:'NOT_MEASURED',next:'TARGET_NATIVE_AND_PHYSICAL'}));
}
