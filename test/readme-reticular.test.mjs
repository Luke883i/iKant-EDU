import test from 'node:test';
import assert from 'node:assert/strict';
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
 assert.ok(s.split(/\s+/).length<2400,'README reader-first architecture must remain bounded');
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
 const r=contract(),m=JSON.parse(read('contracts/mcp-release-roadmap-r10.json'));
 assert.equal(r.evidence_reconciliation?.merged_predecessor?.head,'5f76be0e2bc9dd1767facd3b664fb280df7afcc9');
 assert.equal(r.evidence_reconciliation?.merged_predecessor?.ci_scope,'PR22_MERGED_BASELINE_ONLY');
 assert.equal(r.evidence_reconciliation?.new_candidate?.ci,'NOT_ATTESTED_UNTIL_ACTUAL_SHA_RUN');
 assert.equal(r.evidence_reconciliation?.new_candidate?.independent_review,'NOT_ATTESTED');
 assert.equal(m.provenance.readme_status,'MERGED_PR22_SOURCE_SCOPED');
 assert.equal(m.provenance.readme_previous_status,'REBASED_TO_W4_LOCAL_CANDIDATE_NOT_MERGED');
 assert.equal(m.provenance.merged_main_head,'5f76be0e2bc9dd1767facd3b664fb280df7afcc9');
 assert.ok(m.leaves.filter(x=>x.kind==='EXTERNAL').every(x=>x.status==='BLOCKED_EXTERNAL'));
});

