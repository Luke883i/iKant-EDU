import {test} from 'node:test';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import assert from 'node:assert/strict';

test('MNA/1 exact controlled publisher input, eligibility fences and physical falsification',()=>{
  const script=fileURLToPath(new URL('./oneshell-mna-test.py',import.meta.url));
  const result=JSON.parse(execFileSync('python3',['-I',script,'--mutations'],{encoding:'utf8'}));
  assert.equal(result.native_visibility,'NOT_ATTESTED');
  assert.equal(result.cognitive_turns,0);
  assert.equal(result.survivors.length,0);
  assert.equal(result.neutral_survived,true);
  assert.ok(result.physical_killed.length>=10);
  assert.ok(result.restored_assertions>0);
  console.log(JSON.stringify(result));
});
