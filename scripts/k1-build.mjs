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
const root=resolve(dirname(fileURLToPath(import.meta.url)),'..');
const sha=b=>createHash('sha256').update(b).digest('hex');
const git=(args,options={})=>execFileSync('git',args,{cwd:root,maxBuffer:25_000_000,...options});
const arg=(k,defaultValue=null)=>process.argv.find(x=>x.startsWith('--'+k+'='))?.slice(k.length+3)??defaultValue;
const fail=msg=>{throw new Error('K1_BUILD_'+msg)};
const stringify=value=>JSON.stringify(value,null,2)+'\n';
const name='ikant-edu-runtime.tar.gz';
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
  const bom={bomFormat:'CycloneDX',specVersion:'1.6',version:1,
   metadata:{component:{type:'application','bom-ref':'pkg:npm/'+pkg.name+'@'+pkg.version,
     name:pkg.name,version:pkg.version,purl:'pkg:npm/'+pkg.name+'@'+pkg.version}},
   components:[],dependencies:[{ref:'pkg:npm/'+pkg.name+'@'+pkg.version,dependsOn:[]}]};
  const sbomBytes=Buffer.from(stringify(bom));
  mkdirSync(join(stage,'release'),{recursive:true});
  writeFileSync(join(stage,'release/sbom.cdx.json'),sbomBytes,{mode:0o644});
  const manifest={schema:'ikant-k1-runtime-source-manifest/1',source:{repository:'Luke883i/iKant-EDU',head,tree},
   artifact_kind:'DETERMINISTIC_TRACKED_SOURCE_RUNTIME_BUNDLE_NOT_DEPLOYED',
   npm_third_party_components:0,files:sourceInventory,
   sbom:{path:'release/sbom.cdx.json',sha256:sha(sbomBytes)},signature:'NOT_ATTESTED_BY_BUILDER'};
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
