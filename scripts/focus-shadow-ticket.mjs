/**
 * Slice 2A: read-only focus attestation experiment.
 * Cryptographic signature authenticates a configured *test issuer key*, never a
 * human/enterprise principal by itself. Neither ticket nor shadow output is
 * consumed by cognitiveTurn or StateVault, and neither grants a permission.
 */
import {createHash, createPublicKey, verify as verifySignature} from 'node:crypto';
import {deriveSelfLens, evaluateFocusGateHypothesis, evaluateCausalLesion, understandIntent} from '../src/core.mjs';

export const SHADOW_SCHEMA='ikant-focus-shadow/1';
export const TICKET_SCHEMA='ikant-focus-study-ticket/1';
const HEX=/^[0-9a-f]{64}$/;
const IDENT=/^[a-zA-Z0-9][a-zA-Z0-9:_.-]{0,95}$/;
const sha=s=>createHash('sha256').update(s).digest('hex');
export function canonical(value){
 if(Array.isArray(value))return '['+value.map(canonical).join(',')+']';
 if(value && typeof value==='object'){
  if(Object.getPrototypeOf(value)!==Object.prototype)throw new TypeError('canonical object prototype invalid');
  return '{'+Object.keys(value).sort().map(k=>JSON.stringify(k)+':'+canonical(value[k])).join(',')+'}';
 }
 if(value===null||typeof value==='string'||typeof value==='number'&&Number.isFinite(value)||typeof value==='boolean')return JSON.stringify(value);
 throw new TypeError('canonical value invalid');
}
export const digest=sha;
export const TICKET_FIELDS=Object.freeze(['schema','issuer','subject','principal','session','claim_id','state_sha256','state_seq','request_sha256','nonce','issued_at','expires_at','purpose']);
const exact=(x,fields)=>x!==null&&typeof x==='object'&&!Array.isArray(x)&&Object.getPrototypeOf(x)===Object.prototype&&Object.keys(x).length===fields.length&&fields.every(k=>Object.hasOwn(x,k));
function result(status,baseline,focus=null,experimental=null){return Object.freeze({schema:SHADOW_SCHEMA,status,baseline_mode:baseline,candidate_gate_mode:experimental,
 focus:focus?Object.freeze({...focus,authorized:false}):null,real_turn_mode_changed:false,writer_count_added:0,permission_granted:false,
 human_authorization_attested:false,scientific_benefit:'NOT_MEASURED',production_enabled:false});}

/** A verified Ed25519 signature is a test of bytes, not a proof of issuer policy. */
export function examineShadowTicket({ticket,trustAnchors,revocation,subject,principal,session,state,query,focusClaimId,now}){
 if(!ticket||!exact(ticket,['payload','signature'])||!exact(ticket.payload,TICKET_FIELDS)||typeof ticket.signature!=='string'||!/^[0-9a-f]{128}$/.test(ticket.signature))return 'TICKET_MALFORMED';
 const p=ticket.payload;
 if(p.schema!==TICKET_SCHEMA||p.purpose!=='shadow:focus'||!
   [p.issuer,p.subject,p.principal,p.session,p.claim_id,p.nonce].every(x=>typeof x==='string'&&IDENT.test(x))||
   ![p.state_sha256,p.request_sha256].every(x=>typeof x==='string'&&HEX.test(x))||
   !Number.isSafeInteger(p.state_seq)||p.state_seq<0||
   typeof p.issued_at!=='string'||typeof p.expires_at!=='string')return 'TICKET_MALFORMED';
 if(p.subject!==subject||p.principal!==principal||p.session!==session||p.claim_id!==focusClaimId)return 'SCOPE_MISMATCH';
 if(!revocation||revocation.authoritative!==true||!(revocation.revokedNonces instanceof Set)||!(revocation.usedNonces instanceof Set)||!Number.isFinite(revocation.checkedAt)||Math.abs(revocation.checkedAt-Date.parse(now))>30_000)return 'REVOCATION_UNKNOWN';
 if(revocation.revokedNonces.has(p.nonce))return 'REVOKED';
 if(revocation.usedNonces.has(p.nonce))return 'REPLAY';
 const time=Date.parse(now),issued=Date.parse(p.issued_at),expires=Date.parse(p.expires_at);
 if(!Number.isFinite(time)||!Number.isFinite(issued)||!Number.isFinite(expires)||issued>expires||expires-issued>24*3600e3)return 'TIME_INVALID';
 if(time<issued)return 'NOT_YET_VALID';
 if(time>=expires)return 'EXPIRED';
 if(!trustAnchors||!(trustAnchors instanceof Map)||!trustAnchors.has(p.issuer))return 'ISSUER_UNTRUSTED';
 let valid=false;
 try { const configured=trustAnchors.get(p.issuer);const key=configured?.type==='public'?configured:createPublicKey(configured);
   valid=key.asymmetricKeyType==='ed25519'&&verifySignature(null,Buffer.from(canonical(p)),key,Buffer.from(ticket.signature,'hex'));
 }catch{return 'SIGNATURE_INVALID'}
 if(!valid)return 'SIGNATURE_INVALID';
 if(p.request_sha256!==sha(query))return 'REQUEST_CHANGED';
 const lens=deriveSelfLens(state,{principal,session,now});
 if(p.state_seq!==lens.seq||p.state_sha256!==lens.state_sha256)return 'STATE_CHANGED';
 return 'CRYPTOGRAPHICALLY_BOUND_SHADOW_ONLY';
}

/** Compares real baseline and one hypothesis; never returns an authorization. */
export function compareShadowFocus({state,query,principal,session,subject,focusClaimId,ticket,trustAnchors,revocation,now}){
 const intent=understandIntent(query);
 const input={state,intent,psyche:state.psyche,now};
 const actual=evaluateCausalLesion(input);
 const baseline=actual.mode;
 const examined=examineShadowTicket({ticket,trustAnchors,revocation,subject,principal,session,state,query,focusClaimId,now});
 if(examined!=='CRYPTOGRAPHICALLY_BOUND_SHADOW_ONLY')return result(examined,baseline);
 const lens=deriveSelfLens(state,{principal,session,now,query,focusClaimId});
 // This is a local, exact-statement binding; no semantic paraphrase claim.
 if(lens.focus.status!=='LOCAL_EXACT_MATCH_NOT_AUTHORIZED')return result('SEMANTICALLY_UNRESOLVED',baseline,lens.focus);
 const c=evaluateFocusGateHypothesis(input,{focusClaimId,localBinding:lens.focus.local_binding});
 if(c.status!=='LOCAL_HYPOTHETICAL_ONLY')return result('HYPOTHESIS_INELIGIBLE',baseline,lens.focus);
 // The hypothetical gate may differ from actual full-turn mode. The comparison
 // is explicitly local-mode only; don't treat it as an executable decision.
 return result('SHADOW_COMPARISON_ONLY',baseline,lens.focus,c.counterfactual_gate_mode);
}

/** Competent simple baseline: signature and scope aware, but global mode unchanged. */
export function simpleSignedBaseline(input){
 const {state,query,principal,session,subject,focusClaimId,ticket,trustAnchors,revocation,now}=input;
 const baseline=evaluateCausalLesion({state,intent:understandIntent(query),psyche:state.psyche,now}).mode;
 const status=examineShadowTicket({ticket,trustAnchors,revocation,subject,principal,session,state,query,focusClaimId,now});
 return Object.freeze({status:status==='CRYPTOGRAPHICALLY_BOUND_SHADOW_ONLY'?'SIGNED_GLOBAL_BASELINE':status,mode:baseline,
  permission_granted:false,real_turn_mode_changed:false});
}
