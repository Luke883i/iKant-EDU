import test from 'node:test';
import assert from 'node:assert/strict';
import {generateKeyPairSync,sign} from 'node:crypto';
import {mkdtempSync,writeFileSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {spawn} from 'node:child_process';
import {canonical,sha256,createNonceReservation,inspectFocusAuthorization,readOperatorTrustWitnesses} from '../src/focus-trust-policy.mjs';
import {selectCoreControl,readDecisionControlCounters} from '../src/decision-control-admission.mjs';

const NOW='2026-11-30T12:00:00.000Z';
const HEAD='a'.repeat(40), STATE='b'.repeat(64), QUERY='Explain Case Beta factual basis', P='alice',S='one', CLAIM='case-beta',AUD='https://ikant.example/mcp';
function signer(){let {privateKey,publicKey}=generateKeyPairSync('ed25519');return {privateKey,pub:Buffer.from(publicKey.export({type:'spki',format:'pem'})).toString('base64')};}
const signed=(payload,key)=>({payload,signature:sign(null,Buffer.from(canonical(payload)),key).toString('hex')});
function setEnv(props){const backup={};for(const [k,v] of Object.entries(props)){backup[k]=process.env[k];if(v===null)delete process.env[k];else process.env[k]=v;}return ()=>{for(const [k,v] of Object.entries(backup)){if(v===undefined)delete process.env[k];else process.env[k]=v;}};}
function fixture(){
 const issuer=signer(),consenter=signer(),releaser=signer(),revoker=signer(),dir=mkdtempSync(join(tmpdir(),'ikant-focus-trust-'));
 const claimSha=sha256(QUERY),nonce='nonce1';
 const ticket=signed({schema:'ikant-focus-authorization/1',purpose:'decision:focus',issuer:'issuer-real-test',subject:'person1',principal:P,session:S,audience:AUD,claim_id:CLAIM,state_sha256:STATE,state_seq:7,request_sha256:claimSha,nonce,issued_at:'2026-11-30T11:59:00.000Z',expires_at:'2026-11-30T12:01:00.000Z'},issuer.privateKey);
 const consent=signed({schema:'ikant-focus-consent/1',issuer:'consent-test',subject:'person1',principal:P,session:S,claim_id:CLAIM,audience:AUD,issued_at:'2026-11-30T10:00:00.000Z',expires_at:'2026-11-30T14:00:00.000Z'},consenter.privateKey);
 const release=signed({schema:'ikant-focus-release/1',issuer:'release-test',scope:'focus:decision',revision:'CANARY_APPROVED_BY_EXTERNAL_OWNER',source_head:HEAD,benefit_evidence_sha256:'e'.repeat(64),issued_at:'2026-11-30T11:00:00.000Z',expires_at:'2026-11-30T13:00:00.000Z'},releaser.privateKey);
 const snapshot=signed({schema:'ikant-focus-revocations/1',issuer:'revoker-test',version:1,authoritative_through:'2026-11-30T12:00:30.000Z',revoked_nonces:[]},revoker.privateKey);
 const snapshotPath=join(dir,'revocations.json');const bytes=Buffer.from(JSON.stringify(snapshot));writeFileSync(snapshotPath,bytes);
 const undo=setEnv({IKANT_FOCUS_MODE:'CANARY',IKANT_FOCUS_CANARY_ENABLED:'1',IKANT_FOCUS_CANARY_OPERATOR_ACK:'REVIEWED_RELEASE_APPROVED',IKANT_FOCUS_ISSUER_PUBLIC_KEY_B64:issuer.pub,IKANT_FOCUS_CONSENT_PUBLIC_KEY_B64:consenter.pub,IKANT_FOCUS_RELEASE_PUBLIC_KEY_B64:releaser.pub,IKANT_FOCUS_REVOCATION_PUBLIC_KEY_B64:revoker.pub,IKANT_FOCUS_TRUSTED_ISSUER:'issuer-real-test',IKANT_FOCUS_CONSENT_ISSUER:'consent-test',IKANT_FOCUS_RELEASE_ISSUER:'release-test',IKANT_FOCUS_REVOCATION_ISSUER:'revoker-test',IKANT_FOCUS_AUDIENCE:AUD,IKANT_FOCUS_REVOCATION_FILE:snapshotPath,IKANT_FOCUS_NONCE_DIR:join(dir,'nonces'),IKANT_FOCUS_REVOCATION_SHA256:sha256(bytes)});
 const input={state:{scope:P+':'+S,seq:7,claims:{[CLAIM]:{statement:QUERY.slice(8)}}},intent:{original:QUERY,kind:'EXPLAIN',subject_scope:'GENERAL'},psyche:{}};
 const baseline=Object.freeze({mode:'VERIFY',integration:{needs:['CONFLICT_RESOLUTION'],faculties:{},action_requested:false}});
 const selfLens={schema:'ikant-edu-self-lens/1',scope:input.state.scope,seq:7,authority:0,state_sha256:STATE,focus:{status:'LOCAL_EXACT_MATCH_NOT_AUTHORIZED',authorized:false,claim_id:CLAIM,local_binding:'fixture-binding'}};
 const study={scope:selfLens.scope,focus:selfLens.focus,baseline_gate_mode:'VERIFY',schema:'ikant-edu-focus-gate-hypothesis/1',status:'LOCAL_HYPOTHETICAL_ONLY',permission_granted:false,real_turn_mode_changed:false,counterfactual_gate_mode:'ANSWER',state_sha256:STATE};
 const focus={claimId:CLAIM,principal:P,session:S,subject:'person1',audience:AUD,ticket,consent,release};
 const measureFocus=()=>study;
 const run=(opts={})=>selectCoreControl({baseline,input,focus,measureFocus,selfLens,authorizationStateSha256:STATE,authorizationStateSeq:7,sourceHead:HEAD,now:NOW,...readOperatorTrustWitnesses(),...opts});
 return {dir,undo,issuer,consenter,releaser,revoker,snapshot, snapshotPath,nonce,focus,input,baseline,measureFocus,selfLens,run};
}
function clean(f){f.undo();rmSync(f.dir,{recursive:true,force:true});}

test('OFF and SHADOW preserve original object and audit bounded same-state hypothesis',()=>{
 const f=fixture();try{
  const off=setEnv({IKANT_FOCUS_MODE:'OFF'});let called=0;assert.strictEqual(f.run({measureFocus:()=>{called++;return {status:'LOCAL_HYPOTHETICAL_ONLY'}}}),f.baseline);assert.equal(called,0);
  const futureMode={mode:'NEW_CORE_MODE_NOT_ON_ALLOWLIST'};assert.strictEqual(f.run({baseline:futureMode}),futureMode);off();
  const shadow=setEnv({IKANT_FOCUS_MODE:'SHADOW'});
  const prior=readDecisionControlCounters();const audits=[];
  const x=f.run({observer:v=>audits.push(v)});
  assert.strictEqual(x,f.baseline);assert.equal(x.mode,'VERIFY');assert.equal(audits.length,1);
  assert.equal(audits[0].candidate,'ANSWER');assert.equal(audits[0].authority,false);
  assert.equal(readDecisionControlCounters().shadowCount,prior.shadowCount+1);
  assert.strictEqual(f.run({measureFocus:()=>{throw Error('PROBE_FAIL')}}),f.baseline);
  shadow();
 }finally{clean(f)}
});
test('CANARY cryptographically allowed only as test fixture and consumes nonce at most once',()=>{
 const f=fixture();try{
  const first=f.run();assert.equal(first.mode,'ANSWER');assert.equal(Object.hasOwn(first,'admission'),false);
  assert.equal(f.run().mode,'VERIFY'); // nonce replay
  const rebootStore=createNonceReservation({directory:join(f.dir,'nonces')});
  assert.equal(rebootStore.reserve('issuer-real-test','nonce1'),'REPLAY');
 }finally{clean(f)}
});
test('ticket binds pre-turn committed state while focus projection may reflect a changed working snapshot',()=>{
 const f=fixture();try{
  const volatileStudy={...f.measureFocus(),state_sha256:'d'.repeat(64)};
  // Without an independently computed pre-turn state digest a transient-state
  // mismatch cannot authorize a different snapshot.
  assert.strictEqual(f.run({measureFocus:()=>volatileStudy,selfLens:{...f.selfLens,state_sha256:volatileStudy.state_sha256},authorizationStateSha256:null,authorizationStateSeq:null}),f.baseline);
  // The actual core (future overlay) derives the pin from `base`, not from a
  // user-controlled argument or its mutable `next` working state.
  const x=f.run({measureFocus:()=>volatileStudy,selfLens:{...f.selfLens,state_sha256:volatileStudy.state_sha256},authorizationStateSha256:STATE,authorizationStateSeq:7});
  assert.equal(x.mode,'ANSWER');
 }finally{clean(f)}
});
test('reject trust roots and consent from request; signer bytes cannot bypass operator pin',()=>{
 const f=fixture();try{
  const alt=signer();
  const forged={...f.focus,ticket:signed(f.focus.ticket.payload,alt.privateKey),callerChosenPublicKey:alt.pub};
  assert.strictEqual(f.run({focus:forged}),f.baseline);
  const noRoot=setEnv({IKANT_FOCUS_ISSUER_PUBLIC_KEY_B64:null});
  assert.strictEqual(f.run(),f.baseline);noRoot();
  const noAck=setEnv({IKANT_FOCUS_CANARY_OPERATOR_ACK:null});
  assert.strictEqual(f.run(),f.baseline);noAck();
  const noBenefit=setEnv({IKANT_FOCUS_RELEASE_PUBLIC_KEY_B64:null});
  assert.strictEqual(f.run(),f.baseline);noBenefit();
 }finally{clean(f)}
});
test('reject claim, tenant, request, evidence-state, expired, missing revocations and hazardous full turn',()=>{
 const f=fixture();try{
  assert.strictEqual(f.run({input:{...f.input,state:{scope:'other:one',seq:7}}}),f.baseline);
  assert.strictEqual(f.run({input:{...f.input,intent:{original:'Explain unrelated issue'}}}),f.baseline);
  assert.strictEqual(f.run({sourceHead:'f'.repeat(40)}),f.baseline);
  assert.strictEqual(f.run({now:'2027-01-01T00:00:00.000Z'}),f.baseline);
  assert.strictEqual(f.run({revocations:null}),f.baseline);
  assert.strictEqual(f.run({reservation:null}),f.baseline);
  assert.strictEqual(f.run({baseline:{...f.baseline,integration:{needs:['FRESH_SOURCE'],faculties:{},action_requested:false}}}).mode,'VERIFY');
  assert.strictEqual(f.run({baseline:{...f.baseline,cognitive_delta_consumer:{claimId:'x'}}}).mode,'VERIFY');
  assert.strictEqual(f.run({baseline:{...f.baseline,integration:{needs:[],faculties:{},action_requested:true}}}).mode,'VERIFY');
  assert.strictEqual(f.run({measureFocus:()=>({...f.measureFocus(),counterfactual_gate_mode:'UNDECLARED_MODE'})}),f.baseline);
  assert.strictEqual(f.run({measureFocus:()=>({...f.measureFocus(),permission_granted:true})}),f.baseline);
  assert.strictEqual(f.run({measureFocus:()=>({...f.measureFocus(),real_turn_mode_changed:true})}),f.baseline);
 }finally{clean(f)}
});
test('independent ticket, consent and release signatures and scopes are mandatory',()=>{
 const f=fixture();try{
  const alt=signer();
  const forgedConsent={...f.focus,consent:signed(f.focus.consent.payload,alt.privateKey)};
  assert.strictEqual(f.run({focus:forgedConsent}),f.baseline);
  const forgedRelease={...f.focus,release:signed(f.focus.release.payload,alt.privateKey)};
  assert.strictEqual(f.run({focus:forgedRelease}),f.baseline);
  const signedWrongPrincipal={...f.focus,ticket:signed({...f.focus.ticket.payload,principal:'other-tenant'},f.issuer.privateKey)};
  assert.strictEqual(f.run({focus:signedWrongPrincipal}),f.baseline);
  const signedWrongState={...f.focus,ticket:signed({...f.focus.ticket.payload,state_sha256:'c'.repeat(64)},f.issuer.privateKey)};
  assert.strictEqual(f.run({focus:signedWrongState}),f.baseline);
  const wrongPurpose={...f.focus,ticket:signed({...f.focus.ticket.payload,purpose:'shadow:focus'},f.issuer.privateKey)};
  assert.strictEqual(f.run({focus:wrongPurpose}),f.baseline);
  const wrongSchema={...f.focus,ticket:signed({...f.focus.ticket.payload,schema:'not-authorized'},f.issuer.privateKey)};
  assert.strictEqual(f.run({focus:wrongSchema}),f.baseline);
  const signedButWrongConsent={...f.focus,consent:signed({...f.focus.consent.payload,claim_id:'case-other'},f.consenter.privateKey)};
  assert.strictEqual(f.run({focus:signedButWrongConsent}),f.baseline);
  const expiredTicket={...f.focus,ticket:signed({...f.focus.ticket.payload,expires_at:'2026-11-30T11:59:30.000Z'},f.issuer.privateKey)};
  assert.strictEqual(f.run({focus:expiredTicket}),f.baseline);
  const wrongTicketSeq={...f.focus,ticket:signed({...f.focus.ticket.payload,state_seq:8},f.issuer.privateKey)};
  assert.strictEqual(f.run({focus:wrongTicketSeq}),f.baseline);
  const wrongReleaseScope={...f.focus,release:signed({...f.focus.release.payload,scope:'read:other'},f.releaser.privateKey)};
  assert.strictEqual(f.run({focus:wrongReleaseScope}),f.baseline);
  const wrongAudience=setEnv({IKANT_FOCUS_AUDIENCE:'https://other.invalid/mcp'});
  assert.strictEqual(f.run(),f.baseline);wrongAudience();
  const flag=setEnv({IKANT_FOCUS_CANARY_ENABLED:null});
  assert.strictEqual(f.run(),f.baseline);flag();
 }finally{clean(f)}
});
test('deny if revoked signing key and stale or unpinned but valid signed revocation snapshot',()=>{
 const f=fixture();try{
  const data=signed({...f.snapshot.payload,version:2,revoked_nonces:[]},f.revoker.privateKey);
  writeFileSync(f.snapshotPath,JSON.stringify(data));
  assert.equal(readOperatorTrustWitnesses(),null); // signed but stale operator byte pin
  assert.strictEqual(f.run(),f.baseline);
 }finally{clean(f)}
});
test('revocation rollback and tampered revocation snapshot deny any focus',()=>{
 const f=fixture();try{
  const data=JSON.parse(JSON.stringify(f.snapshot));data.payload.revoked_nonces=[sha256(canonical({issuer:'issuer-real-test',nonce:f.nonce}))];
  // Signature invalid after malicious modification, and digest no longer pinned.
  writeFileSync(f.snapshotPath,JSON.stringify(data));
  assert.equal(readOperatorTrustWitnesses(),null);
  assert.strictEqual(f.run(),f.baseline);
 }finally{clean(f)}
});
test('actual signed revoked nonce is rejected when operator snapshot digest updated',()=>{
 const f=fixture();try{
  const data=signed({...f.snapshot.payload,version:2,revoked_nonces:[sha256(canonical({issuer:'issuer-real-test',nonce:f.nonce}))]},f.revoker.privateKey);
  const bytes=Buffer.from(JSON.stringify(data));writeFileSync(f.snapshotPath,bytes);
  const undo=setEnv({IKANT_FOCUS_REVOCATION_SHA256:sha256(bytes)});
  assert.strictEqual(f.run(),f.baseline);undo();
 }finally{clean(f)}
});

test('real concurrent node workers can reserve a shared nonce only once on local filesystem',async()=>{
 const dir=mkdtempSync(join(tmpdir(),'ikant-focus-parallel-'));
 try{
  const moduleUrl=new URL('../src/focus-trust-policy.mjs',import.meta.url).href;
  const script=`import {createNonceReservation} from '${moduleUrl}'; const d=createNonceReservation({directory:process.argv[1]}); process.stdout.write(d.reserve('issuer-parallel','nonce-same'));`;
  const children=Array.from({length:12},()=>new Promise((resolve,reject)=>{
   const child=spawn(process.execPath,['--input-type=module','-e',script,dir]);let out='',err='';
   child.stdout.on('data',x=>out+=x);child.stderr.on('data',x=>err+=x);
   child.on('close',code=>code===0?resolve(out):reject(new Error(err||'SUBPROCESS_FAILURE')));
  }));
  const result=await Promise.all(children);
  assert.equal(result.filter(x=>x==='RESERVED').length,1);
  assert.equal(result.filter(x=>x==='REPLAY').length,11);
 }finally{rmSync(dir,{recursive:true,force:true})}
});
