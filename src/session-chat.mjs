/**
 * Session-chat local runner (JSON lines). Distinct from MCP.
 * A Project prompt NEVER starts this process. A separately authorized
 * host runner must execute it and read the actual output before attribution.
 * Existing cognitiveTurn, StateVault and receipt validator remain sole owners.
 */
import {createHash} from 'node:crypto';
import {createInterface} from 'node:readline';
import {fileURLToPath} from 'node:url';
import {isAbsolute} from 'node:path';
import {isLocalSourceReceipt} from './session-bootstrap.mjs';
import {StateVault} from './store.mjs';
import {cognitiveTurn,verifyLocalTurnReceipt} from './core.mjs';
import {openAIProviderFromEnvironment} from './openai-responses.mjs';
import {renderOneShell,parseOneShell} from './oneshell.mjs';
import {projectOneShellVisual} from './oneshell-visual.mjs';

const sha=s=>createHash('sha256').update(s).digest('hex');
const SESSION=/^[a-zA-Z0-9_-]{1,90}$/;
const keys=new Set(['text','requestId','session','persist']);
function argumentsFor(input){
 if(!input||typeof input!=='object'||Array.isArray(input))throw new TypeError('LOCAL_REQUEST_INVALID');
 if(Object.keys(input).some(key=>!keys.has(key)))throw new TypeError('LOCAL_UNDECLARED_ARGUMENT');
 const {text,requestId,session='default',persist=false}=input;
 if(typeof text!=='string'||!text.trim()||text.length>4096)throw new TypeError('LOCAL_TEXT_INVALID');
 if(typeof requestId!=='string'||!SESSION.test(requestId))throw new TypeError('LOCAL_REQUEST_ID_REQUIRED');
 if(typeof session!=='string'||!SESSION.test(session))throw new TypeError('LOCAL_SESSION_INVALID');
 if(typeof persist!=='boolean')throw new TypeError('LOCAL_PERSIST_INVALID');
 return {text,requestId,session,persist};
}
export function sessionChatOneShell({result,state,text,principal,session,persistence,sourceReceipt=null}={}){
 if(!state||!result||!verifyLocalTurnReceipt({result,state,text,principal,session}))
    throw new TypeError('SESSION_CHAT_OWNER_RECEIPT_INVALID');
 const r=result.receipt;
 const slots={
  ESITO:'PASS_SCOPED | LOCAL_NODE_EXECUTED | NOT_NATIVE_CHATGPT',
  A:result.answer,
  B:'LOCAL_SESSION_CHAT_NODE: primitive cognitive iKant eseguite in Node locale, senza MCP; Host ChatGPT distinto dal processo.',
  PROVA:'Ricevuta software locale: request_sha256='+r.request_sha256+
    '; answer_sha256='+r.answer_sha256+'; state_sha256='+r.state_sha256+
    '; constitution_sha256='+r.constitution_sha256+'; provider_invoked='+r.provider_invoked+
    '; persistence='+persistence.status+'; source_head_local='+
    (sourceReceipt?.expected_head??'NOT_ATTESTED')+'; source_kind_local='+
    (sourceReceipt?.source_kind??'NOT_ATTESTED')+'. Hash non firmati; origine GitHub esterna non attestata.',
  EDGE:'Installazione prompt, consegna UI ChatGPT, identita nativa e continuita oltre il processo NON ATTESTATE.',
  NEXT:'Verificare la sorgente eseguita e la consegna effettiva prima di attribuire un turno al prodotto.'
 };
 const rendered=renderOneShell(slots);
 if(JSON.stringify(parseOneShell(rendered))!==JSON.stringify(slots))throw new Error('SESSION_CHAT_FRAME_READBACK_FAILED');
 return Object.freeze({schema:'ikant-edu-oneshell/1',origin:'SESSION_CHAT_LOCAL_NODE',
  receipt_class:'LOCAL_SOFTWARE_SELF_RECEIPT',native_chat_delivery:'NOT_ATTESTED',
  slots:Object.freeze(slots),text:rendered});
}
export function createSessionChatRuntime({vault=new StateVault(),principal='session-chat-local',provider=null,allowDurable=false,sourceReceipt=null,allowReflectiveRepair=false}={}){
 if(typeof principal!=='string'||!SESSION.test(principal))throw new TypeError('LOCAL_PRINCIPAL_INVALID');
 const fingerprint=a=>sha(JSON.stringify([a.text,a.session,a.persist]));
 const observedSource=sourceReceipt&&isLocalSourceReceipt(sourceReceipt)?sourceReceipt:null;
 async function turn(input){
  const a=argumentsFor(input);
  if(a.persist && (!allowDurable||!vault.db))throw new TypeError('LOCAL_PERSIST_REQUIRES_OPERATOR_AND_USER');
  if(!a.persist && vault.db && vault.audit(principal,a.session).events>0)
    throw new TypeError('LOCAL_DURABLE_SESSION_REQUIRES_EXPLICIT_OPT_IN');
  const result=await vault.transact(principal,a.session,async state=>{
   const prior=(state.requestKeys??[]).find(r=>r.id===a.requestId);
   if(prior){
    if(prior.fingerprint!==fingerprint(a))throw new TypeError('LOCAL_REQUEST_ID_REUSED_WITH_DIFFERENT_INPUT');
    return {state,noWrite:true,result:{status:'ALREADY_APPLIED',turn:prior.turn,request_id:a.requestId}};
   }
   const proposed=await cognitiveTurn({text:a.text,state,principal,session:a.session,requestId:a.requestId,
    requestFingerprint:fingerprint(a),remember:false,shareMemoryWithProvider:false,
    media:null,shareMediaWithProvider:false,feedback:null,provider,allowReflectiveRepair});
   const evidence={state:proposed.state,result:proposed.result,text:a.text,principal,session:a.session};
   if(!verifyLocalTurnReceipt(evidence))throw new Error('LOCAL_PRECOMMIT_RECEIPT_FAILURE');
   const prelim=sessionChatOneShell({...evidence,persistence:{status:'NOT_COMMITTED_PREFLIGHT'},sourceReceipt:observedSource});
   projectOneShellVisual({frame:prelim,route:'SESSION_CHAT_LOCAL_NODE',originalAnswer:proposed.result.answer});
   return {...proposed,archive:a.persist?{text:a.text,answer:proposed.result.answer,receipt:proposed.result.receipt}:null};
  },{durable:a.persist,eventType:'TURN'});
  if(result.noWrite===true)return Object.freeze({
    schema:'ikant-edu-session-chat-turn/1',status:'ALREADY_APPLIED',request_id:a.requestId,
    oneshell:null,visual:null,answer:null,new_turn:false,native_chat_delivery:'NOT_ATTESTED'
  });
  const proof={state:result.state,result:result.result,text:a.text,principal,session:a.session};
  if(!verifyLocalTurnReceipt(proof))throw new Error('LOCAL_POSTCOMMIT_RECEIPT_FAILURE');
  const frame=sessionChatOneShell({...proof,persistence:result.persistence,sourceReceipt:observedSource});
  const visual=projectOneShellVisual({frame,route:'SESSION_CHAT_LOCAL_NODE',originalAnswer:result.result.answer});
  return Object.freeze({schema:'ikant-edu-session-chat-turn/1',
    status:'PASS_SCOPED',origin:'SESSION_CHAT_LOCAL_NODE',
    native_chat_delivery:'NOT_ATTESTED',mcp_invoked:false,
    source_git_head:observedSource?.expected_head??'NOT_ATTESTED',
    source_image_kind:observedSource?.source_kind??'NOT_ATTESTED',
    source_origin:'LOCAL_READBACK_NOT_GITHUB_ATTESTATION',
    answer:result.result.answer,receipt:result.result.receipt,persistence:result.persistence,
    permissions:result.result.permissions,oneshell:frame,visual,new_turn:true});
 }
 function exportSession({session='default',approved=false}={}){
  if(!allowDurable||!vault.db)throw new Error('LOCAL_EXPORT_OPERATOR_DISABLED');
  return vault.exportBacklog(principal,session,{approved});
 }
 return Object.freeze({turn,exportSession,vault,close(){vault.close();}});
}
const safeError=err=>{
 const code=String(err?.message??'');
 const allow=new Set(['LOCAL_REQUEST_INVALID','LOCAL_UNDECLARED_ARGUMENT','LOCAL_TEXT_INVALID',
  'LOCAL_REQUEST_ID_REQUIRED','LOCAL_SESSION_INVALID','LOCAL_REQUEST_ID_REUSED_WITH_DIFFERENT_INPUT',
  'LOCAL_PERSIST_INVALID','LOCAL_PERSIST_REQUIRES_OPERATOR_AND_USER','LOCAL_DURABLE_SESSION_REQUIRES_EXPLICIT_OPT_IN',
  'SESSION_CHAT_OWNER_RECEIPT_INVALID','SESSION_CHAT_FRAME_READBACK_FAILED','HOST_PORT_OWNER_PROOF_INVALID']);
 return allow.has(code)?code:'LOCAL_SESSION_FAILURE';
};
function configuredLocalRuntime(sourceReceipt){
 const operatorAllowed=process.env.IKANT_SESSION_ALLOW_DURABLE==='1';
 const dbPath=process.env.IKANT_SESSION_DB_PATH??null;
 if((operatorAllowed&&!dbPath)||(!operatorAllowed&&dbPath)||
   (dbPath && (!isAbsolute(dbPath)||dbPath===':memory:')))
   throw new Error('LOCAL_DURABILITY_OPERATOR_CONFIGURATION_INVALID');
 return createSessionChatRuntime({
  vault:new StateVault({dbPath:operatorAllowed?dbPath:null}),
  allowDurable:operatorAllowed,sourceReceipt,
  provider:process.env.IKANT_SESSION_PROVIDER_ENABLED==='1'?
    (openAIProviderFromEnvironment(process.env)??(()=>{throw Error('SESSION_PROVIDER_KIND_REQUIRED')})()):null,
  allowReflectiveRepair:process.env.IKANT_ALLOW_REFLECTIVE_REPAIR==='1'
 });
}
export async function runLocalSessionLines(input=process.stdin,output=process.stdout,{sourceReceipt=null}={}){
 const runner=configuredLocalRuntime(sourceReceipt);
 const lines=createInterface({input,crlfDelay:Infinity});
 try{
  for await(const line of lines){
   if(!line.trim())continue;
   try{
    if(line.length>16384)throw new TypeError('LOCAL_REQUEST_INVALID');
    const request=JSON.parse(line);
    output.write(JSON.stringify(await runner.turn(request))+'\n');
   }catch(e){
    output.write(JSON.stringify({schema:'ikant-edu-session-chat-turn/1',
      status:'REFUTED',origin:'SESSION_CHAT_LOCAL_NODE',new_turn:false,
      native_chat_delivery:'NOT_ATTESTED',error_code:safeError(e)})+'\n');
   }
  }
 }finally{runner.close();}
}

