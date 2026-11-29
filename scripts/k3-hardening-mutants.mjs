#!/usr/bin/env node
/** Finite physical source mutations; every mutant must be valid code, fail the
 * independently named native oracle, and start from a green fresh baseline. */
import {mkdtempSync,cpSync,mkdirSync,readFileSync,writeFileSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join,resolve,dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
import {spawnSync} from 'node:child_process';
const root=resolve(dirname(fileURLToPath(import.meta.url)),'..');
const native=['--test','test/k3-staging-hardening.test.mjs'];
const mutations=[
 {id:'DEPENDENCY_FAILURE_BYPASS',path:'src/m2-loopback.mjs',
  anchor:'if(!healthy||active>=maxInFlight){send(503,{ready:false});return;}',
  change:'if(false){send(503,{ready:false});return;}',expect:'K3H T01'},
 {id:'EXCEPTION_PROMOTED_TO_HEALTHY',path:'src/m2-loopback.mjs',
  anchor:'}catch{healthy=false;}',change:'}catch{healthy=true;}',expect:'K3H T01'},
 {id:'READINESS_FAILURE_LEAK',path:'src/m2-loopback.mjs',
  anchor:'send(503,{ready:false});return;',change:"send(503,{ready:false,principal:'leaked'});return;",expect:'K3H T01'},
 {id:'READINESS_CAPACITY_BYPASS',path:'src/m2-loopback.mjs',
  anchor:'if(!healthy||active>=maxInFlight)',change:'if(!healthy||false)',expect:'K3H T03'},
 {id:'FORGED_MERGE_HEAD',path:'contracts/canonical-roadmap.json',
  anchor:'"merge_commit": "b4b87d4e87689ca02db13aa73c847cd2f89089bc"',
  change:'"merge_commit": "ffffffffffffffffffffffffffffffffffffffff"',expect:'K3H S02'},
 {id:'STALE_MCP_VERSION',path:'docs/MCP_RENDER_GATES.md',
  anchor:"MCP_PROTOCOL_VERSION='2026-07-28'",change:"MCP_PROTOCOL_VERSION='2025-06-18'",expect:'K3H S02'},
 {id:'FALSE_RESTART_IDEMPOTENCE',path:'contracts/k3-staging-hardening-dod.json',
  anchor:'"restart_idempotency": "NOT_ATTESTED"',change:'"restart_idempotency": "PASS_GLOBAL"',expect:'K3H S01'},
 {id:'ERASE_HARDEN_CI',path:'.github/workflows/ci.yml',
  anchor:'run: node scripts/k3-hardening-mutants.mjs',change:'run: echo NOT_EXECUTED',expect:'K3H S02'},
 {id:'POSTMERGE_RUNTIME_FALSE_SUCCESS',path:'contracts/canonical-roadmap.json',
  anchor:'"runtime_witness": "PASS_SCOPED_GITHUB_CI"',
  change:'"runtime_witness": "NOT_ATTESTED_PENDING"',expect:'K3H S02'},
 {id:'FORGED_PR39_MERGE_SHA',path:'contracts/canonical-roadmap.json',
  anchor:'"merge_commit": "0a86f6ba4791450d3fc7c00f7e1d164cbd8671a8"',
  change:'"merge_commit": "ffffffffffffffffffffffffffffffffffffffff"',expect:'K3H S02'},
 {id:'FALSE_PRIVATE_REPO',path:'project/INSTALL_SESSION_CHAT.md',
  anchor:'Repository visibility is PUBLIC',change:'Repository visibility is PRIVATE',expect:'K3H S02'}
];
function run(cwd,args){return spawnSync(process.execPath,args,{cwd,encoding:'utf8',timeout:20000,maxBuffer:2_000_000});}
function fixture(){
 const dir=mkdtempSync(join(tmpdir(),'ikant-k3h-physical-'));
 for(const folder of ['src','scripts','test','contracts','docs','assets','project'])
  cpSync(join(root,folder),join(dir,folder),{recursive:true});
 mkdirSync(join(dir,'.github','workflows'),{recursive:true});
 cpSync(join(root,'.github/workflows/ci.yml'),join(dir,'.github/workflows/ci.yml'));
 for(const name of ['ontology.json','package.json'])cpSync(join(root,name),join(dir,name));
 return dir;
}
const survivors=[];
for(const m of mutations){
 const dir=fixture();
 try{
  const baseline=run(dir,native);
  if(baseline.status!==0||!baseline.stdout.includes('# fail 0')){
   survivors.push({id:m.id,status:'BASELINE_NOT_GREEN'});continue;
  }
  const path=join(dir,m.path),source=readFileSync(path,'utf8');
  if(source.split(m.anchor).length!==2){survivors.push({id:m.id,status:'AMBIGUOUS_ANCHOR'});continue;}
  writeFileSync(path,source.replace(m.anchor,m.change));
  if(m.path.endsWith('.mjs')&&run(dir,['--check',m.path]).status!==0){
   survivors.push({id:m.id,status:'SYNTAX_INVALID_MUTANT'});continue;
  }
  const negative=run(dir,native),out=negative.stdout+'\n'+negative.stderr;
  if(!(negative.status!==0&&out.includes('not ok ')&&out.includes(m.expect)&&out.includes('# tests 6')))
   survivors.push({id:m.id,status:negative.error?'RUN_ERROR':'SURVIVED_OR_WRONG_ORACLE'});
 }finally{rmSync(dir,{recursive:true,force:true});}
}
const result={schema:'ikant-k3-hardening-physical-falsification/1',mutants:mutations.length,
 killed:mutations.length-survivors.length,survivors};
console.log(JSON.stringify(result));
if(survivors.length)process.exitCode=1;
