#!/usr/bin/env node
// Separate, read-only local reviewer. Private CryptoKey is non-extractable in THIS
// process and NEVER appears in IPC. This is not an HSM or customer deployment.
import {webcrypto,createHash,createPublicKey,verify} from 'node:crypto';
import {DatabaseSync} from 'node:sqlite';
import {existsSync,statSync} from 'node:fs';
import {resolve} from 'node:path';
import readline from 'node:readline';
const {subtle}=webcrypto;
const hash=x=>createHash('sha256').update(x).digest('hex');
const canon=x=>JSON.stringify(x,(k,v)=>v&&typeof v==='object'&&!Array.isArray(v)
 ? Object.fromEntries(Object.entries(v).sort(([a],[b])=>a.localeCompare(b))):v);
const DOMAIN='IKANT_STATE_ORIGIN_V1\0';
const deny=(ok,msg)=>{if(!ok)throw Error(msg);};
const scopeOk=s=>typeof s==='string'&&/^[\w-]{1,90}:[\w-]{1,90}$/.test(s);
export function readIndependentState(dbPath,scope){
 deny(scopeOk(scope),'ORIGIN_SCOPE_INVALID');
 deny(typeof dbPath==='string'&&existsSync(dbPath)&&statSync(dbPath).isFile(),
   'ORIGIN_DATABASE_REQUIRED');
 const db=new DatabaseSync(resolve(dbPath),{readOnly:true});
 try{
  db.exec('BEGIN');
  // Historical databases have no SCC retirement table. A retired origin is
  // historical only, not a current active-state attestation.
  if(db.prepare("SELECT 1 FROM sqlite_master WHERE type='table' AND name='scc_retired'").get())
   deny(!db.prepare('SELECT 1 FROM scc_retired WHERE scope=?').get(scope),'ORIGIN_SCC_RETIRED');
  const row=db.prepare('SELECT seq,digest,state FROM sessions WHERE scope=?').get(scope);
  deny(row&&hash(row.state)===row.digest,'ORIGIN_STATE_MISSING_OR_TAMPERED');
  const state=JSON.parse(row.state);
  deny(state.scope===scope&&state.seq===row.seq&&hash(canon(state))===row.digest,
    'ORIGIN_STATE_CANONICAL_MISMATCH');
  const rows=db.prepare('SELECT seq,event_type,state_digest,prev_hash,event_hash FROM events WHERE scope=? ORDER BY seq').all(scope);
  deny(rows.length>0,'ORIGIN_AUDIT_REQUIRED');
  let prev='0'.repeat(64),last=-1;
  for(const event of rows){
   const x={scope,seq:event.seq,type:event.event_type,digest:event.state_digest,prev};
   deny(event.prev_hash===prev&&event.event_hash===hash(canon(x))&&
     event.seq>last&&Number.isSafeInteger(event.seq),'ORIGIN_AUDIT_TAMPERED');
   last=event.seq;prev=event.event_hash;
  }
  deny(rows.at(-1).seq===row.seq&&rows.at(-1).state_digest===row.digest,
    'ORIGIN_STATE_AUDIT_HEAD_MISMATCH');
  const fence=db.prepare("SELECT policy_id,minimum_revision,last_index,last_state_sha256,last_checkpoint_sha256 FROM witness_fences WHERE scope=?").get(scope)??null;
  if(fence)deny(fence.last_state_sha256===row.digest,'ORIGIN_FENCE_STATE_MISMATCH');
  return Object.freeze({schema:'ikant-independent-sqlite-readback/1',
    scope,seq:row.seq,state_sha256:row.digest,audit_head:prev,
    witness_index:fence?.last_index??null,
    policy_id:fence?.policy_id??null,
    witness_checkpoint_sha256:fence?.last_checkpoint_sha256??null,
    proof_class:'READ_ONLY_SQLITE_SOURCE_NOT_PRODUCER_SNAPSHOT',
    external_provenance:'NOT_ATTESTED'});
 }finally{db.close();}
}
export function verifyOriginAttestation({attestation,trustedPublicKeyPem,scope,
 expectedStateSha256=null,minSeq=0}={}){
 const a=attestation?.observation,signature=attestation?.signature_base64;
 let key;try{key=createPublicKey(trustedPublicKeyPem);}
 catch{throw Error('ORIGIN_TRUST_ANCHOR_REQUIRED');}
 deny(key.asymmetricKeyType==='ed25519'&&a?.schema==='ikant-independent-sqlite-readback/1'&&
   a.scope===scope&&Number.isSafeInteger(a.seq)&&a.seq>=minSeq&&
   /^[a-f0-9]{64}$/.test(a.state_sha256??'')&&
   (expectedStateSha256===null||expectedStateSha256===a.state_sha256)&&
   typeof signature==='string'&&
   verify(null,Buffer.from(DOMAIN+canon(a)),key,Buffer.from(signature,'base64')),
   'ORIGIN_ATTESTATION_INVALID');
 return a;
}
export async function runReviewer(dbPath,scope,source=process.stdin,sink=process.stdout){
 deny(scopeOk(scope),'ORIGIN_SCOPE_INVALID');
 const keys=await subtle.generateKey({name:'Ed25519'},false,['sign','verify']);
 deny(keys.privateKey.extractable===false,'ORIGIN_PRIVATE_KEY_EXTRACTABLE');
 let rejected=false;
 try{await subtle.exportKey('pkcs8',keys.privateKey);}
 catch{rejected=true;}
 deny(rejected,'ORIGIN_PRIVATE_EXPORT_UNEXPECTEDLY_SUCCEEDED');
 const spki=Buffer.from(await subtle.exportKey('spki',keys.publicKey));
 const pub=createPublicKey({key:spki,format:'der',type:'spki'}).export({type:'spki',format:'pem'});
 let highWater=-1;
 const output=value=>sink.write(JSON.stringify(value)+'\n');
 output({schema:'ikant-origin-reviewer-ready/1',public_key_pem:pub,
   private_key_nonextractable:true,private_key_exposed_over_protocol:false,
   scope,source_access:'SQLITE_READ_ONLY',external_owner:'NOT_ATTESTED'});
 const input=readline.createInterface({input:source,crlfDelay:Infinity});
 for await(const line of input){
  let request;
  try{
   request=JSON.parse(line);
   deny(request&&typeof request==='object'&&!Array.isArray(request),'ORIGIN_REQUEST_INVALID');
   deny(request.scope===scope,'ORIGIN_SCOPE_MISMATCH');
   deny(Object.keys(request).sort().join('|')==='op|scope','ORIGIN_UNDECLARED_ARGUMENT');
   deny(request.op==='readback','ORIGIN_OPERATION_FORBIDDEN');
   const observation=readIndependentState(dbPath,scope);
   deny(observation.seq>=highWater,'ORIGIN_STALE_READBACK');
   highWater=observation.seq;
   const raw=await subtle.sign({name:'Ed25519'},keys.privateKey,
     Buffer.from(DOMAIN+canon(observation)));
   output({schema:'ikant-state-attestation/1',observation,
     signature_base64:Buffer.from(raw).toString('base64')});
  }catch(e){output({schema:'ikant-state-attestation/1',status:'DENIED',
    reason:String(e.message).slice(0,110),signed:false});}
 }
}
if(process.argv[1]&&process.argv[1].endsWith('/sovereign-state-reader.mjs')){
 runReviewer(process.argv[2],process.argv[3]).catch(e=>{
  process.stderr.write('ORIGIN_REVIEWER_BLOCKED: '+e.message+'\n');process.exitCode=1;
 });
}
