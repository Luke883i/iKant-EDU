#!/usr/bin/env node
/** The K3 owner retains its independent physical mutation table. */
import {fileURLToPath} from 'node:url';
import {resolve,dirname} from 'node:path';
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

const survivors=runNativePhysicalMutants({root,mutations:mutants,
 oracleTest:'test/k3-release-candidate.test.mjs',
 folders:['src','scripts','test','contracts','docs','project','assets','.github','checks'],
 // K1 joined composition also verifies these tracked build materials.
 files:['README.md','ontology.json','package.json','package-lock.json','.node-version','render.yaml'],
 tempPrefix:'ikant-k3-release-mutant-',expectedTests:7,gitFixture:true,
 timeoutMs:40000,maxBuffer:3000000});
const result={schema:'ikant-k3-release-physical-mutations/1',total:mutants.length,
 killed:mutants.length-survivors.length,survivors};
console.log(JSON.stringify(result,null,2));
if(survivors.length)process.exitCode=1;
