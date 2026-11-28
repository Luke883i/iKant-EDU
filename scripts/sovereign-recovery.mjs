// Independent post-crash determination: never synthesize another candidate.
// The producer cannot choose recovery status; it is derived from signed SQLite
// readback and the reviewer's already-signed intent. No new cognitive writer.
import {createHash,createPublicKey,verify} from 'node:crypto';
import {verifyOriginAttestation} from './sovereign-state-reader.mjs';
import {reviewGovernance} from './verify-governance.mjs';
const hash=x=>createHash('sha256').update(x).digest('hex');
const canon=x=>JSON.stringify(x,(k,v)=>v&&typeof v==='object'&&!Array.isArray(v)
 ? Object.fromEntries(Object.entries(v).sort(([a],[b])=>a.localeCompare(b))):v);
const need=(ok,msg)=>{if(!ok)throw Error(msg);};
export function planExactRecovery({
 scope,packet,permit,attestation,trustedOriginPublicKeyPem,
 trustedWitnessPublicKeyPem,trustedOperatorPublicKeyPem,
 expectedPolicyId,minRevision
}={}){
 need(packet&&permit?.event&&typeof permit.signature_base64==='string'&&
   typeof trustedWitnessPublicKeyPem==='string','RECOVERY_ORIGINAL_PACKET_REQUIRED');
 const obs=verifyOriginAttestation({attestation,trustedPublicKeyPem:trustedOriginPublicKeyPem,scope});
 const e=permit.event,key=createPublicKey(trustedWitnessPublicKeyPem);
 need(key.asymmetricKeyType==='ed25519'&&
   verify(null,Buffer.from('IKANT_WITNESS_V1\0'+canon(e)),key,
      Buffer.from(permit.signature_base64,'base64')),'RECOVERY_WITNESS_SIGNATURE_INVALID');
 const proof=packet.proof;
 need(e.schema==='ikant-governance-witness-checkpoint/1'&&e.scope===scope&&
   proof?.scope===scope&&e.policy_id===expectedPolicyId&&
   e.policy_id===proof.policy_id&&e.request_id===proof.request_id&&
   e.policy_revision===proof.policy_revision&&e.policy_revision>=minRevision&&
   e.decision_sha256===hash(canon(proof))&&
   e.before_state_sha256===hash(canon(packet.before))&&
   e.after_state_sha256===hash(canon(packet.after))&&
   Number.isSafeInteger(e.index)&&e.index>=1&&
   packet.before?.seq+1===packet.after?.seq,
   'RECOVERY_ORIGINAL_TRANSITION_MISMATCH');
 const independent=reviewGovernance({trustedKeyPem:trustedOperatorPublicKeyPem,
   policyEnvelope:packet.policyEnvelope,before:packet.before,after:packet.after,
   request:packet.request,answer:packet.answer,receipt:packet.receipt,proof,
   expectedPolicyId,minRevision});
 need(independent.status==='VERIFIED_SCOPED'&&independent.decision==='ADMIT_ATTRIBUTED',
   'RECOVERY_NOT_ORIGINALLY_AUTHORIZED');
 let outcome=null;
 if(obs.witness_index===e.index-1&&
    obs.state_sha256===e.before_state_sha256&&
    obs.witness_checkpoint_sha256===e.previous_checkpoint_sha256&&
    obs.seq===packet.before.seq)outcome='REPLAY_EXACT';
 if(obs.witness_index===e.index&&
    obs.state_sha256===e.after_state_sha256&&
    obs.witness_checkpoint_sha256===hash(canon(e))&&
    obs.seq===packet.after.seq)outcome='ALREADY_COMMITTED';
 need(outcome!==null,'RECOVERY_FORK_OR_MISSING_STATE');
 return Object.freeze({schema:'ikant-recovery-plan/1',status:outcome,
   scope,request_id:proof.request_id,index:e.index,
   transition_sha256:hash(canon(e)),signed_origin_sha256:hash(canon(attestation)),
   double_commit_allowed:false,source:'INDEPENDENT_READONLY_SIGNED_READBACK',
   external_deployment:'NOT_ATTESTED'});
}
export function replayExactAuthorizedTransition({vault,principal,session,packet,permit,plan}={}){
 need(plan?.schema==='ikant-recovery-plan/1'&&plan.status==='REPLAY_EXACT'&&
    plan.scope===principal+':'+session&&
    plan.request_id===packet?.proof?.request_id&&
    plan.transition_sha256===hash(canon(permit?.event)),
    'RECOVERY_REPLAY_NOT_AUTHORIZED');
 // Exactly the old authorized state, same policy decision and same reviewer permit.
 // All StateVault.commit signature, monotonic index and atomic fence gates stay voting.
 const result=vault.commit(principal,session,packet.after,{
   durable:true,eventType:'GOVERNED_TURN',
   witnessPermit:permit,governanceProof:packet.proof
 });
 need(result.status==='SQLITE_READBACK','RECOVERY_WRITER_READBACK_FAILED');
 return Object.freeze({status:'REPLAYED_EXACTLY_ONCE',request_id:plan.request_id,
   index:plan.index,writer_status:result.status});
}
