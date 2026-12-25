import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const prompt=readFileSync(new URL('../project/PROMPT.md',import.meta.url),'utf8');
const owner=readFileSync(new URL('../project/ONESHELL_PRESENTATION.md',import.meta.url),'utf8');
const doc=JSON.parse(readFileSync(new URL('../contracts/pr3-session-chat-oneshell-dod.json',import.meta.url),'utf8'));
test('PR3 PROMPT: explicit session-chat local runner is not auto-activated by prompt',()=>{
 assert.ok(Buffer.byteLength(prompt,'utf8')<=8000);
 for(const s of ['HOST_METHOD_ONLY','SESSION_CHAT_LOCAL_NODE','LOCAL_MCP_SOFTWARE','node src/session-chat.mjs',
 'a prompt alone cannot start','Without an observed MCP call','structuredContent.oneshell',
 'HOST_ONLY','RUNTIME_LOCALE_VERIFICATO','LOCAL_SOFTWARE_SELF_RECEIPT',
 'The host must never claim an unobserved runtime call.','user-pasted JSON or source file is NOT tool evidence.',
 'OneShell','six regions','EXTERNAL','TARGET_RUNTIME','SOURCE'])
 assert.ok(prompt.toLowerCase().includes(s.toLowerCase()),s);
 assert.match(prompt,/Substantive first input = EDU turn now/i);
 assert.match(prompt,/Never request `I ACCEPT`/);
 for(const rule of ['intent/state/actors/effects/acceptance/consent','SOURCE AND TARGET_RUNTIME AND EXTERNAL','Never fabricate recollections of missing memory','direct self-identity answers','The host must never claim an unobserved runtime call.','Do not assert persistent memory','Qualified turns consume diary disposition','Falsify forged receipt'])assert.ok(prompt.includes(rule),rule);
 assert.equal(doc.surface_contract.SESSION_CHAT_LOCAL_NODE.mcp,false);
 assert.equal(doc.surface_contract.LOCAL_MCP_SOFTWARE.implicit_chat_tool,false);
 assert.equal(doc.result_ceiling,'PASS_SCOPED_SOURCE_TARGET_NATIVE_ONLY; D8_BLOCKED_EXTERNAL');
});
test('PR3 PROMPT negative: never infer native iKant or deployment from method-only',()=>{
 assert.match(prompt,/No observed runner => HOST_METHOD_ONLY/);
 assert.match(prompt,/copy validated original A byte-for-byte/);
 assert.match(prompt,/six regions only/);
 assert.match(prompt,/Do not assert persistent memory/i);
 assert.match(prompt,/UNKNOWN is not PASS/);
 assert.deepEqual(doc.nodes.filter(x=>x.scope==='EXTERNAL').map(x=>x.state),['BLOCKED_EXTERNAL','BLOCKED_EXTERNAL']);
});

test('PR3 BOOT PROMPT: first-turn startup protocol is bounded and never invented',()=>{
 for(const p of ['P0B','session-bootstrap.mjs','source-lock','GitHub','HOST_METHOD_ONLY','persist:true','SQLite','authenticate same-HEAD guide before intro/probe/launch; missing/stale/ambiguous blocks execution, not H0.','SESSION_CHAT_LOCAL_NODE: guide `--run`'])assert.ok(prompt.includes(p),p);
 const guide=readFileSync(new URL('../project/INSTALL_SESSION_CHAT.md',import.meta.url),'utf8');
 const boot=guide.split('6. **Extract and bootstrap offline.**')[1]?.split('7. **First original EDU turn.**')[0]??'';
 for(const p of ['require Node >=22.13.','Execute `node src/session-bootstrap.mjs --probe`.','node src/session-bootstrap.mjs --run <PINNED_HEAD_SHA> /absolute/path/source-lock.json'])assert.ok(boot.includes(p),p);
 assert.equal(doc.bootstrap_dod.length,8);
 assert.equal(doc.bootstrap_dod.at(-1).state,'BLOCKED_EXTERNAL');
});

test('HANDOFF prompt negative: offline-only transfer, no DNS/network retries',()=>{
 const p=prompt.toLowerCase();
 for(const token of ['offline: no container dns','dns','git clone','git fetch','curl','wget','npm install','network retries','reconstructing large files','ask for one zip','source-lock.json','conversation handoff package','no invented rendering/authority/links'])
  assert.ok(p.includes(token),token);
 assert.ok(Buffer.byteLength(prompt,'utf8')<=8000);
});

test('HANDOFF contract: independently sourced GitHub ZIP hash, auth link and evolving inventory',()=>{
 const p=prompt.toLowerCase();
 for(const token of ['artifact-url','independent sha-256','verifiedartifactlink','/actions/runs/<run_id>/artifacts/<artifact_id>',
 'github login','before extracting or executing','missing digest or failed check','source_files'])
   assert.ok(p.includes(token),token);
 assert.equal(Buffer.byteLength(prompt,'utf8')<=8000,true);
});

test('HANDOFF release policy: authenticate URL and digest without optional download action',()=>{
 const workflow=readFileSync(new URL('../.github/workflows/session-handoff.yml',import.meta.url),'utf8');
 assert.match(workflow,/id: upload_handoff/);
 assert.match(workflow,/outputs\.artifact-url/);
 assert.match(workflow,/outputs\.artifact-digest/);
 assert.doesNotMatch(workflow,/download-artifact/);
 assert.match(prompt,/no container DNS/);
});

