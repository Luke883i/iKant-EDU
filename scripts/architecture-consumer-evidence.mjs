/** Source-scoped dynamic caller census. Lexical observations are never proof of executed calls. */
import {readFileSync,writeFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {posix,resolve,dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
import {trackedFiles} from './architecture-census.mjs';
const ROOT=resolve(dirname(fileURLToPath(import.meta.url)),'..');
const BOUNDARY_PATH='contracts/architecture-consumer-boundaries.json';
const targetRuntime=new Set(['BLOCKED_EXTERNAL','NOT_AN_EXECUTED_CONSUMER_WITNESS']);
const lexical=/\b(import|require|importlib\.import_module|__import__)\s*\(\s*([^)\n]{0,220})\)/g;
const unique=arr=>[...new Set(arr)].sort();
const isCode=path=>/\.(?:mjs|js|cjs|py)$/.test(path);
function resolveLiteral(owner,value,paths){
 if(!value.startsWith('.'))return {kind:'NON_RELATIVE_REQUEST',target:null};
 const p=posix.normalize(posix.join(posix.dirname(owner),value));
 const candidate=[p,p+'.mjs',p+'.js',p+'.cjs',p+'/index.mjs'];
 const target=candidate.find(x=>paths.has(x))??null;
 return {kind:target?'TRACKED_LITERAL_MODULE':'UNRESOLVED_LITERAL_MODULE',target};
}
export function scanDynamic({paths,read}){
 const inventory=unique(paths),present=new Set(inventory),sites=[];
 for(const path of inventory.filter(isCode)){
  const body=String(read(path));
  for(const m of body.matchAll(lexical)){
   const expression=m[2].trim();
   const match=/^(['"])([^'"\n]*)\1$/.exec(expression);
   const literal=match?.[2]??null;
   const resolved=literal===null?{kind:'COMPUTED_OR_UNCERTAIN',target:null}:resolveLiteral(path,literal,present);
   sites.push({owner:path,line:body.slice(0,m.index).split('\n').length,api:m[1],
    expression:expression.slice(0,120),literal,classification:resolved.kind,
    provider:resolved.target,certainty:'LEXICAL_CANDIDATE_NOT_EXECUTION'});
  }
 }
 return sites.sort((a,b)=>a.owner.localeCompare(b.owner)||a.line-b.line||a.api.localeCompare(b.api));
}
export function verifyBoundaries(boundaries,paths){
 const errors=[],known=new Set(paths);
 if(boundaries?.schema!=='ikant-architecture-consumer-boundaries/1'||!Array.isArray(boundaries.sources))
  return ['BOUNDARY_CONTRACT_INVALID'];
 if(!boundaries.sources.some(x=>x.kind==='PUBLIC_REPOSITORY_REFERENCE_ONLY')||
    !boundaries.sources.some(x=>x.kind==='DECLARED_IN_REPO_BOUNDARY'))
  errors.push('BOUNDARY_FAMILY_MISSING');
 if(!Array.isArray(boundaries.unresolved)||!boundaries.unresolved.some(x=>x.acceptance==='BLOCKED_EXTERNAL'))
  errors.push('OPEN_WORLD_UNKNOWN_HIDDEN');
 const ids=new Set();
 for(const item of boundaries.sources){
  if(!item.id||ids.has(item.id))errors.push('DUPLICATE_BOUNDARY_ID');
  ids.add(item.id);
  if(!targetRuntime.has(item.external_status))errors.push('FORGED_EXTERNAL_PASS:'+item.id);
  if(item.kind==='DECLARED_IN_REPO_BOUNDARY'){
   if(!Array.isArray(item.files)||!item.files.length)errors.push('BOUNDARY_FILES_MISSING:'+item.id);
   for(const file of item.files??[])if(!known.has(file))errors.push('BOUNDARY_OWNER_MISSING:'+file);
  }else if(item.kind==='PUBLIC_REPOSITORY_REFERENCE_ONLY'){
   if(!/^[a-f0-9]{40}$/.test(item.blob_sha??'')||!item.repository||!item.path)
    errors.push('REFERENCE_PROVENANCE_MISSING:'+item.id);
  }else errors.push('UNKNOWN_BOUNDARY_KIND:'+item.id);
 }
 if(boundaries.gate!=='EXTERNAL_CONSUMER_CLOSURE_REQUIRES_DECLARED_SURFACES_AND_INDEPENDENT_CLIENT_OWNER_ATTESTATION; IF ABSENT FAIL_CLOSED')
  errors.push('EXTERNAL_GATE_WEAKENED');
 return unique(errors);
}
function readTrace(path,known){
 if(!path)return [];
 const raw=readFileSync(path,'utf8').split('\n').filter(Boolean);
 const observed=[];
 for(const line of raw){
  const row=JSON.parse(line);
  if(row.schema!=='ikant-architecture-import-edge/1'||typeof row.consumer!=='string'||typeof row.provider!=='string')
   throw Error('UNTRUSTED_IMPORT_TRACE');
  // The trace itself is produced by a native runner, not proof of all dynamic paths.
  if(known.has(row.consumer)&&known.has(row.provider))
   observed.push({...row,certainty:'TARGET_RUNTIME_OBSERVED_EDGE'});
 }
 return observed;
}
export function buildConsumerEvidence({paths=trackedFiles(ROOT),read=p=>readFileSync(resolve(ROOT,p),'utf8'),boundaries=null,trace=[]}={}){
 const b=boundaries??JSON.parse(String(read(BOUNDARY_PATH))),errors=verifyBoundaries(b,paths);
 const dynamic_sites=scanDynamic({paths,read}),codeFiles=paths.filter(isCode);
 const packageJson=paths.includes('package.json')?JSON.parse(String(read('package.json'))):{scripts:{}};
 const entrypoints=Object.entries(packageJson.scripts??{}).map(([name,command])=>({
  owner:'package.json',name,command,kind:'DECLARED_CLI_NOT_EXECUTION'}));
 return {schema:'ikant-architecture-consumer-evidence/1',
  source:'GIT_TRACKED_CODE_PLUS_DECLARED_BOUNDARIES',files_scanned:codeFiles.length,
  dynamic_sites,entrypoints,public_boundaries:b.sources,open_world:b.unresolved,
  observed_runtime_edges:trace,
  counts:{dynamic_candidates:dynamic_sites.length,computed_or_uncertain:dynamic_sites.filter(x=>x.classification==='COMPUTED_OR_UNCERTAIN').length,
   tracked_literals:dynamic_sites.filter(x=>x.classification==='TRACKED_LITERAL_MODULE').length,
   declared_boundaries:b.sources.filter(x=>x.kind==='DECLARED_IN_REPO_BOUNDARY').length,
   public_references:b.sources.filter(x=>x.kind==='PUBLIC_REPOSITORY_REFERENCE_ONLY').length,
   traced_edges:trace.length},
  issues:errors,acceptance:{source_boundary_registry:errors.length?'REFUTED':'PASS_SCOPED',
   dynamic_executions:'FINITE_TRACE_ONLY_NOT_CLOSED_WORLD',
   external_consumers:'BLOCKED_EXTERNAL',all_consumers:'NOT_ATTESTED'}};
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 try{
  const args=process.argv.slice(2);
  if(args.some(x=>!x.startsWith('--trace=')&&!x.startsWith('--out=')))throw Error('USAGE');
  const file=x=>args.find(a=>a.startsWith(x))?.slice(x.length)??null;
  const paths=trackedFiles(ROOT),result=buildConsumerEvidence({paths,trace:readTrace(file('--trace='),new Set(paths))});
  const output=JSON.stringify(result,null,2)+'\n';
  const out=file('--out=');
  if(out)writeFileSync(out,output);else process.stdout.write(output);
  if(result.issues.length)process.exitCode=1;
 }catch(e){console.error('CONSUMER_CENSUS_BLOCKED '+e.message);process.exitCode=2;}
}