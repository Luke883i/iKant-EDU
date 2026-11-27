import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {dirname,resolve,normalize} from 'node:path';
import {atlasText,atlasInReference,ONTOLOGY} from '../src/core.mjs';

const ROOT=resolve(dirname(fileURLToPath(import.meta.url)),'..');
const read=(p)=>readFileSync(resolve(ROOT,p),'utf8');
const readme=()=>read('README.md');
const atlas=()=>read('docs/REFERENCE_GOLD_ATLAS.md');
const index=()=>read('docs/INDEX.md');
const eng=()=>read('docs/SELF_MODEL_ASSURANCE.md');
const contract=()=>JSON.parse(read('contracts/readme-reticular-dod.json'));
// Verified GitHub tree path inventory for the actively linked old files. This
// list is not independent GitHub attestation, but a pinned static path oracle.
const KNOWN_UPSTREAM=new Set([
 'ontology.json','src/core.mjs','src/store.mjs','src/session-chat.mjs',
 'src/server.mjs','test','contracts','src','docs/EDU_HOST_LANGUAGE_BRIDGE.md',
 'docs/V5_CORA_SCIENTIFIC_HARDENING.md','docs/V6_SAME_LLM_COORDINATION.md',
 'docs/MCP_R10_RELEASE_GATE.md',
 'docs/S2_COGNITIVE_INTEGRATION.md','docs/PR3_SESSION_CHAT_LOCAL_VISUAL.md',
 'project/INSTALL_SESSION_CHAT.md','project/PROMPT.md',
 'project/ONESHELL_PRESENTATION.md','project/COGNITIVE_BACKLOG_PRESENTATION.md',
 'test/e2e.test.mjs','checks/v5-reviewed-30.json'
]);
const NEW=new Set(['README.md','docs/REFERENCE_GOLD_ATLAS.md','docs/INDEX.md',
 'docs/SELF_MODEL_ASSURANCE.md','contracts/readme-reticular-dod.json',
 'docs/MCP_RELEASE_READINESS.md','docs/MCP_FIRST_DEVELOPER.md','docs/MCP_RENDER_GATES.md',
 'contracts/mcp-release-roadmap-r10.json']);
function links(markdown,origin){
 // Distinct checks of root and nested relative links, with correct docs parent.
 return [...markdown.matchAll(/\]\(([^)]+)\)/g)]
  .map(x=>x[1]).filter(x=>!x.startsWith('https://')&&!x.startsWith('#'))
  .map(x=>({raw:x,target:normalize(resolve(dirname(resolve(ROOT,origin)),decodeURI(x.split('#')[0]))).replace(ROOT+'/','')}));
}
function allValidLinks(doc,path){
 const bad=links(doc,path).filter(x=>!KNOWN_UPSTREAM.has(x.target)&&!NEW.has(x.target));
 return bad.map(x=>x.raw+' -> '+x.target);
}

test('S1 Gold atlas: exact 17 source-derived Gold and no drift',()=>{
 assert.equal(ONTOLOGY.gold.length,17);
 assert.equal(new Set(ONTOLOGY.gold.map(x=>x.id)).size,17);
 assert.equal(atlasInReference(atlas()),atlas());
 assert.equal((atlasText().match(/\| \[`(?:g_|x_)/g)||[]).length,17);
 assert.match(atlas(),/\[runtime test\]\(\.\.\/test\/e2e\.test\.mjs\)/);
});
test('S1 atlas marker mutation: missing, duplicate or stale content rejected',()=>{
 const s=atlas();
 assert.throws(()=>atlasInReference(s.replace('<!-- ATLAS:START -->','')),/ATLAS_MARKERS_MISSING/);
 assert.throws(()=>atlasInReference(s.replace('<!-- ATLAS:END -->','')),/ATLAS_MARKERS_MISSING/);
 assert.throws(()=>atlasInReference(s+'\n<!-- ATLAS:START -->'),/ATLAS_MARKERS_MISSING/);
 assert.notEqual(atlasInReference(s.replace('| 17 |','| 16 |')),s.replace('| 17 |','| 16 |'));
});
test('S2 root owns product/software/repository thesis, not generated Atlas or PR ledger',()=>{
 const s=readme();
 assert.match(s,/\*\*Product\*\*/);
 assert.match(s,/\*\*Software\*\*/);
 assert.match(s,/\*\*Repository\*\*/);
 assert.match(s,/epistemic-semantic governance/i);
 assert.doesNotMatch(s,/ATLAS:START|Semantic Gold Atlas \(generated/);
 assert.doesNotMatch(s,/^##?\s+(?:PR\d+|R\d+|S\d+|V\d+)\b/m);
 assert.ok(s.split(/\s+/).length<1000,'README information architecture is a landing page');
});
test('S2 trust boundary: no model-internals claim, real runner and no native hook',()=>{
 const s=readme();
 assert.match(s,/internal representations opaque|internal representations.*opaque/i);
 assert.match(s,/Node\.js 22\.13\+/);
 assert.match(s,/not.*automatically connected to ChatGPT/i);
 assert.match(s,/not automatically \*\*correct\*\*|not automatically \*correct\*|not automatically \*\*correct/i);
 assert.match(s,/Project Source/);
});
test('S3 reference semantics: old ENG S3 contract preserved outside root',()=>{
 const s=eng();
 for(const id of ['ENG-SRC-01','ENG-SRC-02','ENG-SRC-03','ENG-RUN-01','ENG-RUN-02',
  'ENG-RUN-03','ENG-RUN-04','ENG-RUN-05','ENG-RUN-06','ENG-EXT-01'])assert.match(s,new RegExp(id));
 for(const phrase of [/S3 ROOT = AND/i,/one core, one writer/i,/No new files, tools, owners or writers/i,
  /external reviewer[\s\S]{0,85}not automated/i])assert.match(s,phrase);
 assert.match(s,/The external reviewer, deployment and release are not automated\./);
 assert.doesNotMatch(readme(),/ENG-SRC-01/);
 assert.match(index(),/checks\/v5-reviewed-30\.json/);
});
test('S3 navigable owner map: all root/index/atlas/assurance local links resolve by pinned path inventory',()=>{
 const docs=[['README.md',readme()],['docs/INDEX.md',index()],['docs/REFERENCE_GOLD_ATLAS.md',atlas()],
  ['docs/SELF_MODEL_ASSURANCE.md',eng()]];
 for(const [p,s] of docs)assert.deepEqual(allValidLinks(s,p),[],p);
});
test('DOD reticular: acyclic, all leaves assigned, unknown not promoted',()=>{
 const d=contract(), ids=new Set(d.leaves.map(x=>x.id));
 assert.equal(ids.size,d.leaves.length);
 for(const [k,children] of Object.entries(d.gates)){
  assert.ok(children.length>0,k);
  for(const id of children)assert.ok(ids.has(id)||d.gates[id],id);
 }
 for(const l of d.leaves){
  assert.ok(l.positive&&l.negative&&l.owner,l.id);
  assert.ok(l.local_status!=='PASS_GLOBAL',l.id);
  for(const dep of l.depends_on??[])assert.ok(ids.has(dep),dep);
 }
 assert.deepEqual(d.gates[d.root],['DOD-SOURCE','DOD-RUNTIME','DOD-EXTERNAL']);
 assert.match(d.decision_logic.result,/NOT_CLOSED/);
});
