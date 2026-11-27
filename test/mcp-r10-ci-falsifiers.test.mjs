import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

const workflow=readFileSync(new URL('../.github/workflows/ci.yml',import.meta.url),'utf8');
const gates=Object.freeze([
  ['R10 MCP release source audit','node scripts/mcp-release-audit.mjs --check'],
  ['R10 README and Atlas physical falsifiers','python3 scripts/readme-reticular-mutants.py'],
  ['R10 MCP release physical falsifiers','python3 scripts/mcp-release-mutants.py']
]);
function missingGates(source){
  return gates.filter(([name,command])=>
    !source.includes(`      - name: ${name}\n        run: ${command}\n`)
  ).map(([name])=>name);
}
test('R10 source/README/MCP physical oracles vote in normal PR CI, not optional diagnostics',()=>{
  assert.deepEqual(missingGates(workflow),[]);
  assert.doesNotMatch(workflow,/continue-on-error:\s*true/);
  assert.match(workflow,/npm test 2>&1 \| tee/);
  assert.match(workflow,/npm run atlas:check/);
});
test('R10 deliberate CI-gate deletion or command tampering is detected independently',()=>{
  for(const [name,command] of gates){
    const removed=workflow.replace(`      - name: ${name}\n        run: ${command}\n`,'');
    assert.deepEqual(missingGates(removed),[name]);
    const skipped=workflow.replace(`        run: ${command}\n`,`        run: echo SKIPPED\n`);
    assert.deepEqual(missingGates(skipped),[name]);
  }
});
