#!/usr/bin/env node
/** Physical source falsification: valid Git commit per mutant, real K1 build,
 * extracted Node runtime and independent named native oracle. No string masks. */
import {mkdtempSync,cpSync,readFileSync,writeFileSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join,resolve,dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
import {spawnSync} from 'node:child_process';
const root=resolve(dirname(fileURLToPath(import.meta.url)),'..');
const native=['--test','test/k3-release-candidate.test.mjs'];
const mutants=[
 {id:'SOURCE_HEAD_PIN_REMOVED',path:'src/k3-release-candidate.mjs',
  anchor:'manifest.source?.head!==expectedHead',change:'false',expect:'K3R T02'},
 {id:'SELF_SIGNED_MANIFEST_ACCEPTED',path:'src/k3-release-candidate.mjs',
  anchor:"manifest.signature!=='NOT_ATTESTED_BY_BUILDER'",change:'false',expect:'K3R T02'},
 {id:'SOURCE_BYTE_HASH_SKIPPED',path:'src/k3-release-candidate.mjs',
  anchor:'sha256(readFileSync(at))!==f.sha256',change:'false',expect:'K3R T02'},
 {id:'PUBLIC_BIND_ACCEPTED',path:'src/k3-release-candidate.mjs',
  anchor:"config.host!=='127.0.0.1'",change:'false',expect:'K3R T03'},
 {id:'UNDECLARED_CONFIG_ADMITTED',path:'src/k3-release-candidate.mjs',
  anchor:'!exactKeys(config,configKeys)',change:'false',expect:'K3R T03'},
 {id:'TOKEN_VERIFIER_BYPASSED',path:'src/k3-release-candidate.mjs',
  anchor:'verifyAccessToken:verifier,',change:"verifyAccessToken:()=>({principal:'bypass',scopes:['ikant:turn']}),",expect:'K3R T04'},
 {id:'PRIVATE_TOOL_NOT_REFUSED',path:'src/m2-loopback.mjs',
  anchor:"if(body.params.name!=='ikant_turn')",change:'if(false)',expect:'K3R T04'},
 {id:'EPHEMERAL_RESTART_FALSIFIED',path:'src/k3-release-candidate.mjs',
  anchor:"recovery:'EPHEMERAL'",change:"recovery:'DURABLE'",expect:'K3R T04'},
 {id:'SECRET_PRINTED_ON_FAILURE',path:'src/k3-release-candidate.mjs',
  anchor:"console.error('K3_RELEASE_STARTUP_DENIED')",change:"console.error('K3_RELEASE_STARTUP_DENIED TOP_SECRET')",expect:'K3R T05'},
 {id:'CANONICAL_EXTERNAL_PROMOTED',path:'contracts/k3-release-candidate-dod.json',
  anchor:'"global_k3": "NOT_DEPLOYED"',change:'"global_k3": "DEPLOYED"',expect:'K3R S01'},
 {id:'VOTING_CI_REMOVED',path:'.github/workflows/ci.yml',
  anchor:'run: node scripts/k3-release-mutants.mjs',change:'run: echo NOT_EXECUTED',expect:'K3R S01'}
];
const run=(cwd,command,args,timeout=40000)=>spawnSync(command,args,{cwd,encoding:'utf8',timeout,maxBuffer:3_000_000});
function fixture(){
 const dir=mkdtempSync(join(tmpdir(),'ikant-k3-release-mutant-'));
 for(const path of ['src','scripts','test','contracts','docs','project','assets','.github','checks'])
  cpSync(join(root,path),join(dir,path),{recursive:true});
 for(const path of ['README.md','ontology.json','package.json','package-lock.json'])cpSync(join(root,path),join(dir,path));
 const git=(...args)=>{const r=run(dir,'git',args,12000);if(r.status!==0)throw Error('GIT_FIXTURE:'+r.stderr);};
 git('init','-q');git('config','user.email','fixture@invalid.example');git('config','user.name','Physical Counterexample');
 git('add','-A');git('commit','-qm','clean baseline');
 return {dir,git};
}
const survivors=[];
for(const mutant of mutants){
 const {dir,git}=fixture();
 try{
  const positive=run(dir,process.execPath,native);
  if(positive.status!==0||!positive.stdout.includes('# fail 0')||!positive.stdout.includes('# tests 7')){
   survivors.push({id:mutant.id,status:'BASELINE_NOT_GREEN',detail:(positive.stdout+positive.stderr).slice(-700)});continue;
  }
  const p=join(dir,mutant.path),source=readFileSync(p,'utf8');
  if(source.split(mutant.anchor).length!==2){survivors.push({id:mutant.id,status:'INVALID_MUTANT_AMBIGUOUS_ANCHOR'});continue;}
  writeFileSync(p,source.replace(mutant.anchor,mutant.change));
  if(mutant.path.endsWith('.mjs')&&run(dir,process.execPath,['--check',mutant.path]).status!==0){
   survivors.push({id:mutant.id,status:'MUTANT_SYNTAX_INVALID'});continue;
  }
  // K1 build reads tracked tree; every mutation is committed physically, not
  // an uncommitted dirty source that fails K1 before testing the wrong behavior.
  git('add','-A');git('commit','-qm','mutant: '+mutant.id);
  const negative=run(dir,process.execPath,native);
  const out=negative.stdout+'\n'+negative.stderr;
  if(negative.status===0||!out.includes('not ok ')||!out.includes(mutant.expect)||
    !out.includes('# tests 7'))survivors.push({id:mutant.id,status:'SURVIVED_OR_WRONG_ORACLE',
      detail:out.slice(-850)});
 }catch(e){survivors.push({id:mutant.id,status:'FIXTURE_ERROR',detail:String(e).slice(0,250)});}
 finally{rmSync(dir,{recursive:true,force:true});}
}
const result={schema:'ikant-k3-release-physical-mutations/1',total:mutants.length,
 killed:mutants.length-survivors.length,survivors};
console.log(JSON.stringify(result,null,2));
if(survivors.length)process.exitCode=1;
