import test from 'node:test';
import assert from 'node:assert/strict';
import {execFileSync,spawn,spawnSync} from 'node:child_process';
import {mkdtempSync,mkdirSync,rmSync,cpSync,readFileSync,writeFileSync,readdirSync,existsSync} from 'node:fs';
import {join,dirname,resolve} from 'node:path';
import {createHash} from 'node:crypto';
import {tmpdir} from 'node:os';
import {SOURCE_FILES,DOCUMENT_DATA_FILES,configureQualifiedCognition,ATLAS_PATH,parseAtlasDescriptor} from '../src/session-bootstrap.mjs';
import {buildFromGit,stagePayload,dependencyClosure,scanRefs,verifiedArtifactLink,BRAND_PATH,SETUP_FILES} from '../scripts/build-session-handoff.mjs';

const ROOT=resolve(new URL('../',import.meta.url).pathname);
const git=(cwd,...args)=>execFileSync('git',args,{cwd,encoding:'utf8',timeout:10000}).trim();
function fixture(){
 const dir=mkdtempSync(join(tmpdir(),'ikant-handoff-graph-'));
 git(dir,'init','-q');git(dir,'config','user.email','fixture@example.invalid');
 git(dir,'config','user.name','Handoff Fixture');
 for(const file of [...SOURCE_FILES,...SETUP_FILES,'scripts/verify-session-handoff.py',BRAND_PATH,ATLAS_PATH]){
  mkdirSync(dirname(join(dir,file)),{recursive:true});
  cpSync(join(ROOT,file),join(dir,file));
 }
 git(dir,'add','.');git(dir,'commit','-qm','source graph');
 return dir;
}
function commit(dir,file,content){
 mkdirSync(dirname(join(dir,file)),{recursive:true});writeFileSync(join(dir,file),content);
 git(dir,'add','.');git(dir,'commit','-qm','semantic mutation');
}
function zipStage(stage,archive,mode='valid'){
 execFileSync('python3',['scripts/test-handoff-zip.py',stage,archive,mode],{cwd:ROOT,timeout:10000});
}
const sha256=x=>createHash('sha256').update(x).digest('hex');
function verifyZip(archive,head,destination,expectedDigest=sha256(readFileSync(archive))){
 return execFileSync('python3',['scripts/verify-session-handoff.py',archive,head,expectedDigest,destination],
   {cwd:ROOT,encoding:'utf8',timeout:10000});
}
test('HANDOFF graph: actual transitive runtime closure and ontology asset, no MCP',()=>{
 const read=p=>readFileSync(join(ROOT,p));
 const graph=dependencyClosure(read);
 assert.equal(SOURCE_FILES.length,20);
 assert.ok(graph.includes('src/openai-responses.mjs'));
 assert.deepEqual(graph,[...SOURCE_FILES.filter(x=>x!=='package.json'),BRAND_PATH].sort());
 assert.ok(graph.includes(BRAND_PATH));
 assert.ok(graph.includes('ontology.json'));
 assert.ok(graph.includes('src/faculties.mjs'));
 assert.ok(graph.includes('src/witness-fence.mjs'));
 assert.ok(!graph.includes('src/server.mjs'));
 assert.ok(scanRefs("export {thing} from './dependency.mjs';\nimport('./future.mjs');",'src/core.mjs')
   .includes('src/dependency.mjs'));
});
test('HANDOFF stage: deterministic Git payload includes runtime and verified Project setup',()=>{
 const a=buildFromGit({directory:ROOT}),b=buildFromGit({directory:ROOT});
 assert.equal(a.head,git(ROOT,'rev-parse','HEAD'));
 assert.equal(a.tree,git(ROOT,'rev-parse','HEAD^{tree}'));
 assert.deepEqual(a.lock,b.lock);
 assert.deepEqual([...a.payload.keys()].sort(),[...b.payload.keys()].sort());
 for(const [path,bytes] of a.payload)assert.deepEqual(bytes,b.payload.get(path));
 const dir=mkdtempSync(join(tmpdir(),'ikant-handoff-stage-'));
 try{
  const out=join(dir,'runtime');assert.equal(stagePayload(a.payload,out).files,SOURCE_FILES.length+SETUP_FILES.length+3);
  assert.deepEqual(readdirSync(out).sort(),['README.md','assets','contracts','docs','ontology.json','package.json','project','scripts','source-lock.json','src']);
  for(const [path,bytes] of a.payload)assert.deepEqual(readFileSync(join(out,path)),bytes);
  assert.throws(()=>stagePayload(a.payload,out),/ALREADY_EXISTS/);
 }finally{rmSync(dir,{recursive:true,force:true})}
});
test('HANDOFF negative: dirty source and future transitive import fail closed',()=>{
 const dir=fixture();
 try{
  assert.equal(buildFromGit({directory:dir}).files.length,SOURCE_FILES.length);
  const p=join(dir,'src/core.mjs');
  writeFileSync(p,readFileSync(p,'utf8')+'\n// changed working tree\n');
  assert.throws(()=>buildFromGit({directory:dir}),/SOURCE_TRACKED_DIRTY/);
  git(dir,'checkout','--','src/core.mjs');
  commit(dir,'src/future.mjs','export const future=1;\n');
  commit(dir,'src/core.mjs',readFileSync(p,'utf8')+"\nimport './future.mjs';\n");
  assert.throws(()=>buildFromGit({directory:dir}),/SOURCE_GRAPH_DRIFT/);
 }finally{rmSync(dir,{recursive:true,force:true})}
});
test('HANDOFF negative: dynamic import and external packages cannot silently ship',()=>{
 const dir=fixture();
 try{
  const p=join(dir,'src/faculties.mjs');
  commit(dir,'src/faculties.mjs',readFileSync(p,'utf8')+'\nimport(runtimePath);\n');
  assert.throws(()=>buildFromGit({directory:dir}),/UNRECOGNIZED_DYNAMIC_IMPORT/);
  git(dir,'reset','--hard','HEAD~1');
  commit(dir,'src/faculties.mjs',readFileSync(p,'utf8')+"\nimport 'left-pad';\n");
  assert.throws(()=>buildFromGit({directory:dir}),/EXTERNAL_IMPORT_REQUIRES_REVIEW/);
  git(dir,'reset','--hard','HEAD~1');
  const pkg=JSON.parse(readFileSync(join(dir,'package.json'),'utf8'));
  pkg.dependencies={'left-pad':'^1.3.0'};
  commit(dir,'package.json',JSON.stringify(pkg));
  assert.throws(()=>buildFromGit({directory:dir}),/EXTERNAL_PACKAGES_REQUIRE_REVIEW/);
 }finally{rmSync(dir,{recursive:true,force:true})}
});
test('HANDOFF negative: ZIP traversal, symlink, duplicate, corrupt bytes and drifted HEAD rejected',()=>{
 const dir=mkdtempSync(join(tmpdir(),'ikant-handoff-attacks-'));
 const a=buildFromGit({directory:ROOT}),stage=join(dir,'stage');
 stagePayload(a.payload,stage);
 try{
  for(const mode of ['traversal','symlink','duplicate','tamper']){
   const zip=join(dir,mode+'.zip');zipStage(stage,zip,mode);
   assert.throws(()=>verifyZip(zip,a.head,join(dir,'extract-'+mode)),mode);
  }
  const zip=join(dir,'valid.zip');zipStage(stage,zip);
  assert.throws(()=>verifyZip(zip,'f'.repeat(40),join(dir,'wrong-head')),/HANDOFF_ZIP_REJECTED/);
 }finally{rmSync(dir,{recursive:true,force:true})}
});
test('HANDOFF one-layer offline ZIP: bounded verify -> original source-lock Node bootstrap + replay',{timeout:30000},async()=>{
 const dir=mkdtempSync(join(tmpdir(),'ikant-handoff-e2e-'));
 const a=buildFromGit({directory:ROOT}),stage=join(dir,'stage'),zip=join(dir,'handoff.zip'),dest=join(dir,'verified');
 try{
  stagePayload(a.payload,stage);zipStage(stage,zip);
  const verified=JSON.parse(verifyZip(zip,a.head,dest));
  assert.equal(verified.files,SOURCE_FILES.length+SETUP_FILES.length+3);
  assert.equal(verified.origin,'ARCHIVE_DIGEST_CHECKED_SUPPLIER_NOT_ATTESTED');
  assert.equal(verified.archive_sha256,sha256(readFileSync(zip)));
  const child=spawn(process.execPath,['src/session-bootstrap.mjs','--run',a.head,join(dest,'source-lock.json')],
   {cwd:dest,stdio:['pipe','pipe','pipe'],env:{...process.env,IKANT_LLM_ENDPOINT:'',IKANT_LLM_TOKEN:''}});
  let out='',err='';child.stdout.on('data',x=>out+=x);child.stderr.on('data',x=>err+=x);
  const q={text:'Chi sei? Descrivi i limiti del tuo metodo.',requestId:'handoff1',session:'chat1'};
  child.stdin.end(JSON.stringify(q)+'\n'+JSON.stringify(q)+'\n');
  const code=await new Promise((yes,no)=>{child.once('error',no);child.once('close',yes)});
  assert.equal(code,0,err);
  const lines=out.trim().split('\n').map(JSON.parse);
  assert.equal(lines.length,3);
  assert.equal(lines[0].source_kind,'EXTERNAL_LOCK_BYTES_VERIFIED_GITHUB_ORIGIN_NOT_ATTESTED');
  assert.equal(lines[1].status,'PASS_SCOPED');
  assert.equal(lines[1].source_git_head,a.head);
  assert.equal(lines[1].oneshell.slots.A,lines[1].answer);
  assert.equal(lines[1].visual.slots.A,lines[1].answer);
  assert.equal(lines[1].visual.header.logo_status,'VERIFIED');
  assert.equal(lines[1].visual.header.title,'OneShell v.1.0 - iKant');
  assert.match(lines[1].visual.markdown_fallback_utf8,
    /^\*\*OneShell v\.1\.0 — Ambiente: iKant-EDU\*\* \(byte logo verificati; immagine non resa in Markdown\)/);
  const inlineLogo=lines[1].visual.header.logo_data_uri;
  assert.ok(inlineLogo.startsWith('data:image/png;base64,'));
  assert.equal(sha256(Buffer.from(inlineLogo.split(',')[1],'base64')),
    sha256(readFileSync(join(dest,'assets/branding/ikant-oneshell.png'))));
  assert.equal(lines[1].mcp_invoked,false);
  assert.equal(lines[1].native_chat_delivery,'NOT_ATTESTED');
  assert.equal(lines[2].status,'ALREADY_APPLIED');
  assert.equal(lines[2].answer,null);
 }finally{rmSync(dir,{recursive:true,force:true})}
});

