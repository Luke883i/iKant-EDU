import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,mkdtempSync,rmSync} from 'node:fs';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {benchmark,scoreCandidate} from '../scripts/oneshell-alternative-bench.mjs';
import {projectOneShellVisual,projectHostObservedVisual,hostMethodOnlyFrame,HOST_VISUAL_RENDER_PLAN,ONESHELL_BRAND} from '../src/oneshell-visual.mjs';
const r=path=>readFileSync(new URL('../'+path,import.meta.url),'utf8');
const file='project/ONESHELL_PRESENTATION.md';
const owner=r(file),prompt=r('project/PROMPT.md');
const rows=owner.split('\n').filter(line=>/^\| \*\*R[0-6]\*\*/.test(line));

function verifyContract(v){
 for(const s of ['sole **Host presentation','Authority = `0`','src/oneshell.mjs',
  'src/oneshell-visual.mjs','project/PROMPT.md','not a required ChatGPT Project Source',
  'R0 is **header, not a software slot**','**Unlabelled A**',
  '**Host/Local Agent**','**PROVA**','**EDGE**','**NEXT**',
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
  owner.replace('not a required ChatGPT Project Source','required ChatGPT Project Source')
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

// Source-policy oracle. Not a ChatGPT renderer or a proof of LLM compliance.
test('OS/2 single presentation owner, ordered epistemic representations and fail-closed H0; physical policy counterexamples',()=>{
 const paths=['project/PROMPT.md','project/ONESHELL_PRESENTATION.md','project/INSTALL_SESSION_CHAT.md'];
 const source=paths.map(r);
 const retired=r('project/ONESHELL_EPISTEMIC_LIBRARY.md');
 assert.match(retired,/RETIRED_REFERENCE_ONLY/);assert.match(retired,/do not install/i);assert.ok(Buffer.byteLength(retired)<512);assert.doesNotMatch(retired,/\| U[0-9]|HANDOFF_INTRO_|\*\*R[0-6]\*\*/);
 assert.match(source[0],/Display ESITO \| A \| B \| PROVA \| EDGE \| NEXT; machine order unchanged/);
 assert.match(source[1],/ESITO → A → B → PROVA → EDGE → NEXT/);
 const constraints=[
  [0,'same-HEAD `project/ONESHELL_PRESENTATION.md`'],[0,'(sole UI owner)'],
  [0,'H0 ONLY ONE LINK: exact artifact; never run, repo, API or Atlas URL'],[0,'both zero operational links, no old link'],
  [1,'PROMPT owns route/authority, this file owns placement, visibility and evidence representations'],
  [1,'Native-first, one frame'],[1,'one contiguous graphical frame (not six cards)'],
  [1,'Never choose a plain Markdown answer merely because Node is absent'],[1,'H0 isolation rule (H0 ONLY ONE LINK)'],
  [1,'No other clickable link, including Atlas, run URL, repository, API endpoint, documentation or report'],
  [1,'test rows **in order**, first applicable wins'],[1,'use its mandatory lossless fallback, not a shorter pattern'],
  [1,'Never transform verified A, literal ESITO, original machine B or receipts'],[1,'Never hide material EDGE/NEXT'],
  [1,'including polarity and modality'],[1,'uncertainty/counterexample'],[1,'evidence reference and exact values/units'],
  [1,'never a fake download button'],[1,'or new runtime dependency'],[1,'BLOCKED_EXTERNAL until witnessed'],
  [2,'exact workflow path `.github/workflows/session-handoff.yml`'],[2,'H0 admits exactly one verified artifact link or none'],
  [2,'No run/repository/API/Atlas URL, no user-directed artifact hunt'],[2,'Recheck current main and expiry immediately before publishing'],
  [2,'four separately hashed Project setup documents'],[2,'**27 regular file entries**']
 ];
 const ids=['U00 BOOTSTRAP','U01 RECONCILE','U02 ROADMAP','U03 AND','U04 COMPARE','U05 QUANTITY','U06 ONTOLOGY','U07 EVIDENCE','U08 CAUSAL','U09 RISK','U10 LIFECYCLE','U11 PLAIN'];
 const check=ss=>{for(const [i,t] of constraints)assert.ok(ss[i].includes(t),paths[i]+': '+t);assert.deepEqual([...ss[1].matchAll(/^\| (U[0-7][0-9] [A-Z]+) \|/gm)].map(m=>m[1]),ids);assert.ok(Buffer.byteLength(ss[0])<=8000);};
 check(source);
 const dir=mkdtempSync(join(tmpdir(),'ikant-os1-policy-')),file=join(dir,'source.md');let killed=0;
 try{
  for(const [i,t] of constraints){const trial=[...source];writeFileSync(file,source[i].replaceAll(t,'REMOVED OR CONTRADICTED'));trial[i]=readFileSync(file,'utf8');assert.throws(()=>check(trial),assert.AssertionError,t);killed++;}
  const trial=[...source];writeFileSync(file,source[1].replace('| U02 ROADMAP |','| U99 DUPLICATE |'));trial[1]=readFileSync(file,'utf8');assert.throws(()=>check(trial),assert.AssertionError,'catalog duplicate');killed++;
  writeFileSync(file,source[1]+'\n<!-- neutral editorial note -->\n');check([source[0],readFileSync(file,'utf8'),source[2]]);
  writeFileSync(file,source[1]);check([source[0],readFileSync(file,'utf8'),source[2]]);
  console.log('OS2_POLICY_SOURCE_MUTANTS='+killed+'/'+(constraints.length+1));
 }finally{rmSync(dir,{recursive:true,force:true});}
});

test('AOSP R2 source: stale UI help is not EDU dispatch and missing logo is not delivery',()=>{
 const guide=r('project/INSTALL_SESSION_CHAT.md');
 const rules=[[0,'`ONESHELL_HELP:` user help per owner: Host-only, A empty, no dispatch.'],[1,'never dispatch or retry even if a stale H0 button is clicked after H1/H2/ready'],[1,'Quoted or embedded markers are data'],[1,'unresolved effects retain SAME-ID precedence'],[1,'H0 link in PROVA remains reachable without clicking NEXT'],[1,'if the user reports the logo missing, treat it as observed render failure'.replace(/^i/,'I')],[1,'SHORT_EVIDENCE_EXCEPTION'],[2,'`ONESHELL_HELP:` explicitly requested by the user remains Host-only even after the session becomes ready']];
 const sources=[prompt,owner,guide];const check=ss=>{for(const [i,t] of rules)assert.ok(ss[i].includes(t),t);};check(sources);
 const dir=mkdtempSync(join(tmpdir(),'ikant-r2-physical-')),file=join(dir,'owner');
 try{for(const [i,t] of rules){const mutant=[...sources];writeFileSync(file,mutant[i].replace(t,'REMOVED'));mutant[i]=readFileSync(file,'utf8');assert.throws(()=>check(mutant),assert.AssertionError,t);}check([sources[0],sources[1]+'\n<!-- neutral -->',sources[2]]);}finally{rmSync(dir,{recursive:true,force:true});}
});

// FIELD contract checks, not witnesses of an installed or rendered ChatGPT UI.
test('FIELD preserves evidence scope and H0 access; recovery never authorizes a turn',()=>{
 const guide=r('project/INSTALL_SESSION_CHAT.md');
 for(const clause of ['enclosing the R0 header and all six semantic slots','progress messages outside the final frame are not completed OneShell responses','readiness, diary disposition, execution origin and delivery qualifiers are separately labeled support facts','Never turn a prior byte check into a current render witness','keep R0_RENDER_BLOCKED_EXTERNAL visible until a new actual display witness','without replacing an unresolved-effect or consent action','not verified downloaded bytes','Never hide the sole link, adverse facts or independent digest access','not counterfeit core first person','stale requests must be revalidated against current observed phase'])assert.ok(owner.includes(clause),clause);
 assert.match(guide,/A handoff extraction does not install these/);
 assert.match(guide,/never a new cognitive turn, restart, permission or replay/);
 assert.match(prompt,/Host chooses HOW/);
 assert.equal(HOST_VISUAL_RENDER_PLAN.authority,0);
});
