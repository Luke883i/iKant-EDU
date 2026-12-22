/** Candidate: operator-owned trust boundary, never an identity provider.
 * This module gives no caller-supplied public key or natural-language authority.
 * Real authorization must be witnessed by the operator outside this package.
 */
import {createHash, createPublicKey, verify as verifySignature} from 'node:crypto';
import {mkdirSync, lstatSync, openSync, writeSync, fsyncSync, closeSync, constants, readFileSync, readSync, fstatSync, realpathSync} from 'node:fs';
import {join, resolve} from 'node:path';
import {withFocusRevocationWatermark as withRotationLedger} from './store.mjs';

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
// A local veto only removes CANARY selection; it cannot grant or re-enable it.
// Configured launch mode is retained. The effective mode falls back to baseline
// shadow observation for the remainder of this process, without ledger mutation.
let processFocusRevoked=false;
export function revokeFocusForProcess(){
 if(process.env.IKANT_FOCUS_MODE!=='CANARY')return false;
 processFocusRevoked=true;return true;
}
export function deploymentMode(){const m=process.env.IKANT_FOCUS_MODE??'SHADOW';return processFocusRevoked&&m==='CANARY'?'SHADOW':MODES.has(m)?m:'SHADOW';}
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

// Operator-only rotation. No key generation, signing, network or tool endpoint.
// A separately signed delivery binds the context and the exact revocation bytes
// to the pre-turn state and request. The original three signatures are still
// verified by inspectFocusAuthorization; this delivery is not a grant.
const DELIVERIES=new WeakMap();
const deliveryFields=['schema','issuer','source_head','address','context_sha256','revocation_sha256','issued_at','expires_at'];
const revocationFields=['schema','issuer','version','authoritative_through','revoked_nonces'];
const rotationConfigured=()=>['IKANT_FOCUS_ROTATION_DIR','IKANT_FOCUS_ROTATION_GENESIS_SHA256'].some(k=>Object.hasOwn(process.env,k));
const legacyContextConfigured=()=>['IKANT_FOCUS_CONTEXT_FILE','IKANT_FOCUS_CONTEXT_SHA256','IKANT_FOCUS_REVOCATION_FILE','IKANT_FOCUS_REVOCATION_SHA256'].some(k=>Object.hasOwn(process.env,k));
function privateDirectory(path){
 if(typeof path!=='string'||!path.startsWith('/')||path.length>400||realpathSync(path)!==resolve(path))throw Error('FOCUS_PRIVATE_DIRECTORY');
 const st=lstatSync(path);if(!st.isDirectory()||st.isSymbolicLink()||(st.mode&0o077)!==0||typeof process.getuid!=='function'||st.uid!==process.getuid())throw Error('FOCUS_PRIVATE_DIRECTORY');
 return resolve(path);
}
function privateBytes(path,max){
 const fd=openSync(path,constants.O_RDONLY|constants.O_NOFOLLOW|constants.O_NONBLOCK);
 try{
  const st=fstatSync(fd);if(!st.isFile()||st.nlink!==1||st.uid!==process.getuid()||(st.mode&0o077)!==0||st.size>max)throw Error('FOCUS_PRIVATE_FILE');
  const buf=Buffer.alloc(max+1);let n=0,r;
  while(n<buf.length&&(r=readSync(fd,buf,n,buf.length-n,null))>0)n+=r;
  if(n!==st.size||n>max)throw Error('FOCUS_FILE_DRIFT');
  return buf.subarray(0,n);
 }finally{closeSync(fd);}
}
function validContext(o){return exact(o,['claimId','principal','session','subject','audience','ticket','consent','release'])&&
 [o.claimId,o.principal,o.session,o.subject].every(x=>typeof x==='string'&&IDENT.test(x))&&
 typeof o.audience==='string'&&o.audience.length<=256&&['ticket','consent','release'].every(k=>exact(o[k],['payload','signature']));}
