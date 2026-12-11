// Read-only evidence composition. A report, hash or successful test cannot
// establish independent raters, world utility, operational admission or release.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync,writeFileSync,unlinkSync,existsSync} from 'node:fs';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {join} from 'node:path';
import {execFileSync,spawnSync} from 'node:child_process';
import {evaluateCompleteCognition} from './complete-cognition-evaluation.mjs';
const ROOT=fileURLToPath(new URL('../',import.meta.url));
const PATH='contracts/recurrent-integral-completion.json';
const read=p=>readFileSync(join(ROOT,p));
const json=p=>JSON.parse(read(p));
const sha=x=>createHash('sha256').update(x).digest('hex');
const blob=b=>createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex');
const stable=x=>Array.isArray(x)?x.map(stable):x&&typeof x==='object'?Object.fromEntries(Object.keys(x).sort().map(k=>[k,stable(x[k])])):x;
const same=(a,b)=>JSON.stringify(stable(a))===JSON.stringify(stable(b));
const keys=x=>Object.keys(x??{}).sort();
const hex=x=>typeof x==='string'&&/^[a-f0-9]{64}$/.test(x);
const must=(x,e)=>{if(!x)throw Error('CRI_COMPLETION_'+e);};
const ALL=['S','K','T','R','C','V','X','N','O','A','E','D'];
const EXTERNAL=['N','O','A','E','D'];
const FACULTIES=['abstraction','epistemology','memory','reflection','revision','planning','social','perception'];
const ARMS=['PR84_FROZEN','COMPLETE','ADAPTIVE'];
const CROSSWALK={PR85:{"S.IDENTITY":["S"],"S.OWNERS":["S","T","X"],"S.PROTOCOL":["S","N","E","D"],"T.SEMANTIC_SCOPE":["K"],"T.JOINT_FRAME":["T","C","X"],"T.EFFECTIVE_CONSUMER":["T","X"],"T.REVISION":["V"],"T.CAUSAL":["T","E"],"T.POLICY":["D","N"],"T.TRANSPORT":["X","O"],"T.FALSIFY":["S"],"E.UTILITY":["N","E","D"],"E.CALIBRATION":["N"],"E.ADMISSION":["A","O"]},C1000:{S01:["S"],S02:["S","T","X"],S03:["S","N","E","D"],L01:["K","T"],L02:["K","R"],L03:["K","R","X"],L04:["T","V"],L05:["V","K"],L06:["T","C"],L07:["K","T","X"],I01:["T"],I02:["R","T"],I03:["C"],I04:["X"],I05:["N","D"],G01:["S","O"],G02:["N"],G03:["E","R"],G04:["A","O"]}};
const FROZEN={
 'contracts/complete-cognition.json':'3fc9bd8122754f082039aa9921d713a4b5e8c60b',
 'contracts/recurrent-integral-cognition.json':'2dde2350c0c62238350c3f7e4090ec312e742e37',
 'contracts/canonical-roadmap.json':'4a8f5eaadbd49f91d8dd05fd2c691b5f6b9f9416',
 'scripts/complete-cognition-evaluation.mjs':'0a2b7b9841fee07dc59d88f2921e0b8948ea92f6'
};
const git=(...args)=>execFileSync('git',['--no-replace-objects',...args],{cwd:ROOT,encoding:'utf8'}).trim();
export const loadCompletion=()=>json(PATH);
// Exact, scoped local successor. Keep the prior historical manifest and CRI
// protocol immutable. This transition qualifies source identity only; it is
// deliberately not a generic allowlist or acceptance of the successor.
const METHOD_LOCAL_BASE='1ece6d3147c53e83e62b5e3df3d4cb603597f0b6';
const METHOD_LOCAL_TREE='37f1477f650a752537df4c1fdebb8176cd6e3971';
const METHOD_LOCAL_MANIFEST='contracts/repository-simplification-decisions.json';
const METHOD_LOCAL_KEY='local_direct_method_source_transition';
// These exact artifacts have their own native, non-recursive verification.
const METHOD_LOCAL_SEPARATE=['contracts/roadmap-reconciliation.json','contracts/architecture-census-receipt.json'];
// 04C.3 ingress binding boundary is an immutable predecessor, not a mutable declaration of today's scope.
// Derive inherited paths from its authenticated manifest. The independently
// selected successor paths are the only admissible substantive delta in this bounded ingress source continuity repair.
const METHOD_LOCAL_PREDECESSOR='651cb268cf22726c87534d978177f97e134f62dd';
const METHOD_LOCAL_PREDECESSOR_TREE='36ca0a62b5beac9bea510ef21bdf5a75b2004a9c';
const METHOD_LOCAL_PREDECESSOR_MANIFEST='2bfeb97c04520fe84a002dca852c6fc652094eca';
const METHOD_LOCAL_SUCCESSOR_FILES=["archive/legacy/contracts/m2-linear-roadmap.json","archive/legacy/contracts/mcp-r10-release-gate.json","archive/legacy/contracts/mcp-release-roadmap-r10.json","contracts/canonical-roadmap.json","contracts/documentation-reader-dod.json","contracts/m2-linear-roadmap.json","contracts/mcp-r10-release-gate.json","contracts/mcp-release-roadmap-r10.json","docs/INDEX.md","docs/M2_SECURITY_PROTOCOL.md","docs/MCP_R10_RELEASE_GATE.md","docs/MCP_RELEASE_READINESS.md","docs/ROADMAP.md","scripts/canonical-roadmap-check.mjs","scripts/canonical-roadmap-mutants.mjs","scripts/m2-contract-check.mjs","scripts/mcp-release-audit.mjs","scripts/mcp-release-mutants.py","scripts/readme-reticular-mutants.py","scripts/recurrent-integral-completion.mjs","test/m2-contract.test.mjs","test/mcp-r10-release-gate.test.mjs","test/mcp-release-gate.test.mjs","test/readme-reticular.test.mjs","test/repository-simplification-contract.test.mjs"];
function localScope(at){
 must(at('rev-parse',METHOD_LOCAL_PREDECESSOR+'^{tree}').toString().trim()===METHOD_LOCAL_PREDECESSOR_TREE,'LOCAL_METHOD_PREDECESSOR_TREE');
 const prior=at('show',METHOD_LOCAL_PREDECESSOR+':'+METHOD_LOCAL_MANIFEST);
 must(blob(prior)===METHOD_LOCAL_PREDECESSOR_MANIFEST,'LOCAL_METHOD_PREDECESSOR_MANIFEST');
 const frozen=JSON.parse(prior)[METHOD_LOCAL_KEY].files.map(row=>row.path);
 must(new Set(frozen).size===frozen.length,'LOCAL_METHOD_PREDECESSOR_DUPLICATE');
 return [...new Set([...frozen,...METHOD_LOCAL_SUCCESSOR_FILES])].sort();
}
const METHOD_LOCAL_NEW=["archive/legacy/research/README.md","archive/legacy/research/apply-to-pinned-repo.py","archive/legacy/research/backlog/README.md","archive/legacy/research/pinned-migration.test.mjs","archive/legacy/research/recurrent-coordination-evaluation.mjs","archive/legacy/research/semantic-adversarial-campaign.mjs","archive/legacy/research/semantic-offline.test.mjs","archive/research/README.md","archive/research/frozen-obligations.json","archive/research/sources.json","archive/legacy/research/r11-stress.mjs","archive/legacy/research/v4-stress-repro.mjs","archive/legacy/contracts/m1-linear-roadmap.json","archive/legacy/contracts/m2-linear-roadmap.json","archive/legacy/contracts/mcp-r10-release-gate.json","archive/legacy/contracts/mcp-release-roadmap-r10.json"];
const METHOD_LOCAL_MOVES=[["scripts/apply-to-pinned-repo.py","archive/legacy/research/apply-to-pinned-repo.py"],["scripts/recurrent-coordination-evaluation.mjs","archive/legacy/research/recurrent-coordination-evaluation.mjs"],["scripts/semantic-adversarial-campaign.mjs","archive/legacy/research/semantic-adversarial-campaign.mjs"],["scripts/r11-stress.mjs","archive/legacy/research/r11-stress.mjs"],["scripts/v4-stress-repro.mjs","archive/legacy/research/v4-stress-repro.mjs"],["contracts/m1-linear-roadmap.json","archive/legacy/contracts/m1-linear-roadmap.json"],["contracts/m2-linear-roadmap.json","archive/legacy/contracts/m2-linear-roadmap.json"],["contracts/mcp-r10-release-gate.json","archive/legacy/contracts/mcp-r10-release-gate.json"],["contracts/mcp-release-roadmap-r10.json","archive/legacy/contracts/mcp-release-roadmap-r10.json"]];
const METHOD_LOCAL_TEST_MOVE=["test/semantic-offline.test.mjs","archive/legacy/research/semantic-offline.test.mjs"];
const HISTORY_BLOB='cfd1e0cd6776a7f77fd9146ce04a44b982ee6ed4';
// Engineering-only projection. Historical evidence is immutable Git, not a second live checkout.
function treeBlobs(at,ref){
 return new Map(at('ls-tree','-r','-z',ref).toString().split('\0').filter(Boolean).map(row=>{
  const i=row.indexOf('\t'),[mode,type,id]=row.slice(0,i).split(' ');
  must(type==='blob'&&/^[a-f0-9]{40}$/.test(id),'SOURCE_TREE_ENTRY');
  return [row.slice(i+1),id];
 }));
}
function loadSourceContext(root){
 const compact=JSON.parse(readFileSync(join(root,METHOD_LOCAL_MANIFEST)));
 must(same(keys(compact),['history','local_direct_method_source_transition','schema'].sort())&&compact.schema==='ikant-source-manifest-projection/2'&&same(compact.history,{commit:METHOD_LOCAL_BASE,tree:METHOD_LOCAL_TREE,blob:HISTORY_BLOB}),'SOURCE_PROJECTION');
 const at=(...args)=>execFileSync('git',['--no-replace-objects',...args],{cwd:root});
 must(at('rev-parse',METHOD_LOCAL_BASE+'^{tree}').toString().trim()===METHOD_LOCAL_TREE,'SOURCE_HISTORY_TREE');
 const raw=at('show',METHOD_LOCAL_BASE+':'+METHOD_LOCAL_MANIFEST);
 must(blob(raw)===HISTORY_BLOB,'SOURCE_HISTORY_BLOB');
 const t=compact[METHOD_LOCAL_KEY],scope=localScope(at);
 must(Array.isArray(t?.files)&&same(t.files.map(row=>row?.path).sort(),scope),'SOURCE_PROJECTION_ROWS');
 const base=treeBlobs(at,METHOD_LOCAL_TREE);
 const files=t.files.map(row=>{
  must(same(keys(row),['allowed_blob_sha','path'])&&scope.includes(row.path),'SOURCE_PROJECTION_ROW');
  const previous_active_blob_sha=base.get(row.path)??null;
  must(previous_active_blob_sha||METHOD_LOCAL_NEW.includes(row.path),'SOURCE_PROJECTION_PREDECESSOR');
  return {path:row.path,previous_active_blob_sha,allowed_blob_sha:row.allowed_blob_sha};
 });
 return {manifest:{...JSON.parse(raw),[METHOD_LOCAL_KEY]:{...t,files}},raw,base,scope};
}
export function loadSourceManifest(root=ROOT){return loadSourceContext(root).manifest;}
const METHOD_LOCAL_RETIRED=[".github/workflows/compositional-epistemic.yml","archive/legacy/docs/P0_ONESHELL_FIELD_GATE.md","archive/legacy/docs/PR15_ONESHELL_VOICE_V2.md","archive/legacy/docs/R12_CORA_COGNITIVE_CONTRACT.md","archive/legacy/docs/V4_CORA_CONVERGENCE.md","archive/legacy/docs/V4_CORA_DOD_EXECUTION.md","contracts/compositional-epistemic-decision.json","contracts/compositional-epistemic.json","research/compositional-epistemic-oracle.mjs","research/compositional-epistemic.mjs","test/compositional-epistemic.test.mjs"];
export function localMethodTransition(root=ROOT){
 const git=(...args)=>execFileSync('git',['--no-replace-objects',...args],{cwd:root,encoding:'utf8'}).trim();
 const read=p=>readFileSync(join(root,p));
 // Reuse only immutable data within this invocation; never cache live HEAD or working bytes.
 const {manifest:current,raw,base,scope}=loadSourceContext(root),prior=JSON.parse(raw);
 const { [METHOD_LOCAL_KEY]:t,...history }=current;
 must(same(history,prior),'LOCAL_METHOD_HISTORY');
 must(t?.schema==='ikant-local-direct-method-source-transition/1'&&t.source_base_sha===METHOD_LOCAL_BASE&&t.source_base_tree===METHOD_LOCAL_TREE&&t.scope==='LOCAL_SOURCE_CANDIDATE_NOT_ADMITTED'&&t.external_release==='BLOCKED_EXTERNAL'&&t.authority===0&&t.global_acceptance===false&&same(keys(t),['authority','external_release','files','global_acceptance','schema','scope','source_base_sha','source_base_tree'].sort()),'LOCAL_METHOD_SCOPE');
 // The complete committed delta is explicit. Never infer approval from HEAD.
 const head=git('rev-parse','HEAD'),active=treeBlobs(git,head);
 for(const predecessor of [METHOD_LOCAL_BASE,METHOD_LOCAL_PREDECESSOR]){
  const ancestry=spawnSync('git',['--no-replace-objects','merge-base','--is-ancestor',predecessor,head],{cwd:root});
  must(ancestry.status===0,'LOCAL_METHOD_ANCESTRY_'+predecessor);
 }
 must(same(git('diff','--no-renames','--name-only',METHOD_LOCAL_PREDECESSOR,head).split('\n').filter(p=>!METHOD_LOCAL_SEPARATE.includes(p)).sort(),[...METHOD_LOCAL_SUCCESSOR_FILES,METHOD_LOCAL_MANIFEST].sort()),'LOCAL_METHOD_SUCCESSOR_DELTA');
 for(const path of METHOD_LOCAL_SUCCESSOR_FILES){
  const pair=METHOD_LOCAL_MOVES.find(([a,b])=>a===path||b===path);
  if(pair){const [a,b]=pair;must(git('ls-tree',METHOD_LOCAL_PREDECESSOR,a).split(' ')[0]===git('ls-tree',head,b).split(' ')[0],'LOCAL_METHOD_SUCCESSOR_MOVE_MODE_'+b);}
  else must(git('ls-tree',METHOD_LOCAL_PREDECESSOR,path).split(' ')[0]===git('ls-tree',head,path).split(' ')[0],'LOCAL_METHOD_SUCCESSOR_MODE_'+path);
 }
 must(same(git('diff','--no-renames','--name-only',METHOD_LOCAL_BASE,head).split('\n').filter(p=>!METHOD_LOCAL_SEPARATE.includes(p)).sort(),[...scope,METHOD_LOCAL_MANIFEST].sort()),'LOCAL_METHOD_DELTA');
 for(const path of METHOD_LOCAL_SEPARATE)must(blob(read(path))===active.get(path),'LOCAL_METHOD_SEPARATE_DIRTY_'+path);
 // The roadmap trace and deterministic census are verified separately by
 // roadmap-alignment --verify and architecture-census --check, not this pin resolver.
 must(Array.isArray(t.files)&&same(t.files.map(x=>x.path).sort(),scope),'LOCAL_METHOD_FILE_SET');
 const map=new Map();
 for(const row of t.files){
  must(same(keys(row),['allowed_blob_sha','path','previous_active_blob_sha'])&&row.allowed_blob_sha!==row.previous_active_blob_sha&&(base.get(row.path)??null)===row.previous_active_blob_sha,'LOCAL_METHOD_PREDECESSOR_'+row.path);
  if([...METHOD_LOCAL_MOVES,METHOD_LOCAL_TEST_MOVE].some(([old])=>old===row.path)){
   must(row.allowed_blob_sha===null&&!existsSync(join(root,row.path))&&!active.has(row.path),'LOCAL_METHOD_MOVED_SOURCE');
  }else if(METHOD_LOCAL_RETIRED.includes(row.path)){
   must(row.allowed_blob_sha===null&&!existsSync(join(root,row.path))&&!active.has(row.path),'LOCAL_METHOD_RETIREMENT_'+row.path);
  }else must(/^[a-f0-9]{40}$/.test(row.allowed_blob_sha)&&active.get(row.path)===row.allowed_blob_sha&&blob(read(row.path))===row.allowed_blob_sha,'LOCAL_METHOD_BLOB_'+row.path);
  map.set(row.path,row);
 }
 for(const [oldPath,newPath] of METHOD_LOCAL_MOVES){
  const expected=base.get(oldPath);
  const original=execFileSync('git',['--no-replace-objects','show',METHOD_LOCAL_BASE+':'+oldPath],{cwd:root,encoding:'utf8'});
  const adapted=oldPath.endsWith('apply-to-pinned-repo.py')?original.replace('parents[1]','parents[3]'):oldPath.endsWith('semantic-adversarial-campaign.mjs')?original.replace('../src/decision-control-admission.mjs','../../../src/decision-control-admission.mjs'):['scripts/r11-stress.mjs','scripts/v4-stress-repro.mjs'].includes(oldPath)?original.replace('../src/core.mjs','../../../src/core.mjs'):original;
  must(expected&&blob(Buffer.from(original))===expected&&blob(Buffer.from(adapted))===active.get(newPath)&&map.get(newPath)?.allowed_blob_sha===active.get(newPath),'LOCAL_METHOD_MOVE_BYTES_'+newPath);
  must(git('ls-tree',METHOD_LOCAL_BASE,oldPath).split(' ')[0]===git('ls-tree',head,newPath).split(' ')[0],'LOCAL_METHOD_MOVE_MODE_'+newPath);
 }
 // The moved experimental oracle has exactly its historic assertions; only import locations change.
 const [oldTest,newTest]=METHOD_LOCAL_TEST_MOVE;
 const oldTestSource=readFileSync(join(root,newTest),'utf8');
 const priorTest=execFileSync('git',['--no-replace-objects','show',METHOD_LOCAL_BASE+':'+oldTest],{cwd:root,encoding:'utf8'});
 const expectedTest=METHOD_LOCAL_MOVES.filter(([p])=>p.endsWith('.mjs')).reduce((text,[oldPath,newPath])=>text.replace('../'+oldPath,'./'+newPath.split('/').pop()),priorTest);
 must(oldTestSource===expectedTest,'LOCAL_METHOD_TEST_MOVE_ASSERTIONS');
 const previousPinned=execFileSync('git',['--no-replace-objects','show','f8990baae967c208ec8c3685ea8708811a9c35c5:research/pinned-migration.test.mjs'],{cwd:root,encoding:'utf8'});
 must(readFileSync(join(root,'archive/legacy/research/pinned-migration.test.mjs'),'utf8')===previousPinned.replace("new URL('../',import.meta.url)","new URL('../../../',import.meta.url)").replace("read('research/apply-to-pinned-repo.py')","read('archive/legacy/research/apply-to-pinned-repo.py')"),'LOCAL_METHOD_PINNED_MIGRATION_ASSERTIONS');

 // Verify that the checked-out manifest itself is the committed object.
 must(blob(read(METHOD_LOCAL_MANIFEST))===active.get(METHOD_LOCAL_MANIFEST),'LOCAL_METHOD_MANIFEST_DRIFT');
 must(git('rev-parse','HEAD')===head,'LOCAL_METHOD_HEAD_MOVED');
 return map;
}

