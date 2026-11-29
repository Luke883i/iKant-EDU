/** D0-D6 audit CONTRACT verifier: validates obligations, never creates independent proof. */
import {readFileSync} from 'node:fs';
import {resolve,dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
const ROOT=resolve(dirname(fileURLToPath(import.meta.url)),'..');
const IDs=['D0','D1','D2','D3','D4','D5','D6'];
const layers=['SOURCE','TARGET_RUNTIME','EXTERNAL'];
const sorted=a=>[...a].sort();
export function verifyArchitectureGate(c){
 const errors=[];
 if(c?.schema!=='ikant-architecture-d0-d6-gate/1'||c?.target!=='Luke883i/iKant-EDU')
  errors.push('TARGET_OR_SCHEMA_INVALID');
 if(c?.logical_model?.operator!=='AND_NO_WEIGHTED_AVERAGE'||
    c?.logical_model?.root!=='ALL_D0_D6_WITH_EXTERNAL_AUTHORITY'||
    c?.logical_model?.final_result!=='BLOCKED_EXTERNAL')
  errors.push('FORGED_GLOBAL_PASS');
 if(JSON.stringify(c?.logical_model?.children)!==JSON.stringify(IDs))
  errors.push('DOD_ROOT_NOT_COMPLETE');
 if(!Array.isArray(c?.dods)||JSON.stringify(c.dods.map(x=>x.id))!==JSON.stringify(IDs))
  errors.push('DOD_INVENTORY_DRIFT');
 const seen=new Set();
 for(const d of c?.dods??[]){
  if(!d.id||seen.has(d.id))errors.push('DUPLICATE_DOD');
  seen.add(d.id);
  const leaves=d.leaves??[];
  if(JSON.stringify(leaves.map(x=>x.layer))!==JSON.stringify(layers))
   errors.push('MISSING_LAYER:'+d.id);
  if(new Set(leaves.map(x=>x.id)).size!==3)errors.push('DUPLICATE_LEAF:'+d.id);
  for(const l of leaves){
   if(!l.owner||!l.oracle||!l.expected_counterexample||l.id!==d.id+'.'+l.layer)
    errors.push('LEAF_ORACLE_MISSING:'+d.id);
   if(l.layer==='EXTERNAL'&&l.scope_status!=='BLOCKED_EXTERNAL')
    errors.push('FORGED_EXTERNAL_APPROVAL:'+d.id);
  }
 }
 if(c?.automatic_refresh?.persisted_receipt!=='MANUAL_REVIEWED_COMMIT_REQUIRED; NO_AUTOMATIC_BOT_PUSH_OR_MERGE'||
    c?.automatic_refresh?.drift_policy!=='CI_FAIL_CLOSED_IF_COMMITTED_RECEIPT_DIFFERS_FROM_RECOMPUTED')
  errors.push('AUTOMATIC_REFRESH_AUTHORITY_DRIFT');
 if(c?.global_status!=='BLOCKED_EXTERNAL_AND_OPEN_WORLD_CONSUMERS_UNVERIFIED'||
    c?.logical_model?.external_ceiling!=='BLOCKED_EXTERNAL_UNTIL_REAL_OWNER_REVIEW_AND_CLIENT_EVIDENCE')
  errors.push('OPEN_WORLD_BLOCKER_HIDDEN');
 if(c?.workflow_language_evidence!=='contracts/architecture-workflow-language.json'||
    c?.external_owner_request_evidence!=='contracts/architecture-external-consumer-intake.json'||
    c?.consumer_acceptance_ceiling!=='INDEPENDENT_OWNER_AND_LIVE_CLIENT_RECEIPT_REQUIRED'||
    c?.workflow_rename_decision!=='PROPOSED_UNAPPLIED')
  errors.push('EXTERNAL_WORKFLOW_AND_OWNER_REVIEW_BYPASSED');
 if(c?.external_evidence!=='contracts/architecture-consumer-boundaries.json'||
    c?.finite_alternatives!=='contracts/architecture-finite-frontier.json')
  errors.push('EVIDENCE_OWNER_MISSING');
 return [...new Set(errors)];
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 const c=JSON.parse(readFileSync(resolve(ROOT,'contracts/architecture-d0-d6-gate.json'),'utf8'));
 const errors=verifyArchitectureGate(c);
 console.log(JSON.stringify({schema:'ikant-architecture-d0-d6-contract-readback/1',
  status:errors.length?'REFUTED':'PASS_SCOPED_CONTRACT_ONLY',
  native_oracles:'REQUIRE_SEPARATE_GITHUB_CI_READBACK',global:'BLOCKED_EXTERNAL',
  errors}));
 if(errors.length)process.exitCode=1;
}