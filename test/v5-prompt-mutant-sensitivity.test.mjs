import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,existsSync,mkdtempSync,mkdirSync,writeFileSync,rmSync} from 'node:fs';
import {spawnSync} from 'node:child_process';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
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
 assert.equal((job.match(/^\s*-\s+uses: actions\/checkout@11d5960a326750d5838078e36cf38b85af677262\s*$/gm)??[]).length,1,'Checkout owner: '+id);
 assert.equal((job.match(/^\s*fetch-depth:\s*0\s*$/gm)??[]).length,1,'Full Git history required: '+id);
 assert.equal((job.match(/^\s*fetch-depth:/gm)??[]).length,1,'Ambiguous Git history: '+id);
}
function mutateHistory(workflow,id){
 const before=jobBody(workflow,id);
 const after=before.replace('fetch-depth: 0','fetch-depth: 1');
 assert.notEqual(after,before,'History mutation did not change owner: '+id);
 return workflow.replace(before,after);
}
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
function verifyNativeCiCoverage(workflow,historical){
 // Historical V5H protected the *execution* of npm test, not one YAML spelling.
 // Both forms execute precisely the same target-owned glob and fail closed.
 const direct=/Full target-native test suite\n\s+run: npm test(?:\n|$)/.test(workflow);
 const captured=/Full target-native test suite\n\s+run: \|\n\s+set -o pipefail\n\s+npm test 2>&1 \| tee "\$RUNNER_TEMP\/ikant-native-test\.log"(?:\n|$)/.test(workflow);
 assert.equal(Number(direct)+Number(captured),1,'Native suite must execute once without masking failure');
 assert.equal((workflow.match(/^\s*(?:run: )?npm test(?: 2>&1 \| tee "\$RUNNER_TEMP\/ikant-native-test\.log")?\s*$/gm)??[]).length,1);
 assert.doesNotMatch(votingSource(workflow),/continue-on-error:\s*true|npm test[^\n]*\|\|\s*true/);
 if(workflow.includes('AEB prepare source-owned')||workflow.includes('ikant-native-exit')||workflow.includes('codes=("${PIPESTATUS[@]}")')){
  assert.match(workflow,/npm test 2>&1 \| tee "\$RUNNER_TEMP\/ikant-native-test\.log"\n\s+codes=\("\$\{PIPESTATUS\[@\]\}"\)\n[^\n]+ikant-native-exit[^\n]*\n\s+exit "\$\(\(codes\[1\] != 0 \? codes\[1\] : codes\[0\]\)\)"\n\s+shell: bash \{0\}/);
 }
 verifyFullHistory(workflow,'test');
 if(/^  roadmap-alignment:$/m.test(workflow))verifyFullHistory(workflow,'roadmap-alignment');
 assert.match(workflow,/node --test checks\/v4-independent-cognitive\.test\.mjs/);
 const physicalDirect=/run: npm run falsify(?:\n|$)/.test(workflow);
 const physicalCaptured=/run: \|\n\s+npm run falsify\n\s+code=\$\?\n[^\n]+ikant-falsify-exit[^\n]*\n\s+exit "\$code"\n\s+shell: bash \{0\}/.test(workflow);
 assert.equal(Number(physicalDirect)+Number(physicalCaptured),1,'Physical campaign must retain its original vote');
 assert.equal((workflow.match(/^\s*(?:run: )?npm run falsify\s*$/gm)??[]).length,1);
 assert.doesNotMatch(workflow,/node test\/falsify\.mjs\s*>.*ikant-falsify\.log/);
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
 const uploadRefs=[...workflow.matchAll(/uses:\s*actions\/upload-artifact@([^\s]+)/g)].map(m=>m[1]);
 assert.ok(uploadRefs.length>0,'Upload evidence owner missing');
 assert.ok(uploadRefs.every(ref=>ref==='ea165f8d65b6e75b540449e92b4886f43607fa02'),'Upload evidence must use verified Action revision');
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
 assert.equal(pkg.scripts.test,"node -e \"const fs=require('node:fs');if(!fs.existsSync('test')||!fs.lstatSync('test').isDirectory()||!fs.readdirSync('test',{withFileTypes:true}).some(f=>f.isFile()&&f.name.endsWith('.test.mjs'))){console.error('CHECKOUT_TESTS_REQUIRED');process.exit(1)}\" && node --test test/*.test.mjs");
 verifyNativeCiCoverage(workflow,historical);
});

