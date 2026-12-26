import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,mkdtempSync,mkdirSync,cpSync,rmSync,readdirSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {execFileSync,spawnSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {gzipSync} from 'node:zlib';
import {buildRelease} from '../scripts/k1-build.mjs';
import {buildFromGit} from '../scripts/build-session-handoff.mjs';
import {verifyRelease,collectEvidenceIndex,verifyEvidenceIndex,checkEvidenceArchive} from '../scripts/k1-verify-build.mjs';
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
  const runtime=join(first,'runtime');execFileSync('mkdir',['-p',runtime]);execFileSync('tar',['-xzf',join(first,'ikant-edu-runtime.tar.gz'),'-C',runtime]);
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
 const expectedPins={"actions/checkout@11d5960a326750d5838078e36cf38b85af677262": 4, "actions/setup-node@49933ea5288caeca8642d1e84afbd3f7d6820020": 4, "actions/upload-artifact@ea165f8d65b6e75b540449e92b4886f43607fa02": 2, "actions/download-artifact@d3f86a106a0bac45b974a628896c90dbdf5c8093": 1, "actions/attest@1e69f48acb82d1966a394da916b4c1698aa569d6": 1};
 const uses=[...y.matchAll(/^\s*(?:-\s+)?uses:\s*([^\s#]+)\s*$/gm)].map(m=>m[1]);
 assert.deepEqual(Object.fromEntries(Object.keys(expectedPins).map(p=>[p,uses.filter(u=>u===p).length])),expectedPins,'K1_ACTION_PIN_DRIFT');
 assert.equal(uses.length,Object.values(expectedPins).reduce((a,b)=>a+b,0),'K1_ACTION_INVENTORY_DRIFT');
 assert.equal(c.leaves.find(x=>x.id==='B_SIGNATURE').test,'actions/attest@1e69f48acb82d1966a394da916b4c1698aa569d6','K1_SIGNER_CONTRACT_DRIFT');
 const signing=y.split('  k1-oidc-signed-provenance:\n')[1]?.split('  distributed-build-verification:\n')[0];
 const readOnly=y.split('  k1-reproducibility-and-denials:\n')[1]?.split('  k1-oidc-signed-provenance:\n')[0];
 const verification=y.split('  distributed-build-verification:\n')[1]?.split('  k1-failure-witness:\n')[0];
 const monitor=y.split('  living-sbom-monitor:\n')[1];
 assert.ok(signing&&readOnly&&verification&&monitor,'K1_JOB_BOUNDARY_DRIFT');
 const jobUses=x=>[...x.matchAll(/^\s*(?:-\s+)?uses:\s*([^\s#]+)\s*$/gm)].map(m=>m[1]);
 const checkout='actions/checkout@11d5960a326750d5838078e36cf38b85af677262',setup='actions/setup-node@49933ea5288caeca8642d1e84afbd3f7d6820020';
 const signer='actions/attest@1e69f48acb82d1966a394da916b4c1698aa569d6',upload='actions/upload-artifact@ea165f8d65b6e75b540449e92b4886f43607fa02',download='actions/download-artifact@d3f86a106a0bac45b974a628896c90dbdf5c8093';
 assert.deepEqual(jobUses(readOnly),[checkout,setup],'K1_READ_ONLY_ACTION_DRIFT');
 assert.deepEqual(jobUses(signing),[checkout,setup,signer,upload],'K1_SIGNING_ACTION_DRIFT');
 assert.deepEqual(jobUses(verification),[checkout,setup,download],'K1_VERIFY_ACTION_DRIFT');
 assert.deepEqual(jobUses(monitor),[checkout,setup,upload],'K1_MONITOR_ACTION_DRIFT');
 for(const x of [readOnly,signing,verification,monitor])assert.match(x,/uses: actions\/setup-node@49933ea5288caeca8642d1e84afbd3f7d6820020\n        with:\n          node-version-file: '\.node-version'/,'K1_RUNTIME_PIN_DRIFT');
 assert.match(signing,/^          subject-path: dist\/ikant-edu-runtime\.tar\.gz$/m,'K1_ATTESTATION_SUBJECT_DRIFT');
 assert.match(verification,/^    needs: k1-oidc-signed-provenance$/m,'K1_DISTRIBUTION_DEPENDENCY_DRIFT');
 assert.match(signing,/^    if: github\.event_name == 'push'$/m,'K1_PUSH_AUTHORITY_DRIFT');
 assert.match(verification,/^    if: github\.event_name == 'push'$/m,'K1_VERIFY_EVENT_DRIFT');
 for(const x of [readOnly,verification,monitor])assert.doesNotMatch(x,/^\s+(?:id-token|attestations): write\s*$/m,'K1_READ_ONLY_AUTHORITY_DRIFT');
 for(const text of ['attestations: write','id-token: write','gh attestation verify','--source-digest "$GITHUB_SHA"','--signer-workflow'])assert.ok(signing.includes(text));
 assert.ok(verification.includes('gh attestation verify'));
 assert.match(readOnly,/bfc8b2538da86fe239bc53658bbb63c1c8c510a293c1e6891aa5bea5d3c58746/);
 assert.match(readOnly,/validate --input-file .* --input-version v1_6 --fail-on-errors/);
 assert.match(readOnly,/npm audit --omit=dev --audit-level=high --json/);
 const handoff=readFileSync(new URL('../.github/workflows/session-handoff.yml',import.meta.url),'utf8');
 for(const required of ['--field-lock="$RUNNER_TEMP/joined-field/source-lock.json"','--source-ref "$GITHUB_REF"','--source-digest "$GITHUB_SHA"','k1-received.zip','attestations: read'])assert.ok(handoff.includes(required),'JOIN_REQUIRED:'+required);
 assert.doesNotMatch(handoff,/^\s+(?:id-token|attestations): write\s*$/m);
});


// Real archive fixtures, recompute UNSIGNED hashes only. Never forge attestations.
const k1Hash=b=>createHash('sha256').update(b).digest('hex');
const k1JSON=x=>JSON.stringify(x,null,2)+'\n';
function rehashFixture(directory,change){
 const stage=mkdtempSync(join(tmpdir(),'k1-rehash-'));
 try{
  const archive=join(directory,'ikant-edu-runtime.tar.gz');
  execFileSync('tar',['-xzf',archive,'-C',stage]);
  const sbom=join(stage,'release/sbom.cdx.json'),manifest=join(stage,'release/manifest.json');
  const evidenceFile=join(directory,'ikant-edu-build-evidence.json');
  const b=JSON.parse(readFileSync(sbom)),m=JSON.parse(readFileSync(manifest)),e=JSON.parse(readFileSync(evidenceFile));
  change({b,m,e,stage});
  const sb=Buffer.from(k1JSON(b));
  if(m.sbom.sha256!=='0'.repeat(64))m.sbom.sha256=k1Hash(sb);
  const mb=Buffer.from(k1JSON(m));
  writeFileSync(sbom,sb);writeFileSync(manifest,mb);
  writeFileSync(join(directory,'ikant-edu-sbom.cdx.json'),sb);writeFileSync(join(directory,'ikant-edu-release-manifest.json'),mb);
  const gz=gzipSync(execFileSync('tar',['--format=ustar','--sort=name','--mtime=@0','--owner=0','--group=0','--numeric-owner','--mode=u=rwX,go=rX','-cf','-','-C',stage,'.'],{maxBuffer:48_000_000}),{level:9,mtime:0});
  writeFileSync(archive,gz);Object.assign(e,{sha256:k1Hash(gz),manifest_sha256:k1Hash(mb),sbom_sha256:k1Hash(sb)});writeFileSync(evidenceFile,k1JSON(e));
 }finally{rmSync(stage,{recursive:true,force:true});}
}
test('K1b semantic regression: coherent unsigned metadata is not authority',{timeout:45000},()=>{
 const scratch=mkdtempSync(join(tmpdir(),'k1-metadata-cases-'));
 try{
  const head=sha(),gitTree=tree(),base=join(scratch,'base');buildRelease({outputDir:base,expectedHead:head,expectedTree:gitTree});
  assert.ok(verifyRelease({directory:base,expectedHead:head,expectedTree:gitTree}));
  const cases=[
   ['name',({b})=>b.metadata.component.name='other-product',/SBOM_EXACT_CLAIM/],
   ['version',({b})=>b.metadata.component.version='9.9.9',/SBOM_EXACT_CLAIM/],
   ['type',({b})=>b.metadata.component.type='library',/SBOM_EXACT_CLAIM/],
   ['nested',({b})=>b.metadata.component.components=[{type:'library',name:'fixture',version:'1.0.0'}],/SBOM_EXACT_CLAIM/],
   ['license',({b})=>b.metadata.component.licenses=[{license:{id:'MIT'}}],/SBOM_EXACT_CLAIM/],
   ['inventory-hash',({b})=>b.metadata.component.properties.find(p=>p.name==='ikant:source:inventory:sha256').value='0'.repeat(64),/SBOM_EXACT_CLAIM/],
   ['generator',({b})=>b.metadata.tools.components[0].version='0'.repeat(40),/SBOM_EXACT_CLAIM/],
   ['fake-author',({b})=>b.metadata.properties.find(p=>p.name==='ikant:author').value='VERIFIED',/SBOM_EXACT_CLAIM/],
   ['fake-time',({b})=>b.metadata.timestamp='2000-01-01T00:00:00Z',/SBOM_EXACT_CLAIM/],
   ['pointer',({m})=>m.sbom.path='other.json',/MANIFEST_SCOPE_BINDING/],
   ['digest',({m})=>m.sbom.sha256='0'.repeat(64),/MANIFEST_SCOPE_BINDING/],
   ['deployment',({m})=>m.artifact_kind='DEPLOYED',/MANIFEST_SCOPE_BINDING/],
   ['repository',({m})=>m.source.repository='other/repository',/MANIFEST_SCOPE_BINDING/]
  ];
  for(const [name,change,error] of cases){const dir=join(scratch,name);cpSync(base,dir,{recursive:true});rehashFixture(dir,change);assert.throws(()=>verifyRelease({directory:dir,expectedHead:head,expectedTree:gitTree}),error,name);}
 }finally{rmSync(scratch,{recursive:true,force:true});}
});
test('K1b zero-NPM declaration regression: reject drift in pinned Git inputs',{timeout:90000},()=>{
 const scratch=mkdtempSync(join(tmpdir(),'k1-declaration-cases-'));
 const clone=join(scratch,'repo');
 const git=(...args)=>execFileSync('git',args,{cwd:clone,encoding:'utf8'}).trim();
 const cli=(script,args)=>spawnSync(process.execPath,['scripts/'+script,...args],{cwd:clone,encoding:'utf8',timeout:30000});
 const pins=()=>['--expected-head='+git('rev-parse','HEAD'),'--expected-tree='+git('rev-parse','HEAD^{tree}')];
 try{
  execFileSync('git',['clone','--quiet','--shared','--no-checkout',process.cwd(),clone]);git('checkout','--detach',sha());
  const baseHead=git('rev-parse','HEAD'),base=join(scratch,'base');
  assert.equal(cli('k1-build.mjs',['--out='+base,...pins()]).status,0);
  for(const [label,path,key,value] of [
   ['dev','package.json','devDependencies',{fixture:'1.0.0'}],['peer','package.json','peerDependencies',{fixture:'1.0.0'}],
   ['bundled','package.json','bundledDependencies',['fixture']],['workspace','package.json','workspaces',['fixture/*']],
   ['root-dependency','package-lock.json','dependencies',{fixture:'1.0.0'}],['root-version','package-lock.json','version','9.9.9']
  ]){
   git('reset','--hard',baseHead);const file=join(clone,path),j=JSON.parse(readFileSync(file));
   (path==='package.json'?j:j.packages[''])[key]=value;const raw=Buffer.from(k1JSON(j));writeFileSync(file,raw);git('add',path);git('-c','user.name=K1 synthetic fixture','-c','user.email=fixture@example.invalid','commit','-qm',label);
   const head=git('rev-parse','HEAD'),tree=git('rev-parse','HEAD^{tree}');const rejected=cli('k1-build.mjs',['--out='+join(scratch,'denied-'+label),...pins()]);assert.equal(rejected.status,1,label);assert.match(rejected.stderr,/K1_BUILD_LOCK_POLICY_DRIFT/,label);
   // Independently construct a coherent artifact for that fixture Git tree, without installing packages.
   const dir=join(scratch,label);cpSync(base,dir,{recursive:true});rehashFixture(dir,({m,e,stage})=>{writeFileSync(join(stage,path),raw);Object.assign(m.files.find(x=>x.path===path),{sha256:k1Hash(raw),size:raw.length});Object.assign(m.source,{head,tree});Object.assign(e.source,{head,tree});});
   const verified=cli('k1-verify-build.mjs',['--out='+dir,...pins()]);assert.equal(verified.status,1,label);assert.match(verified.stderr,/K1_VERIFY_SBOM_LOCK_MISMATCH/,label);
  }
 }finally{rmSync(scratch,{recursive:true,force:true});}
});

// Ref identity is enforced by gh on the signed certificate, not a local label.
// This native source oracle does not pretend to replay Sigstore.
test('K1 source-channel and supply-chain guard: pinned actions and actual ref on every signed check',()=>{
 const dir=new URL('../.github/workflows/',import.meta.url);
 const y=readFileSync(new URL('k1-provenance.yml',dir),'utf8');
 const logical=y.replace(/\\\n\s*/g,' ');
 const calls=logical.split('\n').filter(l=>l.includes('gh attestation verify '));
 assert.equal(calls.length,8,'K1_REF_VERIFY_CALL_COUNT');
 assert.equal(calls.filter(l=>l.includes('--source-ref "$GITHUB_REF"')).length,6,'K1_EXPECTED_REF_LOSS');
 const wrong=calls.filter(l=>l.includes('--source-ref "$wrong_ref"'));
 assert.equal(wrong.length,2,'K1_WRONG_REF_ORACLE_LOSS');
 for(const l of wrong){assert.ok(l.includes('--source-digest "$GITHUB_SHA"')&&l.includes('if gh attestation verify')&&l.includes('then'),'K1_WRONG_REF_NOT_SAME_SUBJECT');}
 assert.equal(y.split('echo \'K1_WRONG_SOURCE_REF_ADMITTED\'; exit 1').length,3,'K1_WRONG_REF_NOT_DENIED');
 assert.match(y,/if \[\[ "\$GITHUB_REF" == 'refs\/heads\/main' \]\]; then\s+echo 'MAIN_SOURCE_REF_VERIFIED_NOT_RELEASED'\s+else\s+echo 'CANDIDATE_SOURCE_REF_VERIFIED_NOT_RELEASED'/,'K1_CHANNEL_FALSE_PROMOTION');
 for(const name of readdirSync(dir).filter(n=>/\.ya?ml$/.test(n))){
  const src=readFileSync(new URL(name,dir),'utf8');
  for(const [,u] of src.matchAll(/^\s*(?:-\s+)?uses:\s*([^\s#]+).*$/gm)){
   if(u.startsWith('./'))continue;
   assert.match(u,/^[^@]+@[a-f0-9]{40}$/,'MUTABLE_ACTION:'+name+':'+u);
  }
 }
});

// Independent cross-profile witness and counterexamples: same unsigned hashes are not enough.
test('K1b joined composition regression: exact source profiles, build materials and no authority',{timeout:90000},()=>{
 const scratch=mkdtempSync(join(tmpdir(),'k1-composition-'));
 try{
  const head=sha(),gitTree=tree(),base=join(scratch,'base');buildRelease({outputDir:base,expectedHead:head,expectedTree:gitTree});
  const m=JSON.parse(readFileSync(join(base,'ikant-edu-release-manifest.json'))),c=m.composition;
  const f=buildFromGit({fieldHost:true}),lock=join(scratch,'source-lock.json');writeFileSync(lock,f.payload.get('source-lock.json'));
  const fieldPaths=[...f.payload.keys()].filter(p=>p!=='source-lock.json');
  assert.equal(c.field.source_lock_sha256,k1Hash(readFileSync(lock)));
  assert.equal(c.field.profile,'FIELD3_HOST_EXTENSION/3');assert.equal(c.field.source_files,fieldPaths.length);
  assert.equal(c.field.shared,fieldPaths.filter(p=>m.files.some(x=>x.path===p)).length);
  assert.equal(c.field.k1_only+c.field.shared,m.files.length);assert.equal(c.field.field_only+c.field.shared,fieldPaths.length);
  const workflows=execFileSync('git',['ls-tree','-r','--name-only',head,'--','.github/workflows'],{encoding:'utf8'}).trim().split('\n');
  for(const path of [...workflows,'.node-version','render.yaml','contracts/architecture-census-receipt.json','contracts/k1-global-dod.json','contracts/canonical-roadmap.json','scripts/k1-build.mjs','scripts/k1-verify-build.mjs','scripts/build-session-handoff.mjs','scripts/architecture-census.mjs','contracts/m2-security-protocol.json','contracts/product-delivery.json','scripts/ikcp.mjs','docs/IKCP_CONTRACT_PIN.md','docs/ONESHELL_NATIVE_MANIFESTATION_CLOSURE.md','test/ikcp.test.mjs','test/oneshell-native-manifestation-test.py','test/oneshell-native-manifestation.test.mjs','test/oneshell-133-distribution-test.py'])assert.ok(c.materials.some(x=>x.path===path),'COMPOSITION_MATERIAL_MISSING:'+path);
  for(const row of c.materials){assert.equal(row.git_blob,execFileSync('git',['rev-parse',head+':'+row.path],{encoding:'utf8'}).trim());assert.equal(row.sha256,k1Hash(execFileSync('git',['show',head+':'+row.path])));}
  const refs=workflows.flatMap(p=>readFileSync(p,'utf8').split('\n').map(l=>l.trim()).filter(l=>l.startsWith('- uses:')||l.startsWith('uses:')).map(l=>l.split('uses:')[1].trim().split(/\s/)[0]));
  assert.equal(c.actions.refs.reduce((n,x)=>n+x.occurrences,0),refs.length);for(const ref of new Set(refs))assert.equal(c.actions.refs.find(x=>x.ref===ref)?.occurrences,refs.filter(x=>x===ref).length);
  assert.deepEqual(c.boundaries.map(x=>x.id),['node-sqlite','python-os','git-tar-gzip','github-sigstore','chatgpt-host','openai-provider','render-mcp','identity-consent','state-recovery','turn-diary','release-review']);
  assert.ok(c.boundaries.every(x=>x.observed==='NOT_ATTESTED'));assert.equal(c.external.length,7);assert.ok(c.external.includes('independent-native-client-observation-and-delivery-rights'));assert.ok(c.boundaries.find(x=>x.id==='chatgpt-host').owners.includes('scripts/host-brand-plan.py'));assert.equal(c.authority,0);assert.equal(c.release,'NOT_AUTHORIZED');assert.equal(c.compliance,'NOT_ATTESTED');assert.equal(c.toolchain.actual,'NOT_ATTESTED_BY_BUILDER');
  assert.ok(verifyRelease({directory:base,expectedHead:head,expectedTree:gitTree,receivedFieldLock:lock}));
  writeFileSync(lock,Buffer.concat([readFileSync(lock),Buffer.from(' ')]));assert.throws(()=>verifyRelease({directory:base,expectedHead:head,expectedTree:gitTree,receivedFieldLock:lock}),/COMPOSITION_RECEIVED_FIELD_LOCK/);
  writeFileSync(lock,f.payload.get('source-lock.json'));assert.ok(verifyRelease({directory:base,expectedHead:head,expectedTree:gitTree,receivedFieldLock:lock}));
  const cases=[['omission',x=>delete x.composition],['field',x=>x.composition.field.source_lock_sha256='0'.repeat(64)],['partition',x=>x.composition.field.shared++],['material',x=>x.composition.materials.pop()],['material-digest',x=>x.composition.materials[0].sha256='0'.repeat(64)],['action',x=>x.composition.actions.refs[0].ref='actions/checkout@v4'],['toolchain',x=>x.composition.toolchain.actual='VERIFIED'],['service',x=>x.composition.boundaries.splice(5,1)],['external',x=>x.composition.external.pop()],['authority',x=>x.composition.authority=1],['release',x=>x.composition.release='AUTHORIZED'],['compliance',x=>x.composition.compliance='CERTIFIED']];
  for(const [name,change] of cases){const dir=join(scratch,name);cpSync(base,dir,{recursive:true});rehashFixture(dir,({m})=>change(m));assert.throws(()=>verifyRelease({directory:dir,expectedHead:head,expectedTree:gitTree}),/COMPOSITION_EXACT_CLAIM/,name);}
 }finally{rmSync(scratch,{recursive:true,force:true});}
});

// Accountability evidence-index tests; existing K1 oracles above unchanged.
{
const collect=collectEvidenceIndex,verifyIndex=verifyEvidenceIndex,checkArchive=checkEvidenceArchive;
// Independently specified minimal positive/negative fixture, never a live readback.
const repo='Luke883i/iKant-EDU', rid=1468990474, head='a'.repeat(40), tree='b'.repeat(40), now=Date.parse('2026-12-24T20:00:00Z');
const plan=[
 ['ci.yml', [['test',['Full target-native test suite','Original physical mutation campaign','K3 release candidate physical source falsifiers','K1b physical release verifier falsifiers','Architecture complete source census, named objects and dependency DAG']],['Roadmap alignment governance',['Native comparator and physical counterexamples','Verify committed roadmap reconciliation against actual PR base']],['M2 official SDK v2 interoperability',['M2 official SDK v2 client interoperability (synthetic token, loopback only)']]]],
 ['k1-provenance.yml',[['K1 exact-tree deterministic build and tamper oracles',['K1 native receipt, build and negative tests','Validate source SBOM against official CycloneDX schema and reject invalid fixture','Bounded npm vulnerability check (not runtime or service coverage)','K1 receipt physical mutants','K1 build verifier physical mutants']],['K1 GitHub OIDC signed artifact and independent Sigstore verifier',['Generate trusted Sigstore-backed SLSA v1 provenance','Verify actual signed artifact + signer workflow + source SHA','Tampered subject and foreign source digest MUST be refused']],['Verify distributed signed runtime in separate runner',['Verify received archive, manifest and SBOM against exact Git tree','Verify received subject and trusted signer without signing authority']]]],
 ['product-delivery.yml',[['delivery-oracles',['Product delivery native AND gate','Product delivery physical source falsification']]]],
 ['session-handoff.yml',[['Verify downloaded conversation package and execute local session',['Download exact artifact bytes and check independent metadata','Received package exact Git bytes and native Node journey','Join actual received FIELD and signed K1 from the same source ref','Received reconvergence, diary revocation and physical falsifiers']]]]
];
const ok={status:'completed',conclusion:'success'}, time='2026-12-24T19:00:00Z', until='2027-01-07T18:57:31Z';
const page=(key,a)=>[{total_count:a.length,[key]:a}];
function fixture(){
 const runs=plan.map(([path],i)=>({id:i+100,path:'.github/workflows/'+path,workflow_id:1000+i,run_attempt:1,head_sha:head,head_branch:'main',event:'push',repository:{full_name:repo,id:rid},head_repository:{full_name:repo,id:rid},updated_at:time,...ok}));
 const jobs=Object.fromEntries(plan.map(([p,js],i)=>[i+100,js.map(([name,steps],j)=>({id:(i+1)*1000+j,head_sha:head,run_id:i+100,run_attempt:1,name,...ok,steps:steps.map(name=>({name,...ok}))}))]));
 const artifacts={101:[{id:500,name:'k1-source-runtime-bundle',digest:'sha256:'+'1'.repeat(64),expired:false,expires_at:until,size_in_bytes:1000,workflow_run:{id:101,repository_id:rid,head_repository_id:rid,head_branch:'main',head_sha:head}}],103:[{id:501,name:'ikant-session-'+head,digest:'sha256:'+'2'.repeat(64),expired:false,expires_at:until,size_in_bytes:1000,workflow_run:{id:103,repository_id:rid,head_repository_id:rid,head_branch:'main',head_sha:head}}]};
 const state={runs,jobs,artifacts,refs:0,lists:0,refHead:head};
 state.api=(path,paginated=false)=>{
  assert.ok(path.startsWith('repos/'+repo+'/'));path=path.slice(('repos/'+repo+'/').length);
  if(path==='git/ref/heads/main'){state.refs++;return {ref:'refs/heads/main',object:{type:'commit',sha:state.refHead}}}
  if(path==='git/commits/'+head)return {sha:head,tree:{sha:tree}};
  if(path.startsWith('actions/runs?')){assert.ok(paginated);state.lists++;return page('workflow_runs',structuredClone(runs))}
  let m=/^actions\/runs\/(\d+)$/.exec(path);if(m)return structuredClone(runs.find(r=>r.id===Number(m[1])));
  m=/^actions\/runs\/(\d+)\/attempts\/(\d+)\/jobs\?per_page=100$/.exec(path);if(m){assert.ok(paginated);return page('jobs',structuredClone(jobs[m[1]]))}
  m=/^actions\/runs\/(\d+)\/artifacts\?per_page=100$/.exec(path);if(m){assert.ok(paginated);return page('artifacts',structuredClone(artifacts[m[1]]))}
  throw Error('unexpected path '+path);
 };return state;
}
const read=(f=fixture(),t=now)=>collect({head,api:f.api,now:t});
const gap=(f,expected)=>{const a=read(f);assert.equal(a.status,'INCOMPLETE');assert.ok(a.gaps.some(x=>x.startsWith(expected)),JSON.stringify(a.gaps));assert.throws(()=>verifyIndex(a,a),/REPLAY_INCOMPLETE/)};
test('01 scoped positive, external AND preserved, no metadata promoted to byte or legal evidence',()=>{let a=read();assert.equal(a.status,'PASS_SCOPED_HOST_READBACK');assert.equal(a.runs.length,4);assert.equal(a.external.authority,0);assert.equal(a.external.compliance,'NOT_ATTESTED');assert.equal(a.external.independent_acceptance,'BLOCKED_EXTERNAL');assert.equal(a.external.release,'NOT_AUTHORIZED');assert.equal(a.external.open.length,7);assert.equal(a.artifact_bytes,'NOT_RUN');assert.ok(verifyIndex(a,read(fixture(),now+1000)));});
test('02 exact main ref and tree required',()=>{let f=fixture();f.refHead='c'.repeat(40);assert.throws(()=>read(f),/MAIN_PIN/);f=fixture();let orig=f.api;f.api=(p,q)=>{if(p.endsWith('git/ref/heads/main')&&f.refs===0){f.refs++;return {ref:'refs/heads/main',object:{type:'commit',sha:'c'.repeat(40)}}}return orig(p,q)};assert.throws(()=>read(f),/MAIN_PIN/);f=fixture();const a=f.api;f.api=(p,q)=>p.includes('git/commits/')?{sha:head,tree:{sha:'wrong'}}:a(p,q);assert.throws(()=>read(f),/TREE_PIN/)});
test('03 missing, duplicate and unexpected workflow cannot pass',()=>{let f=fixture();f.runs.pop();gap(f,'RUN_CARDINALITY');f=fixture();f.runs.push({...f.runs[0],id:777});gap(f,'RUN_CARDINALITY');f=fixture();f.runs.push({...f.runs[0],id:777,path:'.github/workflows/unknown.yml'});gap(f,'UNQUALIFIED_PUSH_WORKFLOW')});
test('04 candidate, foreign repository or mismatching run source is rejected',()=>{for(const change of [r=>r.head_branch='candidate',r=>r.event='pull_request',r=>r.head_sha='c'.repeat(40),r=>r.head_repository.id=99,r=>r.repository.full_name='other/iKant-EDU']){let f=fixture();change(f.runs[0]);assert.throws(()=>read(f),/RUN_IDENTITY/)}});
test('15 same-SHA candidate push is outside the main evidence query, not main evidence',()=>{
 const f=fixture(), original=f.api;
 // A branch created at main's SHA produces push runs for the same SHA.
 const unrelated={...f.runs[0],id:777,head_branch:'feat/mf-next',status:'in_progress',conclusion:null};
 f.api=(p,q)=>{
  const result=original(p,q);
  if(!p.includes('actions/runs?'))return result;
  const query=new URLSearchParams(p.split('?')[1]);
  const candidates=[...result[0].workflow_runs,unrelated];
  const selected=query.has('branch')?candidates.filter(r=>r.head_branch===query.get('branch')):candidates;
  return page('workflow_runs',structuredClone(selected));
 };
 const receipt=read(f);assert.equal(receipt.status,'PASS_SCOPED_HOST_READBACK');
 assert.equal(receipt.runs.length,4);assert.equal(f.lists,2);assert.ok(receipt.runs.every(r=>r.id!==777));
 // Filtering a request is not permission to trust a malformed response.
 const inconsistent=fixture(),api=inconsistent.api;
 inconsistent.api=(p,q)=>{const a=api(p,q);if(p.includes('actions/runs?')){a[0].workflow_runs.push(unrelated);a[0].total_count++;}return a;};
 assert.throws(()=>read(inconsistent),/RUN_IDENTITY/);
 // A candidate run cannot substitute for a missing main run.
 const absent=fixture(),api2=absent.api;absent.runs.shift();
 absent.api=(p,q)=>{const a=api2(p,q);if(p.includes('actions/runs?')&&!new URLSearchParams(p.split('?')[1]).has('branch')){a[0].workflow_runs.push(unrelated);a[0].total_count++;}return a;};
 gap(absent,'RUN_CARDINALITY');
});
test('05 failed, queued or skipped voting step cannot pass',()=>{let f=fixture();f.runs[0].conclusion='failure';gap(f,'RUN_NOT_SUCCESS');f=fixture();f.runs[0].status='queued';f.runs[0].conclusion=null;gap(f,'RUN_NOT_SUCCESS');f=fixture();f.jobs[101][0].steps[1].conclusion='skipped';gap(f,'STEP_NOT_SUCCESS');f=fixture();f.jobs[103][0].steps.splice(2,1);gap(f,'STEP_NOT_SUCCESS')});
test('06 stale run attempt and wrong job identity rejected',()=>{let f=fixture();f.runs[0].run_attempt=2;assert.throws(()=>read(f),/JOB_IDENTITY/);f=fixture();f.jobs[100][0].head_sha='c'.repeat(40);assert.throws(()=>read(f),/JOB_IDENTITY/)});
test('07 duplicate jobs, duplicate steps, failed extra job',()=>{let f=fixture();f.jobs[100].push(structuredClone(f.jobs[100][0]));assert.throws(()=>read(f),/DUPLICATE/);f=fixture();f.jobs[100][0].steps.push(structuredClone(f.jobs[100][0].steps[0]));gap(f,'STEP_NOT_SUCCESS');f=fixture();f.jobs[100].push({...f.jobs[100][0],id:789,name:'extra',conclusion:'failure'});gap(f,'OTHER_JOB_NOT_SUCCESS')});
test('08 artifact identity cannot be inferred from filename or digest alone',()=>{for(const change of [a=>a.workflow_run.head_branch='candidate',a=>a.workflow_run.head_sha='c'.repeat(40),a=>a.workflow_run.id=999,a=>a.workflow_run.repository_id=99,a=>a.digest='wrong',a=>a.expires_at='wrong',a=>a.size_in_bytes=0,a=>a.size_in_bytes=40_000_000]){let f=fixture();change(f.artifacts[101][0]);assert.throws(()=>read(f),/ARTIFACT_IDENTITY/)}let f=fixture();f.artifacts[101]=[];gap(f,'ARTIFACT_CARDINALITY');f=fixture();f.artifacts[101].push({...f.artifacts[101][0],id:876});gap(f,'ARTIFACT_CARDINALITY')});
test('09 expired artifact by server or time prevents acceptance',()=>{let f=fixture();f.artifacts[101][0].expired=true;gap(f,'ARTIFACT_UNAVAILABLE');f=fixture();f.artifacts[101][0].expires_at=time;gap(f,'ARTIFACT_UNAVAILABLE')});
test('10 truncated pagination and source move fail closed',()=>{let f=fixture(),a=f.api;f.api=(p,q)=>{let r=a(p,q);if(p.includes('actions/runs?'))r[0].total_count++;return r};assert.throws(()=>read(f),/PAGINATION/);f=fixture();a=f.api;f.api=(p,q)=>{if(p.endsWith('git/ref/heads/main')&&f.refs===1)f.refHead='c'.repeat(40);return a(p,q)};assert.throws(()=>read(f),/MAIN_MOVED/)});
test('11 rerun between readbacks cannot borrow older successful steps',()=>{let f=fixture(),a=f.api;f.api=(p,q)=>{if(p.includes('actions/runs?')&&f.lists===1)f.runs[0].run_attempt=2;return a(p,q)};assert.throws(()=>read(f),/RUN_SET_MOVED/);f=fixture();a=f.api;f.api=(p,q)=>{const r=a(p,q);if(p.endsWith('actions/runs/100'))r.run_attempt=2;return r};assert.throws(()=>read(f),/RUN_CHANGED/)});
test('12 replay refuses altered authority, digest, scope and future observation',()=>{const a=read();for(const change of [x=>x.external.authority=1,x=>x.external.compliance='CERTIFIED',x=>x.runs[1].artifact.digest='sha256:'+'9'.repeat(64),x=>x.scope='INSTALLED',x=>x.artifact_bytes='VERIFIED',x=>x.observed_at='2027-01-01T00:00:00.000Z']){let b=structuredClone(a);change(b);assert.throws(()=>verifyIndex(b,a),/REPLAY_MISMATCH/)}});
test('13 received byte digest negative and restored positive',()=>{const a=Buffer.from('fixture actual bytes'),d='sha256:'+createHash('sha256').update(a).digest('hex');assert.ok(checkArchive(a,d));assert.throws(()=>checkArchive(Buffer.concat([a,Buffer.from('!')]),d),/ARCHIVE_DIGEST/);assert.ok(checkArchive(a,d))});

test('14 native archive pair: actual builder, byte checks, exact source lock and denied surface',{timeout:90000},async()=>{
 const {buildRelease}=await import('../scripts/k1-build.mjs');
 const {buildFromGit,stagePayload}=await import('../scripts/build-session-handoff.mjs');
 const {verifyArchivePair}=await import('../scripts/k1-verify-build.mjs');
 const {mkdtempSync,readFileSync,writeFileSync,mkdirSync,rmSync,cpSync}=await import('node:fs');
 const {tmpdir}=await import('node:os');const {join}=await import('node:path');const {execFileSync}=await import('node:child_process');
 const dir=mkdtempSync(join(tmpdir(),'k1-index-native-'));
 const sha=p=>'sha256:'+createHash('sha256').update(readFileSync(p)).digest('hex');
 const zip=(source,target)=>execFileSync('python3',['-I','-c','import pathlib,sys,zipfile; p=pathlib.Path(sys.argv[1]); z=zipfile.ZipFile(sys.argv[2],"w",zipfile.ZIP_DEFLATED); [(z.write(f,f.relative_to(p))) for f in sorted(p.rglob("*")) if f.is_file()];z.close()',source,target]);
 try{
  const field=buildFromGit({fieldHost:true}),{head,tree}=field;
  buildRelease({outputDir:join(dir,'built'),expectedHead:head,expectedTree:tree});
  stagePayload(field.payload,join(dir,'staged'),{fieldHost:true});
  const fresh=name=>{const d=join(dir,name);mkdirSync(d);zip(join(dir,'built'),join(d,'K1.zip'));zip(join(dir,'staged'),join(d,'FIELD.zip'));return d};
  const verify=d=>verifyArchivePair({directory:d,head,tree,k1Digest:sha(join(d,'K1.zip')),fieldDigest:sha(join(d,'FIELD.zip'))});
  const d=fresh('valid'),r=verify(d);assert.equal(r.scope,'LOCAL_NATIVE_PAIR_NOT_SIGNATURE');assert.equal(r.native_k1_receipt.head,head);assert.equal(r.native_field_receipt.head,head);
  const b=fresh('bad-digest');assert.throws(()=>verifyArchivePair({directory:b,head,tree,k1Digest:'sha256:'+'0'.repeat(64),fieldDigest:sha(join(b,'FIELD.zip'))}),/ARCHIVE_DIGEST/);
  const c=fresh('bad-surface');writeFileSync(join(dir,'built','unexpected.txt'),'unknown');zip(join(dir,'built'),join(c,'K1.zip'));assert.throws(()=>verify(c),/K1_ZIP_SURFACE/);rmSync(join(dir,'built','unexpected.txt'));
  const e=fresh('bad-field');const lock=join(dir,'staged','source-lock.json'),original=readFileSync(lock);const x=JSON.parse(original);x.tree='0'.repeat(40);writeFileSync(lock,JSON.stringify(x,null,2)+'\n');zip(join(dir,'staged'),join(e,'FIELD.zip'));assert.throws(()=>verify(e),/Command failed/);writeFileSync(lock,original);
  assert.equal(verify(fresh('restored')).native_k1_receipt.head,head);
 }finally{rmSync(dir,{recursive:true,force:true})}
});

}

// Developer entry points: reuse the existing K1 test owner, not a second CLI.
test('DX01-DX04: visible assurance navigation, exact aliases, outputs and scope',()=>{
 const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
 const pkg=JSON.parse(read('package.json')),root=read('README.md'),guide=read('docs/MCP_FIRST_DEVELOPER.md'),index=read('docs/INDEX.md'),register=read('docs/DOCUMENTATION_REGISTER.md');
 const aliases={'assurance:build':'node scripts/k1-build.mjs','assurance:verify':'node scripts/k1-verify-build.mjs','assurance:test':'node --test test/k1-build.test.mjs','assurance:falsify':'node scripts/k1-build-mutants.mjs','assurance:evidence':'node scripts/k1-verify-build.mjs --evidence-index'};
 assert.deepEqual(Object.fromEntries(Object.entries(pkg.scripts).filter(([k])=>k.startsWith('assurance:'))),aliases,'DX_ALIAS_DRIFT');
 const visible=root.replace(/<details\b[\s\S]*?<\/details>/gi,'');
 for(const link of ['docs/MCP_FIRST_DEVELOPER.md#assurance-quick-start','docs/K1_ASSURANCE.md'])assert.ok(visible.includes(']('+link+')'),'DX_ROOT_NAV:'+link);
 // The reader contract owns the live editorial budget; 1500 is historical.
 const reader=JSON.parse(read('contracts/documentation-reader-dod.json'));
 const limit=reader.public_value_dod?.limits?.readme_max_words_exclusive;
 assert.equal(limit,2400,'DX_READER_CONTRACT_LIMIT');
 const withinBudget=s=>s.split(/\s+/).length<limit;
 assert.ok(withinBudget(root),'DX_README_BUDGET');
 for(const n of [1499,1500,1799,1800,1801,2399,2400,2401])assert.equal(withinBudget(Array(n).fill('word').join(' ')),n<2400,'DX_BUDGET_BOUNDARY:'+n);
 const quick=guide.split('## Assurance quick-start\n')[1]?.split('\n## ')[0];assert.ok(quick,'DX_ANCHOR');
 for(const alias of Object.keys(aliases))assert.ok(quick.includes('`npm run '+alias+'`'),'DX_GUIDE_COMMAND:'+alias);
 for(const phrase of ['full Git checkout','--expected-head="$HEAD_SHA" --expected-tree="$TREE_SHA"','ikant-edu-sbom.cdx.json','ikant-edu-release-manifest.json','ikant-edu-build-evidence.json','PASS_SCOPED_LOCAL_DIGEST_NOT_SIGNATURE','--verify=/tmp/ikant-index.json','--capture=/absolute/new-directory','Exit 2','NOT_RUN','not complete runtime inventory or legal conformity'])assert.ok(quick.includes(phrase),'DX_GUIDE_BOUNDARY:'+phrase);
 const count=JSON.parse(read('contracts/k1-global-dod.json')).leaves.length;
 assert.ok(index.includes('['+count+'-leaf K1 contract]'),'DX_K1_COUNT');
 assert.ok(index.includes('MCP_FIRST_DEVELOPER.md#assurance-quick-start')&&register.includes('continuous evidence replay/custody')&&read('docs/K1_ASSURANCE.md').includes('MCP_FIRST_DEVELOPER.md#assurance-quick-start'),'DX_INDEX_ROUTE');
});
test('DX02: npm forwards actual source pins, output directory and failure status',{timeout:45000},()=>{
 const out=mkdtempSync(join(tmpdir(),'ikant-dx-'));
 const run=(alias,...args)=>spawnSync('npm',['run','--silent',alias,'--',...args],{encoding:'utf8',timeout:30000});
 const pins=['--out='+out,'--expected-head='+sha(),'--expected-tree='+tree()];
 try{
  const b=run('assurance:build',...pins);assert.equal(b.status,0,b.stderr);
  assert.ok(JSON.parse(readFileSync(join(out,'ikant-edu-sbom.cdx.json'))).bomFormat==='CycloneDX');
  const v=run('assurance:verify',...pins);assert.equal(v.status,0,v.stderr);assert.equal(JSON.parse(v.stdout).status,'PASS_SCOPED_LOCAL_DIGEST_NOT_SIGNATURE');
  const bad=run('assurance:verify',pins[0],'--expected-head='+'0'.repeat(40),pins[2]);assert.equal(bad.status,1,bad.stderr);assert.match(bad.stderr,/K1_VERIFY_GIT_PIN_DRIFT/);
  const missing=run('assurance:verify',pins[0]);assert.equal(missing.status,1,missing.stderr);assert.match(missing.stderr,/K1_VERIFY_PIN_REQUIRED/);
  const invalid=run('assurance:evidence','--invalid');assert.equal(invalid.status,1,invalid.stderr);assert.match(invalid.stderr,/K1_INDEX_ARGUMENTS/);
  const restored=run('assurance:verify',...pins);assert.equal(restored.status,0,restored.stderr);
 }finally{rmSync(out,{recursive:true,force:true});}
});

// Native Living SBOM qualification in isolated Git repositories.
function livingFixture(body){
 const scratch=mkdtempSync(join(tmpdir(),'living-source-')),clone=join(scratch,'repo');
 const g=(...a)=>execFileSync('git',a,{cwd:clone,encoding:'utf8'}).trim();
 const pin=()=>['--head='+g('rev-parse','HEAD'),'--tree='+g('rev-parse','HEAD^{tree}')];
 const call=(out,...args)=>spawnSync(process.execPath,['scripts/k1-verify-build.mjs','--living-sbom','--out='+out,...pin(),...args],{cwd:clone,encoding:'utf8',timeout:45000});
 const check=(r,status,code)=>{assert.equal(r.status,code,r.stderr||r.stdout);const j=JSON.parse(r.stdout);assert.equal(j.status,status);assert.equal(j.authority,0);assert.equal(j.release,'NOT_AUTHORIZED');assert.equal(j.compliance,'NOT_ATTESTED');return j};
 const verify=dir=>spawnSync(process.execPath,['scripts/k1-verify-build.mjs','--out='+dir,'--expected-head='+g('rev-parse','HEAD'),'--expected-tree='+g('rev-parse','HEAD^{tree}')],{cwd:clone,encoding:'utf8',timeout:45000});
 try{execFileSync('git',['clone','--quiet','--shared','--no-checkout',process.cwd(),clone]);g('checkout','--detach',sha());body({scratch,clone,g,call,check,verify});}finally{rmSync(scratch,{recursive:true,force:true})}
}
test('SB01-SB04 SB07-SB08: current, tampered and new-source generations',{timeout:120000},()=>livingFixture(({scratch,clone,g,call,check,verify})=>{
 const first=join(scratch,'first'),same=join(scratch,'same'),bad=join(scratch,'bad'),updated=join(scratch,'updated'),stale=join(scratch,'stale');
 const a=check(call(first),'CURRENT_LOCAL',0);assert.equal(a.prior,'NOT_SUPPLIED');assert.equal(verify(join(first,'generation')).status,0);
 const b=check(call(same,'--previous='+join(first,'generation')),'CURRENT_LOCAL',0);assert.equal(b.prior,'CURRENT_LOCAL_VERIFIED');assert.deepEqual(a.generation,b.generation);assert.deepEqual(b.differences.changed,[]);
 cpSync(join(first,'generation'),bad,{recursive:true});const broken=join(bad,'ikant-edu-sbom.cdx.json');writeFileSync(broken,Buffer.concat([readFileSync(broken),Buffer.from(' ')]));const damaged=readFileSync(broken);
 const c=check(call(updated,'--previous='+bad),'UPDATED_WITH_ALERT',2);assert.equal(c.prior,'DRIFT_OR_MISSING');assert.equal(c.alerts[0].code,'PRIOR_INVALID');assert.equal(c.prior_diagnostic,'K1_VERIFY_SBOM_TAMPER');assert.deepEqual(readFileSync(broken),damaged);assert.equal(verify(join(updated,'generation')).status,0);
 const previous=join(first,'generation'),priorBom=readFileSync(join(previous,'ikant-edu-sbom.cdx.json'));
 const changed='src/faculties.mjs',source=join(clone,changed);writeFileSync(source,readFileSync(source,'utf8')+'\n// synthetic Living SBOM successor\n');g('add',changed);g('-c','user.name=Living fixture','-c','user.email=fixture@example.invalid','commit','-qm','New source generation');
 const d=check(call(stale,'--previous='+previous),'UPDATED_WITH_ALERT',2);assert.equal(d.prior,'STALE_UNVERIFIED');assert.equal(d.alerts[0].code,'STALE_SOURCE');assert.ok(d.differences.changed.includes(changed));assert.equal(d.differences.prior_trust,'UNVERIFIED_DIAGNOSTIC');assert.notEqual(d.generation.sbom_sha256,a.generation.sbom_sha256);assert.deepEqual(readFileSync(join(previous,'ikant-edu-sbom.cdx.json')),priorBom);assert.equal(verify(join(stale,'generation')).status,0);
 assert.equal(call(stale).status,1,'LIVING_OVERWRITE_DENIED');assert.equal(call(join(scratch,'wrong'),'--head='+'0'.repeat(40)).status,1,'LIVING_WRONG_PIN_DENIED');
}));
test('SB03 SB07: dependency drift regenerates private lock-only candidate, never admitted',{timeout:90000},()=>livingFixture(({scratch,clone,g,call,check})=>{
 const base=g('rev-parse','HEAD'),pkg=JSON.parse(readFileSync(join(clone,'package.json'))),lock=JSON.parse(readFileSync(join(clone,'package-lock.json')));
 pkg.dependencies={fixture:'1.0.0'};lock.packages[''].dependencies=pkg.dependencies;const integrity='sha512-'+createHash('sha512').update('synthetic, never installed').digest('base64');
 lock.packages['node_modules/fixture']={version:'1.0.0',resolved:'https://registry.npmjs.org/fixture/-/fixture-1.0.0.tgz',integrity,dependencies:{child:'2.0.0'}};lock.packages['node_modules/child']={version:'2.0.0',resolved:'https://registry.npmjs.org/child/-/child-2.0.0.tgz',integrity};
 writeFileSync(join(clone,'package.json'),JSON.stringify(pkg,null,2)+'\n');writeFileSync(join(clone,'package-lock.json'),JSON.stringify(lock,null,2)+'\n');g('add','package.json','package-lock.json');g('-c','user.name=Living fixture','-c','user.email=fixture@example.invalid','commit','-qm','Synthetic dependency policy drift');
 const out=join(scratch,'denied'),a=check(call(out),'REQUALIFICATION_REQUIRED',2);assert.equal(a.generation,null);assert.ok(a.alerts.some(x=>x.code==='LOCK_POLICY_DRIFT'));assert.ok(a.dependency_candidates.includes('fixture'));assert.ok(a.dependency_candidates.includes('node_modules/child'));
 assert.equal(a.candidate.status,'UNQUALIFIED_LOCK_ONLY_NOT_ADMITTED');assert.equal(a.candidate.schema_validation,'NOT_RUN');const bytes=readFileSync(join(out,'unqualified-npm-sbom.cdx.json'));assert.equal(a.candidate.sha256,createHash('sha256').update(bytes).digest('hex'));const bom=JSON.parse(bytes);assert.equal(bom.components.length,2);assert.ok(bom.components.some(x=>x.name==='child'&&x.version==='2.0.0'));assert.ok(bom.dependencies.some(x=>x.ref==='fixture@1.0.0'&&x.dependsOn.includes('child@2.0.0')));assert.ok(!readdirSync(out).includes('generation'),'LIVING_POLICY_PROMOTED');
 g('reset','--hard',base);check(call(join(scratch,'restored')),'CURRENT_LOCAL',0);
}));
test('SB04-SB06: expiry and incomplete evidence produce actionable alerts',async()=>{
 const {livingMonitorAlerts:alerts}=await import('../scripts/k1-verify-build.mjs');const now=Date.parse('2026-12-24T20:00:00Z'),j={schema:'ikant-k1-evidence-index/1',status:'PASS_SCOPED_HOST_READBACK',runs:['k1-provenance.yml','session-handoff.yml'].map(path=>({path,artifact:{available:true,expires_at:'2027-01-07T18:57:31Z'}}))};assert.deepEqual(alerts(j,now),[]);
 const a=structuredClone(j);a.runs.find(x=>x.path==='k1-provenance.yml').artifact.expires_at=new Date(now+7*86400000).toISOString();assert.ok(alerts(a,now).includes('EVIDENCE_EXPIRING_7D:k1-provenance.yml'));
 const b=structuredClone(j);b.runs.find(x=>x.path==='session-handoff.yml').artifact.available=false;assert.ok(alerts(b,now).includes('EVIDENCE_UNAVAILABLE:session-handoff.yml'));
 const c=structuredClone(j);c.status='INCOMPLETE';assert.ok(alerts(c,now).includes('CURRENT_PUSH_EVIDENCE_INCOMPLETE'));assert.ok(alerts({},now).includes('CURRENT_PUSH_EVIDENCE_INCOMPLETE'));
});
test('SB05-SB08: scheduled observation preserves exact push votes and no new authority',()=>{
 const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8'),workflow=read('.github/workflows/k1-provenance.yml'),contract=JSON.parse(read('contracts/k1-global-dod.json')),p=contract.living_sbom;
 assert.equal(p.owner,'B_STANDARD_LIFECYCLE');assert.ok(contract.gates.K1b.includes(p.owner));assert.equal(p.authority,0);assert.equal(p.release,'NOT_AUTHORIZED');assert.equal(p.compliance,'NOT_ATTESTED');assert.deepEqual(p.obligations.map(x=>x.id),Array.from({length:8},(_,i)=>'SB0'+(i+1)));assert.ok(p.obligations.every(x=>x.status==='NOT_ATTESTED'));
 assert.match(workflow,/^on:\n  push:\n  pull_request:\n  schedule:\n    - cron: '17 3 \* \* \*'/m,'SB_TRIGGER_LOSS');assert.equal(p.cron_utc,'17 3 * * *');assert.equal(p.expiry_warning_days,7);assert.equal(p.monitor_retention_days,30);
 assert.match(workflow,/^  k1-reproducibility-and-denials:\n    if: github\.event_name != 'schedule'/m,'SB_ORIGINAL_VOTE_LOSS');
 const job=workflow.split('  living-sbom-monitor:\n')[1];assert.ok(job);assert.match(job,/if: github\.event_name == 'schedule' && github\.ref == 'refs\/heads\/main' && github\.repository == 'Luke883i\/iKant-EDU'/,'SB_MAIN_ONLY');assert.doesNotMatch(job,/^\s+(?:id-token|attestations|contents|actions): write\s*$/m,'SB_AUTHORITY');
 for(const a of ['--living-sbom','--monitor --capture=','unzip -p','| cmp -','npm audit --omit=dev --audit-level=high','if: failure()','::error title=Living SBOM','retention-days: 30','npm-audit-summary.json','capture/evidence/'])assert.ok(job.includes(a),'SB_WORKFLOW:'+a);
 const upload=job.split('      - name: Retain bounded source and custody evidence')[1];assert.ok(upload&&!upload.includes('unqualified-npm-sbom')&&!upload.includes('npm-audit.json'),'SB_PRIVATE_EXPORT');assert.ok(read('scripts/k1-verify-build.mjs').includes('actions/runs?event=push&head_sha='),'SB_SCHEDULE_CANNOT_REPLACE_PUSH');assert.ok(read('docs/MCP_FIRST_DEVELOPER.md').includes('--living-sbom')&&read('docs/K1_ASSURANCE.md').includes('## Living SBOM: continuous assurance'),'SB_DISCOVERABILITY');
});

test('SB04 SB07: monitor CLI fails closed on unavailable hosted acquisition',()=>{
 const dir=mkdtempSync(join(tmpdir(),'living-unavailable-'));
 try{
  writeFileSync(join(dir,'gh'),'#!/bin/sh\nexit 1\n',{mode:0o700});
  const r=spawnSync(process.execPath,['scripts/k1-verify-build.mjs','--evidence-index','--head='+sha(),'--monitor','--capture='+join(dir,'capture')],{cwd:process.cwd(),env:{...process.env,PATH:dir+':'+process.env.PATH},encoding:'utf8',timeout:10000});
  assert.equal(r.status,1,r.stderr);const j=JSON.parse(r.stdout);assert.equal(j.status,'UNKNOWN');assert.equal(j.custody,'NOT_CAPTURED');assert.equal(j.external.authority,0);assert.ok(j.alerts.includes('K1_INDEX_EXTERNAL_OR_NATIVE_FAILURE'));assert.ok(!readdirSync(dir).includes('capture'));
 }finally{rmSync(dir,{recursive:true,force:true})}
});
test('SB07-SB08: physical producer corruption cannot publish a current generation',{timeout:90000},()=>livingFixture(({scratch,clone,g,call,check})=>{
 const base=g('rev-parse','HEAD'),path='scripts/k1-build.mjs',file=join(clone,path),source=readFileSync(file,'utf8'),anchor="writeFileSync(join(out,'ikant-edu-sbom.cdx.json'),sbomBytes);";
 assert.equal(source.split(anchor).length,2,'LIVING_PRODUCER_ANCHOR');
 writeFileSync(file,source.replace(anchor,"writeFileSync(join(out,'ikant-edu-sbom.cdx.json'),Buffer.concat([sbomBytes,Buffer.from(' ')]));"));g('add',path);g('-c','user.name=Living fixture','-c','user.email=fixture@example.invalid','commit','-qm','Physical producer corruption');
 const dest=join(scratch,'corrupted'),r=check(call(dest),'DRIFT_OR_UNKNOWN',2);assert.equal(r.diagnostic,'K1_VERIFY_SBOM_TAMPER');assert.equal(r.generation,null);assert.ok(!readdirSync(dest).includes('generation'),'LIVING_CORRUPTED_GENERATION_PROMOTED');assert.ok(!readdirSync(dest).includes('.pending'));
 g('reset','--hard',base);check(call(join(scratch,'restored')),'CURRENT_LOCAL',0);
}));
