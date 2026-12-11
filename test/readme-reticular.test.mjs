import test from 'node:test';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {readFileSync, existsSync, realpathSync, statSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {dirname,resolve,normalize,sep,extname} from 'node:path';
import {atlasText,atlasInReference,ONTOLOGY} from '../src/core.mjs';

const ROOT=resolve(dirname(fileURLToPath(import.meta.url)),'..');
const read=(p)=>readFileSync(resolve(ROOT,p),'utf8');
const readme=()=>read('README.md');
const atlas=()=>read('docs/REFERENCE_GOLD_ATLAS.md');
const index=()=>read('docs/INDEX.md');
const eng=()=>read('docs/SELF_MODEL_ASSURANCE.md');
const contract=()=>JSON.parse(read('contracts/readme-reticular-dod.json'));
// Repository links are validated against the actual checkout, not a frozen allow-list.
function slugSet(markdown){
 const out=new Set(), seen=new Map();
 for(const m of markdown.matchAll(/^#{1,6}\s+(.+?)(?:\s+#+)?\s*$/gm)){
  const base=m[1].replace(/\[([^\]]+)\]\([^)]*\)/g,'$1')
    .replace(/<[^>]*>/g,'').replace(/[*~\x60+"']/g,'').toLowerCase()
    .replace(/[^\p{L}\p{N}\p{M}_\- ]/gu,'').trim().replace(/\s/g,'-');
  if(!base)continue;
  const index=seen.get(base)??0;seen.set(base,index+1);
  out.add(index?base+'-'+index:base);
 }
 return out;
}
function localLinks(markdown,origin){
 const result=[];
 for(const match of markdown.matchAll(/\]\(([^)]+)\)/g)){
  const href=match[1].trim().replace(/\s+"[^"]*"$/,'');
  if(/^(?:[a-z][a-z0-9+.-]*:|\/\/)/i.test(href))continue;
  const hash=href.indexOf('#');
  const part=hash<0?href:href.slice(0,hash);
  const fragment=hash<0?'':decodeURIComponent(href.slice(hash+1));
  const candidate=part?resolve(dirname(resolve(ROOT,origin)),decodeURIComponent(part)):resolve(ROOT,origin);
  result.push({href,candidate,fragment});
 }
 return result;
}
function allValidLinks(markdown,origin){
 const problems=[],root=realpathSync(ROOT);
 for(const link of localLinks(markdown,origin)){
  const {href,candidate,fragment}=link;
  if(candidate!==ROOT&&!candidate.startsWith(ROOT+sep)){
   problems.push('OUTSIDE_REPOSITORY '+origin+' '+href);continue;
  }
  if(!existsSync(candidate)){
   problems.push('MISSING_TARGET '+origin+' '+href);continue;
  }
  const actual=realpathSync(candidate);
  if(actual!==root&&!actual.startsWith(root+sep)){
   problems.push('SYMLINK_OUTSIDE_REPOSITORY '+origin+' '+href);continue;
  }
  if(fragment){
   if(statSync(actual).isDirectory()){
    problems.push('FRAGMENT_ON_DIRECTORY '+origin+' '+href);continue;
   }
   if(extname(actual).toLowerCase()==='.md'&&!slugSet(readFileSync(actual,'utf8')).has(fragment)){
    problems.push('UNKNOWN_HEADING '+origin+' '+href);
   }
  }
 }
 return problems;
}
// Independent graph oracle: both gate dependencies and leaf depends_on edges
// participate in cycle detection. Existence checks alone cannot establish DAG.
function verifyDag(d){
 const gateIds=Object.keys(d.gates), leafIds=d.leaves.map(l=>l.id);
 const all=[...gateIds,...leafIds];
 assert.equal(new Set(all).size,all.length,'duplicate graph ID');
 const adjacency=new Map();
 for(const [id,deps] of Object.entries(d.gates))adjacency.set(id,deps);
 for(const leaf of d.leaves)adjacency.set(leaf.id,leaf.depends_on??[]);
 assert.ok(adjacency.has(d.root),'root missing');
 for(const [id,deps] of adjacency){
  assert.ok(Array.isArray(deps),'non-array dependencies '+id);
  assert.equal(new Set(deps).size,deps.length,'duplicate dependencies '+id);
  for(const dep of deps)assert.ok(adjacency.has(dep),'unknown dependency '+id+' -> '+dep);
 }
 const gray=new Set(),black=new Set();
 function visit(id){
  if(gray.has(id))throw new Error('RETICULAR_CYCLE '+id);
  if(black.has(id))return;
  gray.add(id);
  for(const next of adjacency.get(id))visit(next);
  gray.delete(id);black.add(id);
 }
 visit(d.root);
 assert.equal(black.size,all.length,'unreachable DoD obligations');
 return true;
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
 assert.ok(s.split(/\s+/).length<1800,'README reader-first architecture must remain bounded');
});
test('S2 trust boundary: no model-internals claim, real runner and no native hook',()=>{
 const s=readme();
 assert.match(s,/internal representations opaque|internal representations.*opaque/i);
 assert.match(s,/Node\.js 22\.13\+/);
 // Require the actual negated transport claim, not an unrelated earlier 'not'.
 assert.match(s,/(?:\*\*not\*\*|\bnot) automatically connected to ChatGPT/i);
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
 assert.equal(verifyDag(d),true);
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

test('DOD reticular: deliberate gate and leaf cycles are refuted',()=>{
 const g=structuredClone(contract());
 g.gates['DOD-SOURCE'].push(g.root);
 assert.throws(()=>verifyDag(g),/RETICULAR_CYCLE/);
 const l=structuredClone(contract());
 l.leaves.find(x=>x.id==='S00').depends_on=['S01'];
 l.leaves.find(x=>x.id==='S01').depends_on=['S00'];
 assert.throws(()=>verifyDag(l),/RETICULAR_CYCLE/);
});
test('S2 epistemic-semantic claim states the cost and comparative falsifier',()=>{
 const s=readme();
 assert.match(s,/admission opacity|admission boundary/i);
 assert.match(s,/Compared with the \*\*same unwrapped LLM\*\* on the same requests/i,
  'The comparator must be the same unwrapped LLM, not a stronger model or generic RAG baseline');
 assert.doesNotMatch(s,/different stronger LLM/i,'unfair baseline must be rejected');
 assert.match(s,/false refusals/i);
 assert.match(s,/latency/i);
 assert.match(s,/independent.*(evaluation|measurement|assessor)/i);
});
test('DOD provenance: merged predecessor observed, candidate and external acceptance never self-certified',()=>{
 const r=contract(),m=JSON.parse(read('archive/legacy/contracts/mcp-release-roadmap-r10.json'));
 assert.equal(r.evidence_reconciliation?.merged_predecessor?.head,'5f76be0e2bc9dd1767facd3b664fb280df7afcc9');
 assert.equal(r.evidence_reconciliation?.merged_predecessor?.ci_scope,'PR22_MERGED_BASELINE_ONLY');
 assert.equal(r.evidence_reconciliation?.new_candidate?.ci,'NOT_ATTESTED_UNTIL_ACTUAL_SHA_RUN');
 assert.equal(r.evidence_reconciliation?.new_candidate?.independent_review,'NOT_ATTESTED');
 assert.equal(m.provenance.readme_status,'MERGED_PR22_SOURCE_SCOPED');
 assert.equal(m.provenance.readme_previous_status,'REBASED_TO_W4_LOCAL_CANDIDATE_NOT_MERGED');
 assert.equal(m.provenance.merged_main_head,'5f76be0e2bc9dd1767facd3b664fb280df7afcc9');
 assert.ok(m.leaves.filter(x=>x.kind==='EXTERNAL').every(x=>x.status==='BLOCKED_EXTERNAL'));
});

test('S2 reader-first value proposition: no MCP release status in the product opening',()=>{
 const s=readme(),start=s.indexOf('## Product, software, repository');
 assert.ok(start>0,'product section must exist');
 const introduction=s.slice(0,start);
 assert.match(introduction,/^# iKant-EDU\n\n\*\*Make the governance of generated answers/m);
 assert.match(introduction,/## Two black boxes, one bounded advance/);
 assert.match(introduction,/## The value proposition/);
 assert.doesNotMatch(introduction,/\bMCP\b|\bRender\b|\brelease checkpoint\b/i);
 assert.doesNotMatch(s,/^## MCP connection and release status\s*$/m);
 assert.ok(s.indexOf('## The value proposition') < start,'product narrative precedes implementation');
 assert.ok(s.indexOf('docs/MCP_R10_RELEASE_GATE.md') > s.indexOf('## Evidence, limitations'),'MCP remains a technical reference only');
});
test('S2 calibrated local advantage: structural scope, neural limit, replaceability, cost and external gate',()=>{
 const s=readme(),d=contract(),claim=d.product.local_advantage;
 assert.match(s,/does not expose model weights/i);
 assert.match(s,/internal representations opaque/);
 assert.match(s,/qualified claim of local epistemic-semantic superiority/i);
 assert.match(s,/same unwrapped LLM/i);
 assert.match(s,/Another system with equivalent orchestration and enforcement could achieve similar benefits\./);
 assert.match(s,/A net benefit has \*\*not\*\* been measured independently\./);
 assert.match(s,/Control incurs latency, compute, audit storage, maintenance and false refusals/);
 assert.match(s,/independent evaluation/);
 assert.match(s,/then ablate each control/);
 assert.equal(claim.class,'SOURCE_SCOPED_STRUCTURAL_ADVANTAGE_NOT_GENERAL_COGNITIVE_SUPERIORITY');
 assert.equal(claim.baseline,'SAME_UNWRAPPED_LLM_NO_EQUIVALENT_CONTROLS');
 assert.equal(claim.opacity_reduced,'LOCAL_ADMISSION_AND_STATE_GOVERNANCE_PARTIAL');
 assert.equal(claim.opacity_not_reduced,'NEURAL_WEIGHTS_REPRESENTATIONS_MICRO_CAUSALITY');
 assert.equal(claim.comparator_limits,'SYSTEMS_WITH_EQUIVALENT_ENFORCEMENT_MAY_MATCH');
 assert.equal(claim.independently_measured_net_benefit,'NOT_ATTESTED');
 assert.equal(claim.receipts,'LOCAL_SOFTWARE_SELF_RECEIPTS_NOT_INDEPENDENT_TRUTH_OR_CAUSAL_EXPLANATIONS');
 assert.deepEqual(claim.costs,['latency','compute','audit_storage','maintenance','false_refusals','reduced_flexibility']);
 assert.ok(claim.independent_oracle.includes('Paired same-model'));
 assert.ok(d.leaves.filter(x=>x.id.startsWith('E')).every(x=>x.local_status==='BLOCKED_EXTERNAL'));
});

// Human navigation is a projection of actual tracked objects, not a new authority.
test('Repository orientation: exact root and workflow coverage and explicit CORA bridge',()=>{
 const guide=read('docs/MCP_FIRST_DEVELOPER.md'),root=readme();
 const tracked=execFileSync('git',['ls-tree','-r','--name-only','HEAD'],{cwd:ROOT,encoding:'utf8'}).trim().split('\n');
 const dirs=new Set(tracked.filter(p=>p.includes('/')).map(p=>p.split('/')[0]+'/'));
 const expected=[...dirs,...tracked.filter(p=>!p.includes('/'))].sort();
 const workflow=tracked.filter(p=>/^\.github\/workflows\/[^/]+\.ya?ml$/.test(p)).sort();
 const section=(title,next)=>guide.split('## '+title+'\n')[1]?.split('\n## '+next+'\n')[0]??'';
 const hrefs=s=>[...s.matchAll(/^\| \[[^\]]+\]\(\.\.\/([^)]*)\) \|/gm)].map(m=>m[1]).sort();
 assert.deepEqual(hrefs(section('Repository map','Raccordo con CORA')),expected);
 assert.deepEqual(hrefs(section('Continuous integration','What to change and who owns it')),workflow);
 assert.ok(root.indexOf('## Anatomy and size')<root.indexOf('## Two black boxes'));
 assert.match(root,/\[Raccordo con CORA\]\(docs\/MCP_FIRST_DEVELOPER\.md#raccordo-con-cora\)/);
 assert.match(read('AGENTS.md'),/^# Raccordo con CORA/);
 assert.match(section('Raccordo con CORA','Reproduce one verified turn'),/not a second cognitive runtime/);
 assert.match(section('Raccordo con CORA','Reproduce one verified turn'),/optional CLI must be pinned and actually run/);
 assert.match(section('Continuous integration','What to change and who owns it'),/no check is certified redundant or disabled/);
 assert.deepEqual(allValidLinks(guide,'docs/MCP_FIRST_DEVELOPER.md'),[]);
});
