#!/usr/bin/env node
// Independent archive/inventory check. Do NOT interpret local hashes as signatures.
// Authenticated GitHub/Sigstore attestation MUST be verified separately.
import {createHash} from 'node:crypto';
import {isDeepStrictEqual} from 'node:util';
import {readFileSync,writeFileSync,mkdtempSync,rmSync,mkdirSync,renameSync,existsSync,rmdirSync,statSync} from 'node:fs';
import {dirname,resolve,join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {execFileSync} from 'node:child_process';
import {gunzipSync} from 'node:zlib';
import {buildFromGit} from './build-session-handoff.mjs';
import {buildRelease} from './k1-build.mjs';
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

// Living SBOM: the existing K1 builder and verifier remain the only source
// composition authorities. A refreshed local generation is never a release.
export function refreshLivingSbom({head,tree,destination,previous}={}){
 const pinned=x=>typeof x==='string'&&/^[a-f0-9]{40}$/.test(x);
 if(!pinned(head)||!pinned(tree)||typeof destination!=='string'||!destination||git(['rev-parse','HEAD'])!==head||git(['rev-parse','HEAD^{tree}'])!==tree||(git(['status','--porcelain','--untracked-files=no'])||git(['replace','-l'])))err('LIVING_CHECKOUT_PIN');
 const dest=resolve(destination),prior=previous===undefined?null:resolve(previous);
 // No replacement of old artifacts; every observation has its own directory.
 mkdirSync(dest,{mode:0o700});
 const stage=join(dest,'.pending'),receipt={schema:'ikant-living-sbom/1',source:{head,tree},observed_at:new Date().toISOString(),scope:'TRACKED_SOURCE_NPM_ONLY',prior:'NOT_SUPPLIED',alerts:[],generation:null,status:'UNKNOWN',authority:0,release:'NOT_AUTHORIZED',compliance:'NOT_ATTESTED',external_inventory:'UNKNOWN',vulnerability_coverage:'NOT_RUN'};
 const alert=(code,action)=>receipt.alerts.push({code,action});
 const finish=()=>{writeFileSync(join(dest,'receipt.json'),JSON.stringify(receipt,null,2)+'\n',{flag:'wx',mode:0o600});return receipt};
 try{
  if(prior!==null){
   try{
    const e=JSON.parse(readFileSync(join(prior,'ikant-edu-build-evidence.json'),'utf8'));
    if(!pinned(e.source?.head)||!pinned(e.source?.tree))err('LIVING_PRIOR_IDENTITY');
    if(e.source.head!==head||e.source.tree!==tree){receipt.prior='STALE_UNVERIFIED';alert('STALE_SOURCE','Verify a new generation against the current source; retain the predecessor separately.');}
    else{verifyRelease({directory:prior,expectedHead:head,expectedTree:tree});receipt.prior='CURRENT_LOCAL_VERIFIED';}
   }catch(e){receipt.prior='DRIFT_OR_MISSING';alert('PRIOR_INVALID','Inspect the previous archive, manifest, SBOM, source pin and digest; never present it as current.');const code=String(e.message);receipt.prior_diagnostic=/^K1_VERIFY_[A-Z0-9_]+$/.test(code)?code:'UNAVAILABLE_OR_INVALID';}
  }
  // Reuse the native builder, including its nonzero-dependency policy; no
  // package installation, dependency acceptance, or source mutation here.
  const generated=buildRelease({outputDir:stage,expectedHead:head,expectedTree:tree});
  const verified=verifyRelease({directory:stage,expectedHead:head,expectedTree:tree});
  if(verified.status!=='PASS_SCOPED_LOCAL_DIGEST_NOT_SIGNATURE'||verified.sha256!==generated.sha256)err('LIVING_VERIFICATION');
  if(git(['rev-parse','HEAD'])!==head||git(['rev-parse','HEAD^{tree}'])!==tree||(git(['status','--porcelain','--untracked-files=no'])||git(['replace','-l'])))err('LIVING_CHECKOUT_PIN');
  if(prior!==null){
   // A difference against an old unverified manifest is diagnostic only.
   try{
    const path='ikant-edu-release-manifest.json',old=JSON.parse(readFileSync(join(prior,path))),fresh=JSON.parse(readFileSync(join(stage,path)));
    const inventory=m=>new Map([...m.files,...m.composition.materials].map(x=>{if(typeof x.path!=='string'||!/^[a-zA-Z0-9_./-]{1,512}$/.test(x.path)||!pinnedDigest(x.sha256))err('LIVING_DIFF_INPUT');return [x.path,x.sha256]}));
    const pinnedDigest=x=>typeof x==='string'&&/^[a-f0-9]{64}$/.test(x);
    const a=inventory(old),b=inventory(fresh);
    receipt.differences={prior_trust:receipt.prior==='CURRENT_LOCAL_VERIFIED'?'LOCAL_NATIVE_VERIFIED':'UNVERIFIED_DIAGNOSTIC',added:[...b.keys()].filter(k=>!a.has(k)).sort(),removed:[...a.keys()].filter(k=>!b.has(k)).sort(),changed:[...b.keys()].filter(k=>a.has(k)&&a.get(k)!==b.get(k)).sort()};
   }catch{receipt.differences={prior_trust:'UNKNOWN'};}
  }
  renameSync(stage,join(dest,'generation'));
  receipt.generation={archive_sha256:generated.sha256,sbom_sha256:generated.sbom_sha256,manifest_sha256:generated.manifest_sha256,verification:verified.status};
  receipt.status=receipt.alerts.length?'UPDATED_WITH_ALERT':'CURRENT_LOCAL';
 }catch(e){
  const msg=String(e.message);
  if(msg==='K1_BUILD_LOCK_POLICY_DRIFT'){
   receipt.status='REQUALIFICATION_REQUIRED';
   // Only names of declared/locked npm components, never registry URLs,
   // environment, credentials, or an unverified license/version assertion.
   const pkg=JSON.parse(git(['show',head+':package.json'])),lock=JSON.parse(git(['show',head+':package-lock.json']));
   const safe=x=>/^[a-zA-Z0-9_@./-]{1,256}$/.test(x);
   receipt.dependency_candidates=[...new Set([...['dependencies','devDependencies','optionalDependencies','peerDependencies','bundledDependencies','bundleDependencies','workspaces'].flatMap(k=>Array.isArray(pkg[k])?pkg[k]:Object.keys(pkg[k]??{})),...Object.keys(lock.packages??{}).filter(Boolean)])].filter(x=>typeof x==='string'&&safe(x)).sort();
   alert('LOCK_POLICY_DRIFT','Review the named dependencies, rights, vulnerability coverage and candidate inventory before admission.');
   // Standard offline lock-only candidate, deliberately not the qualified K1 BOM.
   const work=mkdtempSync(join(dest,'.npm-lock-'));
   try{
    for(const n of ['package.json','package-lock.json'])writeFileSync(join(work,n),execFileSync('git',['show',head+':'+n],{cwd:root,maxBuffer:8_000_000}),{mode:0o600});
    for(const n of ['user.npmrc','global.npmrc'])writeFileSync(join(work,n),'',{mode:0o600});
    const bytes=execFileSync('npm',['sbom','--offline','--ignore-scripts','--package-lock-only','--sbom-format','cyclonedx','--userconfig='+join(work,'user.npmrc'),'--globalconfig='+join(work,'global.npmrc'),'--cache='+join(work,'cache')],{cwd:work,env:{PATH:process.env.PATH,HOME:work,LC_ALL:'C'},timeout:30000,maxBuffer:8_000_000,stdio:['ignore','pipe','pipe']});
    const candidate=JSON.parse(bytes);if(candidate.bomFormat!=='CycloneDX'||!Array.isArray(candidate.components)||!Array.isArray(candidate.dependencies))err('LIVING_CANDIDATE_FORMAT');
    writeFileSync(join(dest,'unqualified-npm-sbom.cdx.json'),bytes,{flag:'wx',mode:0o600});
    receipt.candidate={status:'UNQUALIFIED_LOCK_ONLY_NOT_ADMITTED',sha256:sha(bytes),specVersion:candidate.specVersion,components:candidate.components.length,schema_validation:'NOT_RUN',custody:'PRIVATE_LOCAL_ONLY'};
   }catch{receipt.candidate={status:'GENERATOR_UNAVAILABLE_NOT_ADMITTED'};alert('CANDIDATE_GENERATOR_UNAVAILABLE','Repair the lock graph or qualify the generator; do not install dependencies automatically.');}
   finally{rmSync(work,{recursive:true,force:true})}
  }else{receipt.status='DRIFT_OR_UNKNOWN';receipt.diagnostic=/^K1_(?:BUILD|VERIFY)_[A-Z0-9_.-]+$/i.test(msg)&&msg.length<160?msg:'UNAVAILABLE_OR_INVALID';alert('NATIVE_BUILD_OR_VERIFY_FAILED','Inspect native K1 diagnostics and the exact Git checkout; no current generation is accepted.');}
 }finally{rmSync(stage,{recursive:true,force:true})}
 return finish();
}
function livingMain(args){
 try{
  if(args.some(a=>!/^--(?:head|tree|out|previous)=.+$/.test(a))||new Set(args.map(a=>a.split('=')[0])).size!==args.length)err('LIVING_ARGUMENTS');
  const get=k=>args.find(a=>a.startsWith('--'+k+'='))?.slice(k.length+3);
  const receipt=refreshLivingSbom({head:get('head'),tree:get('tree'),destination:get('out'),previous:get('previous')});
  console.log(JSON.stringify(receipt,null,2));if(receipt.status!=='CURRENT_LOCAL')process.exitCode=2;
 }catch(e){console.error('K1_LIVING_INVALID_OR_UNAVAILABLE');process.exitCode=1;}
}

// Read-only accountability projection of K1; not a second authority.
const evidenceIndex=(()=>{
const REPO='Luke883i/iKant-EDU', RID=1468990474, REF='refs/heads/main';
const ROOT=resolve(dirname(fileURLToPath(import.meta.url)),'..');
const hex40=x=>typeof x==='string'&&/^[a-f0-9]{40}$/.test(x);
const digest=x=>typeof x==='string'&&/^sha256:[a-f0-9]{64}$/.test(x);
const id=x=>Number.isSafeInteger(x)&&x>0;
const date=x=>typeof x==='string'&&/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\dZ$/.test(x)&&Number.isFinite(Date.parse(x));
const fail=s=>{throw Error('K1_INDEX_'+s)};
const hash=b=>'sha256:'+createHash('sha256').update(b).digest('hex');
const equal=(a,b)=>isDeepStrictEqual(a,b);
const observationDate=x=>typeof x==='string'&&/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d\.\d{3}Z$/.test(x)&&Number.isFinite(Date.parse(x));
const policy=Object.freeze({
 'k1-provenance.yml':{
  'K1 exact-tree deterministic build and tamper oracles':['K1 native receipt, build and negative tests','Validate source SBOM against official CycloneDX schema and reject invalid fixture','Bounded npm vulnerability check (not runtime or service coverage)','K1 receipt physical mutants','K1 build verifier physical mutants'],
  'K1 GitHub OIDC signed artifact and independent Sigstore verifier':['Generate trusted Sigstore-backed SLSA v1 provenance','Verify actual signed artifact + signer workflow + source SHA','Tampered subject and foreign source digest MUST be refused'],
  'Verify distributed signed runtime in separate runner':['Verify received archive, manifest and SBOM against exact Git tree','Verify received subject and trusted signer without signing authority']},
 'session-handoff.yml':{'Verify downloaded conversation package and execute local session':['Download exact artifact bytes and check independent metadata','Received package exact Git bytes and native Node journey','Join actual received FIELD and signed K1 from the same source ref','Received reconvergence, diary revocation and physical falsifiers']},
 'product-delivery.yml':{'delivery-oracles':['Product delivery native AND gate','Product delivery physical source falsification']},
 'ci.yml':{'test':['Full target-native test suite','Original physical mutation campaign','K3 release candidate physical source falsifiers','K1b physical release verifier falsifiers','Architecture complete source census, named objects and dependency DAG'], 'Roadmap alignment governance':['Native comparator and physical counterexamples','Verify committed roadmap reconciliation against actual PR base'],'M2 official SDK v2 interoperability':['M2 official SDK v2 client interoperability (synthetic token, loopback only)']}
});
const paths=Object.keys(policy).sort();
const artifactName=(path,head)=>path==='k1-provenance.yml'?'k1-source-runtime-bundle':path==='session-handoff.yml'?'ikant-session-'+head:null;
const apiPath=s=>'repos/'+REPO+'/'+s;
const rows=(data,key)=>{if(!Array.isArray(data)||!data.length)fail('PAGINATION');const all=data.flatMap(p=>{if(!Array.isArray(p?.[key]))fail('PAGINATION');return p[key]});if(!Number.isSafeInteger(data[0].total_count)||data.some(p=>p.total_count!==data[0].total_count)||all.length!==data[0].total_count)fail('PAGINATION');return all};
function unique(xs,key){if(new Set(xs.map(key)).size!==xs.length)fail('DUPLICATE');return xs}
function pick(xs,name,key){const a=xs.filter(x=>x[key]===name);return a.length===1?a[0]:null}
function apiRun(r,head){return id(r.id)&&id(r.workflow_id)&&id(r.run_attempt)&&r.head_sha===head&&r.head_branch==='main'&&r.event==='push'&&r.repository?.full_name===REPO&&r.repository?.id===RID&&r.head_repository?.full_name===REPO&&r.head_repository?.id===RID&&date(r.updated_at)}
function success(x){return x?.status==='completed'&&x.conclusion==='success'}
function jobProjection(j){return {id:j.id,name:j.name,status:j.status,conclusion:j.conclusion??null,steps:(j.steps??[]).map(s=>({name:s.name,status:s.status,conclusion:s.conclusion??null}))}}
function artifactProjection(a,r,name,head,now){
 if(!id(a.id)||a.name!==name||!digest(a.digest)||a.workflow_run?.id!==r.id||a.workflow_run?.repository_id!==RID||a.workflow_run?.head_repository_id!==RID||a.workflow_run?.head_branch!=='main'||a.workflow_run?.head_sha!==head||!date(a.expires_at)||typeof a.expired!=='boolean'||!id(a.size_in_bytes)||a.size_in_bytes>32_000_000)fail('ARTIFACT_IDENTITY');
 return {id:a.id,name:a.name,digest:a.digest,expires_at:a.expires_at,size_in_bytes:a.size_in_bytes,available:a.expired===false&&Date.parse(a.expires_at)>now,run_id:r.id,attempt_binding:'NOT_ATTESTED_BY_ARTIFACT_METADATA',head};
}
const external=()=>({authority:0,release:'NOT_AUTHORIZED',compliance:'NOT_ATTESTED',independent_acceptance:'BLOCKED_EXTERNAL',open:['legal-applicability-and-roles','license-producer-and-sbom-author','installed-runtime-and-transitive-dependencies','actual-service-configurations-and-data-processing','vulnerability-triage-and-support','independent-review-and-client-observation','administrative-protection-and-release-authority']});
// api is injectable ONLY for tests. The CLI has no offline path that promotes fixture data.
function collect({head,api,now=Date.now()}){
 if(!hex40(head)||!Number.isFinite(now))fail('PIN');
 const ref=()=>api(apiPath('git/ref/heads/main'));
 const first=ref();if(first.ref!==REF||first.object?.type!=='commit'||first.object.sha!==head)fail('MAIN_PIN');
 const c=api(apiPath('git/commits/'+head));if(c.sha!==head||!hex40(c.tree?.sha))fail('TREE_PIN');
 const query=apiPath('actions/runs?event=push&head_sha='+head+'&branch=main&per_page=100');
 const list=()=>unique(rows(api(query,true),'workflow_runs'),r=>r.id);
 const rs=list();if(rs.some(r=>!apiRun(r,head)))fail('RUN_IDENTITY');
 const relevant=rs.map(r=>({id:r.id,path:r.path,attempt:r.run_attempt,status:r.status,conclusion:r.conclusion??null,updated_at:r.updated_at})).sort((a,b)=>a.id-b.id);
 const gaps=[],runs=[];
 for(const path of paths){
  const match=rs.filter(r=>r.path==='.github/workflows/'+path);
  if(match.length!==1){gaps.push('RUN_CARDINALITY:'+path);continue}
  const r=match[0];if(!success(r))gaps.push('RUN_NOT_SUCCESS:'+path);
  const run=api(apiPath('actions/runs/'+r.id));if(!apiRun(run,head)||run.id!==r.id||run.path!==r.path||run.workflow_id!==r.workflow_id||run.run_attempt!==r.run_attempt||run.status!==r.status||run.conclusion!==r.conclusion||run.updated_at!==r.updated_at)fail('RUN_CHANGED');
  const jobs=unique(rows(api(apiPath('actions/runs/'+r.id+'/attempts/'+r.run_attempt+'/jobs?per_page=100'),true),'jobs'),j=>j.id);
  if(jobs.some(j=>!id(j.id)||j.head_sha!==head||j.run_id!==r.id||j.run_attempt!==r.run_attempt||typeof j.name!=='string'))fail('JOB_IDENTITY');
  for(const [name,steps] of Object.entries(policy[path])){
   const j=pick(jobs,name,'name');if(!success(j)){gaps.push('JOB_NOT_SUCCESS:'+path+':'+name);continue}
   for(const name of steps){if(!success(pick(j.steps??[],name,'name')))gaps.push('STEP_NOT_SUCCESS:'+path+':'+name)}
  }
  // Extra failed jobs cannot be hidden behind a green aggregate.
  if(jobs.some(j=>!success(j)&&!(j.status==='completed'&&j.conclusion==='skipped')))gaps.push('OTHER_JOB_NOT_SUCCESS:'+path);
  const name=artifactName(path,head);let artifact=null;
  if(name){const as=unique(rows(api(apiPath('actions/runs/'+r.id+'/artifacts?per_page=100'),true),'artifacts'),a=>a.id);const a=pick(as,name,'name');if(!a)gaps.push('ARTIFACT_CARDINALITY:'+path);else{artifact=artifactProjection(a,r,name,head,now);if(!artifact.available)gaps.push('ARTIFACT_UNAVAILABLE:'+path)}}
  runs.push({path,workflow_id:r.workflow_id,id:r.id,attempt:r.run_attempt,status:r.status,conclusion:r.conclusion??null,updated_at:r.updated_at,jobs:jobs.map(jobProjection).sort((a,b)=>a.id-b.id),artifact});
 }
 if(rs.some(r=>!paths.some(p=>r.path==='.github/workflows/'+p)))gaps.push('UNQUALIFIED_PUSH_WORKFLOW');
 const end=list().map(r=>({id:r.id,path:r.path,attempt:r.run_attempt,status:r.status,conclusion:r.conclusion??null,updated_at:r.updated_at})).sort((a,b)=>a.id-b.id);
 if(!equal(end,relevant))fail('RUN_SET_MOVED');
 const second=ref();if(second.ref!==REF||second.object?.type!=='commit'||second.object.sha!==head)fail('MAIN_MOVED');
 return {schema:'ikant-k1-evidence-index/1',source:{repository:REPO,ref:REF,head,tree:c.tree.sha},observed_at:new Date(now).toISOString(),scope:'GITHUB_HOST_REPORTED_METADATA_NOT_INDEPENDENT_ACCEPTANCE',status:gaps.length?'INCOMPLETE':'PASS_SCOPED_HOST_READBACK',runs,gaps,artifact_bytes:'NOT_RUN',external:external()};
}
// Live replay, not an unsigned receipt trust oracle. Recomputed status, not claimed status.
function verifyIndex(receipt,fresh){const {observed_at:a,...x}=receipt??{}, {observed_at:b,...y}=fresh;if(!observationDate(a)||!observationDate(b)||Date.parse(a)>Date.parse(b)||!equal(x,y))fail('REPLAY_MISMATCH');if(fresh.status!=='PASS_SCOPED_HOST_READBACK')fail('REPLAY_INCOMPLETE');return true}
const gh=(args,options={})=>execFileSync('gh',args,{cwd:ROOT,maxBuffer:32_000_000,timeout:120_000,env:{...process.env,GH_HOST:'github.com'},...options});
function liveApi(path,paginated=false){return JSON.parse(gh(['api','--hostname','github.com','--method','GET',path,...(paginated?['--paginate','--slurp']:[])],{encoding:'utf8'}))}
const names=['ikant-edu-runtime.tar.gz','ikant-edu-sbom.cdx.json','ikant-edu-release-manifest.json','ikant-edu-build-evidence.json'];
function checkArchive(bytes,expected){if(!digest(expected)||hash(bytes)!==expected)fail('ARCHIVE_DIGEST');return true}
// Local byte pair verification remains distinct from GitHub or signature authority.
function assertCheckout(head,tree){
 const git=(...args)=>execFileSync('git',args,{cwd:ROOT,encoding:'utf8'}).trim();
 if(!hex40(head)||!hex40(tree)||git('rev-parse','HEAD')!==head||git('rev-parse','HEAD^{tree}')!==tree||git('status','--porcelain','--untracked-files=no'))fail('CHECKOUT_PIN');
}
function verifyArchivePair({directory,head,tree,k1Digest,fieldDigest}){
 assertCheckout(head,tree);
 const d=resolve(directory),kd=join(d,'k1'),fd=join(d,'field');
 for(const [name,expected] of [['K1.zip',k1Digest],['FIELD.zip',fieldDigest]]){
  const file=join(d,name),info=statSync(file);if(!info.isFile()||info.size>32_000_000)fail('ARCHIVE_BOUNDS');checkArchive(readFileSync(file),expected);
 }
 mkdirSync(kd,{mode:0o700});
 // Exact allowlist before extracting; never execute files received from an artifact.
 const listed=execFileSync('unzip',['-Z1',join(d,'K1.zip')],{encoding:'utf8',maxBuffer:65536,timeout:10000}).trim().split('\n').sort();
 if(!equal(listed,[...names].sort()))fail('K1_ZIP_SURFACE');
 for(const n of names)writeFileSync(join(kd,n),execFileSync('unzip',['-p',join(d,'K1.zip'),n],{maxBuffer:32_000_000,timeout:10000}),{flag:'wx',mode:0o600});
 const output=(cmd,args)=>execFileSync(cmd,args,{cwd:ROOT,encoding:'utf8',maxBuffer:2_000_000,timeout:120_000});
 const nativeField=output('python3',['-I','-B','scripts/verify-session-handoff.py',join(d,'FIELD.zip'),head,fieldDigest.slice(7),fd]);
 const nativeK1=output(process.execPath,['scripts/k1-verify-build.mjs','--out='+kd,'--expected-head='+head,'--expected-tree='+tree,'--field-lock='+join(fd,'source-lock.json')]);
 return {scope:'LOCAL_NATIVE_PAIR_NOT_SIGNATURE',native_field_receipt:JSON.parse(nativeField),native_k1_receipt:JSON.parse(nativeK1)};
}
// Explicit capture: no implicit release. Reuse trusted target-native verification owners.
function capture(receipt,destination){
 if(receipt.status!=='PASS_SCOPED_HOST_READBACK')fail('CAPTURE_INCOMPLETE');
 const {head,tree}=receipt.source;assertCheckout(head,tree);
 const dest=resolve(destination);if(existsSync(dest))fail('DEST_EXISTS');
 const d=mkdtempSync(join(dirname(dest),'.k1-evidence-'));
 try{
  const k=receipt.runs.find(x=>x.path==='k1-provenance.yml').artifact,f=receipt.runs.find(x=>x.path==='session-handoff.yml').artifact;
  for(const [a,file] of [[k,'K1.zip'],[f,'FIELD.zip']]){const bytes=gh(['api','--hostname','github.com','--method','GET',apiPath('actions/artifacts/'+a.id+'/zip')]);if(bytes.length!==a.size_in_bytes)fail('ARCHIVE_SIZE');checkArchive(bytes,a.digest);writeFileSync(join(d,file),bytes,{flag:'wx',mode:0o600})}
  const native=verifyArchivePair({directory:d,head,tree,k1Digest:k.digest,fieldDigest:f.digest});
  const subject=join(d,'k1',names[0]),constraints=['--repo',REPO,'--source-digest',head,'--source-ref',REF,'--signer-workflow',REPO+'/.github/workflows/k1-provenance.yml','--predicate-type','https://slsa.dev/provenance/v1','--deny-self-hosted-runners'];
  // Online verifies current repo identity. Retain the standard signed bundle and
  // verify it separately, using the verifier's own trusted root (not one in the ZIP).
  gh(['attestation','verify',subject,...constraints]);
  gh(['attestation','download',subject,'--repo',REPO,'--predicate-type','https://slsa.dev/provenance/v1','--hostname','github.com'],{cwd:d});
  const raw=join(d,hash(readFileSync(subject))+'.jsonl'),bundle=join(d,'attestation.jsonl');
  if(!existsSync(raw)||!statSync(raw).isFile()||statSync(raw).size>32_000_000)fail('ATTESTATION_BUNDLE');
  renameSync(raw,bundle);gh(['attestation','verify',subject,...constraints,'--bundle',bundle]);
  // Re-observe after capture, no stale snapshot promotion. No raw provider or token-bearing logs.
  verifyIndex(receipt,collect({head,api:liveApi}));
  rmSync(join(d,'field'),{recursive:true,force:true});rmSync(join(d,'k1'),{recursive:true,force:true});
  const readback={schema:'ikant-k1-capture/1',source:receipt.source,archive_digests:{K1:k.digest,FIELD:f.digest},native_field:'EXIT_0',native_k1:'EXIT_0',signature:'GH_ONLINE_AND_RETAINED_BUNDLE_EXIT_0',attestation_bundle_sha256:hash(readFileSync(bundle)),native,authority:0,compliance:'NOT_ATTESTED'};
  writeFileSync(join(d,'index.json'),JSON.stringify(receipt,null,2)+'\n',{flag:'wx',mode:0o600});writeFileSync(join(d,'capture.json'),JSON.stringify(readback,null,2)+'\n',{flag:'wx',mode:0o600});
  const sums=['K1.zip','FIELD.zip','index.json','capture.json','attestation.jsonl'].map(n=>hash(readFileSync(join(d,n))).slice(7)+'  '+n).join('\n')+'\n';
  writeFileSync(join(d,'SHA256SUMS'),sums,{flag:'wx',mode:0o600});
  // Atomic exclusive reservation; existing destination is never replaced.
  mkdirSync(dest,{mode:0o700});
  try{renameSync(d,join(dest,'evidence'))}catch(e){rmdirSync(dest);throw e}return readback;
 }finally{rmSync(d,{recursive:true,force:true})}
}
// Periodic observations never sign a replacement or imply notification receipt.
function monitorAlerts(receipt,now=Date.now()){
 const alerts=[];
 if(!Number.isFinite(now)||receipt?.schema!=='ikant-k1-evidence-index/1'||receipt.status!=='PASS_SCOPED_HOST_READBACK')alerts.push('CURRENT_PUSH_EVIDENCE_INCOMPLETE');
 for(const path of ['k1-provenance.yml','session-handoff.yml']){
  const a=receipt?.runs?.find(r=>r.path===path)?.artifact;
  if(!a?.available||!Number.isFinite(Date.parse(a.expires_at))||Date.parse(a.expires_at)<=now)alerts.push('EVIDENCE_UNAVAILABLE:'+path);
  else if(Date.parse(a.expires_at)-now<=7*86400000)alerts.push('EVIDENCE_EXPIRING_7D:'+path);
 }
 return alerts;
}

function main(args){
 try{
  if(args.some(a=>a!=='--monitor'&&!/^--(?:head|verify|capture)=.+$/.test(a))||new Set(args.map(a=>a.split('=')[0])).size!==args.length)fail('ARGUMENTS');
  const get=k=>args.find(a=>a.startsWith('--'+k+'='))?.slice(k.length+3);
  const head=get('head'),receipt=collect({head,api:liveApi});
  if(get('verify'))verifyIndex(JSON.parse(readFileSync(get('verify'),'utf8')),receipt);
  if(args.includes('--monitor')){
   if(!get('capture')||get('verify'))fail('MONITOR_ARGUMENTS');
   const alerts=monitorAlerts(receipt);let custody='NOT_CAPTURED';
   if(receipt.status==='PASS_SCOPED_HOST_READBACK'){
    try{capture(receipt,get('capture'));custody='CAPTURED_AND_VERIFIED';}catch{alerts.push('CUSTODY_FAILED');}
   }
   if(custody!=='CAPTURED_AND_VERIFIED'&&!alerts.includes('CUSTODY_FAILED'))alerts.push('CUSTODY_UNAVAILABLE');
   console.log(JSON.stringify({schema:'ikant-living-sbom-monitor/1',source:receipt.source,observed_at:new Date().toISOString(),status:alerts.length?'ALERT':'PASS_SCOPED_HOST_CAPTURE',alerts,gaps:receipt.gaps,expiry:receipt.runs.filter(r=>r.artifact).map(r=>({path:r.path,expires_at:r.artifact.expires_at,available:r.artifact.available})),action:alerts.length?'Inspect named push gates and custody before expiry; rerun authorized native qualification, never sign a replacement here.':'Retain independently verified originals in authorized durable custody.',custody,external:external()},null,2));
   if(alerts.length)process.exitCode=2;return;
  }
  if(get('capture'))capture(receipt,get('capture'));
  console.log(JSON.stringify(receipt,null,2));if(receipt.status!=='PASS_SCOPED_HOST_READBACK')process.exitCode=2;
 }catch(e){const code=/^K1_INDEX_[A-Z0-9_]+$/.test(String(e.message))?e.message:'K1_INDEX_EXTERNAL_OR_NATIVE_FAILURE';console.error(code);if(args.includes('--monitor'))console.log(JSON.stringify({schema:'ikant-living-sbom-monitor/1',status:'UNKNOWN',alerts:[code],custody:'NOT_CAPTURED',external:external()},null,2));process.exitCode=1;}
}

return {collect,verifyIndex,checkArchive,verifyArchivePair,monitorAlerts,main};
})();
export const {collect:collectEvidenceIndex,verifyIndex:verifyEvidenceIndex,checkArchive:checkEvidenceArchive,verifyArchivePair,monitorAlerts:livingMonitorAlerts}=evidenceIndex;
if(process.argv[1]===fileURLToPath(import.meta.url)){
 if(process.argv[2]==='--living-sbom')livingMain(process.argv.slice(3));
 else if(process.argv[2]==='--evidence-index')evidenceIndex.main(process.argv.slice(3));
 else try{console.log(JSON.stringify(verifyRelease()));}catch(e){console.error(String(e.message));process.exitCode=1;}
}
