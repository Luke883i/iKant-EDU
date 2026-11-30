#!/usr/bin/env node
/** Compatibility reader: real, unchanged A/B+/C core local-gate observations.
 * The phase-indexed historical implementation stays the source of truth until
 * its callers and receipt consumers have been migrated independently.
 */
import {execute, SEED} from './s2aplus-million.mjs';
import {fileURLToPath} from 'node:url';
export function inspectDecisionRelevance({count=1024,start=0}={}){
 const o=execute({start,count,seed:SEED});
 if(o.invariants.violations!==0||o.count!==count||o.mode_audit?.winner_on_cognitive_utility!=='NOT_ESTABLISHED')
   throw new Error('DECISION_RELEVANCE_ORACLE_REFUTED');
 return {schema:'ikant-decision-relevance-gate-evidence/1',count,start,
  branch_owner:'MERGED_TARGET_CORE_VIA_HISTORICAL_COMPATIBILITY',
  level:'ACTUAL_LOCAL_GATE_NOT_HUMAN_SEMANTIC_ORACLE',
  digest_sha256:o.digest_sha256,counts:o.counts,mode_audit:o.mode_audit.disjoint_partitions,
  invariants:o.invariants,full_pipeline_parity:o.full_pipeline_parity,
  cognitive_utility_winner:'NOT_ATTESTED',production_enabled:false};
}
if(process.argv[1]&&fileURLToPath(import.meta.url)===process.argv[1]){
 try{
  const count=Number(process.argv.find(x=>x.startsWith('--count='))?.slice(8)??1024);
  console.log(JSON.stringify(inspectDecisionRelevance({count})));
 }catch(e){console.error(e);process.exitCode=1;}
}
