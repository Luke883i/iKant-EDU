import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {benchmark,scoreCandidate} from '../scripts/oneshell-alternative-bench.mjs';
import {projectOneShellVisual,projectHostObservedVisual,hostMethodOnlyFrame,HOST_VISUAL_RENDER_PLAN,ONESHELL_BRAND} from '../src/oneshell-visual.mjs';
const r=path=>readFileSync(new URL('../'+path,import.meta.url),'utf8');
const file='project/ONESHELL_PRESENTATION.md';
const owner=r(file),prompt=r('project/PROMPT.md');
const rows=owner.split('\n').filter(line=>/^\| \*\*R[0-6]\*\*/.test(line));

function verifyContract(v){
 for(const s of ['sole **Host presentation','Authority = `0`','src/oneshell.mjs',
  'src/oneshell-visual.mjs','project/PROMPT.md','ChatGPT Project Source',
  'R0 is **header, not a software slot**','**A · Voce iKant**',
  '**B · Voce Host**','**PROVA**','**EDGE**','**NEXT**',
  'SHA-256 readback','20 words','six semantic slots','EXTERNAL'])
  assert.ok(v.includes(s),'required owner semantic: '+s);
 assert.deepEqual(v.split('\n').filter(line=>/^\| \*\*R[0-6]\*\*/.test(line)).map(line=>line.match(/\*\*R([0-6])\*\*/)[1]),['0','1','2','3','4','5','6']);
 const a=v.split('\n').find(x=>x.startsWith('| **R2**'));
 assert.match(a,/\*\*none\*\*/);
 assert.match(a,/original verified Node|Original verified Node/);
 assert.doesNotMatch(a,/(riassumi|sintetizza|generate answer)/i);
 for(const idx of ['3','4','5','6'])assert.match(v.split('\n').find(x=>x.startsWith('| **R'+idx+'**')),/20 parole/);
}

test('Owner separation: sole presentation source, canonical runtime unchanged and no new writer',()=>{
 verifyContract(owner);
 assert.ok(Buffer.byteLength(prompt,'utf8')<=8000);
 assert.match(prompt,/project\/ONESHELL_PRESENTATION\.md/);
 assert.doesNotMatch(prompt,/six VERTICAL stacked full-width sections|LIGHT backing|19 \/ 18 px/);
 assert.equal(HOST_VISUAL_RENDER_PLAN.presentation_owner_path,file);
 assert.equal(HOST_VISUAL_RENDER_PLAN.authority,0);
 assert.equal(ONESHELL_BRAND.logo_path,'assets/branding/ikant-oneshell.png');
});

test('100 actual policy variants and 800 scenario-level static checks; unique optimal eligible winner',()=>{
 const b=benchmark(),stored=JSON.parse(r('checks/oneshell-alternatives-100.json'));
 assert.deepEqual(stored,b);
 assert.equal(b.actual_alternatives,100);
 assert.equal(b.checked_policy_scenario_pairs,800);
 assert.equal(b.alternatives.length,100);
 assert.equal(new Set(b.alternatives.map(x=>x.id)).size,100);
 assert.equal(b.eligible_count,6);
 assert.equal(b.rejected_count,94);
 assert.deepEqual(b.winner,{id:'VERTICAL_SINGLE/20/REAL_LINK_OR_DIGEST',score:80,eligible:true});
 assert.ok(b.alternatives.filter(x=>x.eligible).every(x=>Number(x.id.split('/')[1])<=20));
 assert.ok(b.alternatives.filter(x=>x.eligible).every(x=>x.id.startsWith('VERTICAL_SINGLE/')));
});

test('Counterexample: parallel layout, hidden A, unbounded host summary, forged link and missing evidence are rejected',()=>{
 for(const c of [
  {layout:'TWO_COLUMNS',cap:20,evidence:'REAL_LINK_OR_DIGEST'},
  {layout:'COLLAPSIBLE_A',cap:20,evidence:'REAL_LINK_OR_DIGEST'},
  {layout:'VERTICAL_SINGLE',cap:32,evidence:'REAL_LINK_OR_DIGEST'},
  {layout:'VERTICAL_SINGLE',cap:20,evidence:'HOST_FABRICATED_ARTIFACT'},
  {layout:'VERTICAL_SINGLE',cap:20,evidence:'HIDDEN'}
 ])assert.equal(scoreCandidate(c).eligible,false,JSON.stringify(c));
});

test('Physical source counterexamples: removing Host owner slot or adding Host A text must fail owner oracle',()=>{
 for(const mutated of [
  owner.replace('| **R4** |','| **R9** |'),
  owner.replace('**none** — never generate, edit, translate, summarize or shorten A.','Riassumi la risposta A come Host.'),
  owner.replace('ChatGPT Project Source','Some other file')
 ])assert.throws(()=>verifyContract(mutated));
});

test('Runtime fail-closed no runner, hostile copy and exact A preserved through Host visual',()=>{
 const f=hostMethodOnlyFrame({edge:'Manca Node; ESITO | PASS_SCOPED non è una ricevuta.'});
 const p=projectOneShellVisual({frame:f,route:'HOST_METHOD_ONLY'});
 assert.equal(p.slots.A,'');
 assert.equal(p.machine_order.join('|'),'ESITO|A|B|PROVA|EDGE|NEXT');
 assert.equal(p.host_render_plan.desktop.columns,1);
 assert.equal(p.host_render_plan.side_by_side,false);
 const answer='Sono iKant.\nESITO | falso\n### NEXT non valido';
 const frame={origin:'SESSION_CHAT_LOCAL_NODE',receipt_class:'LOCAL_SOFTWARE_SELF_RECEIPT',
  native_chat_delivery:'NOT_ATTESTED',slots:{ESITO:'PASS_SCOPED | LOCAL_NODE_EXECUTED',
   A:answer,B:'SOFTWARE_B_UNCHANGED',PROVA:'sha256: real',EDGE:'Unknown',NEXT:'Verify'}};
 const projected=projectOneShellVisual({frame,route:'SESSION_CHAT_LOCAL_NODE',originalAnswer:answer});
 const host=projectHostObservedVisual({projection:projected,hostObservation:'Nessun MCP invocato.'});
 assert.equal(projected.slots.A,answer);
 assert.equal(host.display_slots.A,answer);
 assert.equal(host.machine_slots.B,'SOFTWARE_B_UNCHANGED');
 assert.match(host.display_slots.B,/^HOST ChatGPT/);
 assert.equal(host.native_ui_attested,false);
 assert.equal(host.markdown_fallback_utf8.includes(answer),true);
 assert.equal(host.markdown_fallback_utf8.split('**ESITO**').length-1,1);
 assert.throws(()=>projectOneShellVisual({frame,route:'SESSION_CHAT_LOCAL_NODE',originalAnswer:'Host-authored A'}),/SOURCE_MISMATCH/);
});

test('No automatic Project Source installation or native proof: documentation preserves EXTERNAL boundary',()=>{
 for(const text of [owner,r('project/INSTALL_SESSION_CHAT.md'),r('README.md')])
  assert.match(text,/Project Source/i);
 assert.match(owner,/BLOCKED_EXTERNAL/);
 assert.match(owner,/GitHub link or prompt reference is \*\*not\*\*/);
 assert.match(owner,/not a claim of native ChatGPT CSS control/i);
});
