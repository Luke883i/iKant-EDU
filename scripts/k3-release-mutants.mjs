#!/usr/bin/env node
/** The K3 owner retains its independent physical mutation table. */
import {fileURLToPath} from 'node:url';
import {resolve,dirname} from 'node:path';
import {Worker,isMainThread,parentPort,workerData} from 'node:worker_threads';
import {runNativePhysicalMutants} from './physical-counterexample-laboratory.mjs';
const root=resolve(dirname(fileURLToPath(import.meta.url)),'..');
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

const run=(selected,observe)=>runNativePhysicalMutants({root,mutations:selected,observe,
 oracleTest:'test/k3-release-candidate.test.mjs',
 folders:['src','scripts','test','contracts','docs','project','assets','.github','checks'],
 // K1 joined composition also verifies these tracked build materials.
 files:['README.md','ontology.json','package.json','package-lock.json','.node-version','render.yaml'],
 tempPrefix:'ikant-k3-release-mutant-',expectedTests:7,gitFixture:true,
 timeoutMs:40000,maxBuffer:3000000});
// Keep the full native oracle in every isolated fixture. Only the order and
// concurrency of independent mutations change; default remains serial.
export function mergeK3Shards(groups,reports,allIds=mutants.map(m=>m.id)){
 const assigned=groups.flat();
 if(assigned.length!==allIds.length||new Set(assigned).size!==allIds.length||allIds.some(id=>!assigned.includes(id)))throw Error('K3_SHARD_COVERAGE');
 if(!Array.isArray(reports)||reports.length!==groups.length)throw Error('K3_SHARD_CARDINALITY');
 const seen=new Set(),survivors=[];
 for(let i=0;i<groups.length;i++){
  const expected=groups[i],r=reports[i];
  if(!r||!Array.isArray(r.ids)||!Array.isArray(r.survivors)||r.ids.length!==expected.length||
    r.ids.some((id,j)=>id!==expected[j]||seen.has(id)))throw Error('K3_SHARD_IDENTITY');
  for(const id of r.ids)seen.add(id);
  const failures=new Set();
  for(const x of r.survivors){
   if(!x||!expected.includes(x.id)||failures.has(x.id)||typeof x.status!=='string')throw Error('K3_SHARD_FAILURE_IDENTITY');
   failures.add(x.id);survivors.push(x);
  }
  if(!Array.isArray(r.observations)||r.observations.length!==expected.length||r.observations.some((o,j)=>
    !o||o.id!==expected[j]||o.status!==(r.survivors.find(x=>x.id===o.id)?.status??'KILLED')))
   throw Error('K3_SHARD_NATIVE_OBSERVATION');
 }
 return survivors;
}
function shard(indices){
 const selected=indices.map(i=>mutants[i]);
 if(selected.some(x=>!x)||new Set(indices).size!==indices.length)throw Error('K3_SHARD_SELECTION');
 const observations=[];
 return {ids:selected.map(x=>x.id),survivors:run(selected,o=>observations.push(o)),observations};
}
function runWorker(indices){
 return new Promise((resolve,reject)=>{
  const worker=new Worker(new URL(import.meta.url),{workerData:indices});
  let report,count=0;
  worker.on('message',value=>{report=value;count++;});
  worker.once('error',reject);
  worker.once('exit',code=>{if(code!==0||count!==1)reject(Error('K3_SHARD_EXECUTION_INVALID'));else resolve(report);});
 });
}
async function main(){
 const args=process.argv.slice(2);
 const workers=args.length===0?1:args.length===1&&/^--workers=[1-4]$/.test(args[0])?Number(args[0].at(-1)):0;
 if(!workers)throw Error('K3_WORKERS_INVALID');
 const indices=Array.from({length:workers},(_,i)=>mutants.map((_,j)=>j).filter(j=>j%workers===i));
 const reports=workers===1?[shard(indices[0])]:await Promise.all(indices.map(runWorker));
 const survivors=mergeK3Shards(indices.map(group=>group.map(i=>mutants[i].id)),reports);
 const result={schema:'ikant-k3-release-physical-mutations/1',total:mutants.length,
  killed:mutants.length-survivors.length,survivors};
 console.log(JSON.stringify(result,null,2));
 if(survivors.length)process.exitCode=1;
}
if(!isMainThread)parentPort.postMessage(shard(workerData));
else if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url))await main();
