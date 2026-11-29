/**
 * Read-only normalized OneShell for M1's common text-turn intersection.
 * Not a second cognitive owner, transport, ChatGPT hook, signature or receipt.
 * Inputs must come from the independently executed route-owned runtime.
 */
import {createHash} from 'node:crypto';
import {renderOneShell} from './oneshell.mjs';
const sha=x=>createHash('sha256').update(x).digest('hex');
const HEX=/^[a-f0-9]{64}$/;
const ROUTES=new Set(['SESSION_CHAT_LOCAL_NODE','LOCAL_MCP_SOFTWARE']);
const fail=code=>{throw new TypeError('SHARED_UX_'+code);};
const obj=x=>x!==null&&typeof x==='object'&&!Array.isArray(x);
function frame(status,answer,proof,detail){
 const slots={
  ESITO:status,
  A:answer,
  B:'Core iKant-EDU: risposta ammessa dal software; il canale di trasporto non conferisce autorita cognitiva.',
  PROVA:proof,
  EDGE:'Ricevuta locale non firmata; consegna nativa ChatGPT, verita esterna e beneficio umano NON ATTESTATI.',
  NEXT:'Verificare il turno attraverso un client autorizzato e una ricevuta indipendente.'
 };
 const text=renderOneShell(slots);
 return Object.freeze({schema:'ikant-shared-m1-ux/1',scope:'M1_TEXT_EPHEMERAL_ONLY',
  status:detail,slots:Object.freeze(slots),text,native_chat_delivery:'NOT_ATTESTED'});
}
/** route must be explicit. MCP input is a real M2 tools/call result, not a chat claim. */
export function normalizeSharedUX({route,output}={}){
 if(!ROUTES.has(route)||!obj(output))fail('ROUTE_OR_OUTPUT_INVALID');
 let t;
 if(route==='LOCAL_MCP_SOFTWARE'){
  if(output.resultType!=='complete'||output.isError!==false||!obj(output.structuredContent))
   fail('MCP_STRUCTURED_CONTENT_REQUIRED');
  t=output.structuredContent;
 }else{
  if(output.schema!=='ikant-edu-session-chat-turn/1')fail('PROJECT_OWNER_SCHEMA_REQUIRED');
  t=output;
 }
 if(t.status==='ALREADY_APPLIED'){
  if(t.new_turn!==false||t.answer!==null||t.receipt!==undefined||
   route==='SESSION_CHAT_LOCAL_NODE'&&t.oneshell!==null)
   fail('REPLAY_MUST_NOT_HAVE_ANSWER');
  return frame('UNKNOWN | ALREADY_APPLIED | NO_NEW_ANSWER','',
   'RequestId gia applicato: nessuna nuova risposta o scrittura attestata da questa proiezione.',
   'ALREADY_APPLIED');
 }
 if(t.status!=='PASS_SCOPED'||t.new_turn!==true||typeof t.answer!=='string'||!t.answer.trim()||
    !obj(t.receipt)||!obj(t.persistence)||t.persistence.durable!==false)
  fail('ACCEPTANCE_FIELDS_INVALID');
 const r=t.receipt;
 if(r.evidence_class!=='LOCAL_SOFTWARE_SELF_RECEIPT'||r.external_truth!=='NOT_ATTESTED'||
    typeof r.request_id!=='string'||!r.request_id||
    !Number.isSafeInteger(r.turn)||r.turn<1||
    !HEX.test(r.request_sha256)||!HEX.test(r.answer_sha256)||
    !HEX.test(r.state_sha256)||!HEX.test(r.constitution_sha256)||
    sha(t.answer)!==r.answer_sha256)
  fail('RECEIPT_FIELDS_OR_HASH_INVALID');
 if(route==='SESSION_CHAT_LOCAL_NODE'&&(
    t.origin!=='SESSION_CHAT_LOCAL_NODE'||t.native_chat_delivery!=='NOT_ATTESTED'||
    t.oneshell?.slots?.A!==t.answer||t.visual?.slots?.A!==t.answer||
    t.oneshell?.origin!=='SESSION_CHAT_LOCAL_NODE'))
   fail('PROJECT_A_OWNER_MISMATCH');
 return frame('PASS_SCOPED | CORE_ADMITTED | CLIENT_NOT_ATTESTED',t.answer,
   'turn='+r.turn+'; request_id='+r.request_id+'; request_sha256='+r.request_sha256+
   '; answer_sha256='+r.answer_sha256+'; state_sha256='+r.state_sha256+
   '; constitution_sha256='+r.constitution_sha256+
   '; persistence='+t.persistence.status+'; LOCAL_SOFTWARE_SELF_RECEIPT.',
   'PASS_SCOPED');
}
/** Compare only common observable semantics, never native ChatGPT styling or UX delivery. */
export function compareSharedUX(left,right){
 if(left?.schema!=='ikant-shared-m1-ux/1'||right?.schema!=='ikant-shared-m1-ux/1')
  fail('PROJECTIONS_REQUIRED');
 return Object.freeze({equal:left.text===right.text&&left.status===right.status,
  evidence:'SCOPED_SOURCE_TEST_ONLY',chatgpt_ux_attested:false});
}