test('V5H test command refuses vacuous discovery and preserves actual voting exit', {timeout:30000},()=>{
 const dir=mkdtempSync(join(tmpdir(),'ikant-test-command-'));
 try{
  const pkg=readFileSync(new URL('../package.json',import.meta.url));
  writeFileSync(join(dir,'package.json'),pkg);
  // Do not inherit Node's parent test-runner IPC context into a standalone npm invocation.
  const env={...process.env};delete env.NODE_TEST_CONTEXT;
  const run=()=>spawnSync('npm',['--ignore-scripts','test'],{cwd:dir,env,encoding:'utf8',timeout:10000});
  const rejectsEmpty=()=>{const r=run();assert.equal(r.status,1,r.error?.message??r.stdout+r.stderr);assert.match(r.stderr,/CHECKOUT_TESTS_REQUIRED/);assert.doesNotMatch(r.stdout,/TAP version/);};
  rejectsEmpty();
  mkdirSync(join(dir,'test'));rejectsEmpty();
  mkdirSync(join(dir,'test','nested'));writeFileSync(join(dir,'test','nested','ignored.test.mjs'),'throw Error("NOT_DISCOVERED");');rejectsEmpty();
  const a=join(dir,'test','a.test.mjs'),b=join(dir,'test','b.test.mjs');
  writeFileSync(a,"import test from 'node:test';test('a',()=>{});");
  writeFileSync(b,"import test from 'node:test';test('b',()=>{});");
  const good=run();assert.equal(good.status,0,good.stdout+good.stderr);assert.match(good.stdout,/# tests 2\b/);assert.match(good.stdout,/# pass 2\b/);
  writeFileSync(b,"import test from 'node:test';test('b',()=>{throw Error('NEGATIVE_VOTE')});");
  const bad=run();assert.equal(bad.status,1,bad.stdout+bad.stderr);assert.match(bad.stdout,/NEGATIVE_VOTE/);assert.match(bad.stdout,/# fail 1\b/);
 }finally{rmSync(dir,{recursive:true,force:true});}
});

test('V5H CI negative: logging must not mask failure; historical VSC30 pin cannot drift',()=>{
 const workflow=readFileSync(new URL('../.github/workflows/ci.yml',import.meta.url),'utf8');
 const historical=readFileSync(new URL('../scripts/v5-review-30-historical.mjs',import.meta.url),'utf8');
 const bad=[
  [workflow.replace('set -o pipefail','set +o pipefail'),historical],
  [workflow.replace('npm test 2>&1 | tee','npm test || true 2>&1 | tee'),historical],
  [mutateHistory(workflow,'test'),historical],
  [workflow.replaceAll('actions/checkout@11d5960a326750d5838078e36cf38b85af677262','actions/checkout@v4'),historical],
  [workflow.replaceAll('actions/checkout@11d5960a326750d5838078e36cf38b85af677262','actions/checkout@'+'0'.repeat(40)),historical],
  [workflow.replaceAll('actions/upload-artifact@ea165f8d65b6e75b540449e92b4886f43607fa02','actions/upload-artifact@v4'),historical],
  [workflow.replaceAll('actions/upload-artifact@ea165f8d65b6e75b540449e92b4886f43607fa02','actions/upload-artifact@'+'0'.repeat(40)),historical],
  ...(/^  roadmap-alignment:$/m.test(workflow)?[[mutateHistory(workflow,'roadmap-alignment'),historical]]:[]),
  [workflow.replace('node scripts/v5-review-30-historical.mjs','node scripts/v5-review-30.mjs'),historical],
  [workflow.replace('npm run falsify','npm run fake-green'),historical],
  ...(workflow.includes('AEB prepare source-owned')?[
   [workflow.replace('exit "$((codes[1] != 0 ? codes[1] : codes[0]))"','exit 0'),historical],
   [workflow.replace('exit "$code"','exit 0'),historical],
   [workflow.replace("vars.IKANT_AEB_EXPORT == '1'","vars.IKANT_AEB_EXPORT != '1'"),historical],
   [workflow.replace('      - name: Full target-native test suite','      - name: Full target-native test suite\n        continue-on-error: true'),historical]
  ]:[]),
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

test('AEB exact source registry, exclusive capture and 10000 adverse contexts', {timeout:30000},()=>{
 const r=spawnSync('python3',['-I','-B',new URL('./aoa-retain-test.py',import.meta.url).pathname,new URL('../scripts/aoa-retain.py',import.meta.url).pathname],{encoding:'utf8',timeout:25000});
 assert.equal(r.status,0,r.error?.message??r.stderr);
 const result=JSON.parse(r.stdout);
 assert.equal(result.adverse_transactions_rejected,10000);
 assert.equal(result.native_capture_controls,4);
 assert.equal(result.pipeline_controls,12);
 assert.equal(result.raw_only_large_capture,1);
 assert.equal(result.authority,0);
});
