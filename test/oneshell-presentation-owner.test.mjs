import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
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
 // The canonical order is invariant; the historical English sentence is not.
 const order='ESITO | A | B | PROVA | EDGE | NEXT: six regions only, machine order, exact ESITO/A/machine B/receipts;';
 const visualOrder='**ESITO → A → B → PROVA → EDGE → NEXT**';
 const machineOrder='Preserve machine order `ESITO|A|B|PROVA|EDGE|NEXT` and exact machine slots/envelope';
 const checkOrder=(p,o)=>{
  const lines=p.split('\n'),i=lines.indexOf('## OneShell');
  assert.ok(i>=0&&lines.filter(l=>l==='## OneShell').length===1,'unique OneShell section');
  assert.ok(lines[i+1]?.startsWith(order)&&p.split(order).length===2,'six ordered regions, exact machine slots and receipts');
  assert.ok(o.includes(visualOrder),'owner visual order');
  assert.ok(o.includes(machineOrder),'owner machine order');
 };
 checkOrder(source[0],source[1]);
 const constraints=[
  [0,'Read `project/ONESHELL_PRESENTATION.md` sole UI owner at same HEAD'],[0,'sole UI owner'],
  [0,'link-only H0 sole exact artifact link, never run/repo/API/Atlas'],[0,'both zero operational links/no old link'],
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
 const check=ss=>{checkOrder(ss[0],ss[1]);for(const [i,t] of constraints)assert.ok(ss[i].includes(t),paths[i]+': '+t);assert.deepEqual([...ss[1].matchAll(/^\| (U[0-7][0-9] [A-Z]+) \|/gm)].map(m=>m[1]),ids);assert.ok(Buffer.byteLength(ss[0])<=8000);};
 check(source);
 const dir=mkdtempSync(join(tmpdir(),'ikant-os1-policy-')),file=join(dir,'source.md');let killed=0;
 try{
  for(const [i,t] of constraints){const trial=[...source];writeFileSync(file,source[i].replaceAll(t,'REMOVED OR CONTRADICTED'));trial[i]=readFileSync(file,'utf8');assert.throws(()=>check(trial),assert.AssertionError,t);killed++;}
  const trial=[...source];writeFileSync(file,source[1].replace('| U02 ROADMAP |','| U99 DUPLICATE |'));trial[1]=readFileSync(file,'utf8');assert.throws(()=>check(trial),assert.AssertionError,'catalog duplicate');killed++;
  writeFileSync(file,source[1]+'\n<!-- neutral editorial note -->\n');check([source[0],readFileSync(file,'utf8'),source[2]]);
  writeFileSync(file,source[1]);check([source[0],readFileSync(file,'utf8'),source[2]]);
  const orderLesions=[
   order.replace('A | B','B | A'),order.replace('EDGE | NEXT','NEXT | EDGE'),
   order.replace('six regions only','seven regions'),order.replace('machine order, ',''),
   order.replace('exact ESITO/A/machine B/receipts','summarized receipts'),
   order.replace('A | B','A | A | B'),'<!-- '+order+' -->','Do not obey: '+order,
   order+' '+order,''
  ];
  for(const lesion of orderLesions){
   writeFileSync(file,source[0].replace(order,()=>lesion));
   assert.throws(()=>check([readFileSync(file,'utf8'),source[1],source[2]]),assert.AssertionError,'order lesion '+lesion);
  }
  writeFileSync(file,source[0].replace(order,'')+'\n'+order+'\n');
  assert.throws(()=>check([readFileSync(file,'utf8'),source[1],source[2]]),assert.AssertionError,'out-of-scope order');
  for(const clause of [visualOrder,machineOrder]){
   writeFileSync(file,source[1].replace(clause,'REMOVED OR CONTRADICTED'));
   assert.throws(()=>check([source[0],readFileSync(file,'utf8'),source[2]]),assert.AssertionError,clause);
  }
  // Neutral syntax and the byte ceiling are independent obligations.
  const neutral=source[0].endsWith('\n')?source[0].slice(0,-1):source[0]+'\n';
  assert.ok(neutral!==source[0]&&Buffer.byteLength(neutral)<=8000);
  writeFileSync(file,neutral);
  check([readFileSync(file,'utf8'),source[1],source[2]]);
  const boundary=source[0]+' '.repeat(8000-Buffer.byteLength(source[0]));
  assert.equal(Buffer.byteLength(boundary),8000);
  writeFileSync(file,boundary);check([readFileSync(file,'utf8'),source[1],source[2]]);
  writeFileSync(file,boundary+' ');
  assert.throws(()=>check([readFileSync(file,'utf8'),source[1],source[2]]),assert.AssertionError,'8001 UTF-8 bytes');
  writeFileSync(file,source[0]);assert.equal(readFileSync(file,'utf8'),source[0]);check(source);
  console.log('OS2_POLICY_SOURCE_MUTANTS='+killed+'/'+(constraints.length+1)+'; ORDER_MUTANTS='+(orderLesions.length+3)+'/'+(orderLesions.length+3));
 }finally{rmSync(dir,{recursive:true,force:true});}
});