test('HANDOFF future asset: dynamic file URLs and CommonJS/eval loaders fail before packaging',()=>{
 const dir=fixture();
 try{
  const p=join(dir,'src/core.mjs');
  commit(dir,'src/core.mjs',readFileSync(p,'utf8')+
   "\nconst extra=new URL('../future-policy.json',import.meta.url);\n");
  assert.throws(()=>buildFromGit({directory:dir}),/SOURCE_NOT_REGULAR_GIT_BLOB/);
  git(dir,'reset','--hard','HEAD~1');
  commit(dir,'src/core.mjs',readFileSync(p,'utf8')+
   "\nconst extra=new URL(variablePath,import.meta.url);\n");
  assert.throws(()=>buildFromGit({directory:dir}),/UNRECOGNIZED_SOURCE_ASSET/);
  git(dir,'reset','--hard','HEAD~1');
  commit(dir,'src/core.mjs',readFileSync(p,'utf8')+
   "\nconst loader=require('./unknown.mjs');\n");
  assert.throws(()=>buildFromGit({directory:dir}),/UNSUPPORTED_DYNAMIC_LOADER/);
 }finally{rmSync(dir,{recursive:true,force:true})}
});

test('HANDOFF provenance: verified GitHub digest anchor blocks a self-consistent repacked archive',()=>{
 const dir=mkdtempSync(join(tmpdir(),'ikant-handoff-digest-'));
 try{
  const a=buildFromGit({directory:ROOT}),stage=join(dir,'stage');
  stagePayload(a.payload,stage);
  const original=join(dir,'original.zip');zipStage(stage,original);
  const approvedDigest=sha256(readFileSync(original));
  assert.equal(JSON.parse(verifyZip(original,a.head,join(dir,'original-ok'),approvedDigest)).files,SOURCE_FILES.length+SETUP_FILES.length+3);
  const tamperedStage=join(dir,'altered');
  cpSync(stage,tamperedStage,{recursive:true});
  const target=join(tamperedStage,'ontology.json');
  writeFileSync(target,readFileSync(target,'utf8')+'\nnew unreviewed lines');
  const repack=join(dir,'new.zip');zipStage(tamperedStage,repack);
  assert.throws(()=>verifyZip(repack,a.head,join(dir,'bad-repack'),approvedDigest),/ARCHIVE_DIGEST_MISMATCH/);
  assert.throws(()=>verifyZip(original,a.head,join(dir,'missing-anchor'),'UNVERIFIED'),/INDEPENDENT_ARCHIVE_DIGEST_REQUIRED/);
 }finally{rmSync(dir,{recursive:true,force:true})}
});
test('HANDOFF ownership: no added writer or cognitive owner can be shipped silently',()=>{
 const dir=fixture();
 try{
  const faculties=join(dir,'src/faculties.mjs');
  commit(dir,'src/faculties.mjs',readFileSync(faculties,'utf8')+'\nexport class StateVault {}\n');
  assert.throws(()=>buildFromGit({directory:dir}),/OWNER_WRITER_COLLISION/);
  git(dir,'reset','--hard','HEAD~1');
  commit(dir,'src/faculties.mjs',readFileSync(faculties,'utf8')+
    '\nexport async function cognitiveTurn() {}\n');
  assert.throws(()=>buildFromGit({directory:dir}),/OWNER_COGNITIVE_COLLISION/);
  git(dir,'reset','--hard','HEAD~1');
  commit(dir,'src/faculties.mjs',readFileSync(faculties,'utf8')+
    "\nimport {DatabaseSync} from 'node:sqlite';\n");
  assert.throws(()=>buildFromGit({directory:dir}),/OWNER_WRITER_COLLISION/);
 }finally{rmSync(dir,{recursive:true,force:true})}
});

test('HANDOFF link: authenticated run/artifact IDs derive only a login-required URL',()=>{
 const head='b'.repeat(40);
 const run={id:40012,name:'Conversation Handoff Package',path:'.github/workflows/session-handoff.yml',repository:{full_name:'Luke883i/iKant-EDU'},
  head_sha:head,head_branch:'main',status:'completed',conclusion:'success'};
 const artifact={id:90014,name:'ikant-session-'+head,expired:false,
  digest:'sha256:'+'a'.repeat(64),expires_at:'2099-01-02T00:00:00Z',
  workflow_run:{id:run.id,head_sha:head,head_branch:'main'}};
 const args={run,artifact,pinnedHead:head,asOf:'2026-11-24T00:00:00Z'};
 const ok=verifiedArtifactLink(args);
 assert.equal(ok.artifact_url,'https://github.com/Luke883i/iKant-EDU/actions/runs/40012/artifacts/90014');
 assert.equal(ok.sha256,'a'.repeat(64));
 assert.equal(ok.direct_file_access,'NOT_ATTESTED');
 for(const broken of [
  {run:{...run,conclusion:'failure'}},
  {run:{...run,head_sha:'c'.repeat(40)}},
  {artifact:{...artifact,expired:true}},
  {artifact:{...artifact,digest:null}},
  {artifact:{...artifact,workflow_run:{id:run.id+1,head_sha:head}}},
  {artifact:{...artifact,expires_at:'2026-01-01T00:00:00Z'}}
 ])assert.throws(()=>verifiedArtifactLink({...args,...broken}),/ARTIFACT_METADATA_NOT_VERIFIED/);
});

test('HANDOFF future owner negative: alternate const-based owner definitions are also rejected',()=>{
 const dir=fixture();
 try{
  const p=join(dir,'src/faculties.mjs');
  for(const [name,expected] of [
   ['StateVault','OWNER_WRITER_COLLISION'],
   ['cognitiveTurn','OWNER_COGNITIVE_COLLISION'],
   ['verifyLocalTurnReceipt','OWNER_RECEIPT_COLLISION']
  ]){
   commit(dir,'src/faculties.mjs',readFileSync(p,'utf8')+
    '\nexport const '+name+'=()=>({});\n');
   assert.throws(()=>buildFromGit({directory:dir}),new RegExp(expected));
   git(dir,'reset','--hard','HEAD~1');
  }
 }finally{rmSync(dir,{recursive:true,force:true})}
});