export function focusContextAddress({principal,session,claimId,requestSha256,stateSha256,stateSeq}={}){
 if(![principal,session,claimId].every(x=>typeof x==='string'&&IDENT.test(x))||![requestSha256,stateSha256].every(x=>typeof x==='string'&&HEX.test(x))||!Number.isSafeInteger(stateSeq)||stateSeq<0)return null;
 return sha256(canonical({principal,session,claimId,requestSha256,stateSha256,stateSeq}));
}
function validRevocation(snapshot,key){return signatureOK(snapshot,revocationFields,null,key)&&snapshot.payload.schema==='ikant-focus-revocations/1'&&
 snapshot.payload.issuer===process.env.IKANT_FOCUS_REVOCATION_ISSUER&&Number.isSafeInteger(snapshot.payload.version)&&snapshot.payload.version>=1&&
 Array.isArray(snapshot.payload.revoked_nonces)&&snapshot.payload.revoked_nonces.length<=10000&&snapshot.payload.revoked_nonces.every(x=>typeof x==='string'&&HEX.test(x));}
// Security metadata only, never cognitive state. A private operator directory
// and shared nonce directory are required across all processes. The SQLite
// transaction serializes high-water observations and the final nonce attempt.
// A failed attempt can burn a nonce; never undo an existing reservation.
function rotationMarkerAbsent(folder){
 // Presence (including a dangling symlink or unreadable entry) forbids legacy.
 for(const name of ['rotation.active','rotation.sqlite']){
  try{lstatSync(join(folder,name));return false;}catch(e){if(e.code!=='ENOENT')return false;}
 }
 return true;
}
/** Read-only launch readiness, NOT authorization. The existing per-turn
 * signature, release/consent, state, revocation and reservation checks still
 * own admission. Never call rotatingWitness/readOperatorTrustWitnesses here:
 * they may advance the durable watermark or create reservation metadata.
 * An existing ledger is only structurally inspected, never opened as SQLite.
 */
export function inspectFocusLaunchReadiness(){
 const mode=deploymentMode();
 const result=(status,ledger='NOT_INSPECTED')=>Object.freeze({
  schema:'ikant-focus-launch-preflight/1',mode,status,ledger,
  turn_authorization:'NOT_ATTESTED',authority:0,admitted:false,ledger_write:false});
 if(mode!=='CANARY')return result('BASELINE_ONLY');
 if(process.env.IKANT_FOCUS_CANARY_ENABLED!=='1'||process.env.IKANT_FOCUS_CANARY_OPERATOR_ACK!=='REVIEWED_RELEASE_APPROVED')return result('OPERATOR_CONFIGURATION_MISSING');
 if(legacyContextConfigured()||!rotationConfigured())return result('ROTATION_CONFIGURATION_REQUIRED');
 if(!['IKANT_FOCUS_ISSUER_PUBLIC_KEY_B64','IKANT_FOCUS_CONSENT_PUBLIC_KEY_B64','IKANT_FOCUS_RELEASE_PUBLIC_KEY_B64','IKANT_FOCUS_REVOCATION_PUBLIC_KEY_B64'].every(k=>pemEnv(k)))return result('TRUST_ROOT_UNAVAILABLE');
 const genesis=process.env.IKANT_FOCUS_ROTATION_GENESIS_SHA256;
 if(!HEX.test(genesis??''))return result('GENESIS_PIN_INVALID');
 let dir,nonceDir;
 try{
  dir=privateDirectory(process.env.IKANT_FOCUS_ROTATION_DIR);
  nonceDir=privateDirectory(process.env.IKANT_FOCUS_NONCE_DIR);
  if(dir===nonceDir||dir.startsWith(nonceDir+'/')||nonceDir.startsWith(dir+'/'))return result('DIRECTORY_SCOPE_MIXED');
 }catch{return result('PRIVATE_DIRECTORY_REQUIRED');}
 let ledger='NOT_INSPECTED';
 try{
  const exists=name=>{try{return lstatSync(join(nonceDir,name));}catch(e){if(e.code==='ENOENT')return null;throw e;}};
  const marker=exists('rotation.active'),db=exists('rotation.sqlite');
  if(!marker&&!db)ledger='GENESIS_ONLY';
  else{
   if(!marker||!db||privateBytes(join(nonceDir,'rotation.active'),64).toString('utf8')!=='ROTATION_EPOCH_V1\n'||!db.isFile()||db.isSymbolicLink()||db.nlink!==1||db.uid!==process.getuid()||(db.mode&0o077)!==0||db.size===0)return result('LEDGER_METADATA_INVALID');
   ledger='WATERMARK_CHECK_DEFERRED_TO_CORE';
  }
 }catch{return result('LEDGER_METADATA_INVALID');}
 let bytes,snapshot;
 try{bytes=privateBytes(join(dir,'revocations.json'),65536);snapshot=JSON.parse(bytes.toString('utf8'));}
 catch{return result('REVOCATION_BYTES_UNAVAILABLE',ledger);}
 if(ledger==='GENESIS_ONLY'&&sha256(bytes)!==genesis)return result('GENESIS_MISMATCH',ledger);
 if(!validRevocation(snapshot,pemEnv('IKANT_FOCUS_REVOCATION_PUBLIC_KEY_B64')))return result('REVOCATION_SIGNATURE_OR_SCHEMA_INVALID',ledger);
 const rev=snapshot.payload;
 if(new Set(rev.revoked_nonces).size!==rev.revoked_nonces.length||!Number.isFinite(Date.parse(rev.authoritative_through))||Date.parse(rev.authoritative_through)<=Date.now())return result('REVOCATION_STALE_OR_INVALID',ledger);
 // No approval of a turn, issuer identity, independent review, or ledger high-water.
 return result('PREFLIGHT_SCOPED',ledger);
}

