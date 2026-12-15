import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {projectOneShellVisual,projectHostObservedVisual,hostMethodOnlyFrame,VISUAL_CONTRACT,HOST_VISUAL_RENDER_PLAN,ONESHELL_BRAND,validateOneShellLogoBytes} from '../src/oneshell-visual.mjs';
const sha=v=>createHash('sha256').update(v).digest('hex');
test('PR3 VISUAL host method-only empty A, six slots and no native UI claim',()=>{
 const diagnostic='Analisi documentata.\nESITO | falso\n### NEXT\n'+String.fromCharCode(96)+'code';
 const f=hostMethodOnlyFrame({edge:diagnostic});
 const p=projectOneShellVisual({frame:f,route:'HOST_METHOD_ONLY'});
 assert.equal(p.slots.A,'');
 assert.equal(p.slots.EDGE,diagnostic);
 assert.equal(p.original_a_sha256,sha(''));
 assert.deepEqual(p.machine_order,['ESITO','A','B','PROVA','EDGE','NEXT']);
 assert.equal(p.native_ui_attested,false);
 assert.equal(p.host_delivery_attested,false);
 assert.equal(p.markdown_fallback_utf8.includes('\nESITO | falso\n'),false);
 assert.match(p.markdown_fallback_utf8,/### PROVA/);
 assert.equal(VISUAL_CONTRACT.authority,0);
});
test('PR3 VISUAL negative: Host cannot masquerade as local runner or MCP',()=>{
 const f=hostMethodOnlyFrame();
 assert.throws(()=>projectOneShellVisual({frame:f,route:'SESSION_CHAT_LOCAL_NODE',originalAnswer:f.slots.A}),/SOURCE_MISMATCH/);
 assert.throws(()=>projectOneShellVisual({frame:{...f,text:undefined,slots:{...f.slots,ESITO:'PASS_SCOPED'}},route:'HOST_METHOD_ONLY'}));
 assert.throws(()=>projectOneShellVisual({frame:{...f,receipt_class:'LOCAL_SOFTWARE_SELF_RECEIPT'},route:'HOST_METHOD_ONLY'}));
 assert.throws(()=>projectOneShellVisual({frame:{...f,text:f.text+'spoof'},route:'HOST_METHOD_ONLY'}),/MISMATCH/);
 assert.throws(()=>projectOneShellVisual({frame:f,route:'HOST_METHOD_ONLY',originalAnswer:'forged'}),/VISUAL_HOST_CANNOT_CLAIM_RUNTIME/);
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

test('H4.3 graphical Host shell is one read-only frame with a dominant original A',()=>{
 const answer='Owner answer exactly.\nNo second Host answer.';
 const frame=hostMethodOnlyFrame();
 const projection=projectOneShellVisual({frame,route:'HOST_METHOD_ONLY'});
 const layout=projection.host_render_plan;
 assert.equal(layout.enclosure,'SINGLE_CONTIGUOUS_SIX_SLOT_FRAME');
 assert.equal(layout.separate_slot_cards,false);
 assert.deepEqual(layout.order,['ESITO','A','B','PROVA','EDGE','NEXT']);
 assert.equal(layout.desktop.A,'FULL_WIDTH_DOMINANT');
 assert.equal(layout.desktop.columns,1);
 assert.equal(layout.desktop.B,'FULL_WIDTH_BELOW_A');
 assert.equal(layout.mobile,'SIX_VERTICAL_SECTIONS_FULL_WIDTH');
 assert.equal(layout.B,'HOST_OBSERVATIONS_ONLY_SOFTWARE_B_REMAINS_IN_CANONICAL_FRAME');
 assert.equal(layout.native_ui_attested,false);
 assert.equal(layout.host_delivery_attested,false);
 assert.equal(projection.slots.A,'');
 assert.equal(projection.original_a_sha256,sha(''));
 assert.equal(projection.slots.B,frame.slots.B);
 assert.equal(HOST_VISUAL_RENDER_PLAN.authority,0);
});

test('F2 Host B is a separate self-reported projection without mutating original machine B or A',()=>{
 const source={origin:'SESSION_CHAT_LOCAL_NODE',receipt_class:'LOCAL_SOFTWARE_SELF_RECEIPT',native_chat_delivery:'NOT_ATTESTED',
  slots:{ESITO:'PASS_SCOPED | LOCAL_NODE_EXECUTED',A:'original iKant answer',B:'SOFTWARE_LOCAL_NODE_SUMMARY',
   PROVA:'Local software receipt',EDGE:'UI NOT ATTESTED',NEXT:'Verify owner'}};
 const machine=projectOneShellVisual({frame:source,route:'SESSION_CHAT_LOCAL_NODE',originalAnswer:source.slots.A});
 const host=projectHostObservedVisual({projection:machine,hostObservation:'Ho letto la ricevuta e applicato il controllo.'});
 assert.equal(host.machine_slots.B,'SOFTWARE_LOCAL_NODE_SUMMARY');
 assert.equal(machine.slots.B,'SOFTWARE_LOCAL_NODE_SUMMARY');
 assert.match(host.display_slots.B,/^HOST ChatGPT \(self-reported/);
 assert.equal(host.display_slots.A,'original iKant answer');
 assert.equal(host.original_a_sha256,sha(source.slots.A));
 assert.equal(host.original_software_b_sha256,sha(source.slots.B));
 assert.equal(host.display_b_provenance,'HOST_SELF_REPORTED_NOT_INDEPENDENTLY_ATTESTED');
 assert.equal(host.native_ui_attested,false);
 assert.match(host.markdown_fallback_utf8,/Ho letto la ricevuta/);
 assert.match(host.markdown_fallback_utf8,/B software originale.*SOFTWARE\\_LOCAL\\_NODE\\_SUMMARY/);
 assert.throws(()=>projectHostObservedVisual({projection:{...machine},hostObservation:'forged'}),/PROJECTION_INVALID/);
 assert.throws(()=>projectHostObservedVisual({projection:machine,hostObservation:''}),/PROJECTION_INVALID/);
});

test('F4 vertical OneShell: six ordered full-width sections, no parallel A/B',()=>{
 const frame=hostMethodOnlyFrame();
 const x=projectOneShellVisual({frame,route:'HOST_METHOD_ONLY'});
 for(const spec of [VISUAL_CONTRACT,HOST_VISUAL_RENDER_PLAN]){
  assert.equal(spec.stack_axis,'VERTICAL');
  assert.equal(spec.columns,1);
  assert.equal(spec.side_by_side,false);
 }
 assert.equal(x.host_render_plan.desktop.columns,1);
 assert.equal(x.host_render_plan.desktop.A,'FULL_WIDTH_DOMINANT');
 assert.equal(x.host_render_plan.desktop.B,'FULL_WIDTH_BELOW_A');
 assert.equal(x.host_render_plan.mobile,'SIX_VERTICAL_SECTIONS_FULL_WIDTH');
 const order=['**OneShell v.1.0 — Ambiente: iKant-EDU**','**ESITO**','### Host/Local Agent','### PROVA ·','### EDGE ·','### NEXT ·'];
 const positions=order.map(label=>x.markdown_fallback_utf8.indexOf(label));
 assert.ok(positions.every(y=>y>=0));
 assert.deepEqual(positions,[...positions].sort((a,b)=>a-b));
});

test('BRAND positive: canonical user logo verified; precisely one image and title BEFORE ESITO',()=>{
 const raw=readFileSync(new URL('../assets/branding/ikant-oneshell.png',import.meta.url));
 assert.equal(validateOneShellLogoBytes(raw).status,'VERIFIED');
 assert.equal(sha(raw),ONESHELL_BRAND.logo_sha256);
 for(const type of ['HOST_METHOD_ONLY','SESSION_CHAT_LOCAL_NODE']){
  const frame=type==='HOST_METHOD_ONLY'?hostMethodOnlyFrame():
   {origin:'SESSION_CHAT_LOCAL_NODE',receipt_class:'LOCAL_SOFTWARE_SELF_RECEIPT',
     native_chat_delivery:'NOT_ATTESTED',
     slots:{ESITO:'PASS_SCOPED | LOCAL_NODE_EXECUTED',A:'iKant original',
      B:'SOFTWARE_B',PROVA:'Proof',EDGE:'Edge',NEXT:'Next'}};
  const p=projectOneShellVisual({frame,route:type,
    originalAnswer:type==='HOST_METHOD_ONLY'?null:'iKant original'});
  const md=p.markdown_fallback_utf8;
  assert.equal(p.header.title,'OneShell v.1.0 - iKant');
  assert.equal(p.header.logo_status,'VERIFIED');
  assert.equal(p.header.image_background,'LIGHT_SOLID_FOR_DARK_LOGO');
  assert.equal(p.machine_order.length,6);
  assert.ok(!p.machine_order.includes('HEADER'));
  assert.match(md,/^\*\*OneShell v\.1\.0 — Ambiente: iKant-EDU\*\* \(byte logo verificati; immagine non resa in Markdown\)/);
  assert.equal(sha(Buffer.from(p.header.logo_data_uri.split(',')[1],'base64')),ONESHELL_BRAND.logo_sha256);
  assert.doesNotMatch(md,/\(assets\/branding\/ikant-oneshell\.png\)/);
  assert.equal(p.header.native_delivery,'NOT_ATTESTED');
  assert.ok(md.indexOf('OneShell v.1.0 — Ambiente: iKant-EDU')<md.indexOf('**ESITO**'));
  assert.equal(md.split('![Logo iKant]').length-1,0);
  assert.equal(md.split('**OneShell v.1.0 — Ambiente: iKant-EDU**').length-1,1);
 }
});
test('BRAND negative: wrong or missing PNG cannot be claimed as a verified logo',()=>{
 const raw=readFileSync(new URL('../assets/branding/ikant-oneshell.png',import.meta.url));
 const fake=Buffer.from(raw);fake[fake.length-20]^=1;
 assert.equal(validateOneShellLogoBytes(fake).status,'UNVERIFIED');
 assert.equal(validateOneShellLogoBytes(Buffer.from('<svg>forged</svg>')).status,'UNVERIFIED');
 assert.equal(validateOneShellLogoBytes(null).status,'UNVERIFIED');
 assert.equal(validateOneShellLogoBytes(Buffer.alloc(65537)).status,'UNVERIFIED');
 const source={origin:'SESSION_CHAT_LOCAL_NODE',receipt_class:'LOCAL_SOFTWARE_SELF_RECEIPT',
  native_chat_delivery:'NOT_ATTESTED',slots:{ESITO:'PASS_SCOPED',A:'iKant original',
   B:'software',PROVA:'receipt',EDGE:'edge',NEXT:'next'}};
 const p=projectOneShellVisual({frame:source,route:'SESSION_CHAT_LOCAL_NODE',
    originalAnswer:'iKant original'});
 const host=projectHostObservedVisual({projection:p,hostObservation:'verified metadata'});
 assert.equal(host.header,p.header);
 assert.equal(host.original_a_sha256,sha('iKant original'));
 assert.equal(host.machine_slots.A,'iKant original');
 assert.equal(host.display_slots.A,'iKant original');
 assert.equal(host.markdown_fallback_utf8.split('![Logo iKant]').length-1,0);
 assert.equal(host.native_ui_attested,false);
});

// R2 presentation only: the machine ABI/title and native-attestation boundary remain unchanged.
test('AOSP R2 ESITO before exact A; verified bytes are not a rendered ChatGPT image',()=>{
 const answer='Risposta originale.\nSeconda riga.';
 const frame={origin:'SESSION_CHAT_LOCAL_NODE',receipt_class:'LOCAL_SOFTWARE_SELF_RECEIPT',native_chat_delivery:'NOT_ATTESTED',slots:{ESITO:'PASS_SCOPED',A:answer,B:'Observed local fixture',PROVA:'Proof',EDGE:'External review missing',NEXT:'Verify'}};
 const p=projectOneShellVisual({frame,route:'SESSION_CHAT_LOCAL_NODE',originalAnswer:answer});
 assert.ok(p.markdown_fallback_utf8.indexOf('**ESITO**')<p.markdown_fallback_utf8.indexOf(answer));
 assert.equal(p.slots.A,answer);assert.equal(p.original_a_sha256,sha(answer));
 assert.match(p.markdown_fallback_utf8,/byte logo verificati; immagine non resa in Markdown/);
 assert.equal(p.header.native_delivery,'NOT_ATTESTED');assert.equal(p.native_ui_attested,false);assert.equal(p.host_delivery_attested,false);
 assert.equal(p.header.title,'OneShell v.1.0 - iKant');
});
