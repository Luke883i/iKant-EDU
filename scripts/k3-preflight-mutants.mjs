#!/usr/bin/env node
/** The K3 owner retains its independent physical mutation table. */
import {fileURLToPath} from 'node:url';
import {resolve,dirname} from 'node:path';
import {runNativePhysicalMutants} from './physical-counterexample-laboratory.mjs';
const root=resolve(dirname(fileURLToPath(import.meta.url)),'..');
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

const survivors=runNativePhysicalMutants({root,mutations,oracleTest:'test/k3-staging-preflight.test.mjs',
 folders:['src','scripts','test','contracts','assets','docs'],files:['ontology.json','package.json'],
 tempPrefix:'ikant-k3-physical-',expectedTests:6,copyCI:true,timeoutMs:20000,maxBuffer:2000000});
const result={schema:'ikant-k3-physical-falsification/1',mutants:mutations.length,
 killed:mutations.length-survivors.length,survivors};
console.log(JSON.stringify(result));
if(survivors.length)process.exitCode=1;
