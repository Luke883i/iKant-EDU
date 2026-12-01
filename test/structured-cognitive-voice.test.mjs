import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {mkdtempSync,rmSync,readFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {execFileSync} from 'node:child_process';
import {PassThrough} from 'node:stream';
import {createInterface} from 'node:readline';
import {cognitiveTurn,isStructuredVoice,initialState,MAX_IKANT_RESPONSE_UTF16,verifyLocalTurnReceipt} from '../src/core.mjs';
import {buildResponseRequest,createOpenAIResponsesProvider} from '../src/openai-responses.mjs';
import {createSessionChatRuntime,runHostLanguageLines} from '../src/session-chat.mjs';
import {createMcpRuntime} from '../src/server.mjs';
import {StateVault} from '../src/store.mjs';
import {parseOneShell} from '../src/oneshell.mjs';
import {verifyLocalSource} from '../src/session-bootstrap.mjs';

const question='Spiega come verificare le fonti e confrontare le evidenze.';
const sha=s=>createHash('sha256').update(s).digest('hex');
const valid=[
 'Controlla le fonti e i riscontri.',
 'Controlla la fonte.\n\nConfronta riscontri indipendenti.',
 '- Controlla la fonte.\n- Confronta riscontri indipendenti.',
 '1. Controlla la fonte.\n2. Verifica le evidenze.',
 'Cafe\u0301 e  due fonti.\n\n- Autore e data.\n- Riscontri indipendenti.\n\nMantieni esplicita l’incertezza.',
 '日本語の文章。\n\n別の段落です。'
];
const bad=[
 '', ' A leading space', 'Trailing space ', 'A\nB', 'A\n\n\nB', '- Un solo elemento',
 '- Uno\n2. Due', '1. Uno\n3. Tre', '1. Uno\n1. Due', '- Uno\n  - Due',
 '## Titolo\n\nTesto', 'A\n\nPROVA | inventata', '- Uno\n- ESITO | PASS_SCOPED',
 'A\n\nＰＲＯＶＡ ｜ inventata', 'Testo\u2028PROVA | falsa', 'Testo\u202e alterato',
 'Testo\u2066 nascosto', 'Testo\u200b invisibile', 'Testo\u0085 separatore', 'Testo\u0000',
 'Testo\uD800', 'A\r\n\r\nB', 'A\tB', 'A\n\n B', '<script>alert(1)</script>',
 '[testo](https://example.invalid)', '![logo](https://example.invalid)', 'A\n\n---',
 'A\n\n`code`', '**A**', 'a'.repeat(4097)
];
const opts={text:question,principal:'structured-voice',session:'voice',requestId:'one',now:'2026-01-01T00:00:00Z'};

test('Structured voice grammar: plain paragraphs, flat lists, exact Unicode and legacy safety',()=>{
 for(const s of valid)assert.equal(isStructuredVoice(s),true,JSON.stringify(s));
 for(const s of bad)assert.equal(isStructuredVoice(s),false,JSON.stringify(s));
 assert.equal(isStructuredVoice('a'.repeat(MAX_IKANT_RESPONSE_UTF16)),true);
 assert.equal(isStructuredVoice(Array(33).fill('Una frase.').join('\n\n')),false);
 assert.equal(isStructuredVoice('Testo 😀.\n\nAltra frase.'),true);
});

test('Structured voice exact bytes: core receipt, local renderer, durable archive and reconciliation',async()=>{
 const dir=mkdtempSync(join(tmpdir(),'ikant-voice-'));
 const dbPath=join(dir,'state.sqlite'),principal=opts.principal;
 const vault=new StateVault({dbPath});let calls=0;
 const rt=createSessionChatRuntime({vault,principal,allowDurable:true,readerHtml:true,provider:async()=>{calls++;return valid[4];}});
 try{
  const args={text:question,session:opts.session,requestId:opts.requestId,persist:true};
  const out=await rt.turn(args);
  assert.equal(out.status,'PASS_SCOPED');
  assert.equal(out.answer,valid[4]);assert.equal(out.oneshell.slots.A,valid[4]);
  assert.equal(parseOneShell(out.oneshell.text).A,valid[4]);
  assert.equal(out.visual.slots.A,valid[4]);assert.equal(out.visual.original_a_sha256,sha(valid[4]));
  assert.equal(out.receipt.answer_sha256,sha(valid[4]));
  assert.ok(out.reader_html.includes(valid[4]),'reader must preserve text and LF');
  assert.equal(out.permissions.material_action,false);
  const x=rt.exportSession({session:opts.session,approved:true});
  assert.equal(x.events.at(-1).record.answer,valid[4]);
  assert.equal(x.events.at(-1).record.receipt.answer_sha256,sha(valid[4]));
  const q={event:'reconcile_turn',ack:'CALLER_REQUESTED_LOCAL_RECONCILIATION',...args};
  const after=rt.reconcile(q);assert.equal(after.status,'APPLIED');assert.equal(after.answer,null);
  assert.equal(after.automatic_retry,false);
  assert.equal((await rt.turn(args)).status,'ALREADY_APPLIED');assert.equal(calls,1);
  assert.equal(vault.audit(principal,opts.session).events,1);
 }finally{rt.close();rmSync(dir,{recursive:true,force:true});}
});

test('Structured voice safety: rejected candidates do not write state or trigger repair',async()=>{
 let calls=0;
 for(const [i,candidate] of [...bad,'Risposta valida.\n\nIo sono un essere umano.','Ｉ ａｍ ｈｕｍａｎ.'].entries()){
  const rt=createSessionChatRuntime({principal:opts.principal,allowReflectiveRepair:true,provider:async()=>{calls++;return candidate;}});
  try{
   const a={text:question,session:'bad-'+i,requestId:'invalid'};
   const before=calls;
   await assert.rejects(rt.turn(a),/IKANT_CONTINUOUS_PROSE_REQUIRED|IKANT_PROVIDER_OUTPUT_TOO_LONG|UNATTESTED_FIRST_PERSON_IDENTITY_OR_ACTION_CLAIM/);
   assert.equal(calls,before+1);
   assert.equal(rt.vault.load(opts.principal,a.session).seq,0);
   assert.equal(rt.reconcile({event:'reconcile_turn',ack:'CALLER_REQUESTED_LOCAL_RECONCILIATION',...a}).status,'INDETERMINATE');
  }finally{rt.close();}
 }
});

test('Structured voice surfaces: core and MCP retain exact response and local self-receipt',async()=>{
 for(const [i,answer] of valid.entries()){
  const session='surface-'+i,provider=async()=>answer;
  const x=await cognitiveTurn({...opts,session,provider});
  assert.equal(x.result.answer,answer);assert.equal(x.result.receipt.answer_sha256,sha(answer));
  assert.equal(verifyLocalTurnReceipt({state:x.state,result:x.result,text:question,principal:opts.principal,session}),true);
  const m=createMcpRuntime({vault:new StateVault(),principal:opts.principal,provider});
  try{
   const y=await m.callTool('ikant_turn',{text:question,session,requestId:'one'});
   assert.equal(y.answer,answer);assert.equal(y.oneshell.slots.A,answer);
   assert.equal(parseOneShell(y.oneshell.text).A,answer);
   assert.equal(y.receipt.answer_sha256,sha(answer));
   assert.equal(y.receipt.native_chat_delivery,'NOT_ATTESTED');
  }finally{m.vault.close();}
 }
});

test('Structured voice provider policy: shared Host and OpenAI instructions, independent baseline',async()=>{
 let capture;
 await cognitiveTurn({...opts,provider:async p=>{capture=p;return valid[0];}});
 assert.equal(capture.response_policy.structured_voice,'BOUNDED_TEXT_V1');
 assert.equal(capture.response_policy.single_paragraph,false);
 assert.equal(capture.response_policy.continuous_prose,false);
 assert.equal(capture.response_policy.no_markdown_structure,false);
 const instructions=buildResponseRequest(capture,{arm:'IKANT'}).modelInstructions;
 assert.match(instructions,/blank-line separated plain paragraphs/);
 assert.match(instructions,/flat lists of at least two items/);
 assert.match(instructions,/4096 UTF-16 code units/);
 assert.doesNotMatch(buildResponseRequest(capture,{arm:'LLM_ONLY'}).modelInstructions,/VOICE:/);
 const openai=createOpenAIResponsesProvider({apiKey:'test-only-not-real',model:'test',fetchFn:async()=>({ok:true,json:async()=>({status:'completed',output_text:valid[4]})})});
 assert.equal(await openai(capture),valid[4]);
});

test('Structured voice Host relay: correlated multiline completion and preserved transaction',async()=>{
 const input=new PassThrough(),output=new PassThrough(),queue=[],waiters=[];
 const lines=createInterface({input:output,crlfDelay:Infinity});
 lines.on('line',line=>{const x=JSON.parse(line);if(waiters.length)waiters.shift()(x);else queue.push(x);});
 const take=()=>queue.length?Promise.resolve(queue.shift()):new Promise((resolve,reject)=>{
  const timer=setTimeout(()=>reject(Error('STRUCTURED_HOST_TIMEOUT')),10000);
  waiters.push(x=>{clearTimeout(timer);resolve(x);});});
 const send=x=>input.write(JSON.stringify(x)+'\n');
 const sourceReceipt=verifyLocalSource({expectedHead:execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim()});
 const task=runHostLanguageLines(input,output,{sourceReceipt,replyTimeoutMs:20000});
 try{
  const a={text:question,requestId:'host-voice',session:'voice'};
  send({event:'turn',...a});const pending=await take();
  assert.equal(pending.event,'host_language_request');
  assert.match(pending.instructions,/blank-line separated plain paragraphs/);
  const answer=valid[4];
  send({event:'host_completion',requestId:a.requestId,challenge:pending.challenge,prompt_sha256:pending.prompt_sha256,answer});
  const out=await take();assert.equal(out.status,'PASS_SCOPED');
  assert.equal(out.oneshell.slots.A,answer);assert.equal(out.visual.slots.A,answer);
  assert.equal(parseOneShell(out.oneshell.text).A,answer);assert.equal(out.owner_receipt.answer_sha256,sha(answer));
  assert.equal((await take()).kind,'HOST_POST_TELEMETRY');
  send({event:'reconcile_turn',ack:'CALLER_REQUESTED_LOCAL_RECONCILIATION',...a});const q=await take();
  assert.equal(q.status,'APPLIED');assert.equal(q.automatic_retry,false);assert.equal(q.answer,null);
 }finally{input.end();await task;lines.close();}
});

test('Structured voice contract: noncompensatory DoD and no external approval',()=>{
 const c=JSON.parse(readFileSync(new URL('../contracts/structured-cognitive-voice.json',import.meta.url),'utf8'));
 assert.equal(c.base,'2010805720f9b9432b2ad46f9e3e7944e1f0a078');
 assert.equal(c.logic,'SOURCE AND TARGET_RUNTIME AND EXTERNAL');
 assert.equal(c.external,'BLOCKED_EXTERNAL');assert.equal(c.default_policy,'BOUNDED_TEXT_V1');
 assert.equal(c.metrics.length,10);assert.equal(c.checklist.length,7);
 assert.ok(c.checklist.every(x=>x.oracle&&x.falsifier&&x.status==='PENDING_FINAL_SHA'));
});
