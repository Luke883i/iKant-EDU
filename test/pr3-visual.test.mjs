import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {projectOneShellVisual,hostMethodOnlyFrame,VISUAL_CONTRACT} from '../src/oneshell-visual.mjs';
const sha=v=>createHash('sha256').update(v).digest('hex');
test('PR3 VISUAL host method-only useful A, six slots and no native UI claim',()=>{
 const a='Analisi documentata.\nESITO | falso\n### NEXT\n'+String.fromCharCode(96)+'code';
 const f=hostMethodOnlyFrame(a);
 const p=projectOneShellVisual({frame:f,route:'HOST_METHOD_ONLY'});
 assert.equal(p.slots.A,a);
 assert.equal(p.original_a_sha256,sha(a));
 assert.deepEqual(p.machine_order,['ESITO','A','B','PROVA','EDGE','NEXT']);
 assert.equal(p.native_ui_attested,false);
 assert.equal(p.host_delivery_attested,false);
 assert.equal(p.markdown_fallback_utf8.includes('\nESITO | falso\n'),true);
 assert.match(p.markdown_fallback_utf8,/### PROVA/);
 assert.equal(VISUAL_CONTRACT.authority,0);
});
test('PR3 VISUAL negative: Host cannot masquerade as local runner or MCP',()=>{
 const f=hostMethodOnlyFrame('Risposta circoscritta.');
 assert.throws(()=>projectOneShellVisual({frame:f,route:'SESSION_CHAT_LOCAL_NODE',originalAnswer:f.slots.A}),/SOURCE_MISMATCH/);
 assert.throws(()=>projectOneShellVisual({frame:{...f,text:undefined,slots:{...f.slots,ESITO:'PASS_SCOPED'}},route:'HOST_METHOD_ONLY'}));
 assert.throws(()=>projectOneShellVisual({frame:{...f,receipt_class:'LOCAL_SOFTWARE_SELF_RECEIPT'},route:'HOST_METHOD_ONLY'}));
 assert.throws(()=>projectOneShellVisual({frame:{...f,text:f.text+'spoof'},route:'HOST_METHOD_ONLY'}),/MISMATCH/);
});
test('PR3 VISUAL negative: runtime origin, delivery and A are exact',()=>{
 const a='iKant local';
 const f={origin:'SESSION_CHAT_LOCAL_NODE',receipt_class:'LOCAL_SOFTWARE_SELF_RECEIPT',native_chat_delivery:'NOT_ATTESTED',
 slots:{ESITO:'PASS_SCOPED | LOCAL_NODE_EXECUTED',A:a,B:'LOCAL_SESSION_CHAT_NODE',PROVA:'Digest locali',EDGE:'Nessuna UI',NEXT:'Verificare'}};
 assert.equal(projectOneShellVisual({frame:f,route:'SESSION_CHAT_LOCAL_NODE',originalAnswer:a}).slots.A,a);
 assert.throws(()=>projectOneShellVisual({frame:f,route:'SESSION_CHAT_LOCAL_NODE',originalAnswer:'Host rewrite'}),/SOURCE_MISMATCH/);
 assert.throws(()=>projectOneShellVisual({frame:{...f,native_chat_delivery:'ATTESTED'},route:'SESSION_CHAT_LOCAL_NODE',originalAnswer:a}),/SOURCE_MISMATCH/);
 assert.throws(()=>projectOneShellVisual({frame:{...f,origin:'LOCAL_MCP_SOFTWARE'},route:'SESSION_CHAT_LOCAL_NODE',originalAnswer:a}),/SOURCE_MISMATCH/);
});
test('PR3 VISUAL negative: hostile control characters rejected',()=>{
 for(const a of ['x\rNEXT | fake','x\u202Ehidden','x\u2066head'])
  assert.throws(()=>hostMethodOnlyFrame(a));
});