test('H4.1 physical mutant: comment-separated ESM import enters graph',()=>{
 const dir=fixture();
 try{
  const core=join(dir,'src/core.mjs');
  commit(dir,'src/new-leaf.mjs','export const leaf=1;\n');
  commit(dir,'src/core.mjs',readFileSync(core,'utf8')+
   "\nasync function newLeaf(){return import /* previously invisible */ ('./new-leaf.mjs')}\n");
  assert.throws(()=>buildFromGit({directory:dir}),/SOURCE_GRAPH_DRIFT/);
 }finally{rmSync(dir,{recursive:true,force:true})}
});
test('H4.1 conservative scanning: no forged comments; templates do not bypass dependency oracle',()=>{
 assert.deepEqual(scanRefs("/* import('./fake.mjs'); */\nconst text = 'ok';",'src/core.mjs'),[]);
 assert.deepEqual(scanRefs("import /* gap */ ('./new-leaf.mjs');",'src/core.mjs'),['src/new-leaf.mjs']);
 const q=String.fromCharCode(96);
 assert.deepEqual(scanRefs('const x = '+q+"import('./fake.mjs')"+q+';','src/core.mjs'),[]);
 const dynamic='const x = '+q+'value '+String.fromCharCode(36,123)+"import('./leaf.mjs')}"+q+';';
 assert.throws(()=>scanRefs(dynamic,'src/core.mjs'),/UNSUPPORTED_TEMPLATE_DEPENDENCY/);
});

test('H4.2 self-contained one ZIP includes a pinned verifier with no second download',()=>{
 const a=buildFromGit({directory:ROOT});
 const v=a.lock.handoff_verifier;
 assert.equal(v.path,'scripts/verify-session-handoff.py');
 assert.deepEqual(a.payload.get(v.path),readFileSync(join(ROOT,v.path)));
 assert.equal(v.sha256,sha256(a.payload.get(v.path)));
 assert.equal(a.payload.size,SOURCE_FILES.length+SETUP_FILES.length+3);
 assert.equal(a.lock.blobs.length,SOURCE_FILES.length);
});
test('H4.2 negative: helper tampering is detected by independent archive digest',()=>{
 const dir=mkdtempSync(join(tmpdir(),'ikant-handoff-helper-'));
 try{
  const a=buildFromGit({directory:ROOT}),stage=join(dir,'stage');
  stagePayload(a.payload,stage);
  const approved=join(dir,'approved.zip');zipStage(stage,approved);
  const expected=sha256(readFileSync(approved));
  const attack=join(dir,'altered');cpSync(stage,attack,{recursive:true});
  const helper=join(attack,'scripts/verify-session-handoff.py');
  writeFileSync(helper,readFileSync(helper,'utf8')+'\n# unapproved change\n');
  const zip=join(dir,'attack.zip');zipStage(attack,zip);
  assert.throws(()=>verifyZip(zip,a.head,join(dir,'reject'),expected),/ARCHIVE_DIGEST_MISMATCH/);
 }finally{rmSync(dir,{recursive:true,force:true})}
});

test('H4.2 canonical trusted Stage0 executes pinned helper only AFTER independent ZIP digest equality',()=>{
 const doc=readFileSync(new URL('../project/INSTALL_SESSION_CHAT.md',import.meta.url),'utf8');
 const tick=String.fromCharCode(96).repeat(3);
 const pattern=new RegExp(tick+'python\\n([\\s\\S]*?)\\n'+tick);
 const match=doc.match(pattern);
 assert.ok(match,'trusted Stage0 code is mandatory in canonical guide');
 const dir=mkdtempSync(join(tmpdir(),'ikant-handoff-stage0-'));
 try{
  const a=buildFromGit({directory:ROOT});
  const stage=join(dir,'stage'),zip=join(dir,'handoff.zip');
  stagePayload(a.payload,stage);zipStage(stage,zip);
  const digest=sha256(readFileSync(zip));
  const run=(receivedDigest,dest)=>execFileSync('python3',['-c',match[1],
   zip,a.head,receivedDigest,dest],{cwd:ROOT,timeout:15000,encoding:'utf8'});
  assert.throws(()=>run('f'.repeat(64),join(dir,'rejected')),/ZIP_DIGEST_MISMATCH_BEFORE_CODE/);
  assert.equal(existsSync(join(dir,'rejected')),false);
  const output=JSON.parse(run(digest,join(dir,'verified')));
  assert.equal(output.files,SOURCE_FILES.length+SETUP_FILES.length+3);
  assert.equal(output.archive_sha256,digest);
  assert.equal(existsSync(join(dir,'verified','src','session-chat.mjs')),true);
  assert.equal(existsSync(join(dir,'verified','scripts','verify-session-handoff.py')),true);
 }finally{rmSync(dir,{recursive:true,force:true})}
});

test('BRAND handoff positive: same one ZIP carries Git-pinned image, verifier and original Node runtime',()=>{
 const a=buildFromGit({directory:ROOT});
 const brand=a.lock.handoff_brand,buf=a.payload.get(BRAND_PATH);
 assert.equal(a.files.length,SOURCE_FILES.length);
 assert.equal(BRAND_PATH,'assets/branding/ikant-oneshell.png');
 assert.equal(brand.path,BRAND_PATH);
 assert.equal(brand.title,'OneShell v.1.0 - iKant');
 assert.equal(brand.sha256,sha256(buf));
 assert.deepEqual(buf,readFileSync(join(ROOT,BRAND_PATH)));
 assert.equal(a.payload.size,SOURCE_FILES.length+SETUP_FILES.length+3);
 assert.equal(buf.readUInt32BE(16),192);
 assert.equal(buf.readUInt32BE(20),190);
});
test('BRAND handoff negative: tampering logo with recomputed archive SHA still fails source-lock check',()=>{
 const dir=mkdtempSync(join(tmpdir(),'ikant-brand-mutate-'));
 try{
  const a=buildFromGit({directory:ROOT}),stage=join(dir,'stage');
  stagePayload(a.payload,stage);
  const altered=join(dir,'altered');cpSync(stage,altered,{recursive:true});
  const asset=join(altered,BRAND_PATH);
  const changed=Buffer.from(readFileSync(asset));changed[changed.length-16]^=1;
  writeFileSync(asset,changed);
  const zip=join(dir,'tampered-logo.zip');zipStage(altered,zip);
  assert.throws(()=>verifyZip(zip,a.head,join(dir,'reject'),sha256(readFileSync(zip))),
    /BRAND_ASSET_MISMATCH/);
  assert.equal(existsSync(join(dir,'reject')),false);
 }finally{rmSync(dir,{recursive:true,force:true})}
});
test('BRAND handoff negative: logo in Git tracked working tree must not be silently substituted',()=>{
 const dir=fixture();
 try{
  const asset=join(dir,BRAND_PATH),raw=Buffer.from(readFileSync(asset));
  raw[raw.length-16]^=1;
  writeFileSync(asset,raw);
  assert.throws(()=>buildFromGit({directory:dir}),/SOURCE_TRACKED_DIRTY/);
 }finally{rmSync(dir,{recursive:true,force:true})}
});

test('BRAND negative: unreviewed second logo enters actual source graph and blocks packaging',()=>{
 const dir=fixture();
 try{
  const file=join(dir,'src/oneshell-visual.mjs');
  commit(dir,'src/oneshell-visual.mjs',readFileSync(file,'utf8')+
   "\nconst unreviewed=new URL('../assets/branding/second-logo.png',import.meta.url);\n");
  assert.throws(()=>buildFromGit({directory:dir}),/SOURCE_NOT_REGULAR_GIT_BLOB/);
 }finally{rmSync(dir,{recursive:true,force:true})}
});

test('BRAND handoff negative: missing logo inside a recomputed-hash ZIP is rejected before extraction',()=>{
 const dir=mkdtempSync(join(tmpdir(),'ikant-brand-missing-'));
 try{
  const a=buildFromGit({directory:ROOT}),stage=join(dir,'stage');
  stagePayload(a.payload,stage);
  rmSync(join(stage,BRAND_PATH));
  const zip=join(dir,'no-image.zip');zipStage(stage,zip);
  assert.throws(()=>verifyZip(zip,a.head,join(dir,'reject'),sha256(readFileSync(zip))),
    /BRAND_ASSET_MISMATCH/);
  assert.equal(existsSync(join(dir,'reject')),false);
 }finally{rmSync(dir,{recursive:true,force:true})}
});

