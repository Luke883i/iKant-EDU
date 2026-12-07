import test from 'node:test';
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {cognitiveTurn} from '../src/core.mjs';
import {createSessionChatRuntime,sessionChatOneShell} from '../src/session-chat.mjs';
import {hostMethodOnlyFrame,projectOneShellVisual,projectHostObservedVisual,renderOneShellReaderHtml} from '../src/oneshell-visual.mjs';
const digest=s=>createHash('sha256').update(s).digest('hex');
const makeTurn=async()=>{
 const text='What can you verify about these sources?',principal='w4_provenance',session='p';
 const {state,result}=await cognitiveTurn({text,principal,session,requestId:'w4_p',now:'2026-01-02T00:00:00.000Z'});
 const ownerEvidence={state,result,text,principal,session};
 const frame=sessionChatOneShell({...ownerEvidence,persistence:{status:'EPHEMERAL_ONLY'}});
 const projection=projectOneShellVisual({frame,route:'SESSION_CHAT_LOCAL_NODE',originalAnswer:result.answer});
 return {ownerEvidence,projection,result};
};
test('W4 bare visual consistency must not imply a revalidated core receipt',async()=>{
 const {projection,result}=await makeTurn();
 const html=renderOneShellReaderHtml({projection});
 assert.match(html,/ricevuta del core non rivalidata da questa vista/);
 assert.doesNotMatch(html,/Ricevuta software locale rivalidata sui dati forniti/);
 assert.ok(html.includes(result.answer));
 assert.equal(projection.original_a_sha256,digest(result.answer));
});
test('W4 only exact real turn evidence activates scoped self-receipt revalidation',async()=>{
 const {ownerEvidence,projection,result}=await makeTurn();
 const html=renderOneShellReaderHtml({projection,ownerEvidence});
 assert.match(html,/Ricevuta software locale rivalidata sui dati forniti/);
 assert.match(html,/non è firmata e non prova esecuzione ChatGPT o verità/);
 assert.ok(html.includes(result.answer));
 assert.ok(html.includes(projection.slots.PROVA));
 assert.equal(projection.original_a_sha256,digest(result.answer));
 const hostObserved=projectHostObservedVisual({projection,hostObservation:'Solo dati riferiti, nessuna prova indipendente.'});
 const observedHtml=renderOneShellReaderHtml({projection:hostObserved,ownerEvidence});
 assert.match(observedHtml,/Ricevuta software locale rivalidata/);
 assert.match(observedHtml,/self-reported/);
 assert.equal(hostObserved.machine_slots.B,projection.slots.B);
});
test('W4 a fabricated coherent frame cannot self-certify core receipt',async()=>{
 const {ownerEvidence,result}=await makeTurn();
 const fake={origin:'SESSION_CHAT_LOCAL_NODE',native_chat_delivery:'NOT_ATTESTED',receipt_class:'LOCAL_SOFTWARE_SELF_RECEIPT',
  slots:{ESITO:'PASS_SCOPED',A:'FALSA RISPOSTA',B:'FAKE',PROVA:'FAKE RECEIPT',EDGE:'not attested',NEXT:'Check.'}};
 const fabricated=projectOneShellVisual({frame:fake,route:'SESSION_CHAT_LOCAL_NODE',originalAnswer:'FALSA RISPOSTA'});
 assert.match(renderOneShellReaderHtml({projection:fabricated}),/non rivalidata/);
 assert.throws(()=>renderOneShellReaderHtml({projection:fabricated,ownerEvidence}),/READER_OWNER_RECEIPT_INVALID/);
 const sameAnswer={...fake,slots:{...fake.slots,A:result.answer}};
 const coherent=projectOneShellVisual({frame:sameAnswer,route:'SESSION_CHAT_LOCAL_NODE',originalAnswer:result.answer});
 // Exact answer alone does not repair an invalid signed-off provenance field.
 assert.match(renderOneShellReaderHtml({projection:coherent}),/non rivalidata/);
 const changed={...ownerEvidence,result:{...result,receipt:{...result.receipt,answer_sha256:'0'.repeat(64)}}};
 assert.throws(()=>renderOneShellReaderHtml({projection:coherent,ownerEvidence:changed}),/READER_OWNER_RECEIPT_INVALID/);
});
test('W4 host-only and forged state fail closed instead of inventing an A',async()=>{
 const {ownerEvidence,projection}=await makeTurn();
 const host=projectOneShellVisual({frame:hostMethodOnlyFrame(),route:'HOST_METHOD_ONLY'});
 assert.equal(host.slots.A,'');
 assert.match(renderOneShellReaderHtml({projection:host}),/Nessuna risposta del software verificata/);
 assert.throws(()=>renderOneShellReaderHtml({projection:host,ownerEvidence}),/READER_OWNER_RECEIPT_INVALID/);
 assert.throws(()=>renderOneShellReaderHtml({projection,ownerEvidence:{...ownerEvidence,session:'OTHER'}}),/READER_OWNER_RECEIPT_INVALID/);
 assert.throws(()=>renderOneShellReaderHtml({projection,ownerEvidence:{...ownerEvidence,result:{...ownerEvidence.result,answer:'HOST FORGED'}}}),/READER_OWNER_RECEIPT_INVALID/);
});
test('W4 operator-only HTML opt-in keeps default JSON turn shape and rejects request switch',async()=>{
 const plain=createSessionChatRuntime({principal:'w4plain'});
 const enabled=createSessionChatRuntime({principal:'w4html',readerHtml:true});
 try{
  const defaultTurn=await plain.turn({text:'Verifica il contesto.',requestId:'plain1'});
  const optTurn=await enabled.turn({text:'Verifica il contesto.',requestId:'html1'});
  assert.equal(defaultTurn.status,'PASS_SCOPED');
  assert.equal(optTurn.status,'PASS_SCOPED');
  assert.equal(Object.hasOwn(defaultTurn,'reader_html'),false);
  assert.equal(typeof optTurn.reader_html,'string');
  assert.match(optTurn.reader_html,/Ricevuta software locale rivalidata sui dati forniti/);
  assert.ok(optTurn.reader_html.includes(optTurn.answer));
  assert.equal(digest(optTurn.oneshell.slots.A),optTurn.receipt.answer_sha256);
  assert.equal(optTurn.visual.original_a_sha256,optTurn.receipt.answer_sha256);
  const originalReader=optTurn.reader_html;
  const replay=await enabled.turn({text:'Verifica il contesto.',requestId:'html1'});
  assert.equal(replay.status,'ALREADY_APPLIED');
  assert.equal(replay.answer,null);
  assert.equal(replay.reader_html,undefined);
  await assert.rejects(enabled.turn({text:'tentativo',requestId:'html2',readerHtml:true}),/LOCAL_UNDECLARED_ARGUMENT/);
  assert.equal(originalReader,optTurn.reader_html);
  assert.throws(()=>createSessionChatRuntime({readerHtml:'true'}),/LOCAL_READER_OPT_IN_INVALID/);
 }finally{plain.close();enabled.close();}
});
test('W4 real JSONL runner accepts explicit operator env only, with no implicit Host override',()=>{
 const script=new URL('../src/session-chat.mjs',import.meta.url);
 const input=JSON.stringify({text:'Che cosa puoi dimostrare?',requestId:'reader-cli-1'})+'\n';
 const launch=enabled=>spawnSync(process.execPath,[script.pathname],{
  input,encoding:'utf8',timeout:30000,
  env:{...process.env,IKANT_SESSION_READER_HTML:enabled?'1':'0',IKANT_SESSION_PROVIDER_ENABLED:'0',IKANT_SESSION_ALLOW_DURABLE:'0'}
 });
 const defaultRun=launch(false),htmlRun=launch(true);
 assert.equal(defaultRun.status,0,defaultRun.stderr);
 assert.equal(htmlRun.status,0,htmlRun.stderr);
 const old=JSON.parse(defaultRun.stdout.trim()),now=JSON.parse(htmlRun.stdout.trim());
 assert.equal(old.status,'PASS_SCOPED');
 assert.equal(now.status,'PASS_SCOPED');
 assert.equal(old.reader_html,undefined);
 assert.equal(typeof now.reader_html,'string');
 assert.match(now.reader_html,/non è firmata e non prova esecuzione ChatGPT o verità/);
 assert.equal(now.oneshell.slots.A,now.answer);
 assert.equal(digest(now.answer),now.receipt.answer_sha256);
});

