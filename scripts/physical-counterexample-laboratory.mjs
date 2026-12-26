/**
 * Execute source mutations in isolated fixtures while retaining domain-owned oracles.
 * A nonzero process exit alone is insufficient: require an exact failed TAP oracle.
 */
import {readFileSync,writeFileSync,mkdtempSync,cpSync,mkdirSync,rmSync} from 'node:fs';
import {join,dirname} from 'node:path';
import {tmpdir} from 'node:os';
import {spawnSync} from 'node:child_process';

const namedTap=(stdout,kind,oracle)=>String(stdout??'').split('\n').some(line=>{
 const hit=new RegExp('^'+kind+' \\d+ - (.+)$').exec(line.trim());
 return hit&&!/# (?:SKIP|TODO)/.test(line)&&
  (hit[1]===oracle||hit[1].startsWith(oracle+':')||hit[1].startsWith(oracle+' '));
});

/**
 * K3 native source counterexamples: the test/mutation table belongs to each
 * K3 owner. Share ONLY disposable fixture and process orchestration.
 * A valid source edit must fail the named native TAP oracle, not just any test.
 * Git mode creates a synthetic local history for tests that require clean HEAD.
 */
export function runNativePhysicalMutants({root,mutations,oracleTest,folders,files,
 tempPrefix,expectedTests=null,patterned=false,gitFixture=false,copyCI=false,timeoutMs=40000,maxBuffer=3000000,observe=null}){
 if(observe!==null&&typeof observe!=='function')throw Error('MUTATION_OBSERVER_INVALID');
 const survivors=[];
 const env=Object.fromEntries(Object.entries(process.env).filter(([key])=>key!=='NODE_TEST_CONTEXT'));
 const run=(dir,command,args)=>spawnSync(command,args,{cwd:dir,encoding:'utf8',timeout:timeoutMs,maxBuffer,env});
 const git=(dir,...args)=>run(dir,'git',args);
 for(const m of mutations){
  const dir=mkdtempSync(join(tmpdir(),tempPrefix));
  const before=survivors.length;let detected=false;
  try{
   for(const folder of folders)cpSync(join(root,folder),join(dir,folder),{recursive:true});
   for(const file of files){mkdirSync(dirname(join(dir,file)),{recursive:true});cpSync(join(root,file),join(dir,file));}
   if(copyCI){mkdirSync(join(dir,'.github','workflows'),{recursive:true});
    cpSync(join(root,'.github/workflows/ci.yml'),join(dir,'.github/workflows/ci.yml'));}
   if(gitFixture){
    for(const args of [['init','-q'],['config','user.email','local-falsifier@invalid.example'],
     ['config','user.name','Local physical counterexample'],['add','-A'],['commit','-qm','synthetic test baseline']]){
      const r=git(dir,...args);if(r.status!==0)throw Error('SYNTHETIC_GIT_FIXTURE_FAILED:'+r.stderr);
    }
   }
   const native=['--test',...(patterned?['--test-name-pattern='+m.expect]:[]),oracleTest],positive=run(dir,process.execPath,native);
   if(positive.error||positive.status!==0||!positive.stdout.includes('# fail 0')||
     (expectedTests!==null&&!positive.stdout.includes('# tests '+expectedTests))||
     (patterned&&!namedTap(positive.stdout,'ok',m.expect))){
    survivors.push({id:m.id,status:'BASELINE_NOT_GREEN'});continue;
   }
   const path=join(dir,m.path),original=readFileSync(path,'utf8');
   if(original.split(m.anchor).length!==2){survivors.push({id:m.id,status:'INVALID_MUTANT_ANCHOR'});continue;}
   writeFileSync(path,original.replace(m.anchor,m.change));
   if(m.path.endsWith('.mjs')&&run(dir,process.execPath,['--check',m.path]).status!==0){
    survivors.push({id:m.id,status:'INVALID_MUTANT_SYNTAX'});continue;
   }
   if(gitFixture){
    const add=git(dir,'add','-A'),commit=git(dir,'commit','-qm','physical mutant: '+m.id);
    if(add.status!==0||commit.status!==0){survivors.push({id:m.id,status:'MUTANT_GIT_COMMIT_FAILED'});continue;}
   }
   const negative=run(dir,process.execPath,native);
   // The exact named TAP test must fail. Failure of another test or syntax
   // error is not evidence that this mutation was detected by its oracle.
   const named=namedTap(negative.stdout,'not ok',m.expect);
   if(negative.error||typeof negative.status!=='number'||negative.status===0||!named||
      (expectedTests!==null&&!negative.stdout.includes('# tests '+expectedTests)))
    survivors.push({id:m.id,status:'SURVIVED_OR_WRONG_ORACLE'});
   else detected=true;
  }catch(e){survivors.push({id:m.id,status:'FIXTURE_ERROR',detail:String(e).slice(0,180)});}
  finally{
   rmSync(dir,{recursive:true,force:true});
   // A selected ID is not a native observation. Emit only after the actual
   // fixture attempt, and never turn a missing outcome into a kill.
   if(observe)observe({id:m.id,status:detected&&survivors.length===before?'KILLED':survivors.length===before?'INVALID_EXECUTION':survivors.at(-1).status});
  }
 }
 return survivors;
}