/** Session-local, host-selected EDU event ingress. This is NOT a ChatGPT
 * message hook: it dispatches each JSON-line event actually delivered by a
 * separately authorized Host. It neither invokes MCP nor writes a second state.
 * Only an in-process source verifier receipt can enable the owner route.
 */
function hostIngressBlank(code,{stateEffect='NO_NEW_WRITE_ATTESTED',reportedTurn=null}={}){
 const uncertain=stateEffect==='UNKNOWN_AFTER_RUNTIME_ATTEMPT'||stateEffect==='COMMITTED_UNDELIVERED';
 const slots={
  ESITO:(uncertain?'UNKNOWN | HOST_ONLY | NO_VERIFIED_IKANT_ANSWER':'NOT_RUN | HOST_ONLY | NO_VERIFIED_IKANT_ANSWER'),A:'',
  B:'HOST_PORT: evento elaborato, nessuna risposta originale iKant accettata.',
  PROVA:'NESSUNA RICEVUTA RUNTIME ACCETTATA; state_effect='+stateEffect+'; consegna nativa NOT_ATTESTED.',
  EDGE:'Turno non verificato: '+code+'. '+(uncertain?'Lo stato potrebbe essere avanzato; vietato ripetere con un nuovo requestId.':'Nessun testo Host puo riempire A.'),
  NEXT:'Verificare runner e sorgenti prima di un nuovo turno.'
 };
 const frame=renderOneShell(slots);
 const visual=projectOneShellVisual({frame:{origin:'HOST_METHOD_ONLY',slots,text:frame},route:'HOST_METHOD_ONLY'});
 return Object.freeze({schema:'ikant-edu-session-host-ingress/1',
  status:'NO_VERIFIED_OWNER_ANSWER',origin:'HOST_METHOD_ONLY',
  owner_status:code,new_turn:false,state_effect:stateEffect,
  state_may_have_advanced:uncertain,
  reported_owner_turn:stateEffect==='COMMITTED_UNDELIVERED'&&Number.isInteger(reportedTurn)?reportedTurn:null,
  retry_policy:uncertain?'NO_AUTOMATIC_RETRY_KEEP_REQUEST_ID':'NO_AUTOMATIC_RETRY',
  oneshell:Object.freeze({slots:Object.freeze(slots),text:frame}),
  visual,native_chat_delivery:'NOT_ATTESTED',mcp_invoked:false});
}
const canonicalRequest=text=>text.normalize('NFKC').trim().replace(/\s+/g,' ');
function hostIngressAccepted(raw,text,sourceReceipt){
 if(!isLocalSourceReceipt(sourceReceipt) ||
    raw?.schema!=='ikant-edu-session-chat-turn/1' ||
    raw.status!=='PASS_SCOPED'||raw.origin!=='SESSION_CHAT_LOCAL_NODE'||
    raw.new_turn!==true||raw.mcp_invoked!==false||
    raw.native_chat_delivery!=='NOT_ATTESTED'||
    raw.source_git_head!==sourceReceipt.expected_head||
    raw.source_image_kind!==sourceReceipt.source_kind||
    raw.receipt?.evidence_class!=='LOCAL_SOFTWARE_SELF_RECEIPT'||
    raw.receipt.request_sha256!==sha(canonicalRequest(text))||
    typeof raw.answer!=='string'||!raw.answer.trim()||
    raw.receipt.answer_sha256!==sha(raw.answer)||
    raw.oneshell?.origin!=='SESSION_CHAT_LOCAL_NODE'||
    raw.oneshell.receipt_class!=='LOCAL_SOFTWARE_SELF_RECEIPT'||
    raw.oneshell.slots?.A!==raw.answer||
    raw.visual?.slots?.A!==raw.answer||
    raw.visual.original_a_sha256!==sha(raw.answer)||
    raw.oneshell.text!==renderOneShell(raw.oneshell.slots)||
    raw.visual.machine_order?.join('|')!=='ESITO|A|B|PROVA|EDGE|NEXT')
   throw new TypeError('HOST_PORT_OWNER_PROOF_INVALID');
 return Object.freeze({schema:'ikant-edu-session-host-ingress/1',
   status:'PASS_SCOPED',origin:'SESSION_CHAT_LOCAL_NODE',
   owner_status:raw.status,new_turn:true,source_git_head:sourceReceipt.expected_head,
   owner_receipt:raw.receipt,oneshell:raw.oneshell,visual:raw.visual,
   native_chat_delivery:'NOT_ATTESTED',mcp_invoked:false});
}
/** Ingress owns no cognition. Every accepted line maps to exactly one attempt;
 * timeout/interruption is NOT replay authority, and any failure yields blank A.
 */