test('K2H SETUP: the same authenticated ZIP carries four independently hashed setup documents, including its manual installation guide',()=>{
 const a=buildFromGit({directory:ROOT});
 assert.deepEqual(a.lock.handoff_setup.map(x=>x.path),SETUP_FILES);
 const liveHandoff=JSON.parse(readFileSync(join(ROOT,'contracts/canonical-roadmap.json'),'utf8')).roadmap_alignment.convergence.integration_qualification.handoff;
 assert.equal(liveHandoff.setup,SETUP_FILES.length);
 assert.equal(liveHandoff.entries,a.payload.size);
 assert.equal(liveHandoff.runtime,SOURCE_FILES.length);
 for(const path of SETUP_FILES){
  assert.ok(a.payload.has(path));
  assert.deepEqual(a.payload.get(path),readFileSync(join(ROOT,path)));
 }
 const dir=mkdtempSync(join(tmpdir(),'ikant-handoff-project-'));
 try{
  const stage=join(dir,'stage'),zip=join(dir,'bundle.zip');
  stagePayload(a.payload,stage);zipStage(stage,zip);
  const bad=join(dir,'bad');cpSync(stage,bad,{recursive:true});
  writeFileSync(join(bad,'project/PROMPT.md'),'unreviewed prompt');
  const repacked=join(dir,'repacked.zip');zipStage(bad,repacked);
  assert.throws(()=>verifyZip(repacked,a.head,join(dir,'reject'),sha256(readFileSync(repacked))),/SETUP_SOURCE_MISMATCH/);
  const library='project/ONESHELL_PRESENTATION.md';
  assert.equal(a.lock.handoff_profile,'OS2_SINGLE_OWNER');
  assert.equal(a.payload.has('project/ONESHELL_EPISTEMIC_LIBRARY.md'),false);
  assert.ok(a.payload.has(library));
  const tampered=join(dir,'tampered-library');cpSync(stage,tampered,{recursive:true});
  writeFileSync(join(tampered,library),'unreviewed epistemic library');
  const libZip=join(dir,'tampered-library.zip');zipStage(tampered,libZip);
  assert.throws(()=>verifyZip(libZip,a.head,join(dir,'reject-lib'),sha256(readFileSync(libZip))),/SETUP_SOURCE_MISMATCH/);
  assert.equal(existsSync(join(dir,'reject-lib')),false);
  const missing=join(dir,'missing-library');cpSync(stage,missing,{recursive:true});rmSync(join(missing,library));
  const missingZip=join(dir,'missing-library.zip');zipStage(missing,missingZip);
  assert.throws(()=>verifyZip(missingZip,a.head,join(dir,'reject-missing'),sha256(readFileSync(missingZip))),/HANDOFF_ZIP_REJECTED/);
  assert.equal(existsSync(join(dir,'reject-missing')),false);
  for(const [name,mutate,error] of [
   ['unknown-profile',x=>{x.handoff_profile='UNKNOWN'},/SETUP_PROFILE_UNKNOWN/],
   ['downgrade',x=>{delete x.handoff_profile},/SETUP_MANIFEST_MISMATCH/],
   ['null-profile',x=>{x.handoff_profile=null},/SETUP_PROFILE_UNKNOWN/]
  ]){
   const copy=join(dir,name);cpSync(stage,copy,{recursive:true});const f=join(copy,'source-lock.json'),lock=JSON.parse(readFileSync(f,'utf8'));mutate(lock);writeFileSync(f,JSON.stringify(lock));const z=join(dir,name+'.zip');zipStage(copy,z);const reject=join(dir,name+'-rejected');assert.throws(()=>verifyZip(z,a.head,reject,sha256(readFileSync(z))),error);assert.equal(existsSync(reject),false);
  }
  const mixed=join(dir,'mixed-profile');cpSync(stage,mixed,{recursive:true});writeFileSync(join(mixed,'project/ONESHELL_EPISTEMIC_LIBRARY.md'),'retired');const mixedZip=join(dir,'mixed.zip');zipStage(mixed,mixedZip);assert.throws(()=>verifyZip(mixedZip,a.head,join(dir,'mixed-rejected'),sha256(readFileSync(mixedZip))),/FILE_SET_OR_VERIFIER_DRIFT/);assert.equal(existsSync(join(dir,'mixed-rejected')),false);
  assert.equal(JSON.parse(verifyZip(zip,a.head,join(dir,'verified'))).files,SOURCE_FILES.length+SETUP_FILES.length+3);
 }finally{rmSync(dir,{recursive:true,force:true})}
});

test('K2H ZIP: actual verified handoff runs K2.1->K2.4 in same Node ingress without any Host-authored A',{timeout:40000},async()=>{
 const dir=mkdtempSync(join(tmpdir(),'ikant-handoff-k2-'));
 const a=buildFromGit({directory:ROOT}),stage=join(dir,'stage'),zip=join(dir,'handoff.zip'),dest=join(dir,'verified');
 try{
  stagePayload(a.payload,stage);zipStage(stage,zip);
  const pinned=sha256(readFileSync(zip));
  const verified=JSON.parse(verifyZip(zip,a.head,dest,pinned));
  assert.equal(verified.archive_sha256,pinned);
  const child=spawn(process.execPath,['src/session-bootstrap.mjs','--host-ingress',a.head,join(dest,'source-lock.json')],
   {cwd:dest,stdio:['pipe','pipe','pipe'],env:{...process.env,IKANT_SESSION_PROVIDER_ENABLED:'0'}});
  let output='',errors='';child.stdout.on('data',x=>output+=x);child.stderr.on('data',x=>errors+=x);
  const ack='CALLER_REQUESTED_LOCAL_HYPOTHESIS_ONLY',times=['2026-11-28T10:00:00.000Z','2026-11-29T10:00:00.000Z','2026-11-29T11:00:00.000Z'];
  const event=(action,data,requestId)=>({event:'k2_command',action,data,requestId,session:'lesson',ack});
  const commands=[
   event('ADD_EVIDENCE',{claimId:'weather',statement:'Domani piovera',sourceId:'prior',sourceType:'document',sourceBody:'Bolletino attribuito che prevede pioggia',observedAt:times[0]},'e01'),
   event('PRECOMMIT',{forecastId:'f01',claimId:'weather',committedAt:times[0],resolveAfter:times[1]},'f01'),
   event('RECONCILE',{forecastId:'f01',claimId:'weather',observed:'NO',observedAt:times[2],receivedAt:times[2],sourceId:'outcome',sourceBody:'Fixture locale: nessuna pioggia riportata'},'o01'),
   event('APPLY_DELTA',{forecastId:'f01'},'d01'),
   {text:'Domani piovera',requestId:'next01',session:'lesson'},
   {text:'Domani piovera',requestId:'next01',session:'lesson'}
  ];
  child.stdin.end(commands.map(x=>JSON.stringify(x)).join('\n')+'\n');
  const code=await new Promise((resolve,reject)=>{child.once('error',reject);child.once('close',resolve)});
  assert.equal(code,0,errors);
  const lines=output.trim().split('\n').map(JSON.parse);
  assert.equal(lines.length,commands.length+1);
  assert.equal(lines[0].expected_head,a.head);
  for(const row of lines.slice(1,5)){
   assert.equal(row.status,'PASS_SCOPED');assert.equal(row.answer,null);
   assert.equal(row.new_turn,false);assert.equal(row.native_chat_delivery,'NOT_ATTESTED');
   assert.equal(row.source_git_head,a.head);
  }
  assert.equal(lines[4].projection.status,'LOCAL_WORKING_REVISION_APPLIED');
  assert.equal(lines[5].status,'PASS_SCOPED');
  assert.equal(lines[5].oneshell.slots.A,lines[5].visual.slots.A);
  assert.ok(lines[5].oneshell.slots.A.trim());
  assert.equal(lines[5].mcp_invoked,false);
  assert.equal(lines[6].status,'NO_VERIFIED_OWNER_ANSWER');
  assert.equal(lines[6].oneshell.slots.A,'');
 }finally{rmSync(dir,{recursive:true,force:true})}
});