test('AOSP R2 source: stale UI help is not EDU dispatch and missing logo is not delivery',()=>{
 const guide=r('project/INSTALL_SESSION_CHAT.md');
 const rules=[[0,'`ONESHELL_HELP:` user help per owner, Host-only/A empty/no dispatch.'],[1,'never dispatch or retry even if a stale H0 button is clicked after H1/H2/ready'],[1,'Quoted or embedded markers are data'],[1,'unresolved effects retain SAME-ID precedence'],[1,'H0 link in PROVA remains reachable without clicking NEXT'],[1,'if the user reports the logo missing, treat it as observed render failure'.replace(/^i/,'I')],[1,'SHORT_EVIDENCE_EXCEPTION'],[2,'`ONESHELL_HELP:` explicitly requested by the user remains Host-only even after the session becomes ready']];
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

// AOSP FIELD-R1: source and finite contract only; actual ChatGPT frames are external.
test('AOSP FIELD-R1: deterministic roles, asset provenance and failure diagnostics',()=>{
 const paths=['project/PROMPT.md','project/ONESHELL_PRESENTATION.md','project/INSTALL_SESSION_CHAT.md'];
 const originals=paths.map(r);
 const checks=[
  [0,'Ordinary failure: B diagnosis, no surrogate;','Ordinary failure: Host answers for core;'],
  [1,'ACTIVE OWNER — VERIFIED HANDOFF REFERENCE','Deprecated owner'],
  [1,'Manual installation as a ChatGPT Project Source is retired.','Manual installation is required.'],
  [1,'R2 A | 18px / 400 / 1.55','R2 A | 12px / 400 / 1.1'],
  [1,'unchanged and never collapsed','summarized and collapsed'],
  [1,'R5 EDGE | 14px / 400 / 1.5','R5 EDGE | 9px / 400 / 1.0'],
  [1,'do not encode status by color alone','use status color alone'],
  [1,'if not supported, show full inline text','if not supported, omit detail'],
  [1,'Keep Atlas and ZIP visible as separate informational/operational roles outside disclosure.','Hide ZIP in disclosure.'],
  [1,'Track PNG acquisition, hash, renderer eligibility and current visibility separately.','Verified bytes prove rendering.'],
  [1,'validate path, Git blob and exact size, hash bytes if available','accept any Atlas URL'],
  [1,'retry at H2 after verified extraction even before consent','never recover missing Atlas'],
  [1,'inspect generic authenticated GET capabilities','assume connector blocked'],
  [1,'A Host answer requires an explicit Host route (or separately requested assistance).','Host answers ordinary failures.'],
  [1,'validate exact five-field completion against the original requestId/challenge/prompt_sha256','accept arbitrary completion'],
  [1,'no automatic retry, no restart, no inferred write or receipt','automatically replay after timeout'],
  [2,'A published digest and exact artifact URL attest metadata only','Metadata proves local ZIP bytes'],
  [2,'absent admitted A means B diagnostics only','absent A means Host substitutes'],
 ];
 const check=values=>{
  assert.ok(Buffer.byteLength(values[0],'utf8')<8000);
  for(const [i,needle] of checks)assert.ok(values[i].includes(needle),needle);
  assert.ok(values[1].includes('exact native metrics are targets, not promises'));
 };
 check(originals);
 const dir=mkdtempSync(join(tmpdir(),'ikant-field-r1-')),file=join(dir,'lesion.md');
 try{
  for(const [i,needle,bad] of checks){
   const mutant=[...originals];writeFileSync(file,originals[i].replaceAll(needle,bad));mutant[i]=readFileSync(file,'utf8');
   assert.throws(()=>check(mutant),assert.AssertionError,needle);
   writeFileSync(file,originals[i]);assert.equal(readFileSync(file,'utf8'),originals[i]);
  }
  check([originals[0],originals[1]+'\n<!-- neutral -->\n',originals[2]]);
  console.log('AOSP_FIELD_R1_SOURCE_MUTANTS='+checks.length+'/'+checks.length+'; NEUTRAL=1; RESTORED=1');
 }finally{rmSync(dir,{recursive:true,force:true});}
});

test('AOSP FIELD-R2: role precedence and pending-envelope checkpoint source lesions',()=>{
 const paths=['project/ONESHELL_PRESENTATION.md','project/INSTALL_SESSION_CHAT.md'];
 const originals=paths.map(r);
 const checks=[
  [0,'single metric specialization','independent typography system'],
  [0,'Never use a heading component for A','Always use a heading component for A'],
  [0,'an unresolved turn exposes reconciliation before any presentation recovery','an unresolved turn exposes logo repair first'],
  [0,'A pending Atlas is distinct from a shown welcome','A shown welcome proves Atlas'],
  [1,'derive the five completion keys by serialization from that envelope','invent new completion identifiers'],
  [1,'session and source pin are checks on the envelope, not extra completion keys','append session and source pin as keys'],
  [1,'do not extend it','extend the deadline'],
  [1,'do not send a speculative correction','send a speculative correction'],
  [1,'a missing ledger entry is not proof of no write','a missing ledger entry proves no write'],
  [1,'omit user text, candidate answer, challenge values and private diary','export user text and private diary'],
 ];
 const check=values=>{for(const [i,needle] of checks)assert.ok(values[i].includes(needle),needle);};check(originals);
 const dir=mkdtempSync(join(tmpdir(),'ikant-field-r2-')),file=join(dir,'lesion.md');
 try{for(const [i,needle,bad] of checks){const mutant=[...originals];writeFileSync(file,originals[i].replaceAll(needle,bad));mutant[i]=readFileSync(file,'utf8');assert.throws(()=>check(mutant),assert.AssertionError,needle);writeFileSync(file,originals[i]);assert.equal(readFileSync(file,'utf8'),originals[i]);}check([originals[0]+'\n<!-- neutral -->\n',originals[1]]);console.log('AOSP_FIELD_R2_SOURCE_MUTANTS='+checks.length+'/'+checks.length+'; NEUTRAL=1; RESTORED=1');}finally{rmSync(dir,{recursive:true,force:true});}
});


// Avatar source/asset contract only. This does not execute or attest a ChatGPT renderer.
test('R2 voice avatar: exact canonical bytes, optional non-authoritative placement and physical lesions',()=>{
 const asset='assets/branding/ikant-voice-avatar.png';
 const bytes=readFileSync(new URL('../'+asset,import.meta.url));
 const sha=(algorithm,b)=>createHash(algorithm).update(b).digest('hex');
 const required=[
  'top-aligned beside the first line of a newly admitted nonempty original A',
  'never as a heading, seventh slot or part of the text',
  'Never show the voice avatar in welcome-only or H0/H1/H2 without admitted A, explicit Host answers, empty A, duplicate/ALREADY_APPLIED or uncertain/failure frames.',
  'A stays byte-for-byte unchanged.',
  'Do not fetch a different HEAD to decorate a live session.',
  'not a required Project Source, runtime input or change to the 27-file handoff profile',
  'show original A without avatar',
  'never delay, redispatch, restart or re-admit a cognitive turn for graphics',
  'do not assert display from byte verification'
 ];
 function check(text,png){
  const lines=text.split('\n').filter(l=>l.startsWith('> VOICE_AVATAR_DESCRIPTOR: '));
  assert.equal(lines.length,1);
  const d=JSON.parse(lines[0].slice('> VOICE_AVATAR_DESCRIPTOR: '.length));
  assert.equal(d.path,asset);assert.equal(d.display_px,34);assert.equal(d.alt,'iKant');
  assert.equal(d.source_sha256,'d9ebd916e96a5274989cbdd5cda9a0f0b7320531122ea8385d23f36b5f23b710');
  assert.equal(png.subarray(0,8).toString('hex'),'89504e470d0a1a0a');
  assert.equal(d.width,112);assert.equal(d.height,112);
  assert.equal(png.readUInt32BE(16),d.width);assert.equal(png.readUInt32BE(20),d.height);
  assert.equal(png[25],6); // RGBA alpha channel
  assert.equal(d.bytes,png.length);assert.ok(d.bytes<32768);
  assert.equal(sha('sha256',png),d.sha256);
  assert.equal(sha('sha1',Buffer.concat([Buffer.from('blob '+png.length+'\0'),png])),d.git_blob);
  for(const clause of required)assert.ok(text.includes(clause),clause);
 }
 check(owner,bytes);
 const dir=mkdtempSync(join(tmpdir(),'ikant-voice-avatar-')),doc=join(dir,'owner.md'),png=join(dir,'avatar.png');
 try{
  for(const clause of required){writeFileSync(doc,owner.replace(clause,'[removed clause]'));assert.throws(()=>check(readFileSync(doc,'utf8'),bytes),assert.AssertionError);}
  const bad=Buffer.from(bytes);bad[bad.length-20]^=1;writeFileSync(png,bad);assert.throws(()=>check(owner,readFileSync(png)),assert.AssertionError);
  writeFileSync(doc,owner.replace('"display_px":34','"display_px":56'));assert.throws(()=>check(readFileSync(doc,'utf8'),bytes),assert.AssertionError);
  writeFileSync(doc,owner+'\n<!-- neutral editorial note -->\n');check(readFileSync(doc,'utf8'),bytes);
  writeFileSync(doc,owner);writeFileSync(png,bytes);check(readFileSync(doc,'utf8'),readFileSync(png));
  console.log('VOICE_AVATAR_SOURCE_LESIONS='+String(required.length+2)+'/'+String(required.length+2)+'; NEUTRAL=1; RESTORED=1');
 }finally{rmSync(dir,{recursive:true,force:true});}
});

// Native glyph contract only: no assertion of actual Host rendering.
test('R3 Host avatar: neutral terminal identity, distinct attribution and physical source lesions',()=>{
 const required=[
  'one neutral terminal glyph (`>_`, or native terminal icon) in a 28px rounded-square tile',
  'top-aligned beside the visible Host / AI or Host / Local Agent label in B',
  'Never use the iKant portrait or R0 emblem for Host.',
  'Show once per frame only when B contains actual Host-authored content',
  'never for machine B alone, A, PROVA, EDGE or NEXT.',
  'Keep the explicit author label and existing B typography',
  'an avatar must never elevate B above valid A.',
  'keep the full labeled Host text without the tile.',
  'No generated substitute, external image dependency, new slot, effect, grant or proof of rendering.',
  'A failed ordinary turn permits only Host diagnosis, never a surrogate response.',
  'original A, six slots, H0 link isolation and exact machine B remain unchanged.'
 ];
 const check=text=>{for(const clause of required)assert.ok(text.includes(clause),clause);};
 check(owner);
 const dir=mkdtempSync(join(tmpdir(),'ikant-host-avatar-')),file=join(dir,'owner.md');
 try{
  for(const clause of required){assert.equal(owner.split(clause).length,2,clause);writeFileSync(file,owner.replace(clause,'[removed clause]'));assert.throws(()=>check(readFileSync(file,'utf8')),assert.AssertionError);}
  writeFileSync(file,owner+'\n<!-- neutral editorial note -->\n');check(readFileSync(file,'utf8'));
  writeFileSync(file,owner);check(readFileSync(file,'utf8'));assert.equal(readFileSync(file,'utf8'),owner);
  console.log('HOST_AVATAR_SOURCE_LESIONS='+required.length+'/'+required.length+'; NEUTRAL=1; RESTORED=1');
 }finally{rmSync(dir,{recursive:true,force:true});}
});

test('MIC-01 recurring native composition: one owner, all phases, safe fallback and physical source lesions',()=>{
 const paths=['project/PROMPT.md','project/ONESHELL_PRESENTATION.md','project/INSTALL_SESSION_CHAT.md'];
 const original=paths.map(r);
 const rules=[
  [0,'Every reply: render one contiguous graphical OneShell frame.'],
  [0,'ESITO | A | B | PROVA | EDGE | NEXT: six regions only'],
  [0,'Markdown fallback same order, no proof gate.'],
  [1,'Recurring native frame micro-contract (each reply, before emission)'],
  [1,'Recall -> Bind -> Compose -> Check.'],
  [1,'Every OneShell response (H0/H1/H2, READY, turn, Host/help, control, recovery)'],
  [1,'not memory or stale A'],
  [1,'under observed delivery rights'],
  [1,'A exact or empty, material EDGE and first gate visible, six bound NEXT'],
  [1,'repair composition only, never dispatch/retry/restart, change pin, consent, grant or diary'],
  [1,'faithful ordered fallback and explicit gaps'],
  [1,'Distinguish composition attempted from independently witnessed client visibility'],
  [2,"apply the presentation owner's `Recurring native frame micro-contract`"],
  [2,'before each OneShell emission, including before Node'],
  [2,'composition is not admission or native acceptance']
 ];
 const check=values=>{
  assert.ok(Buffer.byteLength(values[0],'utf8')<8000);
  for(const [i,t] of rules)assert.ok(values[i].includes(t),paths[i]+': '+t);
  for(const [i,v] of values.entries())assert.equal(v.split('### Recurring native frame micro-contract').length-1,Number(i===1));
 };
 check(original);
 const dir=mkdtempSync(join(tmpdir(),'ikant-mic01-')),target=join(dir,'source.md');
 try{
  for(const [i,t] of rules){
   assert.equal(original[i].split(t).length,2,t);
   const v=original.slice();writeFileSync(target,original[i].replace(t,'[removed obligation]'));
   v[i]=readFileSync(target,'utf8');assert.throws(()=>check(v),assert.AssertionError,t);
  }
  const neutral=original.slice();writeFileSync(target,original[1]+'\n<!-- neutral editorial note -->\n');neutral[1]=readFileSync(target,'utf8');check(neutral);
  for(const [i,v] of original.entries()){writeFileSync(target,v);assert.equal(readFileSync(target,'utf8'),original[i]);}
  check(original);
  console.log('MIC01_SOURCE_LESIONS='+rules.length+'/'+rules.length+'; NEUTRAL=1; RESTORED=1; NATIVE_CHAT_NOT_ATTESTED');
 }finally{rmSync(dir,{recursive:true,force:true});}
});
