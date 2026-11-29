#!/usr/bin/env node
/** Physical negative source lesions against the independently named K3 test.
 * A successful baseline and a syntactically valid mutant with a failing named
 * test are required: neither a finite text mask nor a syntax error is a kill. */
import {mkdtempSync,cpSync,mkdirSync,readFileSync,writeFileSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join,resolve,dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
import {spawnSync} from 'node:child_process';
const root=resolve(dirname(fileURLToPath(import.meta.url)),'..');
const tests=['--test','test/k3-staging-preflight.test.mjs'];
const mutations=[
 {id:'READINESS_OPT_IN',path:'src/m2-loopback.mjs',
  anchor:"if(!readinessProbe||req.method!=='GET')",change:"if(req.method!=='GET')",expect:'K3 T01'},
 {id:'READINESS_LEAK',path:'src/m2-loopback.mjs',
  anchor:'send(200,{ready:true});return;',change:"send(200,{ready:true,principal:'leaked'});return;",expect:'K3 T01'},
 {id:'PRIVATE_TOOL_DISCOVERY',path:'src/m2-loopback.mjs',
  anchor:'tools:[M2_TOOL],ttlMs:0',change:'tools:[M2_TOOL,M2_TOOL],ttlMs:0',expect:'K3 T02'},
 {id:'REPLAY_SECOND_ANSWER',path:'src/server.mjs',
  anchor:'if(r.noWrite===true){',change:'if(false){',expect:'K3 T02'},
 {id:'ROLLBACK_TOKEN_MISMATCH',path:'scripts/k3-staging-preflight.mjs',
  anchor:"const foreign=await request(url,'server/discover',{},candidate.token('alice'));",
  change:"const foreign=await request(url,'server/discover',{},previous.token('alice'));",expect:'K3 T02'},
 {id:'FALSE_EXTERNAL_PASS',path:'contracts/k3-staging-preflight-dod.json',
  anchor:'"global_result": "BLOCKED_EXTERNAL_NOT_DEPLOYED"',
  change:'"global_result": "PASS_GLOBAL"',expect:'K3 S01'}
];
function run(cwd,args){return spawnSync(process.execPath,args,{cwd,encoding:'utf8',timeout:20000,maxBuffer:2_000_000});}
function fixture(){
 const dir=mkdtempSync(join(tmpdir(),'ikant-k3-physical-'));
 for(const folder of ['src','scripts','test','contracts','assets','docs'])cpSync(join(root,folder),join(dir,folder),{recursive:true});
 mkdirSync(join(dir,'.github','workflows'),{recursive:true});
 cpSync(join(root,'.github/workflows/ci.yml'),join(dir,'.github/workflows/ci.yml'));
 for(const f of ['ontology.json','package.json'])cpSync(join(root,f),join(dir,f));
 return dir;
}
const survivors=[];
for(const m of mutations){
 const dir=fixture();
 try{
  const positive=run(dir,tests);
  if(positive.status!==0||!positive.stdout.includes('# fail 0')){
   survivors.push({id:m.id,status:'BASELINE_RED'});continue;
  }
  const path=join(dir,m.path),source=readFileSync(path,'utf8');
  if(source.split(m.anchor).length!==2){survivors.push({id:m.id,status:'AMBIGUOUS_OR_MISSING_SOURCE_ANCHOR'});continue;}
  writeFileSync(path,source.replace(m.anchor,m.change));
  if(m.path.endsWith('.mjs')){
   const syntax=run(dir,['--check',m.path]);
   if(syntax.status!==0){survivors.push({id:m.id,status:'SYNTAX_INVALID_MUTANT'});continue;}
  }
  const negative=run(dir,tests),output=negative.stdout+'\n'+negative.stderr;
  const killed=negative.status!==0&&output.includes('not ok ')&&output.includes(m.expect)&&output.includes('# tests 6');
  if(!killed)survivors.push({id:m.id,status:negative.error?'RUN_ERROR':'SURVIVED_OR_WRONG_ORACLE'});
 }finally{rmSync(dir,{recursive:true,force:true});}
}
const result={schema:'ikant-k3-physical-falsification/1',mutants:mutations.length,killed:mutations.length-survivors.length,survivors};
console.log(JSON.stringify(result));
if(survivors.length)process.exitCode=1;
