import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,writeFileSync,readFileSync,readdirSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {generateKeyPairSync,sign} from 'node:crypto';
import {initialState,addEvidence,deriveSelfLens} from '../src/core.mjs';
import {canonical,digest,TICKET_SCHEMA} from '../scripts/focus-shadow-ticket.mjs';
import {createStudyReplayLedger} from '../scripts/s2aplus-transaction-ledger.mjs';
const NOW='2026-11-30T12:00:00.000Z',P='lab',S='one',SUB='operator-42',ISSUER='lab-authority';
const {publicKey,privateKey}=generateKeyPairSync('ed25519');
function fixture(extra={}){
 let state=initialState(P,S),s='The calibrated register in study C confirms the measurement';
 state=addEvidence(state,{claimId:'claim-c',statement:s,sourceId:'first',sourceType:'document',relation:'SUPPORT'},P,S).state;
 const query=`Explain ${s}`,lens=deriveSelfLens(state,{principal:P,session:S,now:NOW});
 const payload={schema:TICKET_SCHEMA,issuer:ISSUER,subject:SUB,principal:P,session:S,claim_id:'claim-c',
   state_sha256:lens.state_sha256,state_seq:lens.seq,request_sha256:digest(query),nonce:'unique-test-nonce',
   issued_at:'2026-11-30T11:59:00.000Z',expires_at:'2026-11-30T12:01:00.000Z',purpose:'shadow:focus',...extra};
 const ticket={payload,signature:sign(null,Buffer.from(canonical(payload)),privateKey).toString('hex')};
 return {state,query,focusClaimId:'claim-c',principal:P,session:S,subject:SUB,trustAnchors:new Map([[ISSUER,publicKey]]),
  revocation:{authoritative:true,checkedAt:Date.parse(NOW),revokedNonces:new Set(),usedNonces:new Set()},now:NOW,ticket};
}
function sandbox(fn){const d=mkdtempSync(join(tmpdir(),'ikant-s2aplus-replay-'));try{return fn(d)}finally{rmSync(d,{recursive:true,force:true})}}
test('REPLAY-D1 one valid reservation, restart and repeat are fail-closed',()=>sandbox(d=>{
 const args=fixture(),ledger=createStudyReplayLedger(d),first=ledger.reserve(args);
 assert.equal(first.status,'RESERVED_SHADOW_ONLY');assert.equal(first.consumed,true);
 assert.equal(ledger.inspect(),1);
 assert.equal(createStudyReplayLedger(d).reserve(args).status,'REPLAY_RESERVED');
 assert.equal(createStudyReplayLedger(d).hasNonce(ISSUER,args.ticket.payload.nonce),'RESERVED_OR_PARTIAL');
}));
test('REPLAY-D2 same nonce cannot be reused after re-signing a different request or state',()=>sandbox(d=>{
 const ledger=createStudyReplayLedger(d),one=fixture();
 assert.equal(ledger.reserve(one).status,'RESERVED_SHADOW_ONLY');
 const two=fixture({nonce:one.ticket.payload.nonce,issued_at:'2026-11-30T11:58:00.000Z'});
 assert.notEqual(two.ticket.signature,one.ticket.signature);
 assert.equal(ledger.reserve(two).status,'REPLAY_RESERVED');
}));
test('REPLAY-D3 invalid signature never reserves',()=>sandbox(d=>{
 const ledger=createStudyReplayLedger(d),bad=fixture();bad.ticket.signature='0'.repeat(128);
 assert.equal(ledger.reserve(bad).status,'SIGNATURE_INVALID');assert.equal(ledger.inspect(),0);
}));
test('REPLAY-D4 subject, issuer and scope mismatch are rejected before creating files',()=>sandbox(d=>{
 const ledger=createStudyReplayLedger(d),x=fixture();
 assert.equal(ledger.reserve({...x,subject:'different'}).status,'SCOPE_MISMATCH');
 assert.equal(ledger.reserve({...x,trustAnchors:new Map()}).status,'ISSUER_UNTRUSTED');
 assert.equal(ledger.reserve({...x,principal:'wrong'}).status,'SCOPE_MISMATCH');
 assert.equal(ledger.inspect(),0);
}));
test('REPLAY-D5 missing revocation authority fails closed',()=>sandbox(d=>{
 const ledger=createStudyReplayLedger(d),x=fixture();x.revocation.authoritative=false;
 assert.equal(ledger.reserve(x).status,'REVOCATION_UNKNOWN');assert.equal(ledger.inspect(),0);
}));
test('REPLAY-D6 simultaneous attempts cannot both reserve a nonce',()=>sandbox(d=>{
 const ledger=createStudyReplayLedger(d),args=fixture();
 const reports=Array.from({length:64},()=>ledger.reserve(args));
 assert.equal(reports.filter(x=>x.status==='RESERVED_SHADOW_ONLY').length,1);
 assert.equal(reports.filter(x=>x.status==='REPLAY_RESERVED').length,63);
}));
test('REPLAY-D7 truncated or corrupt reservation remains spent rather than reopened',()=>sandbox(d=>{
 const ledger=createStudyReplayLedger(d),x=fixture();
 assert.equal(ledger.reserve(x).status,'RESERVED_SHADOW_ONLY');
 const files=readdirSync(d).filter(x=>x.endsWith('.json'));assert.equal(files.length,1);
 writeFileSync(join(d,files[0]),'{broken and incomplete');
 assert.equal(createStudyReplayLedger(d).reserve(x).status,'REPLAY_RESERVED');
}));
test('REPLAY-D8 outcome never claims effect delivery or human authorization',()=>sandbox(d=>{
 const ledger=createStudyReplayLedger(d),r=ledger.reserve(fixture());
 assert.equal(r.production_enabled,false);
 assert.equal(ledger.delivery_semantics,'AT_MOST_ONCE_ATTEMPT_NOT_EXACTLY_ONCE_EFFECT');
 assert.equal(ledger.writer_scope,'TEST_RESERVATION_NOT_STATEVAULT');
}));
test('REPLAY-D9 durable reservation performs exclusive create and fsync of both file and parent directory',()=>{
 const source=readFileSync(new URL('../scripts/s2aplus-transaction-ledger.mjs',import.meta.url),'utf8');
 assert.match(source,/constants\.O_EXCL/);
 assert.match(source,/writeSync\(fd,observation\);fsyncSync\(fd\);/);
 assert.match(source,/directorySync\(dir\)/);
 assert.match(source,/constants\.O_NOFOLLOW/);
});
test('REPLAY-D10 actual competing Node processes can reserve the same nonce only once',async(t)=>{
 if(process.env.IKANT_SKIP_CROSSPROC_MUTATION==='1'){t.skip('Covered by separately voting native test; physical mutation run is CPU-bounded');return;}
 const {spawn}=await import('node:child_process');
 const {createPublicKey}=await import('node:crypto');
 const {mkdirSync}=await import('node:fs');
 const d=mkdtempSync(join(tmpdir(),'ikant-s2aplus-process-race-'));
 try {
  const ledgerDir=join(d,'ledger');mkdirSync(ledgerDir);
  const x=fixture();
  const config={state:x.state,query:x.query,focusClaimId:x.focusClaimId,principal:x.principal,
    session:x.session,subject:x.subject,now:x.now,ticket:x.ticket,
    publicKey:publicKey.export({format:'pem',type:'spki'})};
  const inputPath=join(d,'signed-ticket.json');writeFileSync(inputPath,JSON.stringify(config));
  const url=new URL('../scripts/s2aplus-transaction-ledger.mjs',import.meta.url).href;
  const program=`import {createStudyReplayLedger} from ${JSON.stringify(url)};
import {readFileSync} from 'node:fs';import {createPublicKey} from 'node:crypto';
const x=JSON.parse(readFileSync(process.argv[1],'utf8'));
const trustAnchors=new Map([[x.ticket.payload.issuer,createPublicKey(x.publicKey)]]);
const revocation={authoritative:true,checkedAt:Date.parse(x.now),usedNonces:new Set(),revokedNonces:new Set()};
console.log(createStudyReplayLedger(process.argv[2]).reserve({...x,trustAnchors,revocation}).status);`;
  const all=await Promise.all(Array.from({length:12},()=>new Promise((resolve,reject)=>{
    const child=spawn(process.execPath,['--input-type=module','-e',program,inputPath,ledgerDir],{stdio:['ignore','pipe','pipe']});
    let out='',err='';child.stdout.on('data',d=>out+=d);child.stderr.on('data',d=>err+=d);
    child.on('error',reject);child.on('close',code=>code===0?resolve(out.trim()):reject(Error(err||`worker failed ${code}`)));
  })));
  assert.equal(all.filter(s=>s==='RESERVED_SHADOW_ONLY').length,1);
  assert.equal(all.filter(s=>s==='REPLAY_RESERVED').length,11);
  assert.equal(createStudyReplayLedger(ledgerDir).inspect(),1);
 }finally{rmSync(d,{recursive:true,force:true})}
});
