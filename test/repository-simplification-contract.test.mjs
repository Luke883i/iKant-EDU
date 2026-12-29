import {SOURCE_FILES,configureQualifiedCognition} from '../src/session-bootstrap.mjs';
import * as predictionCore from '../src/core.mjs';
import {StateVault as PredictionVault} from '../src/store.mjs';
import {createSessionChatRuntime as createPredictionRuntime} from '../src/session-chat.mjs';
import {SETUP_FILES,BRAND_PATH,VERIFIER_PATH} from '../scripts/build-session-handoff.mjs';
import {loadSourceManifest,resolveEngineeringPin,successorRows} from '../scripts/recurrent-integral-completion.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,mkdtempSync,rmSync,existsSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {resolve,dirname,join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';
import {spawnSync} from 'node:child_process';

const ROOT=resolve(dirname(fileURLToPath(import.meta.url)),'..');
const MANIFEST='contracts/repository-simplification-decisions.json';
const read=p=>readFileSync(join(ROOT,p),'utf8');
const load=()=>loadSourceManifest(ROOT);
const gitBlob=bytes=>{const b=Buffer.isBuffer(bytes)?bytes:Buffer.from(bytes);return createHash('sha1').update(`blob ${b.length}\0`).update(b).digest('hex');};
// Engineering successor: original historical manifest stays immutable; one
// bounded current source delta advances only its exact authenticated predecessor.
// This is source integrity, not behavioral proof or human approval.
const ENGINEERING_BASE='1ece6d3147c53e83e62b5e3df3d4cb603597f0b6';
const ENGINEERING_TREE='37f1477f650a752537df4c1fdebb8176cd6e3971';
const ENGINEERING_SCOPE=[".github/workflows/ci.yml",".github/workflows/compositional-epistemic.yml",".github/workflows/k1-provenance.yml",".github/workflows/product-delivery.yml",".github/workflows/recurrent-integral.yml",".github/workflows/session-handoff.yml",".node-version","AGENTS.md","README.md","archive/legacy/research/apply-to-pinned-repo.py","archive/legacy/research/r11-stress.mjs","archive/legacy/research/recurrent-coordination-evaluation.mjs","archive/legacy/research/semantic-adversarial-campaign.mjs","archive/legacy/research/v4-stress-repro.mjs","archive/research/README.md","archive/research/frozen-obligations.json","archive/research/sources.json","assets/ikant-cognitive-gateway/SKILL.md","assets/ikant-cognitive-gateway/plugin.json","contracts/canonical-roadmap.json","contracts/central-self-production-admission.json","contracts/cognitive-control-development.json","contracts/decision-control-admission.json","contracts/documentation-reader-dod.json","contracts/k1-global-dod.json","contracts/k3-post44-minimal-deploy-dod.json","docs/CENTRAL_SELF_INTEGRATION.md","docs/COGNITIVE_RESPONSIBILITIES.md","docs/DEVELOPMENT_TRAJECTORY.md","docs/DOCUMENTATION_REGISTER.md","docs/INDEX.md","docs/INDUSTRIAL_ASSURANCE.md","docs/K1_ASSURANCE.md","docs/K3_POST44_RENDER_PILOT.md","docs/K4_CHATGPT_PLUGIN_PROJECT_PARITY.md","docs/MCP_FIRST_DEVELOPER.md","docs/MCP_RENDER_GATES.md","docs/REPOSITORY_SIMPLIFICATION.md","docs/ROADMAP.md","integrations/ikant-cognitive-gateway/plugin.json","integrations/ikant-cognitive-gateway/skills/ikant-cognitive-gateway/SKILL.md","package.json","research/compositional-epistemic-oracle.mjs","research/compositional-epistemic.mjs","scripts/adaptive-local-adoption.mjs","scripts/adaptive-recurrent-learning.mjs","scripts/apply-to-pinned-repo.py","scripts/architecture-census.mjs","scripts/canonical-roadmap-mutants.mjs","scripts/decision-control-contract-check.mjs","scripts/k1-build.mjs","scripts/k1-verify-build.mjs","scripts/k3-post44-gate.mjs","scripts/k3-render-readiness-check.mjs","scripts/k3-render-readiness-mutants.mjs","scripts/prepare-ikant-plugin.mjs","scripts/r11-stress.mjs","scripts/readme-reticular-mutants.py","scripts/recurrent-coordination-evaluation.mjs","scripts/recurrent-integral-completion.mjs","scripts/roadmap-alignment.mjs","scripts/semantic-adversarial-campaign.mjs","scripts/v4-stress-repro.mjs","src/cognitive-backlog.mjs","src/store.mjs","test/adaptive-recurrent-learning.test.mjs","test/adaptive-strategy.test.mjs","test/adaptive-utility-measurement.test.mjs","test/canonical-roadmap.test.mjs","test/central-self-contract.test.mjs","test/central-self-handoff-coherence.test.mjs","test/compositional-epistemic.test.mjs","test/counterfactual-epistemic-revision-seed.test.mjs","test/decision-control-contract.test.mjs","test/dialogue-composition-adoption.test.mjs","test/documentation-reader-dod.test.mjs","test/documentation-reticulum.test.mjs","test/f05-longitudinal-lab.test.mjs","test/fixtures/compositional-epistemic/compositional-epistemic-oracle.mjs","test/fixtures/compositional-epistemic/compositional-epistemic.mjs","test/functional-access.test.mjs","test/k1-build.test.mjs","test/k4-plugin-project-shared-ux.test.mjs","test/prepare-ikant-plugin.test.mjs","test/q0-durable-export.test.mjs","test/render-ingress.test.mjs","test/repository-simplification-contract.test.mjs","test/roadmap-alignment.test.mjs","test/roadmap-continuation.test.mjs","test/semantic-offline.test.mjs","test/surface-unification.test.mjs","test/v5-prompt-mutant-sensitivity.test.mjs","test/w2-bounded-fallback.test.mjs"];
const ENGINEERING_GENERATED=['contracts/roadmap-reconciliation.json','contracts/architecture-census-receipt.json'];
// Historical tools remain executable at the new location. Only relative-root
// changes are allowed; neither the experiment nor its historical pin is erased.
const RESEARCH_RELOCATIONS=new Map([
 ['scripts/apply-to-pinned-repo.py',['HERE=Path(__file__).resolve().parents[1]','HERE=Path(__file__).resolve().parents[3]']],
 ['scripts/r11-stress.mjs',["from '../src/core.mjs'","from '../../../src/core.mjs'"]],
 ['scripts/recurrent-coordination-evaluation.mjs',null],
 ['scripts/semantic-adversarial-campaign.mjs',["from '../src/decision-control-admission.mjs'","from '../../../src/decision-control-admission.mjs'"]],
 ['scripts/v4-stress-repro.mjs',["from '../src/core.mjs'","from '../../../src/core.mjs'"]]
]);
const archivedResearchPath=path=>'archive/legacy/research/'+path.split('/').at(-1);
const CLIENT_RELOCATIONS=new Map([
 ['integrations/ikant-cognitive-gateway/plugin.json','assets/ikant-cognitive-gateway/plugin.json'],
 ['integrations/ikant-cognitive-gateway/skills/ikant-cognitive-gateway/SKILL.md','assets/ikant-cognitive-gateway/SKILL.md']
]);

function engineeringGitAt(root,...args){const r=spawnSync('git',['--no-replace-objects',...args],{cwd:root,encoding:'utf8',maxBuffer:2**24});assert.equal(r.status,0,args.join(' ')+': '+r.stderr);return r.stdout.trimEnd();}
const engineeringGit=(...args)=>engineeringGitAt(ROOT,...args);
function engineeringTree(ref,root=ROOT){return new Map(engineeringGitAt(root,'ls-tree','-r','-z',ref).split('\0').filter(Boolean).map(row=>{const i=row.indexOf('\t'),[mode,type,sha]=row.slice(0,i).split(' ');assert.equal(type,'blob');return [row.slice(i+1),{mode,sha}];}));}
const OS2_BASE='ab65929a5e55113ba5f3988501797da2c56f5ee1',OS2_TREE='a9238f23fd7406dc3de50c2293b5a221898d21e2';
const OS2_SCOPE=["contracts/canonical-roadmap.json","contracts/documentation-reader-dod.json","contracts/session-chat-readiness-dod.json","docs/DOCUMENTATION_REGISTER.md","project/INSTALL_SESSION_CHAT.md","project/ONESHELL_EPISTEMIC_LIBRARY.md","project/ONESHELL_PRESENTATION.md","project/PROMPT.md","scripts/adaptive-local-adoption.mjs","scripts/adaptive-recurrent-learning.mjs","scripts/build-session-handoff.mjs","scripts/k2-handoff-contract-check.mjs","scripts/recurrent-integral-completion.mjs","scripts/session-chat-readiness.mjs","scripts/verify-session-handoff.py","src/oneshell-visual.mjs","test/adaptive-local-adoption.test.mjs","test/adaptive-recurrent-learning.test.mjs","test/central-self-handoff-coherence.test.mjs","test/counterfactual-epistemic-revision-seed.test.mjs","test/counterfactual-epistemic-revision.test.mjs","test/documentation-reticulum.test.mjs","test/handoff-link-live-contract.test.mjs","test/oneshell-presentation-owner.test.mjs","test/pr3-visual.test.mjs","test/progressive-bootstrap.test.mjs","test/recurrent-reflection.test.mjs","test/repository-simplification-contract.test.mjs","test/session-handoff.test.mjs","test/w4-guided-reader.test.mjs"];
const SCC_BASE='06e113ba068b39021960435dd063cc1150c4e32e',SCC_TREE='25f0da4d03c5f0274ac7fca33988f1cdd909b5ec';
const SCC_SCOPE=["README.md","contracts/documentation-reader-dod.json","docs/MCP_FIRST_DEVELOPER.md","project/INSTALL_SESSION_CHAT.md","project/ONESHELL_PRESENTATION.md","project/PROMPT.md","scripts/adaptive-local-adoption.mjs","scripts/adaptive-recurrent-learning.mjs","scripts/recurrent-integral-completion.mjs","scripts/scc-local-operator.mjs","scripts/sovereign-state-reader.mjs","src/cognitive-backlog.mjs","src/session-chat.mjs","src/store.mjs","test/adaptive-recurrent-learning.test.mjs","test/central-self-handoff-coherence.test.mjs","test/e2e.test.mjs","test/falsify.mjs","test/repository-simplification-contract.test.mjs","test/scc-continuity.test.mjs","test/w1-semantic-links.test.mjs"];
const SCC3_BASE='57bd056d3edbd133576d9fc321e44aa1f7a8d218',SCC3_TREE='5f38f5ea9cfdfaab41fe612945eb30c5af7ca6c5';
const SCC3_SCOPE=["contracts/documentation-reader-dod.json","contracts/session-chat-a-owner-dod.json","project/INSTALL_SESSION_CHAT.md","project/ONESHELL_PRESENTATION.md","project/PROMPT.md","scripts/adaptive-local-adoption.mjs","scripts/adaptive-recurrent-learning.mjs","scripts/cognitive-diary-auto-mutants.py","scripts/recurrent-integral-completion.mjs","scripts/verify-session-handoff.py","src/oneshell-visual.mjs","src/session-chat.mjs","test/adaptive-recurrent-learning.test.mjs","test/central-self-handoff-coherence.test.mjs","test/counterfactual-epistemic-revision.test.mjs","test/diary-postturn-mutation.test.mjs","test/diary-single-consent.test.mjs","test/handoff-link-live-contract.test.mjs","test/oneshell-presentation-owner.test.mjs","test/pr3-contract.test.mjs","test/pr3-visual.test.mjs","test/repository-simplification-contract.test.mjs","test/session-handoff.test.mjs","test/session-host-physical.test.mjs","test/w4-guided-reader.test.mjs"];
function verifyScc3Successor(t,root=ROOT,activeRows=new Map()){
 const git=(...args)=>engineeringGitAt(root,...args);
 assert.equal(git('rev-parse',SCC3_BASE+'^{tree}'),SCC3_TREE);git('merge-base','--is-ancestor',SCC3_BASE,'HEAD');
 assert.deepEqual(Object.keys(t).sort(),['authority','external_release','files','schema','source_base_sha','source_base_tree'].sort());
 assert.equal(t.schema,'ikant-scc3-source-transition/1');assert.equal(t.source_base_sha,SCC3_BASE);assert.equal(t.source_base_tree,SCC3_TREE);assert.equal(t.authority,0);assert.equal(t.external_release,'BLOCKED_EXTERNAL');
 const before=engineeringTree(SCC3_BASE,root),after=engineeringTree('65f5a78339b981127a8f83354e796a147ca57e40',root);
 const delta=[...new Set([...before.keys(),...after.keys()])].filter(p=>JSON.stringify(before.get(p))!==JSON.stringify(after.get(p))&&!ENGINEERING_GENERATED.includes(p)).sort();
 assert.deepEqual(delta,[...SCC3_SCOPE,MANIFEST].sort(),'SCC3_SCOPE_DRIFT');assert.deepEqual(t.files.map(r=>r.path),SCC3_SCOPE,'SCC3_DECLARATION_SCOPE');
 for(const row of t.files){assert.deepEqual(row,{path:row.path,before:before.get(row.path)??null,after:after.get(row.path)},'SCC3_PIN:'+row.path);assert.equal(row.after.mode,'100644');assert.equal(gitBlob(readFileSync(join(root,row.path))),activeRows.get(row.path)?.after?.sha??row.after.sha,'SCC3_WORKTREE:'+row.path);}
 return new Map(t.files.map(row=>[row.path,row]));
}
function verifySccSuccessor(t,root=ROOT,scc3Rows=new Map()){
 const git=(...args)=>engineeringGitAt(root,...args);
 assert.equal(git('rev-parse',SCC_BASE+'^{tree}'),SCC_TREE);git('merge-base','--is-ancestor',SCC_BASE,'HEAD');
 assert.deepEqual(Object.keys(t).sort(),['authority','external_release','files','schema','source_base_sha','source_base_tree'].sort());
 assert.equal(t.schema,'ikant-scc-source-transition/1');assert.equal(t.source_base_sha,SCC_BASE);assert.equal(t.source_base_tree,SCC_TREE);assert.equal(t.authority,0);assert.equal(t.external_release,'BLOCKED_EXTERNAL');
 const before=engineeringTree(SCC_BASE,root),after=engineeringTree(SCC3_BASE,root);
 const delta=[...new Set([...before.keys(),...after.keys()])].filter(p=>JSON.stringify(before.get(p))!==JSON.stringify(after.get(p))&&!ENGINEERING_GENERATED.includes(p)).sort();
 assert.deepEqual(delta,[...SCC_SCOPE,MANIFEST].sort(),'SCC_SCOPE_DRIFT');assert.deepEqual(t.files.map(r=>r.path),SCC_SCOPE,'SCC_DECLARATION_SCOPE');
 for(const row of t.files){assert.deepEqual(row,{path:row.path,before:before.get(row.path)??null,after:after.get(row.path)},'SCC_PIN:'+row.path);assert.equal(row.after.mode,'100644');assert.equal(gitBlob(readFileSync(join(root,row.path))),scc3Rows.get(row.path)?.after.sha??row.after.sha,'SCC_WORKTREE:'+row.path);}
 return new Map(t.files.map(row=>[row.path,row]));
}
function verifyOneshellSuccessor(t,root=ROOT,sccRows=new Map()){
 const git=(...args)=>engineeringGitAt(root,...args);
 assert.equal(git('rev-parse',OS2_BASE+'^{tree}'),OS2_TREE);git('merge-base','--is-ancestor',OS2_BASE,'HEAD');
 assert.deepEqual(Object.keys(t).sort(),['authority','external_release','files','schema','source_base_sha','source_base_tree'].sort());
 assert.equal(t.schema,'ikant-oneshell-source-transition/1');assert.equal(t.source_base_sha,OS2_BASE);assert.equal(t.source_base_tree,OS2_TREE);assert.equal(t.authority,0);assert.equal(t.external_release,'BLOCKED_EXTERNAL');
 const before=engineeringTree(OS2_BASE,root),after=engineeringTree(SCC_BASE,root);
 const delta=[...new Set([...before.keys(),...after.keys()])].filter(p=>JSON.stringify(before.get(p))!==JSON.stringify(after.get(p))&&!ENGINEERING_GENERATED.includes(p)).sort();
 assert.deepEqual(delta,[...OS2_SCOPE,MANIFEST].sort(),'OS2_SCOPE_DRIFT');assert.deepEqual(t.files.map(r=>r.path),OS2_SCOPE,'OS2_DECLARATION_SCOPE');
 for(const row of t.files){assert.deepEqual(row,{path:row.path,before:before.get(row.path),after:after.get(row.path)},'OS2_PIN:'+row.path);assert.equal(row.after.mode,'100644');assert.equal(gitBlob(readFileSync(join(root,row.path))),sccRows.get(row.path)?.after.sha??row.after.sha,'OS2_WORKTREE:'+row.path);}
 return new Map(t.files.map(row=>[row.path,row]));
}
function verifyEngineering(c=load(),root=ROOT){
 const git=(...args)=>engineeringGitAt(root,...args);
 const {engineering_source_transition:t,oneshell_source_transition:os2,scc_source_transition:scc,scc3_source_transition:scc3,successor_transitions:successors,...history}=c;
 const activeRows=successorRows(c,root);
 const scc3Rows=verifyScc3Successor(scc3,root,activeRows),sccRows=verifySccSuccessor(scc,root,new Map([...scc3Rows,...activeRows])),os2Rows=verifyOneshellSuccessor(os2,root,new Map([...sccRows,...scc3Rows,...activeRows]));
 for(const [path,row] of activeRows){if(row.after)assert.equal(gitBlob(readFileSync(join(root,path))),row.after.sha,'SUCCESSOR_WORKTREE:'+path);else assert.ok(!existsSync(join(root,path)),'SUCCESSOR_RETIRED_PATH:'+path);}
 assert.equal(git('rev-parse',ENGINEERING_BASE+'^{tree}'),ENGINEERING_TREE);
 git('merge-base','--is-ancestor',ENGINEERING_BASE,'HEAD');
 const prior=git('show',ENGINEERING_BASE+':'+MANIFEST);
 assert.deepEqual(history,JSON.parse(prior),'ENGINEERING_HISTORY_DRIFT');
 assert.equal(gitBlob(readFileSync(join(root,MANIFEST))),git('rev-parse','HEAD:'+MANIFEST),'ENGINEERING_MANIFEST_DIRTY');
 assert.deepEqual(Object.keys(t).sort(),['authority','external_release','files','schema','source_base_sha','source_base_tree'].sort());
 assert.equal(t.schema,'ikant-engineering-source-transition/1');assert.equal(t.source_base_sha,ENGINEERING_BASE);assert.equal(t.source_base_tree,ENGINEERING_TREE);assert.equal(t.authority,0);assert.equal(t.external_release,'BLOCKED_EXTERNAL');
 const before=engineeringTree(ENGINEERING_BASE,root),after=engineeringTree(OS2_BASE,root);
 const delta=[...new Set([...before.keys(),...after.keys()])].filter(p=>JSON.stringify(before.get(p))!==JSON.stringify(after.get(p))&&!ENGINEERING_GENERATED.includes(p)).sort();
 assert.deepEqual(delta,[...ENGINEERING_SCOPE,MANIFEST].sort(),'ENGINEERING_SCOPE_DRIFT');
 assert.deepEqual(t.files.map(r=>r.path),ENGINEERING_SCOPE,'ENGINEERING_DECLARATION_SCOPE');
 const out=new Map();
 for(const row of t.files){
  const old=before.get(row.path)??null,next=after.get(row.path)??null;
  assert.deepEqual(row,{path:row.path,before:old,after:next},'ENGINEERING_PIN:'+row.path);
  assert.notDeepEqual(old,next);
  const p=join(root,row.path);
  if(next){assert.equal(next.mode,'100644');assert.equal(gitBlob(readFileSync(p)),activeRows.get(row.path)?.after?.sha??scc3Rows.get(row.path)?.after.sha??sccRows.get(row.path)?.after.sha??os2Rows.get(row.path)?.after.sha??next.sha,'ENGINEERING_WORKTREE:'+row.path);}
  else assert.ok(!existsSync(p),'ENGINEERING_RETIRED_PATH:'+row.path);
  out.set(row.path,row);
 }
 for(const name of ['compositional-epistemic.mjs','compositional-epistemic-oracle.mjs'])assert.deepEqual(before.get('research/'+name),after.get('test/fixtures/compositional-epistemic/'+name),'ENGINEERING_RELOCATION_BYTES:'+name);
 for(const [path,destination] of CLIENT_RELOCATIONS){
  assert.ok(!after.has(path),'CLIENT_OLD_PATH_RETAINED:'+path);
  assert.deepEqual(before.get(path),after.get(destination),'CLIENT_RELOCATION_BYTES:'+path);
  assert.equal(gitBlob(readFileSync(join(root,destination))),resolveEngineeringPin(c,destination,before.get(path).sha,root),'CLIENT_RELOCATION_WORKTREE:'+path);
 }
 for(const [path,change] of RESEARCH_RELOCATIONS){
  const r=spawnSync('git',['--no-replace-objects','show',ENGINEERING_BASE+':'+path],{cwd:root});assert.equal(r.status,0,path);
  assert.equal(gitBlob(r.stdout),before.get(path).sha);assert.ok(!after.has(path));
  let expected=r.stdout.toString('utf8');if(change){assert.equal(expected.split(change[0]).length,2,path);expected=expected.replace(...change);}
  const destination=archivedResearchPath(path);assert.equal(gitBlob(expected),after.get(destination).sha,'RESEARCH_RELOCATION_BYTES:'+path);
  assert.deepEqual(readFileSync(join(root,destination)),Buffer.from(expected));
 }

 return out;
}
const engineeringRows=verifyEngineering();
const activeSuccessors=load().successor_transitions,activeRows=successorRows(load());
const scc3Rows=verifyScc3Successor(load().scc3_source_transition,ROOT,activeRows),sccRows=verifySccSuccessor(load().scc_source_transition,ROOT,new Map([...scc3Rows,...activeRows])),os2Rows=verifyOneshellSuccessor(load().oneshell_source_transition,ROOT,new Map([...sccRows,...scc3Rows,...activeRows]));
const resolveEngineering=(path,previous)=>{const row=engineeringRows.get(path),active=row&&row.before?.sha===previous?row.after?.sha??null:previous;const next=os2Rows.get(path);const middle=next&&next.before.sha===active?next.after.sha:active;const scc=sccRows.get(path);const nextScc=scc&&scc.before?.sha===middle?scc.after.sha:middle;const latest=scc3Rows.get(path);let current=latest&&latest.before?.sha===nextScc?latest.after.sha:nextScc;for(const t of activeSuccessors){const r=t.files.find(x=>x.path===path);if(r&&r.before?.sha===current)current=r.after?.sha??null;}return current;};
const archived=['P0_ONESHELL_FIELD_GATE.md','PR15_ONESHELL_VOICE_V2.md','R12_CORA_COGNITIVE_CONTRACT.md','V4_CORA_CONVERGENCE.md','V4_CORA_DOD_EXECUTION.md'];
const business={
 'k2-lineage-check.mjs':'source-provenance-check.mjs',
 'k2-precommit-check.mjs':'forecast-commitment-check.mjs',
 'k2-cognitive-delta-check.mjs':'evidence-based-belief-revision-check.mjs',
 'k2-cognitive-consumer-check.mjs':'revision-impact-on-decisions-check.mjs'
};
const native={
 'test/k2-lineage-contract.test.mjs':'test/source-provenance-contract.test.mjs',
 'test/k2-precommit-contract.test.mjs':'test/forecast-commitment-contract.test.mjs',
 'test/k2-cognitive-delta-contract.test.mjs':'test/evidence-based-belief-revision-contract.test.mjs',
 'test/k2-cognitive-consumer-contract.test.mjs':'test/revision-impact-on-decisions-contract.test.mjs'
};
const pr58AmendmentPaths=[
 'contracts/documentation-reader-dod.json',
 'docs/V6_SAME_LLM_COORDINATION.md',
 'test/documentation-reader-dod.test.mjs',
 'test/documentation-reticulum.test.mjs',
 'test/readme-reticular.test.mjs'
];
const stagingDisclosurePaths=[
 'docs/MCP_RENDER_GATES.md',
 'docs/K3_POST44_RENDER_PILOT.md',
 'docs/K4_CHATGPT_PLUGIN_PROJECT_PARITY.md'
];
const allowedChanged=new Set([
 'README.md','docs/INDEX.md','docs/DOCUMENTATION_REGISTER.md',
 'contracts/architecture-census-receipt.json',
 'docs/K2_PRECOMMIT_ASSURANCE.md','docs/K2_COGNITIVE_CONSUMER_ASSURANCE.md',
 '.github/workflows/ci.yml',
 ...archived.map(p=>'docs/'+p),...Object.keys(business).map(p=>'scripts/'+p),
 ...Object.keys(native)
]);
function validate(c){
 const errors=[];
 if(c?.schema!=='ikant-repository-simplification-decisions/1'||c?.status!=='SOURCE_SCOPED_NOT_GLOBAL_ACCEPTANCE')errors.push('CENSUS_FALSE_SCHEMA_OR_APPROVAL');
 if(c?.baseline?.commit!=='f87bae3d174cb5f6649f70ede563724bf819dcff'||
    c?.baseline?.tree!=='2ec295ae7b5a9337c4933ad3f349908b35a8b033'||
    c?.baseline?.tracked!==315)errors.push('BASELINE_DRIFT');
 if(c?.global_and?.length!==10||new Set(c.global_and).size!==10||
    c?.no_global_acceptance_without?.length!==3)errors.push('AND_DOD_LEAF_LOSS');
 if(!Array.isArray(c.objects)||c.objects.length!==315)errors.push('MISSING_OBJECT');
 const paths=new Set();
 for(const row of c.objects??[]){
  if(!Array.isArray(row)||row.length!==5){errors.push('BAD_ROW_SHAPE');continue;}
  const [path,sha,decision,count]=row;
  if(typeof path!=='string'||path.startsWith('/')||path.includes('..'))errors.push('UNSAFE_OBJECT_PATH');
  if(paths.has(path))errors.push('DUPLICATE_OBJECT_PATH');
  paths.add(path);
  if(!/^[a-f0-9]{40}$/.test(sha)||!Number.isInteger(count)||count<0)errors.push('BAD_SOURCE_EVIDENCE');
  if(!Object.hasOwn(c?.decision_codes??{},decision))errors.push('UNKNOWN_DECISION_CODE');
 }
 if(!c.objects?.some(row=>row[0]==='src/core.mjs')||!c.objects?.some(row=>row[0]==='ontology.json'))errors.push('PRODUCT_OWNERS_ABSENT');
 // The follow-up PR may change historical baseline objects only when the exact
 // BEFORE and AFTER Git blob IDs are independently named. A new arbitrary
 // allowlist would silently weaken the 315-object source-provenance guarantee.
 const amendment=c?.pr58_verified_document_amendments;
 if(amendment?.schema!=='ikant-scoped-original-blob-amendments/1'||
    amendment?.status!=='SOURCE_SCOPED_PENDING_FINAL_PR_SHA_NATIVE_PROOF'||
    !Array.isArray(amendment?.files)||amendment.files.length!==pr58AmendmentPaths.length)
   errors.push('PR58_AMENDMENT_SCHEMA');
 const declared=new Map(),orig=new Map((c.objects??[]).map(r=>[r[0],r[1]]));
 const classes=c?.deductive_class_source_transitions,classFiles=new Map(),expectedClass=new Map(Object.entries({".github/workflows/recurrent-integral.yml":"ee8624caeac01d2c84980825948d42fb741c298d","contracts/documentation-reader-dod.json":"be356251d21f2f082d6fab8469dabc2db4145e3f","docs/COGNITIVE_RESPONSIBILITIES.md":"9a78d1dc8097a3b6d60af3151dc1e8b800ac6886","scripts/adaptive-local-adoption.mjs":"3ff1112a2d092c3d6ef0ebf3e5ab5b4c79e617f2","scripts/adaptive-recurrent-learning.mjs":"ceb9d1903da2089fe419cf825b765482614360a3","src/cognitive-backlog.mjs":"44247eec4a1ec8a2348589119acc82c2bf1d9c32","src/faculties.mjs":"85e48418e2c87d88b1e7340f8a42ac9386ae9f65","test/adaptive-recurrent-learning.test.mjs":"4996b101377bdce6a640bb6e892bf252bbe01523","test/adaptive-strategy.test.mjs":"506457dc092218e6deb94b694ff5c7da02bc48a4","test/adaptive-utility-measurement.test.mjs":"facd213bd194e1ffb144bc53ebc5855789be6cb7","test/constitutional-integrity.test.mjs":"9a2778fd9fa10f5f68bde9ea806080a9657f0ee8","test/falsify.mjs":"0539f1ad104127de1a35bc4c1296c19f3e6d7d3d","test/functional-access.test.mjs":"e7548c0014165305213e97c34ae6db17c8ddc28d","test/repository-simplification-contract.test.mjs":"95bc7a007a22f6309aaf4e10380b49e51384cd85","test/surface-unification.test.mjs":"848e7572e44ede3e171140346ae3bd7773f21f28"}));
 if(classes?.schema!=='ikant-deductive-class-source-transitions/1'||classes.source_base_sha!=='e3ccecaeaff898038b86e8e1bad54494a9c4cc21'||classes.external_release!=='BLOCKED_EXTERNAL'||!Array.isArray(classes.files)||classes.files.length!==expectedClass.size)errors.push('CLASS_TRANSITION_SCHEMA');
 for(const row of Array.isArray(classes?.files)?classes.files:[]){if(!expectedClass.has(row?.path)||classFiles.has(row.path)||row.previous_active_blob_sha!==expectedClass.get(row.path)||row.baseline_blob_sha!==(orig.get(row.path)??null)||!row.reason||!existsSync(join(ROOT,row.path))||gitBlob(readFileSync(join(ROOT,row.path)))!==resolveEngineering(row.path,row.allowed_blob_sha)||row.allowed_blob_sha===row.previous_active_blob_sha)errors.push('CLASS_SOURCE_DRIFT:'+row?.path);classFiles.set(row.path,row);}
 const resolveClass=(path,previous)=>resolveEngineering(path,classFiles.get(path)?.previous_active_blob_sha===previous?classFiles.get(path).allowed_blob_sha:previous);
 const method=c?.method_effect_source_transitions,methodFiles=new Map(),expectedMethod=new Map(Object.entries({".github/workflows/recurrent-integral.yml":"4e23d18b4e89d3fdea7f1af0e2547a289b59cc07","AGENTS.md":"007a12ae2a893b9e150b06842c06e91c68d08379","contracts/canonical-roadmap.json":"fa866acfcb5b3ddbdc316faca9467422206975b9","contracts/documentation-reader-dod.json":"fdf66edeefb92c4e0b6c6771869912be04858ca6","contracts/knowledge-triangle.json":"a2bb86410c99f37b2026fe3473cd4b80bd23e113","docs/COGNITIVE_RESPONSIBILITIES.md":"13ee8ace2e7173743bdb13a09ee5ec9f1cd25f1f","docs/ROADMAP.md":"e570e2b318e53f4d79cce8aa58a3f420e72a70ba","scripts/adaptive-local-adoption.mjs":"ffcf9da06da1844794586faf98967ceffb9b7c69","scripts/adaptive-recurrent-learning.mjs":"5ece82f2b412f5238649bbb688c63064676512fb","scripts/canonical-roadmap-mutants.mjs":"7860cc19c5ec5a99eef6758e4af036cc9686746d","scripts/decision-control-contract-check.mjs":"6a2044bef42e406b1a0d1de332b1d021754d0c49","scripts/recurrent-integral-completion.mjs":"6c6e0957d34d179b0f1e33bc8dca917ea973476f","scripts/roadmap-alignment.mjs":"f8536fd6dc7ad3d5ff1b402f594ea46ff3871add","src/cognitive-backlog.mjs":"59576a39279d7c862ac77069d3c8eafe4f8edbde","src/core.mjs":"555deef20ad39c606d59c05eb9f3e32391e1b7c9","src/faculties.mjs":"92cc2746cabe00ca63a63a416311d8c215191bed","test/adaptive-recurrent-learning.test.mjs":"60a798e38c68a377eb6a274ac0da36cbc6b5d9c0","test/adaptive-strategy.test.mjs":"4926e46f62c6df79b01c92d19918fb15c5c7ff54","test/adaptive-utility-measurement.test.mjs":"ced9eb0c7e72aba80ba083f3ef13a3005d70c098","test/canonical-roadmap.test.mjs":"7972cdd9ff6dbb085439378b7c22d0b930a8954b","test/complete-cognition.test.mjs":"478095c4c420f5b954695faea4e310a226a705dc","test/decision-control-contract.test.mjs":"52a700002c67a9b92412260be366b133aef51a51","test/documentation-reticulum.test.mjs":"d756a78612af80a23ae5c7d86edab548adc3a818","test/falsify.mjs":"9038b547f383fd715a3000e1c51e13c2b2bdf127","test/functional-access.test.mjs":"5781cb36c51f8fb671ed0e813030c6ae5ffe8263","test/repository-simplification-contract.test.mjs":"fb3d5b52b93e997b0391351e13c4eca84c94f030","test/roadmap-alignment.test.mjs":"1eae8ddf23954fd2c7a939721ff1e2e3e0a29f7a","test/roadmap-continuation.test.mjs":"16dfef69313892423be2c5f5bfa2d95a6b158767","test/surface-unification.test.mjs":"25addbaf4c37e97cb466b91a390bd802cac4ce18"}));
 if(method?.schema!=='ikant-method-effect-source-transitions/1'||method.source_base_sha!=='a4220342d9d841fa7c08e45fa7521c7a49772e0d'||method.external_release!=='BLOCKED_EXTERNAL'||!Array.isArray(method.files)||method.files.length!==expectedMethod.size)errors.push('METHOD_TRANSITION_SCHEMA');
 for(const row of Array.isArray(method?.files)?method.files:[]){if(!expectedMethod.has(row?.path)||methodFiles.has(row.path)||row.previous_active_blob_sha!==expectedMethod.get(row.path)||row.baseline_blob_sha!==(orig.get(row.path)??null)||!row.reason||!existsSync(join(ROOT,row.path))||gitBlob(readFileSync(join(ROOT,row.path)))!==resolveClass(row.path,row.allowed_blob_sha)||row.allowed_blob_sha===row.previous_active_blob_sha)errors.push('METHOD_SOURCE_DRIFT:'+row?.path);methodFiles.set(row.path,row);}
 const resolveMethod=(path,previous)=>resolveClass(path,methodFiles.get(path)?.previous_active_blob_sha===previous?methodFiles.get(path).allowed_blob_sha:previous);
 const f04=c?.unified_governance_source_transitions,f04Files=new Map(),expectedF04=new Map(Object.entries({".github/workflows/recurrent-integral.yml":"8d0610814df8925e53dd16a41c094ff2cef0b1fc","AGENTS.md":"019e6512e97846811410949e6260c2ab06ef4cab","README.md":"dd60ef7dc7dcf3725794c014015d79c1cf30327b","contracts/canonical-roadmap.json":"740b5e90e348200d228ae031b55cdab79c9a7f3f","contracts/documentation-reader-dod.json":"e98fd89c0ca656f9d4210b83aec69cbf8079aea6","docs/DEVELOPMENT_TRAJECTORY.md":"83c1e3b3b2efd4b5e29a53d1ddf21c081ee5c5b3","docs/DOCUMENTATION_REGISTER.md":"e50ca164b5cb3692ff488f3f60fd04d0c8d8b336","docs/INDEX.md":"282a35ce962da1932d70cebb849c49a5eee9ca4a","docs/ROADMAP.md":"96cee3a8de01389159dd95f55a20068ce4d4495b","scripts/canonical-roadmap-check.mjs":"10d288131bd24ffb2ac2ecb91a331bc4a9b40eac","scripts/canonical-roadmap-mutants.mjs":"7346c1f760ea81b8adba0d71cde31839c3479a74","scripts/roadmap-alignment.mjs":"128f916721e4991ff6040dc326b2ed5816106fa3","scripts/roadmap-continuation.mjs":"7df9ef83b58a203d53f0b32dc71fa4f1a979154b","test/canonical-roadmap.test.mjs":"08fb4972cd7adb084aa9680c38210aad8134c200","test/documentation-reticulum.test.mjs":"e1671b274991b5eb1a4bbc93d202a4b0b927efdd","test/repository-simplification-contract.test.mjs":"7b29a064c40f45fff8066d07250e58fe7b1441f6","test/roadmap-alignment.test.mjs":"88bd9fb86f0eb72df6266a039a75da8d1c320646","test/roadmap-continuation.test.mjs":"f0414609501bedc829dc913d1e04894f687002ba"}));
 if(f04?.schema!=='ikant-unified-governance-source-transitions/1'||f04.source_base_sha!=='c6c56fdc6ba239c96f1c33f10703f6506ef529ad'||f04.external_release!=='BLOCKED_EXTERNAL'||!Array.isArray(f04.files)||f04.files.length!==expectedF04.size)errors.push('F04_TRANSITION_SCHEMA');
 for(const row of f04?.files??[]){
  if(!expectedF04.has(row.path)||f04Files.has(row.path)||row.previous_active_blob_sha!==expectedF04.get(row.path)||row.baseline_blob_sha!==(orig.get(row.path)??null)||!row.reason||!existsSync(join(ROOT,row.path))||gitBlob(readFileSync(join(ROOT,row.path)))!==resolveMethod(row.path,row.allowed_blob_sha)||row.allowed_blob_sha===row.previous_active_blob_sha)errors.push('F04_SOURCE_DRIFT:'+row.path);
  f04Files.set(row.path,row);
 }
 const resolveF04=(path,previous)=>resolveMethod(path,f04Files.get(path)?.previous_active_blob_sha===previous?f04Files.get(path).allowed_blob_sha:previous);
 const experimental=c?.experimental_self_source_transitions,experimentalFiles=new Map(),expectedExperimental=new Map([[".github/workflows/recurrent-integral.yml","506f0bc73df55f6b0b2e94090b7961585223caad"],["contracts/documentation-reader-dod.json","45fa6c7574cfbab5ad9e36fde3dd341e1fd9ed98"],["contracts/knowledge-triangle.json","22644ef473bc68d69dcaf1cf2deca6071479b5c3"],["docs/COGNITIVE_RESPONSIBILITIES.md","c5c22061ec9ad5b1dda6108f5a3453328b5c4876"],["ontology.json","2d919e60cdf0c344ada6382cf82ed9aa13a76887"],["scripts/adaptive-local-adoption.mjs","695c38b546fb3f29b80ae62b61b248c04b661fe0"],["scripts/adaptive-recurrent-learning.mjs","1ab003bd3c1985a8b514261fc1c71581f0ed0d1d"],["scripts/adaptive-strategy-synthesis.mjs","b90f7a15fbbda141c0b9ae126d8c03cac125380b"],["scripts/decision-control-contract-check.mjs","a3d98dc7b16699fba4a22445316de368bdddcd3b"],["scripts/recurrent-integral-completion.mjs","b23d6aa279087995a7e3fcabc6a9c9d6de4d4caf"],["src/cognitive-backlog.mjs","c317eafe4281e58a8e1b57b1f70b4b4ec1380342"],["src/core.mjs","43724c995fd0c2e2f818592f0a90920685eedbbe"],["src/faculties.mjs","a39f96bf44e7f8144b0f43278a161d012f48da6b"],["src/openai-responses.mjs","e95f1e73079c8ee506a82a4635c595d7052f16ab"],["test/adaptive-recurrent-learning.test.mjs","503849c437f896047875bbd442f462e2769fabe5"],["test/adaptive-strategy-synthesis.test.mjs","cfb1a81ed27a8a86874171944c82a0011b02ace6"],["test/adaptive-strategy.test.mjs","438da118ffbd21f51e38d9a43991a69629b49cde"],["test/adaptive-utility-measurement.test.mjs","53401ba67a6921d7b2d812539527b47bae876221"],["test/complete-cognition.test.mjs","27e4c12f298e8478f776c14b4cae31e8009a37d1"],["test/decision-control-contract.test.mjs","4b4cf9528d44924df59da29ab540c9283cfe4253"],["test/functional-access.test.mjs","c5e457a6a14a7b0f220c8df8fbe66f13992f18b0"],["test/r11-self-regulation.test.mjs","ea63d5dcf253a02f2f9867997d827449364b1dfb"],["test/repository-simplification-contract.test.mjs","6f4d08103901644d8f6004feff0969de91c36570"],["test/surface-unification.test.mjs","23313e0091bdeb10d9e6b2455ddcffe32ce2ecde"],["test/w2-bounded-fallback.test.mjs","b2e74bf767c0c660a68b16c33ddcd7dda2b2609a"]]);
 if(experimental?.schema!=='ikant-experimental-self-source-transitions/1'||experimental?.source_base_sha!=='e615f0f276755a0283d3a08364c299d88697d945'||experimental?.external_release!=='BLOCKED_EXTERNAL'||!Array.isArray(experimental?.files)||experimental.files.length!==expectedExperimental.size)errors.push('EXPERIMENTAL_SELF_TRANSITION_SCHEMA');
 for(const row of Array.isArray(experimental?.files)?experimental.files:[]){const known=expectedExperimental.get(row?.path);if(!expectedExperimental.has(row?.path)||experimentalFiles.has(row.path)||!row.reason||row.baseline_blob_sha!==(orig.get(row.path)??null)||row.previous_active_blob_sha!==known||!existsSync(join(ROOT,row.path))||gitBlob(readFileSync(join(ROOT,row.path)))!==resolveF04(row.path,row.allowed_blob_sha)||row.allowed_blob_sha===known)errors.push('EXPERIMENTAL_SELF_SOURCE_DRIFT:'+row?.path);experimentalFiles.set(row.path,row);}
 const resolveExperimental=(path,previous)=>resolveF04(path,experimentalFiles.get(path)?.previous_active_blob_sha===previous?experimentalFiles.get(path).allowed_blob_sha:previous);
 const attributable=c?.attributable_experience_source_transitions,attributableFiles=new Map(),expectedAttributable=new Map([["contracts/documentation-reader-dod.json","16ecbacd4f518c7131e6372f30ac270e29ef833f"],["docs/COGNITIVE_RESPONSIBILITIES.md","58eb85ac4400e1ee60ba0860a8ecc4490d6c22a3"],["scripts/adaptive-local-adoption.mjs","1a7e99720933ea04dd5c1b1970f3371b75038654"],["scripts/adaptive-recurrent-learning.mjs","ed3a22c04e55e99658e3dae641df48bb8c633278"],["scripts/adaptive-strategy-synthesis.mjs","619be943b00358a074b68bd797431f8bd627973e"],["test/adaptive-local-adoption.test.mjs","cd315c651c96a5da0950b04d935a047fd95102b6"],["test/adaptive-strategy-synthesis.test.mjs","90c1ce7ca0fe4b87b0f755952f7b7d2ba510adfe"],["test/repository-simplification-contract.test.mjs","8e2672b7078475bcebb9583aa64d0807c0d519c7"]]);
 if(attributable?.schema!=='ikant-attributable-experience-source-transitions/1'||attributable?.source_base_sha!=='fba85cfe0bf712f50980d1e3be302b6c345e85b2'||attributable?.external_release!=='BLOCKED_EXTERNAL'||!Array.isArray(attributable?.files)||attributable.files.length!==expectedAttributable.size)errors.push('ATTRIBUTABLE_TRANSITION_SCHEMA');
 for(const row of Array.isArray(attributable?.files)?attributable.files:[]){const known=expectedAttributable.get(row?.path);if(!expectedAttributable.has(row?.path)||attributableFiles.has(row.path)||!row.reason||row.baseline_blob_sha!==(orig.get(row.path)??null)||row.previous_active_blob_sha!==known||!existsSync(join(ROOT,row.path))||gitBlob(readFileSync(join(ROOT,row.path)))!==resolveExperimental(row.path,row.allowed_blob_sha)||row.allowed_blob_sha===known)errors.push('ATTRIBUTABLE_SOURCE_DRIFT:'+row?.path);attributableFiles.set(row.path,row);}
 const resolveAttributable=(path,previous)=>resolveExperimental(path,attributableFiles.get(path)?.previous_active_blob_sha===previous?attributableFiles.get(path).allowed_blob_sha:previous);
 const constitutional=c?.constitutional_integrity_source_transitions,constitutionalFiles=new Map(),expectedConstitutional=new Map([[".github/workflows/recurrent-integral.yml","e55e6699f7673d81e2eb27158422f873a900aed1"],["contracts/documentation-reader-dod.json","5fe7e1039f2384cd872323cdcafc8b27d0b56ded"],["docs/COGNITIVE_RESPONSIBILITIES.md","42b31f3274b6c9c0837b15af446ec8e64797dab7"],["ontology.json","bb7875afde05a6f61e167dd9bcd198fa3227e9c7"],["scripts/adaptive-local-adoption.mjs","4f0b7cda44df33ee78021e6692dfcb0d7c0ac71f"],["scripts/adaptive-recurrent-learning.mjs","6949040ef6e4fb8e1c64e99e83fabdb934b3f133"],["scripts/decision-control-contract-check.mjs","11fb0b44787070c2b099d6dd5c094e963f1ad765"],["scripts/m1-parity-mutants.mjs","ebcbc25347c67de18fee0c634a7dec0d2d735781"],["src/cognitive-backlog.mjs","8e105c397bc4bcfc5514a6629d3f5babe5d4134e"],["src/faculties.mjs","bec837f37a702cab9d3764337defbc48fdd5776c"],["src/store.mjs","2825ca69f1930c342f7a7c526df98a7d45f68e32"],["test/adaptive-strategy.test.mjs","ea053b08fcc434da80c6cfd3ab646f2cc8c57cd6"],["test/adaptive-utility-measurement.test.mjs","7350a5689c4666bc01c311aec434be3038de55bd"],["test/constitutional-integrity.test.mjs",null],["test/decision-control-contract.test.mjs","f5275d6b57a601def0d9cf1e7ce5c990a8b7d8ba"],["test/dialogue-composition-adoption.test.mjs","fe4e401a94f6f0d328f5459e8fa23bde81cac10e"],["test/e2e.test.mjs","81e123d9157cdec8d6149a0136ecdcaa2b72ca91"],["test/falsify.mjs","a9e0673298126568a8fd230f8921197b768f9c45"],["test/functional-access.test.mjs","8951bd3e6022bed7a8f45960c5aa065a64d11601"],["test/repository-simplification-contract.test.mjs","83d9910367fcca47da8493cafd2810776959c90d"],["test/session-transaction-recovery.test.mjs","ee61a78a37d64845295c3af5e13e01f0c2b56616"],["test/surface-unification.test.mjs","62665daf20eca17e2148b1e9fd352645e3d12744"],["test/w2-bounded-fallback.test.mjs","3fddc8d2d835a743dd6f4fe7121e0bdd2d7a2c60"]]);
 if(constitutional?.schema!=='ikant-constitutional-integrity-source-transitions/1'||constitutional?.source_base_sha!=='6d876c9f1ecbc19eae2a19791a73e8be1c7baaac'||constitutional?.external_release!=='BLOCKED_EXTERNAL'||!Array.isArray(constitutional?.files)||constitutional.files.length!==expectedConstitutional.size)errors.push('CONSTITUTIONAL_TRANSITION_SCHEMA');
 for(const row of Array.isArray(constitutional?.files)?constitutional.files:[]){const known=expectedConstitutional.get(row?.path);if(!expectedConstitutional.has(row?.path)||constitutionalFiles.has(row.path)||!row.reason||row.baseline_blob_sha!==(orig.get(row.path)??null)||row.previous_active_blob_sha!==known||!existsSync(join(ROOT,row.path))||gitBlob(readFileSync(join(ROOT,row.path)))!==resolveAttributable(row.path,row.allowed_blob_sha)||row.allowed_blob_sha===known)errors.push('CONSTITUTIONAL_SOURCE_DRIFT:'+row?.path);constitutionalFiles.set(row.path,row);}
 const resolveConstitutional=(path,previous)=>resolveAttributable(path,constitutionalFiles.get(path)?.previous_active_blob_sha===previous?constitutionalFiles.get(path).allowed_blob_sha:previous);
 const os15=c?.oneshell_composition_source_transitions,hostCompositionFiles=new Map(),expectedOS15=new Map([[".github/workflows/recurrent-integral.yml",["c2ef514d9e13df91dbf75f80876855a010599e9c","e55e6699f7673d81e2eb27158422f873a900aed1"]],["contracts/documentation-reader-dod.json",["9153ae848febf01faf58254a5097b8db0578e232","5fe7e1039f2384cd872323cdcafc8b27d0b56ded"]],["project/ONESHELL_EPISTEMIC_LIBRARY.md",["909c75277a141018a9b56d7c931e792c12176d89","0d64f4bcee0d06f0ac43f5d7acf35d3a26483a41"]],["project/ONESHELL_PRESENTATION.md",["a3757329d1f1a1718759bd1659ee38b28ea3cdb6","f6840508c34e6a0f6725d8dbae7540d71f3c5563"]],["project/PROMPT.md",["091da57af4eb1175a354e0e7c4b85b37e0fa3885","be92cb1b94536d1ccfbc3d4762ecf1a52bb4b9b2"]],["test/adaptive-strategy.test.mjs",["00fa1d8a385ed7daf23598541d7e89d19201779a","ea053b08fcc434da80c6cfd3ab646f2cc8c57cd6"]],["test/adaptive-utility-measurement.test.mjs",["f76e24c9dfc881a15ca065d17bb69693c2bf1c15","7350a5689c4666bc01c311aec434be3038de55bd"]],["test/handoff-link-live-contract.test.mjs",["ab5b23b4f4e5968ad9a284d34b2568c89642bc29","def1538ec9122589d123561af16132a8bcae09ff"]]]);
 if(os15?.schema!=='ikant-oneshell-composition-source-transitions/1'||os15?.source_base_sha!=='a4549e050aca55c3ee508561b1de910785fc0688'||os15?.external_release!=='BLOCKED_EXTERNAL'||!Array.isArray(os15?.files)||os15.files.length!==expectedOS15.size)errors.push('OS15_TRANSITION_SCHEMA');
 for(const row of Array.isArray(os15?.files)?os15.files:[]){const pair=expectedOS15.get(row?.path);if(!pair||hostCompositionFiles.has(row.path)||!row.reason||row.baseline_blob_sha!==(orig.get(row.path)??null)||row.previous_active_blob_sha!==pair[0]||row.allowed_blob_sha!==pair[1]||!existsSync(join(ROOT,row.path))||gitBlob(readFileSync(join(ROOT,row.path)))!==resolveConstitutional(row.path,row.allowed_blob_sha))errors.push('OS15_SOURCE_DRIFT:'+row?.path);if(row?.path)hostCompositionFiles.set(row.path,row);}
 const resolveOS15=(path,previous)=>resolveConstitutional(path,hostCompositionFiles.get(path)?.previous_active_blob_sha===previous?hostCompositionFiles.get(path).allowed_blob_sha:previous);
 const qualified=c?.qualified_cognitive_value_source_transitions,qualifiedFiles=new Map(),expectedQualified=new Map([["scripts/adaptive-local-adoption.mjs",["a181dd94ade8d2a2b99fec443b27517979319056","4f0b7cda44df33ee78021e6692dfcb0d7c0ac71f"]],["scripts/adaptive-recurrent-learning.mjs",["efa57e0e0b3f9c06f22f3ddaa633ff8bf85b9085","6949040ef6e4fb8e1c64e99e83fabdb934b3f133"]],["test/adaptive-recurrent-learning.test.mjs",["49d8d05b584a751df9152c3c671bca329d41f64e","503849c437f896047875bbd442f462e2769fabe5"]],["docs/COGNITIVE_RESPONSIBILITIES.md",["2545aa48cbe7119f9248ee2c4506cc331067ba3a","42b31f3274b6c9c0837b15af446ec8e64797dab7"]],["contracts/documentation-reader-dod.json",["9c5c635e4e116f4065c6678ffd87902794f37e69","9153ae848febf01faf58254a5097b8db0578e232"]],["src/core.mjs",["d08123039a5a51acfd9c6c7117c02140204d76b4","43724c995fd0c2e2f818592f0a90920685eedbbe"]],["src/cognitive-backlog.mjs",["cef05540a4b30ca3fcfe1eb071c150bf523abc74","8e105c397bc4bcfc5514a6629d3f5babe5d4134e"]],["contracts/surface-unification.json",["b84b53e73b5194f033a3363fe26e7b0c12111b42","e3caa25d8892b110afe59d574f3ec97d515f4e4c"]],["contracts/functional-access.json",["d8c67f16c6ca787686539270b7b6a66e6415cbe7","d7ae625276b66633199c40c6291d2179c6145235"]],["contracts/knowledge-triangle.json",["6b3e6236ac56db63f2b431653bd55d8c04dd3bc7","22644ef473bc68d69dcaf1cf2deca6071479b5c3"]],["scripts/decision-control-contract-check.mjs",["5969cc7fbb81f65ca0b8ce3b32f45549214c6080","11fb0b44787070c2b099d6dd5c094e963f1ad765"]],["test/decision-control-contract.test.mjs",["0368867b6977bf6df7a663b48673ab284aaee93e","f5275d6b57a601def0d9cf1e7ce5c990a8b7d8ba"]],["scripts/recurrent-integral-completion.mjs",["9287ebbc9714306e18ae253963f4b5a1fd73e9a5","b23d6aa279087995a7e3fcabc6a9c9d6de4d4caf"]],["test/adaptive-strategy.test.mjs",["70322761541368704891819c35bb7a8896dba84c","00fa1d8a385ed7daf23598541d7e89d19201779a"]],["test/adaptive-utility-measurement.test.mjs",["cb7bce8f9f39d6118e1ebba83d399bba2c0dbea9","f76e24c9dfc881a15ca065d17bb69693c2bf1c15"]],[".github/workflows/recurrent-integral.yml",["296fd49c6c4aaf8d03fa8b444e39c5fd7ca526d8","c2ef514d9e13df91dbf75f80876855a010599e9c"]],["test/counterfactual-epistemic-revision.test.mjs",["1615fdd89053146a3e2d32ef0f8a07faaa63912b","52a2f3eab9c0c5a8ebd1bf92d1c6513a45530940"]],["ontology.json",["d95e07312293bd8c35d6d73274ccc359e93234e5","bb7875afde05a6f61e167dd9bcd198fa3227e9c7"]],["README.md",["c9e304bcb2243f26fecfe9b78e8b89c56828bbb4","dd60ef7dc7dcf3725794c014015d79c1cf30327b"]],["docs/INDEX.md",["3a71294a814f53dfe5690fff0a05998214f6f50e","282a35ce962da1932d70cebb849c49a5eee9ca4a"]],["docs/DOCUMENTATION_REGISTER.md",["dcbd0371a1a8fbac67ea40a6887d623d89a14352","e50ca164b5cb3692ff488f3f60fd04d0c8d8b336"]],["docs/MCP_FIRST_DEVELOPER.md",["c72d3a36a97e5a66e1b83f7f9a09590994f4d3dd","b6d24397e68c4451612569c42fff7031df5ac918"]],["test/cognitive-documentation-contract.test.mjs",["31a7891216cebfba6cd0800a0ab84ee316c9717f","0010901aa51e4b933a9bfbc5fe17ff52cffbacdb"]],["test/w2-bounded-fallback.test.mjs",["9c915c2f323ae21df2f9594b779b26d2729c3e76","3fddc8d2d835a743dd6f4fe7121e0bdd2d7a2c60"]],["test/falsify.mjs",["e894ea00f29e8122a3843ea62a3519588b20ed4b","a9e0673298126568a8fd230f8921197b768f9c45"]]]);
 if(qualified?.schema!=='ikant-qualified-cognitive-value-source-transitions/1'||qualified?.source_base_sha!=='2299a055d64be5c975485f67874cad0281b415ef'||qualified?.external_release!=='BLOCKED_EXTERNAL'||qualified?.files?.length!==expectedQualified.size)errors.push('QUALIFIED_VALUE_TRANSITION_SCHEMA');
 for(const row of qualified?.files??[]){const pair=expectedQualified.get(row.path);if(!pair||qualifiedFiles.has(row.path)||!row.reason||row.baseline_blob_sha!==(orig.get(row.path)??null)||row.previous_active_blob_sha!==pair[0]||row.allowed_blob_sha!==pair[1]||!existsSync(join(ROOT,row.path))||gitBlob(readFileSync(join(ROOT,row.path)))!==resolveOS15(row.path,row.allowed_blob_sha))errors.push('QUALIFIED_VALUE_SOURCE_DRIFT:'+row.path);qualifiedFiles.set(row.path,row);}
 const resolveQualified=(path,previous)=>resolveOS15(path,qualifiedFiles.get(path)?.previous_active_blob_sha===previous?qualifiedFiles.get(path).allowed_blob_sha:previous);
 const os14=c?.oneshell_host_first_source_transitions,hostFirstFiles=new Map(),expectedOS14=new Map([[".github/workflows/recurrent-integral.yml",["bba720ecd8c226d0e125e0bee544b056e55f5a00","296fd49c6c4aaf8d03fa8b444e39c5fd7ca526d8"]],["contracts/documentation-reader-dod.json",["7df1c11f527c34f3d41269288bdd0a437d3b050d","9c5c635e4e116f4065c6678ffd87902794f37e69"]],["project/INSTALL_SESSION_CHAT.md",["4a0c59bd2672957f24e7dceef4382aedd1f0dd6d","90f93fd1338b1a771faf198c60ae46c414a15d32"]],["project/ONESHELL_EPISTEMIC_LIBRARY.md",["462a9d38a9cefc1159a3ffee693920b38cbb6d40","909c75277a141018a9b56d7c931e792c12176d89"]],["project/ONESHELL_PRESENTATION.md",["5b7ab7dfa47adb3e20d8029877e71efc28b9c144","a3757329d1f1a1718759bd1659ee38b28ea3cdb6"]],["project/PROMPT.md",["2eeeea45d4982851521f4a590482a9178537433b","091da57af4eb1175a354e0e7c4b85b37e0fa3885"]],["test/adaptive-strategy.test.mjs",["9591485eefff87fc4e9371560fa1662b0bde34b9","70322761541368704891819c35bb7a8896dba84c"]],["test/adaptive-utility-measurement.test.mjs",["083f2052067cbbb5d25e280e54d328d8778f1d43","cb7bce8f9f39d6118e1ebba83d399bba2c0dbea9"]],["test/central-self-handoff-coherence.test.mjs",["f9f1db8d5a6371357677e460248b22a377c8eb5e","4a28cef7f25ded9b63d9875a936b843c0dee24e5"]],["test/handoff-link-live-contract.test.mjs",["a13c906d97fb5275809fcc2d06f67f1a4e44f652","ab5b23b4f4e5968ad9a284d34b2568c89642bc29"]]]);
 if(os14?.schema!=='ikant-oneshell-host-first-source-transitions/1'||os14?.source_base_sha!=='9c88043cf67dc6d78f19345ec3813f2cf0106781'||os14?.external_release!=='BLOCKED_EXTERNAL'||os14?.files?.length!==expectedOS14.size)errors.push('OS14_TRANSITION_SCHEMA');
 for(const row of os14?.files??[]){const pair=expectedOS14.get(row.path);if(!pair||hostFirstFiles.has(row.path)||!row.reason||row.baseline_blob_sha!==(orig.get(row.path)??null)||row.previous_active_blob_sha!==pair[0]||row.allowed_blob_sha!==pair[1]||!existsSync(join(ROOT,row.path))||gitBlob(readFileSync(join(ROOT,row.path)))!==resolveQualified(row.path,row.allowed_blob_sha))errors.push('OS14_SOURCE_DRIFT:'+row.path);hostFirstFiles.set(row.path,row);}
 const resolveOS14=(path,previous)=>resolveQualified(path,hostFirstFiles.get(path)?.previous_active_blob_sha===previous?hostFirstFiles.get(path).allowed_blob_sha:previous);
 const os13=c?.oneshell_recovery_source_transitions,os13Files=new Map(),expectedOS13=new Map([[".github/workflows/recurrent-integral.yml",["d3b4bf475f35776d45df6e8d6becb94855a64e3b","bba720ecd8c226d0e125e0bee544b056e55f5a00"]],["contracts/documentation-reader-dod.json",["9fcae7d65ca151e8b8308143369743c66a0ce030","7df1c11f527c34f3d41269288bdd0a437d3b050d"]],["contracts/surface-unification.json",["92ef83c31f5d237efcfdb6220eba505492554377","b84b53e73b5194f033a3363fe26e7b0c12111b42"]],["project/INSTALL_SESSION_CHAT.md",["8fe4a97fc5666bef9cdeb89873909b77b46372f3","4a0c59bd2672957f24e7dceef4382aedd1f0dd6d"]],["project/ONESHELL_EPISTEMIC_LIBRARY.md",["d13d7f70cdd9db1a0e8b37939c18cbc515542f39","462a9d38a9cefc1159a3ffee693920b38cbb6d40"]],["project/ONESHELL_PRESENTATION.md",["18eab8bd62c24eac2da69627dbe064c233a50937","5b7ab7dfa47adb3e20d8029877e71efc28b9c144"]],["project/PROMPT.md",["863fc68c443fa5735f871ab6262fee122ceb33e7","2eeeea45d4982851521f4a590482a9178537433b"]],["scripts/adaptive-local-adoption.mjs",["af2eb206a02d3669886960b6b29d0655d0f1a2f8","a181dd94ade8d2a2b99fec443b27517979319056"]],["scripts/adaptive-recurrent-learning.mjs",["dbf24e5366578e66da6ffa652a557da92bc9f60a","efa57e0e0b3f9c06f22f3ddaa633ff8bf85b9085"]],["src/oneshell-visual.mjs",["c708fbc73544a32c73840ab3ab01bba2273db326","0eadb4124470ee2c4f69b8f18c9d28e8d1568d1d"]],["src/session-chat.mjs",["61925f5d42e2b26cefe10d195a3b03a9cdac1dc7","bfe3f5b9c6e664fe5b052a7918d4a954b1991e59"]],["test/adaptive-strategy.test.mjs",["f8017ef424fdd2e72c41c39bcf64aab63a0f61f8","9591485eefff87fc4e9371560fa1662b0bde34b9"]],["test/adaptive-utility-measurement.test.mjs",["b25e7cca0fb1e2980e4df148d54faab554daf088","083f2052067cbbb5d25e280e54d328d8778f1d43"]],["test/central-self-handoff-coherence.test.mjs",["d863b87a22841c65bbf3be44d129f6c975063310","f9f1db8d5a6371357677e460248b22a377c8eb5e"]],["test/diary-single-consent.test.mjs",["548eda6980a6a2578668e39667933d9ff287e3ec","fddf3e16ef720cc110d91101ecfd0bce3eb96224"]],["test/w4-guided-reader.test.mjs",["d3355f415fd256f56b9d959d5b262cf099ceb526","d4a17314e2970c345e29a8d59c03186fc3c27068"]],["test/w4-reader-provenance.test.mjs",["558a01a15a2c4d800a4f768235871bde33764a7b","1d98ef527fd07c8842dc3b13e331a056fde28485"]]]);
 if(os13?.schema!=='ikant-oneshell-recovery-source-transitions/1'||os13?.source_base_sha!=='5dc811d0359562e5d5f1f69ccec754f20087f192'||os13?.external_release!=='BLOCKED_EXTERNAL'||os13?.files?.length!==expectedOS13.size)errors.push('OS13_TRANSITION_SCHEMA');
 for(const row of os13?.files??[]){const pair=expectedOS13.get(row.path);if(!pair||os13Files.has(row.path)||!row.reason||row.baseline_blob_sha!==(orig.get(row.path)??null)||row.previous_active_blob_sha!==pair[0]||row.allowed_blob_sha!==pair[1]||!existsSync(join(ROOT,row.path))||gitBlob(readFileSync(join(ROOT,row.path)))!==resolveOS14(row.path,row.allowed_blob_sha))errors.push('OS13_SOURCE_DRIFT:'+row.path);os13Files.set(row.path,row);}
 const resolveOS13=(path,previous)=>resolveOS14(path,os13Files.get(path)?.previous_active_blob_sha===previous?os13Files.get(path).allowed_blob_sha:previous);
 const q0=c?.durable_export_source_transitions,q0Files=new Map(),expectedQ0=new Map([[".github/workflows/recurrent-integral.yml",["5377bab3030759a79ada65fb204694cdbca7330c","d3b4bf475f35776d45df6e8d6becb94855a64e3b"]],["contracts/decision-control-admission.json",["9198019abc8b38fd485639725972c5d4d55b8190","3ff772ff1d7d90010c3ccf7de6dd47e00f765516"]],["contracts/documentation-reader-dod.json",["fd78722ee165a29f9c29ae52a7c1ccdfeb0a4a15","9fcae7d65ca151e8b8308143369743c66a0ce030"]],["contracts/functional-access.json",["0e54bc4d766a95ac590055c47fe6a39b2de2872d","d8c67f16c6ca787686539270b7b6a66e6415cbe7"]],["contracts/knowledge-triangle.json",["fe043be07f8aa90b5a56bb058473572fd856d806","6b3e6236ac56db63f2b431653bd55d8c04dd3bc7"]],["contracts/surface-unification.json",["a533ed3beb2ae09e243550c29c24e1c5f8d290bc","92ef83c31f5d237efcfdb6220eba505492554377"]],["scripts/adaptive-local-adoption.mjs",["c22d9b7cc7736f980c2388a1d382d7e28fe2c4c1","af2eb206a02d3669886960b6b29d0655d0f1a2f8"]],["scripts/adaptive-recurrent-learning.mjs",["9ffbbb51387dca3a2b849a1a8f50262518c07ee5","dbf24e5366578e66da6ffa652a557da92bc9f60a"]],["scripts/adaptive-strategy-synthesis.mjs",["c40cf290aee0750aac62f623c2e82fcf0f575bee","619be943b00358a074b68bd797431f8bd627973e"]],["scripts/decision-control-contract-check.mjs",["d9f21c0d18ea7c90ed09f35bceaae957cec13c70","5969cc7fbb81f65ca0b8ce3b32f45549214c6080"]],["scripts/recurrent-integral-completion.mjs",["69a949ccbdb8d9f409dbb6f3a7c9e31a37e5a7b4","9287ebbc9714306e18ae253963f4b5a1fd73e9a5"]],["src/cognitive-backlog.mjs",["76efed6deb42fe52b05ad67f22e8fb56b99a6b8c","cef05540a4b30ca3fcfe1eb071c150bf523abc74"]],["src/core.mjs",["9bc336ecad246b5b796473b8ca111f0d11aad192","d08123039a5a51acfd9c6c7117c02140204d76b4"]],["src/store.mjs",["8f9a2c573f83de1a21935a9b54ac57626e2dcadd","2825ca69f1930c342f7a7c526df98a7d45f68e32"]],["test/adaptive-recurrent-learning.test.mjs",["7efa62589a086096368fcc1836a920f36481a922","49d8d05b584a751df9152c3c671bca329d41f64e"]],["test/adaptive-strategy.test.mjs",["1897ff1694c3e7474ae81598f78ab7f70f896afb","f8017ef424fdd2e72c41c39bcf64aab63a0f61f8"]],["test/adaptive-utility-measurement.test.mjs",["7b1c3b383372073e7a284c32712d2da32fa9d287","b25e7cca0fb1e2980e4df148d54faab554daf088"]],["test/cognitive-foundations.test.mjs",["dd46e67533ce764cbeb40439ded6b8fd68194547","076a0322d490fa8459542e4f20c0348c06ca3d94"]],["test/counterfactual-epistemic-revision.test.mjs",["8b5d01a614eb84834fe0e9a7ce967451d7ad982d","1615fdd89053146a3e2d32ef0f8a07faaa63912b"]],["test/decision-control-contract.test.mjs",["c0e7774323f5e25d75d3d2ee70b9bec8ac2a5e61","0368867b6977bf6df7a663b48673ab284aaee93e"]],["test/dialogue-composition-adoption.test.mjs",["57fbe7928f048fe321bd0346e66f372d2cf623c7","fe4e401a94f6f0d328f5459e8fa23bde81cac10e"]],["test/e2e.test.mjs",["64d32d943449527947e17aa2a0d25c4698642588","81e123d9157cdec8d6149a0136ecdcaa2b72ca91"]],["test/q0-durable-export.test.mjs",[null,"15ea18fa93a3208d3aac0ded70fd676b06376d0e"]]]);
 if(q0?.schema!=='ikant-durable-export-source-transitions/1'||q0?.source_base_sha!=='eb5c64a4317c0e8f5d89cd960f5813a5e3633bd7'||q0?.external_release!=='BLOCKED_EXTERNAL'||q0?.files?.length!==expectedQ0.size)errors.push('Q0_TRANSITION_SCHEMA');
 for(const row of q0?.files??[]){const pair=expectedQ0.get(row.path);if(!pair||q0Files.has(row.path)||!row.reason||row.baseline_blob_sha!==(orig.get(row.path)??null)||row.previous_active_blob_sha!==pair[0]||row.allowed_blob_sha!==pair[1]||!existsSync(join(ROOT,row.path))||gitBlob(readFileSync(join(ROOT,row.path)))!==resolveOS13(row.path,row.allowed_blob_sha))errors.push('Q0_SOURCE_DRIFT:'+row.path);q0Files.set(row.path,row);}
 const resolveQ0=(path,previous)=>resolveOS13(path,q0Files.get(path)?.previous_active_blob_sha===previous?q0Files.get(path).allowed_blob_sha:previous);
 const continuity=c?.oneshell_continuity_source_transitions,continuityFiles=new Map(),expectedContinuity=new Map([[".github/workflows/recurrent-integral.yml",["5f3813f4c2a1934e09c4c994da595c4536646878","5377bab3030759a79ada65fb204694cdbca7330c"]],["contracts/documentation-reader-dod.json",["d4b841138ddd473f59adc690f18e099fbebc6535","fd78722ee165a29f9c29ae52a7c1ccdfeb0a4a15"]],["project/ONESHELL_EPISTEMIC_LIBRARY.md",["89e18bf81cae8d1e03bddeaedb1b1bbfd124b7e3","d13d7f70cdd9db1a0e8b37939c18cbc515542f39"]],["project/ONESHELL_PRESENTATION.md",["aadbb545f58ceaec702bff04bf592f12606970ac","18eab8bd62c24eac2da69627dbe064c233a50937"]],["scripts/adaptive-local-adoption.mjs",["9498862be0b72642a4b98b85962f8f419d219bbc","c22d9b7cc7736f980c2388a1d382d7e28fe2c4c1"]],["scripts/adaptive-recurrent-learning.mjs",["1b95db96834e5e4bd100d050c62b7ca42f72ad05","9ffbbb51387dca3a2b849a1a8f50262518c07ee5"]],["src/oneshell-visual.mjs",["1549a2369793d25166d36e51d002bb20fb9ab213","c708fbc73544a32c73840ab3ab01bba2273db326"]],["test/adaptive-strategy.test.mjs",["28b1d71922979679e4b678d695d9a17965f44d5c","1897ff1694c3e7474ae81598f78ab7f70f896afb"]],["test/adaptive-utility-measurement.test.mjs",["68842b0e1aa9a745cbf735c5143242690b8d5bd7","7b1c3b383372073e7a284c32712d2da32fa9d287"]],["test/w4-guided-reader.test.mjs",["c88a1c04cbee0952b873bff403e4f070accbb1a3","d3355f415fd256f56b9d959d5b262cf099ceb526"]],["test/pr3-visual.test.mjs",["f0966c2f147768a95e134f07b7603c3b4c1e7052","58e1d96aca61e302b695212ed58cfb43ebbd655c"]],["test/session-handoff.test.mjs",["039595fcb5e2525d2209359895ca7a4826f95a6b","f926aaa6472325856b49ca7b08c5583d548c5fa0"]],["test/oneshell-voice-audience.test.mjs",["89edc3a4a0dcafe21edef44240dd8ddeef0e07b2","5405470ce61898f76267d9ebcc79ea5b9de6637c"]],["test/counterfactual-epistemic-revision.test.mjs",["e5070bb6b3de6a886811019f7d72fb016db88c90","8b5d01a614eb84834fe0e9a7ce967451d7ad982d"]]]);
 if(continuity?.schema!=='ikant-oneshell-continuity-source-transitions/1'||continuity?.source_base_sha!=='5691c318f93ca48e48ac8543111d91680c01be18'||continuity?.external_release!=='BLOCKED_EXTERNAL'||continuity?.files?.length!==expectedContinuity.size)errors.push('ONESHELL_CONTINUITY_SCHEMA');
 for(const row of continuity?.files??[]){const pair=expectedContinuity.get(row.path);if(!pair||continuityFiles.has(row.path)||!row.reason||row.baseline_blob_sha!==(orig.get(row.path)??null)||row.previous_active_blob_sha!==pair[0]||row.allowed_blob_sha!==pair[1]||!existsSync(join(ROOT,row.path))||gitBlob(readFileSync(join(ROOT,row.path)))!==resolveQ0(row.path,row.allowed_blob_sha))errors.push('ONESHELL_CONTINUITY_SOURCE_DRIFT:'+row.path);continuityFiles.set(row.path,row);}
 const resolveContinuity=(path,previous)=>resolveQ0(path,continuityFiles.get(path)?.previous_active_blob_sha===previous?continuityFiles.get(path).allowed_blob_sha:previous);
 const exact=c?.oneshell_exact_handoff_source_transitions,exactFiles=new Map(),expectedExact=new Map([["contracts/canonical-roadmap.json",["acf964a1c7f1fdd3460fba89a9719f59933f204a","740b5e90e348200d228ae031b55cdab79c9a7f3f"]],["contracts/documentation-reader-dod.json",["7c3fc2cf6ec19d87300517e7544de77269d30a52","d4b841138ddd473f59adc690f18e099fbebc6535"]],["contracts/session-chat-readiness-dod.json",["abe15a208d6f9124ca80fca681d0487bdc5320fb","c0edcb1c2d97f0748345792b221977c9585735fc"]],["docs/DOCUMENTATION_REGISTER.md",["ccfd29ebab05ee4b9cf984ca54cc49d8f3965e91","dcbd0371a1a8fbac67ea40a6887d623d89a14352"]],["project/INSTALL_SESSION_CHAT.md",["2f0f95a6d61d2876ed60a3dc47985a847c84dba7","8fe4a97fc5666bef9cdeb89873909b77b46372f3"]],["project/ONESHELL_EPISTEMIC_LIBRARY.md",[null,"89e18bf81cae8d1e03bddeaedb1b1bbfd124b7e3"]],["project/ONESHELL_PRESENTATION.md",["70c94f19e47179d9149f77b87ce77d82397a56a0","aadbb545f58ceaec702bff04bf592f12606970ac"]],["project/PROMPT.md",["b84a735ea7222fb495ce5c5b8691235954b8c872","863fc68c443fa5735f871ab6262fee122ceb33e7"]],["scripts/build-session-handoff.mjs",["ea0307bcdc21b3c46a7043a550fe77d1e40184b8","dd1aba12508569f149f6f770be3f848e5f281cd9"]],["scripts/k2-handoff-contract-check.mjs",["19dcca15c359987ea8bd6d8ca214ffaab59fafa6","06f5d992280882be70e022a27f37ac9e964f3cdb"]],["scripts/session-chat-readiness.mjs",["b9b342db148c20e98b71aa8362f6d3be3c1c4afb","9be2e14d937237ceb5a541dd6438dd81192f370b"]],["scripts/verify-session-handoff.py",["76b2ca0ac7611fae3d7a68ee79598678b5d6c79b","98077205efc6d5268a585e1a79ecb8fc1654efe5"]],["test/central-self-handoff-coherence.test.mjs",["e446d599481b2d4a1e3632a95bcfc8adba835761","d863b87a22841c65bbf3be44d129f6c975063310"]],["test/counterfactual-epistemic-revision.test.mjs",["28accc35c49a0d31604b61550d17b2074e462004","e5070bb6b3de6a886811019f7d72fb016db88c90"]],["test/documentation-reticulum.test.mjs",["5f1a66a0ffd001b997c70e130a20fa24615e467b","e1671b274991b5eb1a4bbc93d202a4b0b927efdd"]],["test/handoff-link-live-contract.test.mjs",["586019d9c23f4c12d0a67d6106a76f628e380922","a13c906d97fb5275809fcc2d06f67f1a4e44f652"]],["test/oneshell-presentation-owner.test.mjs",["71665228a3e0ccfb5e3e22dc9b939c77a1a311fc","147072cb014f2dca2d90b8cb841f015f682cb4f1"]],["test/progressive-bootstrap.test.mjs",["14b92de2f9ce0e7b76ce652bd4dbc8a02d6d70e6","96d535e50f707f3ba62194b021300405716f572d"]],["test/recurrent-reflection.test.mjs",["0025e30da1737226879657dfb556dbb9dd6b5c5e","38c562aa4645dce78fd064d4a42116726b5f4393"]],["test/session-chat-readiness.test.mjs",["fb14e0a95066bdc457b5f7f3b6248a929e83f073","3fe1e934cd932b37ba739715870494da823b6ec4"]],["test/session-handoff.test.mjs",["2a9c23b8837bfaa228b44ea2f09612c2f07a40b7","039595fcb5e2525d2209359895ca7a4826f95a6b"]],[".github/workflows/recurrent-integral.yml",["c9898f3b1e4d6bfcf42967ee9c2717280ba1f9cb","5f3813f4c2a1934e09c4c994da595c4536646878"]],["test/adaptive-strategy.test.mjs",["6fbe255b6a5a5ffc65e1b358e185358a07bf3293","28b1d71922979679e4b678d695d9a17965f44d5c"]],["test/adaptive-utility-measurement.test.mjs",["2942b2c069249f8dae4b09e0d454796563122147","68842b0e1aa9a745cbf735c5143242690b8d5bd7"]],["test/counterfactual-epistemic-revision-seed.test.mjs",["82fae184162832a58485d575109e2cc7d61d0f6d","ad3a11bb5bd42b257367090fb08944a4bdfd54da"]]]);
 if(exact?.schema!=='ikant-oneshell-exact-handoff-source-transitions/1'||exact?.source_base_sha!=='6a5020cf7e8f25a67c856be89d8d6ee9e7ac0d7a'||exact?.external_release!=='BLOCKED_EXTERNAL'||exact?.files?.length!==expectedExact.size)errors.push('ONESHELL_EXACT_SCHEMA');
 for(const row of exact?.files??[]){const pair=expectedExact.get(row.path);if(!pair||exactFiles.has(row.path)||!row.reason||row.baseline_blob_sha!==(orig.get(row.path)??null)||row.previous_active_blob_sha!==pair[0]||row.allowed_blob_sha!==pair[1]||!existsSync(join(ROOT,row.path))||gitBlob(readFileSync(join(ROOT,row.path)))!==resolveContinuity(row.path,row.allowed_blob_sha))errors.push('ONESHELL_EXACT_SOURCE_DRIFT:'+row.path);exactFiles.set(row.path,row);}
 const resolveExact=(path,previous)=>resolveContinuity(path,exactFiles.get(path)?.previous_active_blob_sha===previous?exactFiles.get(path).allowed_blob_sha:previous);
 const progressive=c?.progressive_bootstrap_source_transitions,progressiveFiles=new Map(),expectedProgressive=new Map([[".github/workflows/recurrent-integral.yml",["84b5a601c745ceef5d71539b80ea461d882e3e85","c9898f3b1e4d6bfcf42967ee9c2717280ba1f9cb"]],["contracts/documentation-reader-dod.json",["f21b3e7a6d1395db4ecae7a5e432edefa5fb2a31","7c3fc2cf6ec19d87300517e7544de77269d30a52"]],["project/INSTALL_SESSION_CHAT.md",["f52c2dcdb05c30d8fc0810a10fea3ae405a3c9cf","2f0f95a6d61d2876ed60a3dc47985a847c84dba7"]],["project/ONESHELL_PRESENTATION.md",["cf56c9e37301027430245e46cd317764283952b8","70c94f19e47179d9149f77b87ce77d82397a56a0"]],["project/PROMPT.md",["fc861d1f736e507fbe29a09c6997ed25f0371f26","b84a735ea7222fb495ce5c5b8691235954b8c872"]],["test/adaptive-strategy.test.mjs",["9fee84470c1900c5da4fc68366ecd292418f3d1d","6fbe255b6a5a5ffc65e1b358e185358a07bf3293"]],["test/adaptive-utility-measurement.test.mjs",["8d60665e349f76f1d7c502475e4497d3e8b2a8a6","2942b2c069249f8dae4b09e0d454796563122147"]],["test/central-self-handoff-coherence.test.mjs",["6b0ca46854a463c80fb36437367a3bb309619209","e446d599481b2d4a1e3632a95bcfc8adba835761"]],["test/progressive-bootstrap.test.mjs",[null,"14b92de2f9ce0e7b76ce652bd4dbc8a02d6d70e6"]],["test/session-handoff.test.mjs",["570af2b2699d4574a88fb0b3d4afe0ae88d8b127","2a9c23b8837bfaa228b44ea2f09612c2f07a40b7"]]]);
 if(progressive?.schema!=='ikant-progressive-bootstrap-source-transitions/1'||progressive?.source_base_sha!=='a6720c45173ab56e671f49d7069e0e395c819a4d'||progressive?.external_release!=='BLOCKED_EXTERNAL'||progressive?.files?.length!==expectedProgressive.size||progressive?.leaves?.map(x=>x.id).join('|')!=='D1|D2|D3|D4|D5|D6|D7|D8|D9'||progressive?.leaves?.at(-1)?.status!=='BLOCKED_EXTERNAL')errors.push('PROGRESSIVE_BOOTSTRAP_SCHEMA');
 for(const row of progressive?.files??[]){const pair=expectedProgressive.get(row.path);if(!pair||progressiveFiles.has(row.path)||!row.reason||row.baseline_blob_sha!==(orig.get(row.path)??null)||row.previous_active_blob_sha!==pair[0]||row.allowed_blob_sha!==pair[1]||!existsSync(join(ROOT,row.path))||gitBlob(readFileSync(join(ROOT,row.path)))!==resolveExact(row.path,row.allowed_blob_sha))errors.push('PROGRESSIVE_BOOTSTRAP_SOURCE_DRIFT:'+row.path);progressiveFiles.set(row.path,row);}
 const resolveProgressive=(path,previous)=>resolveExact(path,progressiveFiles.get(path)?.previous_active_blob_sha===previous?progressiveFiles.get(path).allowed_blob_sha:previous);
 const single=c?.diary_single_consent_source_transitions,singleFiles=new Map(),expectedSingle=new Map([[".github/workflows/recurrent-integral.yml",["b8b136c22e035475bd0fe8231d47be5e60a582e1","84b5a601c745ceef5d71539b80ea461d882e3e85"]],["assets/cognitive-backlog-template.html",["05912aaed2cbcc22b8495aab6da27634a6983554","b3b59417408be7e06555e708e72ccb27d4f29586"]],["contracts/cognitive-backlog-v3-dod.json",["1ff5e83b9314cd3ed7aacb31e9cccf14d1842fba","bfc87806696de486a2fad9883e4ff7833c97544f"]],["contracts/documentation-reader-dod.json",["a3687d53300dd8c10572f7582ca21b5a9641ec3b","f21b3e7a6d1395db4ecae7a5e432edefa5fb2a31"]],["contracts/surface-unification.json",["ef088429f11ca06fda16ff67b943816fc7988152","a533ed3beb2ae09e243550c29c24e1c5f8d290bc"]],["project/COGNITIVE_BACKLOG_PRESENTATION.md",["2c1e1c71e01cf88b0f2dcaf7346dad99f95b5581","45e61e3a331bc1173c082a0646895952848efa8f"]],["project/INSTALL_SESSION_CHAT.md",["cd9ac7829db39d46cd96cdce18fe9763c16b8b6c","f52c2dcdb05c30d8fc0810a10fea3ae405a3c9cf"]],["project/PROMPT.md",["1fa97ea4e709934b5ea9d2a883c3514b82440750","fc861d1f736e507fbe29a09c6997ed25f0371f26"]],["scripts/adaptive-local-adoption.mjs",["a19460e87977054ecd017327f1dedb487deb7bcf","9498862be0b72642a4b98b85962f8f419d219bbc"]],["scripts/adaptive-recurrent-learning.mjs",["57db8eedc5ed3dc253c50e759df823a049cc46a5","1b95db96834e5e4bd100d050c62b7ca42f72ad05"]],["src/cognitive-backlog.mjs",["4c0dfafebc300cfab834390eb68fd51bbf840a9c","76efed6deb42fe52b05ad67f22e8fb56b99a6b8c"]],["src/session-bootstrap.mjs",["bf6252c806e03ae871daff86deff6f7f7902429c","ff53d43df8c9323b9711362a481e27ef37d21e06"]],["src/session-chat.mjs",["68376c9c1b57848b24734ce6617ac380b9bd9331","61925f5d42e2b26cefe10d195a3b03a9cdac1dc7"]],["test/adaptive-strategy.test.mjs",["457474d08205cc81099fa217b19b133e856d6994","9fee84470c1900c5da4fc68366ecd292418f3d1d"]],["test/adaptive-utility-measurement.test.mjs",["88b3440e4147b53b399a07e66aab66228e9c84f4","8d60665e349f76f1d7c502475e4497d3e8b2a8a6"]],["test/central-self-handoff-coherence.test.mjs",["616034fcce762313fcc446722b024769ca3cb43f","6b0ca46854a463c80fb36437367a3bb309619209"]],["test/diary-single-consent.test.mjs",[null,"548eda6980a6a2578668e39667933d9ff287e3ec"]]]);
 if(single?.schema!=='ikant-diary-single-consent-source-transitions/1'||single?.source_base_sha!=='a064788f18d8dfd04980220c4436a7900d35395d'||single?.external_release!=='BLOCKED_EXTERNAL'||single?.files?.length!==expectedSingle.size)errors.push('DIARY_SINGLE_TRANSITION_SCHEMA');
 for(const row of single?.files??[]){const pair=expectedSingle.get(row.path);if(!pair||singleFiles.has(row.path)||!row.reason||row.baseline_blob_sha!==(orig.get(row.path)??null)||row.previous_active_blob_sha!==pair[0]||row.allowed_blob_sha!==pair[1]||!existsSync(join(ROOT,row.path))||gitBlob(readFileSync(join(ROOT,row.path)))!==resolveProgressive(row.path,row.allowed_blob_sha))errors.push('DIARY_SINGLE_SOURCE_DRIFT:'+row.path);singleFiles.set(row.path,row);}
 const resolveSingle=(path,previous)=>resolveProgressive(path,singleFiles.get(path)?.previous_active_blob_sha===previous?singleFiles.get(path).allowed_blob_sha:previous);
 const experience=c?.host_experience_source_transitions,experienceFiles=new Map(),expectedExperience=new Map([[".github/workflows/recurrent-integral.yml",["e063f767ede41f0761e4e1f4d15a1b5972abf1cc","b8b136c22e035475bd0fe8231d47be5e60a582e1"]],[".github/workflows/session-handoff.yml",["35e05cdd69b59bdb9af85e170d6eb4ac669dc88c","b57ec4a0b6b5d12f09db85c74d5b1d3846240a0b"]],["contracts/documentation-reader-dod.json",["1f8b587beaefe2127a75093cc4777f4562fcdf10","a3687d53300dd8c10572f7582ca21b5a9641ec3b"]],["project/INSTALL_SESSION_CHAT.md",["76823ff068b5d224cf6d9d68ff93fd96d1e12dda","cd9ac7829db39d46cd96cdce18fe9763c16b8b6c"]],["project/ONESHELL_PRESENTATION.md",["2cd859a9b5c8c7eb3d9fac35c8ee99ac83f7e38c","cf56c9e37301027430245e46cd317764283952b8"]],["project/PROMPT.md",["34d6210dfa5aefe64a3694b84df7b549043d7f6b","1fa97ea4e709934b5ea9d2a883c3514b82440750"]],["scripts/verify-delivered-session.mjs",["5c6b822a479f3b030341a795a88e054cce059def","1b9188f2ad30338d5934508fee369f15e2b0c52e"]],["test/adaptive-strategy.test.mjs",["aa9e0036691143c3afee5f8ff8c51468d49db862","457474d08205cc81099fa217b19b133e856d6994"]],["test/adaptive-utility-measurement.test.mjs",["3d9e18302b6a68b635a511642ab5758162f69158","88b3440e4147b53b399a07e66aab66228e9c84f4"]],["test/central-self-handoff-coherence.test.mjs",["393d6ac8942d75a6960e80646068cb4bda6f653c","616034fcce762313fcc446722b024769ca3cb43f"]],["test/handoff-link-live-contract.test.mjs",["c693c8806532dadf68a851059f85475d087f5c03","586019d9c23f4c12d0a67d6106a76f628e380922"]],["test/pr3-contract.test.mjs",["896a3103c359e81b4656a4eb5f26888d9c2c3a5d","ea8932a5c346fc2ce213d032b884c8710b35ab65"]],["test/product-delivery.test.mjs",["363d42be8039bc0a892feb8ea48873693340f6ab","acff2672624fdcca9296360b216f87d5ecdc4152"]]]);
 if(experience?.schema!=='ikant-host-experience-source-transitions/1'||experience?.source_base_sha!=='4ecd016a35673c9f980b555dfe7625930ba0516d'||experience?.external_release!=='BLOCKED_EXTERNAL'||experience?.files?.length!==expectedExperience.size)errors.push('HOST_EXPERIENCE_TRANSITION_SCHEMA');
 for(const row of experience?.files??[]){const pair=expectedExperience.get(row.path);if(!pair||experienceFiles.has(row.path)||!row.reason||row.baseline_blob_sha!==(orig.get(row.path)??null)||row.previous_active_blob_sha!==pair[0]||row.allowed_blob_sha!==pair[1]||!existsSync(join(ROOT,row.path))||gitBlob(readFileSync(join(ROOT,row.path)))!==resolveSingle(row.path,row.allowed_blob_sha))errors.push('HOST_EXPERIENCE_SOURCE_DRIFT:'+row.path);experienceFiles.set(row.path,row);}
 const resolveExperience=(path,previous)=>resolveSingle(path,experienceFiles.get(path)?.previous_active_blob_sha===previous?experienceFiles.get(path).allowed_blob_sha:previous);
 const startup=c?.startup_readiness_source_transitions,startupFiles=new Map(),expectedStartup=new Map([[".github/workflows/recurrent-integral.yml",["31577f97911167747056fcc3b41798574c7dc923","e063f767ede41f0761e4e1f4d15a1b5972abf1cc"]],["contracts/cognitive-backlog-v3-dod.json",["beda46ed13c1a0f7b5f4eee1292188b73828befa","1ff5e83b9314cd3ed7aacb31e9cccf14d1842fba"]],["contracts/documentation-reader-dod.json",["39e19ae93d04008a4d1470f956823831e86f3413","1f8b587beaefe2127a75093cc4777f4562fcdf10"]],["contracts/surface-unification.json",["9275ca1dc026d2af817d6df0f66a48d52a1ca024","ef088429f11ca06fda16ff67b943816fc7988152"]],["project/COGNITIVE_BACKLOG_PRESENTATION.md",["669ff1e07073c13134d2191079851553b1b545c3","2c1e1c71e01cf88b0f2dcaf7346dad99f95b5581"]],["project/INSTALL_SESSION_CHAT.md",["8c616127736353d47ef66e98f4e0c983e3c8f0e2","76823ff068b5d224cf6d9d68ff93fd96d1e12dda"]],["project/ONESHELL_PRESENTATION.md",["296cfd91d921c0b680907dde2adf00b0621df058","2cd859a9b5c8c7eb3d9fac35c8ee99ac83f7e38c"]],["project/PROMPT.md",["2e9b0625302c709680125f6fbc6ddc4e4132ec8c","34d6210dfa5aefe64a3694b84df7b549043d7f6b"]],["scripts/adaptive-local-adoption.mjs",["6de8420ef9ef7de9efe50bad0db124e1866812c9","a19460e87977054ecd017327f1dedb487deb7bcf"]],["scripts/adaptive-recurrent-learning.mjs",["f6f41f9f496e28bddbd358ea8c326023ad777faa","57db8eedc5ed3dc253c50e759df823a049cc46a5"]],["scripts/cognitive-diary-auto-mutants.py",["a0460a755949f33d26aa7a82744a6543df412e22","1bcee37f9f7cbacfcf9184f2c71de66cfc3f8274"]],["src/cognitive-backlog.mjs",["1ff06c47809ca3c580b3db9a595a9920c9b2c552","4c0dfafebc300cfab834390eb68fd51bbf840a9c"]],["src/session-bootstrap.mjs",["de9b7fbeacdae34d16a6d41e2b6bec05768597ed","bf6252c806e03ae871daff86deff6f7f7902429c"]],["src/session-chat.mjs",["4626739c201defa41ffd2d53e52ef183a4db31e1","68376c9c1b57848b24734ce6617ac380b9bd9331"]],["test/adaptive-strategy.test.mjs",["1461c6afb630a039c4fcc5916afbf94dd65523f3","aa9e0036691143c3afee5f8ff8c51468d49db862"]],["test/adaptive-utility-measurement.test.mjs",["8ab976a968aed470f0cedc7f8458785d096086e2","3d9e18302b6a68b635a511642ab5758162f69158"]],["test/central-self-handoff-coherence.test.mjs",["fc516de036f29361ccbf6b28cd6be0bd49b58393","393d6ac8942d75a6960e80646068cb4bda6f653c"]],["test/diary-postturn-delivery.test.mjs",["d4d9ceab2b45b229091c16370668ee6a51f29403","d3693ebef9228ed8eb687ed42ff5697ec6a02577"]],["test/diary-postturn-mutation.test.mjs",["8a8c427a1546bc3cc3eb17e8ffec9656a7b4c769","34ca7a57ca8bf94367b256e3dc1269172035679d"]],["test/handoff-link-live-contract.test.mjs",["f168eb77c30f33a3259fc180f04d6b991ad14fec","c693c8806532dadf68a851059f85475d087f5c03"]],["test/session-handoff.test.mjs",["e01340938094c11ae8462a6b1099e0da83f16369","570af2b2699d4574a88fb0b3d4afe0ae88d8b127"]]]);
 if(startup?.schema!=='ikant-startup-readiness-source-transitions/1'||startup?.source_base_sha!=='b7fb2711973419c7a42efcf825734f05cecda48e'||startup?.external_release!=='BLOCKED_EXTERNAL'||startup?.files?.length!==expectedStartup.size)errors.push('STARTUP_TRANSITION_SCHEMA');
 for(const row of startup?.files??[]){const pair=expectedStartup.get(row.path);if(!pair||startupFiles.has(row.path)||!row.reason||row.baseline_blob_sha!==(orig.get(row.path)??null)||row.previous_active_blob_sha!==pair[0]||row.allowed_blob_sha!==pair[1]||!existsSync(join(ROOT,row.path))||gitBlob(readFileSync(join(ROOT,row.path)))!==resolveExperience(row.path,row.allowed_blob_sha))errors.push('STARTUP_SOURCE_DRIFT:'+row.path);startupFiles.set(row.path,row);}
 const resolveStartup=(path,previous)=>resolveExperience(path,startupFiles.get(path)?.previous_active_blob_sha===previous?startupFiles.get(path).allowed_blob_sha:previous);
 const unified=c?.unified_experience_source_transitions,unifiedFiles=new Map(),expectedUnified=new Map([[".github/workflows/recurrent-integral.yml",["70548bef55d80fb5fc1b3c8d8d4032f998f8d0f4","31577f97911167747056fcc3b41798574c7dc923"]],["assets/cognitive-backlog-template.html",["69fc92c11978f58329f91be80a05c2cded1d18f4","05912aaed2cbcc22b8495aab6da27634a6983554"]],["contracts/cognitive-backlog-v3-dod.json",["cc53a68cee933c3a6dbe852b96c007a3f1632561","beda46ed13c1a0f7b5f4eee1292188b73828befa"]],["contracts/documentation-reader-dod.json",["6cf56f41430876692bc5f920af5c7c198df5d0e6","39e19ae93d04008a4d1470f956823831e86f3413"]],["contracts/surface-unification.json",["4a396ba2c82a498d3f1e9bab3bd0ad9559eef9d3","9275ca1dc026d2af817d6df0f66a48d52a1ca024"]],["docs/ATLAS-iKant-EDU-CORA.pptx",[null,"f0e119f2ccabbd7af3fafd7d040d629fdc05505c"]],["project/COGNITIVE_BACKLOG_PRESENTATION.md",["ab7af3826c6a126fb38ecb827da3aa72f67975d6","669ff1e07073c13134d2191079851553b1b545c3"]],["project/INSTALL_SESSION_CHAT.md",["a8a5dda30718a0bdad0a456a753243cf383393e2","8c616127736353d47ef66e98f4e0c983e3c8f0e2"]],["project/ONESHELL_PRESENTATION.md",["c481aa0f4b4356ec3c56c1767534e9208bccbcf8","296cfd91d921c0b680907dde2adf00b0621df058"]],["project/PROMPT.md",["61a9b03a2a3f6e8b15c7c564a2622a032c677cc9","2e9b0625302c709680125f6fbc6ddc4e4132ec8c"]],["scripts/adaptive-local-adoption.mjs",["b932b18a6d9595ebb8f98574b7100cdc15d82c5b","6de8420ef9ef7de9efe50bad0db124e1866812c9"]],["scripts/adaptive-recurrent-learning.mjs",["cfe29c3008d05488d2b670254d341a02173795f9","f6f41f9f496e28bddbd358ea8c326023ad777faa"]],["scripts/build-session-handoff.mjs",["58fbb9495cd4e9c3d068c802282281d8c3bb2a82","ea0307bcdc21b3c46a7043a550fe77d1e40184b8"]],["scripts/cognitive-backlog-mutants.py",["3e94a6d30975bb74bcef90d478ed12f6b1ff56db","b64776b71104c50bdf41749461e89307cb589864"]],["scripts/cognitive-diary-auto-mutants.py",["2090cda2dc3b6838f3efcb8a1a64d3f0bebc69da","a0460a755949f33d26aa7a82744a6543df412e22"]],["src/cognitive-backlog.mjs",["1d746592479e14bf745e11d4bc8f49bf5db28064","1ff06c47809ca3c580b3db9a595a9920c9b2c552"]],["src/session-bootstrap.mjs",["782e2dfa65793238c34907db46d56ebd0b64194e","de9b7fbeacdae34d16a6d41e2b6bec05768597ed"]],["src/session-chat.mjs",["7ff95f6cf4e8c2ee63d62ad3673fc73cd9087391","4626739c201defa41ffd2d53e52ef183a4db31e1"]],["test/adaptive-strategy.test.mjs",["7a9be45d2edd0809c18d9ea24070a1769e1e2381","1461c6afb630a039c4fcc5916afbf94dd65523f3"]],["test/adaptive-utility-measurement.test.mjs",["51b4617547f4be8c1a05d4327571fd955bb65b99","8ab976a968aed470f0cedc7f8458785d096086e2"]],["test/central-self-handoff-coherence.test.mjs",["84a8cacc0bd1b9576ac6fa3fb3663bb8dda40d2c","fc516de036f29361ccbf6b28cd6be0bd49b58393"]],["test/cognitive-backlog-v3.test.mjs",["bbafdeef80de277270b5326d71fb4dccd8b1451d","d0923205ee65a4bd554cbe1bc7babe1e4eba5269"]],["test/diary-postturn-delivery.test.mjs",["69899f7511857f6a923933d86293ea833d6370ba","d4d9ceab2b45b229091c16370668ee6a51f29403"]],["test/handoff-link-live-contract.test.mjs",["68cf36e9a2a8bc782d7be4d847a1dd6b0f964de4","f168eb77c30f33a3259fc180f04d6b991ad14fec"]],["test/session-handoff.test.mjs",["06d85464261d0ae240f1419b2edb3612699367df","e01340938094c11ae8462a6b1099e0da83f16369"]]]);
 if(unified?.schema!=='ikant-unified-experience-source-transitions/1'||unified?.source_base_sha!=='f23e4fef39ef19f4eb2d8801cc3630466da4dfb0'||unified?.external_release!=='BLOCKED_EXTERNAL'||unified?.files?.length!==expectedUnified.size)errors.push('UNIFIED_TRANSITION_SCHEMA');
 for(const row of unified?.files??[]){const pair=expectedUnified.get(row.path);if(!pair||unifiedFiles.has(row.path)||!row.reason||row.baseline_blob_sha!==(orig.get(row.path)??null)||row.previous_active_blob_sha!==pair[0]||row.allowed_blob_sha!==pair[1]||!existsSync(join(ROOT,row.path))||gitBlob(readFileSync(join(ROOT,row.path)))!==resolveStartup(row.path,row.allowed_blob_sha))errors.push('UNIFIED_SOURCE_DRIFT:'+row.path);unifiedFiles.set(row.path,row);}
 const resolveUnified=(path,previous)=>resolveStartup(path,unifiedFiles.get(path)?.previous_active_blob_sha===previous?unifiedFiles.get(path).allowed_blob_sha:previous);
 const boot=c?.bootstrap_presentation_source_transitions,bootFiles=new Map(),expectedBoot=new Map([[".github/workflows/recurrent-integral.yml",["8323f14c72969317e72e03e59674d12b2ff16c5c","70548bef55d80fb5fc1b3c8d8d4032f998f8d0f4"]],["contracts/documentation-reader-dod.json",["3ce097d9ae95107061d8646e8d43d6b32bf77024","6cf56f41430876692bc5f920af5c7c198df5d0e6"]],["project/INSTALL_SESSION_CHAT.md",["0ee245e8924794a9122c52ee7ad755d38b4375ec","a8a5dda30718a0bdad0a456a753243cf383393e2"]],["project/ONESHELL_PRESENTATION.md",["f307b984a67ff570ee01e98031be0fee41e49d85","c481aa0f4b4356ec3c56c1767534e9208bccbcf8"]],["project/PROMPT.md",["b67937013b5c5fb4a7bbb94aa15f040afa6ac1b8","61a9b03a2a3f6e8b15c7c564a2622a032c677cc9"]],["test/adaptive-strategy.test.mjs",["008bcc1bf831098256b27062e75e6610fb29672d","7a9be45d2edd0809c18d9ea24070a1769e1e2381"]],["test/adaptive-utility-measurement.test.mjs",["9bd550af8f83b94f96cb7f525d9413b3b581aea6","51b4617547f4be8c1a05d4327571fd955bb65b99"]],["test/central-self-handoff-coherence.test.mjs",["40e49397d347ec2b665109d6bbab3d3f9766874c","84a8cacc0bd1b9576ac6fa3fb3663bb8dda40d2c"]],["test/session-handoff.test.mjs",["85de323e5ef261e3097b3919617ed64d763bfbf8","06d85464261d0ae240f1419b2edb3612699367df"]]]);
 if(boot?.schema!=='ikant-bootstrap-presentation-source-transitions/1'||boot?.source_base_sha!=='0468f34756d6b9c6e75c5ab8abca0da381914c87'||boot?.external_release!=='BLOCKED_EXTERNAL'||boot?.files?.length!==expectedBoot.size)errors.push('BOOTSTRAP_TRANSITION_SCHEMA');
 for(const row of boot?.files??[]){const pair=expectedBoot.get(row.path);if(!pair||bootFiles.has(row.path)||!row.reason||row.baseline_blob_sha!==(orig.get(row.path)??null)||row.previous_active_blob_sha!==pair[0]||row.allowed_blob_sha!==pair[1]||!existsSync(join(ROOT,row.path))||gitBlob(readFileSync(join(ROOT,row.path)))!==resolveUnified(row.path,row.allowed_blob_sha))errors.push('BOOTSTRAP_SOURCE_DRIFT:'+row.path);bootFiles.set(row.path,row);}
 const resolveBoot=(path,previous)=>resolveUnified(path,bootFiles.get(path)?.previous_active_blob_sha===previous?bootFiles.get(path).allowed_blob_sha:previous);
 const runtime=c?.runtime_consolidation_source_transitions,runtimeFiles=new Map(),expectedRuntime=new Map([[".github/workflows/recurrent-integral.yml",["79c2c32b1f017deee51cf47d9959dcdf296a7b31","8323f14c72969317e72e03e59674d12b2ff16c5c"]],["contracts/canonical-roadmap.json",["5e5552c4acb7efd608de1d07b48248d23d66a980","acf964a1c7f1fdd3460fba89a9719f59933f204a"]],["contracts/documentation-reader-dod.json",["57b5dc92fd753d4f12a97dad57e6942d1b27b53e","3ce097d9ae95107061d8646e8d43d6b32bf77024"]],["contracts/functional-access.json",["2822802a3d5f601e8cec18f2ea0ae75f7550866b","0e54bc4d766a95ac590055c47fe6a39b2de2872d"]],["contracts/knowledge-triangle.json",["4a85da3b89ba85344ebcf44ba9646a1fc267ee06","fe043be07f8aa90b5a56bb058473572fd856d806"]],["contracts/surface-unification.json",["cc32562496689436d2b3f67c1969cdfac507673c","4a396ba2c82a498d3f1e9bab3bd0ad9559eef9d3"]],["docs/ROADMAP.md",["2cbf76c3ace11419c32a6a752d3845f9781c3bf2","96cee3a8de01389159dd95f55a20068ce4d4495b"]],["scripts/adaptive-local-adoption.mjs",["aaccf4888a277bbbfb4bcf29f63d4e769517543b","b932b18a6d9595ebb8f98574b7100cdc15d82c5b"]],["scripts/adaptive-recurrent-learning.mjs",["5990130246a69df69a26a2b9e3433629eb609a16","cfe29c3008d05488d2b670254d341a02173795f9"]],["scripts/decision-control-contract-check.mjs",["245f79015ceb6310d748c238327d90263fda1f2e","d9f21c0d18ea7c90ed09f35bceaae957cec13c70"]],["scripts/recurrent-integral-completion.mjs",["3a6d9795765b26e5f6ecd516d0db5e1860fad397","69a949ccbdb8d9f409dbb6f3a7c9e31a37e5a7b4"]],["scripts/roadmap-alignment.mjs",["d9c19d50dcd37e2a6597528c4f2c21dde071364c","128f916721e4991ff6040dc326b2ed5816106fa3"]],["src/cognitive-backlog.mjs",["bacd8d1f81687da1110dc7d0fe86a8224472ddd2","1d746592479e14bf745e11d4bc8f49bf5db28064"]],["src/core.mjs",["be1961ab4050ec8cc2fe3a7ecfa1979de4f2fb75","9bc336ecad246b5b796473b8ca111f0d11aad192"]],["test/adaptive-local-adoption.test.mjs",["6acde878670e7c745a00e4b0de336fcbf0ad0ee5","cd315c651c96a5da0950b04d935a047fd95102b6"]],["test/adaptive-strategy.test.mjs",["44154939168ea60a9407edc2278b3b9ba9808109","008bcc1bf831098256b27062e75e6610fb29672d"]],["test/adaptive-utility-measurement.test.mjs",["3ca63f195a9b217891ff2e42d0b679f377d12b20","9bd550af8f83b94f96cb7f525d9413b3b581aea6"]],["test/counterfactual-epistemic-revision.test.mjs",["eca34b7282ce073d8c796f46b4abacd08a0e77e2","28accc35c49a0d31604b61550d17b2074e462004"]],["test/decision-control-contract.test.mjs",["3e773d0685b1518ecec6c1b59102e76170cd8361","c0e7774323f5e25d75d3d2ee70b9bec8ac2a5e61"]],["test/interdomain-transfer.test.mjs",["99f660b9162a53ea19b9b21c61b15af93d2dbc12","178667c2a82a01084229e3f0594af48a3812597f"]],["test/roadmap-alignment.test.mjs",["a33a6e0891b780393fd3731b504fc630abc32af3","88bd9fb86f0eb72df6266a039a75da8d1c320646"]]]);
 if(runtime?.schema!=='ikant-runtime-consolidation-source-transitions/1'||runtime?.source_base_sha!=='395c4a807e15a895cc16ed2b5cd49356bb06d528'||runtime?.external_release!=='BLOCKED_EXTERNAL'||runtime?.files?.length!==expectedRuntime.size)errors.push('RUNTIME_TRANSITION_SCHEMA');
 for(const row of runtime?.files??[]){const pair=expectedRuntime.get(row.path);if(!pair||runtimeFiles.has(row.path)||!row.reason||row.baseline_blob_sha!==(orig.get(row.path)??null)||row.previous_active_blob_sha!==pair[0]||row.allowed_blob_sha!==pair[1]||!existsSync(join(ROOT,row.path))||gitBlob(readFileSync(join(ROOT,row.path)))!==resolveBoot(row.path,row.allowed_blob_sha))errors.push('RUNTIME_SOURCE_DRIFT:'+row.path);runtimeFiles.set(row.path,row);}
 const resolveRuntime=(path,previous)=>resolveBoot(path,runtimeFiles.get(path)?.previous_active_blob_sha===previous?runtimeFiles.get(path).allowed_blob_sha:previous);
 const handoff=c?.verified_handoff_source_transitions,handoffFiles=new Map();
 const expectedHandoff=new Map([["project/PROMPT.md",["49d27b13c604602f3be30874978b82195fd6f077","b67937013b5c5fb4a7bbb94aa15f040afa6ac1b8"]],["project/ONESHELL_PRESENTATION.md",["24304da2f1f74e4498acee39f2049c76914a86ae","f307b984a67ff570ee01e98031be0fee41e49d85"]],["project/INSTALL_SESSION_CHAT.md",["991dc1e9965d5d416f35f11350ccaf3143bf552e","0ee245e8924794a9122c52ee7ad755d38b4375ec"]],["scripts/verify-session-handoff.py",["914d3378b7d86d6b49b9e9f36e91c5dee8adbd66","76b2ca0ac7611fae3d7a68ee79598678b5d6c79b"]],["test/session-handoff.test.mjs",["b566e7ba53cbb202ab3c647960cee8c56c6adbfb","85de323e5ef261e3097b3919617ed64d763bfbf8"]],["test/central-self-handoff-coherence.test.mjs",["92f2ba1759487276d3848ace9c4a4e23544eba9c","40e49397d347ec2b665109d6bbab3d3f9766874c"]],["contracts/documentation-reader-dod.json",["3c318ef673388fa31c0f95d40c55f643c4a983ce","57b5dc92fd753d4f12a97dad57e6942d1b27b53e"]],["scripts/roadmap-alignment.mjs",["b1b1757dcc69ce41d205d8e2e55dffe20c1dd55e","d9c19d50dcd37e2a6597528c4f2c21dde071364c"]],["test/roadmap-alignment.test.mjs",["91aa79ff8485379a555cb77e3b5ab4136d7d0ef4","a33a6e0891b780393fd3731b504fc630abc32af3"]],["test/adaptive-strategy.test.mjs",["03a058e046eb4402b80a9fcc628ed78bdb8a3b4c","44154939168ea60a9407edc2278b3b9ba9808109"]],["test/adaptive-utility-measurement.test.mjs",["f2ddd1e953fb5df382dae91ac0810a21bfce25cf","3ca63f195a9b217891ff2e42d0b679f377d12b20"]],[".github/workflows/recurrent-integral.yml",["e1c6cbb6886eed7361b6e5584f0c1daa459e3f01","79c2c32b1f017deee51cf47d9959dcdf296a7b31"]]]);
 if(handoff?.schema!=='ikant-verified-handoff-source-transitions/1'||handoff?.source_base_sha!=='e3cc3bcadcc81fa0a49765c28bb21ba71a2c60a6'||handoff?.external_release!=='BLOCKED_EXTERNAL'||handoff?.files?.length!==expectedHandoff.size)errors.push('HANDOFF_TRANSITION_SCHEMA');
 for(const row of handoff?.files??[]){
  const known=expectedHandoff.get(row.path);
  if(!known||handoffFiles.has(row.path)||!row.reason||row.baseline_blob_sha!==(orig.get(row.path)??null)||row.previous_active_blob_sha!==known?.[0]||row.allowed_blob_sha!==known?.[1]||!existsSync(join(ROOT,row.path))||gitBlob(readFileSync(join(ROOT,row.path)))!==resolveRuntime(row.path,row.allowed_blob_sha))errors.push('HANDOFF_SOURCE_DRIFT:'+row.path);
  handoffFiles.set(row.path,row);
 }
 for(const p of expectedHandoff.keys())if(!handoffFiles.has(p))errors.push('HANDOFF_TRANSITION_MISSING:'+p);
 const resolveHandoff=(path,previous)=>resolveRuntime(path,handoffFiles.get(path)?.previous_active_blob_sha===previous?handoffFiles.get(path).allowed_blob_sha:previous);
 const projection=c?.roadmap_projection_source_transitions,projectionFiles=new Map();
 const expectedProjection=new Map([["docs/ROADMAP.md",["278701034e988fb5df4968bf6d4e72005e4d3b98","2cbf76c3ace11419c32a6a752d3845f9781c3bf2"]],["contracts/documentation-reader-dod.json",["9cfce0bbbf90228768241f95f48303837d1edccf","3c318ef673388fa31c0f95d40c55f643c4a983ce"]]]);
 if(projection?.schema!=='ikant-roadmap-projection-source-transitions/1'||projection?.source_base_sha!=='65841e251dea440f481915f8956d447b2f93b2d5'||projection?.external_release!=='BLOCKED_EXTERNAL'||projection?.files?.length!==expectedProjection.size)errors.push('PROJECTION_TRANSITION_SCHEMA');
 for(const row of projection?.files??[]){
  const known=expectedProjection.get(row.path);
  if(!known||projectionFiles.has(row.path)||!row.reason||row.baseline_blob_sha!==(orig.get(row.path)??null)||row.previous_active_blob_sha!==known?.[0]||row.allowed_blob_sha!==known?.[1]||!existsSync(join(ROOT,row.path))||gitBlob(readFileSync(join(ROOT,row.path)))!==resolveHandoff(row.path,row.allowed_blob_sha))errors.push('PROJECTION_SOURCE_DRIFT:'+row.path);
  projectionFiles.set(row.path,row);
 }
 for(const p of expectedProjection.keys())if(!projectionFiles.has(p))errors.push('PROJECTION_TRANSITION_MISSING:'+p);
 const resolveProjection=(path,previous)=>resolveHandoff(path,projectionFiles.get(path)?.previous_active_blob_sha===previous?projectionFiles.get(path).allowed_blob_sha:previous);
 const auditEpoch=c?.semantic_audit_source_transitions;
 const expectedAudit=new Map([["contracts/canonical-roadmap.json",["bb853849c612d630a70e361ec195a82757c29ff7","5e5552c4acb7efd608de1d07b48248d23d66a980"]],["docs/ROADMAP.md",["5fbce4cf0318bcf24ebe59b3cdbc6f783b6e6035","278701034e988fb5df4968bf6d4e72005e4d3b98"]],["contracts/documentation-reader-dod.json",["0bf70f582187fcf9e69d56ea0834e226660bdc9c","9cfce0bbbf90228768241f95f48303837d1edccf"]],["test/architecture-census.test.mjs",["b5ed9be85f31417485fb4a6712758cf05eb45b24","d8c4b8ce0155bdb744139a470f28845ac9424af4"]]]);
 const auditFiles=new Map();
 if(auditEpoch?.schema!=='ikant-semantic-audit-source-transitions/1'||auditEpoch?.source_base_sha!=='5e93748bb7df72ad139a44421c35497981d42a7f'||auditEpoch?.external_release!=='BLOCKED_EXTERNAL'||auditEpoch?.files?.length!==expectedAudit.size)errors.push('SEMANTIC_AUDIT_TRANSITION_SCHEMA');
 for(const row of auditEpoch?.files??[]){
  const known=expectedAudit.get(row.path);
  if(!known||auditFiles.has(row.path)||!row.reason||row.baseline_blob_sha!==(orig.get(row.path)??null)||row.previous_active_blob_sha!==known?.[0]||row.allowed_blob_sha!==known?.[1]||!existsSync(join(ROOT,row.path))||gitBlob(readFileSync(join(ROOT,row.path)))!==resolveProjection(row.path,row.allowed_blob_sha))errors.push('SEMANTIC_AUDIT_SOURCE_DRIFT:'+row.path);
  auditFiles.set(row.path,row);
 }
 for(const p of expectedAudit.keys())if(!auditFiles.has(p))errors.push('SEMANTIC_AUDIT_TRANSITION_MISSING:'+p);
 const resolveAudit=(path,previous)=>resolveProjection(path,auditFiles.get(path)?.previous_active_blob_sha===previous?auditFiles.get(path).allowed_blob_sha:previous);
 const integrated=c?.integrated_activation_source_transitions;
 const expectedIntegrated=new Map([[".github/workflows/recurrent-integral.yml",["f22e6c8e6f1356e78a0263c979c4a017fe51b8ba","e1c6cbb6886eed7361b6e5584f0c1daa459e3f01"]],["contracts/canonical-roadmap.json",["5d0b18c6423b3d38c9244c71e385e9e88f9aa8fd","bb853849c612d630a70e361ec195a82757c29ff7"]],["contracts/documentation-reader-dod.json",["44d5b23f3d1425ff2203271affb2e245c95b5110","0bf70f582187fcf9e69d56ea0834e226660bdc9c"]],["docs/ROADMAP.md",["905f1974645aa4e057e348ca230c3ac52d7366b2","5fbce4cf0318bcf24ebe59b3cdbc6f783b6e6035"]],["project/INSTALL_SESSION_CHAT.md",["d944f59b6e0fcc37732873c0da2cd43693bb8509","991dc1e9965d5d416f35f11350ccaf3143bf552e"]],["project/PROMPT.md",["cae9fe4eb9495c493e9a3b0df2bc8a10dd935763","49d27b13c604602f3be30874978b82195fd6f077"]],["scripts/adaptive-local-adoption.mjs",["c9f4c7cb833b240903860e7a7c6d24d02cbe6322","aaccf4888a277bbbfb4bcf29f63d4e769517543b"]],["scripts/adaptive-recurrent-learning.mjs",["040ff1897bef3332273630bf18d5c126cce125e8","5990130246a69df69a26a2b9e3433629eb609a16"]],["scripts/build-session-handoff.mjs",["155ec0771acb0af4a95b07719c9832bab015a208","58fbb9495cd4e9c3d068c802282281d8c3bb2a82"]],["scripts/k2-handoff-contract-check.mjs",["9dc8bafd41bb876fb7e5d48004ca629f1878d86b","19dcca15c359987ea8bd6d8ca214ffaab59fafa6"]],["scripts/verify-session-handoff.py",["ee10acea9c963adaa0055768b3ddcbdda1bba000","914d3378b7d86d6b49b9e9f36e91c5dee8adbd66"]],["src/server.mjs",["b67952c8187915b9ca746ac566cd14f25273b4dc","df26d6665275dd1ee4c04ff03d0f0399c6aa83ae"]],["src/session-bootstrap.mjs",["3994c555e910d3c62d600d799e111398ab49d297","782e2dfa65793238c34907db46d56ebd0b64194e"]],["test/adaptive-strategy.test.mjs",["8f6dd2ebe5da55eeea10df5d46102aa78bfb9cf8","03a058e046eb4402b80a9fcc628ed78bdb8a3b4c"]],["test/adaptive-utility-measurement.test.mjs",["2c1a8fb482bb22bc0b3509359c52e79b1f4fe369","f2ddd1e953fb5df382dae91ac0810a21bfce25cf"]],["test/central-self-handoff-coherence.test.mjs",["90a0c7f7c6ee2d80d769fb04181b05b911cbfa7f","92f2ba1759487276d3848ace9c4a4e23544eba9c"]],["test/counterfactual-epistemic-revision.test.mjs",["4ad0c8fdd6abbece5756eb778d932ea54320e7f0","eca34b7282ce073d8c796f46b4abacd08a0e77e2"]],["test/recurrent-reflection.test.mjs",["909a598f2e130472ad6ab32bf2a4d61f93e973b9","0025e30da1737226879657dfb556dbb9dd6b5c5e"]],["test/session-handoff.test.mjs",["68e3f16c512772025a13de187d60b13e816d96de","b566e7ba53cbb202ab3c647960cee8c56c6adbfb"]],["test/counterfactual-epistemic-revision-seed.test.mjs",["42006ca7576c5460af1ae3768ca55735c10db9e5","82fae184162832a58485d575109e2cc7d61d0f6d"]],["test/e2e.test.mjs",["b585e9d7a10e63e43e8e91469d85b3c4cbc8803a","64d32d943449527947e17aa2a0d25c4698642588"]]]);
 const integratedFiles=new Map();
 if(integrated?.schema!=='ikant-integrated-activation-source-transitions/1'||integrated?.source_base_sha!=='a56d9d41ede240543447bb9792e5c7af6c23f253'||integrated?.external_release!=='BLOCKED_EXTERNAL'||integrated?.files?.length!==expectedIntegrated.size)errors.push('INTEGRATED_TRANSITION_SCHEMA');
 for(const row of integrated?.files??[]){
  const known=expectedIntegrated.get(row.path);
  if(!known||integratedFiles.has(row.path)||!row.reason||row.baseline_blob_sha!==(orig.get(row.path)??null)||row.previous_active_blob_sha!==known?.[0]||row.allowed_blob_sha!==known?.[1]||!existsSync(join(ROOT,row.path))||gitBlob(readFileSync(join(ROOT,row.path)))!==resolveAudit(row.path,row.allowed_blob_sha))errors.push('INTEGRATED_SOURCE_DRIFT:'+row.path);
  integratedFiles.set(row.path,row);
 }
 for(const p of expectedIntegrated.keys())if(!integratedFiles.has(p))errors.push('INTEGRATED_TRANSITION_MISSING:'+p);
 const resolveIntegrated=(path,previous)=>resolveAudit(path,integratedFiles.get(path)?.previous_active_blob_sha===previous?integratedFiles.get(path).allowed_blob_sha:previous);
 const settlement=c?.settlement_source_transitions;
 const expectedSettlement=new Map([["contracts/canonical-roadmap.json",["d455c686d30d77152e65865930e96fbb878e61d3","5d0b18c6423b3d38c9244c71e385e9e88f9aa8fd"]],["docs/ROADMAP.md",["52ea22f1410e21038acf572b64bbe577a29c43c3","905f1974645aa4e057e348ca230c3ac52d7366b2"]],["contracts/documentation-reader-dod.json",["bcc1ec1e1004aac6c69e82c810e85df39ba1965f","44d5b23f3d1425ff2203271affb2e245c95b5110"]],["scripts/adaptive-recurrent-learning.mjs",["a030910c8804036c40d8f9265c4d46cff275ef44","040ff1897bef3332273630bf18d5c126cce125e8"]],["test/adaptive-recurrent-learning.test.mjs",["5fddaf601ce0c7317d255887d81ca2c737506a23","7efa62589a086096368fcc1836a920f36481a922"]]]);
 const settlementFiles=new Map();
 if(settlement?.schema!=='ikant-settlement-source-transitions/1'||settlement?.source_base_sha!=='e355520807d3db552503710385c15b76090614b3'||settlement?.external_release!=='BLOCKED_EXTERNAL'||settlement?.files?.length!==expectedSettlement.size)errors.push('SETTLEMENT_TRANSITION_SCHEMA');
 for(const row of settlement?.files??[]){
  const known=expectedSettlement.get(row.path);
  if(!known||settlementFiles.has(row.path)||!row.reason||row.baseline_blob_sha!==(orig.get(row.path)??null)||row.previous_active_blob_sha!==known?.[0]||row.allowed_blob_sha!==known?.[1]||!existsSync(join(ROOT,row.path))||gitBlob(readFileSync(join(ROOT,row.path)))!==resolveIntegrated(row.path,row.allowed_blob_sha))errors.push('SETTLEMENT_SOURCE_DRIFT:'+row.path);
  settlementFiles.set(row.path,row);
 }
 for(const p of expectedSettlement.keys())if(!settlementFiles.has(p))errors.push('SETTLEMENT_TRANSITION_MISSING:'+p);
 const resolveSettlement=(path,previous)=>resolveIntegrated(path,settlementFiles.get(path)?.previous_active_blob_sha===previous?settlementFiles.get(path).allowed_blob_sha:previous);
 const economy=c?.economy_source_transitions;
 const expectedEconomy=new Map([["contracts/canonical-roadmap.json",["b6017fb5805d028f430050e65c3ed2dd42c45aa7","d455c686d30d77152e65865930e96fbb878e61d3"]],["docs/ROADMAP.md",["31e5b4f52d6193481a9407db541ab1a9853e9bbc","52ea22f1410e21038acf572b64bbe577a29c43c3"]],["contracts/documentation-reader-dod.json",["25f18c2b0c730e151c844595198101376f267971","bcc1ec1e1004aac6c69e82c810e85df39ba1965f"]],["scripts/adaptive-local-adoption.mjs",["4309483af7d3dce1bb6a83d488a8bdaf6487f634","c9f4c7cb833b240903860e7a7c6d24d02cbe6322"]],["scripts/adaptive-recurrent-learning.mjs",["cf906efe535f855ef3cdb25acaff5ee2dc5ef8b4","a030910c8804036c40d8f9265c4d46cff275ef44"]],["test/adaptive-recurrent-learning.test.mjs",["fa42f9d02d71bbe99142317e0f04b25d919bf8ba","5fddaf601ce0c7317d255887d81ca2c737506a23"]]]);
 const economyFiles=new Map();
 if(economy?.schema!=='ikant-economy-source-transitions/1'||economy?.source_base_sha!=='a86feb58f737ae391e7dce8c174a366691a8ae0a'||economy?.external_release!=='BLOCKED_EXTERNAL'||economy?.files?.length!==expectedEconomy.size)errors.push('ECONOMY_TRANSITION_SCHEMA');
 for(const row of economy?.files??[]){
  const known=expectedEconomy.get(row.path);
  if(!known||economyFiles.has(row.path)||!row.reason||row.baseline_blob_sha!==(orig.get(row.path)??null)||row.previous_active_blob_sha!==known?.[0]||row.allowed_blob_sha!==known?.[1]||!existsSync(join(ROOT,row.path))||gitBlob(readFileSync(join(ROOT,row.path)))!==resolveSettlement(row.path,row.allowed_blob_sha))errors.push('ECONOMY_SOURCE_DRIFT:'+row.path);
  economyFiles.set(row.path,row);
 }
 for(const p of expectedEconomy.keys())if(!economyFiles.has(p))errors.push('ECONOMY_TRANSITION_MISSING:'+p);
 const resolveEconomy=(path,previous)=>resolveSettlement(path,economyFiles.get(path)?.previous_active_blob_sha===previous?economyFiles.get(path).allowed_blob_sha:previous);
 const interdomain=c?.interdomain_qualification_source_transitions;
 const expectedInterdomain=new Map([["contracts/canonical-roadmap.json",["fac607c8fa5641f37b4ec734c1f503f0928747f3","b6017fb5805d028f430050e65c3ed2dd42c45aa7"]],["docs/ROADMAP.md",["9f9bba3dd8781a7452f3fbcd84f78704b62e3ce9","31e5b4f52d6193481a9407db541ab1a9853e9bbc"]],["contracts/documentation-reader-dod.json",["7c5e9ab8b9db821f7005041ed0b51f1849c4c7a6","25f18c2b0c730e151c844595198101376f267971"]],["test/interdomain-transfer.test.mjs",[null,"99f660b9162a53ea19b9b21c61b15af93d2dbc12"]]]);
 const interdomainFiles=new Map();
 if(interdomain?.schema!=='ikant-interdomain-qualification-source-transitions/1'||interdomain?.source_base_sha!=='97f99a6a137eb9ebc8b0cfdd51299040c21deb69'||interdomain?.external_release!=='BLOCKED_EXTERNAL'||interdomain?.files?.length!==expectedInterdomain.size)errors.push('INTERDOMAIN_TRANSITION_SCHEMA');
 for(const row of interdomain?.files??[]){
  const known=expectedInterdomain.get(row.path);
  if(!known||interdomainFiles.has(row.path)||!row.reason||row.baseline_blob_sha!==(orig.get(row.path)??null)||row.previous_active_blob_sha!==known?.[0]||row.allowed_blob_sha!==known?.[1]||!existsSync(join(ROOT,row.path))||gitBlob(readFileSync(join(ROOT,row.path)))!==resolveEconomy(row.path,row.allowed_blob_sha))errors.push('INTERDOMAIN_SOURCE_DRIFT:'+row.path);
  interdomainFiles.set(row.path,row);
 }
 for(const p of expectedInterdomain.keys())if(!interdomainFiles.has(p))errors.push('INTERDOMAIN_TRANSITION_MISSING:'+p);
 const resolveInterdomain=(path,previous)=>resolveEconomy(path,interdomainFiles.get(path)?.previous_active_blob_sha===previous?interdomainFiles.get(path).allowed_blob_sha:previous);
 const navigation=c?.documentation_navigation_source_transitions;
 const expectedNavigation=new Map([["src/core.mjs",["f96acdae2fa6444687f07a4786ae0af64e09b3c9","be1961ab4050ec8cc2fe3a7ecfa1979de4f2fb75"]],["docs/COGNITIVE_RESPONSIBILITIES.md",["febaa1e8ae354991a6131ce7056dc12cd540195a","2545aa48cbe7119f9248ee2c4506cc331067ba3a"]],["docs/MCP_FIRST_DEVELOPER.md",["d87b64377459ae27cf6149f3363755c51d012b46","c72d3a36a97e5a66e1b83f7f9a09590994f4d3dd"]],["AGENTS.md",["8adaee560260446050faff3e36e2be447d010701","019e6512e97846811410949e6260c2ab06ef4cab"]],["contracts/canonical-roadmap.json",["4f03b8a2b8501f980d47191538fd0eac3c9175d9","fac607c8fa5641f37b4ec734c1f503f0928747f3"]],["docs/ROADMAP.md",["efac6397465d11b76ca462bf5907d10f0f4b7681","9f9bba3dd8781a7452f3fbcd84f78704b62e3ce9"]],["scripts/k1-build.mjs",["e0c7bf0294a15358af1512b953639992c32135b1","83a244fc62dc06fdf6a817243c0765b04849bbb0"]],["scripts/k1-verify-build.mjs",["e56333e5710171aefa2429170c8b75b34bb7d0e9","db5be6d7741c63dfd49ac51bf7d79eb110ad5eaa"]],["src/k3-release-candidate.mjs",["e74113bb76f2d252e37d6605ccab5b38e780e4a1","38595d06e889cd6572dd3396dfb27770d67a9f43"]],["test/k1-build.test.mjs",["d91568f327a135ab66575aea51a1c5753e1697b7","b85e2810a0ed48b098785ef0348747068c4665e6"]],["src/cognitive-backlog.mjs",["061213c98db52200b6b36d13a8e8dab40f7623ca","bacd8d1f81687da1110dc7d0fe86a8224472ddd2"]],["scripts/adaptive-local-adoption.mjs",["2892d2a2ad7e9c2398f47080649ebe2bc5ce1170","4309483af7d3dce1bb6a83d488a8bdaf6487f634"]],["scripts/decision-control-contract-check.mjs",["fead7f71438a43c05dec575730a9a2cbc9b07217","245f79015ceb6310d748c238327d90263fda1f2e"]],["test/decision-control-contract.test.mjs",["131c96cea47c40d66e6626cf1905374ea0885b09","3e773d0685b1518ecec6c1b59102e76170cd8361"]],["test/adaptive-strategy.test.mjs",["a1484c01c57453fc42be73b8ebdeec2aa0f9e99b","8f6dd2ebe5da55eeea10df5d46102aa78bfb9cf8"]],["contracts/functional-access.json",["dfd1dd6b08e689ee6b487dba9822ac55363f9215","2822802a3d5f601e8cec18f2ea0ae75f7550866b"]],["contracts/surface-unification.json",["c37b0d045f2acae643afb84e6681a814a2f65043","cc32562496689436d2b3f67c1969cdfac507673c"]],["contracts/knowledge-triangle.json",["b8af16fc09aff7a639ba79cc2f0e7e53fd1ecadf","4a85da3b89ba85344ebcf44ba9646a1fc267ee06"]],["contracts/documentation-reader-dod.json",["57593e8e345d60443c0285c05f05e9dc4c14b21c","7c5e9ab8b9db821f7005041ed0b51f1849c4c7a6"]],["test/documentation-reticulum.test.mjs",["ca6a4745d0e406ea105253ec25f290975351abb6","5f1a66a0ffd001b997c70e130a20fa24615e467b"]],["scripts/adaptive-recurrent-learning.mjs",["9bc5d2f3914a33a83246dc8db773a0863d9c3187","cf906efe535f855ef3cdb25acaff5ee2dc5ef8b4"]],["test/adaptive-utility-measurement.test.mjs",["eb91c6f36667ccf9174fd76b1c5e933be0fb7ea9","2c1a8fb482bb22bc0b3509359c52e79b1f4fe369"]],["scripts/recurrent-integral-completion.mjs",["8626cf1dc202ee3ba6e3e51e899a760c63160300","3a6d9795765b26e5f6ecd516d0db5e1860fad397"]],[".github/workflows/recurrent-integral.yml",["918df9b27aca098a4b32f39d747c5e0e1d2d89bd","f22e6c8e6f1356e78a0263c979c4a017fe51b8ba"]],[".github/workflows/dialogue-knowledge.yml",["0ade09a17286273a66bc43fa8dd13ebda35d7f7f","0d1f53de304eeca20b17a8b7141f86ab47d025fe"]]]);
 const navigationFiles=new Map();
 if(navigation?.schema!=='ikant-documentation-navigation-source-transitions/1'||navigation?.source_base_sha!=='9e82609f8c7a60e8e5712415169b9a57914ebd6a'||navigation?.external_release!=='BLOCKED_EXTERNAL'||navigation?.files?.length!==expectedNavigation.size)errors.push('NAVIGATION_TRANSITION_SCHEMA');
 for(const row of navigation?.files??[]){
  const known=expectedNavigation.get(row.path);
  if(!known||navigationFiles.has(row.path)||!row.reason||row.baseline_blob_sha!==(orig.get(row.path)??null)||row.previous_active_blob_sha!==known?.[0]||row.allowed_blob_sha!==known?.[1]||!existsSync(join(ROOT,row.path))||gitBlob(readFileSync(join(ROOT,row.path)))!==resolveInterdomain(row.path,row.allowed_blob_sha))errors.push('NAVIGATION_SOURCE_DRIFT:'+row.path);
  navigationFiles.set(row.path,row);
 }
 for(const p of expectedNavigation.keys())if(!navigationFiles.has(p))errors.push('NAVIGATION_TRANSITION_MISSING:'+p);
 const resolveNavigation=(path,previous)=>resolveInterdomain(path,navigationFiles.get(path)?.previous_active_blob_sha===previous?navigationFiles.get(path).allowed_blob_sha:previous);
 const documentation=c?.documentation_governance_source_transitions;
 const expectedDocumentation=new Map([["README.md",["c50ff0d796eb242fd23ecd67bdaa82fdfa5aec77","c9e304bcb2243f26fecfe9b78e8b89c56828bbb4"]],["AGENTS.md",["271559aba181d0dfa61b611d6b3c27a30751d1e7","8adaee560260446050faff3e36e2be447d010701"]],["docs/COGNITIVE_RESPONSIBILITIES.md",["3dcfa87f576ef26fa397337a5b7f65c47c6e4c2b","febaa1e8ae354991a6131ce7056dc12cd540195a"]],["docs/MCP_FIRST_DEVELOPER.md",["606c6c8db5fe34603d09fcbe17b7eb269a3327e0","d87b64377459ae27cf6149f3363755c51d012b46"]],["contracts/documentation-reader-dod.json",["663a35c4e8d803482e198102701ff42c40b44da1","57593e8e345d60443c0285c05f05e9dc4c14b21c"]],["test/documentation-reticulum.test.mjs",["c00f9365f41b89ee00b177ea4f696f5458fe42ee","ca6a4745d0e406ea105253ec25f290975351abb6"]],["contracts/canonical-roadmap.json",["39e339ca83e4ae7c2f3ffab523464a5f9fb1a322","4f03b8a2b8501f980d47191538fd0eac3c9175d9"]],["docs/ROADMAP.md",["484251e5cff38c8a98f7905bacfec0ab3a06a1c2","efac6397465d11b76ca462bf5907d10f0f4b7681"]],["scripts/canonical-roadmap-mutants.mjs",["4fee066cf871880a3b13d6c232722454e65cc153","7346c1f760ea81b8adba0d71cde31839c3479a74"]]]);
 const documentationFiles=new Map();
 if(documentation?.schema!=='ikant-documentation-governance-source-transitions/1'||documentation?.source_base_sha!=='4874dd61597d1ca70e28f6b622dbb7b1f1f2c355'||documentation?.external_release!=='BLOCKED_EXTERNAL'||documentation?.files?.length!==expectedDocumentation.size)errors.push('DOCUMENTATION_TRANSITION_SCHEMA');
 for(const row of documentation?.files??[]){
  const known=expectedDocumentation.get(row.path);
  if(!known||documentationFiles.has(row.path)||!row.reason||row.baseline_blob_sha!==(orig.get(row.path)??null)||row.previous_active_blob_sha!==known?.[0]||row.allowed_blob_sha!==known?.[1]||!existsSync(join(ROOT,row.path))||gitBlob(readFileSync(join(ROOT,row.path)))!==resolveNavigation(row.path,row.allowed_blob_sha))errors.push('DOCUMENTATION_SOURCE_DRIFT:'+row.path);
  documentationFiles.set(row.path,row);
 }
 for(const p of expectedDocumentation.keys())if(!documentationFiles.has(p))errors.push('DOCUMENTATION_TRANSITION_MISSING:'+p);
 const resolveDocumentation=(path,previous)=>resolveNavigation(path,documentationFiles.get(path)?.previous_active_blob_sha===previous?documentationFiles.get(path).allowed_blob_sha:previous);
 const utility=c?.cognitive_utility_source_transitions;
 const expectedUtility=new Map([["src/core.mjs",["2a7205d3c2742bdf4546db04c0327fb8890cfcc0","f96acdae2fa6444687f07a4786ae0af64e09b3c9"]],["src/session-chat.mjs",["ba3167cc5d8d72c05d99104c698c647bfaa245f7","7ff95f6cf4e8c2ee63d62ad3673fc73cd9087391"]],["src/cognitive-backlog.mjs",["c422d83ff0d7fa150193fbe5105d3df389505539","061213c98db52200b6b36d13a8e8dab40f7623ca"]],["project/INSTALL_SESSION_CHAT.md",["11201a075a3dafc1a4917249f0946923f5f2f330","d944f59b6e0fcc37732873c0da2cd43693bb8509"]],["contracts/decision-control-admission.json",["974557fe17e5eeca3224d66fa18b12361f1ee353","9198019abc8b38fd485639725972c5d4d55b8190"]],["scripts/decision-control-contract-check.mjs",["39147f47339a7b37ec73d30082bc46a642ec7afc","fead7f71438a43c05dec575730a9a2cbc9b07217"]],["test/decision-control-contract.test.mjs",["22aae1b05ce3a24ec3bfa52a94b4115abd0a5b74","131c96cea47c40d66e6626cf1905374ea0885b09"]],["contracts/functional-access.json",["781245d3e0854f10a2bbdd63e85575ead3ce4014","dfd1dd6b08e689ee6b487dba9822ac55363f9215"]],["contracts/surface-unification.json",["e274fcbb771aa2a4de811db832bf9bef9b6e4a13","c37b0d045f2acae643afb84e6681a814a2f65043"]],["test/central-self-handoff-coherence.test.mjs",["ac14cc2956a01cb5e2f373b6e543a8872a37d00e","90a0c7f7c6ee2d80d769fb04181b05b911cbfa7f"]]]);
 const utilityFiles=new Map();
 if(utility?.schema!=='ikant-cognitive-utility-source-transitions/1'||utility?.source_base_sha!=='614c6e7a415cbefbed3fddb05790ac05bd1265f3'||utility?.status!=='SOURCE_SCOPED_PENDING_FINAL_SHA_NATIVE'||utility?.external_release!=='BLOCKED_EXTERNAL'||utility?.files?.length!==expectedUtility.size)errors.push('UTILITY_TRANSITION_SCHEMA');
 for(const row of utility?.files??[]){
  const known=expectedUtility.get(row.path);
  if(!known||utilityFiles.has(row.path)||!row.reason||row.baseline_blob_sha!==orig.get(row.path)||row.previous_active_blob_sha!==known?.[0]||row.allowed_blob_sha!==known?.[1]||!existsSync(join(ROOT,row.path))||gitBlob(readFileSync(join(ROOT,row.path)))!==resolveNavigation(row.path,row.allowed_blob_sha))errors.push('UTILITY_SOURCE_DRIFT:'+row.path);
  utilityFiles.set(row.path,row);
 }
 for(const p of expectedUtility.keys())if(!utilityFiles.has(p))errors.push('UTILITY_TRANSITION_MISSING:'+p);
 const adaptiveReassessment=c?.adaptive_reassessment_source_transitions;
 const expectedAdaptiveReassessment=new Map([["contracts/canonical-roadmap.json",["a8d4b61dd0fa8ae6082c8846d875ec4f84cc4d50","39e339ca83e4ae7c2f3ffab523464a5f9fb1a322"]],["docs/ROADMAP.md",["175a83af592a8bb8cb28deacf7e79c1bc6743e11","484251e5cff38c8a98f7905bacfec0ab3a06a1c2"]]]);
 const adaptiveReassessmentFiles=new Map();
 if(adaptiveReassessment?.schema!=='ikant-adaptive-reassessment-source-transitions/1'||adaptiveReassessment?.source_base_sha!=='633673c531ab09c06d6113df3038e789f18a0657'||adaptiveReassessment?.external_release!=='BLOCKED_EXTERNAL'||adaptiveReassessment?.files?.length!==expectedAdaptiveReassessment.size)errors.push('ADAPTIVE_REASSESSMENT_TRANSITION_SCHEMA');
 for(const row of adaptiveReassessment?.files??[]){
  const known=expectedAdaptiveReassessment.get(row.path);
  if(!known||adaptiveReassessmentFiles.has(row.path)||!row.reason||row.baseline_blob_sha!==orig.get(row.path)||row.previous_active_blob_sha!==known?.[0]||row.allowed_blob_sha!==known?.[1]||!existsSync(join(ROOT,row.path))||gitBlob(readFileSync(join(ROOT,row.path)))!==resolveDocumentation(row.path,row.allowed_blob_sha))errors.push('ADAPTIVE_REASSESSMENT_SOURCE_DRIFT:'+row.path);
  adaptiveReassessmentFiles.set(row.path,row);
 }
 for(const p of expectedAdaptiveReassessment.keys())if(!adaptiveReassessmentFiles.has(p))errors.push('ADAPTIVE_REASSESSMENT_TRANSITION_MISSING:'+p);
 const resolveAdaptiveReassessment=(path,previous)=>resolveDocumentation(path,adaptiveReassessmentFiles.get(path)?.previous_active_blob_sha===previous?adaptiveReassessmentFiles.get(path).allowed_blob_sha:previous);
 const adaptiveConvergence=c?.adaptive_convergence_source_transitions;
 const expectedAdaptiveConvergence=new Map([["contracts/canonical-roadmap.json",["490e6aab7e3db58d94963d1927e39899f172e101","a8d4b61dd0fa8ae6082c8846d875ec4f84cc4d50"]],["docs/ROADMAP.md",["d957bba31f15783b1dc8febc45416886e8a62f37","175a83af592a8bb8cb28deacf7e79c1bc6743e11"]]]);
 const adaptiveConvergenceFiles=new Map();
 if(adaptiveConvergence?.schema!=='ikant-adaptive-convergence-source-transitions/1'||adaptiveConvergence?.source_base_sha!=='3a44bb2b683860920a7b08323b6f8e1de078a181'||adaptiveConvergence?.external_release!=='BLOCKED_EXTERNAL'||adaptiveConvergence?.files?.length!==expectedAdaptiveConvergence.size)errors.push('ADAPTIVE_CONVERGENCE_TRANSITION_SCHEMA');
 for(const row of adaptiveConvergence?.files??[]){
  const known=expectedAdaptiveConvergence.get(row.path);
  if(!known||adaptiveConvergenceFiles.has(row.path)||!row.reason||row.baseline_blob_sha!==orig.get(row.path)||row.previous_active_blob_sha!==known?.[0]||row.allowed_blob_sha!==known?.[1]||!existsSync(join(ROOT,row.path))||gitBlob(readFileSync(join(ROOT,row.path)))!==resolveAdaptiveReassessment(row.path,row.allowed_blob_sha))errors.push('ADAPTIVE_CONVERGENCE_SOURCE_DRIFT:'+row.path);
  adaptiveConvergenceFiles.set(row.path,row);
 }
 for(const p of expectedAdaptiveConvergence.keys())if(!adaptiveConvergenceFiles.has(p))errors.push('ADAPTIVE_CONVERGENCE_TRANSITION_MISSING:'+p);
 const resolveAdaptiveConvergence=(path,previous)=>resolveAdaptiveReassessment(path,adaptiveConvergenceFiles.get(path)?.previous_active_blob_sha===previous?adaptiveConvergenceFiles.get(path).allowed_blob_sha:previous);
 const adaptiveContextual=c?.adaptive_contextual_source_transitions;
 const expectedAdaptiveContextual=new Map([["contracts/canonical-roadmap.json",["f6c646e33467493fbc22adb0265a0eec65947360","490e6aab7e3db58d94963d1927e39899f172e101"]],["docs/ROADMAP.md",["9346f900009ef3b59c7d17bc807444dca06eaf82","d957bba31f15783b1dc8febc45416886e8a62f37"]]]);
 const adaptiveContextualFiles=new Map();
 if(adaptiveContextual?.schema!=='ikant-adaptive-contextual-source-transitions/1'||adaptiveContextual?.source_base_sha!=='652dcc46b93a0644c301ed7dac63c0489126651e'||adaptiveContextual?.external_release!=='BLOCKED_EXTERNAL'||adaptiveContextual?.files?.length!==expectedAdaptiveContextual.size)errors.push('ADAPTIVE_CONTEXTUAL_TRANSITION_SCHEMA');
 for(const row of adaptiveContextual?.files??[]){
  const known=expectedAdaptiveContextual.get(row.path);
  if(!known||adaptiveContextualFiles.has(row.path)||!row.reason||row.baseline_blob_sha!==orig.get(row.path)||row.previous_active_blob_sha!==known?.[0]||row.allowed_blob_sha!==known?.[1]||!existsSync(join(ROOT,row.path))||gitBlob(readFileSync(join(ROOT,row.path)))!==resolveAdaptiveConvergence(row.path,row.allowed_blob_sha))errors.push('ADAPTIVE_CONTEXTUAL_SOURCE_DRIFT:'+row.path);
  adaptiveContextualFiles.set(row.path,row);
 }
 for(const p of expectedAdaptiveContextual.keys())if(!adaptiveContextualFiles.has(p))errors.push('ADAPTIVE_CONTEXTUAL_TRANSITION_MISSING:'+p);
 const resolveAdaptiveContextual=(path,previous)=>resolveAdaptiveConvergence(path,adaptiveContextualFiles.get(path)?.previous_active_blob_sha===previous?adaptiveContextualFiles.get(path).allowed_blob_sha:previous);
 const adaptiveRecurrence=c?.adaptive_recurrence_source_transitions;
 const expectedAdaptiveRecurrence=new Map([["contracts/canonical-roadmap.json",["c699d7dcb26ed6de8e04091faf847d8676852334","f6c646e33467493fbc22adb0265a0eec65947360"]],["docs/ROADMAP.md",["fab37a7a4f8f8c3e79512bbbb492205462a0931e","9346f900009ef3b59c7d17bc807444dca06eaf82"]]]);
 const adaptiveRecurrenceFiles=new Map();
 if(adaptiveRecurrence?.schema!=='ikant-adaptive-recurrence-source-transitions/1'||adaptiveRecurrence?.source_base_sha!=='ebf5b0fe99270e873356df3310a778c4c22dc2a8'||adaptiveRecurrence?.external_release!=='BLOCKED_EXTERNAL'||adaptiveRecurrence?.files?.length!==expectedAdaptiveRecurrence.size)errors.push('ADAPTIVE_RECURRENCE_TRANSITION_SCHEMA');
 for(const row of adaptiveRecurrence?.files??[]){
  const known=expectedAdaptiveRecurrence.get(row.path);
  if(!known||adaptiveRecurrenceFiles.has(row.path)||!row.reason||row.baseline_blob_sha!==orig.get(row.path)||row.previous_active_blob_sha!==known?.[0]||row.allowed_blob_sha!==known?.[1]||!existsSync(join(ROOT,row.path))||gitBlob(readFileSync(join(ROOT,row.path)))!==resolveAdaptiveContextual(row.path,row.allowed_blob_sha))errors.push('ADAPTIVE_RECURRENCE_SOURCE_DRIFT:'+row.path);
  adaptiveRecurrenceFiles.set(row.path,row);
 }
 for(const p of expectedAdaptiveRecurrence.keys())if(!adaptiveRecurrenceFiles.has(p))errors.push('ADAPTIVE_RECURRENCE_TRANSITION_MISSING:'+p);
 const resolveAdaptiveRecurrence=(path,previous)=>resolveAdaptiveContextual(path,adaptiveRecurrenceFiles.get(path)?.previous_active_blob_sha===previous?adaptiveRecurrenceFiles.get(path).allowed_blob_sha:previous);
 const foundations=c?.foundation_qualification_source_transitions;
 const expectedFoundations=new Map([["contracts/canonical-roadmap.json",["ccd2d37dc87b29efc5c34159f84361f95574ee18","c699d7dcb26ed6de8e04091faf847d8676852334"]],["docs/ROADMAP.md",["190b85b8986a587c642455271fd37e13567d46a6","fab37a7a4f8f8c3e79512bbbb492205462a0931e"]]]);
 const foundationFiles=new Map();
 if(foundations?.schema!=='ikant-foundation-qualification-source-transitions/1'||foundations?.source_base_sha!=='b117f7548baf0c6ad70f16fda314059b7e09db34'||foundations?.external_release!=='BLOCKED_EXTERNAL'||foundations?.files?.length!==expectedFoundations.size)errors.push('FOUNDATIONS_TRANSITION_SCHEMA');
 for(const row of foundations?.files??[]){
  const known=expectedFoundations.get(row.path);
  if(!known||foundationFiles.has(row.path)||!row.reason||row.baseline_blob_sha!==orig.get(row.path)||row.previous_active_blob_sha!==known?.[0]||row.allowed_blob_sha!==known?.[1]||!existsSync(join(ROOT,row.path))||gitBlob(readFileSync(join(ROOT,row.path)))!==resolveAdaptiveRecurrence(row.path,row.allowed_blob_sha))errors.push('FOUNDATIONS_SOURCE_DRIFT:'+row.path);
  foundationFiles.set(row.path,row);
 }
 for(const p of expectedFoundations.keys())if(!foundationFiles.has(p))errors.push('FOUNDATIONS_TRANSITION_MISSING:'+p);
 const resolveFoundations=(path,previous)=>resolveAdaptiveRecurrence(path,foundationFiles.get(path)?.previous_active_blob_sha===previous?foundationFiles.get(path).allowed_blob_sha:previous);
 const governance=c?.roadmap_convergence_source_transitions;
 const expectedGovernance=new Map([["contracts/canonical-roadmap.json",["4a8f5eaadbd49f91d8dd05fd2c691b5f6b9f9416","ccd2d37dc87b29efc5c34159f84361f95574ee18"]],["docs/ROADMAP.md",["866d1006fb32132371f3ffdcb68f47e6f3c0a8ca","190b85b8986a587c642455271fd37e13567d46a6"]]]);
 const governanceFiles=new Map();
 if(governance?.schema!=='ikant-roadmap-convergence-source-transitions/1'||governance?.source_base_sha!=='7b9afc4cdce8e1ce4d4d319920b5301a15f94570'||governance?.external_release!=='BLOCKED_EXTERNAL'||governance?.files?.length!==expectedGovernance.size)errors.push('CONVERGENCE_TRANSITION_SCHEMA');
 for(const row of governance?.files??[]){
  const known=expectedGovernance.get(row.path);
  if(!known||governanceFiles.has(row.path)||!row.reason||row.baseline_blob_sha!==orig.get(row.path)||row.previous_active_blob_sha!==known?.[0]||row.allowed_blob_sha!==known?.[1]||!existsSync(join(ROOT,row.path))||gitBlob(readFileSync(join(ROOT,row.path)))!==resolveFoundations(row.path,row.allowed_blob_sha))errors.push('CONVERGENCE_SOURCE_DRIFT:'+row.path);
  governanceFiles.set(row.path,row);
 }
 for(const p of expectedGovernance.keys())if(!governanceFiles.has(p))errors.push('CONVERGENCE_TRANSITION_MISSING:'+p);
 const resolveUtility=(path,previous)=>resolveFoundations(path,governanceFiles.get(path)?.previous_active_blob_sha===previous?governanceFiles.get(path).allowed_blob_sha:utilityFiles.get(path)?.previous_active_blob_sha===previous?utilityFiles.get(path).allowed_blob_sha:previous);
 const revision=c?.counterfactual_revision_source_transitions;
 const expectedRevision=new Map([["src/core.mjs",["3445eb9fd6a0b41a354f56765d0a2b744dbfac65","2a7205d3c2742bdf4546db04c0327fb8890cfcc0"]],["src/cognitive-backlog.mjs",["e2dd8f2ab4bb6967e4c458cbd244cb63ac975ca8","c422d83ff0d7fa150193fbe5105d3df389505539"]],["project/PROMPT.md",["14a2b9504f4a40b48394b0a21d7d624c9c5a0921","cae9fe4eb9495c493e9a3b0df2bc8a10dd935763"]],["project/ONESHELL_PRESENTATION.md",["899c6eb97b92eff0db3cef7ed37afb349ed790e7","24304da2f1f74e4498acee39f2049c76914a86ae"]],["project/INSTALL_SESSION_CHAT.md",["2057fc016078050c8dc35cde56b5c45fcaf04991","11201a075a3dafc1a4917249f0946923f5f2f330"]],["contracts/decision-control-admission.json",["65569e2476adb61f653d733f9ad4d673c40d980a","974557fe17e5eeca3224d66fa18b12361f1ee353"]],["scripts/decision-control-contract-check.mjs",["8d6f3c4b9b80152bd18d6aa7cfee7f5e198f1eb3","39147f47339a7b37ec73d30082bc46a642ec7afc"]],["test/decision-control-contract.test.mjs",["890ad070e471d448232d39310b42a838a495aebd","22aae1b05ce3a24ec3bfa52a94b4115abd0a5b74"]],["contracts/functional-access.json",["1b601eb5083926e7cc6f244f138de3d5553b931e","781245d3e0854f10a2bbdd63e85575ead3ce4014"]],["contracts/surface-unification.json",["674c36b2b678bfff82122644ee2e819dd8fac55f","e274fcbb771aa2a4de811db832bf9bef9b6e4a13"]],["test/central-self-handoff-coherence.test.mjs",["515b5cdcba7d0c179ca05fd222d6f3e74d57da75","ac14cc2956a01cb5e2f373b6e543a8872a37d00e"]]]);
 const revisionFiles=new Map();
 if(revision?.schema!=='ikant-counterfactual-revision-source-transitions/1'||revision?.source_base_sha!=='220763f0860d4e75422291bb6ad2563639e6079e'||revision?.status!=='SOURCE_SCOPED_PENDING_FINAL_SHA_NATIVE'||revision?.external_release!=='BLOCKED_EXTERNAL'||revision?.files?.length!==expectedRevision.size)errors.push('REVISION_TRANSITION_SCHEMA');
 for(const row of revision?.files??[]){
  const known=expectedRevision.get(row.path);
  if(!known||revisionFiles.has(row.path)||!row.reason||row.baseline_blob_sha!==orig.get(row.path)||row.previous_active_blob_sha!==known?.[0]||row.allowed_blob_sha!==known?.[1]||!existsSync(join(ROOT,row.path))||gitBlob(readFileSync(join(ROOT,row.path)))!==resolveUtility(row.path,row.allowed_blob_sha))errors.push('REVISION_SOURCE_DRIFT:'+row.path);
  revisionFiles.set(row.path,row);
 }
 for(const p of expectedRevision.keys())if(!revisionFiles.has(p))errors.push('REVISION_TRANSITION_MISSING:'+p);
 const resolveRevision=(path,previous)=>resolveUtility(path,revisionFiles.get(path)?.previous_active_blob_sha===previous?revisionFiles.get(path).allowed_blob_sha:previous);
 const recurrent=c?.recurrent_reflection_source_transitions;
 const expectedRecurrent=new Map([["src/core.mjs",["05708983c734356f67f466d1c4610cc5b785a4e2","3445eb9fd6a0b41a354f56765d0a2b744dbfac65"]],["src/cognitive-backlog.mjs",["f73666381156aca59e577c30fced7628f77fb311","e2dd8f2ab4bb6967e4c458cbd244cb63ac975ca8"]],["project/PROMPT.md",["8ef8b0e1a5f6d419128cc7581667de9dbe0f855c","14a2b9504f4a40b48394b0a21d7d624c9c5a0921"]],["project/INSTALL_SESSION_CHAT.md",["e1bb9e42455bb02d6973d1e3f0684ce5e0067ec2","2057fc016078050c8dc35cde56b5c45fcaf04991"]],["contracts/functional-access.json",["c4cd3c0e5cfceb4411fd45ffb2306c4f660c4a46","1b601eb5083926e7cc6f244f138de3d5553b931e"]],["contracts/surface-unification.json",["f3024dd3f35fb6284e08a215e0426df1400eabf3","674c36b2b678bfff82122644ee2e819dd8fac55f"]],["contracts/decision-control-admission.json",["4a81a820dcb848c33b3e2352a3993e1f8209ef87","65569e2476adb61f653d733f9ad4d673c40d980a"]],["scripts/decision-control-contract-check.mjs",["c913514c5803f1a506bf3c7cb685f3434a3e9eef","8d6f3c4b9b80152bd18d6aa7cfee7f5e198f1eb3"]],["test/decision-control-contract.test.mjs",["685e1588b3bdfd95375cc38365d291c9df3ed255","890ad070e471d448232d39310b42a838a495aebd"]],["test/central-self-handoff-coherence.test.mjs",["4655aa497d28bd1368fcb1a8a23bc1a90670c88a","515b5cdcba7d0c179ca05fd222d6f3e74d57da75"]]]);
 const recurrentFiles=new Map();
 if(recurrent?.schema!=='ikant-recurrent-reflection-source-transitions/1'||recurrent?.status!=='SOURCE_SCOPED_PENDING_FINAL_SHA_NATIVE'||recurrent?.source_base_sha!=='c0c7f80a9629aeed9ce9cf989550029b22b6798b'||recurrent?.external_release!=='BLOCKED_EXTERNAL'||recurrent?.files?.length!==expectedRecurrent.size)errors.push('RECURRENT_TRANSITION_SCHEMA');
 for(const row of recurrent?.files??[]){
  const known=expectedRecurrent.get(row.path);
  if(!known||recurrentFiles.has(row.path)||!row.reason||row.baseline_blob_sha!==orig.get(row.path)||row.previous_active_blob_sha!==known?.[0]||row.allowed_blob_sha!==known?.[1]||!existsSync(join(ROOT,row.path))||gitBlob(readFileSync(join(ROOT,row.path)))!==resolveRevision(row.path,row.allowed_blob_sha))errors.push('RECURRENT_SOURCE_DRIFT:'+row.path);
  recurrentFiles.set(row.path,row);
 }
 for(const p of expectedRecurrent.keys())if(!recurrentFiles.has(p))errors.push('RECURRENT_TRANSITION_MISSING:'+p);
 const resolveRecurrent=(path,previous)=>resolveRevision(path,recurrentFiles.get(path)?.previous_active_blob_sha===previous?recurrentFiles.get(path).allowed_blob_sha:previous);
 const triangle=c?.knowledge_triangle_source_transitions;
 const expectedTriangle=new Map([["src/core.mjs",["c9354bf1f1bb0ca9c0f53927ab0236860cd3799d","05708983c734356f67f466d1c4610cc5b785a4e2"]],["src/cognitive-backlog.mjs",["3e429ff0e7ed73cd6f26d6082887aa9bbf075be3","f73666381156aca59e577c30fced7628f77fb311"]],["contracts/functional-access.json",["c4fbd152e0db663b524b9d2a30efeb1a8f124900","c4cd3c0e5cfceb4411fd45ffb2306c4f660c4a46"]],["contracts/surface-unification.json",["fb7b3dc2540a426d8c49ae090ee24597ab27b08d","f3024dd3f35fb6284e08a215e0426df1400eabf3"]],["contracts/decision-control-admission.json",["e4f4e14acb6f14d58d32f6329999aa0fd18699a9","4a81a820dcb848c33b3e2352a3993e1f8209ef87"]],["scripts/decision-control-contract-check.mjs",["47e15ff05f96faf4fca40eada6c5e1c6d7db4e55","c913514c5803f1a506bf3c7cb685f3434a3e9eef"]],["test/decision-control-contract.test.mjs",["23ffd2920c99a0583146f799351999ab96c8caf0","685e1588b3bdfd95375cc38365d291c9df3ed255"]]]);
 const triangleFiles=new Map();
 if(triangle?.schema!=='ikant-knowledge-triangle-source-transitions/1'||triangle?.status!=='SOURCE_SCOPED_PENDING_FINAL_SHA_NATIVE'||triangle?.source_base_sha!=='a497c4d45e4c25f71f635d663a4d9026aa2edfe2'||triangle?.external_release!=='BLOCKED_EXTERNAL'||triangle?.files?.length!==expectedTriangle.size)errors.push('TRIANGLE_TRANSITION_SCHEMA');
 for(const row of triangle?.files??[]){
  const known=expectedTriangle.get(row.path);
  if(!known||triangleFiles.has(row.path)||!row.reason||row.baseline_blob_sha!==orig.get(row.path)||row.previous_active_blob_sha!==known?.[0]||row.allowed_blob_sha!==known?.[1]||!existsSync(join(ROOT,row.path))||gitBlob(readFileSync(join(ROOT,row.path)))!==resolveRecurrent(row.path,row.allowed_blob_sha))errors.push('TRIANGLE_SOURCE_DRIFT:'+row.path);
  triangleFiles.set(row.path,row);
 }
 for(const p of expectedTriangle.keys())if(!triangleFiles.has(p))errors.push('TRIANGLE_TRANSITION_MISSING:'+p);
 const resolveTriangle=(path,previous)=>resolveRecurrent(path,triangleFiles.get(path)?.previous_active_blob_sha===previous?triangleFiles.get(path).allowed_blob_sha:previous);
 const complete=c?.complete_cognition_source_transitions;
 const expectedComplete=new Map([["src/core.mjs",["5ed6d0980a51de1bb9d75228f2e892b18f571cd3","c9354bf1f1bb0ca9c0f53927ab0236860cd3799d"]],["src/openai-responses.mjs",["8a794e1e14b68125db1de45f4ed149d107d8a321","e95f1e73079c8ee506a82a4635c595d7052f16ab"]],["src/cognitive-backlog.mjs",["e1714c70b645a728d57c147f95f19587117c0544","3e429ff0e7ed73cd6f26d6082887aa9bbf075be3"]],["test/falsify.mjs",["d7725b72124ab85408fdc6f9e22e15b5eebc9f4c","e894ea00f29e8122a3843ea62a3519588b20ed4b"]],["contracts/decision-control-admission.json",["df29cc5b683692fc5d29bad994aadd4f3b81f236","e4f4e14acb6f14d58d32f6329999aa0fd18699a9"]],["scripts/decision-control-contract-check.mjs",["ba332711c22ccee211f748aeed23304cdcfb86c1","47e15ff05f96faf4fca40eada6c5e1c6d7db4e55"]],["test/decision-control-contract.test.mjs",["8fbb732a47c3e863d101b78dd0b91e542f016fae","23ffd2920c99a0583146f799351999ab96c8caf0"]],["contracts/functional-access.json",["cf47c46140acd1e8383e67baa873487f40bf9b94","c4fbd152e0db663b524b9d2a30efeb1a8f124900"]],["contracts/surface-unification.json",["3ac24c812b69081f66bcebb5aa6d2fb24129013b","fb7b3dc2540a426d8c49ae090ee24597ab27b08d"]]]);
 const completeFiles=new Map();
 const previousComplete=new Map([...(c?.structured_voice_source_transitions?.files??[]),...(c?.functional_access_source_transitions?.files??[]),...(c?.dialogue_knowledge_source_transitions?.files??[]),...(c?.dialogue_knowledge_source_transitions?.historical_oracles??[])].map(x=>[x.path,x.allowed_blob_sha]));
 if(complete?.schema!=='ikant-complete-cognition-source-transitions/1'||complete?.status!=='SOURCE_SCOPED_PENDING_FINAL_SHA_NATIVE'||complete?.source_base_sha!=='7523774dac35d007602c4cd0a7d692b4df76bb21'||complete?.external_release!=='BLOCKED_EXTERNAL'||complete?.files?.length!==4||complete?.historical_oracles?.length!==5)errors.push('COMPLETE_COGNITION_TRANSITION_SCHEMA');
 for(const row of [...(complete?.files??[]),...(complete?.historical_oracles??[])]){
  const known=expectedComplete.get(row.path);
  if(!known||completeFiles.has(row.path)||!row.reason||row.baseline_blob_sha!==orig.get(row.path)||row.previous_active_blob_sha!==known?.[0]||row.previous_active_blob_sha!==previousComplete.get(row.path)||row.allowed_blob_sha!==known?.[1]||!existsSync(join(ROOT,row.path))||gitBlob(readFileSync(join(ROOT,row.path)))!==resolveTriangle(row.path,row.allowed_blob_sha))errors.push('COMPLETE_COGNITION_SOURCE_DRIFT:'+row.path);
  completeFiles.set(row.path,row);
 }
 for(const p of expectedComplete.keys())if(!completeFiles.has(p))errors.push('COMPLETE_COGNITION_TRANSITION_MISSING:'+p);
 const resolveComplete=(path,previous)=>resolveTriangle(path,completeFiles.get(path)?.previous_active_blob_sha===previous?completeFiles.get(path).allowed_blob_sha:previous);

 const knowledge=c?.dialogue_knowledge_source_transitions;
 const expectedKnowledge=new Map([["src/core.mjs",["1c3608e3a38a64411867b0c1c47c10aad9f0747f","5ed6d0980a51de1bb9d75228f2e892b18f571cd3"]],["src/cognitive-backlog.mjs",["1f128cefb5c5f5d6f686622809d3764e3fe16ed9","e1714c70b645a728d57c147f95f19587117c0544"]],["contracts/decision-control-admission.json",["1910f905e24d7c5a3124a6ae72e524a7ef9ad7af","df29cc5b683692fc5d29bad994aadd4f3b81f236"]],["scripts/decision-control-contract-check.mjs",["bf57645dade8a4f29d03fc7271d014d9c3275660","ba332711c22ccee211f748aeed23304cdcfb86c1"]],["test/decision-control-contract.test.mjs",["f38c6ff8417683692865efe8ac86ebaf5392900b","8fbb732a47c3e863d101b78dd0b91e542f016fae"]],["contracts/functional-access.json",["d24cf62c5328eddd6aa64ad04dcee2d5a1ae9bb2","cf47c46140acd1e8383e67baa873487f40bf9b94"]],["contracts/surface-unification.json",["90bb9d2b188ba3a64bb3cb1ca9c2fa2001f72c6f","3ac24c812b69081f66bcebb5aa6d2fb24129013b"]]]);
 const knowledgeFiles=new Map();
 const priorKnowledge=new Map([...(c?.dialogue_composition_source_transitions?.files??[]),...(c?.dialogue_composition_source_transitions?.historical_oracles??[])].map(x=>[x.path,x.allowed_blob_sha]));
 if(knowledge?.schema!=='ikant-dialogue-knowledge-source-transitions/1'||knowledge?.status!=='SOURCE_SCOPED_PENDING_FINAL_SHA_NATIVE'||knowledge?.source_base_sha!=='a1de0c22ef591d4710f3684240ddef902046ba39'||knowledge?.external_release!=='BLOCKED_EXTERNAL'||knowledge?.files?.length!==2||knowledge?.historical_oracles?.length!==5)errors.push('KNOWLEDGE_TRANSITION_SCHEMA');
 for(const row of [...(knowledge?.files??[]),...(knowledge?.historical_oracles??[])]){
  const known=expectedKnowledge.get(row.path);
  if(!known||knowledgeFiles.has(row.path)||!row.reason||row.baseline_blob_sha!==orig.get(row.path)||row.previous_active_blob_sha!==known?.[0]||(priorKnowledge.has(row.path)&&row.previous_active_blob_sha!==priorKnowledge.get(row.path))||row.allowed_blob_sha!==known?.[1]||!existsSync(join(ROOT,row.path))||gitBlob(readFileSync(join(ROOT,row.path)))!==resolveComplete(row.path,row.allowed_blob_sha))errors.push('KNOWLEDGE_SOURCE_DRIFT:'+row.path);
  knowledgeFiles.set(row.path,row);
 }
 for(const p of expectedKnowledge.keys())if(!knowledgeFiles.has(p))errors.push('KNOWLEDGE_TRANSITION_MISSING:'+p);

 // Historical epochs remain pinned; only this exact successor can become current.
 const roadmap=c?.roadmap_alignment_source_transitions;
 const expectedRoadmap=new Map([["contracts/canonical-roadmap.json",["bbce50909ed953fc418805b1d55dcf310f793239","4a8f5eaadbd49f91d8dd05fd2c691b5f6b9f9416"]],["scripts/canonical-roadmap-check.mjs",["8ec0d68b457b98d3ea038cf2e2374cc16cc0bc69","10d288131bd24ffb2ac2ecb91a331bc4a9b40eac"]],["docs/ROADMAP.md",["8f17f3af56f8f35b71b710d8d23eb7c6f4cd8ecc","866d1006fb32132371f3ffdcb68f47e6f3c0a8ca"]],["scripts/roadmap-continuation.mjs",["18129e4c316a897ae6d4e52dc123f1b88401e554","7df9ef83b58a203d53f0b32dc71fa4f1a979154b"]],["test/v5-prompt-mutant-sensitivity.test.mjs",["429405a8feb3c5dfa02898e74b2b6f72e817a95a","a1a690304bf00515bc3b5a131723b6857033a080"]],["scripts/readme-reticular-mutants.py",["e2161fcf5c7cb0330e4e36978dd5fa34816610b5","40126d9b1228c339e733bdb3436bed179d1fcf09"]],["project/PROMPT.md",["a63485ed4032afac26b927ab86b1af94b5e09ef3","8ef8b0e1a5f6d419128cc7581667de9dbe0f855c"]]]);
 const roadmapFiles=new Map();
 if(roadmap?.schema!=='ikant-roadmap-alignment-source-transitions/1'||roadmap?.status!=='SOURCE_SCOPED_PENDING_FINAL_SHA_NATIVE'||roadmap?.source_base_sha!=='19a2247f5cc8094068661d17484806c7e415b6fb'||roadmap?.external_release!=='BLOCKED_EXTERNAL'||roadmap?.files?.length!==expectedRoadmap.size)errors.push('ROADMAP_TRANSITION_SCHEMA');
 const previousRoadmap=new Map([...(c?.semantic_generalization_source_transitions?.files??[]),...(c?.functional_access_source_transitions?.files??[]),...(c?.dialogue_composition_source_transitions?.files??[])].map(x=>[x.path,x.allowed_blob_sha]));
 for(const row of roadmap?.files??[]){
  const known=expectedRoadmap.get(row.path);
  if(!known||roadmapFiles.has(row.path)||!row.reason||row.baseline_blob_sha!==orig.get(row.path)||row.previous_active_blob_sha!==known?.[0]||row.previous_active_blob_sha!==(previousRoadmap.get(row.path)??orig.get(row.path))||row.allowed_blob_sha!==known?.[1]||!existsSync(join(ROOT,row.path))||gitBlob(readFileSync(join(ROOT,row.path)))!==resolveRecurrent(row.path,row.allowed_blob_sha))errors.push('ROADMAP_SOURCE_DRIFT:'+row.path);
  roadmapFiles.set(row.path,row);
 }
 for(const path of expectedRoadmap.keys())if(!roadmapFiles.has(path))errors.push('ROADMAP_TRANSITION_MISSING:'+path);

 for(const item of amendment?.files??[]){
  if(!item||declared.has(item.path)||!pr58AmendmentPaths.includes(item.path))
   errors.push('PR58_UNAUTHORIZED_EXCEPTION');
  declared.set(item.path,item);
  if(orig.get(item.path)!==item.baseline_blob_sha)
   errors.push('PR58_HISTORICAL_BASELINE_DRIFT:'+item.path);
  if(!/^[a-f0-9]{40}$/.test(item.allowed_blob_sha??'')||
     item.allowed_blob_sha===item.baseline_blob_sha||!item.reason)
   errors.push('PR58_UNJUSTIFIED_AMENDMENT:'+item.path);
  if(!existsSync(join(ROOT,item.path))||
     gitBlob(readFileSync(join(ROOT,item.path)))!==resolveDocumentation(item.path,item.allowed_blob_sha))
   errors.push('PR58_CURRENT_BLOB_DRIFT:'+item.path);
 }
 for(const path of pr58AmendmentPaths)if(!declared.has(path))
  errors.push('PR58_MISSING_EXPLICIT_EXCEPTION:'+path);
 // A later operator-reported deployment is evidence about the hosting claim,
 // not consent to mutate historic PR44/45/46 Git blobs or to promote MCP.
 const staging=c?.operator_reported_render_staging_amendments;
 if(staging?.schema!=='ikant-operator-staging-source-amendments/1'||
    staging?.status!=='SOURCE_OPERATOR_REPORTED_LIVE_NOT_ATTESTED'||
    staging?.endpoint!=='https://ikant-edu-mcp-staging.onrender.com/'||
    staging?.external_gate!=='BLOCKED_EXTERNAL'||
    !Array.isArray(staging?.files)||staging.files.length!==stagingDisclosurePaths.length)
   errors.push('STAGING_AMENDMENT_SCHEMA_OR_FALSE_APPROVAL');
 const stageSeen=new Set();
 for(const item of staging?.files??[]){
  if(!item||stageSeen.has(item.path)||!stagingDisclosurePaths.includes(item.path))
   errors.push('STAGING_UNAUTHORIZED_EXCEPTION');
  stageSeen.add(item.path);
  if(orig.get(item.path)!==item.baseline_blob_sha)
   errors.push('STAGING_HISTORICAL_BASELINE_DRIFT:'+item.path);
  if(!/^[a-f0-9]{40}$/.test(item.allowed_blob_sha??'')||
     item.allowed_blob_sha===item.baseline_blob_sha||!item.reason)
   errors.push('STAGING_UNJUSTIFIED_AMENDMENT:'+item.path);
  if(!existsSync(join(ROOT,item.path))||
     gitBlob(readFileSync(join(ROOT,item.path)))!==resolveEngineering(item.path,item.allowed_blob_sha))
   errors.push('STAGING_CURRENT_BLOB_DRIFT:'+item.path);
 }
 for(const path of stagingDisclosurePaths)if(!stageSeen.has(path))
  errors.push('STAGING_MISSING_EXPLICIT_EXCEPTION:'+path);
 // A research-only addition to the original core must be an exact old/new
 // Git blob witness, never a generic exception for any core change.
 const lens=c?.scientific_self_lens_amendments;
 if(lens?.schema!=='ikant-scoped-cognitive-research-source-amendments/1'||
    lens?.status!=='LAB_READ_ONLY_NO_DECISION_PROMOTION'||
    lens?.base!=='981ce1197fdf14c1536d7c942ebb55f06b61f8aa'||
    lens?.independent_benefit!=='BLOCKED_EXTERNAL'||
    !Array.isArray(lens.files)||lens.files.length!==2)
    errors.push('SELFLENS_AMENDMENT_SCHEMA');
 // Keep the historical PR65 pins immutable; a later independently bounded
 // response-policy slice must present its own exact predecessor and target.
 const adoption=c?.dialogue_composition_source_transitions;
 const expectedAdoption=new Map([["src/core.mjs",["04d1fff12be80eee85cc309a26a3c37bc77fbf58","1c3608e3a38a64411867b0c1c47c10aad9f0747f"]],["src/session-chat.mjs",["7b15817ce1a43bb93a6e7d5a2ad1b97d782ffdf9","ba3167cc5d8d72c05d99104c698c647bfaa245f7"]],["project/PROMPT.md",["114c1e738f737638d579e623c43ae8f8c96085c9","a63485ed4032afac26b927ab86b1af94b5e09ef3"]],["project/INSTALL_SESSION_CHAT.md",["0f87d28e0ce78a02a2e1d26d4f28c630c0b2662f","e1bb9e42455bb02d6973d1e3f0684ce5e0067ec2"]],["src/cognitive-backlog.mjs",["5363a55928a0d58b9f12531c81c582300fd9aa6c","1f128cefb5c5f5d6f686622809d3764e3fe16ed9"]],["src/server.mjs",["8380f71f4c4fe6adcd43680d5ec564b333d274f6","b67952c8187915b9ca746ac566cd14f25273b4dc"]]]);
 const expectedAdoptionOracles=new Map([["contracts/functional-access.json",["c4c9f2e763e08186a4d8441f9e3e7b1c247ca8f0","d24cf62c5328eddd6aa64ad04dcee2d5a1ae9bb2"]],["contracts/surface-unification.json",["313c6806c2cc310067a8e0cf33aae2b8437b776b","90bb9d2b188ba3a64bb3cb1ca9c2fa2001f72c6f"]],["test/central-self-handoff-coherence.test.mjs",["82b6a9b82bb205b5b1bd5169e21fdd1d3e2c2bf2","4655aa497d28bd1368fcb1a8a23bc1a90670c88a"]],["scripts/decision-control-contract-check.mjs",["7bc8a347a91fd3ae44318e35e91dbdcf5424e2b5","bf57645dade8a4f29d03fc7271d014d9c3275660"]],["contracts/decision-control-admission.json",["f8d697b4b526bdb5e13333240d99e8f4b7d372d9","1910f905e24d7c5a3124a6ae72e524a7ef9ad7af"]],["test/compositional-epistemic.test.mjs",["6b355f420f5023a2834f33094f11cf75178c6df5","ca42f86fac40673b9d1227a2c0cd44d25fad1622"]]]);
 const adoptFiles=new Map(),adoptOracles=new Map();
 if(adoption?.schema!=='ikant-dialogue-composition-source-transitions/1'||adoption?.status!=='SOURCE_SCOPED_PENDING_FINAL_SHA_NATIVE'||adoption?.source_base_sha!=='16cdf7e21b32972fab172f96560a983e16d544b9'||adoption?.external_release!=='BLOCKED_EXTERNAL'||adoption?.files?.length!==expectedAdoption.size||adoption?.historical_oracles?.length!==expectedAdoptionOracles.size)errors.push('ADOPTION_TRANSITION_SCHEMA');
 for(const [items,expected,map] of [[adoption?.files??[],expectedAdoption,adoptFiles],[adoption?.historical_oracles??[],expectedAdoptionOracles,adoptOracles]]){
  for(const entry of items){
   const known=expected.get(entry.path);
   if(!known||map.has(entry.path)||!entry.reason||entry.previous_active_blob_sha!==known?.[0]||entry.allowed_blob_sha!==known?.[1]||!existsSync(join(ROOT,entry.path))||gitBlob(readFileSync(join(ROOT,entry.path)))!==resolveComplete(entry.path,knowledgeFiles.get(entry.path)?.allowed_blob_sha??roadmapFiles.get(entry.path)?.allowed_blob_sha??entry.allowed_blob_sha))errors.push('ADOPTION_SOURCE_DRIFT:'+entry.path);
   if(map===adoptFiles&&orig.get(entry.path)!==entry.baseline_blob_sha)errors.push('ADOPTION_BASELINE_DRIFT:'+entry.path);
   map.set(entry.path,entry);
  }
  for(const path of expected.keys())if(!map.has(path))errors.push('ADOPTION_MISSING:'+path);
 }
 const access=c?.functional_access_source_transitions;
 const expectedAccess=new Map([["src/session-chat.mjs",["13db8265786d4bb2bf5c3f7df2f2c1fd799e2815","7b15817ce1a43bb93a6e7d5a2ad1b97d782ffdf9"]],["src/server.mjs",["6b2d56fa49d1dbc54c1eb51550f01bcc2dd261c9","8380f71f4c4fe6adcd43680d5ec564b333d274f6"]],["project/PROMPT.md",["b6c8a6ac0a841422dbb5b6f7e3d9082260c505d2","114c1e738f737638d579e623c43ae8f8c96085c9"]],["project/INSTALL_SESSION_CHAT.md",["2505a444786919d69913c77698216a0b046b0e93","0f87d28e0ce78a02a2e1d26d4f28c630c0b2662f"]],["test/falsify.mjs",["fa948f44698fa71931c006df413fdf4070e77c74","d7725b72124ab85408fdc6f9e22e15b5eebc9f4c"]],["contracts/canonical-roadmap.json",["0b87dfc57d5eecf40cf041b3ff5a82bad22457d7","bbce50909ed953fc418805b1d55dcf310f793239"]],["scripts/canonical-roadmap-check.mjs",["6771d1140a48a95af8376494a266bab61d98f56d","8ec0d68b457b98d3ea038cf2e2374cc16cc0bc69"]],["docs/ROADMAP.md",["4834acb4a660ade147a560b75e5e5ca6f07edc6d","8f17f3af56f8f35b71b710d8d23eb7c6f4cd8ecc"]]]);
 const expectedAccessOracles=new Map([["test/central-self-handoff-coherence.test.mjs",["fbd7e00185e7b72f8c2ab3c067e9e0e2d4bdf53f","82b6a9b82bb205b5b1bd5169e21fdd1d3e2c2bf2"]],["test/surface-unification.test.mjs",["a7336de0f3b20919a0c184d53eb3f625146e223b","62665daf20eca17e2148b1e9fd352645e3d12744"]],["contracts/surface-unification.json",["eebfa7853296814f8b23d59639eedb8ca8f6f4c0","313c6806c2cc310067a8e0cf33aae2b8437b776b"]]]);
 const accessFiles=new Map();
 if(access?.schema!=='ikant-functional-access-source-transitions/1'||access?.status!=='SOURCE_SCOPED_PENDING_FINAL_SHA_NATIVE'||access?.source_base_sha!=='b14c1f8ec87eb8ace5af3ff57638dfc881c5d7c7'||access?.external_release!=='BLOCKED_EXTERNAL'||!Array.isArray(access?.files)||access.files.length!==expectedAccess.size||!Array.isArray(access?.historical_oracles)||access.historical_oracles.length!==expectedAccessOracles.size)
   errors.push('ACCESS_TRANSITION_SCHEMA');
 const previousAccess=new Map([...(c?.transaction_recovery_source_transitions?.files??[]),...(c?.memory_ranking_source_transitions?.files??[]),...(c?.product_delivery_source_transitions?.files??[]),...(c?.surface_unification_source_transitions?.files??[])].map(x=>[x.path,x.allowed_blob_sha]));
 for(const entry of access?.files??[]){
  const known=expectedAccess.get(entry.path);
  if(!known||accessFiles.has(entry.path)||!entry.reason)errors.push('ACCESS_UNAUTHORIZED_TRANSITION');
  accessFiles.set(entry.path,entry);
  if(orig.get(entry.path)!==entry.baseline_blob_sha||entry.previous_active_blob_sha!==known?.[0]||previousAccess.get(entry.path)!==entry.previous_active_blob_sha)errors.push('ACCESS_OLD_BLOB_DRIFT:'+entry.path);
  if(entry.allowed_blob_sha!==known?.[1]||!existsSync(join(ROOT,entry.path))||gitBlob(readFileSync(join(ROOT,entry.path)))!==resolveComplete(entry.path,knowledgeFiles.get(entry.path)?.allowed_blob_sha??roadmapFiles.get(entry.path)?.allowed_blob_sha??adoptFiles.get(entry.path)?.allowed_blob_sha??entry.allowed_blob_sha))errors.push('ACCESS_NEW_BLOB_DRIFT:'+entry.path);
 }
 for(const path of expectedAccess.keys())if(!accessFiles.has(path))errors.push('ACCESS_MISSING_TRANSITION:'+path);
 const oracleSeen=new Set();
 for(const entry of access?.historical_oracles??[]){
  const known=expectedAccessOracles.get(entry.path);
  if(!known||oracleSeen.has(entry.path)||!entry.reason||entry.previous_active_blob_sha!==known?.[0]||entry.allowed_blob_sha!==known?.[1]||!existsSync(join(ROOT,entry.path))||gitBlob(readFileSync(join(ROOT,entry.path)))!==resolveComplete(entry.path,knowledgeFiles.get(entry.path)?.allowed_blob_sha??adoptOracles.get(entry.path)?.allowed_blob_sha??entry.allowed_blob_sha))errors.push('ACCESS_ORACLE_DRIFT:'+entry.path);
  oracleSeen.add(entry.path);
 }
 for(const path of expectedAccessOracles.keys())if(!oracleSeen.has(path))errors.push('ACCESS_ORACLE_MISSING:'+path);
 const surface=c?.surface_unification_source_transitions;
 const expectedSurface=new Map([["src/server.mjs",["b0e59d906471579330ada79aa0e1d1e4d859d804","6b2d56fa49d1dbc54c1eb51550f01bcc2dd261c9"]],["project/PROMPT.md",["480cc305d1949a15f1ea150f88b5c1eff8c5f1d4","b6c8a6ac0a841422dbb5b6f7e3d9082260c505d2"]],["project/INSTALL_SESSION_CHAT.md",["a36242af4e57c11c491c7c073c5f9c46f458343d","2505a444786919d69913c77698216a0b046b0e93"]]]);
 const surfaceFiles=new Map();
 if(surface?.schema!=='ikant-surface-unification-source-transitions/1'||surface?.status!=='SOURCE_SCOPED_PENDING_FINAL_SHA_NATIVE'||surface?.source_base_sha!=='7adc3dc26f9fd9ac5a4df334593e78dbb7f83bea'||surface?.external_release!=='BLOCKED_EXTERNAL'||!Array.isArray(surface?.files)||surface.files.length!==expectedSurface.size)
   errors.push('SURFACE_TRANSITION_SCHEMA');
 const previousSurface=new Map([...(c?.production_admission_source_transition?.files??[]).filter(x=>x.scope==='HISTORICAL_COMPATIBILITY_CONSUMER'),...(c?.structured_voice_source_transitions?.files??[])].map(x=>[x.path,x.allowed_blob_sha]));
 for(const entry of surface?.files??[]){
  const known=expectedSurface.get(entry.path);
  if(!known||surfaceFiles.has(entry.path)||!entry.reason)errors.push('SURFACE_UNAUTHORIZED_TRANSITION');
  surfaceFiles.set(entry.path,entry);
  if(orig.get(entry.path)!==entry.baseline_blob_sha||entry.previous_active_blob_sha!==known?.[0]||(previousSurface.get(entry.path)??orig.get(entry.path))!==entry.previous_active_blob_sha)errors.push('SURFACE_OLD_BLOB_DRIFT:'+entry.path);
  if(entry.allowed_blob_sha!==known?.[1]||!existsSync(join(ROOT,entry.path))||gitBlob(readFileSync(join(ROOT,entry.path)))!==resolveComplete(entry.path,knowledgeFiles.get(entry.path)?.allowed_blob_sha??roadmapFiles.get(entry.path)?.allowed_blob_sha??adoptFiles.get(entry.path)?.allowed_blob_sha??accessFiles.get(entry.path)?.allowed_blob_sha??entry.allowed_blob_sha))errors.push('SURFACE_NEW_BLOB_DRIFT:'+entry.path);
 }
 for(const path of expectedSurface.keys())if(!surfaceFiles.has(path))errors.push('SURFACE_MISSING_TRANSITION:'+path);
 const delivery=c?.product_delivery_source_transitions;
 const expectedDelivery=new Map([
  ['.github/workflows/k1-provenance.yml',['1dbd68c40811f4346b22ff6e71270326cdd3376a','95fe3f9592bbc3de62f0aca232f80f7b103b70e6']],
  ['.github/workflows/session-handoff.yml',['7a6e4a2ca35969b41899c06f46c99a21fa73fa8c','35e05cdd69b59bdb9af85e170d6eb4ac669dc88c']],
  ['contracts/canonical-roadmap.json',['5b8709bddd113421674c6600afc518d12249f963','0b87dfc57d5eecf40cf041b3ff5a82bad22457d7']],
  ['scripts/canonical-roadmap-check.mjs',['72e4483a04665cbbad267f7999a8a9ee272c65d1','6771d1140a48a95af8376494a266bab61d98f56d']],
  ['docs/ROADMAP.md',['9a456b577a442d2d8b3952cc2c345dc790c0ea27','4834acb4a660ade147a560b75e5e5ca6f07edc6d']]
 ]);
 if(delivery?.schema!=='ikant-product-delivery-source-transitions/1'||delivery?.status!=='SOURCE_SCOPED_PENDING_FINAL_SHA_NATIVE'||
    delivery?.source_base_sha!=='244dc14f5ea73d1b8d686fa303a5246eb521eb72'||delivery?.external_release!=='BLOCKED_EXTERNAL'||!Array.isArray(delivery?.files)||delivery.files.length!==expectedDelivery.size)
   errors.push('DELIVERY_TRANSITION_SCHEMA');
 const deliveryFiles=new Map();
 for(const entry of delivery?.files??[]){
  const known=expectedDelivery.get(entry.path);
  if(!known||deliveryFiles.has(entry.path)||!entry.reason)errors.push('DELIVERY_UNAUTHORIZED_TRANSITION');
  deliveryFiles.set(entry.path,entry);
  if(orig.get(entry.path)!==entry.baseline_blob_sha||entry.previous_active_blob_sha!==known?.[0]||entry.baseline_blob_sha!==known?.[0])
    errors.push('DELIVERY_OLD_BLOB_DRIFT:'+entry.path);
  if(entry.allowed_blob_sha!==known?.[1]||!existsSync(join(ROOT,entry.path))||gitBlob(readFileSync(join(ROOT,entry.path)))!==resolveComplete(entry.path,knowledgeFiles.get(entry.path)?.allowed_blob_sha??roadmapFiles.get(entry.path)?.allowed_blob_sha??adoptFiles.get(entry.path)?.allowed_blob_sha??accessFiles.get(entry.path)?.allowed_blob_sha??entry.allowed_blob_sha))
    errors.push('DELIVERY_NEW_BLOB_DRIFT:'+entry.path);
 }
 for(const path of expectedDelivery.keys())if(!deliveryFiles.has(path))errors.push('DELIVERY_MISSING_TRANSITION:'+path);
 const qualification=c?.cognitive_qualification_source_transitions;
 const expectedQualification=new Map([
  ['src/core.mjs',['d86d2904d7da349c0b6a9452daf8ca9b99c9c7c2','2e7488fc2ed9305e9fdd530139961a09ed382423']],
  ['src/cognitive-backlog.mjs',['e4521b41c9f9994444b235bbd522dfcd29947d66','8925e76ac63bbd654ce9790eacec2d7c6db65354']],
  ['test/w2-bounded-fallback.test.mjs',['6c2d21b7b2c338a86725a35d23c07bfe0d00f83b','9c915c2f323ae21df2f9594b779b26d2729c3e76']]
 ]);
 if(qualification?.schema!=='ikant-cognitive-qualification-source-transitions/1'||qualification?.status!=='SOURCE_SCOPED_PENDING_FINAL_SHA_NATIVE'||
    qualification?.source_base_sha!=='48fc7f79efa8b85c1b827ec08aa358d9bc2a09a8'||qualification?.external_release!=='BLOCKED_EXTERNAL'||!Array.isArray(qualification?.files)||qualification.files.length!==expectedQualification.size)
   errors.push('QUALIFICATION_TRANSITION_SCHEMA');
 const previousQualification=new Map([...(c?.structured_voice_source_transitions?.files??[]),...(c?.semantic_generalization_source_transitions?.files??[])].map(x=>[x.path,x.allowed_blob_sha]));
 const ranking=c?.memory_ranking_source_transitions;
 const expectedRanking=new Map([
  ['src/core.mjs',['2e7488fc2ed9305e9fdd530139961a09ed382423','04d1fff12be80eee85cc309a26a3c37bc77fbf58']],
  ['src/cognitive-backlog.mjs',['8925e76ac63bbd654ce9790eacec2d7c6db65354','5decae443dbcd280f50981db3e6c359c7b65f046']],
  ['test/falsify.mjs',['cd92a07e910d1bcb71dfbbbd5491d6c1d964baeb','fa948f44698fa71931c006df413fdf4070e77c74']]
 ]);
 const composition=c?.proposition_composition_source_transitions;
 const expectedComposition=new Map([
  ['src/faculties.mjs',['56959b534abd7cfa434afa184df2aafae62465d2','bec837f37a702cab9d3764337defbc48fdd5776c']],
  ['src/cognitive-backlog.mjs',['5decae443dbcd280f50981db3e6c359c7b65f046','5363a55928a0d58b9f12531c81c582300fd9aa6c']]
 ]);
 const compositionFiles=new Map();
 if(composition?.schema!=='ikant-proposition-composition-source-transitions/1'||composition?.status!=='SOURCE_SCOPED_PENDING_FINAL_SHA_NATIVE'||
    composition?.source_base_sha!=='a54353c19c338aa7d0b78b08abc7380f084eeeb5'||composition?.external_release!=='BLOCKED_EXTERNAL'||!Array.isArray(composition?.files)||composition.files.length!==expectedComposition.size)
   errors.push('COMPOSITION_TRANSITION_SCHEMA');
 const previousComposition=new Map([...(c?.semantic_generalization_source_transitions?.files??[]),...(qualification?.files??[]),...(ranking?.files??[])].map(x=>[x.path,x.allowed_blob_sha]));
 for(const entry of composition?.files??[]){
  const known=expectedComposition.get(entry.path);
  if(!known||compositionFiles.has(entry.path)||!entry.reason)errors.push('COMPOSITION_UNAUTHORIZED_TRANSITION');
  compositionFiles.set(entry.path,entry);
  if(orig.get(entry.path)!==entry.baseline_blob_sha||entry.previous_active_blob_sha!==known?.[0]||
     previousComposition.get(entry.path)!==entry.previous_active_blob_sha)errors.push('COMPOSITION_OLD_BLOB_DRIFT:'+entry.path);
  if(entry.allowed_blob_sha!==known?.[1]||!existsSync(join(ROOT,entry.path))||gitBlob(readFileSync(join(ROOT,entry.path)))!==resolveComplete(entry.path,knowledgeFiles.get(entry.path)?.allowed_blob_sha??roadmapFiles.get(entry.path)?.allowed_blob_sha??adoptFiles.get(entry.path)?.allowed_blob_sha??entry.allowed_blob_sha))
    errors.push('COMPOSITION_NEW_BLOB_DRIFT:'+entry.path);
 }
 for(const path of expectedComposition.keys())if(!compositionFiles.has(path))errors.push('COMPOSITION_MISSING_TRANSITION:'+path);
 const rankFiles=new Map();
 if(ranking?.schema!=='ikant-memory-ranking-source-transitions/1'||ranking?.status!=='SOURCE_SCOPED_PENDING_FINAL_SHA_NATIVE'||
    ranking?.source_base_sha!=='a74471585bfd1448d412c1b94845279ccdbe0300'||ranking?.external_release!=='BLOCKED_EXTERNAL'||!Array.isArray(ranking?.files)||ranking.files.length!==expectedRanking.size)
   errors.push('RANKING_TRANSITION_SCHEMA');
 const previousRanking=new Map([...(c?.semantic_generalization_source_transitions?.files??[]),...(qualification?.files??[])].map(x=>[x.path,x.allowed_blob_sha]));
 for(const entry of ranking?.files??[]){
  const known=expectedRanking.get(entry.path);
  if(!known||rankFiles.has(entry.path)||!entry.reason)errors.push('RANKING_UNAUTHORIZED_TRANSITION');
  rankFiles.set(entry.path,entry);
  if(orig.get(entry.path)!==entry.baseline_blob_sha||entry.previous_active_blob_sha!==known?.[0]||
     previousRanking.get(entry.path)!==entry.previous_active_blob_sha)errors.push('RANKING_OLD_BLOB_DRIFT:'+entry.path);
  if(entry.allowed_blob_sha!==known?.[1]||!existsSync(join(ROOT,entry.path))||gitBlob(readFileSync(join(ROOT,entry.path)))!==resolveComplete(entry.path,knowledgeFiles.get(entry.path)?.allowed_blob_sha??roadmapFiles.get(entry.path)?.allowed_blob_sha??adoptFiles.get(entry.path)?.allowed_blob_sha??accessFiles.get(entry.path)?.allowed_blob_sha??surfaceFiles.get(entry.path)?.allowed_blob_sha??compositionFiles.get(entry.path)?.allowed_blob_sha??entry.allowed_blob_sha))
    errors.push('RANKING_NEW_BLOB_DRIFT:'+entry.path);
 }
 for(const path of expectedRanking.keys())if(!rankFiles.has(path))errors.push('RANKING_MISSING_TRANSITION:'+path);
 const qualificationFiles=new Map();
 for(const entry of qualification?.files??[]){
  const known=expectedQualification.get(entry.path);
  if(!known||qualificationFiles.has(entry.path)||!entry.reason)errors.push('QUALIFICATION_UNAUTHORIZED_TRANSITION');
  qualificationFiles.set(entry.path,entry);
  if(orig.get(entry.path)!==entry.baseline_blob_sha||entry.previous_active_blob_sha!==known?.[0]||
     previousQualification.get(entry.path)!==entry.previous_active_blob_sha)
    errors.push('QUALIFICATION_OLD_BLOB_DRIFT:'+entry.path);
  if(entry.allowed_blob_sha!==known?.[1]||!existsSync(join(ROOT,entry.path))||gitBlob(readFileSync(join(ROOT,entry.path)))!==resolveComplete(entry.path,knowledgeFiles.get(entry.path)?.allowed_blob_sha??roadmapFiles.get(entry.path)?.allowed_blob_sha??adoptFiles.get(entry.path)?.allowed_blob_sha??accessFiles.get(entry.path)?.allowed_blob_sha??surfaceFiles.get(entry.path)?.allowed_blob_sha??compositionFiles.get(entry.path)?.allowed_blob_sha??rankFiles.get(entry.path)?.allowed_blob_sha??entry.allowed_blob_sha))
    errors.push('QUALIFICATION_NEW_BLOB_DRIFT:'+entry.path);
 }
 for(const path of expectedQualification.keys())if(!qualificationFiles.has(path))errors.push('QUALIFICATION_MISSING_TRANSITION:'+path);
 const semantic=c?.semantic_generalization_source_transitions;
 const expectedSemantic=new Map([
  ['src/core.mjs',['089318554f65f537feadf69d186a2de148f5431b','d86d2904d7da349c0b6a9452daf8ca9b99c9c7c2']],
  ['src/faculties.mjs',['053ae91ff40a344292fa84f72ff174b7ccf40da6','56959b534abd7cfa434afa184df2aafae62465d2']],
  ['src/cognitive-backlog.mjs',['9531d743bcc52f740e087c708bbb4e29d4c0bad3','e4521b41c9f9994444b235bbd522dfcd29947d66']],
  ['scripts/v5-review-30-historical.mjs',['bb35dde3e9db7ddbd816425320ffc3e9d8c74748','64578a6679d9ffe03998db2e6a364c79103d32e7']],
  ['test/v5-review-30.test.mjs',['44d2c9a73c65b3ed7151e296f4cb0708c7382aaf','7ce1939419f91eea483d41f919eb6f6e84f854be']],
  ['test/falsify.mjs',['6f8c045a419e2e08626cb6eb0b1a26236b88d143','cd92a07e910d1bcb71dfbbbd5491d6c1d964baeb']],
  ['test/v5-prompt-mutant-sensitivity.test.mjs',['7e6ecf7e897cdf07485a7d6ff79e1538bc5eb867','429405a8feb3c5dfa02898e74b2b6f72e817a95a']],
  ['scripts/k2-cognitive-consumer-mutants.mjs',['ce382430b845ae9b65fce20b5d39e7db0b8fcad3','2faef2c9507c4a89e68ba13f99b2a100aeed15f6']]
 ]);
 if(semantic?.schema!=='ikant-semantic-generalization-source-transitions/1'||semantic?.status!=='SOURCE_SCOPED_PENDING_FINAL_SHA_NATIVE'||
    semantic?.source_base_sha!=='4c0ff5061da2d734be3dde8fde38f24a9defb218'||semantic?.external_release!=='BLOCKED_EXTERNAL'||!Array.isArray(semantic?.files)||semantic.files.length!==expectedSemantic.size)
   errors.push('SEMANTIC_TRANSITION_SCHEMA');
 const previousSemantic=new Map([...(c?.pr58_verified_document_amendments?.files??[]),...(c?.operator_reported_render_staging_amendments?.files??[]),
   ...(c?.scientific_self_lens_amendments?.files??[]),...(c?.production_admission_source_transition?.files??[]).filter(x=>x.scope==='HISTORICAL_COMPATIBILITY_CONSUMER'),
   ...(c?.language_session_source_transitions?.files??[]),...(c?.transaction_recovery_source_transitions?.files??[]),...(c?.structured_voice_source_transitions?.files??[])
 ].map(x=>[x.path,x.allowed_blob_sha]));
 const semanticFiles=new Map();
 for(const entry of semantic?.files??[]){
  const known=expectedSemantic.get(entry.path);
  if(!known||semanticFiles.has(entry.path)||!entry.reason)errors.push('SEMANTIC_UNAUTHORIZED_TRANSITION');
  semanticFiles.set(entry.path,entry);
  if(orig.get(entry.path)!==entry.baseline_blob_sha||entry.previous_active_blob_sha!==known?.[0]||
     (previousSemantic.get(entry.path)??orig.get(entry.path))!==entry.previous_active_blob_sha)
    errors.push('SEMANTIC_OLD_BLOB_DRIFT:'+entry.path);
  if(entry.allowed_blob_sha!==known?.[1]||!existsSync(join(ROOT,entry.path))||gitBlob(readFileSync(join(ROOT,entry.path)))!==resolveComplete(entry.path,knowledgeFiles.get(entry.path)?.allowed_blob_sha??roadmapFiles.get(entry.path)?.allowed_blob_sha??adoptFiles.get(entry.path)?.allowed_blob_sha??accessFiles.get(entry.path)?.allowed_blob_sha??surfaceFiles.get(entry.path)?.allowed_blob_sha??compositionFiles.get(entry.path)?.allowed_blob_sha??rankFiles.get(entry.path)?.allowed_blob_sha??qualificationFiles.get(entry.path)?.allowed_blob_sha??entry.allowed_blob_sha))
    errors.push('SEMANTIC_NEW_BLOB_DRIFT:'+entry.path);
 }
 for(const path of expectedSemantic.keys())if(!semanticFiles.has(path))errors.push('SEMANTIC_MISSING_TRANSITION:'+path);
 const voice=c?.structured_voice_source_transitions;
 const expectedVoice=new Map([
  ['project/ONESHELL_PRESENTATION.md',['ef56b9099340031e412a060e0d0c13bd7a0caeef','899c6eb97b92eff0db3cef7ed37afb349ed790e7']],
  ['project/PROMPT.md',['e8eca144afaf5caa578713564c7fa89ee35f8d91','480cc305d1949a15f1ea150f88b5c1eff8c5f1d4']],
  ['scripts/oneshell-language-mutants.mjs',['ec0e31ef7311ddac544a4fdba863cff7f1371ac7','f56ed0a02d97cdeb8ce669f877d299f66f4319b6']],
  ['src/cognitive-backlog.mjs',['c67a0e91686c79aac69387ea05276702fa0b4767','9531d743bcc52f740e087c708bbb4e29d4c0bad3']],
  ['src/core.mjs',['bb7846584458a68327f6354d9ae76e16c0ba6da1','089318554f65f537feadf69d186a2de148f5431b']],
  ['src/openai-responses.mjs',['7124600263271197d625427a563a492ffde41ec8','8a794e1e14b68125db1de45f4ed149d107d8a321']],
  ['test/oneshell-voice-audience.test.mjs',['139b18049c16dc650d196e502719b50b15cd3e66','89edc3a4a0dcafe21edef44240dd8ddeef0e07b2']],
  ['test/w2-bounded-fallback.test.mjs',['82553fd247c3b97ed1d16ead9d27cd111fd553ec','6c2d21b7b2c338a86725a35d23c07bfe0d00f83b']],
  ['test/w2-provider-boundary.test.mjs',['a62f323e44d33fcc26d1a83d4b0a6e4d6d5de021','a2a487725203e40f28fa54bd5d320417f04a402b']],
  ['test/e2e.test.mjs',['5fe13a1baf5b3f4341de0387d3e22fb3b4c2516a','b585e9d7a10e63e43e8e91469d85b3c4cbc8803a']]
 ]);
 if(voice?.schema!=='ikant-structured-voice-source-transitions/1'||
    voice?.status!=='SOURCE_SCOPED_PENDING_FINAL_SHA_NATIVE'||
    voice?.source_base_sha!=='2010805720f9b9432b2ad46f9e3e7944e1f0a078'||voice?.external_release!=='BLOCKED_EXTERNAL'||
    !Array.isArray(voice?.files)||voice.files.length!==expectedVoice.size)
   errors.push('VOICE_TRANSITION_SCHEMA');
 const previousVoice=new Map([...(c?.pr58_verified_document_amendments?.files??[]),
   ...(c?.operator_reported_render_staging_amendments?.files??[]),
   ...(c?.scientific_self_lens_amendments?.files??[]),
   ...(c?.production_admission_source_transition?.files??[]).filter(x=>x.scope==='HISTORICAL_COMPATIBILITY_CONSUMER'),
   ...(c?.language_session_source_transitions?.files??[]),...(c?.transaction_recovery_source_transitions?.files??[])
 ].map(x=>[x.path,x.allowed_blob_sha]));
 const voiceFiles=new Map();
 for(const entry of voice?.files??[]){
  const known=expectedVoice.get(entry.path);
  if(!known||voiceFiles.has(entry.path)||!entry.reason)errors.push('VOICE_UNAUTHORIZED_TRANSITION');
  voiceFiles.set(entry.path,entry);
  if(orig.get(entry.path)!==entry.baseline_blob_sha||entry.previous_active_blob_sha!==known?.[0]||
     (previousVoice.get(entry.path)??orig.get(entry.path))!==entry.previous_active_blob_sha)
    errors.push('VOICE_OLD_BLOB_DRIFT:'+entry.path);
  if(entry.allowed_blob_sha!==known?.[1]||!existsSync(join(ROOT,entry.path))||
     gitBlob(readFileSync(join(ROOT,entry.path)))!==resolveComplete(entry.path,knowledgeFiles.get(entry.path)?.allowed_blob_sha??roadmapFiles.get(entry.path)?.allowed_blob_sha??adoptFiles.get(entry.path)?.allowed_blob_sha??accessFiles.get(entry.path)?.allowed_blob_sha??surfaceFiles.get(entry.path)?.allowed_blob_sha??compositionFiles.get(entry.path)?.allowed_blob_sha??rankFiles.get(entry.path)?.allowed_blob_sha??qualificationFiles.get(entry.path)?.allowed_blob_sha??semanticFiles.get(entry.path)?.allowed_blob_sha??entry.allowed_blob_sha))
    errors.push('VOICE_NEW_BLOB_DRIFT:'+entry.path);
 }
 for(const path of expectedVoice.keys())if(!voiceFiles.has(path))errors.push('VOICE_MISSING_TRANSITION:'+path);
 const recovery=c?.transaction_recovery_source_transitions;
 const expectedRecovery=new Map([
  ['src/store.mjs',['ca9e82ce85bfe7f451c803bc6a63620d09c2b524','8f9a2c573f83de1a21935a9b54ac57626e2dcadd']],
  ['src/session-chat.mjs',['8ba4afa47d23ed44810ddb5ed16c3f4206b2485f','13db8265786d4bb2bf5c3f7df2f2c1fd799e2815']],
  ['src/cognitive-backlog.mjs',['dd36841c9e19474c1a9f478f8542598365de1732','c67a0e91686c79aac69387ea05276702fa0b4767']],
  ['test/falsify.mjs',['ba152cfb47afd191791b8c441aacb821b6f38892','6f8c045a419e2e08626cb6eb0b1a26236b88d143']]
 ]);
 if(recovery?.schema!=='ikant-transaction-recovery-source-transitions/1'||
    recovery?.status!=='SOURCE_SCOPED_PENDING_FINAL_SHA_NATIVE'||
    recovery?.source_base_sha!=='2e2073e423cbb4db4fa0ea49eca68c7bf8c3ebb6'||recovery?.external_release!=='BLOCKED_EXTERNAL'||
    !Array.isArray(recovery?.files)||recovery.files.length!==expectedRecovery.size)
   errors.push('RECOVERY_TRANSITION_SCHEMA');
 const recoveryFiles=new Map();
 for(const entry of recovery?.files??[]){
  const known=expectedRecovery.get(entry.path);
  if(!known||recoveryFiles.has(entry.path)||!entry.reason)errors.push('RECOVERY_UNAUTHORIZED_TRANSITION');
  recoveryFiles.set(entry.path,entry);
  const predecessor=c?.language_session_source_transitions?.files?.find(x=>x.path===entry.path)?.allowed_blob_sha??orig.get(entry.path);
  if(orig.get(entry.path)!==entry.baseline_blob_sha||entry.previous_active_blob_sha!==known?.[0]||
     predecessor!==entry.previous_active_blob_sha)errors.push('RECOVERY_OLD_BLOB_DRIFT:'+entry.path);
  if(entry.allowed_blob_sha!==known?.[1]||!existsSync(join(ROOT,entry.path))||
     gitBlob(readFileSync(join(ROOT,entry.path)))!==resolveComplete(entry.path,knowledgeFiles.get(entry.path)?.allowed_blob_sha??roadmapFiles.get(entry.path)?.allowed_blob_sha??adoptFiles.get(entry.path)?.allowed_blob_sha??accessFiles.get(entry.path)?.allowed_blob_sha??surfaceFiles.get(entry.path)?.allowed_blob_sha??compositionFiles.get(entry.path)?.allowed_blob_sha??rankFiles.get(entry.path)?.allowed_blob_sha??qualificationFiles.get(entry.path)?.allowed_blob_sha??semanticFiles.get(entry.path)?.allowed_blob_sha??voiceFiles.get(entry.path)?.allowed_blob_sha??entry.allowed_blob_sha))
    errors.push('RECOVERY_NEW_BLOB_DRIFT:'+entry.path);
 }
 for(const path of expectedRecovery.keys())if(!recoveryFiles.has(path))errors.push('RECOVERY_MISSING_TRANSITION:'+path);
 const latest=c?.language_session_source_transitions;
 const expectedNext=new Map([
  ['src/core.mjs',['199a30f5ee54368c49d9fefba3be9181f6458124','bb7846584458a68327f6354d9ae76e16c0ba6da1']],
  ['src/cognitive-backlog.mjs',['70bcd92a0114ddf8ab2f8b3ded8714fa442f8d3b','dd36841c9e19474c1a9f478f8542598365de1732']],
  ['src/session-chat.mjs',['12f239be120081d45cd9b2a20b583538c1473b88','8ba4afa47d23ed44810ddb5ed16c3f4206b2485f']],
  ['src/openai-responses.mjs',['8b6b580f760c5fbb39cb13cb71802a6b48416c12','7124600263271197d625427a563a492ffde41ec8']],
  ['test/falsify.mjs',['d0e18097f44044bfe6bc89b20b75548eab8965d0','ba152cfb47afd191791b8c441aacb821b6f38892']],
  ['test/v6-contract.test.mjs',['958d582879d3c565f1b5f0d9cbc5ed36a719fa20','a54cc56b57f7a919b0f2f51cafe3663c5bd78c6f']],
  ['test/v6-provider.test.mjs',['e7067809b9ee46b2de83bfd1b441d3d2f9bdd726','a6b128260edc1561ee6a8db45553b6429dce78e2']]
 ]);
 if(latest?.schema!=='ikant-language-session-source-transitions/1'||
   latest?.status!=='SOURCE_SCOPED_PENDING_FINAL_SHA_NATIVE'||
   latest?.external_release!=='BLOCKED_EXTERNAL'||
   latest?.source_base_sha!=='4f81199e40f3dd727e1c204ece6f44cc648e33a4'||
   !Array.isArray(latest?.files)||latest.files.length!==expectedNext.size)
   errors.push('LANGUAGE_TRANSITION_SCHEMA');
 const latestFiles=new Map();
 for(const entry of latest?.files??[]){
  if(!expectedNext.has(entry.path)||latestFiles.has(entry.path)||!entry.reason)
   errors.push('LANGUAGE_UNAUTHORIZED_TRANSITION');
  latestFiles.set(entry.path,entry);
  const known=expectedNext.get(entry.path);
  if(orig.get(entry.path)!==entry.baseline_blob_sha||entry.previous_active_blob_sha!==known?.[0])
   errors.push('LANGUAGE_OLD_BLOB_DRIFT:'+entry.path);
  if(entry.allowed_blob_sha!==known?.[1]||!existsSync(join(ROOT,entry.path))||
     gitBlob(readFileSync(join(ROOT,entry.path)))!==resolveComplete(entry.path,knowledgeFiles.get(entry.path)?.allowed_blob_sha??roadmapFiles.get(entry.path)?.allowed_blob_sha??adoptFiles.get(entry.path)?.allowed_blob_sha??accessFiles.get(entry.path)?.allowed_blob_sha??surfaceFiles.get(entry.path)?.allowed_blob_sha??compositionFiles.get(entry.path)?.allowed_blob_sha??rankFiles.get(entry.path)?.allowed_blob_sha??qualificationFiles.get(entry.path)?.allowed_blob_sha??semanticFiles.get(entry.path)?.allowed_blob_sha??voiceFiles.get(entry.path)?.allowed_blob_sha??recoveryFiles.get(entry.path)?.allowed_blob_sha??entry.allowed_blob_sha))
   errors.push('LANGUAGE_NEW_BLOB_DRIFT:'+entry.path);
 }
 for(const path of expectedNext.keys())if(!latestFiles.has(path))
  errors.push('LANGUAGE_MISSING_TRANSITION:'+path);
 const row=lens?.files?.[0];
 if(row?.path!=='src/core.mjs'||!row.reason)
    errors.push('SELFLENS_UNAUTHORIZED_OWNER');
 if(row?.baseline_blob_sha!==orig.get('src/core.mjs'))
    errors.push('SELFLENS_BASELINE_DRIFT');
 if(!/^[a-f0-9]{40}$/.test(row?.allowed_blob_sha??'')||
    row?.allowed_blob_sha===row?.baseline_blob_sha)
    errors.push('SELFLENS_BAD_ALLOWED_BLOB');
 if(!existsSync(join(ROOT,'src/core.mjs'))||
    row?.allowed_blob_sha!==latestFiles.get('src/core.mjs')?.previous_active_blob_sha)
    errors.push('SELFLENS_CORE_BLOB_DRIFT');
 const backlog=lens?.files?.find(x=>x.path==='src/cognitive-backlog.mjs');
 if(!backlog||backlog===row||!backlog.reason)errors.push('SELFLENS_V3_CONSUMER_MISSING');
 if(backlog?.baseline_blob_sha!==orig.get('src/cognitive-backlog.mjs'))
    errors.push('SELFLENS_V3_BASELINE_DRIFT');
 if(!/^[a-f0-9]{40}$/.test(backlog?.allowed_blob_sha??'')||
    backlog?.allowed_blob_sha===backlog?.baseline_blob_sha)
    errors.push('SELFLENS_V3_BAD_ALLOWED_BLOB');
 if(!existsSync(join(ROOT,'src/cognitive-backlog.mjs'))||
    backlog?.allowed_blob_sha!==latestFiles.get('src/cognitive-backlog.mjs')?.previous_active_blob_sha)
    errors.push('SELFLENS_V3_CONSUMER_BLOB_DRIFT');


 return [...new Set(errors)];
}
const historicalLanguageBlob=(c,path)=>c.deductive_class_source_transitions?.files.find(x=>x.path===path)?.allowed_blob_sha??c.method_effect_source_transitions?.files.find(x=>x.path===path)?.allowed_blob_sha??c.unified_governance_source_transitions?.files.find(x=>x.path===path)?.allowed_blob_sha??c.experimental_self_source_transitions?.files.find(x=>x.path===path)?.allowed_blob_sha??c.attributable_experience_source_transitions?.files.find(x=>x.path===path)?.allowed_blob_sha??c.constitutional_integrity_source_transitions?.files.find(x=>x.path===path)?.allowed_blob_sha??c.oneshell_composition_source_transitions?.files.find(x=>x.path===path)?.allowed_blob_sha??c.qualified_cognitive_value_source_transitions?.files.find(x=>x.path===path)?.allowed_blob_sha??c.oneshell_host_first_source_transitions?.files.find(x=>x.path===path)?.allowed_blob_sha??c.oneshell_recovery_source_transitions?.files.find(x=>x.path===path)?.allowed_blob_sha??c.durable_export_source_transitions?.files.find(x=>x.path===path)?.allowed_blob_sha??c.oneshell_continuity_source_transitions?.files.find(x=>x.path===path)?.allowed_blob_sha??c.oneshell_exact_handoff_source_transitions?.files.find(x=>x.path===path)?.allowed_blob_sha??c.progressive_bootstrap_source_transitions?.files.find(x=>x.path===path)?.allowed_blob_sha??c.diary_single_consent_source_transitions?.files.find(x=>x.path===path)?.allowed_blob_sha??c.host_experience_source_transitions?.files.find(x=>x.path===path)?.allowed_blob_sha??c.startup_readiness_source_transitions?.files.find(x=>x.path===path)?.allowed_blob_sha??c.unified_experience_source_transitions?.files.find(x=>x.path===path)?.allowed_blob_sha??c.bootstrap_presentation_source_transitions?.files.find(x=>x.path===path)?.allowed_blob_sha??c.runtime_consolidation_source_transitions?.files.find(x=>x.path===path)?.allowed_blob_sha??c.verified_handoff_source_transitions?.files.find(x=>x.path===path)?.allowed_blob_sha??c.roadmap_projection_source_transitions?.files.find(x=>x.path===path)?.allowed_blob_sha??c.semantic_audit_source_transitions?.files.find(x=>x.path===path)?.allowed_blob_sha??c.integrated_activation_source_transitions?.files.find(x=>x.path===path)?.allowed_blob_sha??c.settlement_source_transitions?.files.find(x=>x.path===path)?.allowed_blob_sha??c.economy_source_transitions?.files.find(x=>x.path===path)?.allowed_blob_sha??c.interdomain_qualification_source_transitions?.files.find(x=>x.path===path)?.allowed_blob_sha??c.documentation_navigation_source_transitions.files.find(x=>x.path===path)?.allowed_blob_sha??c.documentation_governance_source_transitions.files.find(x=>x.path===path)?.allowed_blob_sha??c.adaptive_reassessment_source_transitions.files.find(x=>x.path===path)?.allowed_blob_sha??c.adaptive_convergence_source_transitions.files.find(x=>x.path===path)?.allowed_blob_sha??c.adaptive_contextual_source_transitions.files.find(x=>x.path===path)?.allowed_blob_sha??c.adaptive_recurrence_source_transitions.files.find(x=>x.path===path)?.allowed_blob_sha??c.foundation_qualification_source_transitions.files.find(x=>x.path===path)?.allowed_blob_sha??c.roadmap_convergence_source_transitions.files.find(x=>x.path===path)?.allowed_blob_sha??c.cognitive_utility_source_transitions.files.find(x=>x.path===path)?.allowed_blob_sha??c.counterfactual_revision_source_transitions.files.find(x=>x.path===path)?.allowed_blob_sha??c.recurrent_reflection_source_transitions.files.find(x=>x.path===path)?.allowed_blob_sha??
 c.knowledge_triangle_source_transitions.files.find(x=>x.path===path)?.allowed_blob_sha??
 [...c.complete_cognition_source_transitions.files,...c.complete_cognition_source_transitions.historical_oracles].find(x=>x.path===path)?.allowed_blob_sha??
 [...c.dialogue_knowledge_source_transitions.files,...c.dialogue_knowledge_source_transitions.historical_oracles].find(x=>x.path===path)?.allowed_blob_sha??
 c.roadmap_alignment_source_transitions.files.find(x=>x.path===path)?.allowed_blob_sha??
 c.dialogue_composition_source_transitions.files.find(x=>x.path===path)?.allowed_blob_sha??
 c.functional_access_source_transitions.files.find(x=>x.path===path)?.allowed_blob_sha??
 c.surface_unification_source_transitions.files.find(x=>x.path===path)?.allowed_blob_sha??
 c.proposition_composition_source_transitions.files.find(x=>x.path===path)?.allowed_blob_sha??
 c.memory_ranking_source_transitions.files.find(x=>x.path===path)?.allowed_blob_sha??
 c.product_delivery_source_transitions.files.find(x=>x.path===path)?.allowed_blob_sha??
 c.cognitive_qualification_source_transitions.files.find(x=>x.path===path)?.allowed_blob_sha??
 c.semantic_generalization_source_transitions.files.find(x=>x.path===path)?.allowed_blob_sha??
 c.structured_voice_source_transitions.files.find(x=>x.path===path)?.allowed_blob_sha??
 c.transaction_recovery_source_transitions.files.find(x=>x.path===path)?.allowed_blob_sha??
 c.language_session_source_transitions.files.find(x=>x.path===path)?.allowed_blob_sha;
const activeLanguageBlob=(c,path)=>resolveEngineering(path,historicalLanguageBlob(c,path));
const rows=()=>new Map(load().objects.map(r=>[r[0],r]));
const code=(path)=>load().decision_codes[rows().get(path)?.[2]]?.decision;

test('SIMPLIFY 01 every 315 baseline file has a unique disposition, never global approval',()=>{
 assert.deepEqual(validate(load()),[]);
 assert.equal(load().objects.filter(x=>x[3]===0).length>0,true);
});
test('CENTRAL-SELF historical consumer source transitions preserve six exact before/after blobs',()=>{
 const x=load().production_admission_source_transition;
 assert.equal(x.production_canary,'BLOCKED_EXTERNAL');
 const successors=x.files.filter(r=>r.scope==='HISTORICAL_COMPATIBILITY_CONSUMER');
 assert.equal(successors.length,6);
 const distinct=new Set(successors.map(r=>r.path));assert.equal(distinct.size,6);
 assert.deepEqual(distinct,new Set([
  'project/INSTALL_SESSION_CHAT.md','project/PROMPT.md',
  'src/session-bootstrap.mjs','test/session-handoff.test.mjs',
  'scripts/k2-cognitive-consumer-mutants.mjs',
  'scripts/k2-handoff-contract-check.mjs'
 ]));
 const falsifier=successors.find(r=>r.path==='scripts/k2-cognitive-consumer-mutants.mjs');
 assert.equal(falsifier.baseline_blob_sha,'70df2e10fa94e2a6b538a38023a9b33c72ef9b33');
 assert.equal(falsifier.allowed_blob_sha,'ce382430b845ae9b65fce20b5d39e7db0b8fcad3');
 assert.match(falsifier.reason,/K24 02.*15\/15/);
 const guidance=successors.find(r=>r.path==='scripts/k2-handoff-contract-check.mjs');
 assert.equal(guidance.baseline_blob_sha,'d45143d551f8c4e79829e70b9199e6d0f5f059c7');
 assert.equal(guidance.allowed_blob_sha,'9dc8bafd41bb876fb7e5d48004ca629f1878d86b');
 assert.match(guidance.reason,/15.*22/);
 assert.notEqual(gitBlob(readFileSync(join(ROOT,falsifier.path))),'0'.repeat(40),'FORGED_FALSIFIER_BLOB_SURVIVED');
 for(const row of successors){
  const baseline=rows().get(row.path)?.[1];
  assert.equal(row.baseline_blob_sha,baseline);
  assert.equal(gitBlob(readFileSync(join(ROOT,row.path))),activeLanguageBlob(load(),row.path)??row.allowed_blob_sha);
  assert.notEqual(row.allowed_blob_sha,row.baseline_blob_sha);
 }
 const invalid=structuredClone(x);invalid.production_canary='APPROVED';
 assert.notEqual(invalid.production_canary,'BLOCKED_EXTERNAL');
});
// Historical declaration order and last-wins projection are shared; the
// underlying epoch-specific validators and independent behavioral oracles stay separate.
const HISTORICAL_DECLARATION_EPOCHS=Object.freeze([
 'pr58_verified_document_amendments',
 'operator_reported_render_staging_amendments',
 'scientific_self_lens_amendments',
 'production_admission_source_transition',
 'language_session_source_transitions',
 'transaction_recovery_source_transitions',
 'structured_voice_source_transitions',
 'semantic_generalization_source_transitions',
 'cognitive_qualification_source_transitions',
 'product_delivery_source_transitions',
 'memory_ranking_source_transitions',
 'proposition_composition_source_transitions',
 'surface_unification_source_transitions',
 'functional_access_source_transitions',
 'dialogue_composition_source_transitions',
 'roadmap_alignment_source_transitions',
 'dialogue_knowledge_source_transitions',
 'complete_cognition_source_transitions',
 'knowledge_triangle_source_transitions',
 'recurrent_reflection_source_transitions',
 'counterfactual_revision_source_transitions',
 'cognitive_utility_source_transitions',
 'roadmap_convergence_source_transitions',
 'foundation_qualification_source_transitions',
 'adaptive_recurrence_source_transitions',
 'adaptive_contextual_source_transitions',
 'adaptive_convergence_source_transitions',
 'adaptive_reassessment_source_transitions',
 'documentation_governance_source_transitions',
 'documentation_navigation_source_transitions',
 'interdomain_qualification_source_transitions',
 'economy_source_transitions',
 'settlement_source_transitions',
 'integrated_activation_source_transitions',
 'semantic_audit_source_transitions',
 'roadmap_projection_source_transitions',
 'verified_handoff_source_transitions',
 'runtime_consolidation_source_transitions',
 'bootstrap_presentation_source_transitions',
 'unified_experience_source_transitions',
 'startup_readiness_source_transitions',
 'host_experience_source_transitions',
 'diary_single_consent_source_transitions',
 'progressive_bootstrap_source_transitions',
 'oneshell_exact_handoff_source_transitions',
 'oneshell_continuity_source_transitions',
 'durable_export_source_transitions',
 'oneshell_recovery_source_transitions',
 'oneshell_host_first_source_transitions',
 'qualified_cognitive_value_source_transitions',
 'oneshell_composition_source_transitions',
 'constitutional_integrity_source_transitions',
 'attributable_experience_source_transitions',
 'experimental_self_source_transitions',
 'unified_governance_source_transitions',
 'method_effect_source_transitions',
 'deductive_class_source_transitions',
]);
function historicalDeclarations(manifest,includeEarly=true){
 const epochs=includeEarly?HISTORICAL_DECLARATION_EPOCHS:HISTORICAL_DECLARATION_EPOCHS.slice(2);
 const rows=epochs.flatMap(key=>key==='production_admission_source_transition'
  ?manifest[key].files.filter(row=>row.scope==='HISTORICAL_COMPATIBILITY_CONSUMER')
  :manifest[key].files);
 return new Map(rows.map(row=>[row.path,row]));
}

test('SIMPLIFY 02 physical source check: every unmodified object retains its original Git blob',()=>{
 const exceptions=[];
 const declared=historicalDeclarations(load());
 for(const [path,sha] of load().objects){
  if(allowedChanged.has(path))continue;
  if(declared.has(path)){
   const row=declared.get(path),target=join(ROOT,path);
   assert.equal(sha,row.baseline_blob_sha,'PR58_OLD_SOURCE_SHA_DRIFT:'+path);
   assert.ok(existsSync(target),'PR58_CHANGED_DOCUMENT_MISSING:'+path);
   assert.equal(gitBlob(readFileSync(target)),resolveEngineering(path,row.allowed_blob_sha),'PR58_DECLARED_BYTES_DRIFT:'+path);
   continue;
  }
  if(CLIENT_RELOCATIONS.has(path)){
   assert.equal(engineeringRows.get(path)?.before?.sha,sha,'CLIENT_ORIGINAL_PIN:'+path);
   assert.equal(engineeringRows.get(path)?.after,null);
   const destination=CLIENT_RELOCATIONS.get(path);
   assert.equal(gitBlob(readFileSync(join(ROOT,destination))),resolveEngineeringPin(load(),destination,sha));
   continue;
  }
  if(RESEARCH_RELOCATIONS.has(path)){
   assert.equal(engineeringRows.get(path)?.before?.sha,sha,'RESEARCH_ORIGINAL_PIN:'+path);
   assert.equal(engineeringRows.get(path)?.after,null);assert.ok(existsSync(join(ROOT,archivedResearchPath(path))));
   continue; // exact transformed bytes verified by verifyEngineering(), not skipped
  }
  const target=join(ROOT,path);
  assert.ok(existsSync(target),'UNEXPECTED_DELETION:'+path);
  const actual=gitBlob(readFileSync(target));
  if(actual!==resolveEngineering(path,sha))exceptions.push(path);
 }
 assert.deepEqual(exceptions,[],'UNDECLARED_ORIGINAL_BLOB_DRIFT');
});
test('SIMPLIFY 02B actual temporary file mutations refute unauthorized bytes, neutral restoration survives',()=>{
 const temp=mkdtempSync(join(tmpdir(),'ikant-pr58-doc-mutation-'));
 try{
  for(const item of historicalDeclarations(load()).values()){
   const original=readFileSync(join(ROOT,item.path)),target=join(temp,'source.bin');
   writeFileSync(target,original);
   assert.equal(gitBlob(readFileSync(target)),resolveEngineering(item.path,item.allowed_blob_sha),'DOCUMENT_SOURCE_NOT_PINNED:'+item.path);
   writeFileSync(target,Buffer.concat([original,Buffer.from('UNAUTHORIZED_CHANGE')]));
   assert.notEqual(gitBlob(readFileSync(target)),resolveEngineering(item.path,item.allowed_blob_sha),'SURVIVING_PHYSICAL_MUTATION:'+item.path);
   writeFileSync(target,original);
   assert.equal(gitBlob(readFileSync(target)),resolveEngineering(item.path,item.allowed_blob_sha),'NEUTRAL_RESTORATION_FAILED:'+item.path);
  }
 }finally{rmSync(temp,{recursive:true,force:true});}
 const forged=structuredClone(load());
 forged.pr58_verified_document_amendments.files[0].allowed_blob_sha='0'.repeat(40);
 assert.ok(validate(forged).some(x=>x.startsWith('PR58_CURRENT_BLOB_DRIFT')),'FORGED_SHA_SURVIVED');
 const removed=structuredClone(load());
 removed.pr58_verified_document_amendments.files.pop();
 assert.ok(validate(removed).includes('PR58_AMENDMENT_SCHEMA'),'MISSING_AMENDMENT_SURVIVED');
 const injected=structuredClone(load());
 injected.pr58_verified_document_amendments.files[0].path='src/core.mjs';
 assert.ok(validate(injected).includes('PR58_UNAUTHORIZED_EXCEPTION'),'UNAUTHORIZED_OWNER_SURVIVED');
});

test('SIMPLIFY 02C operator-reported staging owner files have exact immutable evidence and negative counterexamples',()=>{
 const original=load();
 assert.equal(original.operator_reported_render_staging_amendments.files.length,3);
 const falsePass=structuredClone(original);
 falsePass.operator_reported_render_staging_amendments.status='LIVE_MCP_CONNECTED';
 assert.ok(validate(falsePass).includes('STAGING_AMENDMENT_SCHEMA_OR_FALSE_APPROVAL'),'FALSE_LIVE_ATTESTATION_SURVIVED');
 const forged=structuredClone(original);
 forged.operator_reported_render_staging_amendments.files[0].allowed_blob_sha='0'.repeat(40);
 assert.ok(validate(forged).some(x=>x.startsWith('STAGING_CURRENT_BLOB_DRIFT')),'FORGED_STAGING_SHA_SURVIVED');
 const unauthorized=structuredClone(original);
 unauthorized.operator_reported_render_staging_amendments.files[0].path='src/core.mjs';
 assert.ok(validate(unauthorized).includes('STAGING_UNAUTHORIZED_EXCEPTION'),'UNAUTHORIZED_SOURCE_PROMOTION_SURVIVED');
 const removed=structuredClone(original);
 removed.operator_reported_render_staging_amendments.files.pop();
 assert.ok(validate(removed).includes('STAGING_AMENDMENT_SCHEMA_OR_FALSE_APPROVAL'),'MISSING_STAGING_OWNER_SURVIVED');
});

test('SIMPLIFY 02D pure core science amendment preserves immutable old/new SHA and falsifies fake authority',()=>{
 const original=load();
 const row=original.scientific_self_lens_amendments.files[0];
 const v3=original.scientific_self_lens_amendments.files[1];
 assert.equal(v3.path,'src/cognitive-backlog.mjs');
 assert.equal(v3.baseline_blob_sha,'59f28900a594336979bb104b1faad8d34230c9da');
 assert.equal(gitBlob(readFileSync(join(ROOT,v3.path))),activeLanguageBlob(original,v3.path));
 assert.equal(row.previous_allowed_blob_sha,'8cb21c176d4e8d2c349b0b9b5ccf5a9196167faa');
 assert.equal(v3.previous_allowed_blob_sha,'8b0e3d54159865bf8e1899c6f3a64305c625c083');
 assert.equal(original.production_admission_source_transition.production_canary,'BLOCKED_EXTERNAL');
 assert.ok(readFileSync(join(ROOT,v3.path),'utf8').includes("'src/core.mjs':'"+activeLanguageBlob(original,'src/core.mjs')+"'"),'CURRENT_V3_CORE_SOURCE_PIN_NOT_REPAIRED');
 assert.equal(row.path,'src/core.mjs');
 assert.equal(row.baseline_blob_sha,'5d9c39fc64a8e68df87a972f8c1b698bc98043d3');
 assert.equal(gitBlob(readFileSync(join(ROOT,row.path))),activeLanguageBlob(original,row.path));
 const forged=structuredClone(original);
 forged.scientific_self_lens_amendments.files[0].allowed_blob_sha='0'.repeat(40);
 assert.ok(validate(forged).includes('SELFLENS_CORE_BLOB_DRIFT'),'FORGED_CORE_OID_SURVIVED');
 const wrongConsumer=structuredClone(original);
 wrongConsumer.scientific_self_lens_amendments.files[1].allowed_blob_sha='0'.repeat(40);
 assert.ok(validate(wrongConsumer).includes('SELFLENS_V3_CONSUMER_BLOB_DRIFT'),'FORGED_V3_CONSUMER_SURVIVED');
 const authority=structuredClone(original);
 authority.scientific_self_lens_amendments.status='ACCEPTED_DECISION_GATE';
 assert.ok(validate(authority).includes('SELFLENS_AMENDMENT_SCHEMA'),'PROMOTED_CORE_AUTHORITY_SURVIVED');
 const owner=structuredClone(original);
 owner.scientific_self_lens_amendments.files[0].path='src/store.mjs';
 assert.ok(validate(owner).includes('SELFLENS_UNAUTHORIZED_OWNER'),'SECOND_WRITER_OWNER_SURVIVED');
 const external=structuredClone(original);
 external.scientific_self_lens_amendments.independent_benefit='PASS_GLOBAL';
 assert.ok(validate(external).includes('SELFLENS_AMENDMENT_SCHEMA'),'FALSE_GLOBAL_BENEFIT_SURVIVED');
});

test('Recent source transitions are exact, reversible and cannot promote release',()=>{
 const original=load();
 const items=original.language_session_source_transitions.files;
 assert.equal(items.length,7);
 for(const row of items){
  assert.match(row.previous_active_blob_sha,/^[a-f0-9]{40}$/);
  assert.notEqual(row.previous_active_blob_sha,row.allowed_blob_sha);
  assert.equal(gitBlob(readFileSync(join(ROOT,row.path))),activeLanguageBlob(original,row.path));
 }
 const fake=structuredClone(original);
 fake.language_session_source_transitions.files[0].allowed_blob_sha='0'.repeat(40);
 assert.ok(validate(fake).some(x=>x.startsWith('LANGUAGE_NEW_BLOB_DRIFT')));
 const missing=structuredClone(original);
 missing.language_session_source_transitions.files.pop();
 assert.ok(validate(missing).includes('LANGUAGE_TRANSITION_SCHEMA'));
 const forgedTest=structuredClone(original);
 forgedTest.language_session_source_transitions.files.find(x=>x.path==='test/falsify.mjs').allowed_blob_sha='0'.repeat(40);
 assert.ok(validate(forgedTest).includes('LANGUAGE_NEW_BLOB_DRIFT:test/falsify.mjs'));
 const unknownOwner=structuredClone(original);
 unknownOwner.language_session_source_transitions.files.at(-1).path='src/store.mjs';
 assert.ok(validate(unknownOwner).includes('LANGUAGE_UNAUTHORIZED_TRANSITION'));
 const approval=structuredClone(original);
 approval.language_session_source_transitions.external_release='AUTHORIZED';
 assert.ok(validate(approval).includes('LANGUAGE_TRANSITION_SCHEMA'));
});

test('Transaction recovery source successors preserve historical language evidence and reject forged authority',()=>{
 const original=load();
 assert.deepEqual(validate(original),[]);
 const forged=structuredClone(original);forged.transaction_recovery_source_transitions.files[0].allowed_blob_sha='0'.repeat(40);
 assert.ok(validate(forged).includes('RECOVERY_NEW_BLOB_DRIFT:src/store.mjs'));
 const missing=structuredClone(original);missing.transaction_recovery_source_transitions.files.pop();
 assert.ok(validate(missing).includes('RECOVERY_TRANSITION_SCHEMA'));
 const bad=structuredClone(original);bad.transaction_recovery_source_transitions.files[1].previous_active_blob_sha='0'.repeat(40);
 assert.ok(validate(bad).includes('RECOVERY_OLD_BLOB_DRIFT:src/session-chat.mjs'));
 const authority=structuredClone(original);authority.transaction_recovery_source_transitions.external_release='AUTHORIZED';
 assert.ok(validate(authority).includes('RECOVERY_TRANSITION_SCHEMA'));
});
test('Structured voice successors preserve historical blobs and reject forged transitions',()=>{
 const original=load();
 assert.deepEqual(validate(original),[]);
 const forged=structuredClone(original);
 forged.structured_voice_source_transitions.files.find(x=>x.path==='src/core.mjs').allowed_blob_sha='0'.repeat(40);
 assert.ok(validate(forged).includes('VOICE_NEW_BLOB_DRIFT:src/core.mjs'));
 const missing=structuredClone(original);missing.structured_voice_source_transitions.files.pop();
 assert.ok(validate(missing).includes('VOICE_TRANSITION_SCHEMA'));
 const bad=structuredClone(original);bad.structured_voice_source_transitions.files.find(x=>x.path==='project/PROMPT.md').previous_active_blob_sha='0'.repeat(40);
 assert.ok(validate(bad).includes('VOICE_OLD_BLOB_DRIFT:project/PROMPT.md'));
 const authority=structuredClone(original);authority.structured_voice_source_transitions.external_release='AUTHORIZED';
 assert.ok(validate(authority).includes('VOICE_TRANSITION_SCHEMA'));
});
test('Semantic successors reject false lineage and authority',()=>{
 const original=load();assert.deepEqual(validate(original),[]);
 const forged=structuredClone(original);forged.semantic_generalization_source_transitions.files[0].allowed_blob_sha='0'.repeat(40);
 assert.ok(validate(forged).includes('SEMANTIC_NEW_BLOB_DRIFT:src/core.mjs'));
 const missing=structuredClone(original);missing.semantic_generalization_source_transitions.files.pop();assert.ok(validate(missing).includes('SEMANTIC_TRANSITION_SCHEMA'));
 const authority=structuredClone(original);authority.semantic_generalization_source_transitions.external_release='AUTHORIZED';assert.ok(validate(authority).includes('SEMANTIC_TRANSITION_SCHEMA'));
});
test('Qualification successors reject forged lineage and authority',()=>{
 const original=load();assert.deepEqual(validate(original),[]);
 const forged=structuredClone(original);forged.cognitive_qualification_source_transitions.files[0].allowed_blob_sha='0'.repeat(40);
 assert.ok(validate(forged).includes('QUALIFICATION_NEW_BLOB_DRIFT:src/core.mjs'));
 const missing=structuredClone(original);missing.cognitive_qualification_source_transitions.files.pop();assert.ok(validate(missing).includes('QUALIFICATION_TRANSITION_SCHEMA'));
 const authority=structuredClone(original);authority.cognitive_qualification_source_transitions.external_release='AUTHORIZED';assert.ok(validate(authority).includes('QUALIFICATION_TRANSITION_SCHEMA'));
});
test('Delivery successors reject forged provenance and release authority',()=>{
 const original=load();assert.deepEqual(validate(original),[]);
 const forged=structuredClone(original);forged.product_delivery_source_transitions.files[0].allowed_blob_sha='0'.repeat(40);
 assert.ok(validate(forged).includes('DELIVERY_NEW_BLOB_DRIFT:.github/workflows/k1-provenance.yml'));
 const missing=structuredClone(original);missing.product_delivery_source_transitions.files.pop();assert.ok(validate(missing).includes('DELIVERY_TRANSITION_SCHEMA'));
 const authority=structuredClone(original);authority.product_delivery_source_transitions.external_release='AUTHORIZED';assert.ok(validate(authority).includes('DELIVERY_TRANSITION_SCHEMA'));
});
test('SIMPLIFY 03 five archival documents preserve original Git evidence and compatibility URLs',()=>{
 const reg=read('docs/DOCUMENTATION_REGISTER.md');
 for(const name of archived){
  const source='docs/'+name,archive='archive/legacy/docs/'+name;
  assert.equal(code(source),'ARCHIVED_WITH_COMPATIBILITY_URL');
  let body=read(archive);
  if(name==='V4_CORA_CONVERGENCE.md'){
   assert.ok(body.includes('](../../../contracts/v4-convergence-dod.json)'));
   body=body.replace('](../../../contracts/v4-convergence-dod.json)','](../contracts/v4-convergence-dod.json)');
  }
  assert.equal(gitBlob(body),rows().get(source)[1],'ARCHIVE_LOST_ORIGINAL_BYTES:'+source);
  assert.ok(read(source).includes(`](../archive/legacy/docs/${name})`),'COMPATIBILITY_LINK_MISSING:'+source);
  assert.ok(read(source).includes(rows().get(source)[1]),'ORIGINAL_GIT_SHA_MISSING:'+source);
  assert.equal(reg.split(`[archive/legacy/docs/${name}]`).length,2,'ARCHIVE_REGISTER_DUPLICATED_OR_MISSING:'+name);
 }
 for(const path of ['docs/MCP_RELEASE_READINESS.md','docs/MCP_R10_RELEASE_GATE.md','docs/PR3_SESSION_CHAT_LOCAL_VISUAL.md']){
  assert.equal(code(path),'DEFER_ARCHIVE_ACTIVE_SCRIPT_OR_TEST');
  assert.equal(gitBlob(read(path)),rows().get(path)[1]);
 }
});
test('SIMPLIFY 04 source and test migrations use real business paths and preserve original test bytes',()=>{
 for(const [oldName,newName] of Object.entries(business)){
  const old='scripts/'+oldName,newPath='scripts/'+newName;
  assert.equal(code(old),'BUSINESS_CANONICAL_LEGACY_CLI');
  assert.equal(gitBlob(read(newPath)),rows().get(old)[1],'BUSINESS_IMPLEMENTATION_CHANGED:'+old);
  assert.ok(read(old).includes(`export * from './${newName}'`),'LEGACY_ESM_IMPORT_LOST:'+old);
 }
 for(const [old,newPath] of Object.entries(native)){
  assert.equal(code(old),'BUSINESS_RENAME_BYTE_IDENTICAL');
  assert.ok(!existsSync(join(ROOT,old)),'OLD_TEST_NOT_RENAMED:'+old);
  assert.equal(gitBlob(read(newPath)),rows().get(old)[1],'NATIVE_TEST_ORACLE_CHANGED:'+old);
 }
});
test('SIMPLIFY 05 business and legacy CLI output/exit are identical for all four independent domains',{timeout:30000},()=>{
 for(const [oldName,newName] of Object.entries(business)){
  const run=name=>spawnSync(process.execPath,[join(ROOT,'scripts',name)],{cwd:ROOT,encoding:'utf8',timeout:12000});
  const old=run(oldName),now=run(newName);
  assert.equal(old.error,undefined,'LEGACY_CLI_ERROR:'+oldName);
  assert.equal(now.error,undefined,'BUSINESS_CLI_ERROR:'+newName);
  assert.equal(now.status,old.status,'CLI_EXIT_MISMATCH:'+newName);
  assert.equal(now.stdout,old.stdout,'CLI_OUTPUT_MISMATCH:'+newName);
  assert.equal(now.stderr,old.stderr,'CLI_ERRORS_MISMATCH:'+newName);
 }
});
test('SIMPLIFY 06 workflow signer and cognitive product boundaries retain exact audited source transitions',()=>{
 const scientific=historicalDeclarations(load(),false);
 for(const [path,sha] of load().objects){
  if(path.startsWith('src/')||path==='ontology.json'||path.startsWith('.github/workflows/')&&path!=='.github/workflows/ci.yml'){
   if(scientific.has(path)){
     const x=scientific.get(path);
     assert.equal(sha,x.baseline_blob_sha,'RESEARCH_SOURCE_ORIGINAL_SHA_DRIFT:'+path);
     assert.equal(gitBlob(readFileSync(join(ROOT,path))),resolveEngineering(path,x.allowed_blob_sha),'RESEARCH_SOURCE_UNAUTHORIZED_BYTES:'+path);
   }else{
     assert.equal(gitBlob(readFileSync(join(ROOT,path))),resolveEngineering(path,sha),'CRITICAL_SOURCE_MODIFIED:'+path);
   }
  }
 }
 const workflow=read('.github/workflows/ci.yml');
 const older=['k2-lineage-check','k2-precommit-check','k2-cognitive-delta-check','k2-cognitive-consumer-check'];
 for(const x of older)assert.ok(!workflow.includes(`node scripts/${x}.mjs`),'STALE_CI_ENTRYPOINT:'+x);
 for(const x of Object.values(business))assert.ok(workflow.includes('scripts/'+x),'MISSING_BUSINESS_CI_CHECK:'+x);
 assert.ok(read('.github/workflows/k1-provenance.yml').includes('Build Integrity and Provenance'));
});
test('SIMPLIFY 07 current human entrypoints disclose Gold compatibility and hierarchy',()=>{
 const docs=read('docs/COGNITIVE_RESPONSIBILITIES.md'),readme=read('README.md');
 const register=read('docs/DOCUMENTATION_REGISTER.md');
 assert.ok(docs.includes('17 functional responsibilities'));
 for(const name of ['goldId','GOLD_IDS','ontology.json','not a recommended naming scheme'])assert.ok(docs.includes(name));
 assert.ok(readme.includes('docs/COGNITIVE_RESPONSIBILITIES.md'));
 for(const p of ['docs/COGNITIVE_RESPONSIBILITIES.md','docs/REPOSITORY_SIMPLIFICATION.md'])
  assert.equal(register.split('['+p+']').length,2,'DOC_REGISTRY_ENTRY_MISSING:'+p);
});
test('SIMPLIFY 08 negative: a missing, duplicated or unauthorized source row is rejected',()=>{
 const a=load();a.objects.pop();assert.ok(validate(a).includes('MISSING_OBJECT'));
 const b=load();b.objects[0]=[...b.objects[1]];assert.ok(validate(b).includes('DUPLICATE_OBJECT_PATH'));
 const c=load();c.objects[0][1]='a'.repeat(39);assert.ok(validate(c).includes('BAD_SOURCE_EVIDENCE'));
 const d=load();d.objects[0][2]='UNAUTHORIZED';assert.ok(validate(d).includes('UNKNOWN_DECISION_CODE'));
 const e=load();e.status='PASS_GLOBAL';assert.ok(validate(e).includes('CENSUS_FALSE_SCHEMA_OR_APPROVAL'));
});
test('SIMPLIFY 09 negative: the source cannot remove a required AND dependency',()=>{
 const a=load();a.global_and.pop();assert.ok(validate(a).includes('AND_DOD_LEAF_LOSS'));
 const b=load();b.no_global_acceptance_without=[];assert.ok(validate(b).includes('AND_DOD_LEAF_LOSS'));
});


test('SIMPLIFY 10 counted reduction of active historical dossiers is real, not a Git-file reduction',()=>{
 const original=[2723,2517,5766,5092,6990].reduce((a,b)=>a+b,0);
 const active=archived.reduce((n,name)=>n+Buffer.byteLength(read('docs/'+name)),0);
 const archiveBytes=archived.reduce((n,name)=>n+Buffer.byteLength(read('archive/legacy/docs/'+name)),0);
 assert.equal(original,23088);
 assert.ok(active<=3000,'ACTIVE_COMPATIBILITY_SURFACE_NOT_REDUCED');
 assert.ok(archiveBytes>=23000,'ARCHIVE_EVIDENCE_WAS_REMOVED');
 assert.ok(original-active>=20000,'HISTORICAL_NAVIGATION_NOT_SIMPLIFIED');
});

test('SIMPLIFY 11 exact CI and specialist docs use business source checks',()=>{
 const ci=read('.github/workflows/ci.yml');
 for(const name of Object.values(business))
  assert.ok(ci.includes('node scripts/'+name),'CI_BUSINESS_ENTRYPOINT_MISSING:'+name);
 assert.ok(read('docs/K2_PRECOMMIT_ASSURANCE.md').includes('scripts/forecast-commitment-check.mjs'));
 assert.ok(read('docs/K2_COGNITIVE_CONSUMER_ASSURANCE.md').includes('scripts/revision-impact-on-decisions-check.mjs'));
});

test('Ranking successors reject forged source and release authority',()=>{
 const original=load();assert.deepEqual(validate(original),[]);
 const forged=structuredClone(original);forged.memory_ranking_source_transitions.files[0].allowed_blob_sha='0'.repeat(40);
 assert.ok(validate(forged).includes('RANKING_NEW_BLOB_DRIFT:src/core.mjs'));
 const missing=structuredClone(original);missing.memory_ranking_source_transitions.files.pop();assert.ok(validate(missing).includes('RANKING_TRANSITION_SCHEMA'));
 const authority=structuredClone(original);authority.memory_ranking_source_transitions.external_release='AUTHORIZED';assert.ok(validate(authority).includes('RANKING_TRANSITION_SCHEMA'));
});

test('Composition successors reject forged blobs and release authority',()=>{
 const original=load();assert.deepEqual(validate(original),[]);
 const forged=structuredClone(original);forged.proposition_composition_source_transitions.files[0].allowed_blob_sha='0'.repeat(40);
 assert.ok(validate(forged).includes('COMPOSITION_NEW_BLOB_DRIFT:src/faculties.mjs'));
 const missing=structuredClone(original);missing.proposition_composition_source_transitions.files.pop();assert.ok(validate(missing).includes('COMPOSITION_TRANSITION_SCHEMA'));
 const authority=structuredClone(original);authority.proposition_composition_source_transitions.external_release='AUTHORIZED';assert.ok(validate(authority).includes('COMPOSITION_TRANSITION_SCHEMA'));
});

test('Surface successors reject forged bytes and external promotion',()=>{const c=load();assert.deepEqual(validate(c),[]);const forged=structuredClone(c);forged.surface_unification_source_transitions.files[0].allowed_blob_sha='0'.repeat(40);assert.ok(validate(forged).includes('SURFACE_NEW_BLOB_DRIFT:src/server.mjs'));const authority=structuredClone(c);authority.surface_unification_source_transitions.external_release='AUTHORIZED';assert.ok(validate(authority).includes('SURFACE_TRANSITION_SCHEMA'));});

test('Access successors reject forged bytes, lost oracle and external promotion',()=>{const c=load();assert.deepEqual(validate(c),[]);const forged=structuredClone(c);forged.functional_access_source_transitions.files[0].allowed_blob_sha='0'.repeat(40);assert.ok(validate(forged).includes('ACCESS_NEW_BLOB_DRIFT:src/session-chat.mjs'));const authority=structuredClone(c);authority.functional_access_source_transitions.external_release='AUTHORIZED';assert.ok(validate(authority).includes('ACCESS_TRANSITION_SCHEMA'));const missing=structuredClone(c);missing.functional_access_source_transitions.historical_oracles.pop();assert.ok(validate(missing).includes('ACCESS_TRANSITION_SCHEMA'));});

test('Dialogue adoption exact source successor rejects forged blobs and promotion',()=>{const c=load();assert.deepEqual(validate(c),[]);const fake=structuredClone(c);fake.dialogue_composition_source_transitions.files[0].allowed_blob_sha='0'.repeat(40);assert.ok(validate(fake).includes('ADOPTION_SOURCE_DRIFT:src/core.mjs'));const authority=structuredClone(c);authority.dialogue_composition_source_transitions.external_release='AUTHORIZED';assert.ok(validate(authority).includes('ADOPTION_TRANSITION_SCHEMA'));});

test('Roadmap governance successors retain exact historical and current blobs without external promotion',()=>{const c=load();assert.deepEqual(validate(c),[]);const fake=structuredClone(c);fake.roadmap_alignment_source_transitions.files[0].allowed_blob_sha='0'.repeat(40);assert.ok(validate(fake).includes('ROADMAP_SOURCE_DRIFT:contracts/canonical-roadmap.json'));const authority=structuredClone(c);authority.roadmap_alignment_source_transitions.external_release='AUTHORIZED';assert.ok(validate(authority).includes('ROADMAP_TRANSITION_SCHEMA'));const lost=structuredClone(c);lost.roadmap_alignment_source_transitions.files.pop();assert.ok(validate(lost).includes('ROADMAP_TRANSITION_MISSING:project/PROMPT.md'));});

test('Dialogue knowledge successors keep historical pins and reject false authority',()=>{const c=load();assert.deepEqual(validate(c),[]);const fake=structuredClone(c);fake.dialogue_knowledge_source_transitions.files[0].allowed_blob_sha='0'.repeat(40);assert.ok(validate(fake).includes('KNOWLEDGE_SOURCE_DRIFT:src/core.mjs'));const authority=structuredClone(c);authority.dialogue_knowledge_source_transitions.external_release='AUTHORIZED';assert.ok(validate(authority).includes('KNOWLEDGE_TRANSITION_SCHEMA'));});

test('Access historical oracle chain retains both intermediate and current identities',()=>{
 const c=load(),path='contracts/surface-unification.json';assert.deepEqual(validate(c),[]);
 const historic=structuredClone(c);historic.functional_access_source_transitions.historical_oracles.find(x=>x.path===path).allowed_blob_sha='0'.repeat(40);assert.ok(validate(historic).includes('ACCESS_ORACLE_DRIFT:'+path));
 const intermediate=structuredClone(c);intermediate.dialogue_composition_source_transitions.historical_oracles.find(x=>x.path===path).allowed_blob_sha='0'.repeat(40);assert.ok(validate(intermediate).includes('ADOPTION_SOURCE_DRIFT:'+path));assert.ok(validate(intermediate).includes('KNOWLEDGE_SOURCE_DRIFT:'+path));
 const current=structuredClone(c);current.dialogue_knowledge_source_transitions.historical_oracles.find(x=>x.path===path).allowed_blob_sha='0'.repeat(40);assert.ok(validate(current).includes('KNOWLEDGE_SOURCE_DRIFT:'+path));assert.ok(validate(current).includes('ACCESS_ORACLE_DRIFT:'+path));
});

test('Complete cognition source successors preserve historical identity and refuse forged authority',()=>{const c=load();assert.deepEqual(validate(c),[]);const fake=structuredClone(c);fake.complete_cognition_source_transitions.files[0].allowed_blob_sha='0'.repeat(40);assert.ok(validate(fake).includes('COMPLETE_COGNITION_SOURCE_DRIFT:src/core.mjs'));const authority=structuredClone(c);authority.complete_cognition_source_transitions.external_release='AUTHORIZED';assert.ok(validate(authority).includes('COMPLETE_COGNITION_TRANSITION_SCHEMA'));const prior=structuredClone(c);prior.dialogue_knowledge_source_transitions.files[0].allowed_blob_sha='0'.repeat(40);assert.ok(validate(prior).includes('COMPLETE_COGNITION_SOURCE_DRIFT:src/core.mjs'));});

test('Knowledge triangle exact source successors retain old pins and reject missing, forged or promoted source',()=>{const c=load();assert.deepEqual(validate(c),[]);const fake=structuredClone(c);fake.knowledge_triangle_source_transitions.files[0].allowed_blob_sha='0'.repeat(40);assert.ok(validate(fake).includes('TRIANGLE_SOURCE_DRIFT:src/core.mjs'));const authority=structuredClone(c);authority.knowledge_triangle_source_transitions.external_release='AUTHORIZED';assert.ok(validate(authority).includes('TRIANGLE_TRANSITION_SCHEMA'));const missing=structuredClone(c);missing.knowledge_triangle_source_transitions.files.pop();assert.ok(validate(missing).includes('TRIANGLE_TRANSITION_SCHEMA'));});

test('Recurrent reflection exact source successors retain historical pins and reject forgery',()=>{const c=load();assert.deepEqual(validate(c),[]);const fake=structuredClone(c);fake.recurrent_reflection_source_transitions.files[0].allowed_blob_sha='0'.repeat(40);assert.ok(validate(fake).includes('RECURRENT_SOURCE_DRIFT:src/core.mjs'));const authority=structuredClone(c);authority.recurrent_reflection_source_transitions.external_release='AUTHORIZED';assert.ok(validate(authority).includes('RECURRENT_TRANSITION_SCHEMA'));const missing=structuredClone(c);missing.recurrent_reflection_source_transitions.files.pop();assert.ok(validate(missing).includes('RECURRENT_TRANSITION_SCHEMA'));});

test('Counterfactual revision exact source successors retain historical pins and reject forgery',()=>{const c=load();assert.deepEqual(validate(c),[]);const fake=structuredClone(c);fake.counterfactual_revision_source_transitions.files[0].allowed_blob_sha='0'.repeat(40);assert.ok(validate(fake).includes('REVISION_SOURCE_DRIFT:src/core.mjs'));const authority=structuredClone(c);authority.counterfactual_revision_source_transitions.external_release='AUTHORIZED';assert.ok(validate(authority).includes('REVISION_TRANSITION_SCHEMA'));const missing=structuredClone(c);missing.counterfactual_revision_source_transitions.files.pop();assert.ok(validate(missing).includes('REVISION_TRANSITION_SCHEMA'));});

test('Cognitive utility exact source successors retain prior pins and reject forgery',()=>{const c=load();assert.deepEqual(validate(c),[]);const fake=structuredClone(c);fake.cognitive_utility_source_transitions.files[0].allowed_blob_sha='0'.repeat(40);assert.ok(validate(fake).includes('UTILITY_SOURCE_DRIFT:src/core.mjs'));const authority=structuredClone(c);authority.cognitive_utility_source_transitions.external_release='AUTHORIZED';assert.ok(validate(authority).includes('UTILITY_TRANSITION_SCHEMA'));const missing=structuredClone(c);missing.cognitive_utility_source_transitions.files.pop();assert.ok(validate(missing).includes('UTILITY_TRANSITION_SCHEMA'));});

test('Convergence governance exact successor refuses forged source and authority',()=>{const c=load();assert.deepEqual(validate(c),[]);const fake=structuredClone(c);fake.roadmap_convergence_source_transitions.files[0].allowed_blob_sha='0'.repeat(40);assert.ok(validate(fake).includes('CONVERGENCE_SOURCE_DRIFT:contracts/canonical-roadmap.json'));const grant=structuredClone(c);grant.roadmap_convergence_source_transitions.external_release='AUTHORIZED';assert.ok(validate(grant).includes('CONVERGENCE_TRANSITION_SCHEMA'));});

// Historical qualification is evidence about its source epoch, not a ban on exact successors.
function verifyNavigationHistoricalPin(c,path,sha){
 const transition=c.documentation_navigation_source_transitions;
 const row=transition.files.find(x=>x.path===path);
 if(!row){const epoch=[c.integrated_activation_source_transitions,c.economy_source_transitions,c.runtime_consolidation_source_transitions,c.bootstrap_presentation_source_transitions,c.unified_experience_source_transitions,c.startup_readiness_source_transitions,c.host_experience_source_transitions,c.diary_single_consent_source_transitions,c.progressive_bootstrap_source_transitions,c.oneshell_exact_handoff_source_transitions,c.oneshell_continuity_source_transitions,c.durable_export_source_transitions,c.oneshell_recovery_source_transitions,c.oneshell_host_first_source_transitions,c.qualified_cognitive_value_source_transitions,c.oneshell_composition_source_transitions,c.constitutional_integrity_source_transitions,c.attributable_experience_source_transitions,c.experimental_self_source_transitions,c.unified_governance_source_transitions,c.method_effect_source_transitions,c.deductive_class_source_transitions].find(t=>t.files.some(x=>x.path===path&&x.previous_active_blob_sha===sha));const successor=epoch?.files.find(x=>x.path===path&&x.previous_active_blob_sha===sha);if(successor){const historical=spawnSync('git',['show',epoch.source_base_sha+':'+path],{cwd:ROOT});assert.equal(historical.status,0,path);assert.equal(gitBlob(historical.stdout),sha,path);assert.equal(gitBlob(readFileSync(join(ROOT,path))),activeLanguageBlob(c,path)??successor.allowed_blob_sha,path);}else assert.equal(gitBlob(readFileSync(join(ROOT,path))),resolveEngineering(path,sha),path);return;}
 assert.equal(row.previous_active_blob_sha,sha,'HISTORICAL_NAVIGATION_PIN:'+path);
 const original=spawnSync('git',['show',transition.source_base_sha+':'+path],{cwd:ROOT});
 assert.equal(original.status,0,path);assert.equal(gitBlob(original.stdout),sha,path);
 assert.equal(gitBlob(readFileSync(join(ROOT,path))),activeLanguageBlob(c,path)??row.allowed_blob_sha,'CURRENT_NAVIGATION_PIN:'+path);
}
test('Foundations qualification source, dependency closure and scoped route remain bound',()=>{
 const c=load();assert.deepEqual(validate(c),[]);
 const fake=structuredClone(c);fake.foundation_qualification_source_transitions.files[0].allowed_blob_sha='0'.repeat(40);assert.ok(validate(fake).includes('FOUNDATIONS_SOURCE_DRIFT:contracts/canonical-roadmap.json'));
 const grant=structuredClone(c);grant.foundation_qualification_source_transitions.external_release='AUTHORIZED';assert.ok(validate(grant).includes('FOUNDATIONS_TRANSITION_SCHEMA'));
 const p=JSON.parse(read('contracts/cognitive-foundations-qualification.json'));
 assert.equal(gitBlob(readFileSync(join(ROOT,'contracts/cognitive-foundations-qualification.json'))),'c0fabb7b217b4ef7cb63ffbbe321e7a6a9d29816');
 assert.equal(p.logic,'SOURCE AND TARGET_RUNTIME AND EXTERNAL');assert.equal(p.authority,0);assert.equal(p.global_acceptance,false);assert.equal(p.external,'BLOCKED_EXTERNAL');
 for(const [path,sha] of Object.entries(p.blobs))verifyNavigationHistoricalPin(c,path,sha);
 const seen=new Set();for(const x of p.leaves){assert.ok(!seen.has(x.id)&&x.needs.every(y=>seen.has(y)),x.id);seen.add(x.id);}
 assert.equal(seen.size,17);assert.equal(p.leaves.find(x=>x.id==='E1').status,'BLOCKED_EXTERNAL');
 const historical=spawnSync('git',['show','ebf5b0fe99270e873356df3310a778c4c22dc2a8:contracts/canonical-roadmap.json'],{cwd:ROOT});assert.equal(historical.status,0);assert.equal(gitBlob(historical.stdout),'c699d7dcb26ed6de8e04091faf847d8676852334');
 const route=JSON.parse(historical.stdout.toString('utf8')).roadmap_alignment.convergence;
 for(const id of ['DIALOGUE_ABSTRACTION','COGNITIVE_CONTINUITY','EPISTEMIC_REVISION','COGNITIVE_UTILITY']){assert.equal(route.route.find(x=>x.id===id).status,'PASS_SCOPED');assert.ok(p.phase_leaves[id].includes('G1')&&p.phase_leaves[id].every(x=>seen.has(x)));}
 assert.equal(route.next,'ADAPTIVE_SELECTION');assert.equal(route.global_first_open,'K1.REVIEW');
 assert.equal(p.local_evidence.reference_agreement,76);assert.equal(p.local_evidence.direct_lookup_gains,32);assert.equal(p.local_evidence.direct_lookup_losses,0);assert.equal(p.local_evidence.final_native_ci,'PENDING');
});

test('Adaptive recurrence roadmap successor preserves exact prior qualification and external gate',()=>{
 const c=load();assert.deepEqual(validate(c),[]);
 const fake=structuredClone(c);fake.adaptive_recurrence_source_transitions.files[0].allowed_blob_sha='0'.repeat(40);assert.ok(validate(fake).includes('ADAPTIVE_RECURRENCE_SOURCE_DRIFT:contracts/canonical-roadmap.json'));
 const grant=structuredClone(c);grant.adaptive_recurrence_source_transitions.external_release='AUTHORIZED';assert.ok(validate(grant).includes('ADAPTIVE_RECURRENCE_TRANSITION_SCHEMA'));
 const historical=spawnSync('git',['show','652dcc46b93a0644c301ed7dac63c0489126651e:contracts/canonical-roadmap.json'],{cwd:ROOT});assert.equal(historical.status,0);assert.equal(gitBlob(historical.stdout),'f6c646e33467493fbc22adb0265a0eec65947360');
 const route=JSON.parse(historical.stdout.toString('utf8')).roadmap_alignment.convergence;
 for(const id of ['DIALOGUE_ABSTRACTION','COGNITIVE_CONTINUITY','EPISTEMIC_REVISION','COGNITIVE_UTILITY','ADAPTIVE_HYPOTHESES','ADAPTIVE_MEASUREMENT','ADAPTIVE_STRATEGY_IMPROVEMENT','ADAPTIVE_SELECTION'])assert.equal(route.route.find(x=>x.id===id).status,'PASS_SCOPED');
 assert.equal(route.next,'ADAPTIVE_RECURRENCE');assert.equal(route.route.find(x=>x.id==='ADAPTIVE_RECURRENCE').status,'PROPOSED');assert.equal(route.global_first_open,'K1.REVIEW');
 const p=JSON.parse(read('contracts/adaptive-recurrent-learning.json'));
 assert.equal(gitBlob(readFileSync(join(ROOT,'contracts/adaptive-recurrent-learning.json'))),'0446147f6c397ae9303612f50aaa10771ff60c6e');
 assert.equal(p.logic,'SOURCE AND TARGET_RUNTIME AND EXTERNAL');assert.equal(p.authority,0);assert.equal(p.external,'BLOCKED_EXTERNAL');
 for(const [path,sha] of Object.entries(p.blobs)){if(['scripts/adaptive-recurrent-learning.mjs','test/adaptive-recurrent-learning.test.mjs'].includes(path)){const original=spawnSync('git',['show','652dcc46b93a0644c301ed7dac63c0489126651e:'+path],{cwd:ROOT});assert.equal(original.status,0,path);assert.equal(gitBlob(original.stdout),sha,path);}else verifyNavigationHistoricalPin(c,path,sha);}

 const seen=new Set();for(const x of p.leaves){assert.ok(!seen.has(x.id)&&x.needs.every(y=>seen.has(y)),x.id);seen.add(x.id);}
 assert.equal(seen.size,14);assert.equal(p.leaves.find(x=>x.id==='D14').status,'BLOCKED_EXTERNAL');
});

test('Contextual learning successor binds historical epochs and refuses premature convergence',()=>{
 const c=load();assert.deepEqual(validate(c),[]);
 const fake=structuredClone(c);fake.adaptive_contextual_source_transitions.files[0].allowed_blob_sha='0'.repeat(40);assert.ok(validate(fake).includes('ADAPTIVE_CONTEXTUAL_SOURCE_DRIFT:contracts/canonical-roadmap.json'));
 const grant=structuredClone(c);grant.adaptive_contextual_source_transitions.external_release='AUTHORIZED';assert.ok(validate(grant).includes('ADAPTIVE_CONTEXTUAL_TRANSITION_SCHEMA'));
 const p=JSON.parse(read('contracts/adaptive-contextual-learning.json'));assert.equal(gitBlob(readFileSync(join(ROOT,'contracts/adaptive-contextual-learning.json'))),'a3a8cdd2c5184863aeb779e2662a32832ac1d049');
 assert.equal(p.logic,'SOURCE AND TARGET_RUNTIME AND EXTERNAL');assert.equal(p.authority,0);assert.equal(p.global_acceptance,false);assert.equal(p.external,'BLOCKED_EXTERNAL');
 for(const [path,sha] of Object.entries(p.blobs)){if(['scripts/adaptive-recurrent-learning.mjs','test/adaptive-recurrent-learning.test.mjs'].includes(path)){const original=spawnSync('git',['show','3a44bb2b683860920a7b08323b6f8e1de078a181:'+path],{cwd:ROOT});assert.equal(original.status,0,path);assert.equal(gitBlob(original.stdout),sha,path);}else verifyNavigationHistoricalPin(c,path,sha);}
 const seen=new Set();for(const x of p.leaves){assert.ok(!seen.has(x.id)&&x.needs.every(y=>seen.has(y)),x.id);seen.add(x.id);}
 assert.equal(seen.size,14);assert.equal(p.leaves.find(x=>x.id==='E11').status,'OPEN');assert.equal(p.leaves.find(x=>x.id==='E14').status,'BLOCKED_EXTERNAL');
 const route=JSON.parse(read('contracts/canonical-roadmap.json')).roadmap_alignment.convergence;assert.equal(route.next,'ADAPTIVE_CONVERGENCE');assert.equal(route.route.find(x=>x.id==='ADAPTIVE_RECURRENCE').status,'PASS_SCOPED');assert.equal(route.route.find(x=>x.id==='ADAPTIVE_CONVERGENCE').status,'PROPOSED');assert.equal(route.global_first_open,'K1.REVIEW');
 assert.equal(p.local_evidence.tests_passed,8);assert.equal(p.local_evidence.new_physical_killed,7);assert.equal(p.local_evidence.authentic_ci,'PENDING');
});

test('Metacognitive convergence successor keeps unresolved AND leaves explicit',()=>{
 const c=load();assert.deepEqual(validate(c),[]);
 const fake=structuredClone(c);fake.adaptive_convergence_source_transitions.files[0].allowed_blob_sha='0'.repeat(40);assert.ok(validate(fake).includes('ADAPTIVE_CONVERGENCE_SOURCE_DRIFT:contracts/canonical-roadmap.json'));
 const grant=structuredClone(c);grant.adaptive_convergence_source_transitions.external_release='AUTHORIZED';assert.ok(validate(grant).includes('ADAPTIVE_CONVERGENCE_TRANSITION_SCHEMA'));
 const p=JSON.parse(read('contracts/adaptive-convergence-qualification.json'));assert.equal(gitBlob(readFileSync(join(ROOT,'contracts/adaptive-convergence-qualification.json'))),'65f536717305a8746cc56e3d4c465fc92badf890');
 assert.equal(p.logic,'SOURCE AND TARGET_RUNTIME AND EXTERNAL');assert.equal(p.authority,0);assert.equal(p.global_acceptance,false);assert.equal(p.external,'BLOCKED_EXTERNAL');
 for(const [path,sha] of Object.entries(p.blobs)){if(['scripts/adaptive-recurrent-learning.mjs','test/adaptive-recurrent-learning.test.mjs'].includes(path)){const original=spawnSync('git',['show','633673c531ab09c06d6113df3038e789f18a0657:'+path],{cwd:ROOT});assert.equal(original.status,0,path);assert.equal(gitBlob(original.stdout),sha,path);}else verifyNavigationHistoricalPin(c,path,sha);}
 const seen=new Set();for(const x of p.leaves){assert.ok(!seen.has(x.id)&&x.needs.every(y=>seen.has(y)),x.id);seen.add(x.id);}
 assert.equal(seen.size,14);assert.equal(p.leaves.find(x=>x.id==='E08').status,'PARTIAL_DOMAIN_OPEN');assert.equal(p.leaves.find(x=>x.id==='E11').status,'OPEN');assert.equal(p.leaves.find(x=>x.id==='E14').status,'BLOCKED_EXTERNAL');
 const route=JSON.parse(read('contracts/canonical-roadmap.json')).roadmap_alignment.convergence;assert.equal(route.next,'ADAPTIVE_CONVERGENCE');assert.equal(route.route.find(x=>x.id==='ADAPTIVE_CONVERGENCE').status,'PROPOSED');assert.equal(route.global_first_open,'K1.REVIEW');
 assert.equal(p.observed_source_probes.reference.cases_per_variant,16384);assert.equal(p.observed_source_probes.reference.original_mismatches,0);assert.equal(p.native_candidate_plan.status,'NOT_RUN');
});

test('Strategy reassessment successor binds epochs and preserves unresolved closure',()=>{
 const c=load();assert.deepEqual(validate(c),[]);
 const fake=structuredClone(c);fake.adaptive_reassessment_source_transitions.files[0].allowed_blob_sha='0'.repeat(40);assert.ok(validate(fake).includes('ADAPTIVE_REASSESSMENT_SOURCE_DRIFT:contracts/canonical-roadmap.json'));
 const grant=structuredClone(c);grant.adaptive_reassessment_source_transitions.external_release='AUTHORIZED';assert.ok(validate(grant).includes('ADAPTIVE_REASSESSMENT_TRANSITION_SCHEMA'));
 const p=JSON.parse(read('contracts/adaptive-strategy-reassessment.json'));assert.equal(gitBlob(readFileSync(join(ROOT,'contracts/adaptive-strategy-reassessment.json'))),'984799fdde1192180180d3b3f145eee6960f8cb2');
 assert.equal(p.logic,'SOURCE AND TARGET_RUNTIME AND EXTERNAL');assert.equal(p.authority,0);assert.equal(p.global_acceptance,false);assert.equal(p.external,'BLOCKED_EXTERNAL');
 for(const [path,sha] of Object.entries(p.blobs))verifyNavigationHistoricalPin(c,path,sha);
 const seen=new Set();for(const x of p.leaves){assert.ok(!seen.has(x.id)&&x.needs.every(y=>seen.has(y)),x.id);seen.add(x.id);}
 assert.equal(seen.size,12);assert.equal(p.leaves.find(x=>x.id==='R10').status,'OPEN');assert.equal(p.leaves.find(x=>x.id==='R11').status,'OPEN');
 const route=JSON.parse(read('contracts/canonical-roadmap.json')).roadmap_alignment.convergence;assert.equal(route.next,'ADAPTIVE_CONVERGENCE');assert.equal(route.route.find(x=>x.id==='ADAPTIVE_CONVERGENCE').status,'PROPOSED');const priorRoadmap=spawnSync('git',['show','4874dd61597d1ca70e28f6b622dbb7b1f1f2c355:contracts/canonical-roadmap.json'],{cwd:ROOT,encoding:'utf8'});assert.equal(priorRoadmap.status,0);
 const priorRoute=JSON.parse(priorRoadmap.stdout).roadmap_alignment.convergence;assert.match(priorRoute.route.find(x=>x.id==='ARCHITECTURAL_CONTRACTION').exit,/canonical documentation and bidirectional engineering-governance PR/);
 const activationRoute=JSON.parse(auditGit('show','5e93748bb7df72ad139a44421c35497981d42a7f:contracts/canonical-roadmap.json')).roadmap_alignment.convergence;
 const audit=route.integration_qualification.semantic_audit;assert.deepEqual(historicalContractionErrors(activationRoute,route,audit),[]);
 for(const edit of [a=>a.authority=1,a=>a.replan.nodes.find(x=>x.id==='7.A').needs=['6.C'],a=>a.replan.nodes.find(x=>x.id==='7.A').status='PASS_SCOPED',a=>a.limits=[]]){const bad=structuredClone(audit);edit(bad);assert.ok(historicalContractionErrors(activationRoute,route,bad).length);}
 const reader=JSON.parse(read('contracts/documentation-reader-dod.json'));assert.equal(reader.current_result,'BLOCKED_EXTERNAL');assert.equal(reader.semantic_governance.logic,'SOURCE AND TARGET_RUNTIME AND EXTERNAL');assert.equal(reader.semantic_governance.external,'BLOCKED_EXTERNAL');assert.equal(route.global_first_open,'K1.REVIEW');
 assert.equal(p.observed_source_probes.cases,6561);assert.equal(p.observed_source_probes.original_mismatches,0);assert.equal(p.native_candidate_plan.status,'NOT_RUN');
});

test('Documentation governance exact successor preserves historical source and rejects forged evidence',()=>{
 const c=load(),transition=c.documentation_governance_source_transitions;
 assert.deepEqual(validate(c),[]);
 for(const row of transition.files){
  const before=spawnSync('git',['show',transition.source_base_sha+':'+row.path],{cwd:ROOT});
  assert.equal(before.status,0,row.path);assert.equal(gitBlob(before.stdout),row.previous_active_blob_sha,row.path);
  assert.equal(gitBlob(readFileSync(join(ROOT,row.path))),activeLanguageBlob(c,row.path)??row.allowed_blob_sha,row.path);
 }
 const oldContract=JSON.parse(spawnSync('git',['show',transition.source_base_sha+':contracts/documentation-reader-dod.json'],{cwd:ROOT,encoding:'utf8'}).stdout),newContract=JSON.parse(read('contracts/documentation-reader-dod.json'));
 const projectHistoricalContract=source=>{
  const expected=structuredClone(source);
  expected.limits.private_plugin=CLIENT_RELOCATIONS.get(expected.limits.private_plugin)??expected.limits.private_plugin;
  expected.limits.max_readme_words_exclusive=2400;
  expected.leaves.find(x=>x.id==='D-S02').oracle=expected.leaves.find(x=>x.id==='D-S02').oracle.replace('<=1799','<=2399');
  const pv=expected.public_value_dod;
  pv.limits.readme_max_words_exclusive=2400;
  pv.limits.main_diagrams_min=0;
  const leaf=id=>pv.leaves.find(x=>x.id===id);
  Object.assign(leaf('PV-S02'),{
   positive:'Same-model comparison and logically accurate accessible plain-text explanation, with the linked cognitive owner supplying deeper structure.',
   counterexample:'Missing or false functional relationship, hidden provider claim or unwrapped model given unequal inputs.',
   oracle:'Exact LLM control and accessible explanation; inspectable architecture. A diagram is optional, never evidence by itself.'
  });
  Object.assign(leaf('PV-S07'),{
   positive:'Bounded README under 2400 words preserves working quickstart, support and license truth.',
   oracle:'README <2400 words, product-first introduction and exact current reader-test requirements.'
  });
  leaf('PV-T02').counterexample='An unsupported superiority claim, missing functional relationship or missing proof level survives mutation.';
  return expected;
 };
 const expected=projectHistoricalContract(oldContract);
 const verifyProjection=contract=>{
  for(const [key,value] of Object.entries(expected))assert.deepEqual(contract[key],value,'HISTORICAL_DOCUMENT_CONTRACT_DRIFT:'+key);
 };
 verifyProjection(newContract);
 for(const edit of [x=>x.limits.max_readme_words_exclusive=5000,x=>x.limits.external_readers_required=1,x=>x.public_value_dod.leaves.find(y=>y.id==='PV-E02').status='PASS',x=>x.public_value_dod.leaves.find(y=>y.id==='PV-S03').oracle='skip causal owner']){
  const forged=structuredClone(newContract);edit(forged);assert.throws(()=>verifyProjection(forged),/HISTORICAL_DOCUMENT_CONTRACT_DRIFT/);
 }
 assert.equal(newContract.limits.private_plugin,CLIENT_RELOCATIONS.get(oldContract.limits.private_plugin));
 const oldTest=spawnSync('git',['show',transition.source_base_sha+':test/documentation-reticulum.test.mjs'],{cwd:ROOT,encoding:'utf8'}).stdout;
 const historicalTest=spawnSync('git',['show','9e82609f8c7a60e8e5712415169b9a57914ebd6a:test/documentation-reticulum.test.mjs'],{cwd:ROOT});
 assert.equal(historicalTest.status,0);
 assert.equal(gitBlob(historicalTest.stdout),transition.files.find(x=>x.path==='test/documentation-reticulum.test.mjs').allowed_blob_sha);
 assert.ok(historicalTest.stdout.toString('utf8').startsWith(oldTest),'HISTORICAL_DOCUMENT_ORACLE_LOSS');
 // The exact current test bytes are already checked by the successor resolver above.
 // Retain every original named obligation in the live test, not the historical spelling.
 const testNames=s=>[...s.matchAll(/^test\('([^']+)'/gm)].map(x=>x[1]);
 const liveTest=read('test/documentation-reticulum.test.mjs');
 for(const name of testNames(oldTest))assert.ok(testNames(liveTest).includes(name),'LIVE_DOCUMENT_ORACLE_LOSS:'+name);
 const forged=structuredClone(c);forged.documentation_governance_source_transitions.files[0].allowed_blob_sha='0'.repeat(40);
 assert.ok(validate(forged).includes('DOCUMENTATION_SOURCE_DRIFT:README.md'));
 const prior=structuredClone(c);prior.documentation_governance_source_transitions.files[0].previous_active_blob_sha='0'.repeat(40);
 assert.ok(validate(prior).includes('DOCUMENTATION_SOURCE_DRIFT:README.md'));
 const omitted=structuredClone(c);omitted.documentation_governance_source_transitions.files=omitted.documentation_governance_source_transitions.files.filter(x=>x.path!=='docs/ROADMAP.md');assert.ok(validate(omitted).includes('DOCUMENTATION_TRANSITION_MISSING:docs/ROADMAP.md'));
 const authority=structuredClone(c);authority.documentation_governance_source_transitions.external_release='AUTHORIZED';assert.ok(validate(authority).includes('DOCUMENTATION_TRANSITION_SCHEMA'));
});


test('5.E.3 exact documentary navigation source successor preserves PR102 and rejects forged evidence',()=>{
 const c=load(),transition=c.documentation_navigation_source_transitions;
 assert.deepEqual(validate(c),[]);
 for(const row of transition.files){
  const before=spawnSync('git',['show',transition.source_base_sha+':'+row.path],{cwd:ROOT});
  assert.equal(before.status,0,row.path);assert.equal(gitBlob(before.stdout),row.previous_active_blob_sha,row.path);
  assert.equal(gitBlob(readFileSync(join(ROOT,row.path))),activeLanguageBlob(c,row.path)??row.allowed_blob_sha,row.path);
 }
 const previous=JSON.parse(spawnSync('git',['show',transition.source_base_sha+':contracts/repository-simplification-decisions.json'],{cwd:ROOT,encoding:'utf8'}).stdout);
 for(const [key,value] of Object.entries(previous))assert.deepEqual(c[key],value,'HISTORICAL_GENEALOGY_DRIFT:'+key);
 const forged=structuredClone(c);forged.documentation_navigation_source_transitions.files[0].allowed_blob_sha='0'.repeat(40);assert.ok(validate(forged).includes('NAVIGATION_SOURCE_DRIFT:src/core.mjs'));
 const omitted=structuredClone(c);omitted.documentation_navigation_source_transitions.files=omitted.documentation_navigation_source_transitions.files.filter(x=>x.path!=='src/core.mjs');assert.ok(validate(omitted).includes('NAVIGATION_TRANSITION_MISSING:src/core.mjs'));
 const authority=structuredClone(c);authority.documentation_navigation_source_transitions.external_release='AUTHORIZED';assert.ok(validate(authority).includes('NAVIGATION_TRANSITION_SCHEMA'));
});

test('5.E.4 exact qualification successor preserves PR103 and rejects forged evidence',()=>{
 const c=load(),transition=c.interdomain_qualification_source_transitions;
 assert.deepEqual(validate(c),[]);
 for(const row of transition.files){
  const before=spawnSync('git',['show',transition.source_base_sha+':'+row.path],{cwd:ROOT});
  if(row.previous_active_blob_sha===null){assert.notEqual(before.status,0,row.path);assert.equal(spawnSync('git',['cat-file','-t',transition.source_base_sha],{cwd:ROOT,encoding:'utf8'}).stdout.trim(),'commit');}
  else{assert.equal(before.status,0,row.path);assert.equal(gitBlob(before.stdout),row.previous_active_blob_sha,row.path);}
  const merged=spawnSync('git',['show','a86feb58f737ae391e7dce8c174a366691a8ae0a:'+row.path],{cwd:ROOT});assert.equal(merged.status,0,row.path);assert.equal(gitBlob(merged.stdout),row.allowed_blob_sha,row.path);
  assert.equal(gitBlob(readFileSync(join(ROOT,row.path))),activeLanguageBlob(c,row.path)??row.allowed_blob_sha,row.path);
 }
 const original=spawnSync('git',['show',transition.source_base_sha+':contracts/repository-simplification-decisions.json'],{cwd:ROOT,encoding:'utf8'});assert.equal(original.status,0);
 for(const [key,value] of Object.entries(JSON.parse(original.stdout)))assert.deepEqual(c[key],value,'HISTORICAL_GENEALOGY_DRIFT:'+key);
 const forged=structuredClone(c);forged.interdomain_qualification_source_transitions.files[0].allowed_blob_sha='0'.repeat(40);assert.ok(validate(forged).includes('INTERDOMAIN_SOURCE_DRIFT:contracts/canonical-roadmap.json'));
 const missing=structuredClone(c);missing.interdomain_qualification_source_transitions.files.pop();assert.ok(validate(missing).includes('INTERDOMAIN_TRANSITION_SCHEMA'));
 const authority=structuredClone(c);authority.interdomain_qualification_source_transitions.external_release='AUTHORIZED';assert.ok(validate(authority).includes('INTERDOMAIN_TRANSITION_SCHEMA'));
 const road=JSON.parse(read('contracts/canonical-roadmap.json')).roadmap_alignment.convergence,contract=road.interdomain_qualification;
 assert.equal(road.next,'ADAPTIVE_CONVERGENCE');assert.equal(contract.status,'MERGED_SCOPED_ADAPTIVE_TRANSFER_OPEN');assert.equal(contract.authority,0);assert.equal(contract.global_acceptance,false);assert.equal(contract.external,'BLOCKED_EXTERNAL');assert.equal(contract.leaves.find(x=>x.id==='I07').status,'OPEN_REFUTED_CURRENT_SCOPE');assert.equal(contract.leaves.find(x=>x.id==='I08').status,'BLOCKED_EXTERNAL');
});

test('5.E.5 exact economy successor preserves PR104 and rejects forged evidence',()=>{
 const c=load(),transition=c.economy_source_transitions;
 assert.deepEqual(validate(c),[]);
 for(const row of transition.files){const before=spawnSync('git',['show',transition.source_base_sha+':'+row.path],{cwd:ROOT});assert.equal(before.status,0,row.path);assert.equal(gitBlob(before.stdout),row.previous_active_blob_sha,row.path);const merged=spawnSync('git',['show','e355520807d3db552503710385c15b76090614b3:'+row.path],{cwd:ROOT});assert.equal(merged.status,0,row.path);assert.equal(gitBlob(merged.stdout),row.allowed_blob_sha,row.path);assert.equal(gitBlob(readFileSync(join(ROOT,row.path))),activeLanguageBlob(c,row.path)??row.allowed_blob_sha,row.path);}
 const original=spawnSync('git',['show',transition.source_base_sha+':contracts/repository-simplification-decisions.json'],{cwd:ROOT,encoding:'utf8'});assert.equal(original.status,0);
 for(const [key,value] of Object.entries(JSON.parse(original.stdout)))assert.deepEqual(c[key],value,'HISTORICAL_GENEALOGY_DRIFT:'+key);
 const forged=structuredClone(c);forged.economy_source_transitions.files[0].allowed_blob_sha='0'.repeat(40);assert.ok(validate(forged).includes('ECONOMY_SOURCE_DRIFT:contracts/canonical-roadmap.json'));
 const missing=structuredClone(c);missing.economy_source_transitions.files.pop();assert.ok(validate(missing).includes('ECONOMY_TRANSITION_SCHEMA'));
 const authority=structuredClone(c);authority.economy_source_transitions.external_release='AUTHORIZED';assert.ok(validate(authority).includes('ECONOMY_TRANSITION_SCHEMA'));
 const road=JSON.parse(read('contracts/canonical-roadmap.json')).roadmap_alignment.convergence,q=road.economy_qualification;
 assert.equal(road.next,'ADAPTIVE_CONVERGENCE');assert.equal(road.interdomain_qualification.leaves.find(x=>x.id==='I07').status,'OPEN_REFUTED_CURRENT_SCOPE');assert.equal(q.status,'MERGED_SCOPED_INTEGRAL_ECONOMY_OPEN');assert.equal(q.authority,0);assert.equal(q.global_acceptance,false);assert.equal(q.external,'BLOCKED_EXTERNAL');assert.equal(q.leaves.find(x=>x.id==='C08').status,'OPEN');assert.equal(q.leaves.find(x=>x.id==='C09').status,'BLOCKED_EXTERNAL');
});

test('5.E.6 exact settlement successor preserves PR105 and rejects forged evidence',()=>{
 const c=load(),transition=c.settlement_source_transitions;
 assert.deepEqual(validate(c),[]);
 for(const row of transition.files){const before=spawnSync('git',['show',transition.source_base_sha+':'+row.path],{cwd:ROOT});assert.equal(before.status,0,row.path);assert.equal(gitBlob(before.stdout),row.previous_active_blob_sha,row.path);const merged=spawnSync('git',['show','a56d9d41ede240543447bb9792e5c7af6c23f253:'+row.path],{cwd:ROOT});assert.equal(merged.status,0,row.path);assert.equal(gitBlob(merged.stdout),row.allowed_blob_sha,row.path);assert.equal(gitBlob(readFileSync(join(ROOT,row.path))),activeLanguageBlob(c,row.path)??row.allowed_blob_sha,row.path);}
 const original=spawnSync('git',['show',transition.source_base_sha+':contracts/repository-simplification-decisions.json'],{cwd:ROOT,encoding:'utf8'});assert.equal(original.status,0);
 for(const [key,value] of Object.entries(JSON.parse(original.stdout)))assert.deepEqual(c[key],value,'HISTORICAL_GENEALOGY_DRIFT:'+key);
 const forged=structuredClone(c);forged.settlement_source_transitions.files[0].allowed_blob_sha='0'.repeat(40);assert.ok(validate(forged).includes('SETTLEMENT_SOURCE_DRIFT:contracts/canonical-roadmap.json'));
 const missing=structuredClone(c);missing.settlement_source_transitions.files.pop();assert.ok(validate(missing).includes('SETTLEMENT_TRANSITION_SCHEMA'));
 const authority=structuredClone(c);authority.settlement_source_transitions.external_release='AUTHORIZED';assert.ok(validate(authority).includes('SETTLEMENT_TRANSITION_SCHEMA'));
 const road=JSON.parse(read('contracts/canonical-roadmap.json')).roadmap_alignment.convergence,q=road.settlement_qualification;
 assert.equal(road.next,'ADAPTIVE_CONVERGENCE');assert.equal(road.interdomain_qualification.leaves.find(x=>x.id==='I07').status,'OPEN_REFUTED_CURRENT_SCOPE');assert.equal(road.economy_qualification.leaves.find(x=>x.id==='C08').status,'OPEN');assert.equal(q.status,'MERGED_SCOPED_INTEGRATED_CONVERGENCE_OPEN');assert.equal(q.authority,0);assert.equal(q.global_acceptance,false);assert.equal(q.external,'BLOCKED_EXTERNAL');assert.equal(q.leaves.find(x=>x.id==='S08').status,'OPEN');assert.equal(q.leaves.find(x=>x.id==='S09').status,'BLOCKED_EXTERNAL');
});

test('5.E.7 exact local activation successor retains all open cognitive obligations',()=>{
 const c=load(),transition=c.integrated_activation_source_transitions;assert.deepEqual(validate(c),[]);
 const road=JSON.parse(read('contracts/canonical-roadmap.json')).roadmap_alignment.convergence,q=road.integration_qualification;
 assert.equal(road.next,'ADAPTIVE_CONVERGENCE');assert.equal(q.authority,0);assert.equal(q.global_acceptance,false);assert.equal(q.external,'BLOCKED_EXTERNAL');assert.equal(q.status,'MERGED_SCOPED_SEMANTIC_AUDIT_OPEN');
 const actual=q.merge_inventory.groups.flatMap(x=>x.prs).sort((a,b)=>a-b);const expected=Array.from({length:106},(_,i)=>i+1).filter(x=>![52,53,54,55,80,90].includes(x));assert.deepEqual(actual,expected);
 for(const g of q.merge_inventory.groups){assert.ok(existsSync(join(ROOT,g.owner)));for(const p of g.oracles)assert.ok(existsSync(join(ROOT,p)),p);}
 for(const id of ['A01','A07','A08','A09'])assert.equal(q.leaves.find(x=>x.id===id).status,'OPEN');assert.equal(q.leaves.find(x=>x.id==='A11').status,'BLOCKED_EXTERNAL');
 for(const [x,id] of [[road.interdomain_qualification,'I07'],[road.economy_qualification,'C08'],[road.settlement_qualification,'S08']])assert.match(x.leaves.find(y=>y.id===id).status,/OPEN/);
 const forged=structuredClone(c);forged.integrated_activation_source_transitions.files[0].allowed_blob_sha='0'.repeat(40);assert.ok(validate(forged).some(x=>x.startsWith('INTEGRATED_SOURCE_DRIFT:')));
 const missing=structuredClone(c);missing.integrated_activation_source_transitions.files.pop();assert.ok(validate(missing).includes('INTEGRATED_TRANSITION_SCHEMA'));
 const authority=structuredClone(c);authority.integrated_activation_source_transitions.external_release='AUTHORIZED';assert.ok(validate(authority).includes('INTEGRATED_TRANSITION_SCHEMA'));
});
test('5.E.7 authentic source epochs preserve PR106 and current successors',()=>{
 const c=load(),transition=c.integrated_activation_source_transitions;
 for(const row of transition.files){const before=spawnSync('git',['show',transition.source_base_sha+':'+row.path],{cwd:ROOT});assert.equal(before.status,0,row.path);assert.equal(gitBlob(before.stdout),row.previous_active_blob_sha,row.path);const merged=spawnSync('git',['show','5e93748bb7df72ad139a44421c35497981d42a7f:'+row.path],{cwd:ROOT});assert.equal(merged.status,0,row.path);assert.equal(gitBlob(merged.stdout),row.allowed_blob_sha,row.path);assert.equal(gitBlob(readFileSync(join(ROOT,row.path))),activeLanguageBlob(c,row.path)??row.allowed_blob_sha,row.path);}
 const original=spawnSync('git',['show',transition.source_base_sha+':contracts/repository-simplification-decisions.json'],{cwd:ROOT,encoding:'utf8'});assert.equal(original.status,0);for(const [key,value] of Object.entries(JSON.parse(original.stdout)))assert.deepEqual(c[key],value,'HISTORICAL_GENEALOGY_DRIFT:'+key);
});

test('5.E.7 adaptive contract crosswalk preserves the actual route and every referenced leaf',()=>{
 const road=JSON.parse(read('contracts/canonical-roadmap.json')).roadmap_alignment.convergence,q=road.integration_qualification,x=q.adaptive_behavior_crosswalk;
 assert.equal(x.scope,'NINE_HISTORICAL_CONTRACTS_AND_FOUR_LIVE_OVERLAYS_NOT_COMPLETE_BEHAVIOR_AUDIT');
 assert.deepEqual(x.rows.map(r=>r.pr),[92,93,95,96,97,98,99,100,101,103,104,105,106]);
 for(const row of x.rows){let source=JSON.parse(read(row.contract));for(const key of row.selector.split('.'))source=source[key];assert.deepEqual(row.leaf_ids,source.map(l=>l.id),String(row.pr));assert.ok(new Set(row.leaf_ids).size===row.leaf_ids.length);assert.ok(read(row.owner).includes('function '+row.symbol),row.owner+':'+row.symbol);assert.ok(existsSync(join(ROOT,row.oracle)));assert.ok(row.property.length>30);}
 assert.equal(x.rows.find(r=>r.pr===92).route,'CORE_SHADOW_DEFAULT_SCOPED');assert.equal(q.profile.defaults.IKANT_ADAPTIVE_STRATEGY_MODE,'SHADOW');
 for(const id of [93,95])assert.equal(x.rows.find(r=>r.pr===id).route,'LOCAL_EXPERIMENT');
 for(const id of [97,98,99,100,101,105,106])assert.equal(x.rows.find(r=>r.pr===id).route,'LOCAL_OPERATOR_ONLY');
 assert.equal(q.leaves.find(l=>l.id==='A01').status,'OPEN');assert.equal(q.leaves.find(l=>l.id==='A07').status,'OPEN');
});

test('5.E.7.a exact audit successor preserves all PR107 source epochs',()=>{
 const c=load(),transition=c.semantic_audit_source_transitions;assert.deepEqual(validate(c),[]);
 for(const row of transition.files){const before=spawnSync('git',['show',transition.source_base_sha+':'+row.path],{cwd:ROOT});assert.equal(before.status,0,row.path);assert.equal(gitBlob(before.stdout),row.previous_active_blob_sha,row.path);const merged=spawnSync('git',['show','65841e251dea440f481915f8956d447b2f93b2d5:'+row.path],{cwd:ROOT});assert.equal(merged.status,0,row.path);assert.equal(gitBlob(merged.stdout),row.allowed_blob_sha,row.path);assert.equal(gitBlob(readFileSync(join(ROOT,row.path))),activeLanguageBlob(c,row.path)??row.allowed_blob_sha,row.path);}
 const historical=spawnSync('git',['show',transition.source_base_sha+':contracts/repository-simplification-decisions.json'],{cwd:ROOT,encoding:'utf8'});assert.equal(historical.status,0);for(const [k,v] of Object.entries(JSON.parse(historical.stdout)))assert.deepEqual(c[k],v,'HISTORICAL_GENEALOGY_DRIFT:'+k);
 for(const edit of [x=>x.external_release='AUTHORIZED',x=>x.files.pop(),x=>x.files[0].allowed_blob_sha='0'.repeat(40)]){const forged=structuredClone(c);edit(forged.semantic_audit_source_transitions);assert.ok(validate(forged).some(e=>e.startsWith('SEMANTIC_AUDIT_')));}
});
const recentAuditIds=[76,77,78,79,81,82,83,84,85,86,87,88,89,91,92,93,94,95,96,97,98,99,100,101,102,103,104,105,106,107];
const recentRoutes={CORE:[76,77,82,84,85,87,88,89,91,103],GATED_SURFACE:[78,79],HISTORICAL_STUDY:[81,86],GOVERNANCE:[83,94,102],CORE_SHADOW:[92],LOCAL_EXPERIMENT:[93,95],CORE_QUALIFICATION:[96],LOCAL_OPERATOR:[97,98,99,100,101,105,106],CORE_PARTIAL:[104],GATED_INGRESS:[107]};
const recentReuse={KEEP_CORE:[76,77,82,84,85,87,88,89,91,92,103],KEEP_SHARED_INGRESS:[78,79,107],RECYCLE_ORACLE:[81,86,93,96,104],CONSOLIDATE_GOVERNANCE:[83,94,102],ABSORB_CANDIDATE:[95,97,98,99,100,101,105,106]};
function recentAuditErrors(a){
 const errors=[],need=(ok,id)=>{if(!ok)errors.push(id);},same=(x,y)=>JSON.stringify(x)===JSON.stringify(y);
 need(a?.schema==='ikant-recent-merged-cognitive-audit/1'&&a?.phase==='5.E.7.a'&&a?.base==='5e93748bb7df72ad139a44421c35497981d42a7f'&&a?.tree==='24cb34d5bd3cef555aaa4d833efc8ceab230d996','AUDIT_IDENTITY');
 need(a?.authority===0&&a?.external==='BLOCKED_EXTERNAL'&&a?.scope==='RECENT_30_AUTHENTIC_MERGE_DELTAS_AND_PROPERTY_FAMILIES_NOT_EXHAUSTIVE_BEHAVIOR_AUDIT'&&a?.status==='PARTIAL_RECENT_30_SOURCE_AUDIT_CANDIDATE_CI_PENDING','AUDIT_AUTHORITY_OR_SCOPE');
 need(a?.merged_inventory?.total===101&&a?.merged_inventory?.older_unreconciled===71&&same(a?.merged_inventory?.excluded_unmerged,[52,53,54,55,80,90]),'AUDIT_INVENTORY');
 const rows=a?.rows??[];need(same(rows.map(r=>r.pr),recentAuditIds)&&new Set(rows.map(r=>r.merge)).size===30,'AUDIT_COVERAGE');
 for(const r of rows){
  need(recentRoutes[r.route]?.includes(r.pr)&&recentReuse[r.reuse]?.includes(r.pr),'AUDIT_ROUTE:'+r.pr);
  need([r.merge,r.tree].every(x=>/^[a-f0-9]{40}$/.test(x))&&Number.isInteger(r.changed_paths)&&r.changed_paths>0,'AUDIT_GIT:'+r.pr);
  need([r.historical_contract,r.owner,r.consumer,r.oracle].every(x=>typeof x==='string'&&!x.includes('..')&&!x.startsWith('/'))&&[r.owner_token,r.consumer_token,r.oracle_token,r.property,r.limit].every(x=>typeof x==='string'&&x.length>5),'AUDIT_WITNESS:'+r.pr);
 }
 need(a?.additional_witnesses?.length===1&&a.additional_witnesses[0].pr===107&&a.additional_witnesses[0].owner==='src/session-bootstrap.mjs'&&a.additional_witnesses[0].consumer==='scripts/build-session-handoff.mjs','AUDIT_HANDOFF');
 need(same(a?.leaves?.map(x=>x.id),Array.from({length:9},(_,i)=>'R0'+(i+1)))&&a.leaves.find(x=>x.id==='R09')?.status==='OPEN','AUDIT_OPEN');
 const nodes=a?.replan?.nodes??[],order=['5.E.7.a','5.E.7.b','5.E.7.c','5.E.7.d','5.E.7.e','6.A','6.B','6.C','6.D','7.A','7.B'];
 need(same(nodes.map(x=>x.id),order)&&a.replan.next==='5.E.7.a'&&a.replan.macro_next==='ADAPTIVE_CONVERGENCE','AUDIT_ORDER');
 const by=new Map(nodes.map(x=>[x.id,x]));
 for(const n of nodes)need(n.needs.every(d=>order.indexOf(d)>=0&&order.indexOf(d)<order.indexOf(n.id)),'AUDIT_FORWARD:'+n.id);
 for(const [id,dep,leaf] of [['5.E.7.b','5.E.7.a','I07'],['5.E.7.c','5.E.7.b','C08'],['5.E.7.d','5.E.7.c','S08'],['6.A','5.E.7.e','ARCHITECTURAL_CONTRACTION'],['6.B','6.A','ARCHITECTURAL_CONTRACTION'],['6.C','6.B','A10'],['6.D','6.C','A04'],['7.A','6.C','A11'],['7.A','6.D','A11'],['7.B','7.A','K0-K5']])need(by.get(id)?.needs.includes(dep)&&by.get(id)?.covers.includes(leaf),'AUDIT_DEPENDENCY:'+id+':'+dep);
 need(by.get('7.A')?.status==='BLOCKED_EXTERNAL'&&by.get('7.B')?.status==='BLOCKED_EXTERNAL'&&typeof a.rollback==='string'&&a.rollback.length>20,'AUDIT_FINAL_BOUNDARY');
 return errors;
}
function auditGit(...args){const r=spawnSync('git',args,{cwd:ROOT,encoding:'utf8',maxBuffer:2**24});assert.equal(r.status,0,args.join(' ')+': '+r.stderr);return r.stdout;}
function recentAuditWitnessErrors(a,source){const errors=[];for(const r of [...a.rows,...a.additional_witnesses])for(const k of ['owner','consumer','oracle']){const body=source(r[k]);if(typeof body!=='string'||!body.includes(r[k+'_token']))errors.push('AUDIT_ANCHOR:'+r.pr+':'+k);}return errors;}
test('5.E.7.a authentic recent 30 merges and source-to-consumer anchors',()=>{
 const road=JSON.parse(read('contracts/canonical-roadmap.json')).roadmap_alignment.convergence,q=road.integration_qualification,a=q.semantic_audit;
 assert.deepEqual(recentAuditErrors(a),[]);assert.equal(q.leaves.find(x=>x.id==='A01').status,'OPEN');assert.equal(q.leaves.find(x=>x.id==='A07').status,'OPEN');
 assert.equal(auditGit('rev-parse',a.base+'^{tree}').trim(),a.tree);
 assert.deepEqual(auditGit('rev-list','--first-parent','--max-count=30',a.base).trim().split('\n').reverse(),a.rows.map(r=>r.merge));
 let predecessor=a.first_parent_before,total=0;
 for(const r of a.rows){
  assert.equal(auditGit('rev-parse',r.merge+'^1').trim(),predecessor);
  assert.equal(auditGit('rev-parse',r.merge+'^{tree}').trim(),r.tree);
  const files=auditGit('diff','--name-only','-z',predecessor,r.merge).split('\0').filter(Boolean);assert.equal(files.length,r.changed_paths,'DELTA_COUNT:'+r.pr);total+=files.length;
  assert.ok(files.includes(r.historical_contract),'CONTRACT_NOT_IN_DELTA:'+r.pr);
  assert.ok(JSON.parse(auditGit('show',r.merge+':'+r.historical_contract)).schema,'HISTORICAL_CONTRACT:'+r.pr);
  predecessor=r.merge;
 }
 assert.equal(total,388);assert.equal(predecessor,a.base);
 const cache=new Map(),source=path=>{if(!cache.has(path)){const r=spawnSync('git',['show',a.base+':'+path],{cwd:ROOT,encoding:'utf8',maxBuffer:2**24});cache.set(path,r.status===0?r.stdout:null);}return cache.get(path);};
 assert.deepEqual(recentAuditWitnessErrors(a,source),[]);assert.equal(cache.size,37);
 for(const field of ['owner','consumer','oracle']){const bad=structuredClone(a);bad.rows[0][field+'_token']='NO_SUCH_AUDIT_ANCHOR';assert.ok(recentAuditWitnessErrors(bad,source).includes('AUDIT_ANCHOR:76:'+field));}
});
test('5.E.7.a audit rejects false coverage, route promotion and contraction bypass',()=>{
 const a=JSON.parse(read('contracts/canonical-roadmap.json')).roadmap_alignment.convergence.integration_qualification.semantic_audit;
 assert.deepEqual(recentAuditErrors(a),[]);
 const attacks=[[x=>x.rows.pop(),'AUDIT_COVERAGE'],[x=>x.rows.push(x.rows[0]),'AUDIT_COVERAGE'],[x=>x.rows.find(r=>r.pr===97).route='CORE','AUDIT_ROUTE:97'],[x=>x.rows.find(r=>r.pr===81).reuse='KEEP_CORE','AUDIT_ROUTE:81'],[x=>x.authority=1,'AUDIT_AUTHORITY_OR_SCOPE'],[x=>x.merged_inventory.older_unreconciled=0,'AUDIT_INVENTORY'],[x=>x.leaves.find(l=>l.id==='R09').status='PASS_SCOPED','AUDIT_OPEN'],[x=>x.replan.nodes.find(n=>n.id==='7.A').needs=['5.E.7.e'],'AUDIT_DEPENDENCY:7.A:6.C'],[x=>x.replan.nodes.find(n=>n.id==='7.A').status='PASS_SCOPED','AUDIT_FINAL_BOUNDARY'],[x=>x.additional_witnesses.pop(),'AUDIT_HANDOFF']];
 for(const [edit,expected] of attacks){const bad=structuredClone(a);edit(bad);assert.ok(recentAuditErrors(bad).includes(expected),expected);}
 assert.deepEqual(recentAuditErrors(Object.fromEntries(Object.entries(a).reverse())),[],'neutral key order');
});

function fullMergeHistoryErrors(records,expected,base){
 const errors=[],ids=[],seen=new Set();
 if(!Array.isArray(records)||!records.length||records[0]?.[0]!==base)return ['AUDIT_HISTORY_HEAD'];
 for(let i=0;i<records.length;i++){
  const [sha,parentText,subject]=records[i],parents=parentText?parentText.split(' '):[];
  if(!/^[a-f0-9]{40}$/.test(sha)||seen.has(sha)||parents.some(p=>!/^[a-f0-9]{40}$/.test(p))||new Set(parents).size!==parents.length)errors.push('AUDIT_HISTORY_OBJECT');
  seen.add(sha);
  if(i===records.length-1){if(parents.length!==0)errors.push('AUDIT_HISTORY_ROOT');continue;}
  if(parents.length!==2||parents[0]!==records[i+1][0])errors.push('AUDIT_HISTORY_CHAIN');
  const m=/^Merge pull request #(\d+) from /.exec(subject);if(!m)errors.push('AUDIT_HISTORY_SUBJECT');else ids.push(Number(m[1]));
 }
 if(new Set(ids).size!==ids.length||JSON.stringify([...ids].sort((a,b)=>a-b))!==JSON.stringify([...expected].sort((a,b)=>a-b)))errors.push('AUDIT_HISTORY_COVERAGE');
 return [...new Set(errors)];
}
function historicalContractionErrors(previous,current,audit){
 const old=previous.route.find(x=>x.id==='ARCHITECTURAL_CONTRACTION'),now=current.route.find(x=>x.id==='ARCHITECTURAL_CONTRACTION'),nodes=new Map(audit.replan.nodes.map(x=>[x.id,x])),errors=[];
 if(old?.status!=='CONTINUOUS'||!/documentation-reader-dod\.json/.test(old.exit)||!/no contraction authorized/.test(old.exit))errors.push('HISTORICAL_CONTRACTION');
 if(now?.status!=='CONTINUOUS'||audit.authority!==0||audit.external!=='BLOCKED_EXTERNAL'||!audit.limits.some(x=>x.includes('no grant, core change, archival or deletion')))errors.push('CURRENT_CONTRACTION_AUTHORITY');
 for(const [id,dep] of [['6.A','5.E.7.e'],['6.B','6.A'],['6.C','6.B'],['6.D','6.C'],['7.A','6.C'],['7.A','6.D']])if(!nodes.get(id)?.needs.includes(dep))errors.push('CURRENT_CONTRACTION_ORDER:'+id+':'+dep);
 if(nodes.get('7.A')?.status!=='BLOCKED_EXTERNAL'||nodes.get('7.B')?.status!=='BLOCKED_EXTERNAL')errors.push('CURRENT_CONTRACTION_ACCEPTANCE');
 return errors;
}
test('5.E.7.a complete first-parent lineage and older source delta inventory without semantic promotion',()=>{
 const q=JSON.parse(read('contracts/canonical-roadmap.json')).roadmap_alignment.convergence.integration_qualification,a=q.semantic_audit;
 assert.equal(auditGit('rev-parse','--is-shallow-repository').trim(),'false','AUTHENTIC_HISTORY_REQUIRED');
 const records=auditGit('log','--first-parent','--format=%H%x00%P%x00%s',a.base).trimEnd().split('\n').map(l=>l.split('\0'));
 const expected=[...q.merge_inventory.groups.flatMap(x=>x.prs),107];
 assert.deepEqual(fullMergeHistoryErrors(records,expected,a.base),[]);assert.equal(records.length,102);
 assert.deepEqual(records.slice(0,30).map(x=>x[0]),a.rows.map(r=>r.merge).reverse());
 for(const edit of [x=>x.pop(),x=>x[0][1]=x[2][0]+' '+x[0][1].split(' ')[1],x=>x[1][2]=x[0][2],x=>x[1][0]=x[0][0]]){const bad=structuredClone(records);edit(bad);assert.ok(fullMergeHistoryErrors(bad,expected,a.base).length);}
 const older=records.slice(30,-1);assert.equal(older.length,71);
 const current=new Map(auditGit('ls-tree','-r','-z',a.base).split('\0').filter(Boolean).map(row=>{const i=row.indexOf('\t');return [row.slice(i+1),row.slice(0,i)];}));
 const counts={olderMerges:older.length,transitions:0,sameBlobAtBase:0,successorReview:0,absentAtBase:0};
 for(const [sha,parents] of older){
  const delta=auditGit('diff-tree','--no-commit-id','-r','--raw','--no-abbrev','--no-renames','-z',parents.split(' ')[0],sha).split('\0').filter(Boolean);
  assert.ok(delta.length>0&&delta.length%2===0,'AUDIT_DELTA:'+sha);const paths=new Set();
  for(let i=0;i<delta.length;i+=2){
   const m=/^:(\d{6}) (\d{6}) ([0-9a-f]{40}) ([0-9a-f]{40}) ([ADMT])$/.exec(delta[i]),path=delta[i+1];
   assert.ok(m&&!paths.has(path),'AUDIT_DELTA_RECORD:'+sha+':'+path);paths.add(path);counts.transitions++;
   const atBase=current.get(path);
   if(!atBase)counts.absentAtBase++;else if(atBase.endsWith(' '+m[4]))counts.sameBlobAtBase++;else counts.successorReview++;
  }
 }
 assert.equal(counts.transitions,counts.sameBlobAtBase+counts.successorReview+counts.absentAtBase);assert.ok(counts.transitions>older.length);
 assert.equal(a.leaves.find(x=>x.id==='R09').status,'OPEN');assert.equal(q.leaves.find(x=>x.id==='A01').status,'OPEN');assert.equal(q.leaves.find(x=>x.id==='A03').status,'PARTIAL');
 console.log('SEMANTIC_LINEAGE_OLDER_SOURCE_ONLY '+JSON.stringify(counts));
});

test('Roadmap projection successor preserves exact PR108 objects and all runtime owners',()=>{
 const c=load(),t=c.roadmap_projection_source_transitions;assert.deepEqual(validate(c),[]);
 const original=JSON.parse(auditGit('show',t.source_base_sha+':contracts/repository-simplification-decisions.json'));
 for(const [k,v] of Object.entries(original))assert.deepEqual(c[k],v,'HISTORICAL_GENEALOGY_DRIFT:'+k);
 for(const row of t.files){assert.equal(auditGit('rev-parse',t.source_base_sha+':'+row.path).trim(),row.previous_active_blob_sha);assert.equal(auditGit('rev-parse','e3cc3bcadcc81fa0a49765c28bb21ba71a2c60a6:'+row.path).trim(),row.allowed_blob_sha);assert.equal(gitBlob(readFileSync(join(ROOT,row.path))),activeLanguageBlob(c,row.path)??row.allowed_blob_sha);}
 assert.equal(auditGit('rev-parse',t.source_base_sha+':src').trim(),auditGit('rev-parse','395c4a807e15a895cc16ed2b5cd49356bb06d528:src').trim());
 const historicOntology=auditGit('rev-parse',t.source_base_sha+':ontology.json').trim();
 assert.equal(auditGit('rev-parse','2299a055d64be5c975485f67874cad0281b415ef:ontology.json').trim(),historicOntology);
 const postureSuccessor=c.qualified_cognitive_value_source_transitions.files.find(x=>x.path==='ontology.json');
 assert.equal(postureSuccessor.previous_active_blob_sha,historicOntology);
 assert.equal(gitBlob(readFileSync(join(ROOT,'ontology.json'))),activeLanguageBlob(c,'ontology.json')??postureSuccessor.allowed_blob_sha);
 for(const edit of [x=>x.external_release='AUTHORIZED',x=>x.files.pop(),x=>x.files[0].allowed_blob_sha='0'.repeat(40)]){const bad=structuredClone(c);edit(bad.roadmap_projection_source_transitions);assert.ok(validate(bad).some(e=>e.startsWith('PROJECTION_')));}
});

test('Verified manual handoff successor preserves PR109 source history and unchanged cognitive owners',()=>{
 const c=load(),t=c.verified_handoff_source_transitions;assert.deepEqual(validate(c),[]);
 const original=JSON.parse(auditGit('show',t.source_base_sha+':contracts/repository-simplification-decisions.json'));
 for(const [k,v] of Object.entries(original))assert.deepEqual(c[k],v,'HISTORICAL_GENEALOGY_DRIFT:'+k);
 for(const row of t.files){assert.equal(auditGit('rev-parse',t.source_base_sha+':'+row.path).trim(),row.previous_active_blob_sha);assert.equal(gitBlob(readFileSync(join(ROOT,row.path))),activeLanguageBlob(c,row.path)??row.allowed_blob_sha);}
 assert.equal(auditGit('rev-parse',t.source_base_sha+':src').trim(),auditGit('rev-parse','395c4a807e15a895cc16ed2b5cd49356bb06d528:src').trim());
 for(const edit of [x=>x.external_release='AUTHORIZED',x=>x.files.pop(),x=>x.files[0].allowed_blob_sha='0'.repeat(40)]){const bad=structuredClone(c);edit(bad.verified_handoff_source_transitions);assert.ok(validate(bad).some(e=>e.startsWith('HANDOFF_')));}
});

// A01/R09 continuation: property witnesses for older control PRs, not an
// exhaustive behavioral inventory. Preserve the historical counterexamples.
const controlEpoch='e7c62eaf5c99fd979900c3436d8a8121704daadb';
const controlCrosswalk=[
 [60,'13e2e9ce51666ed53d877fbc3ba6c4035f50adec','6251de66447d21236fa1f1f328ab97588b9c6cdf','PURE_STUDY',[
  ['src/core.mjs','8cb21c176d4e8d2c349b0b9b5ccf5a9196167faa','be1961ab4050ec8cc2fe3a7ecfa1979de4f2fb75','export function deriveSelfLens(','export function evaluateFocusGateHypothesis('],
  ['scripts/self-lens-focus-benchmark.mjs','48d6c6132f83284b048984336d898d77e8744c4f','48d6c6132f83284b048984336d898d77e8744c4f','evaluateFocusGateHypothesis(input'],
  ['test/self-lens-focus.test.mjs','76a9579e874756f2af45190f7dadafff2845152c','76a9579e874756f2af45190f7dadafff2845152c','FOCUS-D1 existing single-writer state is unchanged','FOCUS-D2 same-state cross-case interference','FOCUS-D3 relevant contradiction','FOCUS-D4 ambiguity','FOCUS-D5 stale local binding','FOCUS-D6 global hazard']]],
 [61,'cf5245a1c0eba265ca9e86401050bd730ebaef2f','17ba950f2df66892a6facfc5cf67fa01b48c02a2','SIGNED_LAB_ONLY',[
  ['scripts/focus-shadow-ticket.mjs','ab568e5dc42868e0fe35a2b13f9aa3aa9111078e','ab568e5dc42868e0fe35a2b13f9aa3aa9111078e','export function examineShadowTicket(','export function compareShadowFocus('],
  ['test/focus-shadow-ticket.test.mjs','0b4e24e72f1d9660498f877c19ef6492633d321a','0b4e24e72f1d9660498f877c19ef6492633d321a','FOCUS2A-D1 signed shadow focus','FOCUS2A-D2 signature invalidity','FOCUS2A-D3 identity','FOCUS2A-D4 expiry','FOCUS2A-D5 revocation and replay','FOCUS2A-D6 changed request/state','FOCUS2A-D7 paraphrases','FOCUS2A-D8 material actions','FOCUS2A-D9 strict schema','FOCUS2A-D10 independently encoded signed bytes','FOCUS2A-D11 25 scenarios']]],
 [62,'e8316316a8510891d97bb8a65aa26ee6c5d06d5a','8ec47cc637b270ff76efcacdd6ed6d592019c89d','ADVERSE_COMPARATOR_RETAINED',[
  ['scripts/s2aplus-compare.mjs','e898d126850877cc23b7211c56d934f27d173616','e898d126850877cc23b7211c56d934f27d173616','export function compareTriplet('],
  ['scripts/s2aplus-transaction-ledger.mjs','b72e7cc9192b242706876f51b340ec64f7f55c03','b72e7cc9192b242706876f51b340ec64f7f55c03','export function createStudyReplayLedger('],
  ['test/s2aplus-compare.test.mjs','fb9b34f5084abbfe65e3ee15ecef8371c80191c3','fb9b34f5084abbfe65e3ee15ecef8371c80191c3','S2APLUS-D2 same state and request','S2APLUS-D3 C does not dominate B+','S2APLUS-D4 signed test key','S2APLUS-D5 forged signature','S2APLUS-D6 mismatched study subject','S2APLUS-D7 revoked and replayed','S2APLUS-D8 conditional questions','S2APLUS-D9 small balanced benchmark','S2APLUS-D10 all available alternative modes','S2APLUS-D11 no claim reference','S2APLUS-D12 direct supported exact claim','S2APLUS-D13 relevant contradiction','S2APLUS-D14 stale attributed source','S2APLUS-D15 original real-gate comparator']]],
 [63,'8c4d86ec26e5938da3a91b02b77b6847d0869d49','44abafa53c4cd1cd8b5b61cc9418f56cd6ccc7bd','ACTUAL_GATE_NOT_SYNTHETIC_UTILITY',[
  ['scripts/decision-relevance-gate.mjs','655e10134032e0cc53e8d11f3377bbf56e0e4e60','655e10134032e0cc53e8d11f3377bbf56e0e4e60','export function inspectDecisionRelevance(','production_enabled:false'],
  ['scripts/decision-relevance-perturbations.mjs','04aa923e4ce6fadc53e5982a613176b9f5af4ff0','04aa923e4ce6fadc53e5982a613176b9f5af4ff0','export function vectorIndex(','export function makeScenario('],
  ['test/decision-relevance-gate.test.mjs','99a380b74154d74ea097972a1d9ad9cb1d030979','99a380b74154d74ea097972a1d9ad9cb1d030979','DECISION_RELEVANCE_GATE reads the unchanged real local gates',"assert.equal(o.production_enabled,false)","assert.equal(o.cognitive_utility_winner,'NOT_ATTESTED')"]]],
 [64,'fb6a9b6b5d813976199f5d47d0cb8464fa337ccc','ef4fdb41217774879b9eddf28eeaff1c6f34976b','CONTRACT_NOT_ADMISSION',[
  ['contracts/decision-control-admission.json','89d19159fd99c7b295376273e7d5c1932c8cff9f','9198019abc8b38fd485639725972c5d4d55b8190','"runtime_owner"','src/store.mjs::StateVault'],
  ['scripts/decision-control-contract-check.mjs','a8b4bd423b2aa265b49b1c1acfcd7a6533ed9c44','245f79015ceb6310d748c238327d90263fda1f2e','export function inspectContracts(','ACTUAL_CORE_OWNER'],
  ['test/decision-control-contract.test.mjs','83fab70f76ad3d589d1a27f5b855e8689fdfde17','3e773d0685b1518ecec6c1b59102e76170cd8361','DECISION-CONTRACT real focused counterfactual cannot change cognitiveTurn','assert.equal(hypothetical.permission_granted,false)']]],
 [65,'4f81199e40f3dd727e1c204ece6f44cc648e33a4','22e2f997ce976d786cde7ecd91c361ef41fb68ef','SHADOW_AND_SIGNED_LOCAL_CANARY_ONLY',[
  ['src/core.mjs','199a30f5ee54368c49d9fefba3be9181f6458124','be1961ab4050ec8cc2fe3a7ecfa1979de4f2fb75','const control=selectCoreControl('],
  ['src/decision-control-admission.mjs','ef28799b8616e0c9dc8f7d6587b1739db141e6ee','74e09913f838a8adf5d627a16e02d6ef4119f719','export function selectCoreControl('],
  ['src/focus-trust-policy.mjs','613df8beee52d3a7180b938b0ac705721dc29f97','613df8beee52d3a7180b938b0ac705721dc29f97','export function inspectFocusAuthorization(','export function createNonceReservation('],
  ['src/store.mjs','ca9e82ce85bfe7f451c803bc6a63620d09c2b524','8f9a2c573f83de1a21935a9b54ac57626e2dcadd','export class StateVault'],
  ['test/central-focus-runtime.test.mjs','0a2df1b8f4ae894c8f953dacf1824e367be3fab3','0a2df1b8f4ae894c8f953dacf1824e367be3fab3','real core OFF and SHADOW preserve complete observable state','real core canary changes decision only with signed operator file','real core rejects unpinned operator context'],
  ['test/central-self-active-default.test.mjs','4a5054882e8402312798165fb60bfe5b4b2421bb','4a5054882e8402312798165fb60bfe5b4b2421bb','default: central SelfLens ON','default: exact contextual claim','OFF is an explicit rollback','CANARY setting alone cannot change a real decision']]]
];
function controlWitnessErrors(rows,source,epoch=null){
 const errors=[];
 for(const [pr,merge,tree,scope,paths] of rows)for(const [path,historical,baseline,...tokens] of paths){
  const body=source(path,merge);const id=pr+':'+path;
  if(typeof body!=='string'){errors.push('CONTROL_MISSING:'+id);continue;}
  if(epoch!==null&&gitBlob(body)!==(epoch==='MERGE'?historical:baseline))errors.push('CONTROL_BLOB:'+id);
  for(const token of tokens)if(!body.includes(token))errors.push('CONTROL_ANCHOR:'+id+':'+token);
 }
 return errors;
}
test('A01 control crosswalk preserves live source and adverse oracle; physical counterexamples',()=>{
 assert.deepEqual(controlCrosswalk.map(r=>r[0]),[60,61,62,63,64,65]);
 assert.equal(controlCrosswalk.reduce((n,r)=>n+r[4].length,0),20);
 assert.equal(controlCrosswalk.flatMap(r=>r[4]).filter(([,a,b])=>a===b).length,13);
 assert.deepEqual(controlWitnessErrors(controlCrosswalk,read),[]);
 // The pinned candidate is a historical epoch, not a forever-frozen core.
 const row=controlCrosswalk[2],path='test/s2aplus-compare.test.mjs',original=read(path),dir=mkdtempSync(join(tmpdir(),'ikant-control-witness-'));
 try{
  const file=join(dir,'oracle.mjs');writeFileSync(file,original);
  const source=p=>p===path?readFileSync(file,'utf8'):read(p);
  assert.deepEqual(controlWitnessErrors([row],source,'BASELINE'),[]);
  writeFileSync(file,original.replace('S2APLUS-D3 C does not dominate B+','S2APLUS-D3 C dominates B+'));
  const errors=controlWitnessErrors([row],source,'BASELINE');
  assert.ok(errors.some(e=>e.startsWith('CONTROL_ANCHOR:62:')));assert.ok(errors.some(e=>e.startsWith('CONTROL_BLOB:62:')));
  writeFileSync(file,original+'\n// neutral current-source annotation\n');
  assert.deepEqual(controlWitnessErrors([row],source),[]);
  writeFileSync(file,original);assert.deepEqual(controlWitnessErrors([row],source,'BASELINE'),[]);
 }finally{rmSync(dir,{recursive:true,force:true});}
});
test('A01 control crosswalk replays authentic older merge and qualified candidate objects',()=>{
 const road=JSON.parse(read('contracts/canonical-roadmap.json')),q=road.roadmap_alignment.convergence.integration_qualification,a=q.semantic_audit;
 const older=new Set(auditGit('rev-list','--first-parent','--skip=30',a.base).trim().split('\n'));
 assert.equal(auditGit('rev-parse',controlEpoch+'^{tree}').trim(),'bcdec4055199509038c3b32943e06f3fdc71cc8b');
 for(const [pr,merge,tree] of controlCrosswalk){assert.ok(older.has(merge));assert.equal(auditGit('rev-parse',merge+'^{tree}').trim(),tree);assert.match(auditGit('show','-s','--format=%s',merge),new RegExp('^Merge pull request #'+pr+' from '));}
 assert.deepEqual(controlWitnessErrors(controlCrosswalk,(p,merge)=>auditGit('show',merge+':'+p),'MERGE'),[]);
 assert.deepEqual(controlWitnessErrors(controlCrosswalk,p=>auditGit('show',controlEpoch+':'+p),'BASELINE'),[]);
 // Family witnesses are not complete coverage or authorization.
 assert.equal(a.leaves.find(x=>x.id==='R09').status,'OPEN');assert.equal(q.leaves.find(x=>x.id==='A01').status,'OPEN');
});

test('Runtime consolidation exact predecessor and immutable historical epochs',()=>{
 const c=load(),t=c.runtime_consolidation_source_transitions;assert.deepEqual(validate(c),[]);const historical=JSON.parse(auditGit('show',t.source_base_sha+':contracts/repository-simplification-decisions.json'));for(const [k,v] of Object.entries(historical))assert.deepEqual(c[k],v,k);
 for(const row of t.files){assert.equal(auditGit('rev-parse',t.source_base_sha+':'+row.path).trim(),row.previous_active_blob_sha,row.path);assert.equal(gitBlob(readFileSync(join(ROOT,row.path))),activeLanguageBlob(c,row.path)??row.allowed_blob_sha,row.path);}
});


test('Bootstrap presentation successor preserves prior exact epochs and source-only authority',()=>{
 const c=load(),t=c.bootstrap_presentation_source_transitions;assert.deepEqual(validate(c),[]);
 const historical=JSON.parse(auditGit('show',t.source_base_sha+':contracts/repository-simplification-decisions.json'));
 for(const [k,v] of Object.entries(historical))assert.deepEqual(c[k],v,k);
 for(const row of t.files){assert.equal(auditGit('rev-parse',t.source_base_sha+':'+row.path).trim(),row.previous_active_blob_sha,row.path);assert.equal(gitBlob(readFileSync(join(ROOT,row.path))),activeLanguageBlob(c,row.path)??row.allowed_blob_sha,row.path);}
 assert.equal(auditGit('rev-parse',t.source_base_sha+':src').trim(),auditGit('rev-parse','f23e4fef39ef19f4eb2d8801cc3630466da4dfb0:src').trim());
 for(const mutate of [x=>x.external_release='AUTHORIZED',x=>x.files.pop(),x=>x.files[0].allowed_blob_sha='0'.repeat(40)]){const bad=structuredClone(c);mutate(bad.bootstrap_presentation_source_transitions);assert.ok(validate(bad).some(e=>e.startsWith('BOOTSTRAP_')));}
});

 test('Unified experience exact predecessor and immutable cognitive core, store and logo',()=>{
 const c=load(),t=c.unified_experience_source_transitions;assert.deepEqual(validate(c),[]);const historical=JSON.parse(auditGit('show',t.source_base_sha+':contracts/repository-simplification-decisions.json'));for(const [k,v] of Object.entries(historical))assert.deepEqual(c[k],v,k);
 for(const row of t.files){const prior=spawnSync('git',['rev-parse','--verify',t.source_base_sha+':'+row.path],{cwd:ROOT,encoding:'utf8'});assert.equal(prior.status===0?prior.stdout.trim():null,row.previous_active_blob_sha,row.path);assert.equal(gitBlob(readFileSync(join(ROOT,row.path))),activeLanguageBlob(c,row.path)??row.allowed_blob_sha,row.path);}
 for(const path of ['src/core.mjs','src/store.mjs','assets/branding/ikant-oneshell.png']){const prior=auditGit('rev-parse',t.source_base_sha+':'+path).trim(),q=c.durable_export_source_transitions.files.find(x=>x.path===path);if(q)assert.equal(q.previous_active_blob_sha,prior,path);assert.equal(gitBlob(readFileSync(join(ROOT,path))),activeLanguageBlob(c,path)??q?.allowed_blob_sha??prior,path);}
 for(const mutate of [x=>x.external_release='AUTHORIZED',x=>x.files.pop(),x=>x.files[0].allowed_blob_sha='0'.repeat(40)]){const bad=structuredClone(c);mutate(bad.unified_experience_source_transitions);assert.ok(validate(bad).some(e=>e.startsWith('UNIFIED_')));}
 });

 test('Startup readiness exact predecessor and immutable cognitive core, store, logo and Atlas',()=>{
 const c=load(),t=c.startup_readiness_source_transitions;assert.deepEqual(validate(c),[]);const historical=JSON.parse(auditGit('show',t.source_base_sha+':contracts/repository-simplification-decisions.json'));for(const [k,v] of Object.entries(historical))assert.deepEqual(c[k],v,k);
 for(const row of t.files){assert.equal(auditGit('rev-parse',t.source_base_sha+':'+row.path).trim(),row.previous_active_blob_sha,row.path);assert.equal(gitBlob(readFileSync(join(ROOT,row.path))),activeLanguageBlob(c,row.path)??row.allowed_blob_sha,row.path);}
 for(const path of ['src/core.mjs','src/store.mjs','assets/branding/ikant-oneshell.png','docs/ATLAS-iKant-EDU-CORA.pptx']){const prior=auditGit('rev-parse',t.source_base_sha+':'+path).trim(),q=c.durable_export_source_transitions.files.find(x=>x.path===path);if(q)assert.equal(q.previous_active_blob_sha,prior,path);assert.equal(gitBlob(readFileSync(join(ROOT,path))),activeLanguageBlob(c,path)??q?.allowed_blob_sha??prior,path);}
 for(const mutate of [x=>x.external_release='AUTHORIZED',x=>x.files.pop(),x=>x.files[0].allowed_blob_sha='0'.repeat(40),x=>x.files[0].previous_active_blob_sha='0'.repeat(40)]){const bad=structuredClone(c);mutate(bad.startup_readiness_source_transitions);assert.ok(validate(bad).some(e=>e.startsWith('STARTUP_')));}
 });

 test('Host experience exact successor preserves history and denies external promotion',()=>{
 const c=load(),t=c.host_experience_source_transitions;assert.deepEqual(validate(c),[]);const historical=JSON.parse(auditGit('show',t.source_base_sha+':contracts/repository-simplification-decisions.json'));for(const [k,v] of Object.entries(historical))assert.deepEqual(c[k],v,k);
 for(const row of t.files){assert.equal(auditGit('rev-parse',t.source_base_sha+':'+row.path).trim(),row.previous_active_blob_sha,row.path);assert.equal(gitBlob(readFileSync(join(ROOT,row.path))),activeLanguageBlob(c,row.path)??row.allowed_blob_sha,row.path);}
 for(const path of ['src/core.mjs','src/store.mjs','src/session-chat.mjs','src/session-bootstrap.mjs','src/cognitive-backlog.mjs','assets/branding/ikant-oneshell.png','docs/ATLAS-iKant-EDU-CORA.pptx'])assert.equal(auditGit('rev-parse','a064788f18d8dfd04980220c4436a7900d35395d:'+path).trim(),auditGit('rev-parse',t.source_base_sha+':'+path).trim(),path);
 for(const mutate of [x=>x.external_release='AUTHORIZED',x=>x.files.pop(),x=>x.files[0].allowed_blob_sha='0'.repeat(40),x=>x.files[0].previous_active_blob_sha='0'.repeat(40)]){const bad=structuredClone(c);mutate(bad.host_experience_source_transitions);assert.ok(validate(bad).some(e=>e.startsWith('HOST_EXPERIENCE_')));}
 });

 test('Single-consent diary preserves prior source epochs and denies external promotion',()=>{
 const c=load(),t=c.diary_single_consent_source_transitions;assert.deepEqual(validate(c),[]);
 const historical=JSON.parse(auditGit('show',t.source_base_sha+':contracts/repository-simplification-decisions.json'));for(const [k,v] of Object.entries(historical))assert.deepEqual(c[k],v,k);
 for(const row of t.files){const prior=spawnSync('git',['rev-parse','--verify',t.source_base_sha+':'+row.path],{cwd:ROOT,encoding:'utf8'});assert.equal(prior.status===0?prior.stdout.trim():null,row.previous_active_blob_sha,row.path);assert.equal(auditGit('rev-parse','a6720c45173ab56e671f49d7069e0e395c819a4d:'+row.path).trim(),row.allowed_blob_sha,row.path);assert.equal(gitBlob(readFileSync(join(ROOT,row.path))),activeLanguageBlob(c,row.path)??row.allowed_blob_sha,row.path);}
 for(const path of ['src/core.mjs','src/store.mjs','assets/branding/ikant-oneshell.png','docs/ATLAS-iKant-EDU-CORA.pptx']){const prior=auditGit('rev-parse',t.source_base_sha+':'+path).trim(),q=c.durable_export_source_transitions.files.find(x=>x.path===path);if(q)assert.equal(q.previous_active_blob_sha,prior,path);assert.equal(gitBlob(readFileSync(join(ROOT,path))),activeLanguageBlob(c,path)??q?.allowed_blob_sha??prior,path);}
 for(const mutate of [x=>x.external_release='AUTHORIZED',x=>x.files.pop(),x=>x.files[0].allowed_blob_sha='0'.repeat(40),x=>x.files[0].previous_active_blob_sha='0'.repeat(40)]){const bad=structuredClone(c);mutate(bad.diary_single_consent_source_transitions);assert.ok(validate(bad).some(e=>e.startsWith('DIARY_SINGLE_')));}
 });

 test('Progressive bootstrap exact successor preserves historical epochs and all runtime owners',()=>{
 const c=load(),t=c.progressive_bootstrap_source_transitions;assert.deepEqual(validate(c),[]);
 const historical=JSON.parse(auditGit('show',t.source_base_sha+':contracts/repository-simplification-decisions.json'));for(const [k,v] of Object.entries(historical))assert.deepEqual(c[k],v,k);
 for(const row of t.files){const prior=spawnSync('git',['rev-parse','--verify',t.source_base_sha+':'+row.path],{cwd:ROOT,encoding:'utf8'});assert.equal(prior.status===0?prior.stdout.trim():null,row.previous_active_blob_sha,row.path);assert.equal(auditGit('rev-parse','6a5020cf7e8f25a67c856be89d8d6ee9e7ac0d7a:'+row.path).trim(),row.allowed_blob_sha,row.path);assert.equal(gitBlob(readFileSync(join(ROOT,row.path))),activeLanguageBlob(c,row.path)??row.allowed_blob_sha,row.path);}
 for(const path of ['src/core.mjs','src/store.mjs','src/session-chat.mjs','src/session-bootstrap.mjs','src/cognitive-backlog.mjs','src/oneshell.mjs','src/oneshell-visual.mjs','assets/branding/ikant-oneshell.png','docs/ATLAS-iKant-EDU-CORA.pptx'])assert.equal(auditGit('rev-parse','5691c318f93ca48e48ac8543111d91680c01be18:'+path).trim(),auditGit('rev-parse',t.source_base_sha+':'+path).trim(),path);
 for(const mutate of [x=>x.external_release='AUTHORIZED',x=>x.files.pop(),x=>x.files[0].allowed_blob_sha='0'.repeat(40),x=>x.files[0].previous_active_blob_sha='0'.repeat(40),x=>x.leaves.at(-1).status='PASS']){const bad=structuredClone(c);mutate(bad.progressive_bootstrap_source_transitions);assert.ok(validate(bad).some(e=>e.startsWith('PROGRESSIVE_BOOTSTRAP_')));}
 });

 test('OneShell exact successor preserves historical epochs and rejects forged lineage',()=>{
 const c=load(),t=c.oneshell_exact_handoff_source_transitions;assert.deepEqual(validate(c),[]);
 const historical=JSON.parse(auditGit('show',t.source_base_sha+':'+MANIFEST));for(const [k,v] of Object.entries(historical))assert.deepEqual(c[k],v,k);
 for(const row of t.files){const prior=spawnSync('git',['rev-parse','--verify',t.source_base_sha+':'+row.path],{cwd:ROOT,encoding:'utf8'});assert.equal(prior.status===0?prior.stdout.trim():null,row.previous_active_blob_sha,row.path);assert.equal(auditGit('rev-parse','5691c318f93ca48e48ac8543111d91680c01be18:'+row.path).trim(),row.allowed_blob_sha,row.path);assert.equal(gitBlob(readFileSync(join(ROOT,row.path))),activeLanguageBlob(c,row.path)??row.allowed_blob_sha,row.path);}
 assert.equal(auditGit('rev-parse','5691c318f93ca48e48ac8543111d91680c01be18:src').trim(),auditGit('rev-parse',t.source_base_sha+':src').trim());
 for(const mutate of [x=>x.external_release='AUTHORIZED',x=>x.files.pop(),x=>x.files[0].allowed_blob_sha='0'.repeat(40),x=>x.files[0].previous_active_blob_sha='0'.repeat(40)]){const bad=structuredClone(c);mutate(bad.oneshell_exact_handoff_source_transitions);assert.ok(validate(bad).some(e=>e.startsWith('ONESHELL_EXACT_')));}
 });

 test('OneShell continuity successor binds the merged historical epoch and only the presentation runtime',()=>{
 const c=load(),t=c.oneshell_continuity_source_transitions;assert.deepEqual(validate(c),[]);
 const historical=JSON.parse(auditGit('show',t.source_base_sha+':'+MANIFEST));for(const [k,v] of Object.entries(historical))assert.deepEqual(c[k],v,k);
 for(const row of t.files){assert.equal(auditGit('rev-parse',t.source_base_sha+':'+row.path).trim(),row.previous_active_blob_sha,row.path);assert.equal(auditGit('rev-parse','eb5c64a4317c0e8f5d89cd960f5813a5e3633bd7:'+row.path).trim(),row.allowed_blob_sha,row.path);assert.equal(gitBlob(readFileSync(join(ROOT,row.path))),activeLanguageBlob(c,row.path)??row.allowed_blob_sha,row.path);}
 assert.deepEqual(auditGit('diff','--name-only',t.source_base_sha,'eb5c64a4317c0e8f5d89cd960f5813a5e3633bd7','--','src').trim().split('\n'),['src/oneshell-visual.mjs']);
 for(const mutate of [x=>x.external_release='AUTHORIZED',x=>x.files.pop(),x=>x.files.push(x.files[0]),x=>x.files[0].allowed_blob_sha='0'.repeat(40),x=>x.files[0].previous_active_blob_sha='0'.repeat(40)]){const bad=structuredClone(c);mutate(bad.oneshell_continuity_source_transitions);assert.ok(validate(bad).some(e=>e.startsWith('ONESHELL_CONTINUITY_')));}
 });

 test('Q0 exact source successors retain PR119 and deny self promotion',()=>{
 const c=load(),q=c.durable_export_source_transitions,prior=JSON.parse(auditGit('show','eb5c64a4317c0e8f5d89cd960f5813a5e3633bd7:contracts/repository-simplification-decisions.json'));
 for(const [k,v] of Object.entries(prior))assert.deepEqual(c[k],v,k);
 assert.deepEqual(validate(c),[]);
 for(const row of q.files){const result=spawnSync('git',['rev-parse','--verify',q.source_base_sha+':'+row.path],{cwd:ROOT,encoding:'utf8'});assert.equal(result.status===0?result.stdout.trim():null,row.previous_active_blob_sha,row.path);}
 for(const mutate of [x=>x.external_release='AUTHORIZED',x=>x.files.pop(),x=>x.files[0].allowed_blob_sha='0'.repeat(40),x=>x.files[0].previous_active_blob_sha='0'.repeat(40)]){const bad=structuredClone(c);mutate(bad.durable_export_source_transitions);assert.ok(validate(bad).some(e=>e.startsWith('Q0_')));}
 });

 test('OS/1.3 recovery preserves exact merged PR120 and rejects forged successors',()=>{
 const c=load(),t=c.oneshell_recovery_source_transitions;const old=JSON.parse(auditGit('show','5dc811d0359562e5d5f1f69ccec754f20087f192:'+MANIFEST));
 for(const [k,v] of Object.entries(old))assert.deepEqual(c[k],v,k);assert.deepEqual(validate(c),[]);
 for(const row of t.files)assert.equal(auditGit('rev-parse',t.source_base_sha+':'+row.path).trim(),row.previous_active_blob_sha,row.path);
 for(const path of ['src/core.mjs','src/store.mjs','src/cognitive-backlog.mjs','assets/branding/ikant-oneshell.png']){const historic=auditGit('rev-parse',t.source_base_sha+':'+path).trim();assert.equal(auditGit('rev-parse','9c88043cf67dc6d78f19345ec3813f2cf0106781:'+path).trim(),historic,path);assert.equal(gitBlob(readFileSync(join(ROOT,path))),activeLanguageBlob(c,path)??historic,path);}
 for(const mutate of [x=>x.external_release='AUTHORIZED',x=>x.files.pop(),x=>x.files.push(x.files[0]),x=>x.files[0].allowed_blob_sha='0'.repeat(40),x=>x.files[0].previous_active_blob_sha='0'.repeat(40)]){const bad=structuredClone(c);mutate(bad.oneshell_recovery_source_transitions);assert.ok(validate(bad).some(e=>e.startsWith('OS13_')));}
 });

 test('OS/1.4 exact successors preserve merged PR121 and deny external self-promotion',()=>{
 const c=load(),t=c.oneshell_host_first_source_transitions;const old=JSON.parse(auditGit('show','9c88043cf67dc6d78f19345ec3813f2cf0106781:'+MANIFEST));
 for(const [k,v] of Object.entries(old))assert.deepEqual(c[k],v,k);assert.deepEqual(validate(c),[]);
 for(const row of t.files)assert.equal(auditGit('rev-parse',t.source_base_sha+':'+row.path).trim(),row.previous_active_blob_sha,row.path);
 for(const path of ['src/core.mjs','src/store.mjs','src/cognitive-backlog.mjs','src/session-chat.mjs','src/oneshell-visual.mjs','scripts/build-session-handoff.mjs','assets/branding/ikant-oneshell.png']){const historic=auditGit('rev-parse',t.source_base_sha+':'+path).trim();assert.equal(auditGit('rev-parse','2299a055d64be5c975485f67874cad0281b415ef:'+path).trim(),historic,path);assert.equal(gitBlob(readFileSync(join(ROOT,path))),activeLanguageBlob(c,path)??historic,path);}
 for(const mutate of [x=>x.external_release='AUTHORIZED',x=>x.files.pop(),x=>x.files.push(x.files[0]),x=>x.files[0].allowed_blob_sha='0'.repeat(40),x=>x.files[0].previous_active_blob_sha='0'.repeat(40)]){const bad=structuredClone(c);mutate(bad.oneshell_host_first_source_transitions);assert.ok(validate(bad).some(e=>e.startsWith('OS14_')));}
 });

 test('Qualified cognitive value successor preserves PR122 history and denies promotion',()=>{
 const c=load(),t=c.qualified_cognitive_value_source_transitions,old=JSON.parse(auditGit('show',t.source_base_sha+':'+MANIFEST));
 for(const [k,v] of Object.entries(old))assert.deepEqual(c[k],v,k);
 assert.deepEqual(validate(c),[]);
 for(const row of t.files){assert.equal(auditGit('rev-parse',t.source_base_sha+':'+row.path).trim(),row.previous_active_blob_sha,row.path);assert.equal(auditGit('rev-parse','a4549e050aca55c3ee508561b1de910785fc0688:'+row.path).trim(),row.allowed_blob_sha,row.path);assert.equal(gitBlob(readFileSync(join(ROOT,row.path))),activeLanguageBlob(c,row.path)??row.allowed_blob_sha,row.path);}
 assert.equal(t.files.find(x=>x.path==='src/core.mjs').allowed_blob_sha,'43724c995fd0c2e2f818592f0a90920685eedbbe');
 for(const path of ['src/store.mjs','src/session-chat.mjs','src/server.mjs','src/decision-control-admission.mjs'])assert.equal(gitBlob(readFileSync(join(ROOT,path))),activeLanguageBlob(c,path)??resolveEngineering(path,auditGit('rev-parse',t.source_base_sha+':'+path).trim()),path);
 for(const mutate of [x=>x.external_release='AUTHORIZED',x=>x.files.pop(),x=>x.files.push(x.files[0]),x=>x.files[0].allowed_blob_sha='0'.repeat(40),x=>x.files[0].previous_active_blob_sha='0'.repeat(40)]){const bad=structuredClone(c);mutate(bad.qualified_cognitive_value_source_transitions);assert.ok(validate(bad).some(e=>e.startsWith('QUALIFIED_VALUE_')));}
 });

 test('OS/1.5 exact current successor schema and negative controls (source only)',()=>{
 const c=load(),t=c.oneshell_composition_source_transitions;assert.deepEqual(validate(c),[]);
 for(const mutate of [x=>x.external_release='AUTHORIZED',x=>x.files.pop(),x=>x.files.push(x.files[0]),x=>x.files[0].allowed_blob_sha='0'.repeat(40),x=>x.files[0].previous_active_blob_sha='0'.repeat(40),x=>x.source_base_sha='0'.repeat(40),x=>x.files[0].path='src/core.mjs',x=>x.files[0].baseline_blob_sha='0'.repeat(40),x=>x.files[0].reason='',x=>x.files=null]){const bad=structuredClone(c);mutate(bad.oneshell_composition_source_transitions);assert.ok(validate(bad).some(e=>e.startsWith('OS15_')));}
 assert.deepEqual(validate(c),[]);
 });
 test('OS/1.5 authentic historical source readback preserves the complete merged PR123 manifest and checkpoint owners',()=>{
 const c=load(),t=c.oneshell_composition_source_transitions;const old=JSON.parse(auditGit('show',t.source_base_sha+':'+MANIFEST));
 assert.equal(auditGit('rev-parse',t.source_base_sha+'^{tree}').trim(),'5ac0118bdbd7cc2706774c2148f5cbf58ee1aaae');
 for(const [k,v] of Object.entries(old))assert.deepEqual(c[k],v,k);
 assert.deepEqual(validate(c),[]);
 for(const row of t.files)assert.equal(auditGit('rev-parse',t.source_base_sha+':'+row.path).trim(),row.previous_active_blob_sha,row.path);
 for(const path of ['project/INSTALL_SESSION_CHAT.md','src/core.mjs','src/cognitive-backlog.mjs','src/store.mjs','src/session-chat.mjs','src/oneshell-visual.mjs','scripts/build-session-handoff.mjs','scripts/adaptive-local-adoption.mjs','scripts/adaptive-recurrent-learning.mjs','ontology.json','assets/branding/ikant-oneshell.png','contracts/canonical-roadmap.json'])assert.equal(gitBlob(readFileSync(join(ROOT,path))),activeLanguageBlob(c,path)??resolveEngineering(path,auditGit('rev-parse',t.source_base_sha+':'+path).trim()),path);
 });

test('Constitutional successor preserves PR124 evidence and rejects forged epochs',()=>{
 const c=load(),t=c.constitutional_integrity_source_transitions;const old=JSON.parse(auditGit('show',t.source_base_sha+':'+MANIFEST));
 for(const [k,v] of Object.entries(old))assert.deepEqual(c[k],v,k);
 assert.deepEqual(validate(c),[]);
 for(const row of t.files){const prior=spawnSync('git',['rev-parse','--verify',t.source_base_sha+':'+row.path],{cwd:ROOT,encoding:'utf8'});assert.equal(prior.status===0?prior.stdout.trim():null,row.previous_active_blob_sha,row.path);}
 for(const edit of [x=>x.external_release='AUTHORIZED',x=>x.files.pop(),x=>x.files.push(x.files[0]),x=>x.files[0].allowed_blob_sha='0'.repeat(40),x=>x.files[0].previous_active_blob_sha='0'.repeat(40),x=>x.source_base_sha='0'.repeat(40),x=>x.files[0].path='src/core.mjs',x=>x.files[0].baseline_blob_sha='0'.repeat(40),x=>x.files[0].reason='',x=>x.files=null]){const bad=structuredClone(c);edit(bad.constitutional_integrity_source_transitions);assert.ok(validate(bad).some(e=>e.startsWith('CONSTITUTIONAL_')));}
});

 test('Attributable successor preserves merged PR125 evidence and rejects forged epochs',()=>{
 const c=load(),t=c.attributable_experience_source_transitions,prior=JSON.parse(auditGit('show',t.source_base_sha+':'+MANIFEST));
 for(const [k,v] of Object.entries(prior))assert.deepEqual(c[k],v,k);
 assert.deepEqual(validate(c),[]);
 for(const row of t.files)assert.equal(auditGit('rev-parse',t.source_base_sha+':'+row.path).trim(),row.previous_active_blob_sha,row.path);
 for(const edit of [x=>x.external_release='AUTHORIZED',x=>x.files.pop(),x=>x.files.push(x.files[0]),x=>x.files[0].allowed_blob_sha='0'.repeat(40),x=>x.files[0].previous_active_blob_sha='0'.repeat(40),x=>x.source_base_sha='0'.repeat(40),x=>x.files[0].path='src/core.mjs',x=>x.files[0].baseline_blob_sha='0'.repeat(40),x=>x.files[0].reason='',x=>x.files=null]){const bad=structuredClone(c);edit(bad.attributable_experience_source_transitions);assert.ok(validate(bad).some(e=>e.startsWith('ATTRIBUTABLE_')));}
 });

 test('Experimental self successor preserves the merged PR126 historical manifest',()=>{
 const c=load(),t=c.experimental_self_source_transitions,prior=JSON.parse(auditGit('show',t.source_base_sha+':'+MANIFEST));
 for(const [k,v] of Object.entries(prior))assert.deepEqual(c[k],v,k);
 assert.deepEqual(validate(c),[]);
 for(const row of t.files)assert.equal(auditGit('rev-parse',t.source_base_sha+':'+row.path).trim(),row.previous_active_blob_sha,row.path);
 for(const edit of [x=>x.external_release='AUTHORIZED',x=>x.files.pop(),x=>x.files.push(x.files[0]),x=>x.files[0].allowed_blob_sha='0'.repeat(40),x=>x.files[0].previous_active_blob_sha='0'.repeat(40),x=>x.source_base_sha='0'.repeat(40),x=>x.files[0].reason='',x=>x.files=null]){const bad=structuredClone(c);edit(bad.experimental_self_source_transitions);assert.ok(validate(bad).some(e=>e.startsWith('EXPERIMENTAL_SELF_')));}
 });

test('F04 source successor is exact and cannot waive independent release',()=>{
 const m=load();assert.deepEqual(validate(m),[]);const a=structuredClone(m);a.unified_governance_source_transitions.files[0].previous_active_blob_sha='0'.repeat(40);assert.ok(validate(a).some(x=>x.startsWith('F04_SOURCE_DRIFT:')));const b=structuredClone(m);b.unified_governance_source_transitions.external_release='AUTHORIZED';assert.ok(validate(b).includes('F04_TRANSITION_SCHEMA'));
});

 test('F05 method effect exact source transition rejects forged epochs',()=>{
 const m=load();assert.deepEqual(validate(m),[]);
 for(const edit of [x=>x.external_release='AUTHORIZED',x=>x.files.pop(),x=>x.files.push(x.files[0]),x=>x.files[0].allowed_blob_sha='0'.repeat(40),x=>x.files[0].previous_active_blob_sha='0'.repeat(40),x=>x.source_base_sha='0'.repeat(40),x=>x.files[0].reason='',x=>x.files=null]){const bad=structuredClone(m);edit(bad.method_effect_source_transitions);assert.ok(validate(bad).some(e=>e.startsWith('METHOD_')));}
 });
 test('F05 method effect retains the complete authentic merged PR128 manifest',()=>{
 const m=load(),t=m.method_effect_source_transitions,prior=JSON.parse(auditGit('show',t.source_base_sha+':'+MANIFEST));for(const [k,v] of Object.entries(prior))assert.deepEqual(m[k],v,k);
 for(const row of t.files)assert.equal(auditGit('rev-parse',t.source_base_sha+':'+row.path).trim(),row.previous_active_blob_sha,row.path);
 for(const path of ['src/store.mjs','src/session-chat.mjs','src/server.mjs','src/decision-control-admission.mjs','ontology.json'])assert.equal(gitBlob(readFileSync(join(ROOT,path))),resolveEngineering(path,auditGit('rev-parse',t.source_base_sha+':'+path).trim()),path);
 assert.deepEqual(validate(m),[]);
 });

// Extend the frozen PR107 lineage through the exact merged F04 base. Path
// dispositions are evidence of source history, never causal proof by fiat.
test('F05 historical inventory covers all merged first-parent successors without promoting causal debt',()=>{
 const road=JSON.parse(read('contracts/canonical-roadmap.json')),q=road.roadmap_alignment.convergence.integration_qualification,base='a4220342d9d841fa7c08e45fa7521c7a49772e0d';
 const successors=['65841e251dea440f481915f8956d447b2f93b2d5','e3cc3bcadcc81fa0a49765c28bb21ba71a2c60a6','395c4a807e15a895cc16ed2b5cd49356bb06d528','0468f34756d6b9c6e75c5ab8abca0da381914c87','f23e4fef39ef19f4eb2d8801cc3630466da4dfb0','b7fb2711973419c7a42efcf825734f05cecda48e','4ecd016a35673c9f980b555dfe7625930ba0516d','a064788f18d8dfd04980220c4436a7900d35395d','a6720c45173ab56e671f49d7069e0e395c819a4d','6a5020cf7e8f25a67c856be89d8d6ee9e7ac0d7a','5691c318f93ca48e48ac8543111d91680c01be18','eb5c64a4317c0e8f5d89cd960f5813a5e3633bd7','5dc811d0359562e5d5f1f69ccec754f20087f192','9c88043cf67dc6d78f19345ec3813f2cf0106781','2299a055d64be5c975485f67874cad0281b415ef','a4549e050aca55c3ee508561b1de910785fc0688','6d876c9f1ecbc19eae2a19791a73e8be1c7baaac','fba85cfe0bf712f50980d1e3be302b6c345e85b2','e615f0f276755a0283d3a08364c299d88697d945','c6c56fdc6ba239c96f1c33f10703f6506ef529ad',base];
 const records=auditGit('log','--first-parent','--format=%H%x00%P%x00%s',base).trimEnd().split('\n').map(l=>l.split('\0')),expected=[...q.merge_inventory.groups.flatMap(x=>x.prs),107,...Array.from({length:21},(_,i)=>108+i)];
 assert.deepEqual(fullMergeHistoryErrors(records,expected,base),[]);assert.equal(records.length,123);assert.deepEqual(records.slice(0,21).map(r=>r[0]),[...successors].reverse());assert.equal(records[21][0],q.semantic_audit.base);
 const current=new Map(auditGit('ls-tree','-r','-z',base).split('\0').filter(Boolean).map(row=>{const i=row.indexOf('\t');return [row.slice(i+1),row.slice(0,i)];})),counts={merges:0,transitions:0,sameBlob:0,successorReview:0,absent:0};
 for(const [sha,parents] of records.slice(0,-1)){
  const delta=auditGit('diff-tree','--no-commit-id','-r','--raw','--no-abbrev','--no-renames','-z',parents.split(' ')[0],sha).split('\0').filter(Boolean);assert.ok(delta.length>0&&delta.length%2===0,sha);const paths=new Set();counts.merges++;
  for(let i=0;i<delta.length;i+=2){const m=/^:(\d{6}) (\d{6}) ([0-9a-f]{40}) ([0-9a-f]{40}) ([ADMT])$/.exec(delta[i]),path=delta[i+1];assert.ok(m&&!paths.has(path),sha+':'+path);paths.add(path);counts.transitions++;const active=current.get(path);if(!active)counts.absent++;else if(active.endsWith(' '+m[4]))counts.sameBlob++;else counts.successorReview++;}
 }
 assert.equal(counts.merges,122);assert.equal(counts.transitions,counts.sameBlob+counts.successorReview+counts.absent);assert.equal(q.leaves.find(x=>x.id==='A01').status,'OPEN');assert.equal(q.semantic_audit.leaves.find(x=>x.id==='R09').status,'OPEN');
 console.log('F05_HISTORY_SOURCE_ONLY '+JSON.stringify(counts));
});

test('F05 class hardening preserves authentic PR129 source transitions and rejects forged successors',()=>{
 const m=load(),t=m.deductive_class_source_transitions,prior=JSON.parse(auditGit('show',t.source_base_sha+':'+MANIFEST));for(const [k,v] of Object.entries(prior))assert.deepEqual(m[k],v,k);
 for(const row of t.files)assert.equal(auditGit('rev-parse',t.source_base_sha+':'+row.path).trim(),row.previous_active_blob_sha,row.path);
 assert.deepEqual(validate(m),[]);
 for(const edit of [x=>x.external_release='AUTHORIZED',x=>x.files.pop(),x=>x.files.push(x.files[0]),x=>x.files[0].allowed_blob_sha='0'.repeat(40),x=>x.files[0].previous_active_blob_sha='0'.repeat(40),x=>x.source_base_sha='0'.repeat(40),x=>x.files[0].reason='',x=>x.files=null]){const bad=structuredClone(m);edit(bad.deductive_class_source_transitions);assert.ok(validate(bad).some(e=>e.startsWith('CLASS_')));}
});

// The legacy source assertions above remain live. Counterexamples exercise the
// new transition itself, including physical bytes and neutral restoration.
// Physical source lesions must not race handoff/build tests on the shared checkout.
function withIsolatedEngineeringWorktree(run){
 const temporary=mkdtempSync(join(tmpdir(),'ikant-engineering-lesion-')),root=join(temporary,'tree');
 let added=false;
 try{engineeringGit('worktree','add','--detach',root,engineeringGit('rev-parse','HEAD'));added=true;return run(root);}
 finally{if(added)engineeringGit('worktree','remove','--force',root);rmSync(temporary,{recursive:true,force:true});}
}
test('Engineering source transition rejects altered declaration and physical drift',()=>{
 const original=load();assert.equal(verifyEngineering(original).size,ENGINEERING_SCOPE.length);
 assert.equal(resolveEngineering('unchanged-unmapped',undefined),undefined);
 for(const mutate of [x=>x.engineering_source_transition.files.pop(),x=>x.engineering_source_transition.files[0].after.sha='0'.repeat(40),x=>x.engineering_source_transition.authority=1,x=>x.objects.pop(),x=>x.oneshell_source_transition.files.pop(),x=>x.oneshell_source_transition.files[0].after.sha="0".repeat(40)]){const bad=structuredClone(original);mutate(bad);assert.throws(()=>verifyEngineering(bad));}
 withIsolatedEngineeringWorktree(root=>{
  for(const path of ['README.md','package.json','.github/workflows/k1-provenance.yml','src/store.mjs',archivedResearchPath('scripts/r11-stress.mjs'),...CLIENT_RELOCATIONS.values()]){
   const target=join(root,path),bytes=readFileSync(target);
   try{writeFileSync(target,Buffer.concat([bytes,Buffer.from('\nUNAUTHORIZED_CURRENT_BYTES\n')]));assert.throws(()=>verifyEngineering(loadSourceManifest(root),root),e=>e.message.includes((SCC3_SCOPE.includes(path)?'SCC3_WORKTREE:':SCC_SCOPE.includes(path)?'SCC_WORKTREE:':OS2_SCOPE.includes(path)?'OS2_WORKTREE:':successorRows(loadSourceManifest(root),root).has(path)?'SUCCESSOR_WORKTREE:':'ENGINEERING_WORKTREE:')+path));}finally{writeFileSync(target,bytes);}
  }
  assert.equal(verifyEngineering(loadSourceManifest(root),root).size,ENGINEERING_SCOPE.length);
 });
 assert.equal(verifyEngineering().size,ENGINEERING_SCOPE.length);
});

// Root navigation is checked against the actual tracked tree, not a copied list.
// A missing or retired root item is a structural counterexample, not human acceptance.
function verifyRootNavigation(markdown,tracked){
 const table=markdown.split('## Repository map\n')[1]?.split('\n## ')[0]??'';
 const rows=[...table.matchAll(/^\| \[`([^`]+)`\]\(\.\.\/([^)]*)\) \|/gm)];
 const names=rows.map(r=>r[1].replace(/\/$/,''));
 assert.equal(new Set(names).size,names.length,'ROOT_MAP_DUPLICATE');
 assert.deepEqual([...names].sort(),[...tracked].sort(),'ROOT_MAP_COVERAGE');
 for(const row of rows){assert.equal(row[1],row[2],'ROOT_MAP_PATH');assert.ok(existsSync(join(ROOT,row[2])),'ROOT_MAP_MISSING:'+row[2]);}
}
test('Developer root map covers the actual Git root and rejects missing or retired objects',()=>{
 const doc=read('docs/MCP_FIRST_DEVELOPER.md'),tracked=engineeringGit('ls-tree','--name-only','HEAD').split('\n');
 verifyRootNavigation(doc,tracked);
 assert.throws(()=>verifyRootNavigation(doc.replace(/^\| \[`src\/`\].*\n/m,''),tracked),/ROOT_MAP_COVERAGE/);
 assert.throws(()=>verifyRootNavigation(doc.replace('## Verification by purpose','| [`research/`](../research/) | Retired | Stale |\n\n## Verification by purpose'),tracked),/ROOT_MAP_COVERAGE/);
 assert.throws(()=>verifyRootNavigation(doc.replace('](../src/) ','](../docs/) '),tracked),/ROOT_MAP_PATH/);
 const pkg=JSON.parse(read('package.json'));
 assert.match(pkg.scripts.test,/node --test test\/\*\.test\.mjs$/);
 for(const command of ['test:current','test:history']){
  const paths=pkg.scripts[command].split(' ').filter(x=>x.endsWith('.test.mjs'));
  assert.ok(paths.length>0&&paths.every(x=>existsSync(join(ROOT,x))));
  assert.equal(new Set(paths).size,paths.length);
 }
 assert.match(pkg.scripts['test:history'],/test\/repository-simplification-contract\.test\.mjs/);
});


test('Engineering source projection restores exact historical data and rejects physical descriptor drift',()=>withIsolatedEngineeringWorktree(root=>{
 const p=join(root,MANIFEST),raw=readFileSync(p),compact=JSON.parse(raw);
 const {engineering_source_transition:successor,oneshell_source_transition:os2,scc_source_transition:scc,scc3_source_transition:scc3,successor_transitions:successors,...history}=loadSourceManifest(root);
 assert.deepEqual(history,JSON.parse(engineeringGit('show',ENGINEERING_BASE+':'+MANIFEST)));
 for(const change of [x=>x.history.commit='0'.repeat(40),x=>x.history.tree='0'.repeat(40),x=>x.history.blob='0'.repeat(40),x=>x.engineering_source_transition.authority=1,x=>x.objects=[],x=>x.oneshell_source_transition.authority=1,x=>x.scc_source_transition.authority=1,x=>x.scc3_source_transition.authority=1]){
  const bad=structuredClone(compact);change(bad);
  try{writeFileSync(p,JSON.stringify(bad));assert.throws(()=>loadSourceManifest(root),/CRI_COMPLETION_SOURCE_PROJECTION/);}finally{writeFileSync(p,raw);}
 }
 assert.deepEqual(readFileSync(p),raw);assert.deepEqual(loadSourceManifest(root).engineering_source_transition,successor);
}));

 test('Engineering source resolver preserves previous pin, rejects forged successor and restores physical bytes',()=>withIsolatedEngineeringWorktree(root=>{
 const m=loadSourceManifest(root),path='package.json',row=m.engineering_source_transition.files.find(x=>x.path===path),p=join(root,path),bytes=readFileSync(p);
 // Historical evidence remains immutable; the current answer follows every exact successor.
 assert.equal(row.after.sha,engineeringGitAt(root,'rev-parse',OS2_BASE+':'+path));
 const active=engineeringGitAt(root,'rev-parse','HEAD:'+path);
 assert.equal(successorRows(m,root).get(path)?.after.sha??row.after.sha,active);
 assert.equal(gitBlob(bytes),active);
 assert.equal(resolveEngineeringPin(m,path,row.before.sha,root),active);
 assert.equal(resolveEngineeringPin(m,path,'0'.repeat(40),root),'0'.repeat(40));
 const bad=structuredClone(m);bad.engineering_source_transition.files.find(x=>x.path===path).after.sha='0'.repeat(40);
 assert.throws(()=>resolveEngineeringPin(bad,path,row.before.sha,root),/ENGINEERING_PIN_SUCCESSOR/);
 const current=structuredClone(m),latest=current.successor_transitions.flatMap(t=>t.files).filter(r=>r.path===path).at(-1);
 if(latest){latest.after.sha='0'.repeat(40);assert.throws(()=>resolveEngineeringPin(current,path,row.before.sha,root),/ENGINEERING_PIN_SUCCESSOR/);}
 try{writeFileSync(p,Buffer.concat([bytes,Buffer.from(' ')]));assert.throws(()=>resolveEngineeringPin(m,path,row.before.sha,root),/ENGINEERING_PIN_SUCCESSOR/);}finally{writeFileSync(p,bytes);}
 assert.equal(resolveEngineeringPin(m,path,row.before.sha,root),active);
 }));

// The landing page measures one explicitly historical tree, avoiding a live
// byte-count self-reference (README and its source receipts change on commit).
// Every path belongs to one root group; module groups must partition src/.
function verifyMeasuredAnatomy(root=ROOT){
 const git=(...args)=>engineeringGitAt(root,...args);
 const intro=readFileSync(join(root,'README.md'),'utf8'),guide=readFileSync(join(root,'docs/MCP_FIRST_DEVELOPER.md'),'utf8');
 const tree=guide.match(/Snapshot tree `([a-f0-9]{40})` \(before this table\); decimal kB/)?.[1];
 assert.ok(tree&&git('log','--format=%T','HEAD').split('\n').includes(tree),'ANATOMY_SNAPSHOT_ANCESTRY');
 const files=new Map(git('ls-tree','-r','-l','-z',tree).split('\0').filter(Boolean).map(row=>{
  const i=row.indexOf('\t'),[mode,type,sha,size]=row.slice(0,i).trim().split(/\s+/);assert.equal(type,'blob');return [row.slice(i+1),Number(size)];
 }));
 assert.deepEqual([...files.keys()].sort(),[...engineeringTree('HEAD',root).keys()].sort(),'ANATOMY_TRACKED_PATHS');
 const sum=paths=>paths.reduce((a,p)=>a+files.get(p),0),kb=n=>(n/1000).toFixed(3);
 const groups=new Map();for(const path of files.keys()){const key=path.includes('/')?path.split('/')[0]+'/':'Root files';if(!groups.has(key))groups.set(key,[]);groups.get(key).push(path);}
 const anatomy=guide.split('## Historical repository inventory\n')[1]?.split('\n## ')[0]??'';
 const rows=[...anatomy.matchAll(/^\| (?:\[`([^`]+)`\]\(([^)]+)\)|(Root files)) \| (\d+) \| (\d+\.\d{3}) \|/gm)];
 assert.equal(rows.length,groups.size,'ANATOMY_ROOT_COVERAGE');
 const seen=new Set();for(const [,label,link,rootLabel,count,size] of rows){const key=label??rootLabel;assert.ok(groups.has(key)&&!seen.has(key)&&(!label||'../'+label===link),'ANATOMY_ROOT_GROUP:'+key);seen.add(key);assert.equal(Number(count),groups.get(key).length,'ANATOMY_ROOT_COUNT:'+key);assert.equal(size,kb(sum(groups.get(key))),'ANATOMY_ROOT_BYTES:'+key);}
 assert.ok(anatomy.includes(`| **Total** | **${files.size}** | **${kb(sum([...files.keys()]))}** |`),'ANATOMY_ROOT_TOTAL');
 assert.ok(anatomy.includes(`${kb(files.get('src/core.mjs'))} kB cognitive core`),'ANATOMY_CORE_BYTES');
 const software=guide.split('## Software anatomy\n')[1]?.split('\n## ')[0]??'';
 const moduleRows=[...software.matchAll(/^\| [^|]+ \| (`[^|]+) \| (\d+) \| (\d+\.\d{3}) \|/gm)];
 const modules=new Set();for(const [,names,count,size] of moduleRows){const paths=[...names.matchAll(/`([^`]+)`/g)].map(m=>'src/'+m[1]);assert.equal(paths.length,Number(count),'ANATOMY_MODULE_COUNT');for(const p of paths){assert.ok(files.has(p)&&!modules.has(p),'ANATOMY_MODULE_DUPLICATE_OR_UNKNOWN:'+p);modules.add(p);}assert.equal(size,kb(sum(paths)),'ANATOMY_MODULE_BYTES');}
 assert.deepEqual([...modules].sort(),[...files.keys()].filter(p=>p.startsWith('src/')).sort(),'ANATOMY_MODULE_COVERAGE');
 assert.ok(software.includes(`| **Total** | | **${modules.size}** | **${kb(sum([...modules]))}** |`),'ANATOMY_MODULE_TOTAL');
 const k1=[...files.keys()].filter(p=>/^(?:src|assets|project)\//.test(p)||['ontology.json','package.json','package-lock.json','README.md','docs/COGNITIVE_RESPONSIBILITIES.md','docs/MCP_FIRST_DEVELOPER.md','docs/ROADMAP.md','contracts/documentation-reader-dod.json'].includes(p));
 assert.ok(software.includes(`${k1.length} source files (${kb(sum(k1))} kB uncompressed) plus two generated manifest/SBOM files`),'ANATOMY_K1_PERIMETER');
 const handoff=[...SOURCE_FILES,...SETUP_FILES,BRAND_PATH,VERIFIER_PATH]; // SCC snapshot uses OS2_SINGLE_OWNER; older measured table remains in Git.
 assert.equal(new Set(handoff).size,handoff.length);assert.ok(handoff.every(p=>files.has(p)));
 assert.ok(software.includes(`${handoff.length} tracked inputs (${kb(sum(handoff))} kB) plus a generated source lock, for ${handoff.length+1} ZIP objects`),'ANATOMY_HANDOFF_PERIMETER');
 return {files:files.size,bytes:sum([...files.keys()]),modules:modules.size};
}
test('Engineering measured anatomy covers the complete pinned tree and distribution boundaries',()=>{
 const observed=verifyMeasuredAnatomy();assert.ok(observed.files>0&&observed.modules>0&&observed.bytes>0);
 withIsolatedEngineeringWorktree(root=>{
  for(const [path,change,error] of [
   ['docs/MCP_FIRST_DEVELOPER.md',s=>s.replace(/^(\| \[`src\/`\]\(\.\.\/src\/\) \| \d+ \| )\d+\.\d{3}/m,(_,prefix)=>prefix+'99999.999'),/ANATOMY_ROOT_BYTES/],
   ['docs/MCP_FIRST_DEVELOPER.md',s=>s.replace(/^\| \[`\.codex\/`\]\(\.\.\/\.codex\/\) \| \d+ \| \d+\.\d{3} \|.*\n/m,''),/ANATOMY_ROOT_COVERAGE/],
   ['docs/MCP_FIRST_DEVELOPER.md',s=>s.replace('`faculties.mjs`, `decision-control-admission.mjs`','`core.mjs`, `decision-control-admission.mjs`'),/ANATOMY_MODULE_DUPLICATE_OR_UNKNOWN/],
   ['docs/MCP_FIRST_DEVELOPER.md',s=>s.replace(/\d+ source files \(\d+\.\d{3} kB uncompressed\)/,'999 source files (0.001 kB uncompressed)'),/ANATOMY_K1_PERIMETER/]
  ]){const file=join(root,path),original=readFileSync(file,'utf8'),mutated=change(original);assert.notEqual(mutated,original);try{writeFileSync(file,mutated);assert.throws(()=>verifyMeasuredAnatomy(root),error);}finally{writeFileSync(file,original);}}
  assert.deepEqual(verifyMeasuredAnatomy(root),observed);
 });
});

// A historical scientific account must not confuse a merged implementation,
// a locally replayed counterfactual, and independent cognitive acceptance.
function verifyScientificRecord(root=ROOT){
 const git=(...args)=>engineeringGitAt(root,...args);
 const reference='0cb45f518cafa2d3901d8092757008d74600c268';
 git('merge-base','--is-ancestor',reference,'HEAD');
 const intro=readFileSync(join(root,'README.md'),'utf8'),history=readFileSync(join(root,'docs/DEVELOPMENT_TRAJECTORY.md'),'utf8');
 const section=history;
 const prs=[...git('log','--first-parent','--format=%s',reference).matchAll(/^Merge pull request #(\d+) /gm)].map(m=>Number(m[1]));
 assert.equal(new Set(prs).size,prs.length,'SCIENCE_PR_DUPLICATE');
 const max=Math.max(...prs),missing=Array.from({length:max},(_,i)=>i+1).filter(n=>!prs.includes(n));
 const commits=Number(git('rev-list','--count',reference));
 const number=n=>String(n).replace(/\B(?=(\d{3})+(?!\d))/g,',');
 const words=['zero','one','two','three','four','five','six','seven','eight','nine'];
 assert.ok(section.includes(`${number(commits)} reachable commits; first-parent merge subjects identify ${prs.length} merged PRs in PR1–${max}.`),'SCIENCE_HISTORY_COUNTS');
 assert.ok(history.includes(`The seven unmerged PRs are ${missing.slice(0,-1).join(', ')} and ${missing.at(-1)}.`),'SCIENCE_HISTORY_OMISSION');
 const original=JSON.parse(git('show',reference+':archive/research/frozen-obligations.json')).f05_development_stop;
 const now=JSON.parse(readFileSync(join(root,'contracts/roadmap-reconciliation.json'),'utf8')).f05_development_stop;
 assert.deepEqual(now,original,'SCIENCE_HISTORICAL_WITNESS');
 const b=original.baseline;
 assert.ok(section.includes(`including ${b.pairs} pairs/${b.turns} turns, ${b.exact_answers} identical answers, ${b.required_proofs_lost_if_disabled} required residual proofs lost with utility disabled, all ${b.state_matches} state matches`),'SCIENCE_CAUSAL_COUNTEREXAMPLE');
 assert.ok(section.includes('SOURCE AND TARGET_RUNTIME AND EXTERNAL, including independent product utility'),'SCIENCE_AND_SCOPE');
 assert.ok(section.includes('not omniscience, independent scientific judgment, guaranteed termination or automatic global convergence'),'SCIENCE_OBSERVER_BOUNDARY');
 assert.ok(history.includes('I07 remains OPEN_REFUTED_CURRENT_SCOPE')&&history.includes('C08/A08 remain open')&&history.includes('A03/A07/A09/S08 remain open or partial'),'SCIENCE_OPEN_GATES');
 assert.ok(history.includes('COMPLETE met 3/6 criteria, the adaptive arm 5/6 and the fixed policy 6/6')&&history.includes('fresh evidence forced REPLAN'),'SCIENCE_NEGATIVE_COMPARATOR');
 assert.ok(history.includes('K1.REVIEW is the first global open gate')&&history.includes('not omniscience, independent scientific judgment, guaranteed termination or automatic global convergence'),'SCIENCE_EXTERNAL_BOUNDARY');
 return {commits,merged:prs.length,unmerged:missing.length,pairs:b.pairs,proofLosses:b.required_proofs_lost_if_disabled};
}
test('Engineering scientific record preserves historical negative results and noncompensating observer limits',()=>{
 const observed=verifyScientificRecord();
 withIsolatedEngineeringWorktree(root=>{
  const mutations=[
   ['docs/DEVELOPMENT_TRAJECTORY.md','125 merged PRs','132 merged PRs',/SCIENCE_HISTORY_COUNTS/],
   ['docs/DEVELOPMENT_TRAJECTORY.md','32 required residual proofs lost','0 required residual proofs lost',/SCIENCE_CAUSAL_COUNTEREXAMPLE/],
   ['docs/DEVELOPMENT_TRAJECTORY.md','SOURCE AND TARGET_RUNTIME AND EXTERNAL, including independent product utility','SOURCE OR TARGET_RUNTIME OR EXTERNAL, including independent product utility',/SCIENCE_AND_SCOPE/],
   ['docs/DEVELOPMENT_TRAJECTORY.md','not omniscience, independent scientific judgment, guaranteed termination or automatic global convergence','omniscience and guaranteed termination',/SCIENCE_OBSERVER_BOUNDARY/],
   ['docs/DEVELOPMENT_TRAJECTORY.md','I07 remains OPEN_REFUTED_CURRENT_SCOPE','I07 has passed',/SCIENCE_OPEN_GATES/],
   ['docs/DEVELOPMENT_TRAJECTORY.md','the fixed policy 6/6','the fixed policy 0/6',/SCIENCE_NEGATIVE_COMPARATOR/],
   ['docs/DEVELOPMENT_TRAJECTORY.md','fresh evidence forced REPLAN','fresh evidence ignored',/SCIENCE_NEGATIVE_COMPARATOR/]
  ];
  for(const [path,from,to,error] of mutations){const file=join(root,path),source=readFileSync(file,'utf8');assert.equal(source.split(from).length,2,path+':'+from);try{writeFileSync(file,source.replace(from,to));assert.throws(()=>verifyScientificRecord(root),error);}finally{writeFileSync(file,source);}}
  assert.deepEqual(verifyScientificRecord(root),observed);
 });
});

// A reader-facing identity is a derived description, not a second constitution.
function verifyFormalIdentity(root=ROOT){
 const text=p=>readFileSync(join(root,p),'utf8'),o=JSON.parse(text('ontology.json'));
 const intro=text('README.md').split('## Architecture\n')[1]?.split('\n## Development')[0]??'';
 const model=text('docs/COGNITIVE_RESPONSIBILITIES.md').split('## Formal identity and instance boundaries\n')[1]?.split('\n## ')[0]??'';
 const required=o.gold.filter(x=>x.policy==='REQUIRED_DESIGN').length,bounded=o.gold.filter(x=>x.policy==='REQUIRED_BOUNDED').length,parked=o.gold.filter(x=>x.policy.startsWith('PARKED_')).length;
 assert.equal(required+bounded+parked,o.gold.length,'IDENTITY_POLICY_PARTITION');
 assert.ok(model.includes(`${o.gold.length} constitutional responsibilities include ${required} required-design, ${bounded} required-bounded and ${parked} parked policies`),'IDENTITY_POLICY_SCOPE');
 assert.ok(o.identity==='iKant'&&o.llm_is_identity===false&&o.one_writer===true&&o.persistence_opt_in===true&&o.authority===0&&o.phenomenology==='UNKNOWN','IDENTITY_CONSTITUTION');
 assert.ok(o.first_message_is_turn&&!o.requires_acceptance&&!o.requires_selection&&model.includes('without a prior acceptance or selection screen'),'IDENTITY_FIRST_TURN');
 assert.ok(intro.includes('**Product**')&&intro.includes('answer, verification request or refusal')&&intro.includes('Utility needs independent evaluation.')&&intro.includes('**Software**')&&intro.includes(`${o.gold.length} functional responsibilities, one StateVault writer`)&&intro.includes('**Repository**')&&intro.includes('not its live state'),'IDENTITY_THREE_OBJECTS');
 assert.ok(intro.includes('phenomenology is '+o.phenomenology)&&intro.includes('material authority is zero')&&intro.includes('not model, Host or interface'),'IDENTITY_ROOT_BOUNDARY');
 assert.ok(model.includes('Phenomenology remains `'+o.phenomenology+'`')&&model.includes('`llm_is_identity='+o.llm_is_identity+'`')&&model.includes('`authority='+o.authority+'`, one writer, opt-in persistence, separate grants'),'IDENTITY_AUTHORITY');
 assert.ok(model.includes('`I = (C, T, S, G, L, X)`')&&model.includes('partial, configuration-dependent relation')&&model.includes('A state proposal is not a commit.')&&model.includes('A shared prompt, name, model or copied diary is not proof of instance continuity.'),'IDENTITY_TRANSITION');
 assert.ok(model.includes('Source attribution and local admission are distinct from externally authenticated truth.')&&model.includes('qualified recurrence is research, not a general productive-learning claim.')&&model.includes('not parts of its cognitive subject or additional runtime authorities.'),'IDENTITY_EVIDENCE');
 for(const [doc,link] of [[intro,'docs/COGNITIVE_RESPONSIBILITIES.md#formal-identity-and-instance-boundaries'],[model,'../README.md#architecture'],[model,'MCP_FIRST_DEVELOPER.md#software-anatomy'],[model,'../ontology.json'],[model,'../src/core.mjs'],[model,'../src/store.mjs'],[model,'../test/e2e.test.mjs'],[model,'../test/session-transaction-recovery.test.mjs'],[model,'DEVELOPMENT_TRAJECTORY.md']])assert.ok(doc.includes(']('+link+')'),'IDENTITY_NAVIGATION:'+link);
 assert.ok(text('src/core.mjs').includes('export async function cognitiveTurn(')&&text('src/store.mjs').includes('export class StateVault'),'IDENTITY_IMPLEMENTATION');
 return {responsibilities:o.gold.length,required,bounded,parked,authority:o.authority,phenomenology:o.phenomenology};
}
test('Engineering formal identity preserves product/software/repository and constitutional boundaries',()=>{
 const observed=verifyFormalIdentity();
 withIsolatedEngineeringWorktree(root=>{
  const model='docs/COGNITIVE_RESPONSIBILITIES.md';
  const lesions=[
   ['README.md','not its live state','and its live state',/IDENTITY_THREE_OBJECTS/],
   ['README.md','phenomenology is UNKNOWN','phenomenology is established',/IDENTITY_ROOT_BOUNDARY/],
   [model,'5 parked policies','5 admitted policies',/IDENTITY_POLICY_SCOPE/],
   [model,'`llm_is_identity=false`','`llm_is_identity=true`',/IDENTITY_AUTHORITY/],
   [model,'A state proposal is not a commit.','A state proposal is a commit.',/IDENTITY_TRANSITION/],
   [model,'is not proof of instance continuity.','is proof of instance continuity.',/IDENTITY_TRANSITION/],
   [model,'qualified recurrence is research, not a general productive-learning claim.','qualified recurrence proves general learning.',/IDENTITY_EVIDENCE/],
   [model,'[transaction recovery](../test/session-transaction-recovery.test.mjs)','[transaction recovery](../test/absent.test.mjs)',/IDENTITY_NAVIGATION/]
  ];
  for(const [path,from,to,error] of lesions){const file=join(root,path),source=readFileSync(file,'utf8');assert.equal(source.split(from).length,2,path+':'+from);try{writeFileSync(file,source.replace(from,to));assert.throws(()=>verifyFormalIdentity(root),error);}finally{writeFileSync(file,source);}}
  const path=join(root,model),source=readFileSync(path,'utf8');try{writeFileSync(path,source+'\n');assert.deepEqual(verifyFormalIdentity(root),observed);}finally{writeFileSync(path,source);}
  assert.deepEqual(verifyFormalIdentity(root),observed);
 });
});

// The cognitive map is a reader projection, not another runtime constitution.
// A complete declared-ID denominator is necessary, not proof of all behavior.
function verifyWholeMind(root=ROOT){
 const text=p=>readFileSync(join(root,p),'utf8'),o=JSON.parse(text('ontology.json'));
 const intro=text('README.md'),model=text('docs/COGNITIVE_RESPONSIBILITIES.md');
 const map=model.split('## Whole-mind map: action, observation and revision\n')[1]?.split('\n## ')[0]??'';
 const table=map.split('### Functional families and engineering anchors\n')[1]?.split('\n### ')[0]??'';
 const rows=table.split('\n').filter(l=>l.startsWith('| ')&&!l.startsWith('| Family')&&!l.startsWith('| ---'));
 const declared=[...o.gold,...o.r8_faculties,...o.r9_mined_gold].map(x=>x.id).sort();
 const ids=rows.flatMap(row=>[...row.split('|')[1].matchAll(/`([^`]+)`/g)].map(m=>m[1])).sort();
 assert.deepEqual(ids,declared,'MIND_DECLARED_DENOMINATOR');
 assert.ok(rows.every(row=>row.split('|').length===5),'MIND_FAMILY_COLUMNS');
 const code=['src/core.mjs','src/faculties.mjs','src/session-bootstrap.mjs','src/decision-control-admission.mjs','src/store.mjs','src/server.mjs','src/session-chat.mjs'].map(text).join('\n');
 for(const row of rows){const cells=row.split('|');for(const m of cells[3].matchAll(/`([A-Za-z][A-Za-z0-9]*)`/g))assert.ok(new RegExp('(?:function|class) '+m[1]+'\\b').test(code),'MIND_SYMBOL:'+m[1]);
  for(const m of cells[3].matchAll(/\]\(\.\.\/([^#)]+)\)/g))assert.ok(existsSync(join(root,m[1])),'MIND_OWNER:'+m[1]);
  assert.match(cells[3],/\.\.\/test\/[^)]+\.test\.mjs/,'MIND_ORACLE');}
 for(const fragment of ['optional, replaceable language provider','Precommit rejection blocks writes.','Transport checks precede authorized state changes','docs/COGNITIVE_RESPONSIBILITIES.md#whole-mind-map-action-observation-and-revision'])assert.ok(intro.includes(fragment),'MIND_ROOT:'+fragment);
 for(const [phrase,error] of [
  ['W is conditional; denial, replay or uncertainty need not advance S.','MIND_ACCEPTANCE'],
  ['at most one permitted provider repair','MIND_REPAIR'],
  ['Explicit prior turn/request binding updates procedural losses','MIND_FEEDBACK'],
  ['a hypothetical withdrawal in `scopedDialogueDecision` must not revoke live evidence.','MIND_HYPOTHESIS'],
  ['SelfLens default SHADOW observes read-only; CANARY needs exact operator trust and scoped authorization','MIND_FOCUS'],
  ['Not the ordinary writer or a general productive learner.','MIND_RESEARCH'],
  ['Loss of support is not proof of falsity.','MIND_TRUTH'],
  ['Finite checks do not prove all continuations or empirical adequacy.','MIND_SCOPE'],
  ['A state digest, output text or number of faculties alone is not sufficient.','MIND_SUFFICIENCY'],
  ['40/40 for full, ablated and elementary implementations (no LLM)','MIND_ADVERSE_EVIDENCE']])assert.ok(map.includes(phrase),error);
 return {declared:ids.length,families:rows.length};
}
test('Engineering whole-mind projection preserves declared responsibilities and dynamic distinctions',()=>{
 const observed=verifyWholeMind();
 withIsolatedEngineeringWorktree(root=>{
  const model='docs/COGNITIVE_RESPONSIBILITIES.md';
  const lesions=[
   [model,'`r8_media` | Optional PNG/WAV','`g_self` | Optional PNG/WAV',/MIND_DECLARED_DENOMINATOR/],
   [model,'`g_evidence`, `g_revision`, `x_temporal`','`g_evidence`, `g_revision`',/MIND_DECLARED_DENOMINATOR/],
   [model,'`understandIntent`, `decomposeIntent`;','`inventedIntent`, `decomposeIntent`;',/MIND_SYMBOL/],
   ['README.md','optional, replaceable language provider','mandatory language provider',/MIND_ROOT/],
   ['README.md','Transport checks precede authorized state changes','Candidate directly commits state',/MIND_ROOT/],
   [model,'at most one permitted provider repair','unbounded provider repair',/MIND_REPAIR/],
   [model,'Explicit prior turn/request binding updates procedural losses','Unbound caller feedback updates procedural losses',/MIND_FEEDBACK/],
   [model,'must not revoke live evidence.','must revoke live evidence.',/MIND_HYPOTHESIS/],
   [model,'SelfLens default SHADOW observes read-only','SelfLens default SHADOW changes decisions',/MIND_FOCUS/],
   [model,'Not the ordinary writer or a general productive learner.','The ordinary writer and general productive learner.',/MIND_RESEARCH/],
   [model,'Loss of support is not proof of falsity.','Loss of support proves falsity.',/MIND_TRUTH/],
   [model,'Finite checks do not prove all continuations or empirical adequacy.','Finite checks prove all continuations and empirical adequacy.',/MIND_SCOPE/],
   [model,'40/40 for full, ablated and elementary implementations (no LLM)','40/40 only for full implementation',/MIND_ADVERSE_EVIDENCE/]
  ];
  for(const [path,from,to,error] of lesions){const file=join(root,path),source=readFileSync(file,'utf8');assert.equal(source.split(from).length,2,path+':'+from);try{writeFileSync(file,source.replace(from,to));assert.throws(()=>verifyWholeMind(root),error);}finally{writeFileSync(file,source);}}
  const path=join(root,model),source=readFileSync(path,'utf8');try{writeFileSync(path,source+'\n');assert.deepEqual(verifyWholeMind(root),observed);}finally{writeFileSync(path,source);}
  assert.deepEqual(verifyWholeMind(root),observed);
 });
});

// Actual iKant operators, separate from the pre-execution answer key.
async function observeReaderPredictions(){
 const core=predictionCore,StateVault=PredictionVault,createSessionChatRuntime=createPredictionRuntime;
 const out={},hash=x=>createHash('sha256').update(x).digest('hex'),t0='2026-12-01T10:00:00.000Z',t1='2026-12-02T10:00:00.000Z',t2='2026-12-02T11:00:00.000Z';
 const add=(s,id,body,relation='SUPPORT',claimId='inspection',statement='The valve was inspected')=>core.addEvidence(s,{claimId,statement,sourceId:id,sourceType:'document',sourceBody:body,relation,observedAt:t0}).state;
 const summary=s=>{const x=core.sourceFamilySummary(s,{now:t2});return [x.source_family_count,x.source_alias_count,x.verified_external].join('/');};
 const start=add(core.initialState(),'inspection-a','Inspection sheet: valve V9');
 const aliases=add(start,'inspection-copy','Inspection sheet: valve V9'),separate=add(start,'inspection-b','Workshop log: valve V9');
 out.P01=summary(aliases);out.P02=summary(separate);
 const contrary='Follow-up report: valve V9 not inspected';const contested=add(separate,'inspection-c',contrary,'CONTRADICT');out.P03=contested.claims.inspection.status;
 const removed=core.retractSourceFamily(contested,{sourceFingerprint:hash(contrary)}).state;
 assert.equal(removed.claims.inspection.supports.length,2);out.P04=[removed.claims.inspection.status,core.sourceFamilySummary(removed,{now:t2}).verified_external].join('/');
 // Forecast and later attributed outcome: no world truth assertion.
 const claim='Il pacco arriva',origin='Rapporto di spedizione: consegna prevista',outcome='Rapporto successivo: consegna non avvenuta';
 let s=add(core.initialState(),'delivery-a',origin,'SUPPORT','delivery',claim);
 s=core.precommitClaimForecast(s,{forecastId:'delivery-f',claimId:'delivery',committedAt:t0,resolveAfter:t1}).state;
 s=core.reconcileClaimOutcome(s,{forecastId:'delivery-f',claimId:'delivery',observed:'NO',observedAt:t2,receivedAt:t2,sourceId:'delivery-b',sourceBody:outcome}).state;
 const delta=core.deriveCognitiveDelta(s,{forecastId:'delivery-f'});const applied=core.applyCognitiveDelta(s,{delta}).state;
 const input=state=>({state,intent:core.understandIntent(claim),psyche:state.psyche,now:t2});
 const comparison=core.evaluateCognitiveDeltaAblation(input(applied));assert.equal(comparison.independent_world_evidence,false);out.P05=[comparison.actual_mode,comparison.lesion_mode].join('/');
 const withdrawn=core.retractSourceFamily(applied,{sourceFingerprint:hash(outcome)}).state;
 out.P06=[withdrawn.cognitiveDeltas[0].status,core.evaluateCognitiveDeltaAblation(input(withdrawn)).decision_changed,withdrawn.claims.delivery.supports.length].join('/');
 // Explicit profile: isolate environment changes from the rest of the test suite.
 const env={...process.env};try{
  for(const name of Object.keys(process.env))if(name.startsWith('IKANT_'))delete process.env[name];
  process.env.IKANT_COGNITION_MODE='LEGACY';
  const original=JSON.stringify(applied),actual=await core.cognitiveTurn({state:applied,text:claim,now:t2}),lesion=await core.cognitiveTurn({state:applied,text:claim,now:t2,ablateCognitiveDelta:true});
  assert.ok(core.verifyLocalTurnReceipt({...actual,text:claim})&&core.verifyLocalTurnReceipt({...lesion,text:claim}));
  assert.equal(JSON.stringify(applied),original);assert.equal([actual.result.plan.mode,lesion.result.plan.mode].join('/'),out.P05);
  delete process.env.IKANT_COGNITION_MODE;configureQualifiedCognition();process.env.IKANT_FOCUS_MODE='SHADOW';
  const turn=async(state,text,options={})=>{const x=await core.cognitiveTurn({state,text,now:t2,...options});assert.ok(core.verifyLocalTurnReceipt({...x,text}));assert.equal(x.result.permissions.material_action,false);return x;};
  const question='Explain the procurement budget.',follow='Explain the invoice price.';
  const a=await turn(null,question),b=await turn(a.state,question,{feedback:{turn:a.result.turn,correct:false}}),c=await turn(b.state,question,{feedback:{turn:b.result.turn,correct:false}});
  const before=JSON.stringify(c.state),on=await turn(c.state,follow),off=await turn(c.state,follow,{ablateFaculties:{learning:true}});
  out.P07=[on.result.reflection.recurrent_review??'NONE',off.result.reflection.recurrent_review??'NONE'].join('/');
  let bad='ACCEPTED';try{await turn(c.state,follow,{feedback:{turn:1,correct:false}});}catch(e){if(!/feedback target turn mismatch/.test(String(e)))throw e;bad='REJECTED';}
  out.P08=[bad,JSON.stringify(c.state)===before?'UNCHANGED':'CHANGED'].join('/');
  const dir=mkdtempSync(join(tmpdir(),'ikant-reader-native-')),db=join(dir,'reader.sqlite');
  const req={session:'reader',requestId:'inspection-1',text:'Spiega il metodo di verifica',persist:true};
  const provider=async()=> 'Sono iKant, software con limiti verificabili.';
  const rt=(principal,allowDurable)=>createSessionChatRuntime({vault:new StateVault({dbPath:db}),principal,allowDurable,provider});
  let denied=null,writer=null,fresh=null;
  try{
   denied=rt('reader-denied',false);bad='ACCEPTED';try{await denied.turn(req);}catch(e){if(!/LOCAL_PERSIST_REQUIRES_OPERATOR_AND_USER/.test(String(e)))throw e;bad='REJECTED';}
   out.P09=[bad,denied.vault.load('reader-denied','reader').seq].join('/');denied.close();denied=null;
   writer=rt('reader-allowed',true);const r=await writer.turn(req);writer.close();writer=null;
   fresh=rt('reader-allowed',true);const recovery=fresh.reconcile({event:'reconcile_turn',ack:'CALLER_REQUESTED_LOCAL_RECONCILIATION',...req});
   out.P10=[r.persistence.status,recovery.status].join('/');assert.equal(recovery.evidence,'SQLITE_VERIFIED_READBACK');
   const replay=await fresh.turn(req);out.P11=[replay.status,fresh.vault.load('reader-allowed','reader').turns].join('/');
   bad='ACCEPTED';try{await fresh.turn({...req,text:'Spiega un altro metodo'});}catch(e){if(!/LOCAL_REQUEST_ID_REUSED_WITH_DIFFERENT_INPUT/.test(String(e)))throw e;bad='REJECTED';}
   out.P12=[bad,fresh.vault.load('reader-allowed','reader').turns].join('/');
  }finally{denied?.close();writer?.close();fresh?.close();rmSync(dir,{recursive:true,force:true});}
 }finally{for(const name of Object.keys(process.env))if(name.startsWith('IKANT_'))delete process.env[name];for(const [name,value] of Object.entries(env))if(name.startsWith('IKANT_'))process.env[name]=value;}
 return out;
}

// Compare the documentary prediction key to independently executed operators,
// not to another copy of the key. These tests attest no independent reader.
function verifyReaderPredictionProjection(root,observed){
 const text=p=>readFileSync(join(root,p),'utf8');const model=text('docs/COGNITIVE_RESPONSIBILITIES.md'),readme=text('README.md');
 const section=model.split('### Predictive readback\n')[1]?.split('\n### Programme alignment')[0]??'';
 const rows=[...section.matchAll(/^\| (P\d{2}) \| `([^`]+)` \|/gm)];
 const ids=Array.from({length:12},(_,i)=>'P'+String(i+1).padStart(2,'0'));
 assert.deepEqual(rows.map(x=>x[1]),ids,'PREDICTIVE_DENOMINATOR');
 assert.deepEqual(Object.keys(observed).sort(),ids,'PREDICTIVE_OBSERVATION_DENOMINATOR');
 for(const row of rows)assert.equal(row[2],observed[row[1]],'PREDICTIVE_MISMATCH:'+row[1]);
 for(const id of ids)assert.equal(section.split('| '+id+' |').length,3,'PREDICTIVE_QUESTION_AND_KEY:'+id);
 assert.ok(section.includes('External reader gate (not performed)')&&section.includes('not a blinded human/AI trial')&&section.includes('zero critical false promotions')&&section.includes('at least 90% correct'),'PREDICTIVE_EXTERNAL_BOUNDARY');
 assert.ok(readme.includes('docs/INDEX.md')&&text('docs/INDEX.md').includes('COGNITIVE_RESPONSIBILITIES.md#predictive-readback')&&text('docs/INDEX.md').includes('COGNITIVE_RESPONSIBILITIES.md#programme-alignment'),'PREDICTIVE_ROOT_NAVIGATION');
 const programme=model.split('### Programme alignment\n')[1]?.split('\n## ')[0]??'';
 for(const [repo,sha,paths] of [
  ['academics','84909bc4369019f431dde5ccb98436a96c53d9dd',['README.md#programme-structure','PROGRAMME.json']],
  ['ROA','6bae810b113d50d2dbebae3d0233b56ac2687846',['README.md#scientific-proposition-sufficiency-for-decisions-and-revisions','Operation/corpus/text/iv-computational-semantics-of-claim-admissibility.md','IKANT_ROA_ACCESS_CONTRACT.md']],
  ['cora','6e22d7d0f75829d4fceed442416cd2bf532f22b5',['docs/CONVERGENT_ASSURANCE.md','docs/AGENT_ADOPTION.md','research/decision-ready-assurance/CLAIM_LEDGER.json']]
 ])for(const p of paths)assert.ok(programme.includes('https://github.com/Luke883i/'+repo+'/blob/'+sha+'/'+p),'PROGRAMME_SOURCE_PIN:'+repo+'/'+p);
 for(const [claim,error] of [
  ['distinct repository identities. Membership does not imply formal derivation, common runtime, empirical validation, certification or release.','PROGRAMME_MEMBERSHIP'],
  ['No shared admission owner or imported consent.','PROGRAMME_AUTHORITY'],
  ['Not every ROA type, residual-debt vector or action certificate is implemented in iKant.','PROGRAMME_IMPLEMENTATION'],
  ['A witness not invalidated by a source change still requires revalidation','PROGRAMME_REVALIDATION'],
  ['16/16 decision tie with a strong checklist (C04/C12), 44 modeled briefings and zero human participants','PROGRAMME_ADVERSE_EVIDENCE'],
  ['same identified LLM with competent conventional retrieval, state and controls at equal budget','PROGRAMME_COMPARATOR']
 ])assert.ok(programme.includes(claim),error);
 return ids.length;
}
test('Engineering predictive readback: twelve prospective observations, cross-programme boundaries and physical projection lesions',async()=>{
 const observed=await observeReaderPredictions();
 assert.equal(verifyReaderPredictionProjection(ROOT,observed),12);
 withIsolatedEngineeringWorktree(root=>{
  const path=join(root,'docs/COGNITIVE_RESPONSIBILITIES.md'),source=readFileSync(path,'utf8');
  const lesions=Object.entries(observed).map(([id,value])=>['| '+id+' | `'+value+'` |','| '+id+' | `FALSE_PROMOTION` |',new RegExp('PREDICTIVE_MISMATCH:'+id)]);
  lesions.push(['External reader gate (not performed)','External reader gate (passed)',/PREDICTIVE_EXTERNAL_BOUNDARY/],['No shared admission owner or imported consent.','ROA grants EDU admission automatically.',/PROGRAMME_AUTHORITY/],['Membership does not imply formal derivation','Membership implies formal derivation',/PROGRAMME_MEMBERSHIP/],['A witness not invalidated by a source change still requires revalidation','Unchanged witnesses automatically pass',/PROGRAMME_REVALIDATION/],['16/16 decision tie','16/16 superiority',/PROGRAMME_ADVERSE_EVIDENCE/]);
  for(const [from,to,error] of lesions){assert.equal(source.split(from).length,2,from);try{writeFileSync(path,source.replace(from,to));assert.throws(()=>verifyReaderPredictionProjection(root,observed),error);}finally{writeFileSync(path,source);}}
  try{writeFileSync(path,source+'\n');assert.equal(verifyReaderPredictionProjection(root,observed),12);}finally{writeFileSync(path,source);}
 });
});

test('SCC exact source successor preserves historical OS2 and rejects declaration or physical drift',()=>withIsolatedEngineeringWorktree(root=>{
 const m=loadSourceManifest(root),t=m.scc_source_transition,path='src/store.mjs',row=t.files.find(r=>r.path===path),target=join(root,path),bytes=readFileSync(target);
 // Keep the historical SCC coordinate distinct from the committed active successor.
 assert.equal(row.after.sha,engineeringGitAt(root,'rev-parse',SCC3_BASE+':'+path));
 const active=successorRows(m,root).get(path)?.after.sha??row.after.sha;
 assert.equal(resolveEngineeringPin(m,path,row.before.sha,root),active);
 assert.equal(gitBlob(bytes),active);
 for(const edit of [x=>x.scc_source_transition.files.pop(),x=>x.scc_source_transition.files[0].after.sha='0'.repeat(40),x=>x.scc_source_transition.authority=1,x=>x.scc3_source_transition.authority=1]){const bad=structuredClone(m);edit(bad);assert.throws(()=>verifyEngineering(bad,root));}
 try{writeFileSync(target,Buffer.concat([bytes,Buffer.from('\n// physical drift\n')]));assert.throws(()=>verifyEngineering(loadSourceManifest(root),root),/SCC_WORKTREE:src\/store.mjs/);}finally{writeFileSync(target,bytes);}
 assert.equal(verifyEngineering(loadSourceManifest(root),root).size,ENGINEERING_SCOPE.length);
}));

test('SCC3 exact source successor preserves historical presentation and rejects physical drift',()=>withIsolatedEngineeringWorktree(root=>{
 const m=loadSourceManifest(root),t=m.scc3_source_transition,path='src/oneshell-visual.mjs',row=t.files.find(r=>r.path===path),target=join(root,path),bytes=readFileSync(target);
 assert.equal(row.after.sha,engineeringGitAt(root,'rev-parse','65f5a78339b981127a8f83354e796a147ca57e40:'+path));
 assert.equal(resolveEngineeringPin(m,path,row.before.sha,root),successorRows(m,root).get(path)?.after.sha??row.after.sha);
 for(const edit of [x=>x.scc3_source_transition.files.pop(),x=>x.scc3_source_transition.files[0].after.sha='0'.repeat(40),x=>x.scc3_source_transition.authority=1]){const bad=structuredClone(m);edit(bad);assert.throws(()=>verifyEngineering(bad,root));}
 try{writeFileSync(target,Buffer.concat([bytes,Buffer.from('\n// physical drift\n')]));assert.throws(()=>verifyEngineering(loadSourceManifest(root),root),/SCC3_WORKTREE:src\/oneshell-visual.mjs/);}finally{writeFileSync(target,bytes);}
 assert.equal(verifyEngineering(loadSourceManifest(root),root).size,ENGINEERING_SCOPE.length);
}));

test('Enterprise successor retains exact SCC3 history and rejects forged successor or physical byte drift',()=>withIsolatedEngineeringWorktree(root=>{
 const m=loadSourceManifest(root),steps=m.successor_transitions,step=steps[0],path='scripts/roadmap-alignment.mjs',target=join(root,path),bytes=readFileSync(target),row=step.files.find(r=>r.path===path);
 assert.equal(steps[0].source_base_sha,'65f5a78339b981127a8f83354e796a147ca57e40');
 assert.equal(resolveEngineeringPin(m,path,row.before.sha,root),successorRows(m,root).get(path).after.sha);
 for(const edit of [x=>x.scc3_source_transition.files[0].after.sha='0'.repeat(40),x=>x.successor_transitions[0].files.pop(),x=>x.successor_transitions[0].files[0].after.sha='0'.repeat(40),x=>x.successor_transitions[0].authority=1]){const bad=structuredClone(m);edit(bad);assert.throws(()=>verifyEngineering(bad,root));}
 try{writeFileSync(target,Buffer.concat([bytes,Buffer.from('\n// physical successor drift\n')]));assert.throws(()=>verifyEngineering(loadSourceManifest(root),root),/SUCCESSOR_WORKTREE:scripts\/roadmap-alignment.mjs/);}finally{writeFileSync(target,bytes);}
 assert.equal(verifyEngineering(loadSourceManifest(root),root).size,ENGINEERING_SCOPE.length);
}));
