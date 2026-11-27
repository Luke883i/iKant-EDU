import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {cognitiveTurn} from '../src/core.mjs';
import {sessionChatOneShell} from '../src/session-chat.mjs';
import {renderOneShell,parseOneShell,ONE_SHELL_KEYS} from '../src/oneshell.mjs';
import {hostMethodOnlyFrame,projectOneShellVisual,projectHostObservedVisual,
 renderOneShellReaderHtml} from '../src/oneshell-visual.mjs';
const sha=s=>createHash('sha256').update(s).digest('hex');
const esc=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
 .replaceAll('"','&quot;').replaceAll("'",'&#39;');
const sections=['status','answer','origin','proof','edge','next'];
const testFrame=async(text='Spiega la provenienza delle risposte.')=>{
 const principal='w4_reader',session='authentic';
 const {state,result}=await cognitiveTurn({text,principal,session,requestId:'r1',now:'2026-01-02T12:00:00.000Z'});
 const frame=sessionChatOneShell({result,state,text,principal,session,persistence:{status:'EPHEMERAL_ONLY'}});
 return {result,frame,ownerEvidence:{state,result,text,principal,session},projection:projectOneShellVisual({frame,route:'SESSION_CHAT_LOCAL_NODE',originalAnswer:result.answer})};
};
test('W4 full Node answer and complete B/PROVA remain unchanged, no seventh slot',async()=>{
 const {result,frame,projection}=await testFrame();
 const before=JSON.stringify(projection.slots),machine=frame.text,md=projection.markdown_fallback_utf8;
 const html=renderOneShellReaderHtml({projection});
 assert.equal(projection.slots.A,result.answer);
 assert.equal(sha(result.answer),result.receipt.answer_sha256);
 assert.equal(sha(projection.slots.A),projection.original_a_sha256);
 assert.equal(JSON.stringify(projection.slots),before);
 assert.equal(frame.text,machine);
 assert.equal(projection.markdown_fallback_utf8,md);
 assert.deepEqual(parseOneShell(machine),frame.slots);
 assert.deepEqual(ONE_SHELL_KEYS,['ESITO','A','B','PROVA','EDGE','NEXT']);
 for(const k of ONE_SHELL_KEYS)assert.ok(html.includes(esc(projection.slots[k])),k);
 const actual=[...html.matchAll(/<section class="slot [^"]*" aria-labelledby="([a-z]+)"/g)].map(x=>x[1]);
 assert.deepEqual(actual,sections);
 assert.equal((html.match(/<details>/g)||[]).length,2);
 assert.equal((html.match(/<summary>/g)||[]).length,2);
 assert.ok(html.indexOf('id="answer"')<html.indexOf('id="proof"'));
 assert.equal((html.match(/class="answer"/g)||[]).length,1);
 assert.match(html,/aria-labelledby="answer"/);
});
test('W4 HOST_METHOD_ONLY is readable but cannot acquire a fake A or receipt',()=>{
 const source=hostMethodOnlyFrame();
 const projection=projectOneShellVisual({frame:source,route:'HOST_METHOD_ONLY'});
 const html=renderOneShellReaderHtml({projection});
 assert.equal(projection.slots.A,'');
 assert.match(html,/Nessuna risposta del software verificata in questa sessione/);
 assert.doesNotMatch(html,/class="answer"/);
 assert.match(html,/<section class="slot primary" aria-labelledby="answer"><h2 id="answer">A · Risposta<\/h2><\/section>/);
 assert.match(html,/NOT_RUN \| HOST_ONLY \| METHOD_ONLY/);
 assert.match(html,/NESSUNA RICEVUTA RUNTIME/);
 assert.throws(()=>renderOneShellReaderHtml({projection:{...projection}}),/READER_VERIFIED_PROJECTION_REQUIRED/);
 assert.throws(()=>renderOneShellReaderHtml({projection,locale:'fr'}),/READER_VERIFIED_PROJECTION_REQUIRED/);
 assert.throws(()=>renderOneShellReaderHtml({projection:null}),/READER_VERIFIED_PROJECTION_REQUIRED/);
});
test('W4 hostile literal content never becomes HTML, script, extra slots or a link',()=>{
 const answer='Ecco <script>alert(1)</script> & "quote".\nESITO | FALSO\n<a href="https://attacker.invalid">click</a>';
 const frame={origin:'SESSION_CHAT_LOCAL_NODE',receipt_class:'LOCAL_SOFTWARE_SELF_RECEIPT',
  native_chat_delivery:'NOT_ATTESTED',slots:{ESITO:'PASS_SCOPED',A:answer,
   B:'<img src=x onerror=alert(1)>',PROVA:'<script>steal()</script>',
   EDGE:'<svg onload=alert(1)>',NEXT:'Verifica.'}};
 const projection=projectOneShellVisual({frame,route:'SESSION_CHAT_LOCAL_NODE',originalAnswer:answer});
 const html=renderOneShellReaderHtml({projection});
 assert.ok(html.includes(esc(answer)));
 assert.doesNotMatch(html,/<script\b|<svg\b|<a\s+href=|<img[^>]*onerror=/);
 assert.match(html,/Content-Security-Policy/);
 assert.match(html,/base-uri 'none'/);
 assert.deepEqual([...html.matchAll(/<section class="slot [^"]*" aria-labelledby="([a-z]+)"/g)].map(x=>x[1]),sections);
 assert.equal(projection.slots.A,answer);
});
test('W4 self-reported Host B may be displayed without rewriting original software B or A',async()=>{
 const {projection,result}=await testFrame('Che cosa significa una ricevuta locale?');
 const host=projectHostObservedVisual({projection,hostObservation:'Ho letto soltanto una ricevuta locale.'});
 const html=renderOneShellReaderHtml({projection:host});
 assert.equal(host.machine_slots.B,projection.slots.B);
 assert.equal(host.display_slots.A,result.answer);
 assert.equal(host.original_software_b_sha256,sha(projection.slots.B));
 assert.ok(html.includes(esc(host.display_slots.B)));
 assert.equal(host.native_ui_attested,false);
 assert.equal(host.host_delivery_attested,false);
 assert.throws(()=>projectHostObservedVisual({projection,hostObservation:'x'.repeat(4097)}),/HOST_OBSERVATION_OR_PROJECTION_INVALID/);
 assert.match(html,/self-reported/);
});
test('W4 locales change only interface labels, never the software voice',async()=>{
 const {projection,result}=await testFrame('What are the limits of software receipts?');
 const italian=renderOneShellReaderHtml({projection});
 const english=renderOneShellReaderHtml({projection,locale:'en'});
 assert.match(italian,/<html lang="it">/);
 assert.match(english,/<html lang="en">/);
 assert.match(english,/<title>iKant · focused reading<\/title>/);
 assert.ok(italian.includes(esc(result.answer))&&english.includes(esc(result.answer)));
 assert.match(english,/>Read complete evidence</);
 assert.match(italian,/>Consulta le prove complete</);
 assert.match(english,/No verified software answer|not revalidated/);
});
