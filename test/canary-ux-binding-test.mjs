// Isolated no-grant test: actual read-only owner and ordinary original turn.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {verifyLocalSource} from '../src/session-bootstrap.mjs';
import {createSessionChatRuntime} from '../src/session-chat.mjs';
import {readFocusBinding,deriveSelfLens,cognitiveTurn,readFocusTurnObservation} from '../src/core.mjs';
import {focusContextAddress} from '../src/focus-trust-policy.mjs';
const sha=s=>createHash('sha256').update(s).digest('hex');
const lock=JSON.parse(readFileSync('source-lock.json')),source=verifyLocalSource({directory:process.cwd(),expectedHead:lock.head,sourceLock:lock});
const p='session-chat-local',s='ux-n6-test',rt=createSessionChatRuntime({sourceReceipt:source});
let assertions=0;const ck=(b,label)=>{assert.ok(b,label);assertions++};const eq=(a,b,label)=>{assert.deepEqual(a,b,label);assertions++};
const rows=[{claimId:'beta',statement:'Case Beta has an ordinary independent attestation',sourceId:'beta-source',sourceType:'document',relation:'SUPPORT'},{claimId:'alpha',statement:'Case Alpha shows a disputed operational record',sourceId:'alpha-source',sourceType:'document',relation:'CONTRADICT'}];
const req=(text,requestId='question')=>({text,requestId,session:s,persist:false});
try{
 process.env.IKANT_HOST_K2_PREPARATION='1';process.env.IKANT_FOCUS_MODE='SHADOW';
 let b=rt.focusBinding(req('Explain '+rows[0].statement));eq(b.status,'NO_BINDING','empty state');eq(b.stateSeq,0,'empty seq');eq(b.turn,0,'empty turn');
 for(let i=0;i<rows.length;i++){
  const r=await rt.prepareEvidence({event:'k2_prepare',action:'ADD_EVIDENCE',requestId:'k2-'+i,session:s,persist:false,ack:'CALLER_REQUESTED_LOCAL_HYPOTHESIS_ONLY',data:rows[i]});eq(r.status,'APPLIED','attributed preparation');
 }
 const original=rt.vault.load(p,s), raw='  Explain\t'+rows[0].statement+'  ', normalized='Explain '+rows[0].statement;
 b=rt.focusBinding(req(raw));
 eq(b.status,'BINDING_CANDIDATE_NOT_AUTHORIZED','binding, not grant');eq(b.mode,'SHADOW','mode is observed');eq(b.claimId,'beta','claim');eq(b.request_id,'question','request ID');eq(b.source_head,lock.head,'source');eq(b.session,s,'session');eq(b.principal,p,'principal');
 eq(b.rawRequestSha256,sha(raw),'original text');eq(b.requestSha256,sha(normalized),'Core normalized hash');eq(b.address,focusContextAddress(b),'existing trust address');eq(b.stateSeq,2,'state seq');eq(b.turn,0,'cognitive turn');eq(b.stateSha256,deriveSelfLens(original,{principal:p,session:s}).state_sha256,'original state digest');eq(b.authority,0,'no authority');eq(b.new_turn,false,'not turn');eq(b.answer,null,'no A');eq(b.oneshell,null,'no frame');eq(b.external,'NOT_ATTESTED','no external proof');
 ck(!JSON.stringify(b).includes(rows[0].statement),'no raw claim');eq(rt.focusBinding(req(raw)),b,'stable read');eq(rt.vault.load(p,s),original,'state unchanged');eq(rt.vault.audit(p,s).events,0,'no durable event');
 for(const t of ['Spiega '+rows[0].statement,normalized]){const x=rt.focusBinding(req(t,'candidate-'+t.length));eq(x.claimId,'beta','exact localized request');eq(x.requestSha256,sha(t),'digest');}
 for(const [label,t] of [['compound',normalized+' and '+rows[1].statement],['unrelated','Hello'],['not explanation','Verify '+rows[0].statement],['case change','explain '+rows[0].statement],['partial','Explain Case Beta']]){eq(rt.focusBinding(req(t,'other')).status,'NO_BINDING',label);}
 assert.throws(()=>rt.focusBinding({...req(raw),persist:true}),/FOCUS_BINDING_NOT_AVAILABLE/);assertions++;
 assert.throws(()=>rt.focusBinding({...req(raw),requestId:'k2-0'}),/FOCUS_BINDING_REQUEST_USED/);assertions++;
 assert.throws(()=>rt.focusBinding({...req(raw),ticket:{}}),/LOCAL_UNDECLARED_ARGUMENT/);assertions++;
 const noSource=createSessionChatRuntime();try{assert.throws(()=>noSource.focusBinding(req(raw)),/FOCUS_BINDING_NOT_AVAILABLE/);assertions++;}finally{noSource.close();}
 delete process.env.IKANT_HOST_K2_PREPARATION;assert.throws(()=>rt.focusBinding(req(raw)),/FOCUS_BINDING_NOT_AVAILABLE/);assertions++;
 // No real CANARY profile or grant is installed. Exercise the original Core's
 // configured-mode predicate alone in an isolated no-key process; no authorization.
 process.env.IKANT_FOCUS_MODE='CANARY';const c=rt.focusBinding(req(raw));eq(c.mode,'CANARY','requested mode only');eq(c.address,b.address,'same address');
 const x=await cognitiveTurn({text:raw,state:original,principal:p,session:s,requestId:'no-grant'});eq(x.result.plan.mode,'VERIFY','baseline remains VERIFY without grant');eq(readFocusTurnObservation(x.result),null,'no false selection');eq(x.result.receipt.request_sha256,b.requestSha256,'actual Core receipt hash');eq(rt.vault.load(p,s),original,'isolated core did not commit');
 process.env.IKANT_FOCUS_MODE='SHADOW';process.env.IKANT_HOST_K2_PREPARATION='1';
 const turn=await rt.turn(req(raw));eq(turn.status,'PASS_SCOPED','normal turn');eq(turn.receipt.seq,3,'single new state seq');eq(turn.receipt.turn,1,'single new turn');eq(turn.answer,turn.oneshell.slots.A,'A unchanged');eq(turn.answer,turn.visual.slots.A,'visual parity');eq(turn.receipt.request_sha256,b.requestSha256,'original dispatch digest');ck(!Object.hasOwn(turn,'focus_selection'),'no false effect');
 assert.throws(()=>rt.focusBinding(req(raw)),/FOCUS_BINDING_REQUEST_USED/);assertions++;
 const after=rt.focusBinding(req(raw,'fresh'));eq(after.stateSeq,3,'fresh state');ck(after.stateSha256!==b.stateSha256&&after.address!==b.address,'stale publication invalidated');
 console.log(JSON.stringify({assertions,scope:'LOCAL_EPHEMERAL_OWNER_NO_GRANT',positive_canary:'NOT_RUN',actual_turns:1,preflight_commits:0}));
}finally{rt.close();}
