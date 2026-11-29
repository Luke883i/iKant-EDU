import test from 'node:test';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
const ROOT=new URL('../',import.meta.url);
function observed(){
  const raw=execFileSync(process.execPath,['--no-warnings','--experimental-vm-modules',
    'scripts/architecture-d0d2-observe.mjs'],{cwd:ROOT,encoding:'utf8',timeout:120000,maxBuffer:64*1024*1024});
  return JSON.parse(raw);
}
test('D0 exact tree/index/blob readback over all tracked objects',{timeout:135000},()=>{
  const x=observed();assert.equal(x.pass_scope.D0,true);
  assert.equal(x.drift.length,0);assert.ok(x.counts.tracked>=312);
  assert.equal(new Set(x.objects.map(o=>o.path)).size,x.counts.tracked);
});
test('D1 ESM namespace includes delegated exports (no target evaluation)',{timeout:135000},()=>{
  const x=observed();assert.equal(x.pass_scope.D1,true,JSON.stringify(x.issues));
  assert.ok(x.counts.source_modules>=19);
  const names=new Set(x.exports.filter(e=>e.owner==='src/core.mjs').map(e=>e.name));
  for(const name of ['semanticConcepts','semanticSimilarity','inferSocialContext','proposeLongHorizon',
    'initialProcedural','updateProcedural','proceduralCaution','perceiveMedia','deriveEpistemicHorizon',
    'deriveConceptRelations','deriveStakeholderQuestions','reviseLongHorizon','deriveReflectiveFrame',
    'observeReflectiveAnswer'])assert.ok(names.has(name),'UNOBSERVED_PUBLIC_REEXPORT:'+name);
});
test('D2 parser edges are typed, dynamic and external consumers stay unknown',{timeout:135000},()=>{
  const x=observed();
  assert.ok(x.edges.some(e=>e.consumer==='src/core.mjs'&&e.provider==='src/faculties.mjs'));
  assert.ok(x.edges.every(e=>e.kind==='NODE_BUILTIN'||e.kind==='STATIC_IMPORT'||e.kind==='UNKNOWN_PACKAGE'||e.kind==='UNRESOLVED_IMPORT'));
  assert.equal(x.limits.external_consumers,'UNKNOWN');
  assert.equal(x.limits.architecture_minimum,'NOT_PROVEN');
});