/** Isolated, source-committed Git lesions for source-only CLI contracts.
 * A green original run, a different committed tree and the EXACT expected
 * denial reason are required; the target's own checker remains authoritative.
 */
export function runGitPhysicalMutants({root,mutations,checker,tempPrefix,positive='PASS_SCOPED_SOURCE_ONLY',timeoutMs=30000}){
 const survivors=[],killed=[];
 const env=Object.fromEntries(Object.entries(process.env).filter(([key])=>key!=='NODE_TEST_CONTEXT'));
 const call=(dir,command,args)=>spawnSync(command,args,{cwd:dir,encoding:'utf8',timeout:timeoutMs,maxBuffer:1024*1024,env});
 for(const m of mutations){
  const dir=mkdtempSync(join(tmpdir(),tempPrefix));
  try{
   const clone=call(root,'git',['clone','--local','-q',root,dir]);
   if(clone.status!==0){survivors.push({id:m.id,reason:'CLONE_FAILED'});continue;}
   call(dir,'git',['config','user.email','local-mutation@invalid.example']);
   call(dir,'git',['config','user.name','Local physical falsification']);
   const before=call(dir,'git',['rev-parse','HEAD^{tree}']).stdout.trim();
   const evaluate=()=>call(dir,process.execPath,[join(root,checker),'--root='+dir]);
   const green=evaluate();
   if(green.status!==0||!green.stdout.includes(positive)){
    survivors.push({id:m.id,reason:'POSITIVE_PREIMAGE_NOT_GREEN'});continue;}
   const at=join(dir,m.file),original=readFileSync(at,'utf8');let changed;
   if(m.transform)changed=JSON.stringify(m.transform(JSON.parse(original)),null,2)+'\n';
   else if(m.replace){if(original.split(m.replace[0]).length!==2){survivors.push({id:m.id,reason:'AMBIGUOUS_SOURCE_ANCHOR'});continue;}
    changed=original.replace(m.replace[0],m.replace[1]);}
   else{if(original.split(m.from).length!==2){survivors.push({id:m.id,reason:'AMBIGUOUS_SOURCE_ANCHOR'});continue;}
    changed=original.replace(m.from,m.to);}
   writeFileSync(at,changed);
   if(at.endsWith('.mjs')&&call(dir,process.execPath,['--check',at]).status!==0){
    survivors.push({id:m.id,reason:'SYNTAX_INVALID'});continue;}
   const add=call(dir,'git',['add','-A']);
   const commit=call(dir,'git',['commit','-qm','mutant: '+m.id]);
   const after=call(dir,'git',['rev-parse','HEAD^{tree}']).stdout.trim();
   if(add.status!==0||commit.status!==0){survivors.push({id:m.id,reason:'NO_PHYSICAL_GIT_CHANGE'});continue;}
   const red=evaluate();
   if(red.status!==1||!red.stderr.includes(m.expected)){
    survivors.push({id:m.id,reason:'SURVIVED_OR_WRONG_ORACLE',observed:String(red.stderr).slice(-180)});continue;}
   killed.push({id:m.id,expected:m.expected,outcome:'KILLED',original_tree:before,mutant_tree:after});
  }catch(e){survivors.push({id:m.id,reason:'FIXTURE_ERROR',detail:String(e).slice(0,140)});}
  finally{rmSync(dir,{recursive:true,force:true});}
 }
 return {survivors,killed};
}
