/** Candidate: operator-owned trust boundary, never an identity provider.
 * This module gives no caller-supplied public key or natural-language authority.
 * Real authorization must be witnessed by the operator outside this package.
 */
import {createHash, createPublicKey, verify as verifySignature} from 'node:crypto';
import {mkdirSync, lstatSync, openSync, writeSync, fsyncSync, closeSync, constants, readFileSync} from 'node:fs';
import {join, resolve} from 'node:path';

const IDENT=/^[A-Za-z0-9][A-Za-z0-9_.:-]{0,95}$/;
const HEX=/^[0-9a-f]{64}$/;
const MODES=new Set(['OFF','SHADOW','CANARY']);
const exact=(x,fields)=>x!==null&&typeof x==='object'&&!Array.isArray(x)&&Object.getPrototypeOf(x)===Object.prototype&&Object.keys(x).sort().join('|')===[...fields].sort().join('|');
const ticketFields=Object.freeze(['schema','issuer','subject','principal','session','audience','claim_id','state_sha256','state_seq','request_sha256','nonce','issued_at','expires_at','purpose']);
const releaseFields=Object.freeze(['schema','issuer','scope','revision','source_head','benefit_evidence_sha256','issued_at','expires_at']);
const consentFields=Object.freeze(['schema','issuer','subject','principal','session','claim_id','audience','issued_at','expires_at']);
export const sha256=text=>createHash('sha256').update(text).digest('hex');
export function canonical(value){
 if(value===null||typeof value==='string'||typeof value==='boolean'||typeof value==='number'&&Number.isFinite(value))return JSON.stringify(value);
 if(Array.isArray(value))return '['+value.map(canonical).join(',')+']';
 if(value&&typeof value==='object'&&Object.getPrototypeOf(value)===Object.prototype)
  return '{'+Object.keys(value).sort().map(k=>JSON.stringify(k)+':'+canonical(value[k])).join(',')+'}';
 throw new TypeError('UNSUPPORTED_CANONICAL_TYPE');
}
function pemEnv(name){
 const value=process.env[name];
 if(!value||value.length>8192||!/^[A-Za-z0-9+/]+={0,2}$/.test(value))return null;
 const decoded=Buffer.from(value,'base64');
 if(decoded.toString('base64')!==value||decoded.length>4096)return null;
 try {const key=createPublicKey(decoded.toString('utf8'));return key.asymmetricKeyType==='ed25519'?key:null;}catch{return null;}
}
export function deploymentMode(){const m=process.env.IKANT_FOCUS_MODE??'SHADOW';return MODES.has(m)?m:'SHADOW';}
function signatureOK(wrapper,fields,purpose,key){
 if(!key||!exact(wrapper,['payload','signature'])||!exact(wrapper.payload,fields)||typeof wrapper.signature!=='string'||!/^[a-f0-9]{128}$/.test(wrapper.signature))return false;
 const p=wrapper.payload;
 if(p.purpose!==undefined&&p.purpose!==purpose)return false;
 try{return verifySignature(null,Buffer.from(canonical(p)),key,Buffer.from(wrapper.signature,'hex'));}catch{return false;}
}
function currentTime(now){const t=Date.parse(now);return Number.isFinite(t)?t:NaN;}
function periodOK(payload,now,maxDurationMs=120000){
 const a=currentTime(payload.issued_at),b=currentTime(payload.expires_at),t=currentTime(now);
 return Number.isFinite(t)&&Number.isFinite(a)&&Number.isFinite(b)&&a<=t+1000&&b>t&&b>a&&b-a<=maxDurationMs;
}
function deny(code){return Object.freeze({allowed:false,status:code,authority:'NONE',release:false});}

/** No requested trust roots; keys are taken from the process owner's configuration.
 * A caller may name a claim, but naming a claim never establishes authorization.
 */
