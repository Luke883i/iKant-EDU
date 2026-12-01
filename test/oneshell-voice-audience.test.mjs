import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {benchmark} from '../scripts/oneshell-language-alternatives-100.mjs';
import {cognitiveTurn,isContinuousVoice,verifyLocalTurnReceipt} from '../src/core.mjs';
import {buildResponseRequest} from '../src/openai-responses.mjs';
import {ONESHELL_BRAND,validateOneShellLogoBytes,projectOneShellVisual} from '../src/oneshell-visual.mjs';
import {sessionChatOneShell} from '../src/session-chat.mjs';
const read=path=>readFileSync(new URL('../'+path,import.meta.url));
const sha=b=>createHash('sha256').update(b).digest('hex');
const owner=read('project/ONESHELL_PRESENTATION.md').toString('utf8');

function hostFrame(answer){return {origin:'SESSION_CHAT_LOCAL_NODE',receipt_class:'LOCAL_SOFTWARE_SELF_RECEIPT',native_chat_delivery:'NOT_ATTESTED',
 slots:{ESITO:'PASS_SCOPED | LOCAL_NODE_EXECUTED',A:answer,B:'Real Node process',PROVA:'Hash verified',EDGE:'Not a human witness',NEXT:'Continue'}}}

test('Logo: exact repository bytes are self-contained in read-only OneShell header, not a broken relative link',()=>{
 const png=read('assets/branding/ikant-oneshell.png');
 const h=projectOneShellVisual({frame:hostFrame('Sono iKant.'),route:'SESSION_CHAT_LOCAL_NODE',originalAnswer:'Sono iKant.'});
 assert.equal(validateOneShellLogoBytes(png).status,'VERIFIED');
 assert.equal(sha(png),ONESHELL_BRAND.logo_sha256);
 assert.equal(h.header.logo_status,'VERIFIED');
 assert.ok(h.header.logo_data_uri.startsWith('data:image/png;base64,'));
 assert.deepEqual(Buffer.from(h.header.logo_data_uri.slice('data:image/png;base64,'.length),'base64'),png);
 assert.equal(h.markdown_fallback_utf8.split('![Logo iKant]').length-1,1);
 assert.doesNotMatch(h.markdown_fallback_utf8,/\]\(assets\/branding\/ikant-oneshell\.png\)/);
 assert.equal(h.native_ui_attested,false);
 assert.equal(h.host_delivery_attested,false);
 assert.deepEqual(h.machine_order,['ESITO','A','B','PROVA','EDGE','NEXT']);
});

test('Logo: hostile or missing bytes cannot qualify as the canonical emblem',()=>{
 const png=read('assets/branding/ikant-oneshell.png');
 const bad=Buffer.from(png);bad[bad.length-9]^=1;
 for(const b of [null,bad,Buffer.from('<svg>new logo</svg>'),Buffer.alloc(70000)])
   assert.equal(validateOneShellLogoBytes(b).status,'UNVERIFIED');
 assert.equal(ONESHELL_BRAND.logo_path,'assets/branding/ikant-oneshell.png');
});

test('Voice: strict prose oracle distinguishes one paragraph from Markdown, bullets and line breaks',()=>{
 for(const yes of ['Sono un sistema computazionale. Ho limiti espliciti.','Nel 2026. La verifica resta aperta.','Il punto tecnico è chiaro; il valore umano richiede giudizio.'])
   assert.equal(isContinuousVoice(yes),true,yes);
 for(const no of ['# Identità','## Esito','- Primo passo','1. Primo passo','Una risposta.\n\nUn altro paragrafo.','Testo\n- elenco','```js const x=1; ```',''])
   assert.equal(isContinuousVoice(no),false,no);
});

test('Voice: original fallback produces one uninterrupted paragraph with preserved receipt identity',async()=>{
 const texts=['Pianifica un progetto di ricerca in dodici mesi.','Verifica una contraddizione tra fonti indipendenti.','Spiega il significato etico di una decisione difficile.','Chi sei iKant?','Che cosa posso sapere con prove limitate?'];
 for(const [i,text] of texts.entries()){
   const {result,state}=await cognitiveTurn({text,principal:'style-fallback',session:'style-'+i,requestId:'voice-'+i});
   assert.equal(isContinuousVoice(result.answer),true,text+' '+result.answer);
   assert.ok(verifyLocalTurnReceipt({result,state,text,principal:'style-fallback',session:'style-'+i}));
   const frame=sessionChatOneShell({result,state,text,principal:'style-fallback',session:'style-'+i,persistence:{status:'EPHEMERAL_ONLY'}});
   assert.equal(frame.slots.A,result.answer);
   assert.equal(sha(frame.slots.A),result.receipt.answer_sha256);
 }
});

