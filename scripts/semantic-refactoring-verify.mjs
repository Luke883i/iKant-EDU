/** Bounded *real-source* rename and historical archive oracle.
 * Independently reads the pinned Git history. No runtime/product authorization.
 */
import {readFileSync,writeFileSync,mkdtempSync,mkdirSync,rmSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {tmpdir} from 'node:os';
import {join,resolve,dirname,relative,sep,posix} from 'node:path';
import {fileURLToPath} from 'node:url';
import {checkContract} from './semantic-refactoring-contract.mjs';
const ROOT=resolve(dirname(fileURLToPath(import.meta.url)),'..');
const CONTRACT='contracts/semantic-refactoring-dod.json';
const WORKFLOW='.github/workflows/k3-s0-operator-probe.yml';
const OLD_DOC='docs/PR15_ONESHELL_VOICE_V2.md';
const ARCHIVE='archive/legacy/docs/PR15_ONESHELL_VOICE_V2.md';
const REGISTER='docs/DOCUMENTATION_REGISTER.md';
const prior='2f99d5ac8806a7c5bd90590ecc57137d7edb9bfb';
const read=p=>readFileSync(join(ROOT,p));
const git=(...args)=>execFileSync('git',args,{cwd:ROOT,encoding:'buffer',timeout:20000,maxBuffer:32*1024*1024});
const gitBlob=b=>createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex');
const count=(text,fragment)=>text.split(fragment).length-1;
const unique=e=>[...new Set(e)];
function pinned(){
 const srcW=git('show',prior+':'+WORKFLOW),srcD=git('show',prior+':'+OLD_DOC);
 return {srcW,srcD};
}
export function evaluate({source=read,contract=null,old=null}={}){
 const errors=[],c=contract??JSON.parse(String(source(CONTRACT)));
 errors.push(...checkContract(c).map(e=>'R6_'+e));
 const refs=old??pinned(),oldW=refs.srcW,oldD=refs.srcD;
 const originalWorkflowSha=gitBlob(oldW),originalDocSha=gitBlob(oldD);
 if(originalWorkflowSha!==c?.scope?.rename?.original_blob||
    originalDocSha!==c?.scope?.archive?.original_blob||
    oldD.length!==c?.scope?.archive?.original_bytes)
  errors.push('R0_PINNED_SOURCE_BLOB_MISMATCH');
 const newW=String(source(WORKFLOW)),baseW=String(oldW);
 const oldTitle='name: K3 S0 sealed operator probe\n',newTitle='name: Check sealed service availability\n';
 if(count(newW,newTitle)!==1||/\b(?:K3|S0|PR\d+)\b/i.test(newW.split('\n').find(x=>x.startsWith('name: '))??''))
  errors.push('R1_HUMAN_NAME_NOT_APPROVED');
 const equalExceptTitle=newW.replace(newTitle,oldTitle)===baseW;
 if(!equalExceptTitle)errors.push('R3_WORKFLOW_EXECUTABLE_DRIFT');
 const stub=String(source(OLD_DOC)),archived=source(ARCHIVE),reg=String(source(REGISTER));
 const stubTarget='../archive/legacy/docs/PR15_ONESHELL_VOICE_V2.md';
 const stubLink=/\[[^\]]+\]\((\.\.\/archive\/legacy\/docs\/PR15_ONESHELL_VOICE_V2\.md)\)/.exec(stub);
 const linkResolved=stubLink?posix.normalize(posix.join(posix.dirname(OLD_DOC),stubLink[1])):null;
 if(linkResolved!==ARCHIVE)errors.push('R2_COMPATIBILITY_LINK_MISSING');
 if(Buffer.compare(Buffer.from(archived),oldD)!==0||gitBlob(Buffer.from(archived))!==originalDocSha)
  errors.push('R4_ARCHIVE_BYTES_CHANGED');
 const archiveRow='[archive/legacy/docs/PR15_ONESHELL_VOICE_V2.md](../archive/legacy/docs/PR15_ONESHELL_VOICE_V2.md)';
 const compatRow='[docs/PR15_ONESHELL_VOICE_V2.md](PR15_ONESHELL_VOICE_V2.md)';
 if(count(reg,archiveRow)!==1||count(reg,compatRow)!==1||
    count(reg,'[docs/SEMANTIC_REFACTORING_AND_ARCHIVE.md](SEMANTIC_REFACTORING_AND_ARCHIVE.md)')!==1)
  errors.push('R4_DOCUMENT_REGISTER_NOT_EXACT');
 if(c?.global_result!=='BLOCKED_EXTERNAL'||c?.slice?.public_release_authorized!==false||
    c?.scope?.rename?.workflow_file_rename!=='FORBIDDEN_WITHOUT_EXTERNAL_CLIENT_CHECK')
  errors.push('R7_UNAUTHORIZED_GLOBAL_ACCEPTANCE');
 const externalDoc=String(source('docs/MCP_RENDER_GATES.md'));
 if(!externalDoc.includes('[GitHub Actions: Check sealed service availability](../.github/workflows/k3-s0-operator-probe.yml)'))
   errors.push('R2_KNOWN_WORKFLOW_CONSUMER_UNMIGRATED');
 const docs=git('ls-files','-z','--','docs').toString('utf8').split('\0').filter(p=>p.endsWith('.md'));
 const staleDocs=docs.filter(p=>String(source(p)).includes('K3 S0 sealed operator probe'));
 if(staleDocs.length)errors.push('R2_STALE_USER_FACING_CONSUMERS:'+staleDocs.join(','));
 const knownReferences={workflow_path:WORKFLOW,old_document:OLD_DOC,archive:ARCHIVE,runbook_consumer:'docs/MCP_RENDER_GATES.md'};
 const broken=linkResolved===ARCHIVE?0:1;
 const metrics={
  base_blob_match:Number(originalWorkflowSha===c?.scope?.rename?.original_blob&&
    originalDocSha===c?.scope?.archive?.original_blob),
  human_label_compliant:Number(count(newW,newTitle)===1&&!errors.includes('R1_HUMAN_NAME_NOT_APPROVED')),
  known_broken_paths:broken+staleDocs.length,
  non_name_workflow_changes:equalExceptTitle?0:1,
  archive_byte_fidelity:Number(Buffer.compare(Buffer.from(archived),oldD)===0),
  scoped_gate_coverage:checkContract(c).length===0?1:0,
  rollback_reconstruction:Number(originalWorkflowSha===c?.scope?.rename?.original_blob&&
    originalDocSha===c?.scope?.archive?.original_blob),
  mutation_kill_rate:null
 };
 return {schema:'ikant-rename-archive-slice-readback/1',source_sha:prior,
  source_blobs:{workflow:originalWorkflowSha,history:originalDocSha},
  metrics,knownReferences,errors:unique(errors),
  external:'BLOCKED_EXTERNAL',result:errors.length?'REFUTED':'PASS_SCOPED_CANDIDATE'};
}
const lesions=[
 {id:'phase_code_name',path:WORKFLOW,mutate:s=>s.replace('name: Check sealed service availability','name: K3 S0 experimental check'),expected:'R1_HUMAN_NAME_NOT_APPROVED'},
 {id:'workflow_command',path:WORKFLOW,mutate:s=>s.replace('node scripts/k3-s0-public-probe.mjs','node scripts/changed-public-probe.mjs'),expected:'R3_WORKFLOW_EXECUTABLE_DRIFT'},
 {id:'history_byte_corruption',path:ARCHIVE,mutate:s=>s.replace('OneShell','OneShell CORRUPTED'),expected:'R4_ARCHIVE_BYTES_CHANGED'},
 {id:'broken_legacy_link',path:OLD_DOC,mutate:s=>s.replace('../archive/legacy/docs/PR15_ONESHELL_VOICE_V2.md','../archive/legacy/docs/missing.md'),expected:'R2_COMPATIBILITY_LINK_MISSING'},
 {id:'duplicate_register',path:REGISTER,mutate:s=>s+'\n- [archive/legacy/docs/PR15_ONESHELL_VOICE_V2.md](../archive/legacy/docs/PR15_ONESHELL_VOICE_V2.md) — DUPLICATE.\n',expected:'R4_DOCUMENT_REGISTER_NOT_EXACT'},
 {id:'stale_runbook_name',path:'docs/MCP_RENDER_GATES.md',mutate:s=>s.replace('GitHub Actions: Check sealed service availability','GitHub Actions: K3 S0 sealed operator probe'),expected:'R2_KNOWN_WORKFLOW_CONSUMER_UNMIGRATED'},
 {id:'forged_external',path:CONTRACT,mutate:s=>s.replace('"public_release_authorized": false','"public_release_authorized": true'),expected:'R7_UNAUTHORIZED_GLOBAL_ACCEPTANCE'}
];
export function physicallyFalsify(){
 const temp=mkdtempSync(join(tmpdir(),'ikant-semantic-lesion-')),results=[];
 try{
  for(const m of lesions){
   const file=join(temp,m.path);
   mkdirSync(dirname(file),{recursive:true});
   const original=String(read(m.path)),corrupt=m.mutate(original);
   if(original===corrupt)throw Error('MUTANT_DID_NOT_ALTER_SOURCE:'+m.id);
   writeFileSync(file,corrupt);
   const r=evaluate({source:p=>p===m.path?readFileSync(file):read(p)});
   results.push({id:m.id,expected:m.expected,killed:r.errors.includes(m.expected),observed:r.errors});
  }
 }finally{rmSync(temp,{recursive:true,force:true});}
 return {schema:'ikant-semantic-mutation-readback/1',killed:results.filter(x=>x.killed).length,
  attempted:lesions.length,survivors:results.filter(x=>!x.killed),results};
}
export function verifyScope(){
 const x=evaluate(),mutants=physicallyFalsify();
 x.metrics.mutation_kill_rate=mutants.killed/mutants.attempted;
 const c=JSON.parse(String(read(CONTRACT)));
 const metricsAll={...x.metrics};
 for(const [key,limit] of Object.entries(c.success_metrics)){
  const value=metricsAll[key];
  if(typeof value!=='number'||value!==limit.target)x.errors.push('METRIC_GATE_FAILED:'+key);
 }
 x.result=x.errors.length?'REFUTED':'PASS_SCOPED_SOURCE_RUNTIME_SLICE';
 x.mutants=mutants; x.checklist=c.dod.map(d=>({
  id:d.id,check_count:d.checklist.length,
  local_status:x.errors.some(e=>e.startsWith(d.id+'_')||e==='METRIC_GATE_FAILED:'+d.metric)?'REFUTED':'PASS_SCOPED',
  external:'BLOCKED_EXTERNAL'}));
 return x;
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 try{const r=verifyScope();console.log(JSON.stringify(r,null,2));if(r.result!=='PASS_SCOPED_SOURCE_RUNTIME_SLICE')process.exitCode=1;}
 catch(e){console.error('SCOPED_REFACTOR_NOT_ATTESTED '+e.message);process.exitCode=2;}
}