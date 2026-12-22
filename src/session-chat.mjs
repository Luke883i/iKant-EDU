export {buildCognitiveBacklog,renderCognitiveBacklog,createCognitiveBacklogFile} from './cognitive-backlog.mjs';
import {createCognitiveDiaryDelivery,diaryObservation,checkCognitiveDiaryReadiness,exportContinuityArchive,moveContinuityArchive} from './cognitive-backlog.mjs';
/**
 * Session-chat local runner (JSON lines). Distinct from MCP.
 * A Project prompt NEVER starts this process. A separately authorized
 * host runner must execute it and read the actual output before attribution.
 * Existing cognitiveTurn, StateVault and receipt validator remain sole owners.
 */
import {createHash,createHmac,randomBytes} from 'node:crypto';
import {createInterface} from 'node:readline';
import {fileURLToPath} from 'node:url';
import {isAbsolute} from 'node:path';
import {prepareCheckoutFocusSource,isLocalSourceReceipt,verifyLocalSource} from './session-bootstrap.mjs';
import {StateVault} from './store.mjs';
import {deploymentMode,revokeFocusForProcess} from './focus-trust-policy.mjs';
import {cognitiveTurn,readFocusTurnObservation,readFocusBinding,deriveSelfLens,MAX_IKANT_RESPONSE_UTF16,verifyLocalTurnReceipt,commonTextFingerprint,addEvidence,retractSourceFamily,sourceFamilySummary,precommitClaimForecast,reconcileClaimOutcome,deriveCognitiveDelta,applyCognitiveDelta,revertCognitiveDelta,forgetMemory,addSchedule,dueTasks,perceiveMedia,proposeLongHorizon,reviseLongHorizon,mcpIsSharedTextTurn,goldReality,engineeringSelfModel,engineeringForecast,engineeringReconcile} from './core.mjs';
import {openAIProviderFromEnvironment,buildResponseRequest,isOpenAIResponsesPort} from './openai-responses.mjs';
import {renderOneShell} from './oneshell.mjs';
import {projectOneShellVisual,renderOneShellReaderHtml} from './oneshell-visual.mjs';

const hostLanguagePorts=new WeakSet();
// Route is private to the actual local runtime, not a caller-declared label.
const languagePort=Symbol('local language port');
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
/** Explicit Host->Node local K2 operations. This is not natural-language parsing or
 * ChatGPT dispatch. An independently authorized Host must translate an actual
 * user instruction into this bounded request; the ack is a local declaration,
 * NOT an authentication/consent receipt. No operation can fill OneShell A.
 */
const K2_ACTIONS=new Set(['ADD_EVIDENCE','REVOKE_FAMILY','FAMILY_SUMMARY',
 'PRECOMMIT','RECONCILE','APPLY_DELTA','REVERT_DELTA']);
const K2_ACK='CALLER_REQUESTED_LOCAL_HYPOTHESIS_ONLY';
function k2Arguments(input){
 if(!input||typeof input!=='object'||Array.isArray(input)||
  Object.keys(input).some(k=>!['event','action','data','requestId','session','persist','ack'].includes(k))||
  input.event!=='k2_command'||!K2_ACTIONS.has(input.action)||
  !input.data||typeof input.data!=='object'||Array.isArray(input.data)||
  JSON.stringify(input.data).length>8192||
  typeof input.requestId!=='string'||!SESSION.test(input.requestId)||
  typeof (input.session??'default')!=='string'||!SESSION.test(input.session??'default')||
  typeof (input.persist??false)!=='boolean')throw new TypeError('K2_COMMAND_INVALID');
 if(input.action!=='FAMILY_SUMMARY'&&input.ack!==K2_ACK)
  throw new TypeError('K2_COMMAND_ACK_REQUIRED');
 return {...input,session:input.session??'default',persist:input.persist??false};
}
const K2_FIELDS=Object.freeze({
 ADD_EVIDENCE:['claimId','statement','sourceId','sourceType','relation','observedAt','sourceFingerprint','sourceBody','expiresAt'],
 REVOKE_FAMILY:['sourceFingerprint'],FAMILY_SUMMARY:['now','maxAgeDays'],
 PRECOMMIT:['forecastId','claimId','committedAt','resolveAfter'],
 RECONCILE:['forecastId','claimId','observed','observedAt','receivedAt','sourceId','sourceBody','sourceFingerprint','sourceType'],
 APPLY_DELTA:['forecastId'],REVERT_DELTA:['deltaId']
});
function k2Transition(state,a,principal){
 if(Object.keys(a.data).some(k=>!K2_FIELDS[a.action].includes(k)))
  throw new TypeError('K2_COMMAND_INVALID');
 const session=a.session,d=a.data;
 if(a.action==='ADD_EVIDENCE')return addEvidence(state,d,principal,session);
 if(a.action==='REVOKE_FAMILY')return retractSourceFamily(state,d,principal,session);
 if(a.action==='PRECOMMIT')return precommitClaimForecast(state,d,principal,session);
 if(a.action==='RECONCILE')return reconcileClaimOutcome(state,d,principal,session);
 if(a.action==='APPLY_DELTA'){
  const delta=deriveCognitiveDelta(state,{forecastId:d.forecastId},principal,session);
  return applyCognitiveDelta(state,{delta},principal,session);
 }
 if(a.action==='REVERT_DELTA')return revertCognitiveDelta(state,d,principal,session);
 throw new TypeError('K2_COMMAND_INVALID');
}
function k2Projection(action,outcome){
 if(action==='ADD_EVIDENCE')return {claim_id:outcome.claim.id,claim_status:outcome.claim.status};
 if(action==='REVOKE_FAMILY')return {status:outcome.status,removed_sources:outcome.removedSources??0,
   affected_claims:outcome.affectedClaims??[]};
 if(action==='PRECOMMIT')return {status:outcome.status,forecast_id:outcome.forecast.id,
  predicted:outcome.forecast.predicted,forecast_sha256:outcome.forecast.commitSha256};
 if(action==='RECONCILE')return {status:outcome.status,forecast_id:outcome.forecast.id,
  outcome_sha256:outcome.outcome.receiptSha256};
 if(action==='APPLY_DELTA')return {status:outcome.status,delta_id:outcome.delta.id,
  delta_sha256:outcome.delta.deltaSha256};
 if(action==='REVERT_DELTA')return {status:outcome.status,delta_id:outcome.delta?.id??null};
 return {status:'NOT_ATTESTED'};
}

