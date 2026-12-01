import test from 'node:test';
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {PassThrough} from 'node:stream';
import {createInterface} from 'node:readline';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {MAX_IKANT_RESPONSE_UTF16} from '../src/core.mjs';
import {createOpenAIResponsesProvider,buildResponseRequest} from '../src/openai-responses.mjs';
import {createSessionChatRuntime,runHostLanguageLines,safeHostErrorCode} from '../src/session-chat.mjs';
import {verifyLocalSource} from '../src/session-bootstrap.mjs';

const SHA=x=>createHash('sha256').update(x).digest('hex');
const INPUT='Spiega la tua cognizione e i tuoi limiti';
const SHORT='Sono iKant, software educativo che descrive gli elementi cognitivi verificabili senza rivendicare coscienza.';
const source=()=>verifyLocalSource({expectedHead:execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim()});

function bridge(){
 const input=new PassThrough(),output=new PassThrough(),queue=[],waiters=[];
 const lines=createInterface({input:output,crlfDelay:Infinity});
 lines.on('line',line=>{const data=JSON.parse(line);if(waiters.length)waiters.shift()(data);else queue.push(data);});
 const take=()=>queue.length?Promise.resolve(queue.shift()):new Promise((resolve,reject)=>{
  const timer=setTimeout(()=>reject(new Error('LANGUAGE_ASSURANCE_TEST_TIMEOUT')),10000);
  waiters.push(v=>{clearTimeout(timer);resolve(v);});
 });
 const task=runHostLanguageLines(input,output,{sourceReceipt:source(),replyTimeoutMs:20000});
 return {send:x=>input.write(JSON.stringify(x)+'\n'),take,close:async()=>{input.end();await task;lines.close();}};
}

test('Core owns one precise UTF-16 answer bound without changing the user-question bound',async()=>{
 assert.equal(MAX_IKANT_RESPONSE_UTF16,4096);
 const core=readFileSync(new URL('../src/core.mjs',import.meta.url),'utf8');
 assert.match(core,/const MAX_TEXT = 4096;/);
 assert.match(core,/export const MAX_IKANT_RESPONSE_UTF16=4096;/);
 assert.match(core,/function ensureText\(s, name='text', maxLength=MAX_TEXT\)/);
 assert.match(core,/if\(!isStructuredVoice\(candidate\)\)/);
 assert.match(core,/const value=candidate;/);
 for(const length of [4095,4096,4097,5637,20000]){
  const provider=async()=>'a'.repeat(length);
  const scope='bound-'+length;
  const r=createSessionChatRuntime({principal:'response-assurance',provider});
  try{
   const turn={text:INPUT,session:scope,requestId:'same-id'};
   if(length<=MAX_IKANT_RESPONSE_UTF16){
    const accepted=await r.turn(turn);
    assert.equal(accepted.status,'PASS_SCOPED');
    assert.equal(accepted.answer.length,length);
    assert.equal(accepted.receipt.answer_sha256,SHA(accepted.answer));
    assert.equal(r.vault.load('response-assurance',scope).seq,1);
   }else{
    await assert.rejects(r.turn(turn),{message:'IKANT_PROVIDER_OUTPUT_TOO_LONG'});
    assert.equal(r.vault.load('response-assurance',scope).seq,0,'REJECTED_ANSWER_WROTE_STATE');
   }
  }finally{r.close();}
 }
});

test('External iKant provider obeys the core bound, independent baseline research arm stays separate',async()=>{
 let reply='a'.repeat(4096);
 const provider=createOpenAIResponsesProvider({apiKey:'test-secret-not-sent',model:'test-model',
  fetchFn:async()=>({ok:true,json:async()=>({status:'completed',output_text:reply})})});
 const prompt={user:INPUT,reflective_goal:null,response_policy:{single_paragraph:true}};
 assert.match(buildResponseRequest(prompt).modelInstructions,/4096 UTF-16 code units/);
 assert.equal((await provider(prompt)).length,4096);
 reply+='b';
 await assert.rejects(provider(prompt),{message:'OPENAI_PROVIDER_OUTPUT_TOO_LONG'});
 // Comparative baseline research is NOT an already-core-validated iKant reply.
 assert.equal((await provider.direct(INPUT)).length,4097);
});

