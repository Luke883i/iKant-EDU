#!/usr/bin/env node
/** Preserve domain-owned source lesions; reuse only isolated execution. */
import {fileURLToPath} from 'node:url';
import {resolve,dirname} from 'node:path';
import {runGitPhysicalMutants} from './physical-counterexample-laboratory.mjs';
const root=resolve(dirname(fileURLToPath(import.meta.url)),'..');
const mutations=[
 {id:'REGION_DEFAULT_WRONG',file:'render.yaml',from:'region: frankfurt',to:'region: oregon',expected:'POST44_BLUEPRINT_DRIFT'},
 {id:'PAID_PLAN_SILENT',file:'render.yaml',from:'plan: free',to:'plan: 0.5c-512mb',expected:'POST44_BLUEPRINT_DRIFT'},
 {id:'DISCOVERY_REDIRECTED',file:'src/render-ingress.mjs',from:"const METADATA_PATH='/.well-known/oauth-protected-resource';",to:"const METADATA_PATH='/.well-known/redirected';",expected:'POST44_DISCOVERY_DRIFT'},
 {id:'SEALED_METADATA_EXPOSED',file:'src/render-ingress.mjs',from:"if(resourceDiscovery&&policy.mode==='sealed'){respond(res,404);return;}",to:"if(false&&policy.mode==='sealed'){respond(res,404);return;}",expected:'POST44_SEAL_DRIFT'},
 {id:'WRONG_RESOURCE_ACCEPTED',file:'src/render-ingress.mjs',from:'audience!==`https://${publicHostname}/mcp`',to:'audience===`https://${publicHostname}/mcp`',expected:'POST44_AUDIENCE_DRIFT'},
 {id:'CHALLENGE_SUPPRESSED',file:'src/render-ingress.mjs',from:"if(upstream.statusCode===401)passthrough['www-authenticate']=challenge;",to:"if(false)passthrough['www-authenticate']=challenge;",expected:'POST44_CHALLENGE_DRIFT'},
 {id:'FORGED_EXTERNAL_OAUTH',file:'contracts/k3-post44-minimal-deploy-dod.json',
  transform:x=>{x.leaves.find(l=>l.id==='A02').status='PASS';return x;},expected:'POST44_EXTERNAL_FORGED'},
 {id:'REQUIRED_LEAF_DROPPED',file:'contracts/k3-post44-minimal-deploy-dod.json',
  transform:x=>{x.leaves=x.leaves.filter(l=>l.id!=='E04');return x;},expected:'POST44_LATTICE_DRIFT'},
 {id:'CI_ORACLE_SILENCED',file:'.github/workflows/ci.yml',
  from:'run: node scripts/k3-post44-gate.mjs',to:'run: echo post44-gate-skipped',
  expected:'POST44_CI_ORACLE_REMOVED'}
];

const {survivors,killed}=runGitPhysicalMutants({root,mutations,
 checker:'scripts/k3-post44-gate.mjs',tempPrefix:'ikant-post44-mutant-',timeoutMs:45000});
const result={schema:'ikant-k3-post44-physical-git-mutants/1',total:mutations.length,
 killed:killed.length,survivors,scope:'SOURCE_ONLY_NOT_EXTERNAL',
 cases:killed.map(({id,expected,original_tree,mutant_tree})=>({id,expected,original_tree,mutant_tree}))};
console.log(JSON.stringify(result));
if(survivors.length)process.exitCode=1;
