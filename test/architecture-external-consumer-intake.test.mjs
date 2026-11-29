import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,mkdtempSync,rmSync} from 'node:fs';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {verifyIntake,buildOwnerRequest} from '../scripts/architecture-external-consumer-intake.mjs';
import {trackedFiles} from '../scripts/architecture-census.mjs';
const root=new URL('../',import.meta.url);
const paths=trackedFiles(root.pathname);
const contract=()=>JSON.parse(readFileSync(new URL('../contracts/architecture-external-consumer-intake.json',import.meta.url),'utf8'));
test('D2 external: all five known administrative/client boundaries retain independent approval requirements',()=>{
 const c=contract();
 assert.deepEqual(verifyIntake(c,paths),[]);
 const request=buildOwnerRequest(c,'623b7fb7e052d02bd059db179b4d70ad42729160');
 assert.equal(request.entries.length,5);
 assert.ok(request.entries.every(x=>x.status==='BLOCKED_EXTERNAL'));
 assert.equal(request.acceptance,'BLOCKED_EXTERNAL');
});
test('D3 falsifier: mutations cannot fake owner, runtime, or merge acceptance',()=>{
 const c=contract(),temp=mkdtempSync(join(tmpdir(),'ikant-attestation-counterexample-'));
 try{
  const cases=[
   {mutate:x=>x.global_result='PASS_GLOBAL',code:'FORGED_EXTERNAL_ACCEPTANCE'},
   {mutate:x=>x.consumers[0].status='PASS',code:'UNVERIFIED_OWNER_ACCEPTANCE:project_host'},
   {mutate:x=>x.consumers.pop(),code:'EXTERNAL_SURFACE_COVERAGE_DRIFT'},
   {mutate:x=>x.consumers[2].source_path='src/removed-render.mjs',code:'INVALID_OWNER_REQUEST:render_mcp'},
   {mutate:x=>x.claims.push({consumer_id:'render_mcp',status:'PASS_GLOBAL'}),code:'UNSUPPORTED_CLAIM:render_mcp'},
   {mutate:x=>x.claims.push({consumer_id:'plugin_client',target_sha:'a'.repeat(40),
    evidence_uri:'https://example.test/claim',owner_identifier:'untrusted',
    observed_at:'2026-11-29',positive_oracle:'yes',negative_oracle:'no',status:'PASS_GLOBAL'}),
    code:'UNTRUSTED_CLAIM_PROMOTED:plugin_client'}
  ];
  for(let i=0;i<cases.length;i++){
   const x=structuredClone(c);cases[i].mutate(x);
   const path=join(temp,'variant.json');writeFileSync(path,JSON.stringify(x));
   assert.ok(verifyIntake(JSON.parse(readFileSync(path,'utf8')),paths).includes(cases[i].code),cases[i].code);
  }
 }finally{rmSync(temp,{force:true,recursive:true});}
});