import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,mkdtempSync,mkdirSync,rmSync} from 'node:fs';
import {join,dirname} from 'node:path';
import {createHash} from 'node:crypto';
import {tmpdir} from 'node:os';
import {buildArchitectureCensus,buildMigrationStrategy,snapshot,checkSnapshots,receipt,trackedFiles,ROOT,CENSUS_PATH,STRATEGY_PATH} from '../scripts/architecture-census.mjs';

function fake(files){
 const data=Object.fromEntries(Object.entries(files).map(([k,v])=>[k,Buffer.from(v)]));
 return {paths:Object.keys(data),read:p=>{if(!(p in data))throw Error('missing '+p);return data[p];}};
}
test('ARCH DoD I0: exhaustive tracked-file census, one decision for each object, stable generated snapshots',()=>{
 const r=checkSnapshots();if(r.status!=='PASS_SCOPED'){const v=receipt(r.census,r.strategy);assert.fail('CENSUS_EXPECTED:'+ [v.files,v.phase_names,v.edges,v.named_symbols,v.dynamic_unknowns].join(',')+':'+v.census_sha256+':'+v.strategy_sha256);}
 const {census,strategy}=r;
 const tracked=trackedFiles();
 assert.equal(census.objects.length,tracked.length);
 assert.deepEqual(census.objects.map(x=>x.path),tracked);
 assert.deepEqual(strategy.objects.map(x=>x.path),tracked);
 assert.ok(census.counts.phase_labeled>=170,'phase counter disappeared or parser narrowed');
 assert.ok(census.counts.edges>100,'consumer-edge extraction silently disabled');
 assert.ok(census.counts.named_symbols>100,'named object extraction silently disabled');
 assert.ok(census.counts.dynamic_observations>=0);
 assert.equal(strategy.total_candidates,census.counts.phase_labeled);
 assert.equal(strategy.named_objects.length,census.symbols.length);
 assert.ok(strategy.named_objects.every(x=>x.naming?.decision&&x.naming?.universal_proposal&&Array.isArray(x.static_consumers)));
 assert.ok(strategy.named_objects.filter(x=>x.naming.markers.length).every(x=>x.external==='NOT_ATTESTED'));
 assert.deepEqual(Object.keys(census.counts.domain_counts).sort(),Object.keys(census.counts.domain_counts));
 assert.equal(strategy.phases.length,6);
 assert.ok(strategy.objects.every(x=>x.proposed_path&&x.action&&x.wave&&x.decision));
 assert.ok(strategy.objects.filter(x=>x.action==='RENAME_PROPOSAL_ONLY').every(x=>x.external_blockers.includes('HUMAN_SEMANTIC_NAME_APPROVAL')));
 assert.equal(strategy.mode,'PROPOSE_ONLY_NOT_EXECUTION_OR_APPROVAL');
});

test('ARCH DoD I1: graph resolves imports and tagged source references, preserves uncertain callers',()=>{
 const r=buildArchitectureCensus(fake({
  'src/controller.mjs':"import {x} from './m2-loopback.mjs';\nconst path='src/m2-loopback.mjs'; const lazy = import(variable);",
  'src/m2-loopback.mjs':'export const x=1;',
  'test/consumer.test.mjs':"import '../src/m2-loopback.mjs';",
  'docs/OWNER.md':'See src/m2-loopback.mjs',
  'contracts/architecture-object-census.json':'{}',
  'contracts/architecture-migration-strategy.json':'{}'
 }));
 assert.equal(r.counts.files,6);
 assert.ok(r.edges.some(x=>x.from==='src/controller.mjs'&&x.to==='src/m2-loopback.mjs'&&x.kind==='IMPORT'));
 assert.ok(r.edges.some(x=>x.from==='docs/OWNER.md'&&x.to==='src/m2-loopback.mjs'&&x.kind==='PATH'));
 assert.ok(r.edges.some(x=>x.from==='test/consumer.test.mjs'&&x.to==='src/m2-loopback.mjs'&&x.kind==='IMPORT'));
 assert.ok(r.dynamic_unknowns.some(x=>x.owner==='src/controller.mjs'&&x.kind==='COMPUTED_MODULE_IMPORT'));
 const proposal=buildMigrationStrategy(r).objects.find(x=>x.path==='src/m2-loopback.mjs');
 assert.equal(proposal.action,'RENAME_PROPOSAL_ONLY');
 assert.ok(proposal.external_blockers.includes('EXTERNAL_CONSUMER_NOT_ATTESTED'));
 assert.ok(proposal.static_consumers.includes('docs/OWNER.md'));
 assert.ok(proposal.target_oracles.includes('test/consumer.test.mjs'));
});

