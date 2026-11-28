// Pure, source-visible writer-side verifier for explicit witness-fenced scopes.
// No provider, core, reviewer ledger, mutable session state, or network imports.
import {createHash,createPublicKey,verify} from 'node:crypto';
const sha=x=>createHash('sha256').update(x).digest('hex');
const canon=x=>JSON.stringify(x,(k,v)=>v&&typeof v==='object'&&!Array.isArray(v)
 ? Object.fromEntries(Object.entries(v).sort(([a],[b])=>a.localeCompare(b))):v);
export const governanceHash=canonValue=>sha(canon(canonValue));
const DOMAIN='IKANT_WITNESS_V1\0';
const requireTrue=(ok,msg)=>{if(!ok)throw Error(msg);};
function trustedKey(pem){
 let key;try{key=createPublicKey(pem);}catch{throw Error('WRITER_FENCE_KEY_INVALID');}
 requireTrue(key.asymmetricKeyType==='ed25519','WRITER_FENCE_KEY_INVALID');
 return key;
}
function checkedEvent(envelope,key){
 const e=envelope?.event,signature=envelope?.signature_base64;
 requireTrue(e&&typeof signature==='string'&&
  verify(null,Buffer.from(DOMAIN+canon(e)),key,Buffer.from(signature,'base64')),
  'WRITER_FENCE_SIGNATURE_INVALID');
 return e;
}
export function verifyFenceGenesis({trustedPublicKeyPem,genesis,scope,initialState}){
 const key=trustedKey(trustedPublicKeyPem),e=checkedEvent(genesis,key);
 const fingerprint=sha(key.export({type:'spki',format:'der'}));
 requireTrue(e.schema==='ikant-witness-genesis/1'&&e.scope===scope&&
  e.witness_key_sha256===fingerprint&&
  e.genesis_state_sha256===governanceHash(initialState)&&
  typeof e.policy_id==='string'&&/^[\w-]{2,80}$/.test(e.policy_id)&&
  Number.isSafeInteger(e.minimum_revision)&&e.minimum_revision>=1,
  'WRITER_FENCE_GENESIS_MISMATCH');
 return Object.freeze({policyId:e.policy_id,minimumRevision:e.minimum_revision,
  witnessKeySha256:fingerprint,stateSha256:e.genesis_state_sha256,
  checkpointSha256:'GENESIS:'+governanceHash(e)});
}
export function verifyFenceCommit({fence,permit,proof,prior,next}){
 const key=trustedKey(fence.witness_public_key),e=checkedEvent(permit,key);
 const fingerprint=sha(key.export({type:'spki',format:'der'}));
 requireTrue(e.schema==='ikant-governance-witness-checkpoint/1'&&
  e.witness_key_sha256===fingerprint&&
  e.scope===fence.scope&&e.policy_id===fence.policy_id&&
  Number.isSafeInteger(e.index)&&e.index===fence.last_index+1&&
  e.previous_checkpoint_sha256===fence.last_checkpoint_sha256&&
  e.before_state_sha256===governanceHash(prior)&&
  e.before_state_sha256===fence.last_state_sha256&&
  e.after_state_sha256===governanceHash(next)&&
  e.decision_sha256===governanceHash(proof)&&
  e.request_id===proof?.request_id&&
  e.policy_revision===proof?.policy_revision&&
  Number.isSafeInteger(e.policy_revision)&&
  e.policy_revision>=fence.minimum_revision&&
  proof.decision==='ADMIT_ATTRIBUTED'&&proof.scope===fence.scope&&
  proof.policy_id===fence.policy_id,
  'WRITER_FENCE_TRANSITION_INVALID');
 return Object.freeze({event:e,newCheckpointSha256:governanceHash(e)});
}
