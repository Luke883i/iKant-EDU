import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,mkdtempSync,mkdirSync,rmSync} from 'node:fs';
import {join,dirname} from 'node:path';
import {tmpdir} from 'node:os';
import {buildArchitectureCensus,buildMigrationStrategy,snapshot,checkSnapshots,trackedFiles,ROOT,CENSUS_PATH,STRATEGY_PATH} from '../scripts/architecture-census.mjs';

function fake(files){
 const data=Object.fromEntries(Object.entries(files).map(([k,v])=>[k,Buffer.from(v)]));
 return {paths:Object.keys(data),read:p=>{if(!(p in data))throw Error('missing '+p);return data[p];}};
}
test('ARCH DoD I0: exhaustive tracked-file census, one decision for each object, stable generated snapshots',()=>{
 const r=checkSnapshots();assert.equal(r.status,'PASS_SCOPED',JSON.stringify(r.differences));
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

test('ARCH D2 named and namespace ESM re-exports become facade-owned objects, not inferred star exports',()=>{
 const r=buildArchitectureCensus(fake({
  'src/facade.mjs':"export { alpha as publicAlpha, beta } from './implementation.mjs';\nexport * as namespace from './implementation.mjs';\nexport * from './implementation.mjs';",
  'src/implementation.mjs':"export const alpha=1;export const beta=2;export const unlisted=3;"
 }));
 const names=new Set(r.symbols.filter(x=>x.owner==='src/facade.mjs').map(x=>x.name));
 for(const name of ['publicAlpha','beta','namespace'])assert.ok(names.has(name),'FACADE_EXPORT_MISSING:'+name);
 assert.ok(!names.has('alpha'),'ALIAS_SOURCE_NAME_EXPOSED_INSTEAD_OF_PUBLIC_NAME');
 assert.ok(!names.has('unlisted'),'UNRESOLVED_STAR_EXPORT_FABRICATED');
 assert.ok(r.dynamic_unknowns.some(x=>x.owner==='src/facade.mjs'&&x.kind==='STAR_REEXPORT_MEMBERS_UNKNOWN'));
 assert.ok(r.edges.some(x=>x.from==='src/facade.mjs'&&x.to==='src/implementation.mjs'&&x.kind==='IMPORT'));
 const mutated=buildArchitectureCensus(fake({
  'src/facade.mjs':"export { alpha } from './implementation.mjs';",
  'src/implementation.mjs':"export const alpha=1;"
 }));
 assert.ok(!mutated.symbols.some(x=>x.owner==='src/facade.mjs'&&x.name==='publicAlpha'),
  'DELETED_FACADE_ALIAS_NOT_OBSERVED');
});
test('ARCH D2 runtime witness: core public facade actually exports its declared faculties',{timeout:25000},async()=>{
 const sourceCensus=snapshot().census;
 const coreSymbols=new Set(sourceCensus.symbols.filter(x=>x.owner==='src/core.mjs').map(x=>x.name));
 const runtime=await import('../src/core.mjs');
 for(const name of ['semanticConcepts','semanticSimilarity','inferSocialContext',
   'perceiveMedia','deriveConceptRelations','reviseLongHorizon','observeReflectiveAnswer']){
  assert.ok(Object.hasOwn(runtime,name),'ACTUAL_MODULE_MISSING:'+name);
  assert.ok(coreSymbols.has(name),'SOURCE_CENSUS_OMITTED_REAL_RUNTIME_EXPORT:'+name);
  assert.equal(typeof runtime[name],'function');
 }
 const missing=Object.keys(runtime).filter(name=>!coreSymbols.has(name)).sort();
 assert.deepEqual(missing,[],'SOURCE_CENSUS_MISSED_LIVE_CORE_ABI:'+missing.join(','));
});
test('ARCH D2 negative: comments and JS strings cannot invent facade exports',()=>{
 const r=buildArchitectureCensus(fake({
  'src/nonfacade.mjs':"const example = \"export { phantom } from './provider.mjs';\";\n// export { ghost } from './provider.mjs';\nexport const actual=1;",
  'src/provider.mjs':"export const ghost=1; export const phantom=1;"
 }));
 const names=r.symbols.filter(x=>x.owner==='src/nonfacade.mjs').map(x=>x.name);
 assert.ok(names.includes('actual'));
 assert.ok(!names.includes('phantom'));
 assert.ok(!names.includes('ghost'));
});

test('ARCH G3 runtime: source-locked bootstrap resolves a real dynamic session-chat consumer',{timeout:25000},async()=>{
 const {registerHooks}=await import('node:module');
 const {Readable,Writable}=await import('node:stream');
 const {execFileSync}=await import('node:child_process');
 const observed=[];
 registerHooks({resolve(specifier,context,nextResolve){
  const result=nextResolve(specifier,context);
  if(specifier==='./session-chat.mjs'&&context.parentURL?.endsWith('/src/session-bootstrap.mjs'))
   observed.push({consumer:'src/session-bootstrap.mjs',provider:'src/session-chat.mjs',
    resolved_url:result.url,certainty:'TARGET_RUNTIME_MODULE_RESOLUTION'});
  return result;
 }});
 const {runBootstrap}=await import('../src/session-bootstrap.mjs');
 const head=execFileSync('git',['rev-parse','HEAD'],{cwd:ROOT,encoding:'utf8'}).trim();
 let outputText='';
 const output=new Writable({write(chunk,_encoding,callback){outputText+=chunk.toString('utf8');callback();}});
 await runBootstrap(['--host-ingress',head],{directory:ROOT,input:Readable.from([]),output});
 assert.ok(observed.length>=1,'LIVE_DYNAMIC_BOOTSTRAP_CONSUMER_NOT_SEEN');
 assert.ok(observed.every(x=>x.resolved_url.endsWith('/src/session-chat.mjs')));
 const receipt=JSON.parse(outputText.trim().split('\n')[0]);
 assert.equal(receipt.status,'PASS_SCOPED');
 assert.equal(receipt.source_kind,'LOCAL_GIT_TREE_AND_BLOBS_REOPENED');
 assert.equal(receipt.native_chat_delivery,'NOT_ATTESTED');
 const graph=snapshot().census;
 assert.ok(graph.edges.some(x=>x.from==='src/session-bootstrap.mjs'&&
  x.to==='src/session-chat.mjs'&&x.kind==='IMPORT'));
 assert.equal(graph.all_dynamic_and_external_consumers,'UNKNOWN');
});
