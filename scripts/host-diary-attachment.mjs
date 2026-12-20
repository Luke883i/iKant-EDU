/** R4 Host-local read-only adapter. Caller must independently witness grants,
 * original events and a fresh carrier snapshot. Never call with pasted JSON.
 * No publication, export, persistence, grant or dispatch. */
import {lstatSync, realpathSync, openSync, fstatSync, readSync, closeSync, constants} from 'node:fs';
import {dirname, isAbsolute, resolve} from 'node:path';
import {createHash} from 'node:crypto';
const fail=code=>{throw new Error('R4_DIARY_'+code)};
const sha=b=>createHash('sha256').update(b).digest('hex');
export function qualifyAttachment({verifyNative,evidence,projection,eligibility,authorizedDirectory,operatorGrantObserved,userGrantObserved,expectedEpoch,expectedChildPid}) {
 if(operatorGrantObserved!==true||userGrantObserved!==true)fail('GRANT_MISSING');
 if(typeof verifyNative!=='function'||!evidence||!projection)fail('OBSERVATION_MISSING');
 if(typeof expectedEpoch!=='string'||!/^[0-9a-f]{32}$/.test(expectedEpoch)||projection.epoch!==expectedEpoch||!Number.isSafeInteger(expectedChildPid)||expectedChildPid<1||projection.child_pid!==expectedChildPid)fail('EPOCH_MISMATCH');
 const d=evidence.delivery,t=projection.last_terminal;
 if(projection.schema!=='ikant-host-field-status/1'||projection.authority!==0||projection.pending!==false||projection.diary_mode!=='ACTIVE'||projection.child_alive!==true||projection.phase!=='TERMINAL'||projection.journal_readback!=='MATCHED_LOCAL_READBACK'||projection.failed!==false||projection.reconciling!==false||projection.diary_control_pending!==false||projection.delivery_gap!==false||eligibility?.eligible!==true||eligibility?.reason!=='LOCAL_BYTES_READBACK_ONLY')fail('CARRIER_NOT_ELIGIBLE');
 if(t?.basis!=='OWNER_AND_DIARY_OBSERVED'||t.request_id!==d?.request_id||t.turn!==d?.turn||t.diary_status!=='CREATED_SCOPED'||t.diary_reason!==null||projection.source_head!==evidence.expectedHead||projection.session!==evidence.approvedSession)fail('TERMINAL_MISMATCH');
 if(typeof authorizedDirectory!=='string'||!isAbsolute(authorizedDirectory)||realpathSync(authorizedDirectory)!==authorizedDirectory||dirname(d.artifact?.path??'')!==authorizedDirectory)fail('DIRECTORY_SCOPE');
 const ds=lstatSync(authorizedDirectory), fs=lstatSync(d.artifact.path);
 if(!ds.isDirectory()||ds.isSymbolicLink()||(ds.mode&0o777)!==0o700||!fs.isFile()||fs.isSymbolicLink()||(fs.mode&0o777)!==0o600||ds.uid!==process.getuid()||fs.uid!==process.getuid()||fs.nlink!==1||fs.size<1||fs.size>262144)fail('PRIVATE_FILE_MODE');
 const v=verifyNative({...evidence,operatorGrantObserved,userGrantObserved});
 if(v.status!=='PRIVATE_FILE_READY_FOR_HOST_ATTACHMENT'||v.path!==d.artifact.path||v.sha256!==d.artifact.sha256||v.request_id!==t.request_id||v.turn!==t.turn)fail('NATIVE_HANDOFF_MISMATCH');
 const fd=openSync(v.path,constants.O_RDONLY|constants.O_NOFOLLOW|constants.O_NONBLOCK);
 try{
  const s=fstatSync(fd);
  if(!s.isFile()||s.size<1||s.size>262144||s.size!==fs.size)fail('READBACK_SIZE');
  const buffer=Buffer.alloc(s.size+1);let offset=0;
  while(offset<buffer.length){const n=readSync(fd,buffer,offset,buffer.length-offset,offset);if(n===0)break;offset+=n;}
  const bytes=buffer.subarray(0,offset),end=fstatSync(fd),now=lstatSync(v.path),dirNow=lstatSync(authorizedDirectory);
  if(!s.isFile()||s.uid!==process.getuid()||(s.mode&0o777)!==0o600||s.nlink!==1||s.size!==fs.size||s.ino!==fs.ino||s.dev!==fs.dev||s.ctimeMs!==fs.ctimeMs||end.ctimeMs!==s.ctimeMs||now.ino!==s.ino||now.dev!==s.dev||now.ctimeMs!==s.ctimeMs||realpathSync(v.path)!==v.path||realpathSync(authorizedDirectory)!==authorizedDirectory||dirNow.ino!==ds.ino||dirNow.dev!==ds.dev||(dirNow.mode&0o777)!==0o700||bytes.length!==s.size||sha(bytes)!==v.sha256)fail('READBACK_MISMATCH');
  // Bytes remain in authorized Host process; do not JSON-serialize or log.
  return {status:'PRIVATE_ATTACHMENT_CANDIDATE',bytes,sha256:v.sha256,request_id:v.request_id,turn:v.turn,source_head:v.source_head,session:evidence.approvedSession,chat_attachment:'NOT_ATTESTED',authorization:'HOST_OBSERVED_CLAIMS_NOT_INDEPENDENTLY_ATTESTED'};
 }finally{closeSync(fd)}
}

