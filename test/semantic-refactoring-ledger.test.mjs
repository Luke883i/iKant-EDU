import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
const ROOT=new URL('../',import.meta.url);
test('R5 physical blob ledger: observed original Git blobs match this HEAD, mutants are only source-level evidence',()=>{
 const x=JSON.parse(readFileSync(new URL('../checks/semantic-source-mutation-ledger.json',import.meta.url),'utf8'));
 assert.equal(x.schema,'ikant-semantic-source-physical-mutant-readback/1');
 assert.equal(x.target_native,'NOT_ATTESTED_BY_THIS_LEDGER');
 assert.equal(x.external,'BLOCKED_EXTERNAL');
 assert.equal(x.attempted,7);
 assert.equal(x.source_mutations_detected,7);
 assert.equal(x.mutant_survivors,0);
 assert.equal(x.blobs.length,7);
 assert.equal(new Set(x.blobs.map(m=>m.id)).size,7);
 assert.equal(new Set(x.blobs.map(m=>m.mutant_blob)).size,7);
 for(const m of x.blobs){
  assert.match(m.source_blob,/^[0-9a-f]{40}$/);
  assert.match(m.mutant_blob,/^[0-9a-f]{40}$/);
  assert.equal(m.exact_git_blob_readback,true);
  assert.equal(m.independent_source_predicate_detected,true);
  const actual=execFileSync('git',['rev-parse','HEAD:'+m.path],{cwd:ROOT,encoding:'utf8'}).trim();
  assert.equal(actual,m.source_blob,'SOURCE_CHANGED_SINCE_MUTATION:'+m.path);
 }
});