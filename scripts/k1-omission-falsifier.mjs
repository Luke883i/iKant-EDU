#!/usr/bin/env node
// Adversarial test fixture: repackage an incomplete archive while recomputing every
// UNSIGNED digest. This deliberately does NOT fake any GitHub/Sigstore attestation.
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {readFileSync,writeFileSync,mkdtempSync,mkdirSync,unlinkSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {gunzipSync,gzipSync} from 'node:zlib';
const sha=bytes=>createHash('sha256').update(bytes).digest('hex');
const stringify=value=>JSON.stringify(value,null,2)+'\n';
function repack(directory,change){
 const scratch=mkdtempSync(join(tmpdir(),'ikant-k1-omission-'));
 try{
  const stage=join(scratch,'stage');mkdirSync(stage);
  const archive=join(directory,'ikant-edu-runtime.tar.gz');
  const rawTar=join(scratch,'original.tar');
  writeFileSync(rawTar,gunzipSync(readFileSync(archive)));
  execFileSync('tar',['-xf',rawTar,'-C',stage],{maxBuffer:48_000_000});
  const manifestPath=join(stage,'release/manifest.json');
  const manifest=JSON.parse(readFileSync(manifestPath,'utf8'));
  const bomPath=join(stage,'release/sbom.cdx.json'),bom=JSON.parse(readFileSync(bomPath,'utf8'));
  const detail=change(manifest,stage,bom);
  bom.metadata.component.properties.find(p=>p.name==='ikant:source:inventory:sha256').value=sha(Buffer.from(stringify(manifest.files)));
  const bomBytes=Buffer.from(stringify(bom));manifest.sbom.sha256=sha(bomBytes);
  writeFileSync(bomPath,bomBytes);writeFileSync(join(directory,'ikant-edu-sbom.cdx.json'),bomBytes);
  const manifestBytes=Buffer.from(stringify(manifest));
  writeFileSync(manifestPath,manifestBytes);
  writeFileSync(join(directory,'ikant-edu-release-manifest.json'),manifestBytes);
  const tar=execFileSync('tar',['--format=ustar','--sort=name','--mtime=@0',
   '--owner=0','--group=0','--numeric-owner','--mode=u=rwX,go=rX',
   '-cf','-','-C',stage,'.'],{maxBuffer:48_000_000});
  const forged=gzipSync(tar,{level:9,mtime:0});
  writeFileSync(archive,forged);
  const evidencePath=join(directory,'ikant-edu-build-evidence.json');
  const evidence=JSON.parse(readFileSync(evidencePath,'utf8'));
  evidence.sha256=sha(forged);
  evidence.manifest_sha256=sha(manifestBytes);
  evidence.sbom_sha256=sha(bomBytes);
  writeFileSync(evidencePath,stringify(evidence));
  return {...detail,archive_sha256:sha(forged)};
 }finally{rmSync(scratch,{recursive:true,force:true});}
}

export function forgeOmittedTrackedSource(directory,missing='src/faculties.mjs'){
 return repack(directory,(manifest,stage)=>{
  if(!manifest.files.some(file=>file.path===missing))throw new Error('K1_OMISSION_PREIMAGE_MISSING');
  manifest.files=manifest.files.filter(file=>file.path!==missing);unlinkSync(join(stage,missing));return {removed:missing};
 });
}
export function forgeCompositionClaim(directory){
 return repack(directory,manifest=>{
  if(manifest.composition?.authority!==0)throw new Error('K1_COMPOSITION_PREIMAGE_MISSING');
  manifest.composition.authority=1;manifest.composition.release='AUTHORIZED';return {forged:'authority-and-release'};
 });
}

export function forgeSbomClaim(directory){
 return repack(directory,(_manifest,_stage,bom)=>{
  bom.metadata.properties.find(p=>p.name==='ikant:author').value='VERIFIED';return {forged:'author'};
 });
}