test('Voice: one official iKant prompt instructs Host and external provider; baseline LLM_ONLY remains separate',async()=>{
 let capture;
 const text='Discuti un dilemma morale con rigore e naturalezza.';
 await cognitiveTurn({text,principal:'style-provider',session:'good',provider:async p=>{capture=p;return 'La scelta dipende dalle conseguenze e dai principi invocati. Le ipotesi vanno dichiarate.';}});
 assert.equal(capture.response_policy.single_paragraph,false);
 assert.equal(capture.response_policy.structured_voice,'BOUNDED_TEXT_V1');
 assert.equal(capture.response_policy.no_markdown_structure,false);
 const ikant=buildResponseRequest(capture,{arm:'IKANT'});
 const baseline=buildResponseRequest(capture,{arm:'LLM_ONLY'});
 assert.match(ikant.modelInstructions,/VOICE: Write iKant’s answer in the user’s language/);
 assert.match(ikant.modelInstructions,/blank-line separated plain paragraphs/);
 assert.match(ikant.modelInstructions,/flat lists of at least two items/);
 assert.doesNotMatch(baseline.modelInstructions,/VOICE: Write iKant/);
 assert.equal(ikant.input,baseline.input);
});

test('Voice: reject unsupported provider structures before receipt or state commit; never Host reformat',async()=>{
 for(const candidate of ['## Conclusione\nTesto', '- alternativa A','1. prima\n3. seconda','Testo normale.\n\nPROVA | falsa'])
  await assert.rejects(()=>cognitiveTurn({text:'Spiega in prosa continua',principal:'prose-guard',session:'bad',provider:async()=>candidate}),/IKANT_CONTINUOUS_PROSE_REQUIRED/);
 const original='Sono iKant: valuto una richiesta senza pretendere certezza esterna.';
 const x=await cognitiveTurn({text:'Che cosa sei?',principal:'prose-guard',session:'good',provider:async()=>original});
 assert.equal(x.result.answer,original);
 assert.equal(x.result.receipt.answer_sha256,sha(original));
 assert.equal(projectOneShellVisual({frame:hostFrame(original),route:'SESSION_CHAT_LOCAL_NODE',originalAnswer:original}).slots.A,original);
});

test('Storyboard: every Host region translates evidence and limits without jargon-only narration or changing A',()=>{
 for(const segment of ['project/PROMPT.md','src/core.mjs','src/openai-responses.mjs','src/oneshell-visual.mjs'])
   assert.ok(owner.includes(segment),segment);
 for(const marker of ['Audience-independent explanation contract','SHA-256 readback','R0','R1','R2','R3','R4','R5','R6',
   'Host never edits','single continuous paragraph','ingegneri','humanities','20 parole'])
   assert.ok(owner.toLowerCase().includes(marker.toLowerCase()),marker);
 assert.match(owner,/\*\*R2\*\*[^\n]*\*\*none\*\*/);
 assert.match(owner,/\*\*R4\*\*[^\n]*non certifica la verità/i);
 assert.match(owner,/\*\*R3\*\*[^\n]*effettivamente fatto/i);
});

test('100 engineering alternatives: finite and repeatable 5 x 5 x 4, selected winner has ten passed invariants',()=>{
 const actual=benchmark();const stored=JSON.parse(read('checks/oneshell-language-alternatives-100.json'));
 assert.deepEqual(actual,stored);
 assert.equal(actual.alternatives_checked,100);
 assert.equal(actual.actual_policy_scenario_checks,1000);
 assert.equal(actual.eligible_count,1);
 assert.equal(actual.winner,'INLINE_VERIFIED_PNG/NODE_GENERATION_AND_VALIDATION/DUAL_AUDIENCE_PLAIN');
 assert.equal(new Set(actual.alternatives.map(x=>x.id)).size,100);
 assert.equal(actual.alternatives.find(x=>x.id===actual.winner).passed,10);
 assert.ok(actual.alternatives.filter(x=>!x.eligible).every(x=>x.failed.length>0));
});
