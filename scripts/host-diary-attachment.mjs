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

/** R4.5 fresh-launch disposition, not a permission provider or launcher.
 * Observations must come from the actual Host/tool scope, not user-pasted data.
 * A positive result is a launch configuration candidate; reobserve grants at use.
 * No write, process start, restart, consent relay or native delivery occurs here. */
export function prepareDiaryLaunch({head,trustedHead,session,stage0Verified=false,liveProcess,
 operatorPermission='UNKNOWN',deliveryPermission='UNKNOWN',decision='UNDECIDED',decisionSession=null,
 decisionObserved=false,privateTempWrite=false,authorizedDirectory=null}={}) {
 const base={authority:0,new_turn:false,reading_effect:'NONE',native_delivery:'NOT_ATTESTED',launch:false,env:null};
 const result=(status,reason,extra={})=>({...base,status,reason,...extra});
 if(typeof head!=='string'||!/^[0-9a-f]{40}$/.test(head)||head!==trustedHead||typeof session!=='string'||!/^[A-Za-z0-9_-]{1,90}$/.test(session)||[stage0Verified,liveProcess,decisionObserved,privateTempWrite].some(x=>typeof x!=='boolean')||![operatorPermission,deliveryPermission].every(x=>['GRANTED','DENIED','UNKNOWN'].includes(x))||!['UNDECIDED','APPROVE','OPT_OUT'].includes(decision))return result('BLOCKED','INVALID_OBSERVATION');
 if(stage0Verified!==true)return result('BLOCKED','STAGE0_NOT_VERIFIED');
 if(liveProcess===true)return result('KEEP_LIVE','USE_EXISTING_STATUS_DIARY_NO_RESTART');
 if(decision==='UNDECIDED')return result('WAIT_USER','EXPLICIT_SESSION_CHOICE_REQUIRED');
 if(decisionObserved!==true||decisionSession!==session)return result('BLOCKED','SESSION_CHOICE_NOT_OBSERVED');
 const optOut=()=>result('LAUNCH_CANDIDATE','EXPLICIT_OPT_OUT_REQUIRES_CORRELATED_ACK',{launch:true,env:{IKANT_DIARY_AUTO_ENABLED:'0'},afterLaunch:'STATUS_THEN_OPT_OUT_ACK'});
 if(decision==='OPT_OUT'&&(operatorPermission!=='GRANTED'||deliveryPermission!=='GRANTED'||privateTempWrite!==true))return optOut();
 if(operatorPermission!=='GRANTED')return result('BLOCKED','OPERATOR_PERMISSION_REQUIRED');
 if(deliveryPermission!=='GRANTED')return result('BLOCKED','PRIVATE_DELIVERY_PERMISSION_REQUIRED');
 if(privateTempWrite!==true)return result('BLOCKED','PRIVATE_WRITE_PROBE_REQUIRED');
 try {
  if(typeof authorizedDirectory!=='string'||!isAbsolute(authorizedDirectory)||realpathSync(authorizedDirectory)!==authorizedDirectory)throw Error('directory');
  const ds=lstatSync(authorizedDirectory);
  if(!ds.isDirectory()||ds.isSymbolicLink()||(ds.mode&0o777)!==0o700||ds.uid!==process.getuid())throw Error('directory');
 } catch {return decision==='OPT_OUT'?optOut():result('BLOCKED','PRIVATE_DIRECTORY_NOT_QUALIFIED');}
 if(decision==='OPT_OUT')return result('LAUNCH_CANDIDATE','EXPLICIT_OPT_OUT_PREBOUND_DORMANT',{launch:true,env:{IKANT_DIARY_AUTO_ENABLED:'0',IKANT_DIARY_OPERATOR_APPROVED:'1',IKANT_DIARY_USER_APPROVED:'0',IKANT_DIARY_APPROVED_SESSION:session,IKANT_DIARY_OUTPUT_DIR:authorizedDirectory},afterLaunch:'STATUS_THEN_OPT_OUT_ACK',authorization:'HOST_OBSERVED_CLAIMS_NOT_INDEPENDENTLY_ATTESTED'});
 return result('LAUNCH_CANDIDATE','BOTH_GRANTS_AND_SESSION_CHOICE_OBSERVED',{launch:true,env:{IKANT_DIARY_AUTO_ENABLED:'1',IKANT_DIARY_OPERATOR_APPROVED:'1',IKANT_DIARY_USER_APPROVED:'1',IKANT_DIARY_APPROVED_SESSION:session,IKANT_DIARY_OUTPUT_DIR:authorizedDirectory},afterLaunch:'REQUIRE_READY_SCOPED_AND_STATUS',authorization:'HOST_OBSERVED_CLAIMS_NOT_INDEPENDENTLY_ATTESTED'});
}

/** N4: diagnostic projection of the existing launch gate. No grant provider,
 * no environment values returned, no attachment or process launch. Input must
 * be observed by the authorized Host, not copied from chat. */
export function inspectDiaryProvisioning(observation={}) {
 if(observation===null||typeof observation!=='object'||Array.isArray(observation))observation={};
 const plan=prepareDiaryLaunch(observation);
 const checks=[];
 const add=(id,ok,owner)=>checks.push({id,status:ok?'OBSERVED_SCOPED':'MISSING_OR_UNVERIFIED',owner});
 const valid=plan.reason!=='INVALID_OBSERVATION';
 add('SOURCE_VERIFIED',valid&&observation.stage0Verified===true,'STAGE_ZERO');
 add('SESSION_CHOICE',valid&&observation.decisionObserved===true&&observation.decisionSession===observation.session&&['APPROVE','OPT_OUT'].includes(observation.decision),'USER');
 add('CREATION_PERMISSION',valid&&observation.operatorPermission==='GRANTED','OPERATOR');
 add('PRIVATE_DELIVERY_PERMISSION',valid&&observation.deliveryPermission==='GRANTED','HOST_DELIVERY_OPERATOR');
 add('PRIVATE_WRITE_PROBE',valid&&observation.privateTempWrite===true,'AUTHORIZED_HOST');
 let directory=false;
 if(valid&&observation.operatorPermission==='GRANTED'&&observation.deliveryPermission==='GRANTED'&&observation.privateTempWrite===true&&observation.stage0Verified===true&&observation.liveProcess===false){
  try {const d=observation.authorizedDirectory;directory=typeof d==='string'&&isAbsolute(d)&&realpathSync(d)===d; if(directory){const s=lstatSync(d);directory=s.isDirectory()&&!s.isSymbolicLink()&&(s.mode&0o777)===0o700&&s.uid===process.getuid();}} catch {directory=false;}
 }
 add('PRIVATE_DIRECTORY',directory,'AUTHORIZED_HOST');
 return {schema:'ikant-diary-provisioning/1',scope:'HOST_OBSERVED_CLAIMS_NOT_INDEPENDENTLY_ATTESTED',status:plan.status,reason:plan.reason,checks,choice:valid?observation.decision:'UNKNOWN',launch_candidate:plan.launch===true,after_launch:plan.afterLaunch??null,grant_created:false,authority:0,new_turn:false,reading_effect:'NONE',native_delivery:'NOT_ATTESTED'};
}