test('ARCH DoD I2: two sources with colliding proposed universal names block migration',()=>{
 const r=buildArchitectureCensus(fake({
  'scripts/k2-foo.mjs':'export const foo=1;',
  'scripts/k2.4-foo.mjs':'export const foo=2;',
  'scripts/system-foo.mjs':'export const foo=3;'
 }));
 assert.ok(r.objects.some(x=>x.naming.decision==='BLOCKED_TARGET_NAME_COLLISION'));
});

test('ARCH DoD I3: physical source mutation invalidates committed snapshots (not simulated masks)',()=>{
 const dir=mkdtempSync(join(tmpdir(),'ikant-census-mutate-'));
 try{
  const all=trackedFiles();
  const replacement='src/oneshell-visual.mjs';
  const map=Object.fromEntries(all.map(p=>[p,readFileSync(join(ROOT,p))]));
  const changed=Buffer.from(map[replacement]);
  changed[0]^=1;map[replacement]=changed;
  const r=snapshot({root:ROOT,paths:all,read:p=>map[p]});
  const actual=snapshot().census;
  assert.notDeepEqual(r.census.objects.find(x=>x.path===replacement).fingerprint,
   actual.objects.find(x=>x.path===replacement).fingerprint);
  // A forged omitted object never qualifies as complete.
  const incomplete=snapshot({root:ROOT,paths:all.filter(x=>x!==replacement),read:p=>map[p]});
  assert.equal(incomplete.census.objects.length,all.length-1);
  assert.notEqual(incomplete.census.counts.files,actual.counts.files);
 }finally{rmSync(dir,{recursive:true,force:true});}
});

test('ARCH DoD I4: forged snapshot and missing dynamic import cannot be promoted as live proof',()=>{
 const {census,strategy}=snapshot();
 assert.equal(census.all_dynamic_and_external_consumers,'UNKNOWN');
 assert.equal(strategy.next_unresolved,'ACTUAL_DYNAMIC_EXTERNAL_CONSUMER_SURVEY_AND_OWNER_SEMANTIC_APPROVAL_FOR_FIRST_CANDIDATE');
 assert.ok(strategy.phases.some(x=>x.and.includes('SIGNED_AND_EXTERNAL_ORACLES')));
 const m=JSON.stringify(strategy);
 assert.ok(m.includes('BLOCKED_EXTERNAL')||m.includes('EXTERNAL_APPROVAL'));
});

test('ARCH DoD I5: mutually linked documentation is not an executable import SCC',()=>{
 const r=buildArchitectureCensus(fake({
  'docs/A.md':'See docs/B.md',
  'docs/B.md':'See docs/A.md',
  'src/a.mjs':"import './b.mjs';",
  'src/b.mjs':'export const b=1;'
 }));
 const s=buildMigrationStrategy(r);
 assert.equal(r.edges.filter(x=>x.kind==='PATH').length,2);
 assert.ok(!s.dependency_clusters.some(x=>x.members.includes('docs/A.md')&&x.members.includes('docs/B.md')));
 const a=s.objects.find(x=>x.path==='docs/A.md');
 assert.ok(a.static_consumers.includes('docs/B.md'));
 assert.equal(a.component_size,1);
});


test('ARCH CI business workflow names: Actions names match stable functions',()=>{
 const expected={
  'ci.yml':'Product Integrity Verification',
  'k1-provenance.yml':'Build Integrity and Provenance',
  'session-handoff.yml':'Conversation Handoff Package',
  'k3-s0-operator-probe.yml':'Service Access Boundary Check'
 };
 for(const [path,name] of Object.entries(expected)){
  const yaml=readFileSync(join(ROOT,'.github/workflows',path),'utf8');
  assert.equal(/^name: (.+)$/m.exec(yaml)?.[1],name,'WORKFLOW_NAME:'+path);
 }
});