export function sessionChatOneShell({result,state,text,media=null,principal,session,persistence,sourceReceipt=null,compactHostFrame=false,[languagePort]:provider=null}={}){
 if(!state||!result||!verifyLocalTurnReceipt({result,state,text,media,principal,session}))
    throw new TypeError('SESSION_CHAT_OWNER_RECEIPT_INVALID');
 const r=result.receipt;
 const slots={
  ESITO:'PASS_SCOPED | LOCAL_NODE_EXECUTED | NOT_NATIVE_CHATGPT',
  A:result.answer,
  B:(compactHostFrame?'iKant Node: facolta coordinate; ':'LOCAL_SESSION_CHAT_NODE: primitive cognitive iKant eseguite in Node locale, senza MCP; ')+(r.provider_invoked?(hostLanguagePorts.has(provider)?'testo da relay Host locale validato dal core; identita Host non attestata.':isOpenAIResponsesPort(provider)?'testo da bridge OpenAI Responses validato dal core; origine non attestata.':'testo iniettato validato dal core; origine esterna non attestata.'):'risposta locale del core, senza completamento linguistico iniettato.'),
  PROVA:compactHostFrame?('Turno '+r.turn+'; answer_sha256='+r.answer_sha256+
    '; provider_invoked='+r.provider_invoked+'; source_head_local='+
    (sourceReceipt?.expected_head??'NOT_ATTESTED')+'; ricevuta completa nel record JSONL (nessun link creato).'):
    'Ricevuta software locale: request_sha256='+r.request_sha256+
    '; answer_sha256='+r.answer_sha256+'; state_sha256='+r.state_sha256+
    '; constitution_sha256='+r.constitution_sha256+'; provider_invoked='+r.provider_invoked+
    '; persistence='+persistence.status+'; source_head_local='+
    (sourceReceipt?.expected_head??'NOT_ATTESTED')+'; source_kind_local='+
    (sourceReceipt?.source_kind??'NOT_ATTESTED')+'. Hash non firmati; origine GitHub esterna non attestata.',
  EDGE:compactHostFrame?'Identita Host, UI ChatGPT e qualita semantica NON ATTESTATE.':
    'Installazione prompt, consegna UI ChatGPT, identita nativa e continuita oltre il processo NON ATTESTATE.',
  NEXT:compactHostFrame?'Verificare il prossimo turno nella stessa sessione autorizzata.':
    'Verificare la sorgente eseguita e la consegna effettiva prima di attribuire un turno al prodotto.'
 };
 const identity=result.response_observation?.identity_projection;
 if(identity){
  // The full validated witness stays in JSONL; compact Host telemetry retains
  // the existing receipt budget and never promotes delegated semantics.
  if(compactHostFrame){
   if(identity.delivery==='LOCAL_CORE_CONSTITUTIONAL_ANSWER')slots.PROVA=slots.PROVA.replace('ricevuta completa nel record JSONL (nessun link creato).','identity_delivery='+identity.delivery+'; JSONL.');
  }else slots.PROVA+='; identity_projection_sha256='+identity.projection_sha256+'; identity_delivery='+identity.delivery+'.';
 }
 const rendered=renderOneShell(slots);
 return Object.freeze({schema:'ikant-edu-oneshell/1',origin:'SESSION_CHAT_LOCAL_NODE',
  receipt_class:'LOCAL_SOFTWARE_SELF_RECEIPT',native_chat_delivery:'NOT_ATTESTED',
  slots:Object.freeze(slots),text:rendered});
}
// Read-only operations shared by both local transports. No transaction or write.
const READ_FIELDS=Object.freeze({
 ikant_memory_view:['session'],ikant_forget_preview:['session','id'],
 ikant_schedule_preview:['session','id','description','dueAt'],ikant_due:['session','now'],
 ikant_perceive:['media'],ikant_long_plan:['text'],ikant_replan_preview:['text','checkpoint','outcome']
});
export function readCapability(name,a,{vault,principal}){
 if(!Object.hasOwn(READ_FIELDS,name)||!a||typeof a!=='object'||Array.isArray(a)||
   Object.keys(a).some(k=>!READ_FIELDS[name].includes(k)))throw new TypeError('LOCAL_CAPABILITY_INVALID');
 const session=a.session??'default';
 if(typeof session!=='string'||!SESSION.test(session))throw new TypeError('LOCAL_SESSION_INVALID');
 if(name==='ikant_perceive')return perceiveMedia(a.media);
 if(name==='ikant_long_plan')return proposeLongHorizon(a.text);
 if(name==='ikant_replan_preview')return reviseLongHorizon(proposeLongHorizon(a.text),{checkpoint:a.checkpoint,outcome:a.outcome,approved:true});
 const state=vault.load(principal,session);
 if(name==='ikant_memory_view')return {session,episodes:state.episodes.map(e=>({id:e.id,text:e.text,supports:e.supports})),scope:state.scope,durable:!!vault.db&&vault.audit(principal,session).events>0};
 if(name==='ikant_forget_preview'){const f=forgetMemory(state,a.id,principal,session);return {preview:f.status,impacted_ids:f.removed,executed:false,authorization:'TRUSTED_USER_ACTION_REQUIRED'};}
 if(name==='ikant_schedule_preview'){const p=addSchedule(state,{id:a.id,description:a.description,dueAt:a.dueAt,approved:true},principal,session);return {task:p.task,persisted:false,executed:false,requires_user_approval:true};}
 return {tasks:dueTasks(state,a.now??new Date().toISOString()),background_execution:false};
}
export function advancedArguments(input){
 if(!input||typeof input!=='object'||Array.isArray(input))throw new TypeError('LOCAL_REQUEST_INVALID');
 const {remember=false,shareMemory=false,media=null,shareMedia=false,feedback=null,...plain}=input;
 const a=argumentsFor(plain);
 if([remember,shareMemory,shareMedia].some(x=>typeof x!=='boolean')||(a.persist&&remember))
  throw new TypeError('LOCAL_ADVANCED_ARGUMENT_INVALID');
 if(media!==null&&(!media||typeof media!=='object'||Array.isArray(media)||Object.keys(media).some(k=>!['type','base64'].includes(k))))throw new TypeError('LOCAL_ADVANCED_ARGUMENT_INVALID');
 if(feedback!==null&&(!feedback||typeof feedback!=='object'||Array.isArray(feedback)||Object.keys(feedback).some(k=>!['correct','turn','requestId'].includes(k))))throw new TypeError('LOCAL_ADVANCED_ARGUMENT_INVALID');
 const x={...a,remember,shareMemory,media,shareMedia,feedback};
 if(mcpIsSharedTextTurn(x))throw new TypeError('LOCAL_ADVANCED_ARGUMENT_INVALID');
 return {...x,persist:remember||a.persist};
}
export const advancedFingerprint=a=>{
 const material=[a.text,a.remember===true,a.shareMemory===true,a.media??null,a.shareMedia===true,a.feedback??null];
 // Preserve all historical ordinary/legacy-memory advanced fingerprints.
 // Archive-only advanced requests need a distinct persistence-bound fingerprint.
 if(a.persist===true&&a.remember!==true)material.push('archive-only-v2');
 return sha(JSON.stringify(material));
};
export function readStatus(a,{mcpExecuted=false}={}){
 if(!a||typeof a!=='object'||Array.isArray(a)||Object.keys(a).some(k=>!['view','expectedHead','question','goldId','text','facet','observedMode'].includes(k)))throw TypeError('LOCAL_CAPABILITY_INVALID');
 if(Object.keys(a).length===0)return goldReality({mcpExecuted});
 if(a.view!=='engineering')throw TypeError('ENGINEERING_VIEW_REQUIRED');
 let sourceReceipt=null;
 if(typeof a.expectedHead==='string'){try{sourceReceipt=verifyLocalSource({expectedHead:a.expectedHead});}catch{}}
 if(a.text!==undefined||a.facet!==undefined||a.observedMode!==undefined){
  if(typeof a.text!=='string'||typeof a.facet!=='string')throw TypeError('ENGINEERING_FORECAST_REQUIRES_TEXT_AND_FACET');
  const forecast=engineeringForecast({sourceReceipt,text:a.text,facet:a.facet});
  return a.observedMode===undefined?forecast:{forecast,reconciliation:engineeringReconcile({forecast,observedMode:a.observedMode,sourceReceipt})};
 }
 return engineeringSelfModel({sourceReceipt,question:a.question??null,goldId:a.goldId??null});
}
export async function authorizedBacklogExport(a,{vault,principal,allowExport=false,exportAuthorizer=null}){
 if(!a||typeof a!=='object'||Array.isArray(a)||Object.keys(a).some(k=>k!=='session'))throw TypeError('LOCAL_CAPABILITY_INVALID');
 const session=a.session??'default';if(typeof session!=='string'||!SESSION.test(session))throw TypeError('LOCAL_SESSION_INVALID');
 if(!allowExport||!vault.db)throw Error('EXPORT_NOT_AUTHORIZED_OR_NOT_RECORDED');
 if(typeof exportAuthorizer!=='function'||await exportAuthorizer({principal,session,purpose:'EXPORT_OWN_RECORDED_BACKLOG'})!==true)throw Error('EXPORT_TRUSTED_USER_APPROVAL_REQUIRED');
 return vault.exportBacklog(principal,session,{approved:true});
}
export function createSessionChatRuntime({vault=new StateVault(),principal='session-chat-local',provider=null,allowDurable=false,sourceReceipt=null,allowReflectiveRepair=false,compactHostFrame=false,readerHtml=false,allowAdvanced=false,allowFeedback=false,allowProviderMemory=false,allowProviderMedia=false,allowExport=false,exportAuthorizer=null,observeDiary=null,continuityAuthorizer=null,allowContinuity=false}={}){
 if(typeof principal!=='string'||!SESSION.test(principal))throw new TypeError('LOCAL_PRINCIPAL_INVALID');
 if(typeof readerHtml!=='boolean')throw new TypeError('LOCAL_READER_OPT_IN_INVALID');
 const fingerprint=a=>commonTextFingerprint(a);
 const observedSource=sourceReceipt&&isLocalSourceReceipt(sourceReceipt)?sourceReceipt:null;
 async function command(input){
  const a=k2Arguments(input);
  if(a.persist&&(!allowDurable||!vault.db))throw new TypeError('LOCAL_PERSIST_REQUIRES_OPERATOR_AND_USER');
  if(!a.persist&&vault.db&&vault.audit(principal,a.session).events>0)
   throw new TypeError('LOCAL_DURABLE_SESSION_REQUIRES_EXPLICIT_OPT_IN');
  if(a.action==='FAMILY_SUMMARY'){
   if(Object.keys(a.data).some(k=>!K2_FIELDS.FAMILY_SUMMARY.includes(k)))
    throw new TypeError('K2_COMMAND_INVALID');
   const summary=sourceFamilySummary(vault.load(principal,a.session),a.data);
   return Object.freeze({schema:'ikant-edu-k2-command/1',status:'PASS_SCOPED',
    action:a.action,projection:summary,new_turn:false,answer:null,oneshell:null,
    origin:'SESSION_CHAT_LOCAL_NODE',native_chat_delivery:'NOT_ATTESTED',
    external_truth:'NOT_ATTESTED',mcp_invoked:false,
    source_git_head:observedSource?.expected_head??'NOT_ATTESTED'});
  }
  const fingerprintValue=sha(JSON.stringify([a.action,a.data,a.session,a.persist]));
  const result=await vault.transact(principal,a.session,state=>{
   const prior=(state.k2CommandKeys??[]).find(x=>x.id===a.requestId);
   if(prior){
    if(prior.fingerprint!==fingerprintValue)
     throw new TypeError('K2_REQUEST_ID_REUSED_WITH_DIFFERENT_INPUT');
    return {state,noWrite:true,status:'ALREADY_APPLIED',projection:null};
   }
   if((state.k2CommandKeys??[]).length>=256)throw new Error('K2_COMMAND_LEDGER_CAPACITY');
   const outcome=k2Transition(state,a,principal);
   // A fresh mutating-command key must be bound even if its domain effect is
   // already satisfied. Only a recorded replay (above) is a transaction no-op.
   const next=outcome.noWrite===true?structuredClone(state):outcome.state;
   if(outcome.noWrite===true)next.seq++;
   next.k2CommandKeys??=[];
   next.k2CommandKeys.push({id:a.requestId,fingerprint:fingerprintValue,seq:next.seq});
   return {...outcome,state:next,noWrite:false,projection:k2Projection(a.action,outcome)};
  },{durable:a.persist,eventType:'K2_COGNITIVE'});
  return Object.freeze({schema:'ikant-edu-k2-command/1',
   status:result.noWrite?'ALREADY_APPLIED':'PASS_SCOPED',
   action:a.action,projection:result.projection,new_turn:false,answer:null,oneshell:null,
   origin:'SESSION_CHAT_LOCAL_NODE',native_chat_delivery:'NOT_ATTESTED',
   external_truth:'NOT_ATTESTED',consent_authority:'HOST_DECLARATION_NOT_INDEPENDENT_AUTH',
   mcp_invoked:false,source_git_head:observedSource?.expected_head??'NOT_ATTESTED',
   state_seq:result.state.seq,
   projection_sha256:sha(JSON.stringify(result.projection))});
 }
 // Narrow Host preparation: exact existing K2 request, no persistence, no grant.
 async function prepareEvidence(input,readback=false){
  if(!observedSource||!isLocalSourceReceipt(observedSource)||!input||input.event!==(readback?'k2_prepare_readback':'k2_prepare')||input.persist!==false||input.action!=='ADD_EVIDENCE'||input.ack!==K2_ACK)throw new TypeError('K2_COMMAND_INVALID');
  const a=k2Arguments({...input,event:'k2_command'});
  if(!['SUPPORT','CONTRADICT'].includes(a.data.relation)||!['user','document'].includes(a.data.sourceType)||!['claimId','statement','sourceId'].every(k=>typeof a.data[k]==='string'&&a.data[k].trim())||Object.keys(a.data).some(k=>!K2_FIELDS.ADD_EVIDENCE.includes(k)||!(typeof a.data[k]==='string'||a.data[k]===null)))throw new TypeError('K2_COMMAND_INVALID');
  const fingerprintValue=sha(JSON.stringify([a.action,a.data,a.session,a.persist]));
  if(!readback){const accepted=await command(a);if(accepted.status!=='PASS_SCOPED')throw new Error('K2_COMMAND_INVALID');}
  const state=vault.load(principal,a.session),row=(state.k2CommandKeys??[]).find(x=>x.id===a.requestId);
  const matched=row?.fingerprint===fingerprintValue&&row.seq===state.seq;
  const lens=matched?deriveSelfLens(state,{principal,session:a.session}):null;
  return Object.freeze({schema:'ikant-edu-k2-preparation/1',status:matched?'APPLIED':'NOT_ATTESTED',basis:readback?'SAME_ID_LOCAL_READBACK':'OWNER_COMMAND_OBSERVED',request_id:a.requestId,session:a.session,source_git_head:observedSource.expected_head,request_sha256:fingerprintValue,new_turn:false,answer:null,oneshell:null,authority:0,external_truth:'NOT_ATTESTED',...(lens?{seq:lens.seq,turn:state.turns,state_sha256:lens.state_sha256}:{})});
 }
 // Local read-only preview, never a turn or an authorization. The ephemeral
 // scope is already owned by this runtime; an ordinary turn rechecks the state.
 function focusBinding(input){
  const a=argumentsFor(input);
  if(!observedSource||a.persist||vault.db||!(deploymentMode()==='CANARY'||process.env.IKANT_HOST_K2_PREPARATION==='1'))throw Error('FOCUS_BINDING_NOT_AVAILABLE');
  const state=vault.load(principal,a.session);
  if((state.requestKeys??[]).some(k=>k.id===a.requestId)||(state.k2CommandKeys??[]).some(k=>k.id===a.requestId))throw Error('FOCUS_BINDING_REQUEST_USED');
  const binding=readFocusBinding({text:a.text,state,principal,session:a.session});
  return Object.freeze({schema:'ikant-focus-binding/1',source_head:observedSource.expected_head,request_id:a.requestId,
    mode:deploymentMode(),...binding,new_turn:false,answer:null,oneshell:null,external:'NOT_ATTESTED'});
 }
 function validateTurnGrants(a,advanced){
  if(advanced&&!allowAdvanced)throw new TypeError('LOCAL_ADVANCED_DISABLED');
  if(a.shareMemory===true&&!allowProviderMemory)throw new TypeError('LOCAL_PROVIDER_MEMORY_DISABLED');
  if(a.shareMedia===true&&!allowProviderMedia)throw new TypeError('LOCAL_PROVIDER_MEDIA_DISABLED');
  if(a.feedback!=null&&!allowFeedback)throw new TypeError('LOCAL_FEEDBACK_DISABLED');
  if(a.persist && (!allowDurable||!vault.db))throw new TypeError('LOCAL_PERSIST_REQUIRES_OPERATOR_AND_USER');
  if(!a.persist && vault.db && vault.audit(principal,a.session).events>0)
    throw new TypeError('LOCAL_DURABLE_SESSION_REQUIRES_EXPLICIT_OPT_IN');
 }
 async function turn(input,advanced=false){
  const a=advanced?advancedArguments(input):argumentsFor(input);
  validateTurnGrants(a,advanced);
  const result=await vault.transact(principal,a.session,async state=>{
   const prior=(state.requestKeys??[]).find(r=>r.id===a.requestId);
   if(prior){
    if(advanced){if(prior.fingerprint!==advancedFingerprint(a))throw new TypeError('LOCAL_REQUEST_ID_REUSED_WITH_DIFFERENT_INPUT');}
    else if(prior.fingerprint!==fingerprint(a))throw new TypeError('LOCAL_REQUEST_ID_REUSED_WITH_DIFFERENT_INPUT');
    return {state,noWrite:true,result:{status:'ALREADY_APPLIED',turn:prior.turn,request_id:a.requestId}};
   }
   const proposed=await cognitiveTurn({text:a.text,state,principal,session:a.session,requestId:a.requestId,
    requestFingerprint:advanced?advancedFingerprint(a):fingerprint(a),remember:a.remember===true,shareMemoryWithProvider:a.shareMemory===true,
    media:a.media??null,shareMediaWithProvider:a.shareMedia===true,feedback:a.feedback??null,provider,allowReflectiveRepair});
   const evidence={state:proposed.state,result:proposed.result,text:a.text,media:a.media??null,principal,session:a.session};
   if(!verifyLocalTurnReceipt(evidence))throw new Error('LOCAL_PRECOMMIT_RECEIPT_FAILURE');
   const prelim=sessionChatOneShell({...evidence,persistence:{status:'NOT_COMMITTED_PREFLIGHT'},sourceReceipt:observedSource,compactHostFrame,[languagePort]:provider});
   const preview=projectOneShellVisual({frame:prelim,route:'SESSION_CHAT_LOCAL_NODE',originalAnswer:proposed.result.answer});
   if(readerHtml)renderOneShellReaderHtml({projection:preview,ownerEvidence:evidence});
   return {...proposed,archive:a.persist?{text:a.text,answer:proposed.result.answer,receipt:proposed.result.receipt}:null};
  },{durable:a.persist,eventType:'TURN'});
  if(result.noWrite===true)return Object.freeze({
    schema:'ikant-edu-session-chat-turn/1',status:'ALREADY_APPLIED',request_id:a.requestId,
    oneshell:null,visual:null,answer:null,new_turn:false,native_chat_delivery:'NOT_ATTESTED'
  });
  const proof={state:result.state,result:result.result,text:a.text,media:a.media??null,principal,session:a.session};
  if(!verifyLocalTurnReceipt(proof))throw new Error('LOCAL_POSTCOMMIT_RECEIPT_FAILURE');
  const frame=sessionChatOneShell({...proof,persistence:result.persistence,sourceReceipt:observedSource,compactHostFrame,[languagePort]:provider});
  // Read-only, bounded observer, after the existing postcommit receipt check.
  if(observeDiary)try{observeDiary(diaryObservation(result.result,a.session,result.persistence));}catch{/* diary cannot revoke an accepted answer */}
  const visual=projectOneShellVisual({frame,route:'SESSION_CHAT_LOCAL_NODE',originalAnswer:result.result.answer});
  // Operator opt-in only; the ordinary JSONL turn and schema are unchanged.
  const reader=readerHtml?renderOneShellReaderHtml({projection:visual,ownerEvidence:proof}):null;
  // Only from the original result after the existing postcommit receipt check;
  // no source pin, no publication. The sidecar is optional and not a grant.
  const focus=readFocusTurnObservation(result.result);
  return Object.freeze({schema:'ikant-edu-session-chat-turn/1',
    status:'PASS_SCOPED',origin:'SESSION_CHAT_LOCAL_NODE',
    native_chat_delivery:'NOT_ATTESTED',mcp_invoked:false,
    source_git_head:observedSource?.expected_head??'NOT_ATTESTED',
    source_image_kind:observedSource?.source_kind??'NOT_ATTESTED',
    source_origin:'LOCAL_READBACK_NOT_GITHUB_ATTESTATION',
    answer:result.result.answer,receipt:result.result.receipt,persistence:result.persistence,
    permissions:result.result.permissions,oneshell:frame,visual,new_turn:true,
    ...(result.result.response_observation?.identity_projection?{identity_projection:Object.freeze({...result.result.response_observation.identity_projection})}:{}),
    ...(result.result.central_coherence.schema==='ikant-edu-central-coherence/2'?{central_coherence:result.result.central_coherence}:{}),
    ...(focus&&isLocalSourceReceipt(observedSource)&&focus.source_head===observedSource.expected_head?{focus_selection:focus}:{}),
    ...(readerHtml?{reader_html:reader}:{})});
 }
 // A separate local metadata query, never a cognitive turn or a replay.
 function reconcile(input){
  if(!input||typeof input!=='object'||Array.isArray(input)||
    Object.keys(input).some(k=>!['event','text','requestId','session','persist','ack'].includes(k))||
    input.event!=='reconcile_turn'||input.ack!=='CALLER_REQUESTED_LOCAL_RECONCILIATION')
   throw new TypeError('LOCAL_RECONCILIATION_ARGUMENT_INVALID');
  const {event,ack,...args}=input,a=argumentsFor(args);
  if(a.persist&&(!allowDurable||!vault.db))throw new TypeError('LOCAL_PERSIST_REQUIRES_OPERATOR_AND_USER');
  const observation=vault.reconcileTurn(principal,a.session,{requestId:a.requestId,
    fingerprint:fingerprint(a),persist:a.persist});
  return Object.freeze({schema:'ikant-edu-turn-reconciliation/1',...observation,
    origin:'SESSION_CHAT_LOCAL_NODE',request_id:a.requestId,session:a.session,
    new_turn:false,answer:null,oneshell:null,original_answer:'NOT_REDELIVERED',
    native_chat_delivery:'NOT_ATTESTED',mcp_invoked:false,
    source_git_head:observedSource?.expected_head??'NOT_ATTESTED'});
 }
 function reconcileAdvanced(input){
  if(!input||typeof input!=='object'||Array.isArray(input)||input.event!=='reconcile_advanced_turn'||input.ack!=='CALLER_REQUESTED_LOCAL_RECONCILIATION')
   throw new TypeError('LOCAL_RECONCILIATION_ARGUMENT_INVALID');
  const {event,ack,...args}=input,a=advancedArguments(args);
  validateTurnGrants(a,true);
  const observation=vault.reconcileTurn(principal,a.session,{requestId:a.requestId,fingerprint:advancedFingerprint(a),persist:a.persist});
  return Object.freeze({schema:'ikant-edu-turn-reconciliation/1',...observation,
    origin:'SESSION_CHAT_LOCAL_NODE',request_id:a.requestId,session:a.session,
    new_turn:false,answer:null,oneshell:null,original_answer:'NOT_REDELIVERED',
    native_chat_delivery:'NOT_ATTESTED',mcp_invoked:false,
    source_git_head:observedSource?.expected_head??'NOT_ATTESTED'});
 }
 function exportSession({session='default',approved=false}={}){
  if(!allowDurable||!vault.db)throw new Error('LOCAL_EXPORT_OPERATOR_DISABLED');
  return vault.exportBacklog(principal,session,{approved});
 }
 async function capability(input){
  if(!input||typeof input!=='object'||Array.isArray(input)||Object.keys(input).some(k=>!['event','action','data','ack'].includes(k))||input.event!=='capability'||input.ack!=='CALLER_REQUESTED_LOCAL_READ_ONLY')throw new TypeError('LOCAL_CAPABILITY_INVALID');
  const projection=input.action==='ikant_status'?readStatus(input.data):input.action==='ikant_export'?await authorizedBacklogExport(input.data,{vault,principal,allowExport,exportAuthorizer}):readCapability(input.action,input.data,{vault,principal});
  return Object.freeze({schema:'ikant-local-capability/1',status:'PASS_SCOPED',action:input.action,projection,new_turn:false,answer:null,oneshell:null,origin:'SESSION_CHAT_LOCAL_NODE',mcp_invoked:false,native_chat_delivery:'NOT_ATTESTED',external_truth:'NOT_ATTESTED'});
 }
 // Deliberately absent from all JSONL/Host/MCP dispatchers. A trusted local
 // caller supplies a secret buffer and a distinct exact-intent authorizer.
 async function continuity(operation,options={}){
  if(!allowDurable||!allowExport||!allowContinuity||!vault.db||typeof continuityAuthorizer!=='function')throw Error('SCC_LOCAL_OPERATOR_REQUIRED');
  if(!options||typeof options!=='object'||Array.isArray(options))throw Error('SCC_LOCAL_ARGUMENT');
  const allowed={export:['session','password'],move:['session','password','bytes','destination','transferId','allowHistoricalGaps'],reconcile:['session','destination','transferId','snapshotSha256']};
  if(!Object.hasOwn(allowed,operation)||Object.keys(options).some(k=>!allowed[operation].includes(k)))throw Error('SCC_LOCAL_ARGUMENT');
  const session=options.session??'default';if(!SESSION.test(session))throw Error('SCC_LOCAL_ARGUMENT');
  const bound={...options,session,vault,principal,sourceReceipt:observedSource,authorize:continuityAuthorizer};
  if(operation==='export')return exportContinuityArchive(bound);
  if(operation==='move')return moveContinuityArchive(bound);
  if(!observedSource||observedSource.source_kind!=='LOCAL_GIT_TREE_AND_BLOBS_REOPENED'||verifyLocalSource({expectedHead:observedSource.expected_head}).files_sha256!==observedSource.files_sha256)throw Error('SCC_SOURCE_RECEIPT_REQUIRED');
  if(await continuityAuthorizer(Object.freeze({purpose:'SCC_RECONCILE_LOCAL_MOVE',principal,session,destination:options.destination,transferId:options.transferId,snapshotSha256:options.snapshotSha256}))!==true)throw Error('SCC_TRUSTED_APPROVAL_REQUIRED');
  return vault.continuityMoveStatus(principal,session,options);
 }
 return Object.freeze({turn:input=>turn(input),advancedTurn:input=>turn(input,true),capability,command,prepareEvidence,focusBinding,reconcile,reconcileAdvanced,exportSession,continuity,vault,close(){vault.close();}});
}
export const safeHostErrorCode=err=>{
 const code=String(err?.message??'');
 const allow=new Set(['LOCAL_REQUEST_INVALID','LOCAL_UNDECLARED_ARGUMENT','LOCAL_TEXT_INVALID',
  'LOCAL_REQUEST_ID_REQUIRED','LOCAL_SESSION_INVALID','LOCAL_REQUEST_ID_REUSED_WITH_DIFFERENT_INPUT',
  'LOCAL_RECONCILIATION_ARGUMENT_INVALID',
  'LOCAL_PERSIST_INVALID','LOCAL_PERSIST_REQUIRES_OPERATOR_AND_USER','LOCAL_DURABLE_SESSION_REQUIRES_EXPLICIT_OPT_IN',
  'SESSION_CHAT_OWNER_RECEIPT_INVALID','SESSION_CHAT_FRAME_READBACK_FAILED','HOST_PORT_OWNER_PROOF_INVALID',
  'K2_COMMAND_INVALID','K2_COMMAND_ACK_REQUIRED','K2_REQUEST_ID_REUSED_WITH_DIFFERENT_INPUT',
  'LOCAL_CAPABILITY_INVALID','LOCAL_ADVANCED_ARGUMENT_INVALID','LOCAL_ADVANCED_DISABLED','LOCAL_PROVIDER_MEMORY_DISABLED','LOCAL_PROVIDER_MEDIA_DISABLED','LOCAL_FEEDBACK_DISABLED',
  'IKANT_PROVIDER_OUTPUT_TOO_LONG','IKANT_CONTINUOUS_PROSE_REQUIRED',
  'UNATTESTED_FIRST_PERSON_IDENTITY_OR_ACTION_CLAIM','OPENAI_PROVIDER_OUTPUT_TOO_LONG',
  'HOST_BRIDGE_TIMEOUT','HOST_BRIDGE_CHANNEL_CLOSED','HOST_BRIDGE_COMPLETION_MISMATCH',
  'HOST_BRIDGE_INPUT_TOO_LARGE','HOST_BRIDGE_EVENT_INVALID','HOST_BRIDGE_EVENT_UNKNOWN',
  'HOST_BRIDGE_BUSY','HOST_BRIDGE_ANSWER_TOO_LONG','HOST_BRIDGE_PROVIDER_STATE_INVALID','DIARY_ACTIVATION_INVALID','DIARY_STATUS_INVALID','DIARY_OPT_OUT_INVALID']);
 return allow.has(code)?code:'LOCAL_SESSION_FAILURE';
};
const safeError=safeHostErrorCode;
// Only fixed, reviewed stages can be reported; raw error messages are not evidence.
const HOST_DIAGNOSTIC_STAGES=Object.freeze({
 IKANT_PROVIDER_OUTPUT_TOO_LONG:'CORE_PROVIDER_VALIDATION',
 IKANT_CONTINUOUS_PROSE_REQUIRED:'CORE_PROVIDER_VALIDATION',
 UNATTESTED_FIRST_PERSON_IDENTITY_OR_ACTION_CLAIM:'CORE_IDENTITY_VALIDATION',
 HOST_BRIDGE_ANSWER_TOO_LONG:'HOST_COMPLETION_VALIDATION',
 HOST_BRIDGE_COMPLETION_MISMATCH:'HOST_COMPLETION_CORRELATION',
 HOST_BRIDGE_TIMEOUT:'HOST_COMPLETION_TIMEOUT',
 HOST_BRIDGE_CHANNEL_CLOSED:'HOST_TRANSPORT',
 HOST_BRIDGE_INPUT_TOO_LARGE:'HOST_TRANSPORT',
 HOST_BRIDGE_BUSY:'HOST_TRANSPORT',
 OPENAI_PROVIDER_OUTPUT_TOO_LONG:'EXTERNAL_PROVIDER_VALIDATION'
});
function configuredLocalRuntime(sourceReceipt,{providerOverride=null,compactHostFrame=false,readerHtml=false,observeDiary=null}={}){
 if(providerOverride!==null && process.env.IKANT_SESSION_PROVIDER_ENABLED==='1')
  throw new Error('HOST_BRIDGE_PROVIDER_CONFLICT');
 const operatorAllowed=process.env.IKANT_SESSION_ALLOW_DURABLE==='1';
 const dbPath=process.env.IKANT_SESSION_DB_PATH??null;
 if((operatorAllowed&&!dbPath)||(!operatorAllowed&&dbPath)||
   (dbPath && (!isAbsolute(dbPath)||dbPath===':memory:')))
   throw new Error('LOCAL_DURABILITY_OPERATOR_CONFIGURATION_INVALID');
 return createSessionChatRuntime({
  vault:new StateVault({dbPath:operatorAllowed?dbPath:null}),
  allowDurable:operatorAllowed,sourceReceipt,compactHostFrame,readerHtml,observeDiary,
  allowAdvanced:process.env.IKANT_SESSION_ALLOW_ADVANCED==='1',allowFeedback:process.env.IKANT_SESSION_ALLOW_FEEDBACK==='1',
  allowProviderMemory:process.env.IKANT_SESSION_ALLOW_PROVIDER_MEMORY==='1',allowProviderMedia:process.env.IKANT_SESSION_ALLOW_PROVIDER_MEDIA==='1',
  provider:providerOverride??(process.env.IKANT_SESSION_PROVIDER_ENABLED==='1'?
    (openAIProviderFromEnvironment(process.env)??(()=>{throw Error('SESSION_PROVIDER_KIND_REQUIRED')})()):null),
  allowReflectiveRepair:process.env.IKANT_ALLOW_REFLECTIVE_REPAIR==='1'
 });
}
export async function runLocalSessionLines(input=process.stdin,output=process.stdout,{sourceReceipt=null,readerHtml=false}={}){
 const runner=configuredLocalRuntime(sourceReceipt,{readerHtml});
 const lines=createInterface({input,crlfDelay:Infinity});
 try{
  for await(const line of lines){
   if(!line.trim())continue;
   try{
    if(line.length>100000)throw new TypeError('LOCAL_REQUEST_INVALID');
    const request=JSON.parse(line);
    if(request?.event==='reconcile_advanced_turn'){output.write(JSON.stringify(runner.reconcileAdvanced(request))+'\n');continue;}
    if(line.length>16384&&!['capability','advanced_turn'].includes(request?.event))throw new TypeError('LOCAL_REQUEST_INVALID');
    const {event,...args}=request??{};
    output.write(JSON.stringify(await (event==='capability'?runner.capability(request):event==='advanced_turn'?runner.advancedTurn(args):event==='reconcile_turn'?runner.reconcile(request):event==='k2_command'?runner.command(request):runner.turn(request)))+'\n');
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
function hostIngressBlank(code,{stateEffect='NO_NEW_WRITE_ATTESTED',reportedTurn=null,completionObservation=null}={}){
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
  diagnostic:Object.freeze({schema:'ikant-host-safe-diagnostic/1',code,
   stage:HOST_DIAGNOSTIC_STAGES[code]??'UNCLASSIFIED_OR_UNVERIFIED',
   state_effect:stateEffect,
   ...(completionObservation?{completion_observation:completionObservation}:{})}),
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
   ...(raw.identity_projection?{identity_projection:raw.identity_projection}:{}),
   ...(raw.focus_selection?{focus_selection:raw.focus_selection}:{}),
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
    if(line.length>100000)throw new TypeError('LOCAL_REQUEST_INVALID');
    const request=JSON.parse(line);
    if(request?.event==='reconcile_advanced_turn'){output.write(JSON.stringify(runtime.reconcileAdvanced(request))+'\n');continue;}
    if(line.length>16384&&!['capability','advanced_turn'].includes(request?.event))throw new TypeError('LOCAL_REQUEST_INVALID');
    if(request?.event==='capability'){output.write(JSON.stringify(await runtime.capability(request))+'\n');continue;}
    if(request?.event==='reconcile_turn'){output.write(JSON.stringify(runtime.reconcile(request))+'\n');continue;}
    attempted=true;
    const {event,...args}=request??{};
    if(event==='advanced_turn')raw=await runtime.advancedTurn(args);
    else raw=await (request?.event==='k2_command'?runtime.command(request):runtime.turn(request));
    if(request?.event==='k2_command'){result=raw;output.write(JSON.stringify(result)+'\n');continue;}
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


/** Two-phase EDU Host language port. Existing cognitiveTurn requests the
 * completion as an injected provider, then validates it and lets StateVault
 * commit exactly once. Node never impersonates ChatGPT and the Host may not
 * fill OneShell A directly. This transport is NOT a native message hook.
 *
 * stdin  {event:"turn", text, requestId, session?, persist?}
 * stdout {event:"host_language_request", challenge, prompt_sha256, instructions, input, ...}
 * stdin  {event:"host_completion", challenge, requestId, prompt_sha256, answer}
 * stdout ikant-edu-session-host-ingress/1 (A only from verified Node turn)
 */
export async function runHostLanguageLines(input=process.stdin,output=process.stdout,
 {sourceReceipt=null,replyTimeoutMs=90000,diary=null,requireDiary=false,diaryInitiallyEnabled=diary!==null}={}){
 if(!isLocalSourceReceipt(sourceReceipt))throw new TypeError('HOST_PORT_SOURCE_RECEIPT_REQUIRED');
 if(!Number.isSafeInteger(replyTimeoutMs)||replyTimeoutMs<20||replyTimeoutMs>120000)
  throw new TypeError('HOST_BRIDGE_TIMEOUT_INVALID');
 let diaryAfterAccepted=!diaryInitiallyEnabled||diary===null?null:createCognitiveDiaryDelivery({
  ...diary,expectedHead:sourceReceipt.expected_head});
 let active=null,pending=null,diaryRevoked=false,focusRevocation=null;
 // One bounded, process-local disposition observation, not a second journal,
 // durable witness or permission to replay. No A, receipt body or artifact path.
 let lastTerminal=null;
 const withTerminal=observation=>Object.freeze({...observation,host_terminal:
  observation.status==='APPLIED'&&lastTerminal?.request_id===observation.request_id&&
  lastTerminal.session===observation.session&&lastTerminal.turn===observation.turn?lastTerminal:null});
 const diaryOptOut=new Set();
 const atlasIntroduced=new Set();
 // A process-local keyed digest binds observations without publishing text or key.
 // It is neither a durable commit witness nor an issuer signature.
 const completionSecret=randomBytes(32);
 const completionObservation=answer=>Object.freeze({
  schema:'ikant-node-received-completion/1',origin:'LOCAL_NODE_PROCESS_NOT_EXTERNAL_ATTESTATION',
  attempt_id:active.attemptId,request_id:active.a.requestId,
  utf16_units:answer.length,proof_kind:'PROCESS_LOCAL_HMAC_SHA256_NOT_SIGNATURE',
  hmac_sha256:createHmac('sha256',completionSecret).update(answer,'utf8').digest('hex')
 });
 const emit=x=>output.write(JSON.stringify(x)+'\n');
 const errorCode=e=>safeError(e);
 // The Host-provided answer is a *candidate*. The existing core remains its
 // only consumer/validator, and the existing StateVault remains its writer.
 const hostProvider=prompt=>{
  if(!active||pending)throw new Error('HOST_BRIDGE_PROVIDER_STATE_INVALID');
  const request=buildResponseRequest(prompt,{arm:'IKANT'});
  const challenge=randomBytes(16).toString('hex'); // correlation, NOT identity/authentication
  const prompt_sha256=sha(JSON.stringify([request.input,request.modelInstructions]));
  return new Promise((resolve,reject)=>{
   const timer=setTimeout(()=>{
    if(pending?.challenge===challenge){pending=null;reject(new Error('HOST_BRIDGE_TIMEOUT'));}
   },replyTimeoutMs);
   pending={challenge,prompt_sha256,requestId:active.a.requestId,resolve,reject,timer};
   const envelope={schema:'ikant-edu-host-language-request/1',event:'host_language_request',
    status:'AWAITING_HOST',requestId:active.a.requestId,session:active.a.session,
    challenge,prompt_sha256,input:request.input,instructions:request.modelInstructions,
    contributions:request.contributions,source_head:sourceReceipt.expected_head,
    host_model:'NOT_ATTESTED',host_execution:'NOT_ATTESTED_BY_NODE',
    challenge_is_authentication:false,native_chat_hook:'NOT_INSTALLED'};
   active.hostRequest=envelope;
   emit(envelope);
  });
 };
 hostLanguagePorts.add(hostProvider);
 const runtime=configuredLocalRuntime(sourceReceipt,{providerOverride:hostProvider,compactHostFrame:true,observeDiary:o=>{if(active&&diaryAfterAccepted&&diary.operatorApproved===true&&diary.userApproved===true&&diary.approvedSession===o.session)active.observation=o;}});
 const lines=createInterface({input,crlfDelay:Infinity});
 try{
  for await(const line of lines){
   if(!line.trim())continue;
   let e;
   try{
    if(line.length>100000)throw new Error('HOST_BRIDGE_INPUT_TOO_LARGE');
    e=JSON.parse(line);
    if(e?.event==='reconcile_advanced_turn'){
     if(active)throw new Error('HOST_BRIDGE_BUSY');
     emit(withTerminal(runtime.reconcileAdvanced(e)));continue;
    }
    if(line.length>24000&&!['capability','advanced_turn'].includes(e?.event))throw new Error('HOST_BRIDGE_INPUT_TOO_LARGE');
    if(!e||typeof e!=='object'||Array.isArray(e))throw new Error('HOST_BRIDGE_EVENT_INVALID');
    if(e.event==='host_completion'){
     const keys=Object.keys(e);
     if(keys.length!==5||keys.some(k=>!['event','requestId','challenge','prompt_sha256','answer'].includes(k))||
       !pending||!active||e.requestId!==pending.requestId||
       e.challenge!==pending.challenge||e.prompt_sha256!==pending.prompt_sha256||
       typeof e.answer!=='string'||!e.answer.trim())
       throw new Error('HOST_BRIDGE_COMPLETION_MISMATCH');
     if(e.answer.length>MAX_IKANT_RESPONSE_UTF16){
       // Correlated, but not accepted for execution. Pending remains open: no commit possible yet.
       emit(hostIngressBlank('HOST_BRIDGE_ANSWER_TOO_LONG',{
        stateEffect:'NO_NEW_WRITE_ATTESTED',completionObservation:completionObservation(e.answer)}));
       continue;
     }
     active.completionObservation=completionObservation(e.answer);
     const slot=pending;pending=null;clearTimeout(slot.timer);slot.resolve(e.answer);
     continue;
    }
    if(e.event==='reconcile_turn'){
     if(active)throw new Error('HOST_BRIDGE_BUSY');
     emit(withTerminal(runtime.reconcile(e)));continue;
    }
    if(e.event==='capability'){
     if(active)throw new Error('HOST_BRIDGE_BUSY');
     emit(await runtime.capability(e));continue;
    }
    if(e.event==='diary_status'){
     // Read-only observation of the existing trusted port; never grant or dispatch.
     if(active)throw new Error('HOST_BRIDGE_BUSY');
     if(Object.keys(e).length!==2||typeof e.session!=='string'||!/^[a-zA-Z0-9_-]{1,90}$/.test(e.session))throw new Error('DIARY_STATUS_INVALID');
     const readiness=checkCognitiveDiaryReadiness({...diary,userApproved:true},e.session);
     const scoped=diary?.approvedSession===e.session,enabled=scoped&&diaryAfterAccepted!==null&&diary.userApproved===true;
     const ready=readiness.status==='READY_SCOPED';
     emit({schema:'ikant-cognitive-diary-status/1',event:'diary_status',session:e.session,
      status:diaryOptOut.has(e.session)?'OPTED_OUT':!ready?'BLOCKED':enabled?'ACTIVE':diaryRevoked?'REVOKED':'AVAILABLE',
      reason:readiness.reason,can_enable:ready&&!enabled,can_revoke:enabled,
      new_turn:false,authority:0,authorization:'CALLER_CLAIMS_NOT_INDEPENDENTLY_ATTESTED'});continue;
    }
    if(e.event==='diary_opt_out'){
     // A fresh user decision may decline the optional diary; this grants no write,
     // durable state or diary permission. Never use an unavailable operator grant as consent.
     if(active||Object.keys(e).length!==3||typeof e.session!=='string'||!/^[a-zA-Z0-9_-]{1,90}$/.test(e.session)||e.ack!=='CALLER_REQUESTED_NO_DIARY'||(diaryAfterAccepted&&diary?.userApproved===true&&diary.approvedSession===e.session)||(!diaryOptOut.has(e.session)&&diaryOptOut.size>=256))throw new Error('DIARY_OPT_OUT_INVALID');
     diaryOptOut.add(e.session);emit({schema:'ikant-cognitive-diary-status/1',event:'diary_opted_out',session:e.session,status:'OPTED_OUT',new_turn:false,authority:0,authorization:'CALLER_CLAIMS_NOT_INDEPENDENTLY_ATTESTED'});continue;
    }
    if(e.event==='diary_enable'){
     // Only the trusted Host may relay a fresh witnessed user approval.
     // The event cannot supply or expand the operator grant or directory.
     if(active||diaryAfterAccepted&&diary.userApproved===true||Object.keys(e).length!==3||
       typeof e.session!=='string'||e.ack!=='CALLER_APPROVES_PRIVATE_DIARY')throw new Error('DIARY_ACTIVATION_INVALID');
     const next={...diary,userApproved:true};
     const readiness=checkCognitiveDiaryReadiness(next,e.session);
     if(readiness.status!=='READY_SCOPED'){emit({event:'diary_enable_blocked',...readiness,new_turn:false});continue;}
     diary=next;requireDiary=true;diaryRevoked=false;diaryOptOut.delete(e.session);
     diaryAfterAccepted=createCognitiveDiaryDelivery({...diary,expectedHead:sourceReceipt.expected_head});
     emit({event:'diary_enabled',...readiness,new_turn:false});continue;
    }
    if(e.event==='diary_revoke'){
     if(active||!diaryAfterAccepted||typeof e.session!=='string'||e.session!==diary?.approvedSession||e.ack!=='CALLER_REVOKES_PRIVATE_DIARY'||Object.keys(e).length!==3)throw new Error('DIARY_REVOCATION_INVALID');
     diaryAfterAccepted=null;diaryRevoked=true;emit({event:'diary_revoked',session:e.session,new_turn:false});continue;
    }
    if(e.event==='focus_revoke'||e.event==='focus_revoke_readback'){
     // A scoped human veto on the authenticated FIELD child; no new cognitive
     // effect, issuer grant, re-enable event, mode environment change or replay.
     if(active||Object.keys(e).sort().join(',')!=='ack,event,requestId,session,source_head'||
        e.ack!=='CALLER_REVOKES_LOCAL_CANARY'||typeof e.requestId!=='string'||!/^[A-Za-z0-9_-]{1,90}$/.test(e.requestId)||
        typeof e.session!=='string'||!/^[A-Za-z0-9_-]{1,90}$/.test(e.session)||e.session!==process.env.IKANT_HOST_FOCUS_SESSION||
        e.source_head!==sourceReceipt.expected_head||process.env.IKANT_FOCUS_MODE!=='CANARY')throw Error('FOCUS_REVOCATION_SCOPE');
     if(e.event==='focus_revoke'){
      if(focusRevocation||deploymentMode()!=='CANARY'||!revokeFocusForProcess()||deploymentMode()!=='SHADOW')throw Error('FOCUS_REVOCATION_BLOCKED');
      focusRevocation=Object.freeze({schema:'ikant-focus-local-revocation/1',source_head:e.source_head,session:e.session,request_id:e.requestId,status:'REVOKED_LOCAL',configured_mode:'CANARY',effective_mode:'SHADOW',new_turn:false,authority:0,external_revocation:'NOT_ATTESTED'});
     }
     if(!focusRevocation||focusRevocation.request_id!==e.requestId||deploymentMode()!=='SHADOW')throw Error('FOCUS_REVOCATION_NOT_ATTESTED');
     emit(focusRevocation);continue;
    }
    if(e.event==='focus_binding'){
     if(active)throw Error('HOST_BRIDGE_BUSY');
     const {event,...a}=e;
     if(requireDiary&&!(diaryRevoked&&diary?.approvedSession===a.session)&&!diaryOptOut.has(a.session)&&checkCognitiveDiaryReadiness(diary??{},a.session).status!=='READY_SCOPED')throw Error('FOCUS_BINDING_DIARY_REQUIRED');
     emit(runtime.focusBinding(a));continue;
    }
    if(e.event==='k2_prepare'||e.event==='k2_prepare_readback'){
     if(active||process.env.IKANT_HOST_K2_PREPARATION!=='1')throw new Error('HOST_BRIDGE_BUSY');
     emit(await runtime.prepareEvidence(e,e.event==='k2_prepare_readback'));continue;
    }
    if(e.event==='k2_command'){
     if(active)throw new Error('HOST_BRIDGE_BUSY');
     emit(await runtime.command(e));
     continue;
    }
    if(e.event!=='turn'&&e.event!=='advanced_turn')throw new Error('HOST_BRIDGE_EVENT_UNKNOWN');
    if(active)throw new Error('HOST_BRIDGE_BUSY');
    const {event,...inputTurn}=e;
    const a=event==='advanced_turn'?advancedArguments(inputTurn):argumentsFor(inputTurn); // retain existing request, session and consent rules
    if(requireDiary&&!(diaryRevoked&&diary?.approvedSession===a.session)&&!diaryOptOut.has(a.session)){
     const readiness=checkCognitiveDiaryReadiness(diary??{},a.session);
     if(readiness.status!=='READY_SCOPED'){emit(hostIngressBlank('DIARY_PREFLIGHT_'+readiness.reason));continue;}
    }
    active={a,task:null,hostRequest:null,attemptId:randomBytes(12).toString('hex'),completionObservation:null};
    const task=(event==='advanced_turn'?runtime.advancedTurn(inputTurn):runtime.turn(a)).then(raw=>{
     const accepted=raw.status==='PASS_SCOPED'?
       hostIngressAccepted(raw,a.text,sourceReceipt):hostIngressBlank('ALREADY_APPLIED');
     if(accepted.status==='PASS_SCOPED'){
       const original={...accepted,language_transport:raw.receipt.provider_invoked?'HOST_CANDIDATE_RELAYED_TO_EXISTING_CORE':'LOCAL_CORE_ANSWER_NO_HOST_COMPLETION',
       host_identity:'NOT_ATTESTED_BY_NODE',...(active.observation?{diary_observation:active.observation,diary_observation_sha256:sha(JSON.stringify(active.observation))}:{})};
       if(sourceReceipt.atlas&&!atlasIntroduced.has(a.session)&&atlasIntroduced.size<256){
        atlasIntroduced.add(a.session);
        original.onboarding_atlas=Object.freeze({...sourceReceipt.atlas,head:sourceReceipt.expected_head,
         candidate_url:'https://github.com/Luke883i/iKant-EDU/raw/'+sourceReceipt.expected_head+'/'+sourceReceipt.atlas.path,
         access:'NOT_ATTESTED',kind:'VERSIONED_ORIENTATION_NOT_TURN_EVIDENCE'});
       }
       // Original iKant answer and traditional telemetry are emitted first.
       emit(original);
       let item;
       if(diaryAfterAccepted&&!diaryOptOut.has(a.session)){
        // A is already published; diary errors cannot revoke or impersonate it.
        try{item=diaryAfterAccepted({hostLanguageRequest:active.hostRequest,ownerOutput:original,originalText:a.text});}
        catch{item={schema:'ikant-cognitive-diary-delivery/1',kind:'HOST_POST_TELEMETRY',
         status:'DOCUMENT_NOT_CREATED',reason:'POST_TURN_DIARY_FAILURE',
         source_head:sourceReceipt.expected_head,request_id:a.requestId,
         turn:original.owner_receipt?.turn??null,artifact:null,download_url:null,
         chat_attachment:'NOT_ATTESTED',automatic_chat_hook:false,
         ui_position:'AFTER_TRADITIONAL_TELEMETRY_IN_PROVA'};}
       }else{
        // Report a non-creation disposition without implying consent or writes.
        item={schema:'ikant-cognitive-diary-delivery/1',kind:'HOST_POST_TELEMETRY',
         status:'DOCUMENT_NOT_CREATED',reason:diaryOptOut.has(a.session)?'DIARY_EXPLICIT_OPT_OUT':diaryRevoked&&diary?.approvedSession===a.session?'DIARY_REVOKED':'AUTO_DIARY_NOT_ENABLED',
         source_head:sourceReceipt.expected_head,request_id:a.requestId,
         turn:original.owner_receipt?.turn??null,artifact:null,download_url:null,
         chat_attachment:'NOT_ATTESTED',automatic_chat_hook:false,
         ui_position:'AFTER_TRADITIONAL_TELEMETRY_IN_PROVA'};
       }
       emit(item);
       // Record only after both local output operations. This is not a claim
       // of receipt by the Host, nor of current existence of any diary file.
       lastTerminal=Object.freeze({status:'LOCAL_DISPOSITION_RECORDED',source_head:sourceReceipt.expected_head,
        request_id:a.requestId,session:a.session,turn:original.owner_receipt.turn,
        diary_status:item.status,diary_reason:item.reason,delivery:'NOT_ATTESTED'});
      }else emit(accepted);
    }).catch(err=>emit(hostIngressBlank(errorCode(err),{
     stateEffect:'UNKNOWN_AFTER_RUNTIME_ATTEMPT',completionObservation:active?.completionObservation??null}))).finally(()=>{active=null;});
    active.task=task;
   }catch(err){emit(hostIngressBlank(errorCode(err)));}
  }
 }finally{
  if(pending){const slot=pending;pending=null;clearTimeout(slot.timer);
   slot.reject(new Error('HOST_BRIDGE_CHANNEL_CLOSED'));}
  if(active?.task)await active.task;
  runtime.close();
 }
}

if(process.argv[1]&&fileURLToPath(import.meta.url)===fileURLToPath(new URL('file://'+process.argv[1]))){
 prepareCheckoutFocusSource({diagnostic:process.stderr});
 runLocalSessionLines(process.stdin,process.stdout,{readerHtml:process.env.IKANT_SESSION_READER_HTML==='1'}).catch(()=>{process.exitCode=1;});
}
