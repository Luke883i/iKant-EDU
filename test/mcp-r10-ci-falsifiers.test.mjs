import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

const workflow=readFileSync(new URL('../.github/workflows/ci.yml',import.meta.url),'utf8');
// Only the explicitly fenced AEB artifact upload is non-voting. The
// native test and physical mutation invocations remain independently voting.
function votingSource(source){
 const marker='      - name: AEB export retained bytes (explicit main-only opt-in, non-voting)\n';
 if(!source.includes(marker))return source;
 const start=source.indexOf(marker),end=source.indexOf('\n      - name:',start+marker.length);
 assert.ok(end>start&&source.indexOf(marker,start+1)===-1,'AEB export owner');
 const block=source.slice(start,end);
 assert.match(block,/if: \$\{\{ always\(\) && github\.event_name == 'push' && github\.ref == 'refs\/heads\/main' && vars\.IKANT_AEB_EXPORT == '1' && steps\.aeb_capture\.outputs\.ready == '1' \}\}/);
 assert.equal((block.match(/continue-on-error:\s*true/g)??[]).length,1);
 assert.match(block,/uses: actions\/upload-artifact@ea165f8d65b6e75b540449e92b4886f43607fa02/);
 assert.doesNotMatch(block,/\n\s+run:/);
 return source.slice(0,start)+source.slice(end);
}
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
  assert.doesNotMatch(votingSource(workflow),/continue-on-error:\s*true/);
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