export function inspectFocusAuthorization({ticket,consent,release,principal,session,subject,claimId,
 audience,requestSha256,stateSha256,stateSeq,now,revocations,reservation,sourceHead}={}){
 if(deploymentMode()!=='CANARY'||process.env.IKANT_FOCUS_CANARY_OPERATOR_ACK!=='REVIEWED_RELEASE_APPROVED'
    ||process.env.IKANT_FOCUS_CANARY_ENABLED!=='1')return deny('CANARY_NOT_OPERATOR_ENABLED');
 const ticketKey=pemEnv('IKANT_FOCUS_ISSUER_PUBLIC_KEY_B64'),consentKey=pemEnv('IKANT_FOCUS_CONSENT_PUBLIC_KEY_B64'),releaseKey=pemEnv('IKANT_FOCUS_RELEASE_PUBLIC_KEY_B64');
 if(!ticketKey||!consentKey||!releaseKey)return deny('TRUST_ROOT_UNAVAILABLE');
 if(!signatureOK(ticket,ticketFields,'decision:focus',ticketKey)||!signatureOK(consent,consentFields,null,consentKey)||!signatureOK(release,releaseFields,null,releaseKey))return deny('SIGNATURE_INVALID');
 const p=ticket.payload,c=consent.payload,r=release.payload;
 if(p.schema!=='ikant-focus-authorization/1'||c.schema!=='ikant-focus-consent/1'||r.schema!=='ikant-focus-release/1'||
    p.purpose!=='decision:focus'||p.issuer!==process.env.IKANT_FOCUS_TRUSTED_ISSUER||c.issuer!==process.env.IKANT_FOCUS_CONSENT_ISSUER||
    r.issuer!==process.env.IKANT_FOCUS_RELEASE_ISSUER||r.scope!=='focus:decision'||r.revision!=='CANARY_APPROVED_BY_EXTERNAL_OWNER'||
    !(/^[a-f0-9]{40}$/.test(sourceHead??''))||r.source_head!==sourceHead||!HEX.test(r.benefit_evidence_sha256))return deny('ISSUER_OR_RELEASE_SCOPE');
 if(![p.issuer,p.subject,p.principal,p.session,p.claim_id,p.nonce].every(x=>typeof x==='string'&&IDENT.test(x))||
    ![p.state_sha256,p.request_sha256].every(x=>typeof x==='string'&&HEX.test(x))||
    !Number.isSafeInteger(p.state_seq)||p.state_seq<0)return deny('MALFORMED_SCOPE');
 if(p.principal!==principal||p.session!==session||p.subject!==subject||p.claim_id!==claimId||
    p.audience!==audience||p.audience!==process.env.IKANT_FOCUS_AUDIENCE||p.request_sha256!==requestSha256||
    p.state_sha256!==stateSha256||p.state_seq!==stateSeq||
    c.subject!==subject||c.principal!==principal||c.session!==session||c.claim_id!==claimId||c.audience!==audience)
    return deny('SUBJECT_SCOPE_MISMATCH');
 if(!periodOK(p,now)||!periodOK(c,now,24*60*60*1000)||!periodOK(r,now,24*60*60*1000))return deny('EXPIRED_OR_CLOCK_INVALID');
 if(!revocations||typeof revocations.check!=='function'||!Number.isFinite(Date.parse(revocations.authoritativeThrough))||
    Date.parse(revocations.authoritativeThrough)<=Date.parse(now))return deny('REVOCATION_UNKNOWN');
 let revoked;
 try{revoked=revocations.check({issuer:p.issuer,nonce:p.nonce,principal,session,subject,claimId});}
 catch{return deny('REVOCATION_UNAVAILABLE');}
 if(revoked!==false)return deny('REVOKED_OR_UNKNOWN');
 if(!reservation||typeof reservation.reserve!=='function')return deny('NONCE_RESERVATION_UNAVAILABLE');
 try{if(reservation.reserve(p.issuer,p.nonce)!=='RESERVED')return deny('REPLAY_OR_RESERVATION_FAILURE');}
 catch{return deny('REPLAY_OR_RESERVATION_FAILURE');}
 return Object.freeze({allowed:true,status:'CRYPTOGRAPHIC_RELEASE_AND_CONSENT_BOUND',authority:'OPERATOR_CONFIGURATION_PLUS_SIGNED_ARTIFACTS',release:true});
}
/** Local durable at-most-once attempt log. It cannot certify effect exactly once.
 * A failed partial write must never be treated as an unused nonce.
 */