/** Host integration gate, not a delivery API. The callbacks must be bound to
 * live authorized Host observations (never user-pasted objects). Check twice,
 * discard bytes on change. No claim of atomicity with a future external send. */
export async function qualifyFreshAttachment({observeContext,observeGrants,expectedPin,evidence,authorizedDirectory,verifyNative}) {
 const rid=evidence?.delivery?.request_id;
 if(typeof observeContext!=='function'||typeof observeGrants!=='function'||typeof rid!=='string'||!expectedPin)fail('FRESH_OBSERVATION_REQUIRED');
 const keys=['source_head','session','epoch','child_pid','carrier_sha256','carrier_blob'];
 if(Object.keys(expectedPin).length!==keys.length||keys.some(k=>!Object.hasOwn(expectedPin,k)))fail('PIN_SCOPE');
 const read=async()=>{
  const g=await observeGrants();
  if(g?.operatorGrantObserved!==true||g?.userGrantObserved!==true||g?.deliveryGrantObserved!==true||g?.session!==expectedPin.session||g?.epoch!==expectedPin.epoch||g?.authorizedDirectory!==authorizedDirectory)fail('FRESH_GRANT_MISSING');
  const c=await observeContext(rid),p=c?.projection;
  if(c?.schema!=='ikant-host-attachment-context/1'||c.status!=='OBSERVATION_ONLY'||c.request_id!==rid||c.new_turn!==false||c.authority!==0||c.native_delivery!=='NOT_ATTESTED'||!p||keys.some(k=>p[k]!==expectedPin[k])||p.diary_mode!=='ACTIVE'||p.child_alive!==true||p.phase!=='TERMINAL'||p.journal_readback!=='MATCHED_LOCAL_READBACK'||['pending','failed','reconciling','diary_control_pending','delivery_gap'].some(k=>p[k]!==false)||c.eligibility?.eligible!==true||c.eligibility?.reason!=='LOCAL_BYTES_READBACK_ONLY'||p.last_terminal?.request_id!==rid||p.last_terminal?.turn!==evidence.delivery.turn||p.last_terminal?.diary_status!=='CREATED_SCOPED'||p.last_terminal?.basis!=='OWNER_AND_DIARY_OBSERVED'||p.last_terminal?.diary_reason!==null)fail('FRESH_CONTEXT_CHANGED');
  return c;
 };
 const before=await read();
 const result=qualifyAttachment({verifyNative,evidence,projection:before.projection,eligibility:before.eligibility,authorizedDirectory,operatorGrantObserved:true,userGrantObserved:true,expectedEpoch:expectedPin.epoch,expectedChildPid:expectedPin.child_pid});
 try {
  await read();
  return {...result,local_freshness:'DOUBLE_OBSERVED_NOT_EXTERNAL_ATOMIC',delivery_effect:'NONE'};
 } catch(e) {result.bytes.fill(0);throw e;}
}
