import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
const prompt=readFileSync(new URL('../project/PROMPT.md',import.meta.url),'utf8');
const backtick=String.fromCharCode(96);
const anchors=[
 'copy validated original A byte-for-byte',
 'The host must never claim an unobserved runtime call.',
 'a prompt alone cannot start',
 'Never request '+backtick+'I ACCEPT'+backtick,
 'user-pasted JSON or source file is NOT tool evidence.'
];
test('V5H prompt: original physical mutants have one effective unique target each',()=>{
 assert.ok(Buffer.byteLength(prompt,'utf8')<=8000);
 for(const anchor of anchors)assert.equal(prompt.split(anchor).length-1,1,anchor);
});
test('V5H prompt: identity and negative controls survive meaningful compression',()=>{
 assert.match(prompt,/Answer direct self-identity questions directly/);
 assert.match(prompt,/Do not replace a factual answer with a generic checklist/);
 assert.match(prompt,/A missing memory must never become a fabricated recollection/i);
 assert.match(prompt,/a contradiction takes priority/i);
 assert.match(prompt,/NON_INDEPENDENT/);
 assert.match(prompt,/BLOCKED_SOURCE/);
 assert.match(prompt,/six regions/i);
});

test('V5H CI keeps the complete target suite, independent gate and physical falsifiers',()=>{
 const workflow=readFileSync(new URL('../.github/workflows/ci.yml',import.meta.url),'utf8');
 const pkg=JSON.parse(readFileSync(new URL('../package.json',import.meta.url),'utf8'));
 assert.equal(pkg.scripts.test,'node --test test/*.test.mjs');
 assert.equal((workflow.match(/run: npm test/g)??[]).length,1);
 assert.match(workflow,/Full target-native test suite\n\s+run: npm test/);
 assert.match(workflow,/node --test checks\/v4-independent-cognitive\.test\.mjs/);
 assert.match(workflow,/run: npm run falsify/);
 assert.match(workflow,/run: npm run atlas:check/);
 assert.match(workflow,/node scripts\/v5-review-30\.mjs --out=v5-reviewed-30-analysis\.json/);
 assert.match(workflow,/v5-reviewed-30-analysis\.json/);
 assert.match(workflow,/actions\/upload-artifact@v4/);
 for(const owner of ['e2e.test.mjs','pr3-contract.test.mjs','v5-v3-recovery.test.mjs',
  'v5-review-30.test.mjs','v5-causal-factorial.test.mjs','v5-crosswalk-audit.test.mjs']){
  assert.ok(owner.endsWith('.test.mjs')&&existsSync(new URL('../test/'+owner,import.meta.url)),
    'The native glob must include existing '+owner);
 }
 assert.doesNotMatch(workflow,/name: V5H native (?:e2e|PR3|S2|V5) batch/);
});
