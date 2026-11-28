/** Physically changes separately copied source bytes, then reruns the native
 * owner oracle. Mutant red is scoped, not a ChatGPT/GitHub external witness. */
import {mkdtempSync,rmSync,cpSync,readFileSync,writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join,resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {execFileSync,spawnSync} from 'node:child_process';
const ROOT=resolve(fileURLToPath(new URL('..',import.meta.url)));
const CASES=[
 {id:'K2_APPLY_REMOVAL',file:'src/session-chat.mjs',
  before:"if(a.action==='APPLY_DELTA'){",after:"if(a.action==='APPLY_DELTA_DISABLED'){",
  test:'test/k2-session-handoff.test.mjs',pattern:'K2H 01'},
 {id:'K2_REVOKE_REMOVAL',file:'src/session-chat.mjs',
  before:"if(a.action==='REVOKE_FAMILY')return retractSourceFamily",after:"if(a.action==='REVOKE_FAMILY_DISABLED')return retractSourceFamily",
  test:'test/k2-session-handoff.test.mjs',pattern:'K2H 04'},
 {id:'ZIP_SETUP_DIGEST_BYPASS',file:'scripts/verify-session-handoff.py',
  before:'fail("SETUP_SOURCE_MISMATCH")',after:'pass # INVALID setup would be accepted',
  test:'test/session-handoff.test.mjs',pattern:'K2H SETUP'},
 {id:'PROMPT_INGRESS_ERASURE',file:'project/PROMPT.md',
  before:'K2 lane: use verified',after:'K2 lane: skip verified',
  test:'test/k2-handoff-contract.test.mjs',pattern:'K2H CONTRACT'},
 {id:'ROADMAP_FALSE_PASS',file:'contracts/canonical-roadmap.json',
  before:'"oracle": "test/k2-lineage.test.mjs",\n        "status": "PARENT_PASS_SCOPED"',after:'"oracle": "test/k2-lineage.test.mjs",\n        "status": "GLOBAL_ACCEPTED"',
  test:'test/k2-handoff-contract.test.mjs',pattern:'K2H CONTRACT'},
 {id:'UPLOAD_ORACLE_REMOVAL',file:'.github/workflows/session-handoff.yml',
  before:'node scripts/verify-handoff-upload.mjs',after:'node scripts/never-check-artifact.mjs',
  test:'test/k2-handoff-contract.test.mjs',pattern:'K2H CONTRACT'}
];
const git=(dir,...args)=>execFileSync('git',args,{cwd:dir,stdio:'ignore',timeout:15000});
function run(dir,c){return spawnSync(process.execPath,['--test','--test-name-pattern='+c.pattern,c.test],
 {cwd:dir,timeout:30000,encoding:'utf8'});}
const results=[];
for(const c of CASES){
 const temp=mkdtempSync(join(tmpdir(),'ikant-k2h-physical-'));const dir=join(temp,'repo');
 try{
  cpSync(ROOT,dir,{recursive:true,filter:p=>!p.split('/').includes('.git')&&!p.split('/').includes('node_modules')&&!p.split('/').includes('dist')});
  git(dir,'init','-q');git(dir,'config','user.email','mutant@example.invalid');git(dir,'config','user.name','Physical Mutant');git(dir,'add','-A');git(dir,'commit','-qm','isolated candidate snapshot');
  const baseline=run(dir,c);
  if(baseline.status!==0){results.push({id:c.id,status:'INVALID_BASELINE_ORACLE',code:baseline.status});continue;}
  const p=join(dir,c.file),contents=readFileSync(p,'utf8');
  if(contents.split(c.before).length!==2){results.push({id:c.id,status:'INVALID_SOURCE_ANCHOR'});continue;}
  writeFileSync(p,contents.replace(c.before,c.after));
  git(dir,'add','-A');git(dir,'commit','-qm','physical single-source mutation');
  const mutated=run(dir,c);
  results.push({id:c.id,status:mutated.status!==0&&!mutated.error?'KILLED':'SURVIVED',exit:mutated.status,
   expected_counterexample:c.before});
 }finally{rmSync(temp,{recursive:true,force:true})}
}
const killed=results.filter(x=>x.status==='KILLED').length;
console.log(JSON.stringify({schema:'ikant-k2h-physical-mutants/1',count:CASES.length,killed,
 survivors:results.filter(x=>x.status!=='KILLED'),results},null,2));
if(killed!==CASES.length)process.exitCode=1;
