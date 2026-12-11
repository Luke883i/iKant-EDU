import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {execFileSync,spawnSync} from 'node:child_process';
import {buildRelease} from '../scripts/k1-build.mjs';
import {verifyRelease} from '../scripts/k1-verify-build.mjs';
import {forgeOmittedTrackedSource} from '../scripts/k1-omission-falsifier.mjs';
const sha=()=>execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim();
const tree=()=>execFileSync('git',['rev-parse','HEAD^{tree}'],{encoding:'utf8'}).trim();
test('K1b: two clean same-Git-tree builds and exact source/SBOM archive readback', {timeout:45000},()=>{
 const first=mkdtempSync(join(tmpdir(),'ikant-k1-build-a-')),second=mkdtempSync(join(tmpdir(),'ikant-k1-build-b-'));
 try{
  const head=sha(),gitTree=tree();
  const a=buildRelease({outputDir:first,expectedHead:head,expectedTree:gitTree});
  const b=buildRelease({outputDir:second,expectedHead:head,expectedTree:gitTree});
  assert.equal(a.sha256,b.sha256,'deterministic binary digest across independent isolated builds');
  assert.deepEqual(readFileSync(join(first,'ikant-edu-runtime.tar.gz')),readFileSync(join(second,'ikant-edu-runtime.tar.gz')));
  const checked=verifyRelease({directory:first,expectedHead:head,expectedTree:gitTree});
  assert.equal(checked.status,'PASS_SCOPED_LOCAL_DIGEST_NOT_SIGNATURE');
  assert.equal(checked.third_party_npm_components,0);
  const manifest=JSON.parse(readFileSync(join(first,'ikant-edu-release-manifest.json'),'utf8'));
  for(const path of ['README.md','docs/COGNITIVE_RESPONSIBILITIES.md','docs/MCP_FIRST_DEVELOPER.md','docs/ROADMAP.md','contracts/documentation-reader-dod.json'])assert.ok(manifest.files.some(f=>f.path===path),'DOCUMENT_DISTRIBUTION_MISSING:'+path);
  assert.ok(!manifest.files.some(f=>f.path==='src/paired-llm.mjs'),'RESEARCH_COMPARATOR_NOT_RUNTIME');
  assert.ok(!manifest.files.some(f=>f.path==='src/shared-ux-projection.mjs'),'UX_COMPARATOR_NOT_RUNTIME');
  for(const path of ['src/oneshell.mjs','src/oneshell-visual.mjs','src/session-chat.mjs','src/server.mjs','src/k3-release-candidate.mjs'])assert.ok(manifest.files.some(f=>f.path===path),'PRODUCT_ROUTE_REQUIRED:'+path);
  assert.ok(manifest.files.some(f=>f.path==='src/core.mjs'),'PRODUCT_CORE_REQUIRED');
  const runtime=join(first,'runtime');execFileSync('mkdir',['-p',runtime]);execFileSync('tar',['-xzf',join(first,'ikant-edu-runtime.tar.gz'),'-C',runtime]);
  // Actual extracted artifact must never report success for a missing suite.
  for(const args of [['test'],['--ignore-scripts','test']]){
   const check=spawnSync('npm',args,{cwd:runtime,encoding:'utf8',timeout:15000});
   assert.equal(check.status,1,check.error?.message??check.stdout+check.stderr);
   assert.match(check.stderr,/CHECKOUT_TESTS_REQUIRED/);
   assert.doesNotMatch(check.stdout,/TAP version/);
  }
  const answer=execFileSync(process.execPath,['--input-type=module','-e',"import {navigateRepositoryDocumentation as read} from './src/core.mjs'; process.stdout.write(read('iKant documentation: reassessment'));"],{cwd:runtime,encoding:'utf8'});
  assert.match(answer,/Rehearse a suspended rule in isolation/);assert.match(answer,/never permission/);
  const bom=JSON.parse(readFileSync(join(first,'ikant-edu-sbom.cdx.json'),'utf8'));
  assert.equal(bom.bomFormat,'CycloneDX');assert.equal(bom.specVersion,'1.6');
  assert.equal(bom.components.length,0);
 }finally{rmSync(first,{recursive:true,force:true});rmSync(second,{recursive:true,force:true});}
});
test('K1b negative: altered archive/SBOM/manifest/evidence/HEAD/tree fail independent verifier',{timeout:45000},()=>{
 const dir=mkdtempSync(join(tmpdir(),'ikant-k1-malicious-'));
 try{
  const head=sha(),gitTree=tree();buildRelease({outputDir:dir,expectedHead:head,expectedTree:gitTree});
  const validate=()=>verifyRelease({directory:dir,expectedHead:head,expectedTree:gitTree});
  assert.ok(validate());
  const alter=(name,change,match)=>{
   const path=join(dir,name),original=readFileSync(path);
   try{writeFileSync(path,change(original));assert.throws(validate,match);}
   finally{writeFileSync(path,original);}
   assert.ok(validate());
  };
  alter('ikant-edu-runtime.tar.gz',buf=>{const b=Buffer.from(buf);b[100]^=1;return b;},/K1_VERIFY_ARTIFACT_DIGEST/);
  alter('ikant-edu-sbom.cdx.json',buf=>Buffer.concat([buf,Buffer.from(' ')]),/K1_VERIFY_SBOM_TAMPER/);
  alter('ikant-edu-release-manifest.json',buf=>Buffer.concat([buf,Buffer.from(' ')]),/K1_VERIFY_MANIFEST_TAMPER/);
  alter('ikant-edu-build-evidence.json',buf=>Buffer.from(buf.toString().replace(/"sha256": "[a-f0-9]{64}"/,'"sha256": "'+'0'.repeat(64)+'"')),/K1_VERIFY_ARTIFACT_DIGEST/);
  assert.throws(()=>verifyRelease({directory:dir,expectedHead:'0'.repeat(40),expectedTree:gitTree}),/K1_VERIFY_GIT_PIN_DRIFT/);
  assert.throws(()=>verifyRelease({directory:dir,expectedHead:head,expectedTree:'0'.repeat(40)}),/K1_VERIFY_GIT_PIN_DRIFT/);
  assert.throws(()=>buildRelease({outputDir:dir,expectedHead:'0'.repeat(40),expectedTree:gitTree}),/K1_BUILD_HEAD_DRIFT/);
 }finally{rmSync(dir,{recursive:true,force:true});}
});