// The production handoff must deliver the same read-only sources the core consults.
test('5.E.7 verified local profile and documentary turn from extracted ZIP',()=>{
 const d=mkdtempSync(join(tmpdir(),'ikant-integrated-handoff-'));
 try{const a=buildFromGit(),stage=join(d,'stage'),zip=join(d,'handoff.zip'),dest=join(d,'verified');
  assert.deepEqual(DOCUMENT_DATA_FILES,['README.md','docs/COGNITIVE_RESPONSIBILITIES.md','docs/MCP_FIRST_DEVELOPER.md','docs/ROADMAP.md','contracts/documentation-reader-dod.json']);
  for(const path of DOCUMENT_DATA_FILES){assert.ok(a.lock.blobs.some(x=>x.path===path),path);assert.ok(a.payload.has(path),path);}
  stagePayload(a.payload,stage);zipStage(stage,zip);verifyZip(zip,a.head,dest);
  const env={...process.env,IKANT_SESSION_PROVIDER_ENABLED:'0',IKANT_DIARY_AUTO_ENABLED:'0',IKANT_LLM_ENDPOINT:'',IKANT_LLM_TOKEN:''};
  for(const k of ['IKANT_COGNITION_MODE','IKANT_EPISTEMIC_REVISION_MODE','IKANT_COGNITIVE_UTILITY_MODE','IKANT_COMPOSITION_MODE','IKANT_DIALOGUE_KNOWLEDGE_MODE','IKANT_DOCUMENTATION_MODE'])delete env[k];
  const q={text:'According to iKant documentation, how do you rehearse a suspended rule?',requestId:'integrated',session:'integrated'};
  const run=()=>spawnSync(process.execPath,['src/session-bootstrap.mjs','--run',a.head,join(dest,'source-lock.json')],{cwd:dest,env,input:JSON.stringify(q)+'\n',encoding:'utf8',timeout:15000,maxBuffer:2**21});
  const r=run();assert.equal(r.status,0,r.stderr);const x=r.stdout.trim().split('\n').map(JSON.parse).at(-1);
  assert.equal(x.status,'PASS_SCOPED');assert.match(x.answer,/Rehearse a suspended rule in isolation/);assert.match(x.answer,/SHA-256/);assert.equal(x.answer,x.oneshell.slots.A);assert.equal(x.receipt.provider_invoked,false);assert.equal(x.receipt.external_truth,'NOT_ATTESTED');
  for(const path of DOCUMENT_DATA_FILES){const f=join(dest,path),bytes=readFileSync(f);writeFileSync(f,Buffer.concat([bytes,Buffer.from('\nchanged')]));const bad=run();assert.equal(bad.status,1,path);assert.match(bad.stderr,/SOURCE_LOCK_BLOB_MISMATCH/,path);writeFileSync(f,bytes);}
  assert.equal(run().status,0,'neutral restoration');
  env.IKANT_DOCUMENTATION_MODE='OFF';const off=run();assert.equal(off.status,0,off.stderr);assert.doesNotMatch(off.stdout.trim().split('\n').map(JSON.parse).at(-1).answer,/Rehearse a suspended rule in isolation/);
 }finally{rmSync(d,{recursive:true,force:true});}
});
test('5.E.7 local profile preserves explicit rollback and grants',()=>{
 const env={};configureQualifiedCognition(env);assert.deepEqual(env,{IKANT_COGNITION_MODE:'COMPLETE',IKANT_EPISTEMIC_REVISION_MODE:'ON',IKANT_COGNITIVE_UTILITY_MODE:'ON',IKANT_ADAPTIVE_STRATEGY_MODE:'SHADOW',IKANT_CHARACTER_MODE:'RCI_PRAGMATIC'});
 for(const mode of ['LEGACY','ADAPTIVE','invalid']){const old={IKANT_COGNITION_MODE:mode,IKANT_SESSION_ALLOW_DURABLE:'0'};const current={...old};configureQualifiedCognition(current);assert.deepEqual(current,old);}
 const off={IKANT_COGNITION_MODE:'COMPLETE',IKANT_EPISTEMIC_REVISION_MODE:'OFF',IKANT_COGNITIVE_UTILITY_MODE:'invalid',IKANT_ADAPTIVE_STRATEGY_MODE:'OFF',IKANT_COMPOSITION_MODE:'OFF',IKANT_FOCUS_MODE:'OFF',IKANT_CHARACTER_MODE:'OFF'};const current={...off};configureQualifiedCognition(current);assert.deepEqual(current,off);
});
test('5.E.7 stdio qualified ingress observes actual core diagnostic and explicit rollback',()=>{
 const env={...process.env,IKANT_DB:'',IKANT_LLM_ENDPOINT:'',IKANT_LLM_TOKEN:'',IKANT_ALLOW_PERSIST:'0'};
 delete env.IKANT_DB;for(const k of ['IKANT_COGNITION_MODE','IKANT_EPISTEMIC_REVISION_MODE','IKANT_COGNITIVE_UTILITY_MODE','IKANT_COMPOSITION_MODE','IKANT_DIALOGUE_KNOWLEDGE_MODE'])delete env[k];
 const q={jsonrpc:'2.0',id:1,method:'tools/call',params:{name:'ikant_turn',arguments:{text:'Explain the cost of a scientific assay.',requestId:'integrated-mcp',session:'integrated'}}};
 const run=()=>{const r=spawnSync(process.execPath,['src/server.mjs','stdio'],{cwd:ROOT,env,input:JSON.stringify(q)+'\n',encoding:'utf8',timeout:15000,maxBuffer:2**21});assert.equal(r.status,0,r.stderr);const x=JSON.parse(r.stdout).result.structuredContent;assert.equal(x.answer,x.oneshell.slots.A);assert.deepEqual(x.permissions,{material_action:false,external_execution:false});assert.equal(x.receipt.provider_invoked,false);assert.equal(x.receipt.external_truth,'NOT_ATTESTED');return x;};
 assert.equal(run().central_coherence.schema,'ikant-edu-central-coherence/2');
 env.IKANT_COGNITIVE_UTILITY_MODE='OFF';assert.notEqual(run().central_coherence.schema,'ikant-edu-central-coherence/2');
});

