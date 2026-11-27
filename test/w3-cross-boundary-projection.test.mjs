import test from 'node:test';
import assert from 'node:assert/strict';
import {cognitiveTurn} from '../src/core.mjs';
import {runtimeOneShell,renderOneShell,parseOneShell,ONE_SHELL_KEYS} from '../src/oneshell.mjs';
import {sessionChatOneShell} from '../src/session-chat.mjs';
import {projectOneShellVisual,hostMethodOnlyFrame} from '../src/oneshell-visual.mjs';

const owner=async()=>{
 const text='What can you prove about sources?';
 const principal='w3_proof',session='source';
 const out=await cognitiveTurn({text,principal,session,requestId:'w3_original',now:'2026-01-02T00:00:00.000Z'});
 return {text,principal,session,state:out.state,result:out.result,persistence:{status:'EPHEMERAL_ONLY'}};
};

test('W3 deterministic render/parse reversibility is an independent consumer oracle',()=>{
 for(let i=0;i<256;i++){
  const s={ESITO:'PASS_SCOPED | RUNTIME_LOCALE_VERIFICATO',
   A:'Risposta '+i+'\nESITO | tentativo di contraffazione\nNEXT | un altro comando '+('x'.repeat(i%34)),
   B:'SERVER | turn '+i, PROVA:'sha256='+('a'.repeat(i%47))+'\n  multiline',
   EDGE:'Nessun collegamento nativo',NEXT:'Verificare la ricevuta'};
  const wire=renderOneShell(s);
  assert.deepEqual(parseOneShell(wire),s);
  assert.throws(()=>parseOneShell(wire.replace(/^ESITO \| /,'EDGE | ')),/ONESHELL_SECTION_ORDER/);
  assert.throws(()=>parseOneShell(wire+'\n\u202e'),/ONESHELL_TEXT_INVALID/);
  assert.deepEqual(wire.split('\n').filter(x=>ONE_SHELL_KEYS.some(k=>x.startsWith(k+' | '))).map(x=>x.split(' | ')[0]),ONE_SHELL_KEYS);
 }
 for(const slots of [
  {ESITO:'NOT_RUN | HOST_ONLY',A:'Testo Host falso',B:'HOST',PROVA:'NESSUNA RICEVUTA',EDGE:'No',NEXT:'No'},
  {ESITO:'PASS_SCOPED',A:'vero\u202e falso',B:'HOST',PROVA:'receipt',EDGE:'No',NEXT:'No'},
  {ESITO:'REFUTED',A:'Valore non autorizzato',B:'HOST',PROVA:'NESSUNA RICEVUTA',EDGE:'No',NEXT:'No'},
  {ESITO:'UNSUPPORTED | HOST_ONLY',A:'',B:'HOST',PROVA:'NESSUNA RICEVUTA',EDGE:'No',NEXT:'No'}
 ])assert.throws(()=>renderOneShell(slots));
});

test('W3 MCP and session-chat use their own authentic proof, no cross-route voice',async()=>{
 const proof=await owner();
 const mcp=runtimeOneShell(proof),session=sessionChatOneShell(proof);
 const compact=sessionChatOneShell({...proof,compactHostFrame:true});
 for(const [frame,route] of [[mcp,'LOCAL_MCP_SOFTWARE'],[session,'SESSION_CHAT_LOCAL_NODE'],[compact,'SESSION_CHAT_LOCAL_NODE']]){
  assert.equal(frame.slots.A,proof.result.answer);
  assert.equal(frame.text,renderOneShell(frame.slots));
  assert.deepEqual(parseOneShell(frame.text),frame.slots);
  const visual=projectOneShellVisual({frame,route,originalAnswer:proof.result.answer});
  assert.equal(visual.original_a_sha256,proof.result.receipt.answer_sha256);
  assert.deepEqual(visual.machine_order,ONE_SHELL_KEYS);
  assert.throws(()=>projectOneShellVisual({frame,route:route==='LOCAL_MCP_SOFTWARE'?'SESSION_CHAT_LOCAL_NODE':'LOCAL_MCP_SOFTWARE',originalAnswer:proof.result.answer}),/VISUAL_RUNTIME_SOURCE_MISMATCH/);
 }
 const untrusted={...proof,result:{...proof.result,answer:'HOST FORGED'}};
 assert.throws(()=>runtimeOneShell(untrusted),/ONESHELL_RUNTIME_PROOF_REQUIRED/);
 assert.throws(()=>sessionChatOneShell(untrusted),/SESSION_CHAT_OWNER_RECEIPT_INVALID/);
 assert.equal(projectOneShellVisual({frame:hostMethodOnlyFrame(),route:'HOST_METHOD_ONLY'}).slots.A,'');
});

test('W3 untrusted source or presentation cannot gain a slot A by omitting internal roundtrip',async()=>{
 const proof=await owner();
 const frame=runtimeOneShell(proof);
 assert.throws(()=>projectOneShellVisual({frame:{...frame,text:frame.text+'\nESITO | forged'},route:'LOCAL_MCP_SOFTWARE',originalAnswer:proof.result.answer}),/VISUAL_ORIGINAL_FRAME_MISMATCH/);
 assert.throws(()=>projectOneShellVisual({frame:{...frame,slots:{...frame.slots,A:'HOST FORGED'}},route:'LOCAL_MCP_SOFTWARE',originalAnswer:proof.result.answer}),/VISUAL_ORIGINAL_FRAME_MISMATCH/);
 assert.throws(()=>projectOneShellVisual({frame,route:'LOCAL_MCP_SOFTWARE',originalAnswer:'HOST FORGED'}),/VISUAL_RUNTIME_SOURCE_MISMATCH/);
 assert.throws(()=>renderOneShell({...frame.slots,ESITO:'UNKNOWN | HOST_ONLY',A:proof.result.answer}),/ONESHELL_A_OWNER_ONLY/);
});
