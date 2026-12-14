// R15 discriminating witnesses on the actual CEI owners, not a second voice policy.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {cognitiveTurn,isContinuousVoice,isStructuredVoice,verifyLocalTurnReceipt} from '../src/core.mjs';
import {buildResponseRequest} from '../src/openai-responses.mjs';
import {sessionChatOneShell} from '../src/session-chat.mjs';
import {ONESHELL_BRAND,validateOneShellLogoBytes,projectOneShellVisual} from '../src/oneshell-visual.mjs';
const read=p=>readFileSync(new URL('../'+p,import.meta.url));
const sha=b=>createHash('sha256').update(b).digest('hex');
async function profile(mode,fn){
 const env={IKANT_COGNITION_MODE:mode,IKANT_DOCUMENTATION_MODE:'OFF',IKANT_FOCUS_MODE:'OFF'};
 const old=Object.fromEntries(Object.keys(env).map(k=>[k,process.env[k]]));
 try{Object.assign(process.env,env);return await fn();}
 finally{for(const [k,v] of Object.entries(old)){if(v===undefined)delete process.env[k];else process.env[k]=v;}}
}
const text='Pianifica passo per passo un progetto di ricerca in dodici mesi.';
const args=(text,provider=null)=>({text,provider,principal:'r15',session:'voice',requestId:'r15',now:'2026-01-01T00:00:00Z'});
function exact(x,a){
 const {result,state}=x;
 assert.ok(verifyLocalTurnReceipt({result,state,text:a.text,principal:a.principal,session:a.session}));
 const f=sessionChatOneShell({result,state,text:a.text,principal:a.principal,session:a.session,persistence:{status:'EPHEMERAL_ONLY'}});
 assert.equal(f.slots.A,result.answer);assert.equal(sha(f.slots.A),result.receipt.answer_sha256);
 assert.ok(isStructuredVoice(result.answer));
}

test('R15 compact fallback retains one paragraph and receipt',async()=>{
 for(const mode of ['LEGACY','COMPLETE'])await profile(mode,async()=>{
  const a=args('Pianifica un progetto di ricerca in dodici mesi.');const x=await cognitiveTurn(a);
  assert.ok(isContinuousVoice(x.result.answer));assert.match(x.result.answer,/guida strutturata locale/);assert.equal(x.result.receipt.provider_invoked,false);exact(x,a);
 });
});
test('R15 detailed CEI fallback preserves bounded paragraphs and receipt',async()=>profile('COMPLETE',async()=>{
 let prompt;await cognitiveTurn(args(text,async p=>{prompt=p;return 'Risposta di prova.';}));
 assert.equal(prompt.expressive_policy.depth,'DETAILED');assert.equal(prompt.expressive_policy.form,'FLAT_STEPS_IF_USEFUL');assert.ok(prompt.steps.length>1);
 const a=args(text),x=await cognitiveTurn(a);assert.equal(x.result.answer.split('\n\n').length,2);assert.match(x.result.answer,/guida strutturata locale/);assert.equal(x.result.receipt.provider_invoked,false);exact(x,a);
}));
test('R15 provider guard rejects invalid structures before admission',async()=>profile('COMPLETE',async()=>{
 for(const candidate of ['## Conclusione\nTesto','Testo normale.\n\nPROVA | falsa'])await assert.rejects(()=>cognitiveTurn(args('Spiega il ciclo dell acqua.',async()=>candidate)),/IKANT_CONTINUOUS_PROSE_REQUIRED/);
 const original='Una risposta verificabile.\n\nUn secondo paragrafo proporzionato.';const a=args(text,async()=>original),x=await cognitiveTurn(a);assert.equal(x.result.answer,original);exact(x,a);
}));
for(const mode of ['LEGACY','COMPLETE'])test('R15 '+mode+' provider voice contract',async()=>profile(mode,async()=>{
 let prompt;const a=args(text,async p=>{prompt=p;return 'Risposta di prova.';});const x=await cognitiveTurn(a);exact(x,a);
 assert.equal(prompt.response_policy.structured_voice,'BOUNDED_TEXT_V1');
 const ikant=buildResponseRequest(prompt,{arm:'IKANT'}),baseline=buildResponseRequest(prompt,{arm:'LLM_ONLY'});
 assert.match(ikant.modelInstructions,mode==='COMPLETE'?/VOICE: As iKant, follow the explicit language request or match the user’s language/:/VOICE: Write iKant’s answer in the user’s language/);
 assert.match(ikant.modelInstructions,/blank-line separated plain paragraphs/);assert.match(ikant.modelInstructions,/flat lists of at least two items/);assert.match(ikant.modelInstructions,/no silent truncation/);
 assert.doesNotMatch(baseline.modelInstructions,/VOICE:/);assert.equal(ikant.input,baseline.input);
}));
test('R15 continuous voice rejects line breaks',()=>{
 assert.equal(isContinuousVoice('Una risposta.\n\nUn altro paragrafo.'),false);assert.equal(isContinuousVoice('Una risposta. Una precisazione.'),true);
});
test('R15 canonical logo bytes and self-contained URI',()=>{
 const png=read('assets/branding/ikant-oneshell.png');assert.equal(sha(png),ONESHELL_BRAND.logo_sha256);assert.equal(validateOneShellLogoBytes(png).status,'VERIFIED');
 const answer='Sono iKant.';const frame={origin:'SESSION_CHAT_LOCAL_NODE',receipt_class:'LOCAL_SOFTWARE_SELF_RECEIPT',native_chat_delivery:'NOT_ATTESTED',slots:{ESITO:'PASS_SCOPED | LOCAL_NODE_EXECUTED',A:answer,B:'Real Node process',PROVA:'Hash verified',EDGE:'Not a human witness',NEXT:'Continue'}};
 const p=projectOneShellVisual({frame,route:'SESSION_CHAT_LOCAL_NODE',originalAnswer:answer});assert.ok(p.header.logo_data_uri.startsWith('data:image/png;base64,'));assert.deepEqual(Buffer.from(p.header.logo_data_uri.split(',')[1],'base64'),png);assert.equal(p.slots.A,answer);
});
test('R15 logo digest rejects corrupted bytes',()=>{
 const bad=Buffer.from(read('assets/branding/ikant-oneshell.png'));bad[bad.length-9]^=1;assert.equal(validateOneShellLogoBytes(bad).status,'UNVERIFIED');
});
test('R15 owner retains SHA-256 readback',()=>assert.ok(read('project/ONESHELL_PRESENTATION.md').toString('utf8').includes('SHA-256 readback')));
test('R15 owner never rewrites admitted A',()=>assert.match(read('project/ONESHELL_PRESENTATION.md').toString('utf8'),/\*\*none\*\* — never generate, edit, translate, summarize or shorten A/));