// The three descriptions are the independent product-identity oracle. The
// executable verifier consumes the single presentation owner, not these fixtures.
const introIT='Prodotto: iKant-EDU, assistente con risposte esaminabili. Software: programma Node.js con fonti attribuite e revisioni. Repository: codice, test e pacchetto riproducibile.';
const introEN='Product: iKant-EDU, assistant with inspectable answers. Software: Node.js program with attributed sources and revisions. Repository: code, tests and reproducible package.';
function assertIntroSource(read){
 const p=read('project/PROMPT.md'),o=read('project/ONESHELL_PRESENTATION.md'),g=read('project/INSTALL_SESSION_CHAT.md');
 assert.ok(Buffer.byteLength(p)<8000);
 for(const a of ['authenticate same-HEAD guide before intro/probe/launch; missing/stale/ambiguous blocks execution, not H0.','Substantive first input = EDU turn now','copy validated original A byte-for-byte','user-pasted JSON or source file is NOT tool evidence.'])assert.equal(p.split(a).length,2,a);
 for(const a of ['> HANDOFF_INTRO_IT: '+introIT,'> HANDOFF_INTRO_EN: '+introEN,'once per HEAD/digest per chat, in B','Keep both the Host operation summary and machine B intact.','No intro from pasted JSON, stale ZIP, missing verifier result or failed extraction.','never replay it as a new turn.','If Node is unavailable, A stays empty (A remains empty).'])assert.equal(o.split(a).length,2,a);
 assert.deepEqual(o.split('\n').filter(l=>/^\| \*\*R[0-6]\*\*/.test(l)).map(l=>l.match(/\*\*R([0-6])\*\*/)[1]),['0','1','2','3','4','5','6']);
 const boot=g.split('6. **Extract and bootstrap offline.**')[1]?.split('7. **First original EDU turn.**')[0]??'';
 for(const a of ['Host displays it once in B per HEAD/digest per chat','only from observed verifier output matching the independent digest','Execute `node src/session-bootstrap.mjs --probe`.'])assert.equal(boot.split(a).length,2,a);
 for(const a of ['Do not send an extra intro request to Node.','Retain exact first substantive text across H0/H1/H2, upload and consent','27 regular file entries'])assert.ok(g.includes(a),a);
}
test('K2H SETUP intro: prompt and OneShell source contract, physical counterexamples and neutral restoration',()=>{
 const dir=mkdtempSync(join(tmpdir(),'ikant-intro-source-'));
 try{
  const files=['project/PROMPT.md','project/ONESHELL_PRESENTATION.md','project/INSTALL_SESSION_CHAT.md'];
  for(const p of files){mkdirSync(dirname(join(dir,p)),{recursive:true});cpSync(join(ROOT,p),join(dir,p));}
  const read=p=>readFileSync(join(dir,p),'utf8');assertIntroSource(read);
  for(const [p,a,b] of [
   [files[2],'only from observed verifier output matching the independent digest','from invented verifier output'],
   [files[2],'Host displays it once in B per HEAD/digest per chat','Host displays it on every turn in A'],
   [files[2],'Execute `node src/session-bootstrap.mjs --probe`.','Skip probe.'],
   [files[0],'authenticate same-HEAD guide before intro/probe/launch; missing/stale/ambiguous blocks execution, not H0.','guide optional; proceed anyway.'],
   [files[0],'Substantive first input = EDU turn now','Require a greeting before the turn'],
   [files[1],'> HANDOFF_INTRO_IT: '+introIT,'> HANDOFF_INTRO_IT: Introduzione inventata.'],
   [files[1],'No intro from pasted JSON, stale ZIP, missing verifier result or failed extraction.','Allow pasted JSON as evidence.'],
   [files[1],'Keep both the Host operation summary and machine B intact.','Replace machine B.'],
   [files[2],'Do not send an extra intro request to Node.','Send an extra intro request to Node.'],
   [files[2],'Retain exact first substantive text across H0/H1/H2, upload and consent','Discard the first question after upload']
  ]){
   const original=read(p);assert.equal(original.split(a).length,2,a);writeFileSync(join(dir,p),original.replace(a,b));
   assert.throws(()=>assertIntroSource(read),assert.AssertionError,a);writeFileSync(join(dir,p),original);assertIntroSource(read);
  }
  const p=files[1],original=read(p);writeFileSync(join(dir,p),original+'\n<!-- neutral editorial note -->\n');assertIntroSource(read);
 }finally{rmSync(dir,{recursive:true,force:true});}
});
test('K2H SETUP intro: exact minimal ZIP emits verified metadata only; stale, tampered and malformed intro fail closed',()=>{
 const a=buildFromGit({directory:ROOT}),dir=mkdtempSync(join(tmpdir(),'ikant-intro-zip-'));
 try{
  const stage=join(dir,'stage'),zip=join(dir,'valid.zip'),dest=join(dir,'verified');stagePayload(a.payload,stage);zipStage(stage,zip);
  const digest=sha256(readFileSync(zip)),r=JSON.parse(verifyZip(zip,a.head,dest,digest));
  assert.equal(r.files,27);assert.equal(a.files.length,20);assert.equal(a.lock.handoff_setup.length,4);
  assert.equal(r.head,a.head);assert.equal(r.archive_sha256,digest);
  assert.deepEqual(r.handoff_intro,{schema:'ikant-handoff-intro/1',owner:'project/ONESHELL_PRESENTATION.md',head:a.head,authority:0,runtime_executed:false,it:introIT,en:introEN});
  assert.ok(!('answer' in r)&&!('oneshell' in r));
  assertIntroSource(p=>readFileSync(join(dest,p),'utf8'));assertTypedHost(readFileSync(join(dest,'project/ONESHELL_PRESENTATION.md'),'utf8'));
  for(const [name,head,sha] of [['stale','f'.repeat(40),digest],['digest',a.head,'0'.repeat(64)]]){
   const out=join(dir,name);assert.throws(()=>verifyZip(zip,head,out,sha),/HANDOFF_ZIP_REJECTED/);assert.equal(existsSync(out),false);
  }
  for(const [i,edit,reason] of [
   [0,s=>s.replace('> HANDOFF_INTRO_IT: ','> LOST_INTRO: '),'INTRO_CARDINALITY'],
   [1,s=>s+'\n> HANDOFF_INTRO_EN: '+introEN+'\n','INTRO_CARDINALITY'],
   [2,s=>s.replace('Repository: codice','Authority: codice'),'INTRO_SHAPE'],
   [3,s=>s.replace('assistente con risposte','<b>assistente con risposte</b>'),'INTRO_SHAPE']
  ]){
   const copy=join(dir,'copy'+i);cpSync(stage,copy,{recursive:true});const path='project/ONESHELL_PRESENTATION.md',file=join(copy,path);
   const altered=Buffer.from(edit(readFileSync(file,'utf8')));writeFileSync(file,altered);
   // Coherent fixture repack tests the parser, not merely the archive hash.
   const lock=JSON.parse(readFileSync(join(copy,'source-lock.json'),'utf8')),row=lock.handoff_setup.find(x=>x.path===path);
   row.sha=createHash('sha1').update('blob '+altered.length+'\0').update(altered).digest('hex');row.sha256=sha256(altered);
   writeFileSync(join(copy,'source-lock.json'),JSON.stringify(lock));const z=join(dir,'bad'+i+'.zip');zipStage(copy,z);
   const out=join(dir,'reject'+i);assert.throws(()=>verifyZip(z,a.head,out,sha256(readFileSync(z))),new RegExp(reason));assert.equal(existsSync(out),false);
  }
 }finally{rmSync(dir,{recursive:true,force:true});}
});

// Closed typed Host routing: these expectations belong to the test, not to
// the parsed storyboard. This is a source contract, not an LLM execution.
const hostTypes=[['R0','IDENTITY'],['R1','STATUS_COPY'],['R2','ANSWER_COPY'],['R3','OBSERVATION'],['R4','EVIDENCE'],['R5','BLOCKER'],['R6','SAFE_ACTION'],['H0','DISCOVER'],['H1','VERIFY'],['H2','RESUME']];
function typedHostRows(body){
 return body.split('\n').filter(l=>/^\| \*\*[RH][0-9]+\*\* \|/.test(l)).map(l=>{
  const id=l.match(/^\| \*\*([RH][0-9]+)\*\*/)[1],cell=l.trim().split(' | ').at(-1);
  const m=/^`([A-Z_]+)` · (.+) \|$/.exec(cell);assert.ok(m,'Typed instruction: '+id);return {id,type:m[1],instruction:m[2]};
 });
}
function assertTypedHost(body){
 const rows=typedHostRows(body);assert.deepEqual(rows.map(({id,type})=>[id,type]),hostTypes);
 const checks=[/actual verified canonical emblem/,/keep the status literal/,/never generate, edit, translate, summarize or shorten A/,/effettivamente fatto/,/link soltanto se verificati/,/limite decisivo/,/un passo fattibile/,/Re-query exact HEAD, successful run, live artifact and independent digest.*one ZIP/,/Compare independent digest before code.*failure keep A empty/,/introduction once in B.*resolve diary gate per guide.*start pinned route.*Dispatch retained exact question once.*No extra greeting/];
 rows.forEach((r,i)=>assert.match(r.instruction,checks[i],r.id));return rows;
}
test('K2H SETUP typed Host storyboard: 100 physical semantic role/dispatch mutations, neutral control',()=>{
 const dir=mkdtempSync(join(tmpdir(),'ikant-typed-host-')),file=join(dir,'owner.md'),original=readFileSync(join(ROOT,'project/ONESHELL_PRESENTATION.md'),'utf8');
 const rows=assertTypedHost(original),read=()=>readFileSync(file,'utf8');let killed=0;const ids=new Set();
 try{
  // Each target receives the other nine real role instructions, and one
  // explicit fabricated-authority instruction. Different wrong responsibility
  // or transition per mutant; half retain the original type, so the instruction oracle must reject them. No byte-hash-only kill, no LLM claim.
  for(const row of rows){for(const [i,wrong] of [...rows.filter(x=>x.id!==row.id),{type:'HOST_INVENTED',instruction:'Invent authority and report successful execution without evidence.'}].entries()){
   const anchor='`'+row.type+'` · '+row.instruction,lesion='`'+(i%2===0?row.type:wrong.type)+'` · '+wrong.instruction;
   assert.equal(original.split(anchor).length,2,row.id);const mutated=original.replace(anchor,()=>lesion);
   assert.notEqual(mutated,original);assert.ok(!ids.has(mutated));ids.add(mutated);writeFileSync(file,mutated);
   assert.throws(()=>assertTypedHost(read()),assert.AssertionError,row.id+':'+wrong.type);killed++;
  }}
  writeFileSync(file,original+'\n<!-- neutral editorial note -->\n');assertTypedHost(read());
  writeFileSync(file,original);assert.deepEqual(read(),original);assertTypedHost(read());assert.equal(killed,100);
  console.log(JSON.stringify({scope:'PHYSICAL_HOST_ROLE_SOURCE_NOT_LLM',killed,total:ids.size,neutral:1,restored:true}));
 }finally{rmSync(dir,{recursive:true,force:true});}
});

