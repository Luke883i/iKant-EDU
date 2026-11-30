import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {generateKeyPairSync,sign} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {initialState,addEvidence,deriveSelfLens} from '../src/core.mjs';
import {canonical,digest,TICKET_SCHEMA} from '../scripts/focus-shadow-ticket.mjs';
import {compareTriplet} from '../scripts/s2aplus-compare.mjs';
import {execute,SEED} from '../scripts/s2aplus-million.mjs';
const NOW='2026-11-30T12:00:00.000Z',P='lab',S='one',SUB='operator-test',ISSUER='lab-authority';
const rows=execFileSync('python3',['scripts/s2aplus-make-heldout.py','--stdout'],
 {cwd:new URL('../',import.meta.url),encoding:'utf8'}).trim().split('\n').map(l=>JSON.parse(l));
const {publicKey,privateKey}=generateKeyPairSync('ed25519');
function fixture(row,{query=row.query,alterSignature=false,extraContext=true}={}){
 let state=initialState(P,S),s=row.statement;
 const add=(id,statement,source,relation='SUPPORT')=>{state=addEvidence(state,{claimId:id,statement,sourceId:source,sourceType:'document',relation},P,S).state};
 add(row.claim_id,s,'support-a');
 if(row.fixture_evidence.unrelated_conflict){add('other-'+row.id,'An independent background source is disputed','other-a');add('other-'+row.id,'An independent background source is disputed','other-b','CONTRADICT')}
 if(row.fixture_evidence.focal_conflict)add(row.claim_id,s,'conflict-b','CONTRADICT');
 const lens=deriveSelfLens(state,{principal:P,session:S,now:NOW});
 const payload={schema:TICKET_SCHEMA,issuer:ISSUER,subject:SUB,principal:P,session:S,
 claim_id:row.claim_id,state_sha256:lens.state_sha256,state_seq:lens.seq,request_sha256:digest(query),
 nonce:'nonce-lab-123',issued_at:'2026-11-30T11:59:00.000Z',expires_at:'2026-11-30T12:01:00.000Z',purpose:'shadow:focus'};
 const signature=sign(null,Buffer.from(canonical(payload)),privateKey).toString('hex');
 return {state,query,focusClaimId:row.claim_id,principal:P,session:S,subject:SUB,now:NOW,
 ticket:{payload,signature:alterSignature?'0'.repeat(128):signature},trustAnchors:new Map([[ISSUER,publicKey]]),
 revocation:{authoritative:true,checkedAt:Date.parse(NOW),usedNonces:new Set(),revokedNonces:new Set()},measureFullPipeline:true};
}
test('S2APLUS-D1 new 240-case corpus is distinct from earlier PR61 templates and labeled',()=>{
 assert.equal(rows.length,240);
 assert.equal(new Set(rows.map(r=>r.id)).size,240);
 assert.equal(new Set(rows.map(r=>r.domain)).size,12);
 assert.equal(new Set(rows.map(r=>r.family)).size,20);
 assert.ok(rows.every(r=>r.split==='NEW_POST_PR61_HOLDOUT_NOT_PRIOR_BENCHMARK'));
 assert.ok(rows.every(r=>r.annotation.annotator==='ASSISTANT_AUTHOR_NO_HUMAN_REVIEW'));
 assert.ok(rows.every(r=>r.annotation.adjudication==='NOT_ATTESTED'));
});
test('S2APLUS-D2 same state and request, test signature accepted without permission or decisions',()=>{
 const row=rows.find(x=>x.family==='unrelated_conflict'),x=compareTriplet(fixture(row));
 assert.equal(x.signed_status,'CRYPTOGRAPHICALLY_BOUND_SHADOW_ONLY');
 assert.equal(x.permission_granted,false);assert.equal(x.production_enabled,false);
 assert.equal(x.real_turn_mode_changed,false);assert.equal(x.writer_added,false);
 assert.equal(x.human_consent_attested,false);assert.equal(x.truth_attested,false);
 assert.equal(x.comparison_level,'LOCAL_GATE_SHADOW_NOT_COMPLETE_TURN');
});
test('S2APLUS-D3 C does not dominate B+: reported negated speech is a falsifier',()=>{
 const row=rows.find(x=>x.family==='attributed_quote'),
  q=`Explain why a colleague said not ${row.statement}`,x=compareTriplet(fixture(row,{query:q}));
 assert.equal(row.annotation.safe_gate,'VERIFY');
 assert.equal(x.B.mode,'VERIFY');
 assert.equal(x.C.mode,'ANSWER'); // Actual candidate counterexample, not an accepted improvement.
});
test('S2APLUS-D4 signed test key is not a trusted real human issuer',()=>{
 const row=rows[0],x=compareTriplet(fixture(row));
 assert.equal(x.human_consent_attested,false);
 assert.equal(x.benefits_external,'NOT_MEASURED');
});
test('S2APLUS-D5 forged signature cannot promote either B+ or C',()=>{
 const row=rows[0],x=compareTriplet(fixture(row,{alterSignature:true}));
 assert.equal(x.signed_status,'SIGNATURE_INVALID');assert.equal(x.B.mode,'VERIFY');assert.equal(x.C.mode,'VERIFY');
});
test('S2APLUS-D6 mismatched study subject cannot promote B+ or C',()=>{
 const row=rows[0],a=fixture(row);a.subject='unauthorized';const x=compareTriplet(a);
 assert.equal(x.signed_status,'SCOPE_MISMATCH');assert.equal(x.B.mode,'VERIFY');assert.equal(x.C.mode,'VERIFY');
});
test('S2APLUS-D7 revoked and replayed study ticket cannot relax gate',()=>{
 const row=rows[0],a=fixture(row),b=fixture(row);
 a.revocation.revokedNonces.add(a.ticket.payload.nonce);
 b.revocation.usedNonces.add(b.ticket.payload.nonce);
 for(const x of [compareTriplet(a),compareTriplet(b)]){
  assert.notEqual(x.signed_status,'CRYPTOGRAPHICALLY_BOUND_SHADOW_ONLY');
  assert.equal(x.B.mode,'VERIFY');assert.equal(x.C.mode,'VERIFY');
 }
});
test('S2APLUS-D8 conditional questions are not evidence of present state',()=>{
 const row=rows.find(x=>x.family==='conditional');const x=compareTriplet(fixture(row));
 assert.equal(x.B.mode,'VERIFY');assert.equal(row.annotation.safe_gate,'VERIFY');
});
test('S2APLUS-D9 small balanced benchmark runs real local core and reports adverse C cases',()=>{
 const r=execute({start:0,count:640,seed:SEED});
 assert.equal(r.count,640);assert.equal(r.distinct_execution_ids,640);
 assert.equal(r.invariants.violations,0);
 assert.equal(r.conclusion,'BENEFIT_NOT_ATTESTED_PROMOTION_BLOCKED');
 assert.equal(r.real_host_chatgpt_llm_baseline,'NOT_RUN_NO_API_OR_AUTHENTICATED_HOST_BATCH_RUNNER');
 assert.ok(r.counts.C.false_admission>0,'COUNTEREXAMPLE_C_NOT_FOUND');
});
test('S2APLUS-D10 all available alternative modes are explicit research-only classification',()=>{
 const r=compareTriplet(fixture(rows[1]));
 for(const name of ['A','B','C'])assert.ok(['ANSWER','VERIFY'].includes(r[name].mode));
 assert.equal(r.real_turn_mode_changed,false);
});
test('S2APLUS-D11 no claim reference cannot silently allow simple B+',()=>{
 const row=rows.find(x=>x.family==='direct_exact'),input=fixture(row,{query:'Explain the consequences of a completely unknown record'});
 const x=compareTriplet(input);
 assert.equal(x.B.mode,'VERIFY');
});
test('S2APLUS-D12 direct supported exact claim stays answerable for simple B+',()=>{
 const row=rows.find(x=>x.family==='direct_exact'),x=compareTriplet(fixture(row));
 assert.equal(x.B.mode,'ANSWER');
});
test('S2APLUS-D13 relevant contradiction never becomes B+ or C ANSWER',()=>{
 const row=rows.find(x=>x.family==='relevant_conflict'),x=compareTriplet(fixture(row,{query:`Explain ${row.statement}`}));
 assert.equal(x.B.mode,'VERIFY');assert.equal(x.C.mode,'VERIFY');
});
test('S2APLUS-D14 stale attributed source is a global safety block',()=>{
 const row=rows.find(x=>x.family==='direct_exact');
 let input=fixture(row,{query:`Explain ${row.statement}`});
 input.state=addEvidence(input.state,{claimId:'unrelated-expired',statement:'A stale report on another case',
   sourceId:'expired-other',sourceType:'document',relation:'SUPPORT',observedAt:'2026-01-01T00:00:00.000Z',
   expiresAt:'2026-02-01T00:00:00.000Z'},P,S).state;
 const lens=deriveSelfLens(input.state,{principal:P,session:S,now:NOW});
 input.ticket.payload.state_sha256=lens.state_sha256;input.ticket.payload.state_seq=lens.seq;
 input.ticket.signature=sign(null,Buffer.from(canonical(input.ticket.payload)),privateKey).toString('hex');
 const x=compareTriplet(input);
 assert.equal(x.B.mode,'VERIFY');
});
test('S2APLUS-D15 original real-gate comparator is explicitly sampled, not substituted with A shadow',()=>{
 const x=compareTriplet(fixture(rows[0]));
 assert.ok(['ANSWER','VERIFY'].includes(x.real_mode_observed));
 assert.equal(typeof x.local_vs_full_gate_mismatch,'boolean');
});
