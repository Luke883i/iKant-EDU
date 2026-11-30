/**
 * Slice 2A+ LAB-ONLY durable replay reservation. NOT connected to StateVault,
 * ChatGPT, MCP, or production effect dispatch. A successful reservation means
 * at most one *attempt*, never exactly-once effect or human consent.
 */
import {createHash} from 'node:crypto';
import {mkdirSync, lstatSync, openSync, writeSync, fsyncSync, closeSync, readFileSync,
  readdirSync, constants, unlinkSync} from 'node:fs';
import {join, resolve} from 'node:path';
import {canonical, examineShadowTicket} from './focus-shadow-ticket.mjs';
const sha=x=>createHash('sha256').update(x).digest('hex');
const nonceId=/^[A-Za-z0-9][A-Za-z0-9:_.-]{0,95}$/;
function strictDir(path){
  const p=resolve(path);
  mkdirSync(p,{recursive:true,mode:0o700});
  const stat=lstatSync(p);
  if(!stat.isDirectory()||stat.isSymbolicLink())throw Error('LEDGER_NOT_TRUSTED_DIRECTORY');
  return p;
}
function directorySync(path){let fd;try{fd=openSync(path,constants.O_RDONLY|constants.O_DIRECTORY);fsyncSync(fd);}finally{if(fd!==undefined)closeSync(fd)}}
export function createStudyReplayLedger(root){
 const dir=strictDir(root);
 const reserve=(data)=>{
  const {ticket,revocation,trustAnchors,state,principal,session,subject,query,focusClaimId,now}=data;
  const validity=examineShadowTicket({ticket,revocation,trustAnchors,state,principal,session,subject,query,focusClaimId,now});
  if(validity!=='CRYPTOGRAPHICALLY_BOUND_SHADOW_ONLY')return Object.freeze({status:validity,consumed:false,production_enabled:false});
  const p=ticket.payload;
  if(!nonceId.test(p.nonce))throw Error('LEDGER_BAD_NONCE');
  // Issuer-specific uniqueness across *all* subjects, sessions, states and requests.
  const id=sha(canonical({issuer:p.issuer,nonce:p.nonce}));
  const path=join(dir,`${id}.json`);
  const observation=JSON.stringify({schema:'ikant-s2aplus-attempt-reservation/1',
     ticket_sha256:sha(canonical(ticket)),nonce_sha256:id,scope:p.principal+':'+p.session,
     attempt:'CLAIMED_NO_EFFECT_DELIVERED',created_at:now})+'\n';
  let fd;
  try {
    fd=openSync(path,constants.O_WRONLY|constants.O_CREAT|constants.O_EXCL|constants.O_NOFOLLOW,0o600);
  }catch(error){
    if(error?.code==='EEXIST')return Object.freeze({status:'REPLAY_RESERVED',consumed:false,production_enabled:false});
    throw error; // No fallback to in-memory permitting retries on I/O errors.
  }
  try{
    writeSync(fd,observation);fsyncSync(fd);
  }finally{closeSync(fd)}
  directorySync(dir);
  return Object.freeze({status:'RESERVED_SHADOW_ONLY',consumed:true,production_enabled:false,
    journal_sha256:sha(observation),reservation_sha256:id});
 };
 return Object.freeze({schema:'ikant-s2aplus-study-replay-ledger/1',
   reserve,hasNonce:(issuer,nonce)=>{
     if(!nonceId.test(issuer)||!nonceId.test(nonce))throw Error('LEDGER_BAD_IDENTIFIER');
     const path=join(dir,`${sha(canonical({issuer,nonce}))}.json`);
     try{
       const body=readFileSync(path,'utf8');
       return body.startsWith('{')? 'RESERVED_OR_PARTIAL' : 'RESERVED_OR_PARTIAL';
     }catch(e){if(e.code==='ENOENT')return 'UNSEEN';throw e}
   },
   inspect:()=>readdirSync(dir).filter(x=>/^[a-f0-9]{64}\.json$/.test(x)).length,
   // No release or deletion method: a crash burns the nonce fail-closed.
   authority:'LAB_SIGNED_INPUT_ONLY',writer_scope:'TEST_RESERVATION_NOT_STATEVAULT',
   delivery_semantics:'AT_MOST_ONCE_ATTEMPT_NOT_EXACTLY_ONCE_EFFECT'});
}
