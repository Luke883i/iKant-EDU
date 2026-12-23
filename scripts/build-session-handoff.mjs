/** Offline handoff: Git objects -> 10 verified runtime files + source-lock.json.
 * GitHub Actions itself creates the *single download ZIP*. No ZIP codec here.
 * No network, npm package, owner or MCP entrypoint is introduced.
 */
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {readFileSync,writeFileSync,mkdirSync,existsSync} from 'node:fs';
import {resolve,join,dirname,posix} from 'node:path';
import {fileURLToPath} from 'node:url';
import {SOURCE_FILES,DOCUMENT_DATA_FILES,ATLAS_PATH,ATLAS_GUIDE,parseAtlasDescriptor} from '../src/session-bootstrap.mjs';
import {ONESHELL_BRAND} from '../src/oneshell-visual.mjs';

const ROOT=resolve(fileURLToPath(new URL('..',import.meta.url)));
export const REPOSITORY='Luke883i/iKant-EDU';
export const VERIFIER_PATH='scripts/verify-session-handoff.py';
export const BRAND_PATH=ONESHELL_BRAND.logo_path;
export const FIELD_HOST_FILES=Object.freeze(['scripts/session-host-carrier.py','scripts/oneshell-field-projection.py','assets/branding/ikant-voice-avatar.png','scripts/host-brand-plan.py','scripts/host-brand-transport.py','scripts/host-continuity.py','scripts/host-diary-attachment.mjs','scripts/oneshell-consumer.py','scripts/oneshell-last-mile.py']);
export const FIELD_HOST_PROFILE='FIELD3_HOST_EXTENSION/3';
// Installation materials are verified as data, never executed as runtime owners.
export const SETUP_FILES=Object.freeze([
 'project/PROMPT.md','project/ONESHELL_PRESENTATION.md',
 'project/COGNITIVE_BACKLOG_PRESENTATION.md','project/INSTALL_SESSION_CHAT.md'
]);
const REG_SHA=/^[a-f0-9]{40}$/;
const MAX_FILE=262144;
const pathOK=p=>typeof p==='string'&&/^[A-Za-z0-9_./-]+$/.test(p)&&
  !p.startsWith('/')&&!p.endsWith('/')&&p.split('/').every(x=>x!=='.'&&x!=='..'&&x);
const die=s=>{throw new Error(s)};
const hash=(alg,b)=>createHash(alg).update(b).digest('hex');
const blobSha=b=>createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex');
const git=(cwd,args)=>execFileSync('git',args,{cwd,timeout:8000,maxBuffer:8388608,stdio:['ignore','pipe','pipe']});
/** Conservative lexer: strip comments without erasing executable imports.
 * Invalid or unsupported template dependencies fail closed; not an ECMAScript parser.
 */