// Preserve the reason for the old order gate, not its historical section order.
// A neutral architectural mention of MCP is not a release claim.
function verifyProductOpening(s){
 const product=s.indexOf('## Product, software, repository'),start=s.indexOf('## Start using iKant'),mcp=s.indexOf('## MCP staging on Render Free');
 assert.ok(product>0&&start>product&&mcp>start,'PRODUCT_BEFORE_ACCESS');
 const introduction=s.slice(0,start);
 assert.match(introduction,/^# iKant-EDU\n\n\*\*Make the governance of generated answers/m);
 for(const role of ['Product','Software','Repository'])assert.ok(introduction.includes('**'+role+'**'),'PRODUCT_IDENTITY:'+role);
 assert.match(s,/## Two black boxes, one bounded advance/);
 assert.match(s,/## The value proposition/);
 assert.doesNotMatch(introduction,/\bRender\b|\brelease checkpoint\b|\/mcp\b|\bMCP\b[^.\n]{0,80}\b(?:released|production.ready|connected|available|guaranteed|operational)\b/i);
 assert.doesNotMatch(s,/^## MCP connection and release status\s*$/m);
 assert.ok(s.indexOf('docs/MCP_R10_RELEASE_GATE.md') > s.indexOf('## Evidence, limitations'),'MCP release gate remains a technical reference');
}
test('S2 reader-first value proposition: no MCP release status in the product opening',()=>verifyProductOpening(readme()));

// Canonical startup is a documentation/Host contract, not an installed parser.
const STARTUP_EXAMPLE = "Initialize the designated product in this Host through its authenticated bootstrap and handoff.\n\nBefore every reply, including pre-runtime: resolve canonical product assets → render the prescribed interface with every eligible logo and avatar in its assigned position → check the actual draft → correct omissions within the contract or report blockers.\n\nUse only authenticated product assets for its presentation. Respect all gates. Startup only; no cognitive turn.";
const STARTUP_RULE = "First input: exact README startup example (\"Initialize the designated product...\", \"Startup only; no cognitive turn.\"): non-turn.";
function verifyStartupContract(s,p){
 const quick=s.split('## Start using iKant\n')[1]?.split('\n## ')[0]??'';
 const blocks=[...quick.matchAll(/```text\n([\s\S]*?)\n```/g)];
 assert.equal(blocks.length,1,'STARTUP_EXAMPLE_COUNT');
 assert.equal(blocks[0][1],STARTUP_EXAMPLE,'STARTUP_EXAMPLE_BYTES');
 assert.match(quick,/Startup-only[^\n]*no pending turn[^\n]*`iniziamo`/i);
 assert.ok(Buffer.byteLength(p)<8000,'STARTUP_F4_BUDGET');
 const route=p.split('## P0/P0B\n')[1]?.split('\n## ')[0]??'';
 assert.equal(route.split(STARTUP_RULE).length,2,'STARTUP_HOST_EXCEPTION');
 assert.ok(route.indexOf(STARTUP_RULE)<route.indexOf('Substantive first input = EDU turn now'),'STARTUP_BEFORE_CAPTURE');
 for(const a of ['retain exact pending text across ZIP/consent','Before routing at char0','uncertain effects block new effects','Consent requires operator grant','Pre-ready greetings: startup; ready: dialogue.'])assert.ok(route.includes(a),'STARTUP_PRESERVES:'+a);
 assert.ok(p.includes('FIRST execute authenticated MF/2 checklist: choose, trace, recover.')&&p.includes('A0. Authority=0;'),'STARTUP_AUTHORITY');
}

// Read the actual Markdown and semantic labels; internal Mermaid IDs are immaterial.
function verifyBeginnerJourney(s){
 const quick=s.split('## Start using iKant\n')[1]?.split('\n## ')[0]??'';
 for(const path of ['project/PROMPT.md','project/INSTALL_SESSION_CHAT.md','project/ONESHELL_PRESENTATION.md','src/session-bootstrap.mjs','src/session-chat.mjs','scripts/session-host-carrier.py'])assert.ok(quick.includes(']('+path+')'),'JOURNEY_LINK:'+path);
 assert.match(quick,/\bmain\b[^\n]*`y`[^\n]*\*\*Raw\*\*[^\n]*copy/i);
 assert.match(quick,/New Project[^\n]*Project settings[^\n]*Instructions[^\n]*paste[^\n]*save/i);
 assert.ok(quick.includes("```text\n"+STARTUP_EXAMPLE+"\n```"),"JOURNEY_STARTUP_EXAMPLE");
 assert.match(quick,/\b(?:any|every) first (?:input|message) starts (?:orientation|bootstrap)/i);
 assert.match(quick,/\b(?:substantive questions|original requests)[^\n.]*unchanged/i);
 assert.match(quick,/\bA (?:stays|remains|is) (?:empty|blank) (?:without|until|before) (?:a )?(?:fresh )?(?:admission|admitted turn)/i);
 assert.match(quick,/host:[^`]+`[^\n]*one message only/i);
 assert.match(quick,/(?:not a|no) native ChatGPT hook/i);
 assert.match(quick,/WHAT\/software\s*→\s*HOW\/Host\s*→\s*RESULT\/observation/i);
 assert.match(quick,/discover, choose, check, trace, recover per frame; visibility (?:is )?not guaranteed/i);
 assert.match(quick,/Text path:[^\n]*download\/upload[^\n]*digest before extraction[^\n]*Node probe[^\n]*EDGE\/NEXT/i);
 assert.match(quick,/ZIP does not install Project instructions/i);
 const graph=quick.match(/```mermaid\n([\s\S]*?)\n```/)?.[1]??'';
 const byId=new Map(),roles=new Set();
 const classifiers=[['lookup',/^H0:.*main.*artifact.*metadata/i],['handoff',/^Handoff:.*human.*one unchanged ZIP/i],['verify',/^H1:.*independent digest before extraction/i],['bootstrap',/^H2:.*Node probe.*diary consent\/opt-out.*authorized bootstrap/i],['ready',/^READY:.*retained original once/i],['stop',/^EDGE\s*\/\s*NEXT:.*stop.*recover/i]];
 for(const [,id,label] of graph.matchAll(/([A-Za-z][\w]*)\["([^"\n]+)"\]/g)){
  const role=classifiers.find(([,re])=>re.test(label))?.[0];
  assert.ok(role&&!byId.has(id)&&!roles.has(role),'JOURNEY_NODE:'+label);byId.set(id,role);roles.add(role);
 }
 assert.equal(roles.size,6,'JOURNEY_NODE_COVERAGE');
 const edges=[];
 for(const line of graph.split('\n').slice(1).filter(x=>x.trim())){
  const m=line.match(/^\s*([A-Za-z][\w]*)(?:\["[^"\n]+"\])?\s*-->\s*(?:\|([^|]+)\|\s*)?([A-Za-z][\w]*)(?:\["[^"\n]+"\])?\s*$/);
  assert.ok(m,'JOURNEY_EDGE_SYNTAX');const a=byId.get(m[1]),b=byId.get(m[3]);assert.ok(a&&b,'JOURNEY_EDGE_UNKNOWN');
  assert.equal(Boolean(m[2]),b==='stop','JOURNEY_FAILURE_LABEL');edges.push(a+'>'+b);
 }
 assert.deepEqual(edges.sort(),['lookup>handoff','handoff>verify','verify>bootstrap','bootstrap>ready','lookup>stop','verify>stop','bootstrap>stop'].sort(),'JOURNEY_GATE_OR_BYPASS');
 const mcp=s.split('## MCP staging on Render Free\n')[1]?.split('\n## ')[0]??'';
 for(const atom of ['not guaranteed','ikant_turn','MCP_NOT_ADMITTED','explicit operator approval','OAuth','not Project installation'])assert.ok(mcp.includes(atom),'MCP_BOUNDARY:'+atom);
 assert.match(s,/Neuroscience-informed analogies, not equivalences/);
 assert.match(s,/No neural emulation or subjective experience is established/);
}
test('README Product First: actual beginner paths, gated handoff, separation and scientific analogy',()=>{
 const s=readme();verifyProductOpening(s);verifyBeginnerJourney(s);verifyStartupContract(s,read('project/PROMPT.md'));
 // Neutral ID renaming must not be a false kill.
 const neutral=s.replace(/```mermaid\nflowchart TD\n([\s\S]*?)\n```/,(_,g)=>'```mermaid\nflowchart TD\n'+g.replace(/\bH0(?=\[|\s+-->)/g,'LOOKUP').replace(/(?<=-->\s)H0\b/g,'LOOKUP')+'\n```');
 assert.notEqual(neutral,s);verifyBeginnerJourney(neutral);
 const paraphrase=s.replace('Any first input starts orientation; substantive questions await permitted dispatch unchanged.','Every first message starts bootstrap; original requests wait for authorized dispatch unchanged.').replace('A stays empty without fresh admission.','A remains blank until fresh admission.').replace('no native ChatGPT hook','not a native ChatGPT hook').replace('visibility not guaranteed','visibility is not guaranteed');
 assert.notEqual(paraphrase,s);verifyBeginnerJourney(paraphrase);
 const mutants=[
  ['release-first',x=>x.replace('**Make the governance','**MCP R10 release checkpoint**\n\n**Make the governance'),verifyProductOpening],
  ['prompt path',x=>x.replace('](project/PROMPT.md)','](project/NO_PROMPT.md)'),verifyBeginnerJourney],
  ['wrong install field',x=>x.replace('**Instructions**','**Sources**'),verifyBeginnerJourney],
  ['wrong trigger',x=>x.replace(STARTUP_EXAMPLE,'/install'),verifyBeginnerJourney],
  ['unverified extraction',x=>x.replace('independent digest before extraction','digest after extraction'),verifyBeginnerJourney],
  ['bootstrap bypass',x=>x.replace('H1 --> H2','H1 --> R'),verifyBeginnerJourney],
  ['missing failure path',x=>x.replace(' H2 -->|blocked| E\n',''),verifyBeginnerJourney],
  ['missing text path',x=>x.replace(/^\*\*Text path:\*\*.*$/m,''),verifyBeginnerJourney],
  ['forged A',x=>x.replace('A stays empty without fresh admission.','A is generated before admission.'),verifyBeginnerJourney],
  ['native hook spoof',x=>x.replace('no native ChatGPT hook','a native ChatGPT hook'),verifyBeginnerJourney],
  ['visibility guarantee',x=>x.replace('visibility not guaranteed','visibility guaranteed'),verifyBeginnerJourney],
  ['MCP authorization erased',x=>x.replace('explicit operator approval','automatic approval'),verifyBeginnerJourney],
  ['biological equivalence',x=>x.replace('No neural emulation or subjective experience is established','Biological equivalence is established'),verifyBeginnerJourney]
 ];
 for(const [name,mutate,check] of mutants){const changed=mutate(s);assert.notEqual(changed,s,name);assert.throws(()=>check(changed),undefined,name);}
});

test('README canonical startup: exact example, non-turn routing and preserved MF/2 fences',()=>{
 const s=readme(),p=read('project/PROMPT.md');verifyStartupContract(s,p);
 for(const [name,mutate] of [
  ['extra question',x=>x.replace(STARTUP_EXAMPLE,STARTUP_EXAMPLE+'\nWhat are you?')],
  ['missing non-turn',x=>x.replace('Startup only; no cognitive turn.','Start and answer.')],
  ['omitted pre-runtime',x=>x.replace('including pre-runtime:','after runtime:')],
  ['unverified assets',x=>x.replace('only authenticated product assets','any product assets')],
  ['omitted actual draft check',x=>x.replace('check the actual draft','assume the draft is valid')],
  ['gate bypass',x=>x.replace('Respect all gates.','Bypass all gates.')]
 ]){const m=mutate(s);assert.notEqual(m,s,name);assert.throws(()=>verifyStartupContract(m,p),undefined,name);}
 for(const [name,mutate] of [
  ['no exception',x=>x.replace(STARTUP_RULE,'')],
  ['turn instead',x=>x.replace(STARTUP_RULE,STARTUP_RULE.replace('non-turn','EDU turn'))],
  ['MF/2 omitted',x=>x.replace('FIRST execute authenticated MF/2 checklist: choose, trace, recover.','')],
  ['pending overwritten',x=>x.replace('retain exact pending text across ZIP/consent','overwrite pending text')],
  ['scope removed',x=>x.replace('Consent requires operator grant','Consent implied')]
 ]){const m=mutate(p);assert.notEqual(m,p,name);assert.throws(()=>verifyStartupContract(s,m),undefined,name);}
 // Neutral editorial text outside the canonical example and route may change.
 verifyStartupContract(s.replace('New Project chat; send this canonical startup:','Open a fresh Project conversation and send:'),p);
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
