/**
 * Source-observable architectural inventory and rename decision graph.
 * No runtime execution, repository mutation (except explicit --write), or
 * proof that an external/dynamic consumer does not exist.
 */
import {readFileSync, writeFileSync, existsSync, mkdirSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {resolve, dirname, extname, basename, posix as pathPosix} from 'node:path';
import {createHash} from 'node:crypto';
import {fileURLToPath} from 'node:url';

export const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
export const CENSUS_PATH = 'architecture-object-census.json';
export const STRATEGY_PATH = 'architecture-migration-strategy.json';
export const RECEIPT_PATH = 'contracts/architecture-census-receipt.json';
const SCHEMA='ikant-architecture-source-census/1';
const PLAN_SCHEMA='ikant-architecture-migration-strategy/1';
const PHASE=/(?:pr\d+|p\d+|k\d+(?:\.\d+)?|m\d+|v\d+|w\d+|r\d+|audit\d+|post\d+|candidate|preflight|legacy)/ig;
const GENERATED=new Set([RECEIPT_PATH]);
const sha256=x=>createHash('sha256').update(x).digest('hex');
const uniqueSorted=a=>[...new Set(a)].sort();
const isText=path=>/\.(?:mjs|js|json|md|yml|yaml|toml|py|sh|txt|html|css|svg)$/.test(path)||['README.md','ontology.json','.gitignore','.node-version'].includes(path);
const isHistorical=path=>path.startsWith('contracts/')||path.startsWith('docs/')||path.startsWith('checks/')||path.startsWith('test/');
const isExternalBoundary=path=>path.startsWith('src/')||path.startsWith('project/')||path.startsWith('integrations/')||path.startsWith('.github/')||['render.yaml','package.json','package-lock.json'].includes(path);
const family=path=>path.split('/')[0];
const isPhase=path=>{PHASE.lastIndex=0;return PHASE.test(basename(path,extname(path)));};
const capturedPhase=path=>{PHASE.lastIndex=0;return uniqueSorted([...basename(path,extname(path)).matchAll(PHASE)].map(x=>x[0].toLowerCase()));};
const exactSub=(s,sub)=>s.includes(sub);

export function trackedFiles(root=ROOT){
 const result=execFileSync('git',['ls-files','-z'],{cwd:root,encoding:'buffer'}).toString('utf8').split('\0').filter(Boolean);
 if(result.some(p=>p.startsWith('/')||p.split('/').includes('..')))throw Error('ARCHIVE_PATH_TRAVERSAL');
 return uniqueSorted(result);
}
function detectDomain(path){
 const s=path.toLowerCase();
 if(/workos|oauth|identity|auth|jwt|token/.test(s))return 'identity';
 if(/mcp|m2-|k3-|render|server|staging/.test(s))return 'mcp_transport';
 if(/k1-|build|signed|provenance|receipt|manifest/.test(s))return 'source_assurance';
 if(/k2-|cognitive|lineage|precommit|delta|prediction|forecast/.test(s))return 'cognition';
 if(/session-chat|pr3-|k4-|oneshell|reader|w[1-4]-|hand.?off/.test(s))return 'session_experience';
 if(/v[3456]-|r\d+|audit\d|scientific|behavioral|causal|review/.test(s))return 'research_assurance';
 return 'repository_support';
}
function stableStem(path){
 const extension=extname(path),name=basename(path,extension);
 const domain=detectDomain(path);
 const stem=name
  .replace(/^(?:pr\d+|p\d+|k\d+(?:\.\d+)?|m\d+|v\d+|w\d+|r\d+|audit\d+|post\d+)[-_]/i,'')
  .replace(/(?:[-_](?:post\d+|r\d+|v\d+))(?=[-_]|$)/ig,'')
  .replace(/^(?:mcp-)?r\d+-/i,'')
  .replace(/[-_]+/g,'-');
 const domainPrefix={identity:'identity',mcp_transport:'mcp',source_assurance:'source',
  cognition:'cognitive',session_experience:'session',research_assurance:'research',repository_support:'system'}[domain];
 const proposed=stem.startsWith(domainPrefix+'-')||stem===domainPrefix?stem:domainPrefix+'-'+stem;
 return pathPosix.join(dirname(path)==='.'?'':dirname(path),proposed+extension);
}
function evidenceLine(s,token){const pos=s.indexOf(token);return pos<0?null:s.slice(0,pos).split('\n').length;}
function findImportTargets(source,owner,pathSet){
 if(!/\.(?:mjs|js|py)$/.test(owner))return [];
 const out=[];
 const imports=/\b(?:from\s*|import\s*(?:\(\s*)?|require\s*\(\s*)['"]([^'"\n]+)['"]/g;
 for(const match of source.matchAll(imports)){
  const spec=match[1];if(!spec.startsWith('.'))continue;
  const resolved=pathPosix.normalize(pathPosix.join(dirname(owner),spec));
  const possibilities=[resolved,resolved+'.mjs',resolved+'.js',resolved+'/index.mjs'];
  const dest=possibilities.find(p=>pathSet.has(p));
  out.push({specifier:spec,resolved:dest??resolved,found:!!dest});
 }
 return out;
}
function edgeKind(sourcePath,kind){
 if(kind==='IMPORT')return 'MODULE_IMPORT';
 if(sourcePath.startsWith('.github/'))return 'WORKFLOW';
 if(sourcePath.startsWith('test/')||sourcePath.startsWith('checks/'))return 'TEST_ORACLE';
 if(sourcePath==='package.json'||sourcePath.startsWith('scripts/'))return 'CLI_OR_PACKAGE';
 return 'DOC_CONTRACT_OR_EXTERNAL';
}
function symbolInventory(path,text){
 const out=[];
 if(/\.(mjs|js|py)$/.test(path)){
  const rx=/(?:\bexport\s+(?:(?:async\s+)?function|const|let|class)\s+|\bdef\s+)([A-Za-z_$][A-Za-z0-9_$]*)/g;
  for(const m of text.matchAll(rx))out.push({kind:'EXPORTED_OR_DEF',name:m[1],owner:path,line:text.slice(0,m.index).split('\n').length});
 }
 // Named ESM re-exports are public facade symbols, not just dependencies.
 // This is lexical candidate evidence; runtime namespace is an independent oracle.
 if(/\.(?:mjs|js)$/.test(path)){
  const named=/^\s*export\s*\{([^}]+)\}\s*(?:from\s*['"][^'"\n]+['"])?/gm;
  for(const m of text.matchAll(named)){
   for(const item of m[1].split(',')){
    const spec=item.trim();
    const parsed=/^([A-Za-z_$][\w$]*|default)(?:\s+as\s+([A-Za-z_$][\w$]*|default))?$/.exec(spec);
    if(!parsed)continue;
    out.push({kind:'EXPORTED_OR_DEF',name:parsed[2]??parsed[1],owner:path,
     line:text.slice(0,m.index).split('\n').length,syntax:'NAMED_ESM_REEXPORT_CANDIDATE'});
   }
  }
  for(const m of text.matchAll(/^\s*export\s*\*\s*as\s*([A-Za-z_$][\w$]*)\s*from\s*['"][^'"\n]+['"]/gm))
   out.push({kind:'EXPORTED_OR_DEF',name:m[1],owner:path,
    line:text.slice(0,m.index).split('\n').length,syntax:'NAMESPACE_ESM_REEXPORT_CANDIDATE'});
 }
 if(path==='package.json'){
  try{const p=JSON.parse(text);for(const k of Object.keys(p.scripts??{}))out.push({kind:'PACKAGE_SCRIPT',name:k,owner:path});}catch{}
 }
 if(path.endsWith('.yml')&&path.includes('workflows/')){
  for(const m of text.matchAll(/^  ([A-Za-z0-9_-]+):\s*$/gm)){
   if(!['on','env','jobs','permissions'].includes(m[1]))out.push({kind:'WORKFLOW_JOB',name:m[1],owner:path,line:text.slice(0,m.index).split('\n').length});
  }
 }
 if(path.startsWith('contracts/')||path.startsWith('src/')||path.startsWith('project/')){
  for(const m of text.matchAll(/\b(?:schema\s*:\s*|"schema"\s*:\s*)['"]([A-Za-z0-9_.\/-]+)['"]/g))out.push({kind:'WIRE_SCHEMA',name:m[1],owner:path,line:text.slice(0,m.index).split('\n').length});
 }
 if(path.endsWith('.mjs')||path.endsWith('.yml')||path.endsWith('.md')){
  for(const m of text.matchAll(/\b(?:IKANT_[A-Z0-9_]+|RENDER_[A-Z0-9_]+)\b/g))out.push({kind:'ENV_OR_CONFIGURATION_KEY',name:m[0],owner:path,line:text.slice(0,m.index).split('\n').length});
 }
 return out;
}

export function buildArchitectureCensus({root=ROOT,paths=trackedFiles(root),read=(p)=>readFileSync(resolve(root,p))}={}){
 const names=uniqueSorted(paths),pathSet=new Set(names);
 if(names.length!==paths.length)throw Error('DUPLICATE_TRACKED_PATH');
 const data=new Map();
 const objects=[];const symbols=[];
 for(const path of names){
  const generated=GENERATED.has(path);
  const bytes=read(path);
  const buff=Buffer.isBuffer(bytes)?bytes:Buffer.from(bytes);
  const text=isText(path)?buff.toString('utf8'):null;
  if(text!==null&&!generated)data.set(path,text);
  const phase=capturedPhase(path),domain=detectDomain(path);
  const policy=!phase.length?'KEEP_STABLE':isHistorical(path)?'PRESERVE_HISTORICAL_CONTRACT':isExternalBoundary(path)?'BLOCKED_EXTERNAL_CONSUMER':'PROPOSE_REVERSIBLE_RENAME';
  const proposed=phase.length?stableStem(path):path;
  objects.push({path,kind:isText(path)?'SOURCE_TEXT':'BINARY_ASSET',family:family(path),domain,
   fingerprint:generated?'GENERATED_SELF':sha256(buff),bytes:generated?null:buff.length,
   naming:{markers:phase,current:path,universal_proposal:proposed,decision:policy,
     evidence:phase.length?'PHASE_TOKEN_IN_BASENAME':'NO_PHASE_TOKEN',
     authority:'SOURCE_PROPOSAL_NOT_APPROVED'},
   consumer_ids:[],dependency_ids:[],unresolved:[],
   acceptance:phase.length?'REQUIRES_SOURCE_NATIVE_EXTERNAL_AND':'KEEP_WITH_EXISTING_ORACLES'});
  if(text!==null&&!generated)symbols.push(...symbolInventory(path,text));
 }
 const byPath=new Map(objects.map(x=>[x.path,x]));
 const edges=[];const edgeKeys=new Set();
 const ambiguous=[];const dynamic=[];
 function add(from,to,kind,token,text){
  if(from===to||!pathSet.has(to))return;
  const key=JSON.stringify([from,to,kind]);if(edgeKeys.has(key))return;edgeKeys.add(key);
  edges.push({from,to,kind,consumer_class:edgeKind(from,kind),line:evidenceLine(text,token),
   evidence:kind==='IMPORT'?'STATIC_IMPORT_SPECIFIER':kind==='PATH'?'EXACT_TRACKED_PATH_LITERAL':'UNIQUE_BASENAME_LEXICAL',
   certainty:kind==='IMPORT'?'RESOLVED_STATIC':'SOURCE_CANDIDATE'});
 }
 const byBase=new Map();for(const path of names){const b=basename(path);byBase.set(b,[...(byBase.get(b)??[]),path]);}
 for(const [owner,text] of data){
  const imports=findImportTargets(text,owner,pathSet);
  for(const imp of imports){if(imp.found)add(owner,imp.resolved,'IMPORT',imp.specifier,text);else dynamic.push({owner,kind:'UNRESOLVED_RELATIVE_IMPORT',specifier:imp.specifier});}
  if(/\b(?:import|require)\s*\(\s*(?!['"])/.test(text))dynamic.push({owner,kind:'COMPUTED_MODULE_IMPORT'});
  if(/\b(?:eval|Function)\s*\(/.test(text))dynamic.push({owner,kind:'DYNAMIC_CODE_EXECUTION_CANDIDATE'});
  if(/^\s*export\s*\*\s*from\s*['"][^'"\n]+['"]/m.test(text))dynamic.push({owner,kind:'STAR_REEXPORT_MEMBERS_UNKNOWN'});
  for(const dest of names){
   if(dest===owner||GENERATED.has(dest))continue;
   if(text.includes(dest))add(owner,dest,'PATH',dest,text);
  }
  // A filename-only mention is not proven to resolve to a particular file.
  for(const [b,dests] of byBase){
   if(dests.length!==1||b.length<8||!text.includes(b))continue;
   const dest=dests[0];if(dest===owner||text.includes(dest)||GENERATED.has(dest))continue;
   if(/\.(mjs|js|json|md|yml|py|html)$/.test(b))add(owner,dest,'BASENAME',b,text);
  }
 }
 edges.sort((a,b)=>a.from.localeCompare(b.from)||a.to.localeCompare(b.to)||a.kind.localeCompare(b.kind));
 for(const edge of edges){byPath.get(edge.to).consumer_ids.push(edge.from);byPath.get(edge.from).dependency_ids.push(edge.to);}
 for(const obj of objects){obj.consumer_ids=uniqueSorted(obj.consumer_ids);obj.dependency_ids=uniqueSorted(obj.dependency_ids);}
 const proposalOwners=new Map();for(const obj of objects){if(!obj.naming.markers.length)continue;const p=obj.naming.universal_proposal;proposalOwners.set(p,[...(proposalOwners.get(p)??[]),obj.path]);}
 for(const obj of objects){
  if(!obj.naming.markers.length)continue;
  const p=obj.naming.universal_proposal,clash=(pathSet.has(p)&&p!==obj.path)||(proposalOwners.get(p)??[]).length>1;
  if(clash)obj.naming.decision='BLOCKED_TARGET_NAME_COLLISION';
  if(obj.naming.decision==='PROPOSE_REVERSIBLE_RENAME'&&obj.consumer_ids.some(x=>x.startsWith('.github/')))obj.naming.decision='BLOCKED_WORKFLOW_CONSUMER';
  if(obj.naming.decision==='PROPOSE_REVERSIBLE_RENAME'&&obj.consumer_ids.some(x=>x.startsWith('contracts/')))obj.naming.decision='BLOCKED_CONTRACT_CONSUMER';
  obj.unresolved=[...dynamic.filter(x=>x.owner===obj.path).map(x=>x.kind)];
  if(isExternalBoundary(obj.path))obj.unresolved.push('EXTERNAL_CONSUMER_NOT_ATTESTED');
  if(obj.naming.markers.length)obj.unresolved.push('HUMAN_SEMANTIC_NAME_APPROVAL');
  obj.unresolved=uniqueSorted(obj.unresolved);
 }
 // An observable exported/configured name is a second class of object, not a file path.
 // Cross-file occurrences are lexical evidence only; keep all public IDs untouched.
 for(const sym of symbols){
  const marks=capturedPhase(sym.name);
  const publicName=['WIRE_SCHEMA','PACKAGE_SCRIPT','WORKFLOW_JOB','ENV_OR_CONFIGURATION_KEY'].includes(sym.kind);
  const current=sym.name,canonical=marks.length
   ?current.replace(/(?:^|[_-])(?:PR\d+|K\d+(?:[._]\d+)?|M\d+|V\d+|W\d+|R\d+|AUDIT\d+)(?=[_-]|$)/ig,
     (full)=>full[0]==='_'?'_domain':full[0]==='-'?'-domain':'domain')
   :current;
  sym.naming={markers:marks,current,universal_proposal:canonical,
   decision:!marks.length?'KEEP_STABLE':publicName?'BLOCKED_VERSIONED_OR_PUBLIC_ABI':'PROPOSE_SOURCE_ALIAS_ONLY',
   authority:'LEXICAL_HEURISTIC_PENDING_SEMANTIC_OWNER'};
  sym.static_consumers=uniqueSorted([...data].filter(([source,text])=>source!==sym.owner&&
   text.includes(current)).map(([source])=>source));
  sym.external='NOT_ATTESTED';
 }
 const flagged=objects.filter(x=>x.naming.markers.length);
 const domainCounts=Object.fromEntries(uniqueSorted(objects.map(x=>x.domain)).map(k=>[k,objects.filter(x=>x.domain===k).length]));
 const census={schema:SCHEMA,evidence:'STATIC_OWNED_SOURCE_ONLY',all_dynamic_and_external_consumers:'UNKNOWN',
  generation:{scope:'GIT_TRACKED_FILES',generated_files:[...GENERATED].sort(),reference_policy:'imports + exact tracked path + unique basename (lexical)'},
  counts:{files:objects.length,phase_labeled:flagged.length,other_names:objects.length-flagged.length,
   named_symbols:symbols.length,edges:edges.length,dynamic_observations:dynamic.length,
   domain_counts:domainCounts},objects,edges,symbols,
  dynamic_unknowns:dynamic.sort((a,b)=>a.owner.localeCompare(b.owner)||a.kind.localeCompare(b.kind)),
  deliberate_exclusions:['UNTRACKED_ARTIFACTS','LIVE_HOST','IMPORTED_REMOTE_PLUGINS','OPAQUE_DATA_DEPENDENCIES','RUNTIME_GENERATED_SYMBOLS','UNDISCOVERED_CALLERS']};
 return census;
}
function graphComponents(census){
 const paths=census.objects.map(x=>x.path),adj=new Map(paths.map(x=>[x,[]]));
 // Only runtime module imports define atomic SCC units. Documentation/path references
 // remain required consumers but must not create fictional runtime cycles.
 for(const e of census.edges)if(e.kind==='IMPORT')adj.get(e.from).push(e.to);
 let idx=0;const stack=[],on=new Set(),index=new Map(),low=new Map(),parts=[];
 function visit(v){index.set(v,idx);low.set(v,idx++);stack.push(v);on.add(v);
  for(const w of uniqueSorted(adj.get(v))){if(!index.has(w)){visit(w);low.set(v,Math.min(low.get(v),low.get(w)));}else if(on.has(w))low.set(v,Math.min(low.get(v),index.get(w)));}
  if(low.get(v)===index.get(v)){const s=[];let k;do{k=stack.pop();on.delete(k);s.push(k);}while(k!==v);parts.push(s.sort());}}
 for(const p of paths)if(!index.has(p))visit(p);
 return parts.sort((a,b)=>a[0].localeCompare(b[0]));
}
function waveFor(o){
 if(!o.naming.markers.length)return 'W0_KEEP';
 if(o.naming.decision==='PRESERVE_HISTORICAL_CONTRACT')return 'W4_HISTORY_VERSIONED';
 if(o.naming.decision.includes('BLOCKED')||o.unresolved.some(x=>x.startsWith('EXTERNAL')))return 'W3_PUBLIC_AND_PROTECTED';
 if(o.path.startsWith('src/'))return 'W2_INTERNAL_RUNTIME';
 return 'W1_TOOLING_AND_TESTS';
}
export function buildMigrationStrategy(census){
 const scc=graphComponents(census),pathToScc=new Map();scc.forEach((set,i)=>set.forEach(p=>pathToScc.set(p,i)));
 const items=census.objects.map(o=>{
  const wave=waveFor(o);
  const direct=census.edges.filter(e=>e.to===o.path);
  const danger=direct.filter(e=>e.consumer_class==='WORKFLOW'||e.consumer_class==='DOC_CONTRACT_OR_EXTERNAL');
  const tests=uniqueSorted(direct.filter(e=>e.from.startsWith('test/')||e.from.startsWith('checks/')).map(e=>e.from));
  return {path:o.path,domain:o.domain,phase_markers:o.naming.markers,
   action:o.naming.markers.length?'RENAME_PROPOSAL_ONLY':'KEEP',
   proposed_path:o.naming.universal_proposal,decision:o.naming.decision,wave,
   component:pathToScc.get(o.path),component_size:scc[pathToScc.get(o.path)].length,
   static_consumers:o.consumer_ids,static_dependencies:o.dependency_ids,
   external_blockers:uniqueSorted([...o.unresolved,...danger.map(x=>'REVIEW_'+x.consumer_class)]),
   target_oracles:tests,
   closure:{requires_all_consumers:true,requires_public_abi_compatibility:true,
    requires_positive_and_negative:true,requires_rollback:true,requires_external_witness:true},
   first_missing_leaf:o.naming.markers.length?'SEMANTIC_OWNER_APPROVAL_AND_EXTERNAL_READBACK':'NONE_FOR_NAME_KEEP'};
 });
 const candidates=items.filter(x=>x.phase_markers.length);
 const waves=['W0_KEEP','W1_TOOLING_AND_TESTS','W2_INTERNAL_RUNTIME','W3_PUBLIC_AND_PROTECTED','W4_HISTORY_VERSIONED'];
 const ranking=candidates.filter(x=>x.wave==='W1_TOOLING_AND_TESTS').sort((a,b)=>
  (a.static_consumers.length+a.component_size)-(b.static_consumers.length+b.component_size)||a.path.localeCompare(b.path));
 return {schema:PLAN_SCHEMA,oracle:'ALL_TRACKED_FILES_HAVE_A_DECISION_AND_ALL_PHASE_NAMES_HAVE_A_PROPOSAL',
  mode:'PROPOSE_ONLY_NOT_EXECUTION_OR_APPROVAL',
  abstract_dod:'Smaller, universal product names with no loss of behavior, provenance, public contracts or independent approvals.',
  global_engineering_dod:'SOURCE_COVERAGE_AND_GRAPH AND SEMANTIC_OWNER_REVIEW AND CONSUMER_CLOSURE AND TARGET_NATIVE_POSITIVE_NEGATIVE AND REVERSION AND EXTERNAL_APPROVAL',
  phases:[
   {id:'D0_INVENTORY',and:['TRACKED_SOURCE','ALL_NAMED_OBJECTS','EXPLICIT_OUTSIDE_VISIBILITY']},
   {id:'D1_MEANING',and:['PRODUCT_ONTOLOGY','CURRENT_OWNER','PROPOSED_DURABLE_NAME','NO_COLLISIONS_OR_BLOCKER']},
   {id:'D2_GRAPH',and:['STATIC_IMPORT_RESOLVED','PATH_CONSUMERS','WORKFLOW_CLI','DOC_TEST','DYNAMIC_AND_EXTERNAL_UNKNOWN']},
   {id:'D3_STRATEGY',and:['SCC_CLOSURE','WAVE_MEMBERSHIP','RENAME_PLAN','DEPRECATION_AND_CONSUMERS','ROLLBACK']},
   {id:'D4_PROOF',and:['SOURCE_AND_TESTS','NEGATIVE_MUTATIONS','FULL_TARGET_CI','SIGNED_AND_EXTERNAL_ORACLES']},
   {id:'D5_ACCEPT',and:['HUMAN_OWNER','HOST_CHECKS','EXTERNAL_CLIENT','MERGE_DECISION']}
  ],
  waves:waves.map(id=>({id,count:items.filter(x=>x.wave===id).length,
   purpose:{W0_KEEP:'No phase label: retain current owner unless separately proved duplicate.',
   W1_TOOLING_AND_TESTS:'Small reversible packages: first refactor tooling then their native oracles.',
   W2_INTERNAL_RUNTIME:'Internal source owners only after behavior/parity test and consumer readback.',
   W3_PUBLIC_AND_PROTECTED:'Signed manifests, server protocols, workflows and external user contracts require owner and host review.',
   W4_HISTORY_VERSIONED:'Preserve historical identity; introduce a versioned alias only with independent proof.'}[id]})),
  dependency_clusters:scc.filter(x=>x.length>1).map(x=>({members:x,reason:'SCC_MUST_MIGRATE_ATOMICALLY_OR_KEEP_ALIAS'})),
  first_reversible_candidates:ranking.slice(0,10).map(x=>({path:x.path,proposed_path:x.proposed_path,consumer_count:x.static_consumers.length,requires:'INDEPENDENT_SEMANTIC_OWNER_REVIEW'})),
  migration_protocol:['READ_ORIGINAL_GIT_HISTORY_AND_EXTERNAL_POLICY','CHOOSE_ONE_SMALLEST_SCC_SLICE',
   'PIN_BASE_AND_CONSUMER_IMPORT_GRAPH','DEMONSTRATE_SEMANTIC_EQUIVALENCE_AND_COMPAT_SHIM',
   'BLOB_ATOMIC_CHANGE_WITH_ALL_DIRECT_CONSUMERS','RUN_POSITIVE_AND_NEGATIVE_AND_ROLLBACK',
   'RERUN_INDEPENDENT_CI_AT_NEW_HEAD','READ_BACK_SHA_AND_EXTERNAL_CONSUMERS','REQUEST_REVIEW_NOT_AUTO_MERGE',
   'RE_FALSIFY_REMAINING_WAVES_AFTER_EACH_SLICE'],
  threshold:'ALL_SOURCE_ENTRIES_HAVE_ONE_WAVE_AND_ACTION; GLOBAL_ACCEPTANCE_REMAINS_BLOCKED_EXTERNAL',
  objects:items,
  named_objects:census.symbols.map(x=>({name:x.name,owner:x.owner,kind:x.kind,line:x.line??null,
   naming:x.naming,static_consumers:x.static_consumers,external:'NOT_ATTESTED'})),
  total_candidates:candidates.length,
  next_unresolved:'ACTUAL_DYNAMIC_EXTERNAL_CONSUMER_SURVEY_AND_OWNER_SEMANTIC_APPROVAL_FOR_FIRST_CANDIDATE'};
}
export function snapshot({root=ROOT,paths=trackedFiles(root),read=(p)=>readFileSync(resolve(root,p))}={}){
 const census=buildArchitectureCensus({root,paths,read});
 const strategy=buildMigrationStrategy(census);
 if(strategy.named_objects.length!==census.symbols.length)throw Error('NAMED_OBJECTS_MISSING');
 if(strategy.objects.length!==census.objects.length||strategy.total_candidates!==census.counts.phase_labeled)throw Error('CENSUS_SCOPE_MISMATCH');
 if(new Set(strategy.objects.map(o=>o.path)).size!==census.objects.length)throw Error('CENSUS_DUPLICATE_OBJECT');
 for(const e of census.edges)if(!census.objects.some(o=>o.path===e.from)||!census.objects.some(o=>o.path===e.to))throw Error('DANGLING_CONSUMER_EDGE');
 for(const o of strategy.objects)if(o.phase_markers.length&&(!o.proposed_path||!o.wave||!o.decision||!o.closure?.requires_rollback))throw Error('UNCLASSIFIED_PHASE_NAME');
 return {census,strategy};
}
function json(v){return JSON.stringify(v,null,2)+'\n';}
export function receipt(census,strategy){return {
 schema:'ikant-architecture-census-lock/1',proof:'STATIC_CENSUS_DIGEST_NOT_EXTERNAL_AUTHORITY',
 files:census.counts.files,phase_names:census.counts.phase_labeled,
 edges:census.counts.edges,named_symbols:census.counts.named_symbols,
 dynamic_unknowns:census.counts.dynamic_observations,
 census_sha256:sha256(json(census)),strategy_sha256:sha256(json(strategy)),
 generation:'node scripts/architecture-census.mjs --check; ARCH_CENSUS_OUTPUT_DIR=/private/output node scripts/architecture-census.mjs --check',
 external:'BLOCKED_EXTERNAL'};}
export function checkSnapshots({root=ROOT,paths=trackedFiles(root),read=(p)=>readFileSync(resolve(root,p))}={}){
 const {census,strategy}=snapshot({root,paths,read});
 const expected={[RECEIPT_PATH]:json(receipt(census,strategy))};
 const differences=[];
 for(const [file,payload] of Object.entries(expected)){
  if(!existsSync(resolve(root,file))||readFileSync(resolve(root,file),'utf8')!==payload)differences.push(file);
 }
 return {status:differences.length?'REFUTED':'PASS_SCOPED',differences,census,strategy};
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 const mode=process.argv[2]??'--check';
 if(!['--write','--check','--summary'].includes(mode)){console.error('USAGE: node scripts/architecture-census.mjs --check|--write|--summary');process.exitCode=2;}
 else{
  const {census,strategy}=snapshot();
  if(mode==='--write')writeFileSync(resolve(ROOT,RECEIPT_PATH),json(receipt(census,strategy)));
  const outputDir=process.env.ARCH_CENSUS_OUTPUT_DIR;
  if(outputDir){
   const dir=resolve(outputDir);
   if(!dir.startsWith(resolve(ROOT)+'/')&&!process.env.RUNNER_TEMP)throw Error('OUTPUT_DIR_MUST_BE_REPO_SUBDIR_OR_APPROVED_CI');
   mkdirSync(dir,{recursive:true});
   writeFileSync(resolve(dir,CENSUS_PATH),json(census));
   writeFileSync(resolve(dir,STRATEGY_PATH),json(strategy));
  }
  const differences=mode==='--check'?checkSnapshots().differences:[];
  console.log(JSON.stringify({schema:'ikant-architecture-census-receipt/1',
   status:differences.length?'REFUTED':'PASS_SCOPED',mode,files:census.counts.files,
   phase_names:census.counts.phase_labeled,edges:census.counts.edges,
   named_symbols:census.counts.named_symbols,dynamic_unknowns:census.counts.dynamic_observations,
   decision_count:strategy.objects.length,candidate_count:strategy.total_candidates,
   first_candidates:strategy.first_reversible_candidates.slice(0,3),differences,
   external:'BLOCKED_EXTERNAL',
   proof_ceiling:'SOURCE_GRAPH_NOT_DYNAMIC_CLOSED_OR_GLOBALLY_MINIMAL'}));
  if(differences.length)process.exitCode=1;
 }
}
