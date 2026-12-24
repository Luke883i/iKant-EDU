#!/usr/bin/env node
// K1b deterministic, tracked-source runtime bundle: no compiled binary, no signer.
// Signature and trusted-build identity belong to GitHub Actions/Sigstore, NOT this script.
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {readFileSync,writeFileSync,mkdtempSync,mkdirSync,rmSync,copyFileSync,lstatSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {resolve,dirname,join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {gzipSync} from 'node:zlib';
import {buildFromGit} from './build-session-handoff.mjs';
const root=resolve(dirname(fileURLToPath(import.meta.url)),'..');
const sha=b=>createHash('sha256').update(b).digest('hex');
const git=(args,options={})=>execFileSync('git',args,{cwd:root,maxBuffer:25_000_000,...options});
const arg=(k,defaultValue=null)=>process.argv.find(x=>x.startsWith('--'+k+'='))?.slice(k.length+3)??defaultValue;
const fail=msg=>{throw new Error('K1_BUILD_'+msg)};
const stringify=value=>JSON.stringify(value,null,2)+'\n';
const name='ikant-edu-runtime.tar.gz';
// Complement the bounded npm SBOM; no new signer or installed-system claim.
function joinedComposition(head,tree,files,pkg){
 const policyPath='contracts/k1-global-dod.json';
 const source=path=>git(['show',head+':'+path]);
 const policy=JSON.parse(source(policyPath)).composition_scope;
 if(policy?.schema!=='ikant-e2e-boundaries/1'||policy.authority!==0||policy.release!=='NOT_AUTHORIZED'||policy.compliance!=='NOT_ATTESTED'||policy.scope!=='DECLARED_SOURCE_BOUNDARIES_NOT_INSTALLATION'||!policy.boundaries.every(b=>b.observed==='NOT_ATTESTED'))fail('COMPOSITION_AUTHORITY');
 const field=buildFromGit({directory:root,fieldHost:true});
 if(field.head!==head||field.tree!==tree)fail('COMPOSITION_FIELD_PIN');
 const fieldPaths=[...field.payload.keys()].filter(p=>p!=='source-lock.json').sort();
 const k1=new Set(files),fieldSet=new Set(fieldPaths);
 const workflowPaths=git(['ls-tree','-r','--name-only','-z',head,'--','.github/workflows']).toString('utf8').split('\0').filter(Boolean).sort();
 const extra=[...new Set([...workflowPaths,...policy.materials,...policy.boundaries.flatMap(b=>b.owners)])].filter(p=>!k1.has(p)&&!fieldSet.has(p)).sort();
 const materials=extra.map(path=>{
  const bytes=source(path),at=git(['ls-tree',head,'--',path]).toString('utf8').trim();
  const m=/^100(?:644|755) blob ([a-f0-9]{40})\t(.+)$/.exec(at);
  if(!m||m[2]!==path||!lstatSync(join(root,path)).isFile()||!bytes.equals(readFileSync(join(root,path))))fail('COMPOSITION_MATERIAL_DRIFT');
  return {path,git_blob:m[1],sha256:sha(bytes)};
 });
 const actions=new Map();
 for(const path of workflowPaths)for(const [,ref] of source(path).toString('utf8').matchAll(/^\s*(?:-\s+)?uses:\s*([^\s#]+).*$/gm)){
  if(!/^[^@]+@[a-f0-9]{40}$/.test(ref))fail('COMPOSITION_ACTION_UNPINNED');
  actions.set(ref,(actions.get(ref)??0)+1);
 }
 return {schema:'ikant-k1-joined-composition/1',scope:'PINNED_SOURCE_DECLARATIONS_NOT_INSTALLED_SBOM',
  field:{profile:field.lock.handoff_host.profile,source_lock_sha256:sha(field.payload.get('source-lock.json')),
   source_files:fieldPaths.length,shared:fieldPaths.filter(p=>k1.has(p)).length,k1_only:files.filter(p=>!fieldSet.has(p)).length,field_only:fieldPaths.filter(p=>!k1.has(p)).length},
  materials,actions:{scope:'LITERAL_WORKFLOW_USES_NOT_TRANSITIVE',refs:[...actions].sort(([a],[b])=>a<b?-1:a>b?1:0).map(([ref,occurrences])=>({ref,occurrences}))},
  toolchain:{node_declared:source('.node-version').toString('utf8').trim(),node_engine:pkg.engines.node,actual:'NOT_ATTESTED_BY_BUILDER'},
  boundaries:policy.boundaries,external:policy.external,authority:0,release:'NOT_AUTHORIZED',compliance:'NOT_ATTESTED'};
}

export function buildRelease({outputDir=arg('out','dist'),expectedHead=arg('expected-head'),expectedTree=arg('expected-tree')}={}){
 const head=git(['rev-parse','HEAD'],{encoding:'utf8'}).trim();
 const tree=git(['rev-parse','HEAD^{tree}'],{encoding:'utf8'}).trim();
 if(expectedHead&&head!==expectedHead)fail('HEAD_DRIFT');
 if(expectedTree&&tree!==expectedTree)fail('TREE_DRIFT');
 if(!/^[0-9a-f]{40}$/.test(head)||!/^[0-9a-f]{40}$/.test(tree))fail('NOT_A_GIT_TREE');
 const files=git(['ls-tree','-r','--name-only','-z',head,'--','src','assets','project','ontology.json','package.json','package-lock.json','README.md','docs/COGNITIVE_RESPONSIBILITIES.md','docs/MCP_FIRST_DEVELOPER.md','docs/ROADMAP.md','contracts/documentation-reader-dod.json'])
  .toString('utf8').split('\0').filter(Boolean).sort();
 if(files.length<15||!files.includes('ontology.json')||!files.includes('package-lock.json')||!files.includes('src/core.mjs')||!['README.md','docs/COGNITIVE_RESPONSIBILITIES.md','docs/MCP_FIRST_DEVELOPER.md','docs/ROADMAP.md','contracts/documentation-reader-dod.json'].every(p=>files.includes(p)))fail('FILE_INVENTORY_INCOMPLETE');
 const stage=mkdtempSync(join(tmpdir(),'ikant-k1-build-'));
 try{
  const sourceInventory=[];
  for(const file of files){
   if((!/^(?:src|assets|project)\/[a-zA-Z0-9_./-]+$|^(?:ontology\.json|package\.json|package-lock\.json)$/.test(file)&&!['README.md','docs/COGNITIVE_RESPONSIBILITIES.md','docs/MCP_FIRST_DEVELOPER.md','docs/ROADMAP.md','contracts/documentation-reader-dod.json'].includes(file))||file.includes('..'))fail('PATH_UNSAFE');
   const from=join(root,file);
   if(!lstatSync(from).isFile())fail('SYMLINK_OR_SPECIAL_FILE');
   const buf=readFileSync(from),gitBytes=git(['show',head+':'+file]);
   if(!buf.equals(gitBytes))fail('DIRTY_SOURCE_'+file.replace(/[^a-zA-Z0-9_.-]/g,'_'));
   const target=join(stage,file);mkdirSync(dirname(target),{recursive:true});writeFileSync(target,buf,{mode:0o644});
   sourceInventory.push({path:file,sha256:sha(buf),size:buf.length});
  }
  const lock=JSON.parse(readFileSync(join(stage,'package-lock.json'),'utf8'));
  const pkg=JSON.parse(readFileSync(join(stage,'package.json'),'utf8'));
  // Bounded source contract: a new transitive dependency needs a deliberate
  // new SBOM generator and policy review, never silently omitted.
 const dependencyKeys=['dependencies','optionalDependencies','devDependencies','peerDependencies','bundledDependencies','bundleDependencies','workspaces'];
 const emptyDeclarations=obj=>obj&&typeof obj==='object'&&dependencyKeys.every(k=>obj[k]===undefined||((Array.isArray(obj[k])||obj[k]&&typeof obj[k]==='object')&&Object.keys(obj[k]).length===0));
 const rootLock=lock.packages?.[''];
 const zeroNpm=()=>rootLock?.name===pkg.name&&rootLock?.version===pkg.version&&emptyDeclarations(pkg)&&emptyDeclarations(rootLock)&&emptyDeclarations(lock)&&Object.keys(lock.packages).length===1;
  if(!zeroNpm()||lock.lockfileVersion!==3||lock.name!==pkg.name||lock.version!==pkg.version||
     Object.keys(lock.packages??{}).some(x=>x!=='')||
     Object.keys(pkg.dependencies??{}).length||Object.keys(pkg.optionalDependencies??{}).length)
    fail('LOCK_POLICY_DRIFT');
  const purl='pkg:npm/'+pkg.name+'@'+pkg.version;
  const builderBlob=git(['rev-parse',head+':scripts/k1-build.mjs']).toString('utf8').trim();
  const bom={$schema:'https://cyclonedx.org/schema/bom-1.6.schema.json',bomFormat:'CycloneDX',specVersion:'1.6',version:1,
   metadata:{lifecycles:[{phase:'build'}],tools:{components:[{type:'application',name:'ikant K1 source BOM builder',version:builderBlob}]},
    component:{type:'application','bom-ref':purl,name:pkg.name,version:pkg.version,purl,
     properties:[{name:'ikant:source:commit',value:head},{name:'ikant:source:tree',value:tree},
      {name:'ikant:source:inventory:sha256',value:sha(Buffer.from(stringify(sourceInventory)))},
      {name:'ikant:source:inventory:hash-scope',value:'ORDERED_MANIFEST_FILES_JSON_UTF8_LF_NOT_ARCHIVE'},
      {name:'ikant:license',value:'UNKNOWN'},{name:'ikant:legal-producer',value:'UNKNOWN'}]},
    properties:[{name:'ikant:scope',value:'TRACKED_SOURCE_NPM_ONLY_NOT_INSTALLED_SBOM'},
     {name:'ikant:producer-repository',value:'Luke883i/iKant-EDU'},
     {name:'ikant:author',value:'NOT_ATTESTED'},{name:'ikant:signature',value:'VERIFY_SIGNED_ARCHIVE_AND_EXTRACTED_BOM'},
     {name:'ikant:generation-timestamp',value:'EXTERNAL_RUN_RECEIPT_REQUIRED'},
     {name:'ikant:revision',value:head}]},
   components:[],dependencies:[{ref:purl,dependsOn:[]}]};
  const sbomBytes=Buffer.from(stringify(bom));
  mkdirSync(join(stage,'release'),{recursive:true});
  writeFileSync(join(stage,'release/sbom.cdx.json'),sbomBytes,{mode:0o644});
  const manifest={schema:'ikant-k1-runtime-source-manifest/1',source:{repository:'Luke883i/iKant-EDU',head,tree},
   artifact_kind:'DETERMINISTIC_TRACKED_SOURCE_RUNTIME_BUNDLE_NOT_DEPLOYED',
   npm_third_party_components:0,files:sourceInventory,
   sbom:{path:'release/sbom.cdx.json',sha256:sha(sbomBytes)},signature:'NOT_ATTESTED_BY_BUILDER',
   composition:joinedComposition(head,tree,files,pkg)};
  const manifestBytes=Buffer.from(stringify(manifest));
  writeFileSync(join(stage,'release/manifest.json'),manifestBytes,{mode:0o644});
  const tar=execFileSync('tar',['--format=ustar','--sort=name','--mtime=@0','--owner=0','--group=0',
    '--numeric-owner','--mode=u=rwX,go=rX','-cf','-','-C',stage,'.'],{maxBuffer:48_000_000});
  const gz=gzipSync(tar,{level:9,mtime:0});
  const out=resolve(root,outputDir);mkdirSync(out,{recursive:true});
  writeFileSync(join(out,name),gz);
  writeFileSync(join(out,'ikant-edu-sbom.cdx.json'),sbomBytes);
  writeFileSync(join(out,'ikant-edu-release-manifest.json'),manifestBytes);
  const evidence={schema:'ikant-k1-build-output/1',source:{head,tree},archive:name,
   sha256:sha(gz),sbom_sha256:sha(sbomBytes),manifest_sha256:sha(manifestBytes),
   signed_attestation:'MUST_BE_VERIFIED_SEPARATELY'};
  writeFileSync(join(out,'ikant-edu-build-evidence.json'),stringify(evidence));
  return {directory:out,...evidence};
 }finally{rmSync(stage,{recursive:true,force:true});}
}
if(process.argv[1]===fileURLToPath(import.meta.url)){
 try{console.log(JSON.stringify(buildRelease()));}catch(e){console.error(String(e.message));process.exitCode=1;}
}
