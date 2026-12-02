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

// Scope Git-history checks to the owning job, not to an unrelated checkout.
function jobBody(workflow,id){
 const lines=workflow.split('\n'),anchor='  '+id+':';
 const starts=lines.flatMap((line,i)=>line===anchor?[i]:[]);
 assert.equal(starts.length,1,'Expected one CI job: '+id);
 const start=starts[0]+1;
 let end=start;
 while(end<lines.length&&!/^  [A-Za-z0-9_-]+:\s*$/.test(lines[end]))end++;
 return lines.slice(start,end).join('\n');
}
function verifyFullHistory(workflow,id){
 const job=jobBody(workflow,id);
 assert.equal((job.match(/^\s*-\s+uses: actions\/checkout@v4\s*$/gm)??[]).length,1,'Checkout owner: '+id);
 assert.equal((job.match(/^\s*fetch-depth:\s*0\s*$/gm)??[]).length,1,'Full Git history required: '+id);
 assert.equal((job.match(/^\s*fetch-depth:/gm)??[]).length,1,'Ambiguous Git history: '+id);
}
function mutateHistory(workflow,id){
 const before=jobBody(workflow,id);
 const after=before.replace('fetch-depth: 0','fetch-depth: 1');
 assert.notEqual(after,before,'History mutation did not change owner: '+id);
 return workflow.replace(before,after);
}
function verifyNativeCiCoverage(workflow,historical){
 // Historical V5H protected the *execution* of npm test, not one YAML spelling.
 // Both forms execute precisely the same target-owned glob and fail closed.
 const direct=/Full target-native test suite\n\s+run: npm test(?:\n|$)/.test(workflow);
 const captured=/Full target-native test suite\n\s+run: \|\n\s+set -o pipefail\n\s+npm test 2>&1 \| tee "\$RUNNER_TEMP\/ikant-native-test\.log"(?:\n|$)/.test(workflow);
 assert.equal(Number(direct)+Number(captured),1,'Native suite must execute once without masking failure');
 assert.equal((workflow.match(/^\s*(?:run: )?npm test(?: 2>&1 \| tee "\$RUNNER_TEMP\/ikant-native-test\.log")?\s*$/gm)??[]).length,1);
 assert.doesNotMatch(workflow,/continue-on-error:\s*true|npm test[^\n]*\|\|\s*true/);
 verifyFullHistory(workflow,'test');
 if(/^  roadmap-alignment:$/m.test(workflow))verifyFullHistory(workflow,'roadmap-alignment');
 assert.match(workflow,/node --test checks\/v4-independent-cognitive\.test\.mjs/);
 assert.match(workflow,/run: npm run falsify/);
 assert.match(workflow,/run: npm run atlas:check/);
 // VSC30 has been frozen to its original Git source. Current-core reruns
 // cannot claim equivalence to historically reviewed response bytes.
 assert.match(workflow,/node scripts\/v5-review-30-historical\.mjs --out=v5-reviewed-30-analysis\.json/);
 assert.match(historical,/const PIN='347a54d0e0fcd102a6975ff59df4a7163c56ca70'/);
 assert.match(historical,/const CORE='e714db3b09798772302f113786b321b7f2ca05cb'/);
 assert.match(historical,/assert\.equal\(git\('rev-parse',PIN\+'\^\{commit\}'\),PIN\)/);
 assert.match(historical,/assert\.equal\(git\('rev-parse',PIN\+':src\/core\.mjs'\),CORE\)/);
 assert.match(historical,/writeFileSync\(join\(wt,'src\/core\.mjs'\),bytes\)/);
 assert.match(historical,/const FACULTIES='053ae91ff40a344292fa84f72ff174b7ccf40da6'/);
 assert.match(historical,/assert\.equal\(git\('rev-parse',PIN\+':src\/faculties\.mjs'\),FACULTIES\)/);
 assert.match(historical,/writeFileSync\(join\(wt,'src\/faculties\.mjs'\),facultiesBytes\)/);
 assert.match(historical,/assert\.equal\(result\.source_blobs\.faculties,FACULTIES\)/);
 assert.match(workflow,/v5-reviewed-30-analysis\.json/);
 assert.match(workflow,/actions\/upload-artifact@v4/);
 for(const owner of ['e2e.test.mjs','pr3-contract.test.mjs','v5-v3-recovery.test.mjs',
  'v5-review-30.test.mjs','v5-causal-factorial.test.mjs','v5-crosswalk-audit.test.mjs']){
  assert.ok(owner.endsWith('.test.mjs')&&existsSync(new URL('../test/'+owner,import.meta.url)),
    'The native glob must include existing '+owner);
 }
 assert.doesNotMatch(workflow,/name: V5H native (?:e2e|PR3|S2|V5) batch/);
}

