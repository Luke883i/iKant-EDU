#!/usr/bin/env node
// Physically mutate independent verifier in the repo's untracked scripts area.
import {readFileSync,writeFileSync,unlinkSync,mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {resolve,dirname,join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {spawnSync,execFileSync} from 'node:child_process';
import {forgeOmittedTrackedSource} from './k1-omission-falsifier.mjs';
const root=resolve(dirname(fileURLToPath(import.meta.url)),'..');
const source=readFileSync(join(root,'scripts/k1-verify-build.mjs'),'utf8');
const head=execFileSync('git',['rev-parse','HEAD'],{cwd:root,encoding:'utf8'}).trim();
const tree=execFileSync('git',['rev-parse','HEAD^{tree}'],{cwd:root,encoding:'utf8'}).trim();
const dir=mkdtempSync(join(tmpdir(),'ikant-k1b-falsify-'));
const artifact=file=>join(dir,file);
const build=spawnSync(process.execPath,['scripts/k1-build.mjs','--out='+dir,'--expected-head='+head,'--expected-tree='+tree],{cwd:root,encoding:'utf8',timeout:40000});
if(build.status!==0){console.error('K1B_BROKEN_BUILDER_PREIMAGE '+build.stderr);process.exit(1);}
const verification=['--out='+dir,'--expected-head='+head,'--expected-tree='+tree];
function verify(path){return spawnSync(process.execPath,[path,...verification],{cwd:root,encoding:'utf8',timeout:20000});}
const lesions=[
 ['digest_guard_off',"if(sha(bytes)!==evidence.sha256)err('ARTIFACT_DIGEST');","if(false)err('ARTIFACT_DIGEST');",
  evidence=>{evidence.sha256='0'.repeat(64);},'ikant-edu-build-evidence.json','ARTIFACT_DIGEST'],
 ['sbom_sidecar_guard_off',"if(sha(sbomBytes)!==evidence.sbom_sha256||!sbomBytes.equals(readFileSync(join(dir,'ikant-edu-sbom.cdx.json'))))err('SBOM_TAMPER');",
  "if(false)err('SBOM_TAMPER');",null,'ikant-edu-sbom.cdx.json','SBOM_TAMPER'],
 ['manifest_sidecar_guard_off',"if(sha(manifestBytes)!==evidence.manifest_sha256||!manifestBytes.equals(readFileSync(join(dir,'ikant-edu-release-manifest.json'))))err('MANIFEST_TAMPER');",
  "if(false)err('MANIFEST_TAMPER');",null,'ikant-edu-release-manifest.json','MANIFEST_TAMPER'],
 ['evidence_head_guard_off',"evidence.source?.head!==expectedHead",'false',
  evidence=>{evidence.source.head='0'.repeat(40);},'ikant-edu-build-evidence.json','EVIDENCE_DRIFT']
];
const results=[];
try{
 const baseline=verify('scripts/k1-verify-build.mjs');
 if(baseline.status!==0)throw new Error('K1B_GREEN_PREIMAGE_REFUTED_'+baseline.stderr);
 for(let i=0;i<lesions.length;i++){
  const [name,anchor,replacement,editJson,path,expected]=lesions[i];
  const full=artifact(path),old=readFileSync(full),tmp=join(root,'scripts','.k1-verify-lesion-'+process.pid+'-'+i+'.mjs');
  try{
   if(source.split(anchor).length!==2){results.push({name,status:'INVALID_ANCHOR'});continue;}
   if(editJson){const obj=JSON.parse(old.toString('utf8'));editJson(obj);writeFileSync(full,JSON.stringify(obj,null,2)+'\n');}
   else writeFileSync(full,Buffer.concat([old,Buffer.from(' ')]));
   const pre=verify('scripts/k1-verify-build.mjs');
   if(pre.status===0||!pre.stderr.includes('K1_VERIFY_'+expected)){results.push({name,status:'BROKEN_NEGATIVE_ORACLE',stderr:pre.stderr.slice(0,200)});continue;}
   writeFileSync(tmp,source.replace(anchor,replacement));
   const syntax=spawnSync(process.execPath,['--check',tmp],{cwd:root});
   if(syntax.status!==0){results.push({name,status:'INVALID_MUTANT_SYNTAX'});continue;}
   const after=verify('scripts/'+tmp.split('/').at(-1));
   results.push({name,status:after.status===0?'KILLED':'SURVIVED',...(after.status!==0?{stderr:after.stderr.slice(0,200)}:{})});
  }finally{writeFileSync(full,old);try{unlinkSync(tmp);}catch{}}
 }

 // Physical verifier mutation: removal of complete-Git-tree guard must admit a
 // re-packed but incomplete source archive whose unsigned hashes all reconcile.
 const omissionName='source_inventory_guard_off';
 const omissionAnchor="if(sourcePaths.length!==files.length||sourcePaths.some((path,index)=>path!==files[index].path))err('SOURCE_INVENTORY_MISMATCH');";
 const omissionTmp=join(root,'scripts','.k1-verify-lesion-'+process.pid+'-inventory.mjs');
 try{
  if(source.split(omissionAnchor).length!==2){
   results.push({name:omissionName,status:'INVALID_ANCHOR'});
  }else{
   forgeOmittedTrackedSource(dir);
   const before=verify('scripts/k1-verify-build.mjs');
   if(before.status===0||!before.stderr.includes('K1_VERIFY_SOURCE_INVENTORY_MISMATCH')){
    results.push({name:omissionName,status:'BROKEN_NEGATIVE_ORACLE',stderr:before.stderr.slice(0,220)});
   }else{
    writeFileSync(omissionTmp,source.replace(omissionAnchor,"if(false)err('SOURCE_INVENTORY_MISMATCH');"));
    const syntax=spawnSync(process.execPath,['--check',omissionTmp],{cwd:root});
    if(syntax.status!==0){
     results.push({name:omissionName,status:'INVALID_MUTANT_SYNTAX'});
    }else{
     const after=verify('scripts/'+omissionTmp.split('/').at(-1));
     results.push({name:omissionName,status:after.status===0?'KILLED':'SURVIVED',
      ...(after.status!==0?{exit:after.status,stderr:after.stderr.slice(0,220)}:{})});
    }
   }
  }
 }finally{try{unlinkSync(omissionTmp);}catch{}}
}finally{rmSync(dir,{recursive:true,force:true});}
const expected=[...lesions.map(x=>x[0]),'source_inventory_guard_off'];
const killed=results.filter(x=>x.status==='KILLED').length;
const allKilled=results.length===expected.length &&
 results.every((x,i)=>x.name===expected[i]&&x.status==='KILLED');
console.log('K1B_PHYSICAL_RESULTS='+JSON.stringify({total:expected.length,killed,allKilled,results}));
if(!allKilled)process.exitCode=1;