test('Node rejects overlong correlated Host completions with typed safe stage and no commit',async()=>{
 const b=bridge();const req={event:'turn',text:INPUT,requestId:'bounded-host',session:'assurance'};
 try{
  b.send(req);const pending=await b.take();
  assert.equal(pending.event,'host_language_request');
  const observedHmacs=new Set();
  for(const n of [4097,5637,20000]){
   b.send({event:'host_completion',requestId:req.requestId,challenge:pending.challenge,prompt_sha256:pending.prompt_sha256,answer:'a'.repeat(n)});
   const reject=await b.take();
   assert.equal(reject.owner_status,'HOST_BRIDGE_ANSWER_TOO_LONG');
   assert.equal(reject.state_effect,'NO_NEW_WRITE_ATTESTED');
   assert.equal(reject.oneshell.slots.A,'');
   assert.equal(reject.diagnostic.stage,'HOST_COMPLETION_VALIDATION');
   assert.equal(reject.diagnostic.completion_observation.utf16_units,n);
   assert.match(reject.diagnostic.completion_observation.hmac_sha256,/^[a-f0-9]{64}$/);
   assert.ok(!observedHmacs.has(reject.diagnostic.completion_observation.hmac_sha256),'UNBOUND_COMPLETION_HMAC');
   observedHmacs.add(reject.diagnostic.completion_observation.hmac_sha256);
   assert.equal(reject.diagnostic.completion_observation.origin,'LOCAL_NODE_PROCESS_NOT_EXTERNAL_ATTESTATION');
   assert.equal(JSON.stringify(reject).includes('a'.repeat(128)),false,'PRIVATE_ANSWER_LEAK');
  }
  b.send({event:'host_completion',requestId:req.requestId,challenge:pending.challenge,prompt_sha256:pending.prompt_sha256,answer:SHORT});
  const accepted=await b.take();
  assert.equal(accepted.status,'PASS_SCOPED');
  assert.equal(accepted.owner_receipt.turn,1);
  assert.equal(accepted.oneshell.slots.A,SHORT);
  assert.equal(accepted.completion_observation,undefined,'SUCCESS_SCHEMA_MUST_REMAIN_DIARY_COMPATIBLE');
  assert.equal(accepted.owner_receipt.answer_sha256,SHA(SHORT),'SUCCESS_ALREADY_HAS_OWNER_RECEIPT');
  const diary=await b.take();assert.equal(diary.status,'DOCUMENT_NOT_CREATED');
  b.send(req);const dup=await b.take();assert.equal(dup.owner_status,'ALREADY_APPLIED');
 }finally{await b.close();}
});

test('A matching short but false identity is rejected by core with typed stage and correlated observation',async()=>{
 const b=bridge(),req={event:'turn',text:INPUT,requestId:'identity-host',session:'assurance-identity'};
 try{
  b.send(req);const pending=await b.take();
  b.send({event:'host_completion',requestId:req.requestId,challenge:pending.challenge,prompt_sha256:pending.prompt_sha256,answer:'Io sono un essere umano.'});
  const rejected=await b.take();
  assert.equal(rejected.status,'NO_VERIFIED_OWNER_ANSWER');
  assert.equal(rejected.owner_status,'UNATTESTED_FIRST_PERSON_IDENTITY_OR_ACTION_CLAIM');
  assert.equal(rejected.diagnostic.stage,'CORE_IDENTITY_VALIDATION');
  assert.equal(rejected.oneshell.slots.A,'');
  assert.ok(rejected.diagnostic.completion_observation.hmac_sha256);
 }finally{await b.close();}
});

test('Exact safe-code whitelist refuses forged HOST_BRIDGE prefix and preserves known bounded errors',()=>{
 assert.equal(safeHostErrorCode(new Error('HOST_BRIDGE_PRIVATE_SENTINEL')),'LOCAL_SESSION_FAILURE');
 assert.equal(safeHostErrorCode(new Error('HOST_BRIDGE_ANSWER_TOO_LONG')),'HOST_BRIDGE_ANSWER_TOO_LONG');
 assert.equal(safeHostErrorCode(new Error('IKANT_CONTINUOUS_PROSE_REQUIRED')),'IKANT_CONTINUOUS_PROSE_REQUIRED');
 assert.equal(safeHostErrorCode(new Error('UNATTESTED_FIRST_PERSON_IDENTITY_OR_ACTION_CLAIM')),'UNATTESTED_FIRST_PERSON_IDENTITY_OR_ACTION_CLAIM');
 assert.equal(safeHostErrorCode(new Error('PRIVATE_TOKEN=abc')),'LOCAL_SESSION_FAILURE');
 assert.equal(safeHostErrorCode({message:42}),'LOCAL_SESSION_FAILURE');
});