test('V5H CI keeps the complete target suite, independent gate and physical falsifiers',()=>{
 const workflow=readFileSync(new URL('../.github/workflows/ci.yml',import.meta.url),'utf8');
 const historical=readFileSync(new URL('../scripts/v5-review-30-historical.mjs',import.meta.url),'utf8');
 const pkg=JSON.parse(readFileSync(new URL('../package.json',import.meta.url),'utf8'));
 assert.equal(pkg.scripts.test,'node --test test/*.test.mjs');
 verifyNativeCiCoverage(workflow,historical);
});

test('V5H CI negative: logging must not mask failure; historical VSC30 pin cannot drift',()=>{
 const workflow=readFileSync(new URL('../.github/workflows/ci.yml',import.meta.url),'utf8');
 const historical=readFileSync(new URL('../scripts/v5-review-30-historical.mjs',import.meta.url),'utf8');
 const bad=[
  [workflow.replace('set -o pipefail','set +o pipefail'),historical],
  [workflow.replace('npm test 2>&1 | tee','npm test || true 2>&1 | tee'),historical],
  [mutateHistory(workflow,'test'),historical],
  ...(/^  roadmap-alignment:$/m.test(workflow)?[[mutateHistory(workflow,'roadmap-alignment'),historical]]:[]),
  [workflow.replace('node scripts/v5-review-30-historical.mjs','node scripts/v5-review-30.mjs'),historical],
  [workflow.replace('npm run falsify','npm run fake-green'),historical],
  [workflow,historical.replace("const CORE='e714db3b09798772302f113786b321b7f2ca05cb'","const CORE='0000000000000000000000000000000000000000'")],
  [workflow,historical.replace("const FACULTIES='053ae91ff40a344292fa84f72ff174b7ccf40da6'","const FACULTIES='0000000000000000000000000000000000000000'")],
  [workflow,historical.replace("writeFileSync(join(wt,'src/faculties.mjs'),facultiesBytes)","void facultiesBytes")],
 ];
 for(const [i,[altered,source]] of bad.entries())assert.throws(()=>verifyNativeCiCoverage(altered,source),undefined,'V5H mutant survived: '+i);
 assert.throws(()=>verifyNativeCiCoverage(mutateHistory(workflow,'test'),historical),/Full Git history required: test/);
 if(/^  roadmap-alignment:$/m.test(workflow))assert.throws(()=>verifyNativeCiCoverage(mutateHistory(workflow,'roadmap-alignment'),historical),/Full Git history required: roadmap-alignment/);
 verifyNativeCiCoverage(workflow,historical);
});

test('V5 docs: one canonical dossier, short legacy redirects, full machine evidence intact',()=>{
 const source=readFileSync(new URL('../docs/V5_CORA_SCIENTIFIC_HARDENING.md',import.meta.url),'utf8');
 const oldV5=readFileSync(new URL('../docs/V5_CORA_SEMANTIC_CAUSAL_DOD.md',import.meta.url),'utf8');
 const oldReview=readFileSync(new URL('../docs/V5_CORA_VSC_RE30.md',import.meta.url),'utf8');
 const readme=readFileSync(new URL('../README.md',import.meta.url),'utf8');
 for(const key of ['9 foglie','14 foglie','11 foglie','30/30','120 voti','26/30','29/30',
   'REFUTED_PROVIDER_NULL','BLOCKED_SOURCE','NOT_ATTESTED','TRACE_ONLY']){
  assert.ok(source.includes(key),'Missing DoD/evidence in canonical dossier: '+key);
 }
 for(const redirect of [oldV5,oldReview]){
  assert.ok(redirect.includes('V5_CORA_SCIENTIFIC_HARDENING.md'));
  assert.ok(redirect.length<1000,'Old documents must stay redirects');
 }
 assert.ok(readme.includes('docs/V5_CORA_SCIENTIFIC_HARDENING.md'));
 const docIndex=readFileSync(new URL('../docs/INDEX.md',import.meta.url),'utf8');
 assert.ok(docIndex.includes('checks/v5-reviewed-30.json'));
});