test('K1b RED: omitted tracked source must fail even after recomputing all self-hashes',{timeout:45000},()=>{
 const dir=mkdtempSync(join(tmpdir(),'ikant-k1-omission-red-'));
 try{
  const head=sha(),gitTree=tree();
  buildRelease({outputDir:dir,expectedHead:head,expectedTree:gitTree});
  assert.equal(verifyRelease({directory:dir,expectedHead:head,expectedTree:gitTree}).status,'PASS_SCOPED_LOCAL_DIGEST_NOT_SIGNATURE');
  const forged=forgeOmittedTrackedSource(dir);
  assert.equal(forged.removed,'src/faculties.mjs');
  assert.throws(()=>verifyRelease({directory:dir,expectedHead:head,expectedTree:gitTree}),
   /K1_VERIFY_SOURCE_INVENTORY_MISMATCH/,
   'manifest and archive cannot omit a HEAD-owned source despite matching unsigned hashes');
 }finally{rmSync(dir,{recursive:true,force:true});}
});

test('K1b signing authority is distinct from local builder and impossible to self-attest',()=>{
 const c=JSON.parse(readFileSync(new URL('../contracts/k1-global-dod.json',import.meta.url),'utf8'));
 const b=c.leaves.find(x=>x.id==='B_INDEPENDENT');assert.equal(b.layer,'EXTERNAL');assert.equal(b.status,'BLOCKED_EXTERNAL');
 assert.equal(c.acceptance.global,'BLOCKED_EXTERNAL_PENDING_SIGNED_RECEIPT_AND_HUMAN_REVIEW');
 const y=readFileSync(new URL('../.github/workflows/k1-provenance.yml',import.meta.url),'utf8');
 for(const text of ['actions/attest@v4','attestations: write','id-token: write','gh attestation verify','--source-digest "$GITHUB_SHA"','--signer-workflow'])assert.ok(y.includes(text));
});
