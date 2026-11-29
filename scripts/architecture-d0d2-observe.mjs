/** D0-D2 finite source audit: Git bytes + ESM exports, no target source evaluation. */
import vm from 'node:vm';
import {builtinModules} from 'node:module';
import {execFileSync} from 'node:child_process';
import {readFileSync,realpathSync,lstatSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {resolve,dirname,sep,posix} from 'node:path';
import {fileURLToPath} from 'node:url';
const ROOT=resolve(fileURLToPath(new URL('..',import.meta.url)));
const builtins=new Set(builtinModules.map(x=>x.replace(/^node:/,'')));
const git=(...a)=>execFileSync('git',a,{cwd:ROOT,encoding:'utf8'}).trim();
function treeRows(cmd,args){
  const out=execFileSync('git',[cmd,...args],{cwd:ROOT}).toString('utf8');
  const map=new Map();
  for(const row of out.split('\0').filter(Boolean)){
    const i=row.indexOf('\t'),left=row.slice(0,i).split(' '),path=row.slice(i+1);
    if(i<0||map.has(path))throw Error('DUPLICATE_OR_MALFORMED_GIT_RECORD');
    map.set(path,{mode:left[0],sha:left[cmd==='ls-tree'?2:1]});
  }
  return map;
}
function bytes(path){
  const file=resolve(ROOT,path);
  if(!file.startsWith(ROOT+sep)||!lstatSync(file).isFile()||realpathSync(file)!==file)
    throw Error('TRACKED_PATH_UNSAFE:'+path);
  return readFileSync(file);
}
function sha1blob(b){return createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex');}
function destination(owner,spec,modules){
  if(spec.startsWith('node:')||builtins.has(spec))return {kind:'NODE_BUILTIN'};
  if(!spec.startsWith('.'))return {kind:'UNKNOWN_PACKAGE'};
  const base=posix.normalize(posix.join(posix.dirname(owner),spec));
  const file=[base,base+'.mjs',base+'.js',base+'/index.mjs'].find(p=>modules.has(p));
  return file?{kind:'STATIC_IMPORT',path:file}:{kind:'UNRESOLVED_IMPORT'};
}
export async function observe(){
  if(typeof vm.SourceTextModule!=='function')throw Error('NODE_VM_MODULES_FLAG_REQUIRED');
  const tree=treeRows('ls-tree',['-rz','HEAD']),index=treeRows('ls-files',['-s','-z']);
  const objects=[],drift=[];
  for(const [path,info] of tree){
    const b=bytes(path),digest=sha1blob(b),idx=index.get(path);
    if(!idx||idx.sha!==info.sha||idx.mode!==info.mode||digest!==info.sha)drift.push(path);
    objects.push({path,sha:info.sha,mode:info.mode});
  }
  for(const path of index.keys())if(!tree.has(path))drift.push(path);
  const sourcePaths=objects.map(x=>x.path).filter(p=>/^src\/.*\.m?js$/.test(p)).sort();
  const paths=new Set(sourcePaths),modules=new Map(),issues=[],edges=[],unknowns=[],synthetics=new Map();
  for(const path of sourcePaths){
    try{modules.set(path,new vm.SourceTextModule(bytes(path).toString('utf8'),{identifier:path}));}
    catch(e){issues.push({path,kind:'PARSE',detail:String(e.message).slice(0,160)});}
  }
  for(const [path,m] of modules){
    for(const specifier of m.dependencySpecifiers){
      const d=destination(path,specifier,paths);
      edges.push({consumer:path,provider:d.path??null,specifier,kind:d.kind});
      if(d.kind==='UNKNOWN_PACKAGE'||d.kind==='UNRESOLVED_IMPORT')unknowns.push({path,kind:d.kind,specifier});
    }
    const body=bytes(path).toString('utf8');
    if(/\bimport\s*\(/.test(body))unknowns.push({path,kind:'DYNAMIC_IMPORT_UNOBSERVED'});
    if(/\b(?:eval|Function)\s*\(/.test(body))unknowns.push({path,kind:'DYNAMIC_CODE_UNOBSERVED'});
  }
  async function linker(spec,ref){
    const d=destination(ref.identifier,spec,paths);
    if(d.kind==='STATIC_IMPORT'){
      if(!modules.has(d.path))throw Error('MISSING_MODULE:'+d.path);
      return modules.get(d.path);
    }
    if(d.kind==='NODE_BUILTIN'){
      const canonical=spec.startsWith('node:')?spec:'node:'+spec;
      if(!synthetics.has(canonical)){
        const names=Object.keys(await import(canonical));
        synthetics.set(canonical,new vm.SyntheticModule(names,()=>{},{identifier:canonical}));
      }
      return synthetics.get(canonical);
    }
    throw Error('UNRESOLVED:'+spec);
  }
  for(const [path,m] of modules)if(m.status==='unlinked'){
    try{await m.link(linker);}catch(e){issues.push({path,kind:'LINK',detail:String(e.message).slice(0,160)});}
  }
  const exports=[];
  for(const [path,m] of modules){
    if(m.status!=='linked'){issues.push({path,kind:'NOT_LINKED',detail:m.status});continue;}
    try{for(const name of Object.getOwnPropertyNames(m.namespace).sort())exports.push({owner:path,name});}
    catch(e){issues.push({path,kind:'NAMESPACE',detail:String(e.message).slice(0,160)});}
  }
  const dirty=git('status','--porcelain','--untracked-files=no')!=='';
  return {schema:'ikant-d0d2-observation/1',head:git('rev-parse','HEAD'),tree:git('rev-parse','HEAD^{tree}'),
    counts:{tracked:objects.length,source_modules:sourcePaths.length,exports:exports.length,edges:edges.length,unknowns:unknowns.length},
    objects,sourcePaths,exports,edges,unknowns,issues,drift,dirty,
    pass_scope:{D0:drift.length===0&&!dirty,D1:issues.length===0&&exports.length>0},
    limits:{private_symbols:'NOT_EXHAUSTIVELY_CENSUSED',dynamic_consumers:'UNKNOWN',external_consumers:'UNKNOWN',
      architecture_minimum:'NOT_PROVEN'}};
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
  observe().then(x=>{console.log(JSON.stringify(x));if(!x.pass_scope.D0||!x.pass_scope.D1)process.exitCode=1;})
   .catch(e=>{console.error('D0_D2_BLOCKED '+e.message);process.exitCode=2;});
}