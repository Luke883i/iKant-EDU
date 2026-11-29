/** Create a scoped evidence request; never turn a submitted owner claim into an automatic PASS. */
import {readFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {resolve,dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
import {trackedFiles} from './architecture-census.mjs';
const ROOT=resolve(dirname(fileURLToPath(import.meta.url)),'..');
export const INTAKE='contracts/architecture-external-consumer-intake.json';
const IDS=['project_host','plugin_client','render_mcp','legacy_server','workflow_policy'];
const H=/^[a-f0-9]{40}$/;
export function verifyIntake(c,paths){
 const errors=[];
 if(c?.schema!=='ikant-external-consumer-attestation-intake/1'||
    c?.authority!=='STRUCTURED_REQUEST_ONLY_NOT_ATTESTATION'||
    c?.global_result!=='BLOCKED_EXTERNAL')errors.push('FORGED_EXTERNAL_ACCEPTANCE');
 if(c?.acceptance!=='OWNER_DECISION_AND_INDEPENDENT_LIVE_CLIENT_OR_SERVICE_PROOF_AND_COMPATIBILITY_AND_REVOKE_OR_ROLLBACK')errors.push('EXTERNAL_ORACLE_WEAKENED');
 if(JSON.stringify((c?.consumers??[]).map(x=>x.id))!==JSON.stringify(IDS))errors.push('EXTERNAL_SURFACE_COVERAGE_DRIFT');
 const present=new Set(paths);
 for(const x of c?.consumers??[]){
  if(!x.title||!x.owner_role||!x.question||!x.needs||!x.scenario||!present.has(x.source_path))
   errors.push('INVALID_OWNER_REQUEST:'+x.id);
  if(x.status!=='BLOCKED_EXTERNAL')errors.push('UNVERIFIED_OWNER_ACCEPTANCE:'+x.id);
 }
 if(!Array.isArray(c?.claims))errors.push('CLAIMS_SCHEMA_MISSING');
 for(const claim of c?.claims??[]){
  if(!IDS.includes(claim.consumer_id)||!H.test(claim.target_sha??'')||
    !claim.evidence_uri||!claim.owner_identifier||!claim.observed_at||
    !claim.positive_oracle||!claim.negative_oracle)
     errors.push('UNSUPPORTED_CLAIM:'+String(claim.consumer_id));
  if(claim.status!=='SUBMITTED_UNVERIFIED'&&claim.status!=='REFUTED')
     errors.push('UNTRUSTED_CLAIM_PROMOTED:'+String(claim.consumer_id));
 }
 if(!c?.prohibited?.includes('DIGEST_IS_HUMAN_SIGNATURE')||
    !c?.prohibited?.includes('NO_PUBLIC_SEARCH_HITS_PROVES_ABSENCE'))
  errors.push('OPEN_WORLD_DISCLAIMER_MISSING');
 return [...new Set(errors)];
}
export function buildOwnerRequest(c,head){
 if(!H.test(head))throw Error('HEAD_REQUIRED');
 return {schema:'ikant-external-client-request/1',head,owner_action:'EXPLICIT_REVIEW_AND_REAL_RUNTIME_READBACK_REQUIRED',
  entries:c.consumers.map(x=>({id:x.id,owner_role:x.owner_role,title:x.title,
   owner_question:x.question,test_plan:x.scenario,required_evidence:x.needs,
   source_path:x.source_path,status:'BLOCKED_EXTERNAL'})),
  claims_status:'NO_CLAIM_IS_INDEPENDENTLY_VERIFIED_BY_THIS_SCRIPT',
  acceptance:'BLOCKED_EXTERNAL'};
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 const c=JSON.parse(readFileSync(resolve(ROOT,INTAKE),'utf8'));
 const errors=verifyIntake(c,trackedFiles(ROOT));
 const head=execFileSync('git',['rev-parse','HEAD'],{cwd:ROOT,encoding:'utf8'}).trim();
 console.log(JSON.stringify({schema:'ikant-external-intake-check/1',head,
  status:errors.length?'REFUTED':'PASS_SCOPED_REQUEST_ONLY',
  validation_errors:errors,request:buildOwnerRequest(c,head)},null,2));
 if(errors.length)process.exitCode=1;
}