function maskComments(source,path){
 let out='',i=0;
 while(i<source.length){
  const c=source[i],n=source[i+1];
  if(c==="'"||c==='"'){
   const q=c,begin=i++;
   while(i<source.length){
    if(source[i]==='\\'){i+=2;continue}
    if(source[i++]===q)break;
   }
   out+=source.slice(begin,i);continue;
  }
  if(c===String.fromCharCode(96)){
   const begin=i++;
   while(i<source.length){
    if(source[i]==='\\'){i+=2;continue}
    if(source[i++]===String.fromCharCode(96))break;
   }
   const literal=source.slice(begin,i);
   if(/\$\{/.test(literal)&&/\b(?:import|require|URL)\b/.test(literal))
     die('UNSUPPORTED_TEMPLATE_DEPENDENCY:'+path);
   out+=literal.replace(/[^\n]/g,' ');continue;
  }
  if(c==='/'&&n==='*'){
   const end=source.indexOf('*/',i+2);
   if(end<0)die('UNTERMINATED_COMMENT:'+path);
   out+=source.slice(i,end+2).replace(/[^\n]/g,' ');i=end+2;continue;
  }
  if(c==='/'&&n==='/'){
   const end=source.indexOf('\n',i),stop=end<0?source.length:end;
   out+=' '.repeat(stop-i);i=stop;continue;
  }
  out+=c;i++;
 }
 return out;
}
export function scanRefs(source,path){
 source=maskComments(source,path);
 if(/\b(?:require|eval|createRequire)\s*\(|\bimport\.meta\.resolve\s*\(/.test(source))
   die('UNSUPPORTED_DYNAMIC_LOADER:'+path);
 const refs=[];
 const staticRe=/(?:^|\n)\s*(?:import\s+(?:[^;\n]*?\s+from\s*)?|export\s+[^;\n]*?\s+from\s*)(['"])([^'"\n]+)\1/g;
 const dynamicRe=/\bimport\s*\(\s*(['"])([^'"\n]+)\1\s*\)/g;
 const urlRe=/new\s+URL\s*\(\s*(['"])([^'"\n]+)\1\s*,\s*import\.meta\.url\s*\)/g;
 let m,stat=0,dyn=0,urls=0;
 while((m=staticRe.exec(source))){refs.push(m[2]);stat++}
 while((m=dynamicRe.exec(source))){refs.push(m[2]);dyn++}
 while((m=urlRe.exec(source))){urls++;if(m[2].startsWith('.')&&m[2]!=='..'&&
   m[2]!=='.'&&!m[2].endsWith('/'))refs.push(m[2])}
 const imports=(source.match(/(?:^|\n)\s*import(?!\s*\()\s+/g)||[]).length;
 const exports=(source.match(/(?:^|\n)\s*export\s+[^;\n]*?\s+from\s*['"]/g)||[]).length;
 if(stat!==imports+exports)die('UNRECOGNIZED_STATIC_IMPORT:'+path);
 if(dyn!==(source.match(/\bimport\s*\(/g)||[]).length)
  die('UNRECOGNIZED_DYNAMIC_IMPORT:'+path);
 if(urls!==(source.match(/new\s+URL\s*\([^)]*import\.meta\.url\s*\)/g)||[]).length)
  die('UNRECOGNIZED_SOURCE_ASSET:'+path);
 return refs.map(spec=>{
  if(spec.startsWith('node:'))return null;
  if(!spec.startsWith('./')&&!spec.startsWith('../'))
   die('EXTERNAL_IMPORT_REQUIRES_REVIEW:'+path+':'+spec);
  const next=posix.normalize(posix.join(posix.dirname(path),spec));
  if(!pathOK(next))die('SOURCE_PATH_ESCAPE:'+path);
  return next;
 }).filter(Boolean);
}
export function dependencyClosure(read){
 const seen=new Set(),pending=['src/session-bootstrap.mjs',...DOCUMENT_DATA_FILES];
 while(pending.length){
  const file=pending.pop();
  if(seen.has(file))continue;
  if(!pathOK(file))die('SOURCE_PATH_INVALID');
  const bytes=read(file);
  if(!Buffer.isBuffer(bytes)||bytes.length>MAX_FILE)die('SOURCE_BYTES_INVALID:'+file);
  seen.add(file);
  if(file.endsWith('.mjs')||file.endsWith('.js'))
   for(const next of scanRefs(bytes.toString('utf8'),file))pending.push(next);
 }
 return [...seen].sort();
}
function filesList(){
 if(!Array.isArray(SOURCE_FILES)||SOURCE_FILES.length<2||
   new Set(SOURCE_FILES).size!==SOURCE_FILES.length||
   SOURCE_FILES.some(p=>!pathOK(p))||
   !SOURCE_FILES.includes('package.json')||!SOURCE_FILES.includes('ontology.json'))
   die('SOURCE_FILES_INVALID');
 return [...SOURCE_FILES].sort();
}
function checkOwnerBoundary(read,paths){
 const code=paths.filter(p=>p.endsWith('.mjs')||p.endsWith('.js'));
 let vaults=0,cognitive=0,receipts=0;
 for(const path of code){
  const text=read(path).toString('utf8');
  for(const m of text.matchAll(/\b(?:class|const|let|var|(?:async\s+)?function)\s+StateVault\b/g)){
   vaults++;
   if(path!=='src/store.mjs')die('OWNER_WRITER_COLLISION:'+path);
  }
  for(const m of text.matchAll(/\b(?:class|const|let|var|(?:async\s+)?function)\s+cognitiveTurn\b/g)){
   cognitive++;
   if(path!=='src/core.mjs')die('OWNER_COGNITIVE_COLLISION:'+path);
  }
  for(const m of text.matchAll(/\b(?:class|const|let|var|(?:async\s+)?function)\s+verifyLocalTurnReceipt\b/g)){
   receipts++;
   if(path!=='src/core.mjs')die('OWNER_RECEIPT_COLLISION:'+path);
  }
  if(path!=='src/store.mjs'&&/\b(?:from|import)\s*['"]node:sqlite['"]|new\s+DatabaseSync\s*\(/.test(text))
   die('OWNER_WRITER_COLLISION:'+path);
 }
 if(vaults!==1||cognitive!==1||receipts!==1)die('OWNER_CATALOG_CHANGED_REQUIRES_REVIEW');
}
function verifyGraph(read){
 const listed=filesList();
 const actual=dependencyClosure(read);
 if(JSON.stringify(actual)!==JSON.stringify([...listed.filter(p=>p!=='package.json'),BRAND_PATH].sort()))
  die('SOURCE_GRAPH_DRIFT');
 const packageInfo=JSON.parse(read('package.json').toString('utf8'));
 if(['dependencies','optionalDependencies','peerDependencies'].some(x=>
  Object.keys(packageInfo[x]||{}).length))die('EXTERNAL_PACKAGES_REQUIRE_REVIEW');
 checkOwnerBoundary(read,listed);
 return listed;
}
/** Read-only artifact URL projection from authenticated GitHub metadata.
 * Result requires GitHub login; does not prove user-browser reachability.
 */
// GitHub timestamps and the lookup clock are explicit UTC instants, not
// coerced JSON values or dates that Date.parse silently normalizes.
export function parseHandoffUtc(x){
 if(typeof x!=='string'||!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{3})?Z$/.test(x))return NaN;
 const t=Date.parse(x);return Number.isFinite(t)&&new Date(t).toISOString()===(x.length===20?x.slice(0,-1)+'.000Z':x)?t:NaN;
}
export function verifiedArtifactLink({run,artifact,pinnedHead,asOf=new Date().toISOString(),browserUrl=null}={}){
 const safeId=x=>Number.isSafeInteger(x)&&x>0;
 const expiry=parseHandoffUtc(artifact?.expires_at),now=parseHandoffUtc(asOf);
 if(typeof pinnedHead!=='string'||!REG_SHA.test(pinnedHead)||
   !Number.isFinite(now)||!safeId(run?.id)||!safeId(artifact?.id)||
   run.repository?.full_name!==REPOSITORY||
   run.name!=='Conversation Handoff Package'||run.path!=='.github/workflows/session-handoff.yml'||
   run.head_sha!==pinnedHead||run.status!=='completed'||run.conclusion!=='success'||
   run.head_branch!=='main'||artifact.workflow_run?.head_branch!=='main'||
   artifact.name!=='ikant-session-'+pinnedHead||
   artifact.workflow_run?.id!==run.id||
   artifact.workflow_run?.head_sha!==pinnedHead||
   artifact.expired!==false||!Number.isFinite(expiry)||expiry<=now||
   typeof artifact.digest!=='string'||!/^sha256:[a-f0-9]{64}$/.test(artifact.digest))
  die('ARTIFACT_METADATA_NOT_VERIFIED');
 const url='https://github.com/'+REPOSITORY+'/actions/runs/'+run.id+'/artifacts/'+artifact.id;
 if(browserUrl!==null&&browserUrl!==url)die('ARTIFACT_METADATA_NOT_VERIFIED');
 return Object.freeze({
  schema:'ikant-edu-handoff-artifact-link/1',
  head:pinnedHead,run_id:run.id,artifact_id:artifact.id,
  artifact_url:url,
  sha256:artifact.digest.slice(7),expires_at:artifact.expires_at,
  access:'GITHUB_LOGIN_REQUIRED',direct_file_access:'NOT_ATTESTED'
 });
}
export function buildFromGit({directory=ROOT,fieldHost=false}={}){
 if(typeof fieldHost!=='boolean')die('HOST_PROFILE_INVALID');
 const cwd=resolve(directory),head=git(cwd,['rev-parse','HEAD']).toString('utf8').trim();
 if(!REG_SHA.test(head))die('SOURCE_HEAD_INVALID');
 const tree=git(cwd,['rev-parse','HEAD^{tree}']).toString('utf8').trim();
 const read=(p,limit=MAX_FILE)=>{
  if(!pathOK(p))die('SOURCE_PATH_INVALID');
  const raw=git(cwd,['ls-tree','HEAD','--',p]).toString('utf8').trim();
  const match=/^100644 blob ([0-9a-f]{40})\t(.+)$/.exec(raw);
  if(!match||match[2]!==p)die('SOURCE_NOT_REGULAR_GIT_BLOB:'+p);
  const bytes=git(cwd,['show','HEAD:'+p]);
  if(bytes.length>limit||blobSha(bytes)!==match[1])
    die('SOURCE_BLOB_MISMATCH:'+p);
  return bytes;
 };
 const files=verifyGraph(read);
 const dirty=git(cwd,['status','--porcelain','--untracked-files=no','--',...files,...SETUP_FILES,VERIFIER_PATH,BRAND_PATH,ATLAS_PATH,...(fieldHost?FIELD_HOST_FILES:[])]).toString('utf8').trim();
 if(dirty)die('SOURCE_TRACKED_DIRTY');
 const blobs=files.map(path=>{
  const bytes=read(path);
  return {path,sha:blobSha(bytes),sha256:hash('sha256',bytes)};
 });
 const brandBytes=read(BRAND_PATH);
 if(brandBytes.length>65536||hash('sha256',brandBytes)!==ONESHELL_BRAND.logo_sha256||
    brandBytes.subarray(0,8).toString('hex')!=='89504e470d0a1a0a'||
    brandBytes.readUInt32BE(16)!==ONESHELL_BRAND.width||
    brandBytes.readUInt32BE(20)!==ONESHELL_BRAND.height)
   die('BRAND_LOGO_SOURCE_INVALID');
 const handoff_brand={
  path:BRAND_PATH,sha:blobSha(brandBytes),sha256:hash('sha256',brandBytes),
  title:ONESHELL_BRAND.title,alt:ONESHELL_BRAND.logo_alt,
  media_type:ONESHELL_BRAND.media_type,width:ONESHELL_BRAND.width,height:ONESHELL_BRAND.height
 };
 const atlas=parseAtlasDescriptor(read(ATLAS_GUIDE)),atlasBytes=read(ATLAS_PATH,8388608);
 if(atlas.bytes!==atlasBytes.length||atlas.git_blob!==blobSha(atlasBytes)||atlas.sha256!==hash('sha256',atlasBytes)||atlasBytes.subarray(0,4).toString('hex')!=='504b0304')die('ATLAS_SOURCE_MISMATCH');
 const verifierBytes=read(VERIFIER_PATH);
 const handoff_verifier={path:VERIFIER_PATH,sha:blobSha(verifierBytes),sha256:hash('sha256',verifierBytes)};
 const setup=SETUP_FILES.map(path=>({path,sha:blobSha(read(path)),sha256:hash('sha256',read(path))}));
 const lock={schema:'ikant-session-source-lock/1',repository:REPOSITORY,head,tree,
   blobs,handoff_profile:'OS2_SINGLE_OWNER',handoff_setup:setup,handoff_verifier,handoff_brand,git_origin:'LOCAL_GIT_OBJECT_READBACK_NOT_SIGNATURE'};
 const payload=new Map(files.map(path=>[path,read(path)]));
 for(const path of SETUP_FILES)payload.set(path,read(path));
 payload.set(VERIFIER_PATH,verifierBytes);
 payload.set(BRAND_PATH,brandBytes);
 if(fieldHost){
  const components=FIELD_HOST_FILES.map(path=>{const bytes=read(path);payload.set(path,bytes);return {path,sha:blobSha(bytes),sha256:hash('sha256',bytes)};});
  lock.handoff_host={profile:FIELD_HOST_PROFILE,components};
 }
 payload.set('source-lock.json',Buffer.from(JSON.stringify(lock,null,2)+'\n','utf8'));
 return {head,tree,files,payload,lock};
}
export function stagePayload(payload,out,{fieldHost=false}={}){
 const dest=resolve(out);
 if(existsSync(dest))die('STAGING_DESTINATION_ALREADY_EXISTS');
 if(!(payload instanceof Map)||payload.size!==SOURCE_FILES.length+SETUP_FILES.length+3+(fieldHost?FIELD_HOST_FILES.length:0))die('STAGING_PAYLOAD_INVALID');
 for(const [path,bytes] of payload){
  if(!pathOK(path)||(!SOURCE_FILES.includes(path)&&!SETUP_FILES.includes(path)&&path!=='source-lock.json'&&path!==VERIFIER_PATH&&path!==BRAND_PATH&&!(fieldHost&&FIELD_HOST_FILES.includes(path)))||
     !Buffer.isBuffer(bytes)||bytes.length>MAX_FILE)die('STAGING_PATH_OR_BYTES_INVALID');
 }
 for(const [path,bytes] of payload){
  const full=join(dest,path);mkdirSync(dirname(full),{recursive:true,mode:0o700});
  writeFileSync(full,bytes,{flag:'wx',mode:0o600});
  if(!readFileSync(full).equals(bytes))die('STAGING_DISK_READBACK_FAILED');
 }
 return {directory:dest,files:payload.size};
}
if(process.argv[1]&&fileURLToPath(import.meta.url)===resolve(process.argv[1])){
 try{
  const args=process.argv.slice(2);
  if(args.length!==2||!['--stage','--stage-field'].includes(args[0]))die('USAGE: --stage|--stage-field <new-directory>');
  const fieldHost=args[0]==='--stage-field';
  const candidate=buildFromGit({fieldHost});
  const staged=stagePayload(candidate.payload,args[1],{fieldHost});
  console.log(JSON.stringify({schema:'ikant-session-handoff-stage/1',
   status:'PASS_SCOPED',head:candidate.head,tree:candidate.tree,
   paths:[...candidate.payload.keys()].sort(),files:staged.files,
   network:'NOT_USED',github_origin:'NOT_EXTERNALLY_ATTESTED'}));
 }catch(e){console.error('HANDOFF_BLOCKED: '+e.message);process.exitCode=1}
}
