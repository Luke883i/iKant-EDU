#!/usr/bin/env node
// Independent archive/inventory check. Do NOT interpret local hashes as signatures.
// Authenticated GitHub/Sigstore attestation MUST be verified separately.
import {createHash} from 'node:crypto';
import {isDeepStrictEqual} from 'node:util';
import {readFileSync} from 'node:fs';
import {dirname,resolve,join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {execFileSync} from 'node:child_process';
import {gunzipSync} from 'node:zlib';
import {buildFromGit} from './build-session-handoff.mjs';
const root=resolve(dirname(fileURLToPath(import.meta.url)),'..');
const sha=b=>createHash('sha256').update(b).digest('hex');
const err=s=>{throw new Error('K1_VERIFY_'+s)};
const opt=(k,defaultValue)=>process.argv.find(x=>x.startsWith('--'+k+'='))?.slice(k.length+3)??defaultValue;
const git=arg=>execFileSync('git',arg,{cwd:root,maxBuffer:25_000_000,encoding:'utf8'}).trim();
function untar(buf){
 if(buf.length>50_000_000)err('BOMB_SIZE');
 const out=new Map();let offset=0;
 while(offset+512<=buf.length){
  const h=buf.subarray(offset,offset+512);
  if(h.every(x=>x===0)){if(!buf.subarray(offset).every(x=>x===0))err('TRAILING_DATA');return out;}
  const field=(a,b)=>h.subarray(a,b).toString('utf8').replace(/\0.*$/s,'');
  const name=(field(345,500)?field(345,500)+'/':'')+field(0,100);
  const type=h[156];
  const oct=field(124,136).trim();
  if(!/^[0-7]+$/.test(oct))err('TAR_SIZE');
  const len=parseInt(oct,8);
  if(!Number.isSafeInteger(len)||len>30_000_000)err('TAR_FILE_SIZE');
  let path=name.startsWith('./')?name.slice(2):name;
  if(path===''||path==='.')path='.';
  if(type===53 && path.endsWith('/'))path=path.slice(0,-1);
  if(path!=='.'&&(path.startsWith('/')||path.split('/').some(x=>x===''||x==='.'||x==='..')||!/^[A-Za-z0-9_./-]+$/.test(path)))err('TAR_PATH');
  if(type!==48&&type!==0&&type!==53)err('TAR_NONREGULAR');
  if((type===53)&&len!==0)err('TAR_DIRECTORY_DATA');
  if(out.has(path))err('TAR_DUPLICATE');
  offset+=512;if(offset+len>buf.length)err('TRUNCATED_TAR');
  if(type!==53)out.set(path,buf.subarray(offset,offset+len));
  offset+=Math.ceil(len/512)*512;
 }
 err('TRUNCATED_TAR');
}
function verifyComposition(actual,head,tree,sourcePaths,pkg,receivedFieldLock){
 const read=path=>execFileSync('git',['show',head+':'+path],{cwd:root,maxBuffer:25_000_000});
 const policy=JSON.parse(read('contracts/k1-global-dod.json')).composition_scope;
 if(policy?.schema!=='ikant-e2e-boundaries/1'||policy.authority!==0||policy.release!=='NOT_AUTHORIZED'||policy.compliance!=='NOT_ATTESTED'||policy.scope!=='DECLARED_SOURCE_BOUNDARIES_NOT_INSTALLATION'||!policy.boundaries.every(b=>b.observed==='NOT_ATTESTED'))err('COMPOSITION_AUTHORITY');
 const f=buildFromGit({directory:root,fieldHost:true});
 if(f.head!==head||f.tree!==tree)err('COMPOSITION_FIELD_PIN');
 const lockBytes=f.payload.get('source-lock.json');
 const paths=[...f.payload.keys()].filter(p=>p!=='source-lock.json');
 const shared=sourcePaths.filter(p=>paths.includes(p)).length;
 const field={profile:f.lock.handoff_host.profile,source_lock_sha256:sha(lockBytes),source_files:paths.length,shared,k1_only:sourcePaths.length-shared,field_only:paths.length-shared};
 const workflows=git(['ls-tree','-r','--name-only','-z',head,'--','.github/workflows']).split('\0').filter(Boolean);
 const expectedPaths=[...new Set(workflows.concat(policy.materials,...policy.boundaries.map(b=>b.owners)))].sort().filter(p=>!sourcePaths.includes(p)&&!paths.includes(p));
 const materials=expectedPaths.map(path=>({path,git_blob:git(['rev-parse',head+':'+path]),sha256:sha(read(path))}));
 const refs=workflows.flatMap(path=>Array.from(read(path).toString('utf8').matchAll(/^\s*(?:-\s+)?uses:\s*([^\s#]+).*$/gm),m=>m[1]));
 if(refs.some(ref=>!/^[^@]+@[a-f0-9]{40}$/.test(ref)))err('COMPOSITION_ACTION_UNPINNED');
 const actions={scope:'LITERAL_WORKFLOW_USES_NOT_TRANSITIVE',refs:[...new Set(refs)].sort().map(ref=>({ref,occurrences:refs.filter(x=>x===ref).length}))};
 const expected={schema:'ikant-k1-joined-composition/1',scope:'PINNED_SOURCE_DECLARATIONS_NOT_INSTALLED_SBOM',field,materials,actions,
  toolchain:{node_declared:read('.node-version').toString('utf8').trim(),node_engine:pkg.engines.node,actual:'NOT_ATTESTED_BY_BUILDER'},
  boundaries:policy.boundaries,external:policy.external,authority:0,release:'NOT_AUTHORIZED',compliance:'NOT_ATTESTED'};
 if(!isDeepStrictEqual(actual,expected))err('COMPOSITION_EXACT_CLAIM');
 // This is a byte join, not a substitute for FIELD archive verification or H0.
 if(receivedFieldLock!==undefined&&receivedFieldLock!==null&&!lockBytes.equals(readFileSync(resolve(receivedFieldLock))))err('COMPOSITION_RECEIVED_FIELD_LOCK');
}
export function verifyRelease({directory=opt('out','dist'),expectedHead=opt('expected-head'),expectedTree=opt('expected-tree'),receivedFieldLock=opt('field-lock',null)}={}){
 if(!expectedHead||!expectedTree||!/^[a-f0-9]{40}$/.test(expectedHead)||!/^[a-f0-9]{40}$/.test(expectedTree))err('PIN_REQUIRED');
 if(git(['rev-parse','HEAD'])!==expectedHead||git(['rev-parse','HEAD^{tree}'])!==expectedTree)err('GIT_PIN_DRIFT');
 const dir=resolve(root,directory);
 const evidence=JSON.parse(readFileSync(join(dir,'ikant-edu-build-evidence.json'),'utf8'));
 if(evidence.schema!=='ikant-k1-build-output/1'||evidence.source?.head!==expectedHead||evidence.source?.tree!==expectedTree||evidence.signed_attestation!=='MUST_BE_VERIFIED_SEPARATELY')err('EVIDENCE_DRIFT');
 const bytes=readFileSync(join(dir,'ikant-edu-runtime.tar.gz'));
 if(sha(bytes)!==evidence.sha256)err('ARTIFACT_DIGEST');
 let entries;try{entries=untar(gunzipSync(bytes,{maxOutputLength:50_000_000}));}catch(e){if(e.message.startsWith('K1_VERIFY_'))throw e;err('INVALID_ARCHIVE');}
 const manifestBytes=entries.get('release/manifest.json'),sbomBytes=entries.get('release/sbom.cdx.json');
 if(!manifestBytes||!sbomBytes)err('RELEASE_METADATA_MISSING');
 if(sha(manifestBytes)!==evidence.manifest_sha256||!manifestBytes.equals(readFileSync(join(dir,'ikant-edu-release-manifest.json'))))err('MANIFEST_TAMPER');
 if(sha(sbomBytes)!==evidence.sbom_sha256||!sbomBytes.equals(readFileSync(join(dir,'ikant-edu-sbom.cdx.json'))))err('SBOM_TAMPER');
 const manifest=JSON.parse(manifestBytes),bom=JSON.parse(sbomBytes);
 if(manifest.schema!=='ikant-k1-runtime-source-manifest/1'||manifest.source?.head!==expectedHead||manifest.source?.tree!==expectedTree||manifest.signature!=='NOT_ATTESTED_BY_BUILDER'||manifest.npm_third_party_components!==0)err('MANIFEST_CLAIM');
 if(bom.bomFormat!=='CycloneDX'||bom.specVersion!=='1.6'||bom.version!==1||bom.components.length!==0||bom.dependencies?.length!==1||bom.dependencies[0].dependsOn.length!==0)err('SBOM_INVENTORY');
 const files=manifest.files;
 if(!Array.isArray(files)||files.length<15||new Set(files.map(f=>f.path)).size!==files.length)err('MANIFEST_FILES');
 // The manifest must enumerate the COMPLETE runtime payload from the committed Git tree.
 // Checking only each declared path lets an attacker drop one source and rehash unsigned metadata.
 // Resolve source inventory independently of both the manifest and the mutable Git index.
 const sourcePaths=execFileSync('git',['ls-tree','-r','--name-only','-z',expectedHead,'--',
  'src','assets','project','ontology.json','package.json','package-lock.json','README.md','docs/COGNITIVE_RESPONSIBILITIES.md','docs/MCP_FIRST_DEVELOPER.md','docs/ROADMAP.md','contracts/documentation-reader-dod.json'],
  {cwd:root,maxBuffer:25_000_000}).toString('utf8').split('\0').filter(Boolean).sort();
 if(sourcePaths.length!==files.length||sourcePaths.some((path,index)=>path!==files[index].path))err('SOURCE_INVENTORY_MISMATCH');
 const allowed=new Set([...files.map(f=>f.path),'release/sbom.cdx.json','release/manifest.json']);
 if(entries.size!==allowed.size||[...entries.keys()].some(x=>!allowed.has(x)))err('ARCHIVE_SURFACE');
 for(const f of files){
  const data=entries.get(f.path);
  if(!data||sha(data)!==f.sha256||data.length!==f.size)err('SOURCE_FILE_TAMPER');
  const source=execFileSync('git',['show',expectedHead+':'+f.path],{cwd:root,maxBuffer:25_000_000});
  if(!source.equals(data))err('SOURCE_GIT_MISMATCH');
 }
 const lock=JSON.parse(entries.get('package-lock.json').toString('utf8')),pkg=JSON.parse(entries.get('package.json').toString('utf8'));
 const purl='pkg:npm/'+pkg.name+'@'+pkg.version;
 const dependencyKeys=['dependencies','optionalDependencies','devDependencies','peerDependencies','bundledDependencies','bundleDependencies','workspaces'];
 const emptyDeclarations=obj=>obj&&typeof obj==='object'&&dependencyKeys.every(k=>obj[k]===undefined||((Array.isArray(obj[k])||obj[k]&&typeof obj[k]==='object')&&Object.keys(obj[k]).length===0));
 const rootLock=lock.packages?.[''];
 const zeroNpm=()=>rootLock?.name===pkg.name&&rootLock?.version===pkg.version&&emptyDeclarations(pkg)&&emptyDeclarations(rootLock)&&emptyDeclarations(lock)&&Object.keys(lock.packages).length===1;
 if(!zeroNpm()||lock.lockfileVersion!==3||lock.name!==pkg.name||lock.version!==pkg.version||Object.keys(lock.packages??{}).some(k=>k!=='')||
    bom.metadata?.component?.purl!==purl||bom.metadata?.component?.['bom-ref']!==purl||bom.dependencies[0].ref!==purl)err('SBOM_LOCK_MISMATCH');
 const builderBlob=git(['rev-parse',expectedHead+':scripts/k1-build.mjs']);
 const inventory=files.map(({path})=>{const b=entries.get(path);return {path,sha256:sha(b),size:b.length}});
 const expectedBom={$schema:'https://cyclonedx.org/schema/bom-1.6.schema.json',bomFormat:'CycloneDX',specVersion:'1.6',version:1,
  metadata:{lifecycles:[{phase:'build'}],tools:{components:[{type:'application',name:'ikant K1 source BOM builder',version:builderBlob}]},
   component:{type:'application','bom-ref':purl,name:pkg.name,version:pkg.version,purl,
    properties:[{name:'ikant:source:commit',value:expectedHead},{name:'ikant:source:tree',value:expectedTree},
     {name:'ikant:source:inventory:sha256',value:sha(Buffer.from(JSON.stringify(inventory,null,2)+'\n'))},
     {name:'ikant:source:inventory:hash-scope',value:'ORDERED_MANIFEST_FILES_JSON_UTF8_LF_NOT_ARCHIVE'},
     {name:'ikant:license',value:'UNKNOWN'},{name:'ikant:legal-producer',value:'UNKNOWN'}]},
   properties:[{name:'ikant:scope',value:'TRACKED_SOURCE_NPM_ONLY_NOT_INSTALLED_SBOM'},
    {name:'ikant:producer-repository',value:'Luke883i/iKant-EDU'},
    {name:'ikant:author',value:'NOT_ATTESTED'},{name:'ikant:signature',value:'VERIFY_SIGNED_ARCHIVE_AND_EXTRACTED_BOM'},
    {name:'ikant:generation-timestamp',value:'EXTERNAL_RUN_RECEIPT_REQUIRED'},
    {name:'ikant:revision',value:expectedHead}]},
  components:[],dependencies:[{ref:purl,dependsOn:[]}]};
 if(!isDeepStrictEqual(bom,expectedBom))err('SBOM_EXACT_CLAIM');
 if(!isDeepStrictEqual(manifest.sbom,{path:'release/sbom.cdx.json',sha256:sha(sbomBytes)})||manifest.source.repository!=='Luke883i/iKant-EDU'||manifest.artifact_kind!=='DETERMINISTIC_TRACKED_SOURCE_RUNTIME_BUNDLE_NOT_DEPLOYED')err('MANIFEST_SCOPE_BINDING');
 verifyComposition(manifest.composition,expectedHead,expectedTree,sourcePaths,pkg,receivedFieldLock);
 return {status:'PASS_SCOPED_LOCAL_DIGEST_NOT_SIGNATURE',head:expectedHead,tree:expectedTree,sha256:evidence.sha256,files:files.length,third_party_npm_components:0};
}
if(process.argv[1]===fileURLToPath(import.meta.url)){
 try{console.log(JSON.stringify(verifyRelease()));}catch(e){console.error(String(e.message));process.exitCode=1;}
}
