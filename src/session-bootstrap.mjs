/**
 * Read-only source acquisition verifier + local CLI bridge.
 * Requires that a real Host runner has already materialized source bytes;
 * this script cannot fetch GitHub, install itself or grant host permissions.
 */
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {readFileSync,lstatSync,realpathSync,readdirSync,existsSync,accessSync,constants,mkdtempSync,rmSync,writeFileSync} from 'node:fs';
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
const git=(cwd,...args)=>execFileSync('git',['--no-replace-objects',...args],{cwd,timeout:5000,encoding:'utf8',stdio:['ignore','pipe','pipe']}).trim();
const fail=code=>{throw new Error(code);};
const fileBytes=(dir,path)=>{
 const full=resolve(dir,path),base=realpathSync(dir);
 if(!full.startsWith(base+'/'))fail('SOURCE_PATH_ESCAPE');
 const st=lstatSync(full);
 if(!st.isFile()||st.isSymbolicLink()||st.size>262144)fail('SOURCE_UNTRUSTED_FILE');
 if(realpathSync(full)!==full)fail('SOURCE_ALIAS_OR_SYMLINK');
 return readFileSync(full);
};
// The existing verified setup guide owns the separately distributed Atlas.
// A descriptor is data, never a permission or proof of browser delivery.
export const ATLAS_PATH='docs/ATLAS-iKant-EDU-CORA.pptx';
export const ATLAS_GUIDE='project/INSTALL_SESSION_CHAT.md';
export function parseAtlasDescriptor(bytes){
 const marker='> ATLAS_DESCRIPTOR: ',lines=bytes.toString('utf8').split('\n').filter(l=>l.startsWith(marker));
 if(lines.length!==1)fail('ATLAS_DESCRIPTOR_CARDINALITY');
 let a;try{a=JSON.parse(lines[0].slice(marker.length));}catch{fail('ATLAS_DESCRIPTOR_INVALID');}
 if(!a||Object.keys(a).sort().join(',')!=='bytes,edition,git_blob,path,sha256'||a.path!==ATLAS_PATH||
  !/^R[1-9][0-9]{0,3}$/.test(a.edition)||!HEX.test(a.git_blob)||!(/^[a-f0-9]{64}$/).test(a.sha256)||
  !Number.isSafeInteger(a.bytes)||a.bytes<1||a.bytes>8388608)fail('ATLAS_DESCRIPTOR_INVALID');
 return Object.freeze(a);
}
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
 const dir=resolve(directory),digests=Object.create(null);
 const hashes=Object.fromEntries(SOURCE_FILES.map(path=>{
  const bytes=fileBytes(dir,path);
  if(sourceLock!==null)digests[path]=sha256(bytes);
  return [path,blobSha(bytes)];
 }));
 let kind,gitTree=null,atlas=null;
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
   if(row.sha256!==digests[row.path])fail('SOURCE_LOCK_DIGEST_MISMATCH');
   set.add(row.path);
  }
  if(set.size!==SOURCE_FILES.length)fail('SOURCE_LOCK_INCOMPLETE');
  // This executable owns the current OS2 ingress. A caller-controlled lock
  // cannot elect a historical profile by deleting metadata or setup files.
  // Historical packages must use their own pinned executable; the exact-Git
  // path below remains distinct and does not rely on an external source lock.
  const setup=sourceLock.handoff_setup,profile=sourceLock.handoff_profile;
  const presentation='project/ONESHELL_PRESENTATION.md';
  if(profile!=='OS2_SINGLE_OWNER')fail('SETUP_PROFILE_UNKNOWN');
  const expected=['project/PROMPT.md',presentation,'project/COGNITIVE_BACKLOG_PRESENTATION.md',ATLAS_GUIDE];
  if(!Array.isArray(setup)||setup.length!==expected.length||!expected.every(path=>setup.filter(row=>row?.path===path).length===1))
   fail('SETUP_MANIFEST_MISMATCH');
  let guide;
  for(const path of expected){
   const row=setup.find(x=>x.path===path),bytes=fileBytes(dir,path);
   if(row.sha!==blobSha(bytes)||row.sha256!==sha256(bytes))fail('SETUP_SOURCE_MISMATCH');
   if(path===presentation&&!bytes.toString('utf8').split('\n',1)[0].includes('OS/2.0'))fail('SETUP_PROFILE_MISMATCH');
   if(path===ATLAS_GUIDE)guide=bytes;
  }
  atlas=parseAtlasDescriptor(guide);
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
  runtime_executed:false,operator_grant:'EXTERNAL_REQUIRED',...(atlas?{atlas}: {})});
 LOCAL_RECEIPTS.add(receipt);
 return receipt;
}
// Only deployment entrypoints use this checkout binding. Direct library callers
// remain an operator-owned laboratory interface, not a deployment witness.
// A missing/dirty checkout cannot promote a caller-declared HEAD into a release.
// Session handoff continues to use the independently authenticated source lock.
export function prepareCheckoutFocusSource({directory=root,env=process.env,expectedHead=null,diagnostic=null}={}){
 if(env.IKANT_FOCUS_MODE!=='CANARY')return Object.freeze({status:'NOT_REQUESTED'});
 const declared=env.IKANT_RUNNING_SOURCE_HEAD;
 delete env.IKANT_RUNNING_SOURCE_HEAD;
 try{
  const dir=resolve(directory),head=git(dir,'rev-parse','HEAD');
  if((declared&&declared!==head)||(expectedHead!==null&&expectedHead!==head))fail('RUNNING_SOURCE_HEAD_MISMATCH');
  const source=verifyLocalSource({directory:dir,expectedHead:head});
  // The handoff SOURCE_FILES inventory does not include MCP/Render-only code.
  // Bind the entire tracked src tree at these checkout entrypoints, including
  // the actual transport, identity verifier and all their local dependencies.
  const rows=git(dir,'ls-tree','-r',head,'--','src').split('\n');
  if(!rows.length||rows.length>128)fail('FOCUS_INGRESS_SOURCE_INVENTORY');
  const seen=new Set();
  for(const row of rows){
   const m=/^(100644|100755) blob ([a-f0-9]{40})\t(src\/[A-Za-z0-9_./-]+)$/.exec(row);
   if(!m||seen.has(m[3])||blobSha(fileBytes(dir,m[3]))!==m[2])fail('FOCUS_INGRESS_SOURCE_DRIFT');
   seen.add(m[3]);
  }
  if(!['src/core.mjs','src/session-bootstrap.mjs','src/session-chat.mjs','src/server.mjs','src/m2-loopback.mjs','src/render-ingress.mjs'].every(path=>seen.has(path)))fail('FOCUS_INGRESS_SOURCE_INVENTORY');
  // Ignored/untracked modules and directory aliases are not part of this source.
  const actual=new Set();let traversed=0;
  const scan=(path,depth)=>{
   if(depth>8||++traversed>256||!lstatSync(join(dir,path)).isDirectory()||realpathSync(join(dir,path))!==join(dir,path))fail('FOCUS_INGRESS_SOURCE_INVENTORY');
   for(const entry of readdirSync(join(dir,path),{withFileTypes:true})){
    const child=path+'/'+entry.name;
    if(entry.isDirectory())scan(child,depth+1);
    else if(entry.isFile()&&seen.has(child))actual.add(child);
    else fail('FOCUS_INGRESS_SOURCE_INVENTORY');
   }
  };
  scan('src',0);
  if(actual.size!==seen.size)fail('FOCUS_INGRESS_SOURCE_INVENTORY');
  env.IKANT_RUNNING_SOURCE_HEAD=head;
  return Object.freeze({status:'SOURCE_VERIFIED_SCOPED',head,tree:source.observed_git_tree,files:seen.size});
 }catch(error){
  const reason=/^(SOURCE_|FOCUS_INGRESS_SOURCE_|RUNNING_SOURCE_HEAD_)[A-Z_]+$/.test(error?.message??'')?error.message:'FOCUS_INGRESS_SOURCE_NOT_VERIFIED';
  if(diagnostic)diagnostic.write('CANARY_BASELINE_ONLY: '+reason+'\n');
  return Object.freeze({status:'BASELINE_ONLY',reason});
 }
}