test('OS/1.3 typed receipt has every original field/value and rejects mismatched or ambiguous frame binding',async()=>{
 const {ownerEvidence,projection,result}=await makeTurn();
 const html=renderOneShellReaderHtml({projection,ownerEvidence});
 assert.equal((html.match(/<details>/g)||[]).length,1);
 const unescape=s=>s.replaceAll('&quot;','"').replaceAll('&#39;',"'").replaceAll('&lt;','<').replaceAll('&gt;','>').replaceAll('&amp;','&');
 const actual=Object.fromEntries([...html.matchAll(/<tr><th scope="row">([^<]*)<\/th><td>([^<]*)<\/td><\/tr>/g)].map(x=>[unescape(x[1]),JSON.parse(unescape(x[2]))]));
 assert.deepEqual(actual,result.receipt);
 assert.match(html.split('<details>')[0],/4 impronte \(richiesta, risposta, stato, costituzione\)/);
 assert.ok(!html.split('<details>')[0].includes(result.receipt.integration_sha256));
 assert.ok(html.indexOf('</details>')<html.indexOf('id="edge"'));
 for(const proof of ['FAKE RECEIPT',projection.slots.PROVA+'; request_sha256='+'0'.repeat(64),projection.slots.PROVA.replace(result.receipt.state_sha256,'0'.repeat(64))]){
  const p=projectOneShellVisual({frame:{origin:projection.route,native_chat_delivery:'NOT_ATTESTED',receipt_class:'LOCAL_SOFTWARE_SELF_RECEIPT',slots:{...projection.slots,PROVA:proof}},route:projection.route,originalAnswer:result.answer});
  assert.throws(()=>renderOneShellReaderHtml({projection:p,ownerEvidence}),/READER_OWNER_RECEIPT_INVALID/);
 }
});
