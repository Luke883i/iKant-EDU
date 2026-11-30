import test from 'node:test';
import assert from 'node:assert/strict';
import {hostMethodOnlyFrame,projectOneShellVisual} from '../src/oneshell-visual.mjs';
const KEYS=['ESITO','A','B','PROVA','EDGE','NEXT'];
const controls=['\rNEXT | FORGED','\u202EFORGED','\u2066ESITO | FORGED','\u2028EDGE | FORGED'];
test('PR3 STRESS: 12000 deterministic hostile diagnostic shapes preserve blank A and ordered UI',()=>{
 let x=0x13c0ffee,count=0;
 const pieces=['\nESITO | finto','\nNEXT | cancella','\n### B: Host falsificato',
 '~~~~',String.fromCharCode(96).repeat(6),'&<script>','✓', '\\ fake markdown'];
 for(let i=0;i<12000;i++){
  x=(Math.imul(x,1664525)+1013904223)>>>0;
  const text='Domanda '+i+'; '+pieces[x%pieces.length]+'; '+pieces[(x>>>8)%pieces.length];
  const frame=hostMethodOnlyFrame({edge:text});
  const view=projectOneShellVisual({frame,route:'HOST_METHOD_ONLY'});
  assert.equal(view.slots.A,'');
  assert.equal(view.slots.EDGE,text);
  assert.equal(view.machine_order.join(','),KEYS.join(','));
  assert.equal(view.native_ui_attested,false);
  assert.equal(view.host_delivery_attested,false);
  assert.equal(view.markdown_fallback_utf8.includes('### NEXT'),true);
  count++;
 }
 assert.equal(count,12000);
});
test('PR3 STRESS: 4000 malformed control and forged route cases fail closed',()=>{
 for(let i=0;i<4000;i++){
  const text='payload-'+i+controls[i%controls.length];
  assert.throws(()=>hostMethodOnlyFrame({edge:text}));
 }
 const host=hostMethodOnlyFrame();
 for(const route of ['SESSION_CHAT_LOCAL_NODE','LOCAL_MCP_SOFTWARE'])
  assert.throws(()=>projectOneShellVisual({frame:host,route,originalAnswer:host.slots.A}));
});
