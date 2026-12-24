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
 const expectedPins={"actions/checkout@11d5960a326750d5838078e36cf38b85af677262": 3, "actions/setup-node@49933ea5288caeca8642d1e84afbd3f7d6820020": 3, "actions/upload-artifact@ea165f8d65b6e75b540449e92b4886f43607fa02": 1, "actions/download-artifact@d3f86a106a0bac45b974a628896c90dbdf5c8093": 1, "actions/attest@1e69f48acb82d1966a394da916b4c1698aa569d6": 1};
 const uses=[...y.matchAll(/^\s*(?:-\s+)?uses:\s*([^\s#]+)\s*$/gm)].map(m=>m[1]);
 assert.deepEqual(Object.fromEntries(Object.keys(expectedPins).map(p=>[p,uses.filter(u=>u===p).length])),expectedPins,'K1_ACTION_PIN_DRIFT');
 assert.equal(uses.length,Object.values(expectedPins).reduce((a,b)=>a+b,0),'K1_ACTION_INVENTORY_DRIFT');
 assert.equal(c.leaves.find(x=>x.id==='B_SIGNATURE').test,'actions/attest@1e69f48acb82d1966a394da916b4c1698aa569d6','K1_SIGNER_CONTRACT_DRIFT');
 const signing=y.split('  k1-oidc-signed-provenance:\n')[1]?.split('  distributed-build-verification:\n')[0];
 const readOnly=y.split('  k1-reproducibility-and-denials:\n')[1]?.split('  k1-oidc-signed-provenance:\n')[0];
 const verification=y.split('  distributed-build-verification:\n')[1]?.split('  k1-failure-witness:\n')[0];
 assert.ok(signing&&readOnly&&verification,'K1_JOB_BOUNDARY_DRIFT');
 const jobUses=x=>[...x.matchAll(/^\s*(?:-\s+)?uses:\s*([^\s#]+)\s*$/gm)].map(m=>m[1]);
 const checkout='actions/checkout@11d5960a326750d5838078e36cf38b85af677262',setup='actions/setup-node@49933ea5288caeca8642d1e84afbd3f7d6820020';
 const signer='actions/attest@1e69f48acb82d1966a394da916b4c1698aa569d6',upload='actions/upload-artifact@ea165f8d65b6e75b540449e92b4886f43607fa02',download='actions/download-artifact@d3f86a106a0bac45b974a628896c90dbdf5c8093';
 assert.deepEqual(jobUses(readOnly),[checkout,setup],'K1_READ_ONLY_ACTION_DRIFT');
 assert.deepEqual(jobUses(signing),[checkout,setup,signer,upload],'K1_SIGNING_ACTION_DRIFT');
 assert.deepEqual(jobUses(verification),[checkout,setup,download],'K1_VERIFY_ACTION_DRIFT');
 for(const x of [readOnly,signing,verification])assert.match(x,/uses: actions\/setup-node@49933ea5288caeca8642d1e84afbd3f7d6820020\n        with:\n          node-version-file: '\.node-version'/,'K1_RUNTIME_PIN_DRIFT');
 assert.match(signing,/^          subject-path: dist\/ikant-edu-runtime\.tar\.gz$/m,'K1_ATTESTATION_SUBJECT_DRIFT');
 assert.match(verification,/^    needs: k1-oidc-signed-provenance$/m,'K1_DISTRIBUTION_DEPENDENCY_DRIFT');
 assert.match(signing,/^    if: github\.event_name == 'push'$/m,'K1_PUSH_AUTHORITY_DRIFT');
 assert.match(verification,/^    if: github\.event_name == 'push'$/m,'K1_VERIFY_EVENT_DRIFT');
 for(const x of [readOnly,verification])assert.doesNotMatch(x,/^\s+(?:id-token|attestations): write\s*$/m,'K1_READ_ONLY_AUTHORITY_DRIFT');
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