function rotatingWitness(focus,folder){
 const delivery=DELIVERIES.get(focus);if(!delivery||legacyContextConfigured())return null;
 const dir=privateDirectory(process.env.IKANT_FOCUS_ROTATION_DIR);if(dir!==delivery.dir)return null;
 const nonceDir=privateDirectory(folder);if(dir===nonceDir)return null;
 const key=pemEnv('IKANT_FOCUS_REVOCATION_PUBLIC_KEY_B64'),genesis=process.env.IKANT_FOCUS_ROTATION_GENESIS_SHA256;
 if(!key||!HEX.test(genesis??''))return null;
 const trust=sha256(canonical({issuer:process.env.IKANT_FOCUS_REVOCATION_ISSUER,key:process.env.IKANT_FOCUS_REVOCATION_PUBLIC_KEY_B64,dir,genesis}));
 const reservation=createNonceReservation({directory:nonceDir});
 const snapshotRead=()=>{
  const bytes=privateBytes(join(dir,'revocations.json'),65536),digest=sha256(bytes),snapshot=JSON.parse(bytes.toString('utf8'));
  if(!validRevocation(snapshot,key))throw Error('FOCUS_REVOCATION_INVALID');
  const p=snapshot.payload,revoked=new Set(p.revoked_nonces);
  if(revoked.size!==p.revoked_nonces.length||!Number.isFinite(Date.parse(p.authoritative_through)))throw Error('FOCUS_REVOCATION_INVALID');
  return {p,digest,revoked};
 };
 // A malformed or unpinned first publication must not poison an unused ledger.
 const first=snapshotRead();if(rotationMarkerAbsent(nonceDir)&&first.digest!==genesis)return null;
 const observe=(db)=>{
  const {p,digest,revoked}=snapshotRead();
  const prior=db.read();
  if(!prior&&digest!==genesis)throw Error('FOCUS_ROTATION_GENESIS_MISMATCH');
  if(prior&&(prior.trust!==trust||p.version<prior.version||(p.version===prior.version&&digest!==prior.digest)||JSON.parse(prior.revoked).some(n=>!revoked.has(n))))throw Error('FOCUS_REVOCATION_ROLLBACK');
  if(!prior||p.version>prior.version)db.write(trust,p.version,digest,JSON.stringify([...revoked]));
  return {digest,revoked,through:p.authoritative_through};
 };
 // Record even a newer snapshot that no longer matches this delivery, then deny.
 const observed=withRotationLedger(nonceDir,observe);
 const permits=(w,issuer,nonce)=>{
  const time=Date.parse(delivery.now)+performance.now()-delivery.started;
  return w.digest===delivery.revocationSha&&Math.min(Date.parse(w.through),delivery.deadline)>time&&!w.revoked.has(sha256(canonical({issuer,nonce})));
 };
 if(observed.digest!==delivery.revocationSha)return null;
 return Object.freeze({revocations:Object.freeze({authoritativeThrough:observed.through,check({issuer,nonce}){
  try{return !withRotationLedger(nonceDir,db=>permits(observe(db),issuer,nonce));}catch{return true;}
 }}),reservation:Object.freeze({reserve(issuer,nonce){
  try{return withRotationLedger(nonceDir,db=>permits(observe(db),issuer,nonce)?reservation.reserve(issuer,nonce):'REVOKED_OR_UNKNOWN');}catch{return 'REVOCATION_OR_RESERVATION_FAILURE';}
 }})});
}
/** Fail-closed deployment witness. Legacy pin is unchanged; rotation is
 * explicitly configured, with a signed delivery pin and durable watermark. */
