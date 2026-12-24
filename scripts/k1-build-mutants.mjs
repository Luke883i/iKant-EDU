#!/usr/bin/env node
// Physically mutate independent verifier in the repo's untracked scripts area.
import {readFileSync,writeFileSync,unlinkSync,mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {resolve,dirname,join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {spawnSync,execFileSync} from 'node:child_process';
import {forgeOmittedTrackedSource,forgeCompositionClaim,forgeSbomClaim} from './k1-omission-falsifier.mjs';
import {buildFromGit} from './build-session-handoff.mjs';
const root=resolve(dirname(fileURLToPath(import.meta.url)),'..');
const source=readFileSync(join(root,'scripts/k1-verify-build.mjs'),'utf8');
const head=execFileSync('git',['rev-parse','HEAD'],{cwd:root,encoding:'utf8'}).trim();
const tree=execFileSync('git',['rev-parse','HEAD^{tree}'],{cwd:root,encoding:'utf8'}).trim();
const dir=mkdtempSync(join(tmpdir(),'ikant-k1b-falsify-'));
const artifact=file=>join(dir,file);
const build=spawnSync(process.execPath,['scripts/k1-build.mjs','--out='+dir,'--expected-head='+head,'--expected-tree='+tree],{cwd:root,encoding:'utf8',timeout:40000});
if(build.status!==0){console.error('K1B_BROKEN_BUILDER_PREIMAGE '+build.stderr);process.exit(1);}
const verification=['--out='+dir,'--expected-head='+head,'--expected-tree='+tree];
function verify(path,extra=[]){return spawnSync(process.execPath,[path,...verification,...extra],{cwd:root,encoding:'utf8',timeout:20000});}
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
 const saved=new Map(['ikant-edu-runtime.tar.gz','ikant-edu-release-manifest.json','ikant-edu-build-evidence.json','ikant-edu-sbom.cdx.json'].map(name=>[name,readFileSync(artifact(name))]));
 const restore=()=>{for(const [name,bytes] of saved)writeFileSync(artifact(name),bytes);};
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
 }finally{try{unlinkSync(omissionTmp);}catch{}restore();}
 // New composition claims are inside the same signed subject; recompute all
 // unsigned digests, then demonstrate the independent semantic check matters.
 for(const [name,anchor,prepare,diagnostic] of [
  ['sbom_exact_claim_guard_off',"if(!isDeepStrictEqual(bom,expectedBom))err('SBOM_EXACT_CLAIM');",()=>{forgeSbomClaim(dir);return [];},'SBOM_EXACT_CLAIM'],
  ['composition_guard_off',"if(!isDeepStrictEqual(actual,expected))err('COMPOSITION_EXACT_CLAIM');",()=>{forgeCompositionClaim(dir);return [];},'COMPOSITION_EXACT_CLAIM'],
  ['received_field_lock_guard_off',"if(receivedFieldLock!==undefined&&receivedFieldLock!==null&&!lockBytes.equals(readFileSync(resolve(receivedFieldLock))))err('COMPOSITION_RECEIVED_FIELD_LOCK');",()=>{
   const path=join(dir,'received-lock.json'),bytes=buildFromGit({directory:root,fieldHost:true}).payload.get('source-lock.json');writeFileSync(path,Buffer.concat([bytes,Buffer.from(' ')]));return ['--field-lock='+path];},'COMPOSITION_RECEIVED_FIELD_LOCK']
 ]){
  const tmp=join(root,'scripts','.k1-verify-lesion-'+process.pid+'-'+name+'.mjs');
  try{
   const green=verify('scripts/k1-verify-build.mjs');if(green.status!==0)throw Error('K1B_GREEN_PREIMAGE_REFUTED_'+green.stderr);
   if(source.split(anchor).length!==2){results.push({name,status:'INVALID_ANCHOR'});continue;}
   const extra=prepare();const red=verify('scripts/k1-verify-build.mjs',extra);
   if(red.status===0||!red.stderr.includes('K1_VERIFY_'+diagnostic)){results.push({name,status:'BROKEN_NEGATIVE_ORACLE',stderr:red.stderr});continue;}
   writeFileSync(tmp,source.replace(anchor,'if(false)err('+JSON.stringify(diagnostic)+');'));
   if(spawnSync(process.execPath,['--check',tmp],{cwd:root}).status!==0){results.push({name,status:'INVALID_MUTANT_SYNTAX'});continue;}
   const mutant=verify(tmp,extra);results.push({name,status:mutant.status===0?'KILLED':'SURVIVED',...(mutant.status!==0?{stderr:mutant.stderr}: {})});
  }finally{restore();try{unlinkSync(tmp);}catch{}}
 }
 const neutral=join(root,'scripts','.k1-verify-neutral-'+process.pid+'.mjs');
 try{writeFileSync(neutral,source+'\n// neutral composition test\n');if(verify(neutral).status!==0)throw Error('K1B_NEUTRAL_REFUTED');}
 finally{try{unlinkSync(neutral);}catch{}}
 if(verify('scripts/k1-verify-build.mjs').status!==0)throw Error('K1B_RESTORATION_REFUTED');
}finally{rmSync(dir,{recursive:true,force:true});}
const expected=[...lesions.map(x=>x[0]),'source_inventory_guard_off','sbom_exact_claim_guard_off','composition_guard_off','received_field_lock_guard_off'];
const killed=results.filter(x=>x.status==='KILLED').length;
const allKilled=results.length===expected.length &&
 results.every((x,i)=>x.name===expected[i]&&x.status==='KILLED');
console.log('K1B_PHYSICAL_RESULTS='+JSON.stringify({total:expected.length,killed,allKilled,results}));
if(!allKilled)process.exitCode=1;
