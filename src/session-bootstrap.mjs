/**
 * Read-only source acquisition verifier + local CLI bridge.
 * Requires that a real Host runner has already materialized source bytes;
 * this script cannot fetch GitHub, install itself or grant host permissions.
 */
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {readFileSync,lstatSync,realpathSync,existsSync,accessSync,constants,mkdtempSync,rmSync,writeFileSync} from 'node:fs';
import {dirname,resolve,join,isAbsolute} from 'node:path';
import {tmpdir} from 'node:os';
import {fileURLToPath} from 'node:url';
// Delay loading the cognitive core until after source verification.

// Bounded read-only documentary data consumed by cognitiveTurn; not executable instructions.
export const DOCUMENT_DATA_FILES=Object.freeze([
 'README.md','docs/COGNITIVE_RESPONSIBILITIES.md','docs/MCP_FIRST_DEVELOPER.md',
 'docs/ROADMAP.md','contracts/documentation-reader-dod.json'
]);
export const SOURCE_FILES=Object.freeze([
 ...DOCUMENT_DATA_FILES,
 'ontology.json','package.json','src/core.mjs','src/faculties.mjs',
 'src/oneshell.mjs','src/oneshell-visual.mjs','src/openai-responses.mjs','src/session-chat.mjs',
 'src/session-bootstrap.mjs','src/store.mjs','src/witness-fence.mjs','src/cognitive-backlog.mjs',
 'src/focus-trust-policy.mjs','src/decision-control-admission.mjs',
 'assets/cognitive-backlog-template.html'
]);
const HEX=/^[a-f0-9]{40}$/;
const LOCAL_RECEIPTS=new WeakSet();
export const isLocalSourceReceipt=value=>value!==null&&typeof value==='object'&&LOCAL_RECEIPTS.has(value);
const root=resolve(fileURLToPath(new URL('..',import.meta.url)));
const sha256=b=>createHash('sha256').update(b).digest('hex');
const blobSha=b=>createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex');
const git=(cwd,...args)=>execFileSync('git',args,{cwd,timeout:5000,encoding:'utf8',stdio:['ignore','pipe','pipe']}).trim();
const fail=code=>{throw new Error(code);};
const fileBytes=(dir,path)=>{
 const full=resolve(dir,path),base=realpathSync(dir);
 if(!full.startsWith(base+'/'))fail('SOURCE_PATH_ESCAPE');
 const st=lstatSync(full);
 if(!st.isFile()||st.isSymbolicLink()||st.size>262144)fail('SOURCE_UNTRUSTED_FILE');
 if(realpathSync(full)!==full)fail('SOURCE_ALIAS_OR_SYMLINK');
 return readFileSync(full);
};
export function probeHostCapabilities({directory=root}={}){
 const caps={node_version:process.versions.node,node_compatible:false,git_available:false,
  source_readable:false,private_temp_write:false,runner_executed:true,host_chat_delivery:'NOT_ATTESTED'};
 const parts=process.versions.node.split('.').map(Number);
 caps.node_compatible=(parts[0]>22||parts[0]===22&&parts[1]>=13);
 try{git(directory,'--version');caps.git_available=true;}catch{}
 try{accessSync(join(directory,'src','session-chat.mjs'),constants.R_OK);caps.source_readable=true;}catch{}
 let tmp=null;
 try{tmp=mkdtempSync(join(tmpdir(),'ikant-pr3-probe-'));writeFileSync(join(tmp,'check'),'ok',{mode:0o600});
  caps.private_temp_write=readFileSync(join(tmp,'check'),'utf8')==='ok';
 }catch{}finally{if(tmp)rmSync(tmp,{force:true,recursive:true});}
 return Object.freeze({schema:'ikant-session-chat-capabilities/1',...caps});
}
export function verifyLocalSource({directory=root,expectedHead,sourceLock=null}={}){
 if(typeof expectedHead!=='string'||!HEX.test(expectedHead))fail('SOURCE_EXPECTED_HEAD_REQUIRED');
 const dir=resolve(directory),hashes=Object.fromEntries(SOURCE_FILES.map(path=>[path,blobSha(fileBytes(dir,path))]));
 let kind,gitTree=null;
 if(sourceLock!==null){
  if(sourceLock?.schema!=='ikant-session-source-lock/1'||
     sourceLock.repository!=='Luke883i/iKant-EDU'||
     sourceLock.head!==expectedHead||
     !Array.isArray(sourceLock.blobs)||sourceLock.blobs.length!==SOURCE_FILES.length)
     fail('SOURCE_LOCK_INVALID');
  const set=new Set();
  for(const row of sourceLock.blobs){
   if(!row||!SOURCE_FILES.includes(row.path)||set.has(row.path)||!HEX.test(row.sha)||
     hashes[row.path]!==row.sha)fail('SOURCE_LOCK_BLOB_MISMATCH');
   set.add(row.path);
  }
  if(set.size!==SOURCE_FILES.length)fail('SOURCE_LOCK_INCOMPLETE');
  kind='EXTERNAL_LOCK_BYTES_VERIFIED_GITHUB_ORIGIN_NOT_ATTESTED';
 }else{
  try {
   if(realpathSync(git(dir,'rev-parse','--show-toplevel'))!==realpathSync(dir))
    fail('SOURCE_GIT_ROOT_MISMATCH');
   if(git(dir,'rev-parse','HEAD')!==expectedHead)fail('SOURCE_HEAD_DRIFT');
   gitTree=git(dir,'rev-parse','HEAD^{tree}');
   if(git(dir,'status','--porcelain','--untracked-files=no','--',...SOURCE_FILES))
    fail('SOURCE_TRACKED_DIRTY');
   for(const path of SOURCE_FILES){
    const entry=git(dir,'ls-tree','HEAD','--',path);
    if(!entry||entry.split('\t')[1]!==path||entry.split('\t')[0].split(' ')[2]!==hashes[path])
     fail('SOURCE_GIT_BLOB_MISMATCH');
   }
  }catch(err){
   if(String(err.message).startsWith('SOURCE_'))throw err;
   fail('SOURCE_GIT_CHECK_UNAVAILABLE');
  }
  kind='LOCAL_GIT_TREE_AND_BLOBS_REOPENED';
 }
 const stable=JSON.stringify(SOURCE_FILES.map(path=>({path,sha:hashes[path]})));
 const receipt=Object.freeze({schema:'ikant-session-bootstrap-receipt/1',status:'PASS_SCOPED',
  expected_head:expectedHead,observed_git_tree:gitTree,source_kind:kind,
  files_checked:SOURCE_FILES.length,files_sha256:sha256(stable),
  host_git_origin:'NOT_ATTESTED',native_chat_delivery:'NOT_ATTESTED',
  runtime_executed:false,operator_grant:'EXTERNAL_REQUIRED'});
 LOCAL_RECEIPTS.add(receipt);
 return receipt;
}
// Local qualified ingress only. Explicit switches (including invalid values)
// retain their existing fail-closed meaning; never configure grants or effects.
export function configureQualifiedCognition(env=process.env){
 env.IKANT_COGNITION_MODE??='COMPLETE';
 if(env.IKANT_COGNITION_MODE==='COMPLETE'){
  env.IKANT_EPISTEMIC_REVISION_MODE??='ON';
  env.IKANT_COGNITIVE_UTILITY_MODE??='ON';
  env.IKANT_ADAPTIVE_STRATEGY_MODE??='SHADOW';
 }
}
export async function runBootstrap(argv=process.argv.slice(2),{output=process.stdout,input=process.stdin,directory=root}={}){
 const [action,head,manifestPath]=argv;
 if(action==='--probe'){
  output.write(JSON.stringify(probeHostCapabilities({directory}))+'\n');return;
 }
 if(!['--run','--host-ingress','--host-language'].includes(action)||!HEX.test(head)||argv.length>3)fail('BOOTSTRAP_USAGE');
 if(!probeHostCapabilities({directory}).node_compatible)fail('BOOTSTRAP_NODE_TOO_OLD');
 let lock=null;
 if(manifestPath){
  if(!isAbsolute(manifestPath))fail('SOURCE_LOCK_ABSOLUTE_PATH_REQUIRED');
  const st=lstatSync(manifestPath);
  if(!st.isFile()||st.isSymbolicLink()||st.size>16384)fail('SOURCE_LOCK_FILE_UNTRUSTED');
  lock=JSON.parse(readFileSync(manifestPath,'utf8'));
 }
 const receipt=verifyLocalSource({directory,expectedHead:head,sourceLock:lock});
 // Prevent a caller-controlled environment from contradicting the verified local source.
 if(process.env.IKANT_RUNNING_SOURCE_HEAD&&process.env.IKANT_RUNNING_SOURCE_HEAD!==head)fail('RUNNING_SOURCE_HEAD_MISMATCH');
 process.env.IKANT_RUNNING_SOURCE_HEAD=head;
 configureQualifiedCognition();
 // Only after the complete source readback may the local cognitive runner start.
 output.write(JSON.stringify(receipt)+'\n');
 const {runLocalSessionLines,runHostIngressLines,runHostLanguageLines}=await import('./session-chat.mjs');
 if(action==='--host-language'){
  const diary=process.env.IKANT_DIARY_AUTO_ENABLED==='1'?{
   operatorApproved:process.env.IKANT_DIARY_OPERATOR_APPROVED==='1',
   userApproved:process.env.IKANT_DIARY_USER_APPROVED==='1',
   approvedSession:process.env.IKANT_DIARY_APPROVED_SESSION??null,
   outputDirectory:process.env.IKANT_DIARY_OUTPUT_DIR??null}:null;
  await runHostLanguageLines(input,output,{sourceReceipt:receipt,diary});
 }
 else if(action==='--host-ingress')await runHostIngressLines(input,output,{sourceReceipt:receipt});
 else await runLocalSessionLines(input,output,{sourceReceipt:receipt});
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url))
 runBootstrap().catch(e=>{process.stderr.write('BOOTSTRAP_BLOCKED: '+e.message+'\n');process.exitCode=1;});