export function readOperatorTrustWitnesses(focus=null){
 const folder=process.env.IKANT_FOCUS_NONCE_DIR;
 if(deploymentMode()!=='CANARY'||!folder||!folder.startsWith('/'))return null;
 if(rotationConfigured()){try{return rotatingWitness(focus,folder);}catch{return null;}}
 const path=process.env.IKANT_FOCUS_REVOCATION_FILE;
 if(!path||!path.startsWith('/'))return null;
 // Do not fall back to a legacy snapshot after a rotating epoch in this ledger.
 if(!rotationMarkerAbsent(folder))return null;
 const key=pemEnv('IKANT_FOCUS_REVOCATION_PUBLIC_KEY_B64'),pin=process.env.IKANT_FOCUS_REVOCATION_SHA256;
 if(!key||!pin||!HEX.test(pin))return null;
 let snapshot;
 try{const st=lstatSync(path);if(!st.isFile()||st.isSymbolicLink()||st.size>65536)return null;
  const bytes=readFileSync(path);if(sha256(bytes)!==pin)return null;snapshot=JSON.parse(bytes.toString('utf8'));}
 catch{return null;}
 if(!validRevocation(snapshot,key))return null;
 const revoked=new Set(snapshot.payload.revoked_nonces);
 const revocations=Object.freeze({authoritativeThrough:snapshot.payload.authoritative_through,check({issuer,nonce}){return !rotationMarkerAbsent(folder)||revoked.has(sha256(canonical({issuer,nonce})));}});
 try{const r=createNonceReservation({directory:folder});return Object.freeze({revocations,reservation:Object.freeze({reserve(issuer,nonce){if(!rotationMarkerAbsent(folder))return 'ROTATION_EPOCH_ACTIVE';const result=r.reserve(issuer,nonce);return rotationMarkerAbsent(folder)?result:'ROTATION_EPOCH_ACTIVE';}})});}catch{return null;}
}
/** Operator context only, never a request-selected path or authority. */
export function readOperatorFocusContext(binding=null){
 if(deploymentMode()!=='CANARY')return null;
 if(rotationConfigured()){
  try{
   if(legacyContextConfigured()||!binding)return null;
   const address=focusContextAddress(binding),dir=privateDirectory(process.env.IKANT_FOCUS_ROTATION_DIR);if(!address)return null;
   const bytes=privateBytes(join(dir,address+'.json'),65536),o=JSON.parse(bytes.toString('utf8'));
   if(!exact(o,['delivery','context'])||!validContext(o.context)||!signatureOK(o.delivery,deliveryFields,null,pemEnv('IKANT_FOCUS_ISSUER_PUBLIC_KEY_B64')))return null;
   const d=o.delivery.payload,c=o.context;
   if(d.schema!=='ikant-focus-delivery/1'||d.issuer!==process.env.IKANT_FOCUS_TRUSTED_ISSUER||!(/^[a-f0-9]{40}$/.test(d.source_head))||d.source_head!==process.env.IKANT_RUNNING_SOURCE_HEAD||d.address!==address||d.context_sha256!==sha256(canonical(c))||!HEX.test(d.revocation_sha256)||!periodOK(d,binding.now)||c.principal!==binding.principal||c.session!==binding.session||c.claimId!==binding.claimId)return null;
   const deadline=Math.min(...[d,c.ticket.payload,c.consent.payload,c.release.payload].map(p=>Date.parse(p?.expires_at)));
   if(!Number.isFinite(deadline))return null;
   DELIVERIES.set(c,Object.freeze({dir,revocationSha:d.revocation_sha256,now:binding.now,started:performance.now(),deadline}));return c;
  }catch{return null;}
 }
 const path=process.env.IKANT_FOCUS_CONTEXT_FILE,pin=process.env.IKANT_FOCUS_CONTEXT_SHA256;
 if(!path||!path.startsWith('/')||!HEX.test(pin??''))return null;
 try{
  const st=lstatSync(path);if(!st.isFile()||st.isSymbolicLink()||st.size>32768)return null;
  const bytes=readFileSync(path);if(sha256(bytes)!==pin)return null;
  const o=JSON.parse(bytes.toString('utf8'));return validContext(o)?o:null;
 }catch{return null;}
}