export function createNonceReservation({directory}){
 if(typeof directory!=='string'||!directory.startsWith('/')||directory.length>400)throw Error('TRUSTED_DIRECTORY_REQUIRED');
 const dir=resolve(directory);mkdirSync(dir,{recursive:true,mode:0o700});
 if(!lstatSync(dir).isDirectory()||lstatSync(dir).isSymbolicLink())throw Error('NONCE_DIR_UNSAFE');
 return Object.freeze({reserve(issuer,nonce){
   if(!IDENT.test(issuer)||!IDENT.test(nonce))throw Error('NONCE_SCOPE_INVALID');
   const path=join(dir,sha256(canonical({issuer,nonce}))+'.reservation');
   let fd;
   try{fd=openSync(path,constants.O_WRONLY|constants.O_CREAT|constants.O_EXCL|constants.O_NOFOLLOW,0o600);}
   catch(e){if(e.code==='EEXIST')return 'REPLAY';throw e;}
   try{const b=Buffer.from('RESERVED_ATTEMPT_ONLY\n');writeSync(fd,b);fsyncSync(fd);}finally{closeSync(fd);}
   const df=openSync(dir,constants.O_RDONLY|constants.O_DIRECTORY);
   try{fsyncSync(df)}finally{closeSync(df)}
   return 'RESERVED';
  }});
}

/** Fail-closed deployment witness: revocations are a signed snapshot from a
 * separately pinned operator key, never data supplied by a user request.
 * No network fetch, cache or fallback to an absent deny list is permitted.
 */
export function readOperatorTrustWitnesses(){
 const path=process.env.IKANT_FOCUS_REVOCATION_FILE,folder=process.env.IKANT_FOCUS_NONCE_DIR;
 if(deploymentMode()!=='CANARY'||!path||!path.startsWith('/')||!folder||!folder.startsWith('/'))return null;
 const key=pemEnv('IKANT_FOCUS_REVOCATION_PUBLIC_KEY_B64');
 const pin=process.env.IKANT_FOCUS_REVOCATION_SHA256;
 if(!key||!pin||!HEX.test(pin))return null;
 let snapshot;
 try{const st=lstatSync(path);if(!st.isFile()||st.isSymbolicLink()||st.size>65536)return null;
   const bytes=readFileSync(path);if(sha256(bytes)!==pin)return null;
   snapshot=JSON.parse(bytes.toString('utf8'));}
 catch{return null;}
 const fields=['schema','issuer','version','authoritative_through','revoked_nonces'];
 if(!signatureOK(snapshot,fields,null,key)||snapshot.payload.schema!=='ikant-focus-revocations/1'||
    snapshot.payload.issuer!==process.env.IKANT_FOCUS_REVOCATION_ISSUER||
    !Number.isSafeInteger(snapshot.payload.version)||snapshot.payload.version<1||
    !Array.isArray(snapshot.payload.revoked_nonces)||snapshot.payload.revoked_nonces.length>10000||
    snapshot.payload.revoked_nonces.some(x=>typeof x!=='string'||!HEX.test(x)))return null;
 const revoked=new Set(snapshot.payload.revoked_nonces);
 const revocations=Object.freeze({authoritativeThrough:snapshot.payload.authoritative_through,
   check({issuer,nonce}){return revoked.has(sha256(canonical({issuer,nonce})));}});
 try{return Object.freeze({revocations,reservation:createNonceReservation({directory:folder})});}
 catch{return null;}
}

/** Load operator-configured focus witnesses. The client request cannot choose a
 * path, token, or key. An exact hash pins the bytes read at this step. This is
 * not a provider of consent: three independent signed artifacts are verified
 * later by inspectFocusAuthorization and a separate revocation source.
 */
export function readOperatorFocusContext(){
 if(deploymentMode()!=='CANARY')return null;
 const path=process.env.IKANT_FOCUS_CONTEXT_FILE,pin=process.env.IKANT_FOCUS_CONTEXT_SHA256;
 if(!path||!path.startsWith('/')||!HEX.test(pin??''))return null;
 try {
  const st=lstatSync(path);if(!st.isFile()||st.isSymbolicLink()||st.size>32768)return null;
  const bytes=readFileSync(path);if(sha256(bytes)!==pin)return null;
  const o=JSON.parse(bytes.toString('utf8'));
  if(!exact(o,['claimId','principal','session','subject','audience','ticket','consent','release'])||
     ![o.claimId,o.principal,o.session,o.subject].every(x=>typeof x==='string'&&IDENT.test(x))||
     typeof o.audience!=='string'||o.audience.length>256||
     !exact(o.ticket,['payload','signature'])||!exact(o.consent,['payload','signature'])||
     !exact(o.release,['payload','signature']))return null;
  return o;
 }catch{return null;}
}
