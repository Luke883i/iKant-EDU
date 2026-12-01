import test from 'node:test';
import assert from 'node:assert/strict';
import {generateKeyPairSync,sign} from 'node:crypto';
import {mkdtempSync,writeFileSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {initialState,addEvidence,deriveSelfLens,cognitiveTurn,verifyLocalTurnReceipt} from '../src/core.mjs';
import {canonical,sha256,readOperatorFocusContext} from '../src/focus-trust-policy.mjs';

const P='canary-scope',S='one',NOW='2026-11-30T12:00:00.000Z';
const CLAIM='Case Beta has an ordinary independent attestation',QUERY=`Explain ${CLAIM}`;
const SOURCE='a'.repeat(40),AUD='https://test.example.invalid/mcp';
const signer=()=>{const {privateKey,publicKey}=generateKeyPairSync('ed25519');return {privateKey,pub:Buffer.from(publicKey.export({type:'spki',format:'pem'})).toString('base64')};};
const signed=(payload,key)=>({payload,signature:sign(null,Buffer.from(canonical(payload)),key).toString('hex')});
function installEnv(values){const old={};for(const [k,v] of Object.entries(values)){old[k]=process.env[k];if(v===null)delete process.env[k];else process.env[k]=v;}return ()=>{for(const [k,v] of Object.entries(old)){if(v===undefined)delete process.env[k];else process.env[k]=v;}};}
function state(){let s=initialState(P,S);const add=(id,statement,sourceId,relation='SUPPORT')=>{s=addEvidence(s,{claimId:id,statement,sourceId,sourceType:'document',relation},P,S).state;};add('case-beta',CLAIM,'beta-support');add('case-alpha','Case Alpha shows a disputed operational record','alpha-conflict','CONTRADICT');return s;}
async function turn(initial){return cognitiveTurn({text:QUERY,state:structuredClone(initial),principal:P,session:S,now:NOW,requestId:'same-request'});}
function envFixture(original){
 const issuer=signer(),consenter=signer(),releaser=signer(),revoker=signer();
 const dir=mkdtempSync(join(tmpdir(),'ikant-core-canary-'));
 const lens=deriveSelfLens(original,{principal:P,session:S,now:NOW,focusClaimId:'case-beta',query:QUERY});
 const ticket=signed({schema:'ikant-focus-authorization/1',purpose:'decision:focus',issuer:'issuer-test',subject:'subject-test',principal:P,session:S,audience:AUD,claim_id:'case-beta',state_sha256:lens.state_sha256,state_seq:lens.seq,request_sha256:sha256(QUERY),nonce:'unique-test-nonce',issued_at:'2026-11-30T11:59:00.000Z',expires_at:'2026-11-30T12:01:00.000Z'},issuer.privateKey);
 const consent=signed({schema:'ikant-focus-consent/1',issuer:'consent-test',subject:'subject-test',principal:P,session:S,claim_id:'case-beta',audience:AUD,issued_at:'2026-11-30T11:00:00.000Z',expires_at:'2026-11-30T13:00:00.000Z'},consenter.privateKey);
 const release=signed({schema:'ikant-focus-release/1',issuer:'release-test',scope:'focus:decision',revision:'CANARY_APPROVED_BY_EXTERNAL_OWNER',source_head:SOURCE,benefit_evidence_sha256:'e'.repeat(64),issued_at:'2026-11-30T11:00:00.000Z',expires_at:'2026-11-30T13:00:00.000Z'},releaser.privateKey);
 const revocations=signed({schema:'ikant-focus-revocations/1',issuer:'revoker-test',version:1,authoritative_through:'2026-11-30T12:00:30.000Z',revoked_nonces:[]},revoker.privateKey);
 const contextPath=join(dir,'context.json'),revocationsPath=join(dir,'revocations.json');
 const context=Buffer.from(JSON.stringify({claimId:'case-beta',principal:P,session:S,subject:'subject-test',audience:AUD,ticket,consent,release}));
 const snapshot=Buffer.from(JSON.stringify(revocations));writeFileSync(contextPath,context);writeFileSync(revocationsPath,snapshot);
 const restore=installEnv({IKANT_FOCUS_MODE:'CANARY',IKANT_RUNNING_SOURCE_HEAD:SOURCE,IKANT_FOCUS_CANARY_ENABLED:'1',IKANT_FOCUS_CANARY_OPERATOR_ACK:'REVIEWED_RELEASE_APPROVED',IKANT_FOCUS_ISSUER_PUBLIC_KEY_B64:issuer.pub,IKANT_FOCUS_CONSENT_PUBLIC_KEY_B64:consenter.pub,IKANT_FOCUS_RELEASE_PUBLIC_KEY_B64:releaser.pub,IKANT_FOCUS_REVOCATION_PUBLIC_KEY_B64:revoker.pub,IKANT_FOCUS_TRUSTED_ISSUER:'issuer-test',IKANT_FOCUS_CONSENT_ISSUER:'consent-test',IKANT_FOCUS_RELEASE_ISSUER:'release-test',IKANT_FOCUS_REVOCATION_ISSUER:'revoker-test',IKANT_FOCUS_AUDIENCE:AUD,IKANT_FOCUS_CONTEXT_FILE:contextPath,IKANT_FOCUS_CONTEXT_SHA256:sha256(context),IKANT_FOCUS_REVOCATION_FILE:revocationsPath,IKANT_FOCUS_REVOCATION_SHA256:sha256(snapshot),IKANT_FOCUS_NONCE_DIR:join(dir,'nonce')});
 return {dir,restore,contextPath,context,revocationsPath,snapshot,close(){restore();rmSync(dir,{recursive:true,force:true});}};
}
test('real core OFF and SHADOW preserve complete observable state, result and receipt',async()=>{
 const s=state(),restore=installEnv({IKANT_FOCUS_MODE:'OFF'});
 try{
  const baseline=await turn(s);
  assert.equal(baseline.result.plan.mode,'VERIFY');
  assert.equal(verifyLocalTurnReceipt({...baseline,text:QUERY,principal:P,session:S}),true);
  process.env.IKANT_FOCUS_MODE='SHADOW';
  const shadow=await turn(s);
  assert.deepEqual(shadow,baseline);
  process.env.IKANT_FOCUS_MODE='OFF';
  const again=await turn(s);
  assert.deepEqual(again,baseline);
 }finally{restore();}
});
test('real core canary changes decision only with signed operator file; replay goes baseline',async()=>{
 const s=state(),f=envFixture(s);
 try{
  assert.ok(readOperatorFocusContext());
  const first=await turn(s);
  assert.equal(first.result.plan.mode,'ANSWER');
  assert.equal(verifyLocalTurnReceipt({...first,text:QUERY,principal:P,session:S}),true);
  const replay=await turn(s);
  assert.equal(replay.result.plan.mode,'VERIFY');
  assert.notDeepEqual(first.result.answer,replay.result.answer);
 }finally{f.close()}
});
test('real core rejects unpinned operator context and forged release without changing the state',async()=>{
 const s=state(),f=envFixture(s);
 try{
  const p=process.env.IKANT_FOCUS_CONTEXT_SHA256;
  process.env.IKANT_FOCUS_CONTEXT_SHA256='f'.repeat(64);
  assert.equal(readOperatorFocusContext(),null);
  assert.equal((await turn(s)).result.plan.mode,'VERIFY');
  process.env.IKANT_FOCUS_CONTEXT_SHA256=p;
  const bad={...JSON.parse(f.context.toString()),subject:'untrusted'};
  writeFileSync(f.contextPath,JSON.stringify(bad));
  assert.equal((await turn(s)).result.plan.mode,'VERIFY');
  assert.deepEqual(s,state());
 }finally{f.close()}
});