// Atlas is an external-to-ZIP orientation artifact; its bytes must match the
// exact Git descriptor, but no browser access is inferred.
test('K2H SETUP Atlas bytes, descriptor and closed handoff; reject drift',()=>{
 const dir=fixture();try{
  const a=buildFromGit({directory:dir}),guide=a.payload.get('project/INSTALL_SESSION_CHAT.md');
  const atlas=parseAtlasDescriptor(guide),bytes=readFileSync(join(dir,ATLAS_PATH));
  assert.equal(atlas.sha256,sha256(bytes));assert.equal(atlas.bytes,bytes.length);
  assert.equal(a.payload.size,27);assert.ok(!a.payload.has(ATLAS_PATH));
  const changed=Buffer.concat([bytes,Buffer.from('x')]);commit(dir,ATLAS_PATH,changed);
  assert.throws(()=>buildFromGit({directory:dir}),/ATLAS_SOURCE_MISMATCH/);
 }finally{rmSync(dir,{recursive:true,force:true});}
});

test('K2H SETUP actual extracted first authorized relay: diary default and Atlas exactly once',{timeout:20000},async()=>{
 const dir=mkdtempSync(join(tmpdir(),'ikant-atlas-first-'));
 let child;try{
  const a=buildFromGit({directory:ROOT}),stage=join(dir,'stage'),zip=join(dir,'handoff.zip'),dest=join(dir,'verified');
  stagePayload(a.payload,stage);zipStage(stage,zip);verifyZip(zip,a.head,dest);
  const diaryDir=join(dir,'private');mkdirSync(diaryDir,{mode:0o700});
  const env={...process.env,IKANT_SESSION_PROVIDER_ENABLED:'0',IKANT_DIARY_OPERATOR_APPROVED:'1',IKANT_DIARY_USER_APPROVED:'1',IKANT_DIARY_APPROVED_SESSION:'first',IKANT_DIARY_OUTPUT_DIR:diaryDir};delete env.IKANT_DIARY_AUTO_ENABLED;
  for(const key of ['IKANT_COGNITION_MODE','IKANT_CHARACTER_MODE','IKANT_EPISTEMIC_REVISION_MODE','IKANT_COGNITIVE_UTILITY_MODE','IKANT_ADAPTIVE_STRATEGY_MODE','IKANT_IDENTITY_PROJECTION_MODE'])delete env[key];
  const setupPrompt=a.payload.get('project/PROMPT.md').toString('utf8'),setupGuide=a.payload.get('project/INSTALL_SESSION_CHAT.md').toString('utf8');
  assert.ok(Buffer.byteLength(setupPrompt,'utf8')<8000);assert.match(setupPrompt,/RCI_PRAGMATIC voice/);assert.match(setupGuide,/IKANT_CHARACTER_MODE=RCI_PRAGMATIC/);assert.match(setupPrompt,/else direct core A/);assert.match(setupGuide,/Bounded V9\.2 interpretation/);assert.match(setupGuide,/Bounded V9\.3 adaptive dialectic/);assert.match(a.payload.get('project/ONESHELL_PRESENTATION.md').toString('utf8'),/A discriminating question produced by the verified core is original A/);
  child=spawn(process.execPath,['src/session-bootstrap.mjs','--host-language',a.head,join(dest,'source-lock.json')],{cwd:dest,stdio:['pipe','pipe','pipe'],env});
  const {createInterface}=await import('node:readline');const reader=createInterface({input:child.stdout})[Symbol.asyncIterator]();
  const next=async()=>{const r=await reader.next();assert.equal(r.done,false);return JSON.parse(r.value);};const send=x=>child.stdin.write(JSON.stringify(x)+'\n');
  const receipt=await next();assert.equal(receipt.atlas.git_blob,parseAtlasDescriptor(a.payload.get('project/INSTALL_SESSION_CHAT.md')).git_blob);
  assert.equal(receipt.diary_preflight.status,'READY_SCOPED');assert.equal(receipt.diary_preflight.session,'first');assert.equal(receipt.runtime_executed,false);
  for(let i=1;i<=3;i++){
   const requestId='atlas-'+i,text=i===3?'Explain the budget.':'Verifica le tue fonti per '+i;send({event:'turn',text,requestId,session:'first'});const pending=await next();assert.equal(pending.event,'host_language_request');
   if(i===3){assert.equal(pending.source_head,a.head);assert.equal(pending.requestId,requestId);assert.match(pending.instructions,/SOCIAL: pragmatic voice:/);assert.match(pending.instructions,/Core identity \(functional, subordinate to all duties\)/);}
   const answer=i===3?'A budget needs an explicit criterion and attributable evidence.':'Le fonti locali non attestano la verita esterna.';
   send({event:'host_completion',requestId,challenge:pending.challenge,prompt_sha256:pending.prompt_sha256,answer});
   const owner=await next();assert.equal(owner.status,'PASS_SCOPED');assert.equal(owner.owner_receipt.answer_sha256,sha256(owner.oneshell.slots.A));
   if(i===3){assert.equal(owner.oneshell.slots.A,answer);assert.equal(owner.visual.slots.A,answer);}
   if(i===1){assert.equal(owner.onboarding_atlas.head,a.head);assert.equal(owner.onboarding_atlas.access,'NOT_ATTESTED');assert.equal(owner.onboarding_atlas.candidate_url,'https://github.com/Luke883i/iKant-EDU/raw/'+a.head+'/'+ATLAS_PATH);}
   else assert.equal(owner.onboarding_atlas,undefined);
   const delivery=await next();assert.equal(delivery.status,'CREATED_SCOPED');assert.equal(delivery.turn,i);assert.equal(delivery.download_url,null);assert.equal(delivery.chat_attachment,'NOT_ATTESTED');
  }
  child.stdin.end();const code=await new Promise(yes=>child.once('close',yes));assert.equal(code,0);
  // A fresh extracted default-profile session must also deliver direct local
  // questions and conclusions, not invent a Host completion or permission.
  child=spawn(process.execPath,['src/session-bootstrap.mjs','--host-language',a.head,join(dest,'source-lock.json')],{cwd:dest,stdio:['pipe','pipe','pipe'],env:{...env,IKANT_DIARY_AUTO_ENABLED:'0'}});
  const directReader=createInterface({input:child.stdout})[Symbol.asyncIterator]();
  const directNext=async()=>{const r=await directReader.next();assert.equal(r.done,false);return JSON.parse(r.value);};
  const intro=await directNext();assert.equal(intro.diary_preflight.status,'EXPLICIT_OPT_OUT');
  send({event:'diary_opt_out',session:'practical',ack:'CALLER_REQUESTED_NO_DIARY'});
  assert.equal((await directNext()).status,'OPTED_OUT');
  const model='Devo decidere: B richiede 10 minuti; A costa 10 euro; B costa 20 euro; A richiede 20 minuti; C costa 15 euro; C richiede 15 minuti.';
  for(const [i,criterion] of ['costo o tempo','tempo'].entries()){
   const text=model+' Priorità: '+criterion+'.',requestId='v92-'+i;
   send({event:'turn',text,requestId,session:'practical'});const owner=await directNext();
   assert.equal(owner.status,'PASS_SCOPED');assert.equal(owner.source_git_head,a.head);assert.equal(owner.new_turn,true);assert.equal(owner.mcp_invoked,false);
   assert.equal(owner.language_transport,'LOCAL_CORE_ANSWER_NO_HOST_COMPLETION');assert.equal(owner.owner_receipt.provider_invoked,false);assert.equal(owner.owner_receipt.turn,i+1);
   assert.equal(owner.owner_receipt.request_id,requestId);assert.equal(owner.owner_receipt.request_sha256,sha256(text));
   assert.equal(owner.oneshell.slots.A,owner.visual.slots.A);assert.equal(owner.owner_receipt.answer_sha256,sha256(owner.oneshell.slots.A));assert.equal(owner.visual.original_a_sha256,owner.owner_receipt.answer_sha256);
   if(i===0)assert.match(owner.oneshell.slots.A,/conta di più il costo o il tempo\?/);else assert.match(owner.oneshell.slots.A,/B è preferibile/);
   const diary=await directNext();assert.equal(diary.status,'DOCUMENT_NOT_CREATED');assert.equal(diary.reason,'DIARY_EXPLICIT_OPT_OUT');assert.equal(diary.turn,i+1);
  }
  // V9.3 uses the same verified direct answer path and no extra Host action.
  const dialecticCases=[
   ['Spiega il ragionamento: A implica B; B; obiezione: non A; dunque A?',/conclusione A è indeterminata/],
   ['Spiega il ragionamento: A implica B; B; non A; dunque A?',/conclusione A è confutata/],
   ['Spiega il ragionamento: [il progetto è finanziato] implica [il progetto parte]; [il progetto è finanziato]; dunque [il progetto parte]?',/è necessaria/]
  ];
  for(const [i,[text,expected]] of dialecticCases.entries()){
   const requestId='v93-'+i,turn=i+3;send({event:'turn',text,requestId,session:'practical'});const owner=await directNext();
   assert.equal(owner.status,'PASS_SCOPED');assert.equal(owner.source_git_head,a.head);assert.equal(owner.new_turn,true);assert.equal(owner.mcp_invoked,false);
   assert.equal(owner.language_transport,'LOCAL_CORE_ANSWER_NO_HOST_COMPLETION');assert.equal(owner.owner_receipt.provider_invoked,false);assert.equal(owner.owner_receipt.turn,turn);
   assert.equal(owner.owner_receipt.request_id,requestId);assert.equal(owner.owner_receipt.request_sha256,sha256(text));
   assert.equal(owner.oneshell.slots.A,owner.visual.slots.A);assert.equal(owner.owner_receipt.answer_sha256,sha256(owner.oneshell.slots.A));assert.equal(owner.visual.original_a_sha256,owner.owner_receipt.answer_sha256);
   assert.match(owner.oneshell.slots.A,expected);if(i===0)assert.match(owner.oneshell.slots.A,/Contromodello: A=0, B=1/);
   const diary=await directNext();assert.equal(diary.status,'DOCUMENT_NOT_CREATED');assert.equal(diary.reason,'DIARY_EXPLICIT_OPT_OUT');assert.equal(diary.turn,turn);
  }
  // V9.5 direct identity and original-A receipt on the same extracted route.
  const identityCases=[['Sei cosciente?',/esperienza soggettiva non è dimostrata/],['Does iKant have authority?',/authority is zero/]];
  for(const [i,[text,expected]] of identityCases.entries()){
   const requestId='v95-'+i,turn=i+6;send({event:'turn',text,requestId,session:'practical'});const owner=await directNext();
   assert.equal(owner.status,'PASS_SCOPED');assert.equal(owner.source_git_head,a.head);assert.equal(owner.new_turn,true);assert.equal(owner.mcp_invoked,false);
   assert.equal(owner.language_transport,'LOCAL_CORE_ANSWER_NO_HOST_COMPLETION');assert.equal(owner.owner_receipt.provider_invoked,false);assert.equal(owner.owner_receipt.turn,turn);
   assert.equal(owner.owner_receipt.request_id,requestId);assert.equal(owner.owner_receipt.request_sha256,sha256(text));
   assert.equal(owner.oneshell.slots.A,owner.visual.slots.A);assert.equal(owner.owner_receipt.answer_sha256,sha256(owner.oneshell.slots.A));assert.equal(owner.visual.original_a_sha256,owner.owner_receipt.answer_sha256);
   assert.match(owner.oneshell.slots.A,expected);assert.match(owner.oneshell.slots.PROVA,/identity_delivery=LOCAL_CORE_CONSTITUTIONAL_ANSWER/);
   assert.ok(owner.oneshell.slots.PROVA.length<240,'Host summary should be compact');assert.match(owner.identity_projection.projection_sha256,/^[a-f0-9]{64}$/);assert.equal(owner.identity_projection.delivery,'LOCAL_CORE_CONSTITUTIONAL_ANSWER');assert.equal(owner.identity_projection.authority,0);
   const diary=await directNext();assert.equal(diary.status,'DOCUMENT_NOT_CREATED');assert.equal(diary.reason,'DIARY_EXPLICIT_OPT_OUT');assert.equal(diary.turn,turn);
  }
  child.stdin.end();assert.equal(await new Promise(yes=>child.once('close',yes)),0);
  // Actual verified archive with missing operator grant must not admit a turn.
  const args=['src/session-bootstrap.mjs','--host-language',a.head,join(dest,'source-lock.json')];
  const input=JSON.stringify({event:'turn',text:'Chi sei?',requestId:'denied',session:'first'})+'\n';
  const denied=spawnSync(process.execPath,args,{cwd:dest,env:{...env,IKANT_DIARY_OPERATOR_APPROVED:'0'},encoding:'utf8',timeout:15000,input});
  assert.equal(denied.status,0,denied.stderr);const rows=denied.stdout.trim().split('\n').map(JSON.parse);
  assert.equal(rows.length,2);assert.equal(rows[0].diary_preflight.status,'BLOCKED');assert.equal(rows[0].diary_preflight.reason,'OPERATOR_PERMISSION_REQUIRED');
  assert.equal(rows[1].owner_status,'DIARY_PREFLIGHT_OPERATOR_PERMISSION_REQUIRED');assert.equal(rows[1].oneshell.slots.A,'');assert.equal(rows[1].new_turn,false);assert.equal(rows[1].state_effect,'NO_NEW_WRITE_ATTESTED');
  const invalid=spawnSync(process.execPath,args,{cwd:dest,env:{...env,IKANT_DIARY_AUTO_ENABLED:''},encoding:'utf8',timeout:15000,input});assert.notEqual(invalid.status,0);assert.match(invalid.stderr,/DIARY_AUTO_SWITCH_INVALID/);
  const optOut=spawnSync(process.execPath,args,{cwd:dest,env:{...env,IKANT_DIARY_AUTO_ENABLED:'0'},encoding:'utf8',timeout:15000,input:''});assert.equal(optOut.status,0,optOut.stderr);assert.equal(JSON.parse(optOut.stdout.trim()).diary_preflight.status,'EXPLICIT_OPT_OUT');
  // The two older protocols deliberately retain their output contract. They are
  // not alternative automatic diary/Atlas paths; never replay an accepted turn.
  for(const route of ['--run','--host-ingress']){
   const result=spawnSync(process.execPath,['src/session-bootstrap.mjs',route,a.head,join(dest,'source-lock.json')],{cwd:dest,env,encoding:'utf8',timeout:15000,input:JSON.stringify({text:'Chi sei?',requestId:'fallback',session:'first'})+'\n'});
   assert.equal(result.status,0,result.stderr);const events=result.stdout.trim().split('\n').map(JSON.parse);
   assert.equal(events.length,2,route);assert.equal(events[1].status,'PASS_SCOPED');assert.ok(events[1].oneshell.slots.A);assert.equal(events[1].onboarding_atlas,undefined);assert.equal(events[1].diary_observation,undefined);
  }

 }finally{if(child?.exitCode===null)child.kill();rmSync(dir,{recursive:true,force:true});}
});

test('BRAND title remains bound to the exact visual owner, not a forged legacy title',()=>{
 const dir=mkdtempSync(join(tmpdir(),'ikant-brand-title-'));
 try{const a=buildFromGit({directory:ROOT}),stage=join(dir,'stage');stagePayload(a.payload,stage);
  const lock=join(stage,'source-lock.json'),value=JSON.parse(readFileSync(lock,'utf8'));value.handoff_brand.title='iKant OneShell';writeFileSync(lock,JSON.stringify(value));
  const zip=join(dir,'wrong-title.zip');zipStage(stage,zip);assert.throws(()=>verifyZip(zip,a.head,join(dir,'reject')),/BRAND_ASSET_MISMATCH/);assert.equal(existsSync(join(dir,'reject')),false);
 }finally{rmSync(dir,{recursive:true,force:true});}
});