test('HANDOFF preview: candidate branch experiments must be explicitly labelled, never mistaken for main',()=>{
 const p=prompt.toLowerCase();
 assert.ok(p.includes('candidate label candidate_test only'));
 assert.ok(p.includes('main'));
 const guide=readFileSync(new URL('../project/INSTALL_SESSION_CHAT.md',import.meta.url),'utf8');
 assert.ok(guide.includes('CANDIDATE_TEST'));
 assert.ok(guide.includes('never production/merged'));
});

test('HANDOFF candidate PR: ZIP workflow triggers on feature and fix branch push',()=>{
 const workflow=readFileSync(new URL('../.github/workflows/session-handoff.yml',import.meta.url),'utf8');
 assert.match(workflow,/branches: \[main, 'prepr\/\*\*', 'feat\/\*\*', 'fix\/\*\*', 'oneshell-\*'\]/);
 assert.match(workflow,/outputs\.artifact-url/);
 assert.match(workflow,/outputs\.artifact-digest/);
});

test('H4.3/H4.4 Project Host layout is a conditional real UI action; source inventory has one owner',()=>{
 const p=prompt.toLowerCase();
 for(const tok of ['every reply: render one contiguous graphical oneshell frame',
   'six regions only','markdown fallback','host-observed operations',
   'not_attested','source_files','trusted verifier','source-lock.json'])
  assert.ok(p.includes(tok),tok);
 assert.ok(Buffer.byteLength(prompt,'utf8')<=8000);
 assert.equal(doc.handoff_candidate.runtime_inventory_owner,'src/session-bootstrap.mjs#SOURCE_FILES');
 assert.deepEqual(doc.handoff_candidate.delivery_extra_paths,
  ['scripts/verify-session-handoff.py','assets/branding/ikant-oneshell.png','source-lock.json']);
 assert.ok(doc.handoff_candidate.global.includes('H4.4'));
});

test('F1-F4 reticular contract has non-compensatory SOURCE, TARGET_RUNTIME and EXTERNAL leaves',()=>{
 const contract=JSON.parse(readFileSync(new URL('../contracts/session-chat-a-owner-dod.json',import.meta.url),'utf8'));
 for(const id of ['F1','F2','F3','F4','X1','X2']){
  assert.ok(contract.nodes.some(n=>n.id===id),id);
  assert.ok(contract.global_and_dod.includes(id),id);
 }
 assert.equal(contract.nodes.find(n=>n.id==='X2').state,'BLOCKED_EXTERNAL');
 const prompt=readFileSync(new URL('../project/PROMPT.md',import.meta.url),'utf8');
 assert.ok(Buffer.byteLength(prompt,'utf8')<=8000);
 assert.match(owner,/vertical, full-width stack/i);
 assert.match(owner,/never parallel/i);
 assert.match(prompt,/project\/ONESHELL_PRESENTATION\.md/);
 assert.doesNotMatch(prompt,/19 \/ 18 px|logo 24[–-]30 px/);
});

test('F4 documentation: visual owner and historical guide agree on vertical desktop/mobile',()=>{
 const root=new URL('../',import.meta.url);
 const readme=readFileSync(new URL('README.md',root),'utf8');
 const visualOwner=readFileSync(new URL('project/ONESHELL_PRESENTATION.md',root),'utf8');
 const legacy=readFileSync(new URL('docs/PR3_SESSION_CHAT_LOCAL_VISUAL.md',root),'utf8');
 assert.match(readme,/\[OneShell presentation\]\(project\/ONESHELL_PRESENTATION.md\)/);
 assert.match(visualOwner,/one vertical, full-width stack/i);
 assert.match(legacy,/never A\/B parallel/);
});

test('BRAND prompt+DoD: exact canonical OneShell header, no seventh slot or unverified logo',()=>{
 const p=prompt;
 const primary=JSON.parse(readFileSync(new URL('../contracts/session-chat-a-owner-dod.json',import.meta.url),'utf8'));
 const legacy=JSON.parse(readFileSync(new URL('../contracts/pr3-session-chat-oneshell-dod.json',import.meta.url),'utf8'));
 for(const phrase of ['assets/branding/ikant-oneshell.png','SHA-256 readback',
    'light patch','R0','R1','R2','R3','R4','R5','R6','six semantic slots'])
  assert.ok(owner.toLowerCase().includes(phrase.toLowerCase()),phrase);
 assert.match(p,/six regions only/);
 assert.match(owner,/\*\*Unlabelled A\*\*/);
 assert.match(owner,/\*\*Host\/Local Agent\*\*/);
 assert.equal(Buffer.byteLength(p,'utf8')<=8000,true);
 assert.equal(primary.brand_identity.heading,'OneShell v.1.0 - iKant');
 assert.equal(primary.brand_identity.external_ui,'BLOCKED_EXTERNAL');
 assert.equal(primary.nodes.find(x=>x.id==='X3').state,'BLOCKED_EXTERNAL');
 assert.ok(primary.global_and_dod.includes('F5 AND T6 AND X3'));
 assert.equal(legacy.handoff_candidate.brand_owner,'src/oneshell-visual.mjs#ONESHELL_BRAND');
 assert.deepEqual(legacy.handoff_candidate.delivery_extra_paths,
  ['scripts/verify-session-handoff.py','assets/branding/ikant-oneshell.png','source-lock.json']);
});