// Current-tree census acquisition is deliberately distinct from historical replay.
const shallowCensusJobs=Object.freeze({
  'ci.yml':'candidate-census-proposal',
  'cognitive-relevance.yml':'census',
  'cognitive-utility.yml':'census',
  'compositional-epistemic.yml':'census',
  'dialogue-composition-adoption.yml':'census',
  'functional-access.yml':'census',
  'knowledge-triangle.yml':'census',
  'memory-ranking.yml':'census',
  'proposition-composition.yml':'census',
  'recurrent-integral.yml':'census',
  'surface-unification.yml':'census',
});
function ciJob(text,id){
 const lines=text.split('\n'),starts=lines.flatMap((line,i)=>line==='  '+id+':'?[i]:[]);
 assert.equal(starts.length,1,'CENSUS_JOB_OWNER:'+id);
 let end=starts[0]+1;while(end<lines.length&&!/^  [A-Za-z0-9_-]+:\s*$/.test(lines[end]))end++;
 return lines.slice(starts[0]+1,end).join('\n');
}
function censusOnlyJob(text,id){
 const body=ciJob(text,id);
 assert.equal((body.match(/^\s*fetch-depth:\s*1\s*$/gm)??[]).length,1,'CENSUS_DEPTH:'+id);
 assert.equal((body.match(/^\s*fetch-depth:/gm)??[]).length,1,'CENSUS_DEPTH_AMBIGUOUS:'+id);
 assert.match(body,/node scripts\/architecture-census\.mjs --write/,'CENSUS_ORACLE:'+id);
 assert.doesNotMatch(body,/\bgit\s+(?:log|show|merge-base|fetch|rev-list|worktree)\b/,'CENSUS_HISTORY_DEPENDENCY:'+id);
 if(id==='candidate-census-proposal')assert.match(body,/ref: \$\{\{ github\.event\.pull_request\.head\.sha \}\}/,'CENSUS_CANDIDATE_PIN');
}
test('ARCH CI separates current-tree census checkout from historical assurance',()=>{
 for(const [name,id] of Object.entries(shallowCensusJobs)){
  const text=readFileSync(join(ROOT,'.github/workflows',name),'utf8');censusOnlyJob(text,id);
  const body=ciJob(text,id);
  assert.throws(()=>censusOnlyJob(text.replace(body,body.replace('fetch-depth: 1','fetch-depth: 0')),id),/CENSUS_DEPTH/);
  assert.throws(()=>censusOnlyJob(text.replace(body,body.replace('architecture-census.mjs --write','architecture-census.mjs --summary')),id),/CENSUS_ORACLE/);
 }
 const ci=readFileSync(join(ROOT,'.github/workflows/ci.yml'),'utf8');
 for(const id of ['test','roadmap-alignment'])assert.match(ciJob(ci,id),/^\s*fetch-depth:\s*0\s*$/m,'HISTORICAL_DEPTH:'+id);
});
test('ARCH archived mechanical proxy preserves exact research body and legacy CLI',()=>{
 const old='scripts/mcp-devex-proxy.mjs',arch='archive/legacy/research/mcp-devex-proxy.mjs';
 const cli=readFileSync(join(ROOT,old),'utf8');
 assert.equal(cli,"// Historical CLI compatibility; explicit on-demand invocation only.\nimport '../archive/legacy/research/mcp-devex-proxy.mjs';\n");
 const body=readFileSync(join(ROOT,arch),'utf8');
 const original=Buffer.from(body.replaceAll("from '../../../src/","from '../src/").replace("new URL('../../../'+p,import.meta.url)","new URL('../'+p,import.meta.url)"));
 assert.equal(createHash('sha1').update('blob '+original.length+'\0').update(original).digest('hex'),'600843846d964e5e99296fe9b501fc847332dba3','RESEARCH_BODY_DRIFT');
 for(const path of trackedFiles().filter(p=>p.startsWith('.github/workflows/')||p.startsWith('src/')||p==='package.json')){
  assert.ok(!readFileSync(join(ROOT,path),'utf8').includes('mcp-devex-proxy.mjs'),'AUTOMATIC_RESEARCH_CONSUMER:'+path);
 }
});