export async function runHostIngressLines(input=process.stdin,output=process.stdout,{sourceReceipt=null}={}){
 if(!isLocalSourceReceipt(sourceReceipt))throw new TypeError('HOST_PORT_SOURCE_RECEIPT_REQUIRED');
 const runtime=configuredLocalRuntime(sourceReceipt);
 const lines=createInterface({input,crlfDelay:Infinity});
 try{
  for await(const line of lines){
   if(!line.trim())continue;
   let result,attempted=false,raw=null;
   try{
    if(line.length>16384)throw new TypeError('LOCAL_REQUEST_INVALID');
    const request=JSON.parse(line);
    attempted=true;
    raw=await runtime.turn(request);
    result=raw.status==='PASS_SCOPED'
       ?hostIngressAccepted(raw,request.text,sourceReceipt)
       :hostIngressBlank(raw.status==='ALREADY_APPLIED'?'ALREADY_APPLIED':'HOST_PORT_OWNER_PROOF_INVALID');
   }catch(err){
     // A turn may already be committed when projection/transport fails.
     // Never claim rollback, never silently replay with a fresh requestId.
     const stateEffect=raw?.status==='PASS_SCOPED'?'COMMITTED_UNDELIVERED':
       attempted?'UNKNOWN_AFTER_RUNTIME_ATTEMPT':'NO_NEW_WRITE_ATTESTED';
     result=hostIngressBlank(safeError(err),{
       stateEffect,reportedTurn:raw?.receipt?.turn??null});
   }
   output.write(JSON.stringify(result)+'\n');
  }
 }finally{runtime.close();}
}

if(process.argv[1]&&fileURLToPath(import.meta.url)===fileURLToPath(new URL('file://'+process.argv[1])))
 runLocalSessionLines().catch(()=>{process.exitCode=1;});
