import {readFileSync} from 'node:fs';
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
 assert.equal((html.match(/<details>/g)||[]).length,1); // OS/1.2: one evidence disclosure, B stays visible
 assert.equal((html.match(/<summary>/g)||[]).length,1);
 assert.match(html,/<img width="28" height="28"/);
 assert.ok(html.includes('request_sha256=[digest 1]'));
 assert.match(html,/<details><summary>Consulta le prove complete<\/summary>/);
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
 assert.match(html,/<section class="slot primary" aria-labelledby="answer"><h2 id="answer" class="sr-only">Risposta iKant<\/h2><\/section>/);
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

// Actual reader output, independent expected strings; no proxy policy score.
test('OS/1.3 stable geometry, visible adverse facts, exact digest reconstruction and one disclosure',()=>{
 const hash='ab'.repeat(32),head='cd'.repeat(20);
 const raw=`answer_sha256=${hash}; answer_sha256=${hash}; source_head_local=${head}; UNKNOWN, not zero; BLOCKED_EXTERNAL.`;
 const frame={origin:'SESSION_CHAT_LOCAL_NODE',receipt_class:'LOCAL_SOFTWARE_SELF_RECEIPT',native_chat_delivery:'NOT_ATTESTED',slots:{ESITO:'PASS_SCOPED',A:'Risposta esatta.',B:'SOFTWARE: adverse observation',PROVA:raw,EDGE:'Review missing.',NEXT:'Verify.'}};
 const make=f=>projectOneShellVisual({frame:f,route:'SESSION_CHAT_LOCAL_NODE',originalAnswer:f.slots.A});
 const p=make(frame),other=make({...frame,slots:{...frame.slots,A:'Un altro turno.'}});
 const host=projectHostObservedVisual({projection:p,hostObservation:'Host observation: NOT_RUN.'});
 const plan=p.host_render_plan.composition;
 assert.equal(plan.version,'OS/2.0');assert.equal(plan.logo_box_css_px,28);assert.equal(plan.max_rich_elements,1);
 assert.equal(plan.h0_rich_elements,0);assert.equal(plan.continuity,'RECOMPOSE_FROM_CURRENT_VERIFIED_INPUT_NO_INHERITED_WIDGET_STATE');
 assert.ok(Object.isFrozen(plan));assert.deepEqual(other.host_render_plan,p.host_render_plan);assert.deepEqual(host.host_render_plan,p.host_render_plan);
 assert.match(host.markdown_fallback_utf8,/B software originale.*SOFTWARE: adverse observation/);
 assert.match(host.markdown_fallback_utf8,/^\*\*OneShell v\.1\.0 — Ambiente: iKant-EDU\*\* \(byte logo verificati/);
 assert.doesNotMatch(host.markdown_fallback_utf8,/data:image|!\[Logo iKant\]/);
 const html=renderOneShellReaderHtml({projection:host});
 const visible=html.replace(/<details>.*?<\/details>/gs,'');
 assert.match(visible,/<img width="28" height="28"/);assert.match(visible,/object-fit:contain;flex:0 0 28px/);
 assert.ok(visible.includes('answer_sha256=[digest 1]; answer_sha256=[digest 2]; source_head_local=[digest 3]; UNKNOWN, not zero; BLOCKED_EXTERNAL.'));
 assert.ok(visible.includes('SOFTWARE: adverse observation'));assert.ok(visible.includes('Host observation: NOT_RUN.'));
 assert.ok(visible.includes('Review missing.'));assert.ok(visible.includes('Verify.'));
 assert.ok(!visible.includes(hash));assert.ok(html.includes('<p class="raw">'+raw+'</p></details>'));
 assert.equal((html.match(/<details>/g)||[]).length,1);
 assert.equal(p.slots.PROVA,raw);assert.equal(host.machine_slots.B,frame.slots.B);assert.equal(host.original_a_sha256,p.original_a_sha256);
 assert.equal(host.native_ui_attested,false);assert.equal(host.host_delivery_attested,false);
 assert.throws(()=>projectHostObservedVisual({projection:host,hostObservation:'stale second projection'}),/HOST_OBSERVATION_OR_PROJECTION_INVALID/);
 for(const proof of [`answer_sha256=${hash}; existing [digest 1]`, 'UNKNOWN: unstructured evidence',`answer_sha256=${hash}x; malformed`]){
  const h=renderOneShellReaderHtml({projection:make({...frame,slots:{...frame.slots,PROVA:proof}})});
  assert.ok(h.includes(esc(proof)));assert.doesNotMatch(h,/<details>/);
 }
 const noRun=projectOneShellVisual({frame:hostMethodOnlyFrame(),route:'HOST_METHOD_ONLY'});
 assert.deepEqual(noRun.host_render_plan,p.host_render_plan);
 assert.equal(noRun.slots.A,'');assert.equal((renderOneShellReaderHtml({projection:noRun}).match(/<details>/g)||[]).length,0);
});

test('OS/1.3 exact duplicate B keeps two sources and generalized digest occurrences, not paraphrase',async()=>{
 const {projection,frame}=await testFrame();
 const host=projectHostObservedVisual({projection,hostObservation:projection.slots.B});
 const html=renderOneShellReaderHtml({projection:host});
 assert.equal(html.split(esc(frame.slots.B)).length-1,1);
 assert.equal(host.machine_slots.B,frame.slots.B);assert.match(html,/provenienze distinte/);assert.match(host.markdown_fallback_utf8,/provenienze distinte/);
 const distinct=projectHostObservedVisual({projection,hostObservation:projection.slots.B+' Not the same scope.'});
 assert.equal(renderOneShellReaderHtml({projection:distinct}).split(esc(frame.slots.B)).length-1,2);
 const digest='ad'.repeat(32),proof=`integration_sha256=${digest}; central_coherence_sha256=${digest}; feedback_binding_sha256=${digest}; future_field_sha256=${digest}; UNKNOWN; NOT_ATTESTED.`;
 const p=projectOneShellVisual({frame:{...frame,text:undefined,slots:{...frame.slots,PROVA:proof}},route:projection.route,originalAnswer:frame.slots.A});
 const compact=renderOneShellReaderHtml({projection:p});
 assert.equal((compact.match(/<details>/g)||[]).length,1);assert.ok(compact.includes(esc(proof)));
 const visible=compact.split('<details>')[0];assert.ok(!visible.includes(digest));assert.match(visible,/future_field_sha256=\[digest 4\]; UNKNOWN; NOT_ATTESTED/);
 assert.equal(p.host_render_plan.composition.logo_policy,'VERIFIED_COMPACT_INLINE_PREFERRED_EXACT_PIXELS_NOT_GATE');
 assert.equal(p.host_render_plan.composition.action_budget,'AUTHORIZED_OPERATIONS_NOT_EPISTEMIC_ELEMENTS');
});

test('OS/1.3 source rules preserve native approximate branding, in-flow receipt and operational priority',()=>{
 const presentation=readFileSync(new URL('../project/ONESHELL_PRESENTATION.md',import.meta.url),'utf8');
 const library=presentation;
 const guide=readFileSync(new URL('../project/INSTALL_SESSION_CHAT.md',import.meta.url),'utf8');
 assert.match(presentation,/If exact size is unavailable but a real compact inline image is available, show the verified emblem/);
 assert.match(presentation,/Only if no verified compact inline rendering is available use title-only/);
 assert.doesNotMatch(presentation,/If the Host cannot request this bounded inline size, use title-only/);
 assert.match(library,/never a popover, overlay or nested scroll/);
 assert.match(library,/outside the epistemic budget/);assert.match(library,/H0 still forbids other controls\/links/);
 assert.match(guide,/explicit request to activate\/revoke the diary is a control request before ordinary EDU dispatch/);
 assert.match(guide,/no replay, fake click, extra turn or restart/);
});

test('AOSP R2 reader: visible status precedes exact larger voice and actual canonical PNG',async()=>{
 const {projection,result}=await testFrame();const html=renderOneShellReaderHtml({projection});
 assert.ok(html.indexOf('id="status"')<html.indexOf('id="answer"'));
 assert.match(html,/\.answer\{font-size:1\.125rem;/);
 assert.ok(html.includes('<p class="answer">'+esc(result.answer)+'</p>'));
 const image=html.match(/<img[^>]+src="data:image\/png;base64,([A-Za-z0-9+/=]+)"/);assert.ok(image);
 assert.equal(sha(Buffer.from(image[1],'base64')),projection.header.logo_sha256);
 assert.equal(projection.header.native_delivery,'NOT_ATTESTED');
});

// FIELD: the header belongs to the same bounded enclosure, also without a turn.
test('FIELD one enclosure contains R0 and six ordered slots, without native attestation',async()=>{
 const {projection,result}=await testFrame();
 const idle=projectOneShellVisual({frame:hostMethodOnlyFrame(),route:'HOST_METHOD_ONLY'});
 for(const p of [idle,projection])for(const locale of ['it','en']){
  const html=renderOneShellReaderHtml({projection:p,locale});
  const body=html.slice(html.indexOf('<body>'));
  assert.match(body,/^<body><main><div class="frame" role="group" aria-label="OneShell"><header>/);
  assert.equal((body.match(/class="frame"/g)||[]).length,1);
  assert.ok(body.indexOf('</header>')<body.indexOf('id="status"'));
  assert.deepEqual([...body.matchAll(/<section class="slot [^"]*" aria-labelledby="([a-z]+)"/g)].map(x=>x[1]),sections);
  assert.match(body,/<\/section><\/div><\/main><\/body><\/html>/);
  assert.match(html,/header img\{[^}]*object-fit:contain;[^}]*background:#fff/);
  assert.equal(p.header.native_delivery,'NOT_ATTESTED');
  assert.equal(p.native_ui_attested,false);
  assert.equal(p.slots.A,p===idle?'':result.answer);
 }
});