// Local qualified ingress only. Explicit switches (including invalid values)
// retain their existing fail-closed meaning; never configure grants or effects.
export function configureQualifiedCognition(env=process.env){
 env.IKANT_COGNITION_MODE??='COMPLETE';
 if(env.IKANT_COGNITION_MODE==='COMPLETE'){
  env.IKANT_EPISTEMIC_REVISION_MODE??='ON';
  env.IKANT_COGNITIVE_UTILITY_MODE??='ON';
  env.IKANT_ADAPTIVE_STRATEGY_MODE??='SHADOW';
  // The qualified local product uses the settled voice; explicit OFF/RCI and
  // LEGACY retain their existing rollback semantics. No grant is configured.
  env.IKANT_CHARACTER_MODE??='RCI_PRAGMATIC';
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
 if(manifestPath!==undefined){
  if(!isAbsolute(manifestPath))fail('SOURCE_LOCK_ABSOLUTE_PATH_REQUIRED');
  const st=lstatSync(manifestPath);
  if(!st.isFile()||st.isSymbolicLink()||st.size>16384)fail('SOURCE_LOCK_FILE_UNTRUSTED');
  lock=JSON.parse(readFileSync(manifestPath,'utf8'));
  if(lock===null)fail('SOURCE_LOCK_INVALID');
 }
 const receipt=verifyLocalSource({directory,expectedHead:head,sourceLock:lock});
 // Prevent a caller-controlled environment from contradicting the verified local source.
 if(process.env.IKANT_RUNNING_SOURCE_HEAD&&process.env.IKANT_RUNNING_SOURCE_HEAD!==head)fail('RUNNING_SOURCE_HEAD_MISMATCH');
 process.env.IKANT_RUNNING_SOURCE_HEAD=head;
 configureQualifiedCognition();
 // Only after the complete source readback may the local cognitive runner start.
 const {initializeIdentityProjection}=await import('./core.mjs');
 initializeIdentityProjection();
 const {runLocalSessionLines,runHostIngressLines,runHostLanguageLines}=await import('./session-chat.mjs');
 if(action==='--host-language'){
  const diarySwitch=process.env.IKANT_DIARY_AUTO_ENABLED??'1';
  const qualified=receipt.atlas!==undefined;
  if(qualified&&!['0','1'].includes(diarySwitch))fail('DIARY_AUTO_SWITCH_INVALID');
  const diary=(diarySwitch==='1'||process.env.IKANT_DIARY_OPERATOR_APPROVED==='1')?{
   operatorApproved:process.env.IKANT_DIARY_OPERATOR_APPROVED==='1',
   userApproved:process.env.IKANT_DIARY_USER_APPROVED==='1',
   approvedSession:process.env.IKANT_DIARY_APPROVED_SESSION??null,
   outputDirectory:process.env.IKANT_DIARY_OUTPUT_DIR??null}:null;
  const requireDiary=qualified&&diarySwitch==='1';
  const {checkCognitiveDiaryReadiness}=await import('./cognitive-backlog.mjs');
  const diary_preflight=qualified?(requireDiary?checkCognitiveDiaryReadiness(diary,diary.approvedSession):{status:'EXPLICIT_OPT_OUT',reason:null}):null;
  output.write(JSON.stringify(diary_preflight?{...receipt,diary_preflight}:receipt)+'\n');
  await runHostLanguageLines(input,output,{sourceReceipt:receipt,diary,requireDiary,diaryInitiallyEnabled:diarySwitch==='1'});
 }else{
  output.write(JSON.stringify(receipt)+'\n');
  if(action==='--host-ingress')await runHostIngressLines(input,output,{sourceReceipt:receipt});
  else await runLocalSessionLines(input,output,{sourceReceipt:receipt});
 }
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url))
 runBootstrap().catch(e=>{process.stderr.write('BOOTSTRAP_BLOCKED: '+e.message+'\n');process.exitCode=1;});
