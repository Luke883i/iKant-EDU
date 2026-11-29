import test from 'node:test';
import assert from 'node:assert/strict';
import {verifyHandoffUpload} from '../scripts/verify-handoff-upload.mjs';
const p={repository:'Luke883i/iKant-EDU',head:'a'.repeat(40),runId:'123',artifactId:'987',digest:'sha256:'+'b'.repeat(64),url:'https://github.com/Luke883i/iKant-EDU/actions/runs/123/artifacts/987'};
test('K2H UPLOAD: CI outputs bind artifact id/url/run/digest while actual download remains unverified',()=>{
 const result=verifyHandoffUpload(p);assert.equal(result.status,'CI_UPLOAD_OUTPUTS_CHECKED');
 assert.equal(result.human_download,'NOT_ATTESTED');
 assert.equal(result.artifact_digest,p.digest);
 assert.equal(verifyHandoffUpload({...p,digest:'b'.repeat(64)}).artifact_digest,p.digest);
});
test('K2H UPLOAD negative: missing or substituted link/digest/head/run cannot pass',()=>{
 for(const mutation of [{url:p.url.replace('987','988')},{digest:'sha256:'+'f'.repeat(63)},{head:'a'.repeat(39)},{runId:'124'},{artifactId:'-1'}])
  assert.throws(()=>verifyHandoffUpload({...p,...mutation}),/HANDOFF_UPLOAD_METADATA_UNVERIFIED/);
});

test('K2H UPLOAD diagnostics are bounded, never echo hostile metadata into workflow names',()=>{
 for(const [mutation,reason] of [
  [{repository:'someone/else'},'REPOSITORY'],
  [{head:'wrong'},'HEAD'],
  [{runId:'-3'},'RUN_ID'],
  [{artifactId:'not-numeric'},'ARTIFACT_ID'],
  [{digest:'bad'},'DIGEST'],
  [{digest:''},'DIGEST'],
  [{digest:'B'.repeat(64)},'DIGEST'],
  [{url:'https://evil.invalid/?secret=123'},'URL']
 ]){
  assert.throws(()=>verifyHandoffUpload({...p,...mutation}),
   new RegExp(`^Error: HANDOFF_UPLOAD_METADATA_UNVERIFIED:${reason}$`));
 }
});
