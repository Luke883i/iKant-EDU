/** Read-only exact-file workflow inventory; lexical reference matches are not proof of consumers.
 * All proposed names are non-voting and preserve current GitHub workflow identities.
 */
import {readFileSync} from 'node:fs';
import {resolve,dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
import {trackedFiles} from './architecture-census.mjs';
const ROOT=resolve(dirname(fileURLToPath(import.meta.url)),'..');
export const REGISTRY='contracts/architecture-workflow-language.json';
const PHASE=/(?:^|[\s._/-])(?:pr\d+|k\d+(?:\.\d+)?[a-z]?|p\d+|m\d+[a-z]?|v\d+[a-z]?|w\d+|r\d+|h\d+(?:\.\d+)?[a-z]?|s\d+|stage\d+|audit\d+|prepr|postmerge)(?=[\s._/-]|$)/ig;
const unique=a=>[...new Set(a)].sort();
const phases=s=>{
 const original=String(s);
 return unique([...original.matchAll(PHASE)].filter(m=>{
  const token=m[0].replace(/^[\s._/-]/,'');
  const prefix=original.slice(Math.max(0,m.index-18),m.index);
  // Keep standard/SDK/API protocol versions; they are semantic compatibility contracts.
  return !(/^v\d+(?:\.\d+)?$/.test(token)&&/(?:SDK|SLSA|HTTP|API|OAuth)\s*$/i.test(prefix));
 }).map(x=>x[0].replace(/^[\s._/-]/,'').toLowerCase()));
};
const plain=s=>String(s).replace(/^['"]|['"]$/g,'');

/** Proposal only. Preserve the original test title as the executable acceptance oracle. */
export function proposeHumanStepLabel(label){
 const original=String(label).trim();
 const withoutPhase=original.replace(/^(?:(?:PR\d+|K\d+(?:\.\d+)?[A-Za-z]?|P\d+|M\d+[A-Za-z]?|V\d+[A-Za-z]?|W\d+|R\d+|H\d+(?:\.\d+)?[A-Za-z]?|S\d+|Stage\d+|AUDIT\d+)[\s:._-]+)/i,'');
 const human=withoutPhase
  .replace(/\bpost-PR\d+\b/gi,'after integration')
  .replace(/\bV5\b/g,'scientific evaluation')
  .replace(/\bK1\b/g,'source integrity')
  .replace(/\bStage0\b/gi,'initial setup')
  .replace(/\bAND[- ]DoD\b/gi,'acceptance requirements')
  .replace(/\bphysical (?:source )?falsifiers\b/gi,'source mutation checks')
  .replace(/\bphysical mutants\b/gi,'mutation checks')
  .replace(/\bfalsifiers\b/gi,'negative checks')
  .replace(/\bMCP\b/g,'client protocol')
  .replace(/\bREADME\b/g,'project overview')
  .replace(/\bpreflight\b/gi,'readiness')
  .replace(/\s+/g,' ').trim();
 return human||original;
}

export function parseWorkflow(path,text){
 const lines=String(text).split('\n'),name=plain((lines.find(x=>/^name:\s*/.test(x))??'').replace(/^name:\s*/,'')),events=[];
 const jobs=[],steps=[];
 let inOn=false,inJobs=false;
 for(let i=0;i<lines.length;i++){
  const line=lines[i];
  if(/^on:\s*\[/.test(line)){
   events.push(...(line.match(/\[([^\]]+)\]/)?.[1]??'').split(',').map(x=>x.trim()).filter(Boolean));
   inOn=false;
  }else if(/^on:\s*$/.test(line)){inOn=true;inJobs=false;continue;}
  else if(/^[a-zA-Z_][\w-]*:/.test(line)){inOn=false;inJobs=line==='jobs:';}
  if(inOn&&/^  [\w-]+:\s*(?:#.*)?$/.test(line))events.push(line.trim().split(':')[0]);
  if(inJobs){
   const j=/^  ([\w-]+):\s*(?:#.*)?$/.exec(line);
   if(j)jobs.push(j[1]);
   const s=/^      - name:\s*(.+)$/.exec(line);
   if(s)steps.push({line:i+1,name:plain(s[1]),phase_tokens:phases(s[1]),proposed_display:proposeHumanStepLabel(plain(s[1])),decision:'PROPOSED_UNAPPLIED'});
  }
 }
 return {path,workflow_name:name,events:unique(events),jobs:unique(jobs),steps,
  lexical:{filename:phases(path.split('/').pop()),workflow:phases(name),job_ids:unique(jobs.flatMap(phases)),
   step_labels:unique(steps.flatMap(s=>s.phase_tokens))},
  coded_step_count:steps.filter(s=>s.phase_tokens.length>0).length};
}
export function validateWorkflowLanguage(registry,report){
 const errors=[];
 if(registry?.schema!=='ikant-workflow-language-census/1'||
  registry.status!=='PROPOSALS_NOT_RENAMES')errors.push('REGISTRY_OR_PROPOSAL_STATUS_INVALID');
 if(registry?.governance!=='OWNER_REVIEW_AND_ALL_CONSUMER_CLOSURE_REQUIRED')errors.push('UNAUTHORIZED_RENAME_APPROVAL');
 if(!Array.isArray(registry?.entries)||registry.entries.length===0)return [...errors,'EMPTY_WORKFLOW_REGISTRY'];
 const paths=report.workflows.map(w=>w.path),entries=registry.entries;
 if(JSON.stringify(unique(paths))!==JSON.stringify(unique(entries.map(x=>x.path))))
  errors.push('WORKFLOW_COVERAGE_DRIFT');
 const proposed=new Set();
 for(const e of entries){
  const actual=report.workflows.find(x=>x.path===e.path);
  if(!actual){errors.push('ABSENT_WORKFLOW:'+e.path);continue;}
  const jobKeys=Object.keys(e.proposed_job_labels??{});
  if(JSON.stringify(unique(jobKeys))!==JSON.stringify(actual.jobs))
   errors.push('JOB_COVERAGE_DRIFT:'+e.path);
  if(!e.proposed_path?.startsWith('.github/workflows/')||!e.proposed_path.endsWith('.yml')||
     e.proposed_path===e.path||proposed.has(e.proposed_path)||paths.includes(e.proposed_path))
   errors.push('BAD_CANDIDATE_PATH:'+e.path);
  proposed.add(e.proposed_path);
  if(phases(e.proposed_path).length||phases(e.proposed_display).length)
   errors.push('PHASE_CODE_IN_HUMAN_NAME:'+e.path);
  if(!e.proposed_display||!e.domain||!e.purpose||
     e.decision!=='PROPOSED_UNAPPLIED'||e.external_consumer_closure!=='BLOCKED_EXTERNAL')
   errors.push('FORGED_RENAME_ACCEPTANCE:'+e.path);
  for(const [key,label] of Object.entries(e.proposed_job_labels??{}))
   if(!label||phases(label).length)errors.push('NON_HUMAN_JOB_LABEL:'+e.path+':'+key);
 }
 if(registry.rename_policy?.files!=='DO_NOT_RENAME_WITHOUT_EXTERNAL_REFERENCES_CHECK'||
  registry.rename_policy?.job_ids!=='DO_NOT_RENAME_WITHOUT_NEEDS_AND_EXTERNAL_CHECK_NAMES_READBACK')
  errors.push('CONSUMER_SAFETY_POLICY_WEAKENED');
 return unique(errors);
}
export function workflowLanguageReport({paths=trackedFiles(ROOT),read=p=>readFileSync(resolve(ROOT,p),'utf8'),
 registry=null}={}){
 const data=registry??JSON.parse(String(read(REGISTRY)));
 const names=paths.filter(p=>/^\.github\/workflows\/[^/]+\.ya?ml$/.test(p)).sort();
 const workflows=names.map(path=>parseWorkflow(path,read(path)));
 const consumers=[];
 for(const name of names)for(const from of paths){
  if(from===name||from===REGISTRY)continue;
  if(!/\.(?:mjs|js|py|md|json|ya?ml|sh|txt)$/.test(from))continue;
  const body=String(read(from));
  if(body.includes(name))consumers.push({workflow:name,from,kind:'EXACT_PATH_LEXICAL_REFERENCE'});
  else if(body.includes(name.split('/').pop()))consumers.push({workflow:name,from,kind:'BASENAME_LEXICAL_REFERENCE'});
 }
 const result={schema:'ikant-workflow-language-report/1',scope:'ALL_TRACKED_WORKFLOW_FILES',
   count:workflows.length,workflows,consumers,
   plans:data.entries.map(e=>({path:e.path,current:workflows.find(w=>w.path===e.path)?.workflow_name,
    candidate_file:e.proposed_path,candidate_display:e.proposed_display,
    candidate_job_labels:e.proposed_job_labels,domain:e.domain,
    status:e.decision,consumer_status:e.external_consumer_closure})),
   limits:{external_required_checks:'NOT_ATTESTED',private_workflow_callers:'NOT_ATTESTED',
    workflow_identity_changes:'NOT_APPLIED'}};
 result.errors=validateWorkflowLanguage(data,result);
 return result;
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 const report=workflowLanguageReport();console.log(JSON.stringify(report,null,2));
 if(report.errors.length)process.exitCode=1;
}