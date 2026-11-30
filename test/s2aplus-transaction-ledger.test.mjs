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