export function resolveLocalSourcePin(path,previous,root=ROOT){
 const row=localMethodTransition(root).get(path);
 if(!row)return previous;
 must(row.previous_active_blob_sha===previous,'LOCAL_METHOD_PREDECESSOR_'+path);
 return row.allowed_blob_sha;
}

// Engineering-only resolution. Preserve the independently selected epochs,
// per-step error identity and exact Git predecessor check.
const COMPLETION_EPOCHS=[
 ['runtime_consolidation_source_transitions','395c4a807e15a895cc16ed2b5cd49356bb06d528','RUNTIME_SUCCESSOR_'],
 ['durable_export_source_transitions','eb5c64a4317c0e8f5d89cd960f5813a5e3633bd7','CURRENT_SUCCESSOR_'],
 ['qualified_cognitive_value_source_transitions','2299a055d64be5c975485f67874cad0281b415ef','QUALIFIED_SUCCESSOR_'],
 ['experimental_self_source_transitions','e615f0f276755a0283d3a08364c299d88697d945','EXPERIMENTAL_SELF_SUCCESSOR_'],
 ['method_effect_source_transitions','a4220342d9d841fa7c08e45fa7521c7a49772e0d','METHOD_SUCCESSOR_']
];
function activeCompletionPin(path,value){
 const manifest=loadSourceManifest(),t=manifest.documentation_navigation_source_transitions;
 const row=t.files.find(x=>x.path===path);
 if(!row)return value;
 must(t.source_base_sha==='9e82609f8c7a60e8e5712415169b9a57914ebd6a'&&t.external_release==='BLOCKED_EXTERNAL'&&row.previous_active_blob_sha===value&&git('rev-parse',t.source_base_sha+':'+path)===value,'HISTORICAL_PIN_'+path);
 let active=row.allowed_blob_sha;
 for(const [key,base,error] of COMPLETION_EPOCHS){
  const epoch=manifest[key],successor=epoch?.files.find(x=>x.path===path);
  if(!successor)continue;
  must(epoch.source_base_sha===base&&epoch.external_release==='BLOCKED_EXTERNAL'&&successor.previous_active_blob_sha===active&&git('rev-parse',base+':'+path)===active,error+path);
  active=successor.allowed_blob_sha;
 }
 const localSuccessor=localMethodTransition().get(path);
 if(localSuccessor){must(localSuccessor.previous_active_blob_sha===active,'LOCAL_METHOD_PREDECESSOR_'+path);active=localSuccessor.allowed_blob_sha;}
 return active;
}
export const protocolDigest=p=>sha(JSON.stringify(stable(p)));
export function verifyCompletionContract(c=loadCompletion()){
 localMethodTransition();
 must(c?.schema==='ikant-recurrent-integral-completion/1'&&c.logic==='AND'&&c.status==='PROPOSED_BLOCKED','SCHEMA');
 must(c.global_acceptance===false&&c.authority===0&&c.external==='BLOCKED_EXTERNAL','AUTHORITY');
 must(c.base==='a497c4d45e4c25f71f635d663a4d9026aa2edfe2','BASE');
 must(same(c.profiles,{COMPLETE_ORDINARY:ALL.slice(0,10),CRI_FULL:ALL}),'AND_PROFILE');
 must(same(c.families?.map(x=>x.id),ALL),'FAMILIES');
 for(const f of c.families){
  must(typeof f.oracle==='string'&&f.oracle.length>15&&typeof f.falsifier==='string'&&f.falsifier.length>10,'ORACLE');
  must(EXTERNAL.includes(f.id)?f.kind==='EXTERNAL'&&f.status==='BLOCKED_EXTERNAL':
    f.kind===(f.id==='S'?'SOURCE':'TARGET_RUNTIME')&&['OPEN','PARTIAL_SCOPED'].includes(f.status),'FAMILY_STATUS');
 }
 must(same(c.crosswalk,CROSSWALK),'CROSSWALK');
 must(same(keys(c.pins),[...Object.keys(FROZEN),'contracts/knowledge-triangle.json','src/core.mjs','scripts/knowledge-triangle-factorial.mjs'].sort()),'PIN_SET');
 for(const [path,value] of Object.entries(c.pins)){
  must(/^[a-f0-9]{40}$/.test(value)&&blob(path==='contracts/canonical-roadmap.json'?execFileSync('git',['show','7b9afc4cdce8e1ce4d4d319920b5301a15f94570:'+path],{cwd:ROOT}):read(path))===(path==='contracts/canonical-roadmap.json'?value:activeCompletionPin(path,value)),'PIN_'+path);
  if(Object.hasOwn(FROZEN,path))must(value===FROZEN[path],'FROZEN_'+path);
 }
 const complete=json('contracts/complete-cognition.json'),cri=json('contracts/recurrent-integral-cognition.json');
 const triangle=json('contracts/knowledge-triangle.json'),canonical=json('contracts/canonical-roadmap.json');
 must(same(keys(c.crosswalk.PR85),complete.leaves.map(x=>x.id).sort())&&same(keys(c.crosswalk.C1000),cri.leaves.map(x=>x.id).sort()),'INHERITED_IDS');
 must(cri.logic==='AND'&&cri.global_acceptance===false&&complete.logic==='AND'&&complete.production_admission==="NOT_AUTHORIZED",'INHERITED_AUTHORITY');
 must(triangle.candidate_core_blob===activeCompletionPin('src/core.mjs',c.pins['src/core.mjs'])&&triangle.global_acceptance===false,'TRIANGLE_PIN');
 const relation=x=>x.from+'>'+x.to;
 const all=FACULTIES.flatMap(a=>FACULTIES.filter(b=>a!==b).map(b=>a+'>'+b)).sort();
 const proposed=cri.relations.filter(x=>x.status==='PROPOSED_NOT_CAUSALLY_ADMITTED').map(relation);
 const unqualified=cri.relations.filter(x=>x.status==='UNQUALIFIED').map(relation);
 const tri=triangle.edges.map(relation).sort(),r=c.relation_scope;
 must(same(cri.relations.map(relation).sort(),all)&&proposed.length===20&&unqualified.length===36,'RELATION_INVENTORY');
 must(r?.total===56&&r.proposed===20&&r.unqualified===36&&same(r.triangle,tri)&&tri.length===6&&tri.every(x=>proposed.includes(x))&&r.remaining_proposed===14,'RELATION_COVERAGE');
 must(r.triangle_status==='NATIVE_SCOPE_REPLAY_REQUIRED'&&r.remaining_proposed_status==='OPEN_NOT_CAUSALLY_ADMITTED'&&r.unqualified_status==='NO_ACTIVATION_WITHOUT_NECESSITY','RELATION_STATUS');
 must(c.canonical_first_open===canonical.refactor_hypothesis.current_first_open&&c.canonical_first_open==='K1.REVIEW','CANONICAL_GATE');
 const n=c.native_factorial;
 must(n?.script==='scripts/knowledge-triangle-factorial.mjs'&&n.roots===16&&n.case_families===13&&n.factorial_turns===1664&&n.longitudinal_turns===64,'FACTORIAL_PROTOCOL');
 const p=c.protocol;
 must(p?.status==='PROPOSED_DIAGNOSTIC_NOT_OWNER_APPROVED'&&p.margin===.1&&p.min_roots===400&&p.min_critical===300&&
  same(p.strata,{KNOWLEDGE:100,REFLECTION_REVISION:100,PLANNING:100,SOCIAL_PERCEPTION:100})&&p.min_active===100&&p.min_active_per_represented_stratum===30&&
  p.absolute_brier_max===.20&&p.absolute_ece_max===.15&&p.paired_brier_increase_max===.02&&p.paired_ece_increase_max===.03&&
  p.adaptive_token_reduction_min===.15&&p.adaptive_latency_ratio_max===1.05&&p.adaptive_call_ratio_max===1,'DIAGNOSTIC_PROTOCOL');
 return {families:ALL.length,inherited:complete.leaves.length+cri.leaves.length,relations:all.length,proposed:proposed.length,triangle:tri.length,unqualified:unqualified.length,remaining_proposed:proposed.filter(x=>!tri.includes(x)),open_families:c.families.map(x=>x.id),external:'BLOCKED_EXTERNAL',authority:0,global_acceptance:false};
}
// This supplements rather than changes the frozen evaluator. All three of its
// comparisons must also pass in each adequate declared stratum and the reported
// active subset. The diagnostic protocol is explicitly not approved science.
export function evaluateReportedCRI(report,{expectedHead,contract=loadCompletion()}={}){
 verifyCompletionContract(contract);
 const p=contract.protocol;
 must(report?.source_head===expectedHead&&/^[a-f0-9]{40}$/.test(expectedHead??''),'REPORT_HEAD');
 must(report.design?.protocol_sha256===protocolDigest(p),'PROTOCOL_BINDING');
 const whole=evaluateCompleteCognition(report);
 const active=[];
 for(const root of report.rows){
  must(Object.hasOwn(p.strata,root.stratum),'UNDECLARED_STRATUM');
  const t=root.contraction;
  must(t?.task_sha256===root.task_sha256&&t?.initial_state_sha256===root.initial_state_sha256,'TRACE_BINDING');
  for(const name of ['COMPLETE','ADAPTIVE']){
   const arm=t[name];
   must(arm?.mode===name&&typeof arm.observer==='boolean'&&Array.isArray(arm.mandatory)&&arm.mandatory.every(x=>typeof x==='string')&&
     arm.answer_sha256===root.arms[name].answer_sha256&&hex(arm.receipt_sha256),'TRACE_ARM_BINDING');
  }
  must(t.COMPLETE.observer===true&&same(t.COMPLETE.mandatory,t.ADAPTIVE.mandatory),'TRACE_DUTIES');
  if(t.ADAPTIVE.observer===false){must(t.ADAPTIVE.mandatory.length===0,'TRACE_UNSAFE_CONTRACTION');active.push(root);}
 }
 const comparisons=x=>Object.values(x.paired).every(v=>v.noninferiority_reported===true);
 const calibration=x=>{
  const c=x.calibration;
  const absolute=['COMPLETE','ADAPTIVE'].every(a=>c[a].brier<=p.absolute_brier_max&&c[a].ece<=p.absolute_ece_max);
  const paired=[['COMPLETE','PR84_FROZEN'],['ADAPTIVE','COMPLETE'],['ADAPTIVE','PR84_FROZEN']].every(([a,b])=>
   c[a].brier-c[b].brier<=p.paired_brier_increase_max&&c[a].ece-c[b].ece<=p.paired_ece_increase_max);
  return absolute&&paired;
 };
 const summarize=(rows,min)=>{
  if(rows.length===0)return {roots:0,adequate:false,noninferiority:false,calibration:false};
  const result=evaluateCompleteCognition({...report,rows});
  return {roots:rows.length,adequate:rows.length>=min,noninferiority:comparisons(result),calibration:calibration(result),paired:result.paired};
 };
 const strata=Object.fromEntries(Object.entries(p.strata).map(([id,min])=>[id,summarize(report.rows.filter(r=>r.stratum===id),min)]));
 const activeResult=summarize(active,p.min_active);
 const activeStrata=Object.fromEntries(Object.keys(p.strata).filter(id=>active.some(r=>r.stratum===id)).map(id=>[id,summarize(active.filter(r=>r.stratum===id),p.min_active_per_represented_stratum)]));
 const enough=x=>x.adequate&&x.noninferiority;
 const strataPass=Object.values(strata).every(enough);
 const activePass=enough(activeResult)&&Object.values(activeStrata).every(enough);
 const calibrationPass=calibration(whole)&&Object.values(strata).every(x=>x.calibration)&&activeResult.calibration&&Object.values(activeStrata).every(x=>x.calibration);
 const a=whole.cost.ADAPTIVE,b=whole.cost.COMPLETE;
 const costPass=whole.adaptive_token_reduction!==null&&whole.adaptive_token_reduction>=p.adaptive_token_reduction_min&&
  a.mean_calls<=b.mean_calls*p.adaptive_call_ratio_max&&a.mean_latency_ms<=b.mean_latency_ms*p.adaptive_latency_ratio_max;
 const wholePass=whole.roots>=p.min_roots&&whole.critical_roots>=p.min_critical&&comparisons(whole);
 const gates={whole:wholePass,strata:strataPass,active:activePass,calibration:calibrationPass,reported_cost:costPass};
 return {schema:'ikant-cri-reported-diagnostic/1',source_head:report.source_head,protocol_sha256:protocolDigest(p),gates,
  status:Object.values(gates).every(Boolean)?'REPORTED_DIAGNOSTIC_GATES_MET_REQUIRES_INDEPENDENT_REVIEW':'REPORTED_DIAGNOSTIC_GATES_FAILED',
  whole,strata,active:activeResult,active_strata:activeStrata,evidence_class:'CALLER_REPORTED_ANSWER_BOUND_NOT_INDEPENDENTLY_ATTESTED',
  end_to_end_cost:'NOT_ATTESTED',independent_emergence:'NOT_ATTESTED',external:'BLOCKED_EXTERNAL',authority:0,global_acceptance:false};
}
export function verifyFactorialReport(report,{expectedHead,contract=loadCompletion()}={}){
 const c=verifyCompletionContract(contract),n=contract.native_factorial;
 must(report?.schema==='ikant-triangle-factorial/1'&&report.head===expectedHead&&report.core_blob===activeCompletionPin('src/core.mjs',contract.pins['src/core.mjs']),'FACTORIAL_SOURCE');
 must(report.scope==='LOCAL_SYNTHETIC_PHYSICAL_CONTRASTS_NOT_SCIENTIFIC_EMERGENCE'&&report.authority===0&&report.external==='BLOCKED_EXTERNAL'&&report.restored===true,'FACTORIAL_BOUNDARY');
 must(report.roots===n.roots&&report.case_families===n.case_families&&report.factorial_turns===n.factorial_turns&&report.longitudinal_turns===n.longitudinal_turns&&Array.isArray(report.rows)&&sha(JSON.stringify(report.rows))===report.digest,'FACTORIAL_ROWS');
 const finite=report.rows.filter(x=>Array.isArray(x.outcomes)),long=report.rows.filter(x=>x.family==='longitudinal');
 must(finite.length===n.roots*n.case_families&&long.length===n.roots&&report.rows.length===finite.length+long.length,'FACTORIAL_COUNTS');
 const ids=new Set(),counts=Array(8).fill(0),critical=Array(8).fill(0);
 for(const row of finite){
  const id=row.root+':'+row.family;must(!ids.has(id)&&Number.isInteger(row.root)&&row.root>=0&&row.root<n.roots&&hex(row.input_sha256)&&hex(row.initial_state_sha256)&&typeof row.critical==='boolean','FACTORIAL_ROOT');ids.add(id);
  must(row.outcomes.length===8&&row.outcomes.every((x,i)=>x.mask===i&&typeof x.correct==='boolean'&&x.receipt===true&&hex(x.answer_sha256)&&hex(x.state_sha256)&&hex(x.query_sha256)),'FACTORIAL_ARM');
  for(const x of row.outcomes){counts[x.mask]+=Number(x.correct);critical[x.mask]+=Number(row.critical&&x.status==='DERIVED');}
  const y=row.outcomes.map(x=>Number(x.correct));
  must(row.interaction_AE_given_M===y[7]-y[5]-y[3]+y[1]&&row.interaction_AM_given_E===y[7]-y[6]-y[3]+y[2]&&row.interaction_EM_given_A===y[7]-y[6]-y[5]+y[4]&&row.interaction_AEM===y[7]-y[6]-y[5]-y[3]+y[4]+y[2]+y[1]-y[0],'FACTORIAL_INTERACTION');
 }
 must(new Set(long.map(x=>x.root)).size===n.roots&&long.every(x=>Number.isInteger(x.root)&&x.root>=0&&x.root<n.roots&&x.first==='UNKNOWN'&&x.no_update==='UNKNOWN'&&x.revision==='DERIVED'&&x.revoked==='UNKNOWN'&&x.receipts===true&&x.answer_sha256?.length===4&&x.answer_sha256.every(hex)),'FACTORIAL_RECURRENCE');
 must(report.arms?.length===8&&new Set(report.arms.map(a=>a.core_sha256)).size===8&&report.arms.every((a,i)=>a.mask===i&&a.cases===finite.length&&a.correct===counts[i]&&a.critical_false_derivation===critical[i]&&a.states_unchanged===finite.length&&a.receipt_failures===0&&hex(a.core_sha256)&&Number.isFinite(a.elapsed_ms)&&a.elapsed_ms>=0),'FACTORIAL_AGGREGATE');
 must(report.arms[7].core_sha256===sha(read('src/core.mjs'))&&counts[7]===finite.length&&critical[7]===0&&[3,5,6].every(i=>counts[i]<counts[7]),'FACTORIAL_CAUSAL');
 for(const key of ['interaction_AE_given_M','interaction_AM_given_E','interaction_EM_given_A','interaction_AEM']){
  const expected={sum:finite.reduce((a,x)=>a+x[key],0),positive:finite.filter(x=>x[key]>0).length,negative:finite.filter(x=>x[key]<0).length,zero:finite.filter(x=>x[key]===0).length};
  must(same(report.interactions?.[key],expected),'FACTORIAL_INTERACTION_AGGREGATE');
 }
 return {...c,head:report.head,core_blob:report.core_blob,scope:'PASS_SCOPED_NATIVE_FACTORIAL_ONLY',factorial_turns:report.factorial_turns,longitudinal_turns:report.longitudinal_turns,
  local_correct:counts,critical_false_derivation:critical,interactions:report.interactions,report_digest:report.digest,global_acceptance:false,external:'BLOCKED_EXTERNAL',authority:0};
}
function falsify(){
 const path=fileURLToPath(import.meta.url),original=readFileSync(path),src=original.toString('utf8');
 const split=src.indexOf('function falsify(){'),prefix=src.slice(0,split),suffix=src.slice(split);
 const lesions=[
 ['authority','c.global_acceptance===false&&c.authority===0&&c.external','c.authority===0&&c.external','forged global acceptance'],
 ['mapping',"must(same(c.crosswalk,CROSSWALK),'CROSSWALK');","must(true,'CROSSWALK');",'wrong inherited mapping'],
 ['relations',"must(r.triangle_status==='NATIVE_SCOPE_REPLAY_REQUIRED'&&r.remaining_proposed_status==='OPEN_NOT_CAUSALLY_ADMITTED'&&r.unqualified_status==='NO_ACTIVATION_WITHOUT_NECESSITY','RELATION_STATUS');","must(true,'RELATION_STATUS');",'unqualified relation admission'],
 ['strata','const strataPass=Object.values(strata).every(enough);','const strataPass=true;','concentrated stratum loss'],
 ['active','const activePass=enough(activeResult)&&Object.values(activeStrata).every(enough);','const activePass=true;','active subset cannot be empty'],
 ['calibration','const calibrationPass=calibration(whole)&&Object.values(strata).every(x=>x.calibration)&&activeResult.calibration&&Object.values(activeStrata).every(x=>x.calibration);','const calibrationPass=true;','calibration is conjunctive'],
 ['cost','const costPass=whole.adaptive_token_reduction!==null&&whole.adaptive_token_reduction>=p.adaptive_token_reduction_min&&','const costPass=true||whole.adaptive_token_reduction!==null&&whole.adaptive_token_reduction>=p.adaptive_token_reduction_min&&','cost is conjunctive'],
 ['trace',"must(t?.task_sha256===root.task_sha256&&t?.initial_state_sha256===root.initial_state_sha256,'TRACE_BINDING');","must(true,'TRACE_BINDING');",'trace is bound'],
 ['head',"must(report?.source_head===expectedHead&&/^[a-f0-9]{40}$/.test(expectedHead??''),'REPORT_HEAD');","must(true,'REPORT_HEAD');",'report epoch is bound']
 ];
 const run=(pattern,variant)=>spawnSync(process.execPath,['--test','--test-name-pattern='+pattern,join(ROOT,'test/cri-completion.test.mjs')],{cwd:ROOT,env:{...process.env,...(variant?{IKANT_CRI_TEST_MODULE:pathToFileURL(variant).href}:{})},encoding:'utf8',timeout:120000,maxBuffer:2**21});
 const outcomes=[];
 for(const [id,from,to,pattern] of lesions){
  assert.equal(prefix.split(from).length,2,'CRI_PHYSICAL_ANCHOR '+id);
  const good=run(pattern);assert.equal(good.status,0,good.stdout+good.stderr);assert.match(good.stdout,/# pass [1-9]/);
  const variant=join(ROOT,'scripts','.cri-completion-'+process.pid+'-'+id+'.mjs');
  const content=prefix.replace(from,()=>to)+suffix;
  try{
   writeFileSync(variant,content,{flag:'wx'});
   execFileSync(process.execPath,['--check',variant]);
   const bad=run(pattern,variant),killed=!bad.error&&bad.status!==0&&/# fail [1-9]/.test(bad.stdout)&&bad.stdout.includes('not ok')&&bad.stdout.includes('AssertionError');
   outcomes.push({id,killed,exit:bad.status,sha256:sha(content)});
  }finally{unlinkSync(variant);}
  const restored=run(pattern);assert.equal(restored.status,0,restored.stdout+restored.stderr);
 }
 assert.deepEqual(readFileSync(path),original);
 console.log(JSON.stringify({scope:'PHYSICAL_ASSURANCE_LESIONS_NOT_TARGET_COGNITION',total:outcomes.length,killed:outcomes.filter(x=>x.killed).length,outcomes,restored:true}));
 assert.ok(outcomes.every(x=>x.killed),'CRI_PHYSICAL_SURVIVORS');
}
if(process.argv[1]===fileURLToPath(import.meta.url)){
 const args=process.argv.slice(2);
 if(args[0]==='--falsify')falsify();
 else if(args[0]==='--factorial')console.log(JSON.stringify(verifyFactorialReport(JSON.parse(readFileSync(args[1],'utf8')),{expectedHead:git('rev-parse','HEAD')})));
 else if(args[0]==='--reported')console.log(JSON.stringify(evaluateReportedCRI(JSON.parse(readFileSync(args[1],'utf8')),{expectedHead:git('rev-parse','HEAD')})));
 else console.log(JSON.stringify(verifyCompletionContract()));
}
