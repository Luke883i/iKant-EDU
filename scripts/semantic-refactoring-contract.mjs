import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {resolve,dirname} from 'node:path';
const root=resolve(dirname(fileURLToPath(import.meta.url)),'..');
export const CONTRACT='contracts/semantic-refactoring-dod.json';
const IDS=['R0','R1','R2','R3','R4','R5','R6','R7'];
const fields=['id','name','deps','oracle','metric','threshold','negative','checklist','source','runtime','external'];
export function checkContract(c){
 const errors=[];
 if(c?.schema!=='ikant-semantic-rename-archive-dod/1'||c?.target_repo!=='Luke883i/iKant-EDU')
  errors.push('CONTRACT_IDENTITY');
 if(c?.root!=='SCOPED_RENAME_ARCHIVE_READY'||c?.root_operator!=='AND_NONCOMPENSATING'||c?.global_result!=='BLOCKED_EXTERNAL')
  errors.push('FALSE_GLOBAL_ACCEPTANCE');
 if(!Array.isArray(c?.gate_ids)||JSON.stringify(c.gate_ids)!==JSON.stringify(IDS)||
   !Array.isArray(c?.dod)||JSON.stringify(c.dod.map(x=>x.id))!==JSON.stringify(IDS))
  errors.push('GATE_INVENTORY_INCOMPLETE');
 const seen=new Set();
 for(const d of c?.dod??[]){
  for(const f of fields)if(d[f]===undefined||d[f]===null||
    (Array.isArray(d[f])&&f==='checklist'&&d[f].length===0))
     errors.push('MISSING_GATE_FIELD:'+d.id+':'+f);
  if(seen.has(d.id))errors.push('DUPLICATE_GATE:'+d.id);
  for(const dep of d.deps??[])if(!seen.has(dep))errors.push('GATE_ORDER_OR_DEPENDENCY:'+d.id+':'+dep);
  seen.add(d.id);
  if(d.external!=='BLOCKED_EXTERNAL')errors.push('EXTERNAL_APPROVAL_FORGED:'+d.id);
  if(!(d.metric in (c?.success_metrics??{})))errors.push('METRIC_MISSING:'+d.id);
 }
 if(Object.keys(c?.success_metrics??{}).length!==8)errors.push('METRIC_INVENTORY_INCOMPLETE');
 for(const [metric,value] of Object.entries(c?.success_metrics??{})){
  const required=metric==='known_broken_paths'||metric==='non_name_workflow_changes'?0:1;
  if(value.target!==required||!value.unit)errors.push('METRIC_THRESHOLD_WEAKENED:'+metric);
 }
 if(c?.scope?.rename?.workflow_file_rename!=='FORBIDDEN_WITHOUT_EXTERNAL_CLIENT_CHECK'||
    c?.scope?.archive?.preservation!=='EXACT_GIT_BYTES'||
    c?.checklist_policy?.acceptance_scope!=='PASS_SCOPED_ONLY_IF_ALL_SOURCE_AND_RUNTIME_ORACLES_GREEN')
   errors.push('SOURCE_SAFETY_POLICY_WEAKENED');
 if(!c?.prohibition?.includes('NO_UNPROVEN_EXTERNAL_CONSUMER_CLOSURE')||
    !c?.prohibition?.includes('NO_HISTORY_DELETION'))errors.push('FORGED_SOURCE_CLOSURE');
 return [...new Set(errors)];
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 const c=JSON.parse(readFileSync(resolve(root,CONTRACT),'utf8'));
 const errors=checkContract(c);
 console.log(JSON.stringify({schema:'ikant-refactor-contract-proof/1',result:errors.length?'REFUTED':'PASS_SCOPED_CONTRACT_ONLY',gates:c.gate_ids.length,metrics:Object.keys(c.success_metrics).length,external:c.global_result,errors}));
 if(errors.length)process.exitCode=1;
}