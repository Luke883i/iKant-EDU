import {readFileSync,writeFileSync} from 'node:fs';
import {resolve,dirname,join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {execFileSync,spawnSync} from 'node:child_process';
const root=resolve(dirname(fileURLToPath(import.meta.url)),'..');
const git=(...args)=>execFileSync('git',args,{cwd:root,encoding:'utf8',timeout:15000}).trim();
if(process.env.GITHUB_ACTIONS!=='true'||process.env.IKANT_ISOLATED_MUTATION_RUNNER!=='1'||
 resolve(process.env.GITHUB_WORKSPACE??'')!==root||git('status','--porcelain','--untracked-files=no')!=='')
 throw Error('ISOLATED_APPROVED_CLEAN_RUNNER_REQUIRED');
const baseline=git('rev-parse','HEAD');
const tests='test/session-transaction-recovery.test.mjs';
const store='src/store.mjs',host='src/session-chat.mjs';
const attacks=[
 ['fingerprint',store,'if(prior.fingerprint!==fingerprint)return unknown','if(false)return unknown','Recovery ephemeral:'],
 ['absence',store,"if(!prior)return unknown('REQUEST_NOT_PROVEN');","if(!prior)return Object.freeze({status:'NOT_APPLIED',evidence:'NO_COMMIT_WITNESS'});",'Recovery ephemeral:'],
 ['pending',store,"if(this.pending.has(scope))return unknown('REQUEST_SCOPE_BUSY');","if(false)return unknown('REQUEST_SCOPE_BUSY');",'Recovery pending:'],
 ['consent',host,"if(a.persist&&(!allowDurable||!vault.db))throw new TypeError('LOCAL_PERSIST_REQUIRES_OPERATOR_AND_USER');\n  const observation=vault.reconcileTurn","if(false)throw new TypeError('LOCAL_PERSIST_REQUIRES_OPERATOR_AND_USER');\n  const observation=vault.reconcileTurn",'Recovery durable:'],
 ['integrity',store,"if(hash(row.state)!==row.digest)throw new Error('STATE_INTEGRITY_FAILURE');\n      const state=JSON.parse(row.state);","if(false)throw new Error('STATE_INTEGRITY_FAILURE');\n      const state=JSON.parse(row.state);",'Recovery durable:'],
 ['stale_cache',store,"const state=JSON.parse(row.state);\n      if(state.seq!==row.seq)throw new Error('STATE_SEQ_CONFLICT');","const state=this.load(principal,session);\n      if(state.seq!==row.seq)throw new Error('STATE_SEQ_CONFLICT');",'Recovery durable:'],
 ['memory_durability',store,"this.dbPath===':memory:'?'SQLITE_PROCESS_LOCAL_READBACK':'SQLITE_VERIFIED_READBACK'","'SQLITE_VERIFIED_READBACK'",'Recovery in-memory SQLite'],
 ['authorization',host,"input.event!=='reconcile_turn'||input.ack!=='CALLER_REQUESTED_LOCAL_RECONCILIATION'","input.event!=='reconcile_turn'",'Recovery ephemeral:'],
 ['transport',host,"if(e.event==='reconcile_turn'){","if(e.event==='reconcile_turn_REMOVED'){",'Recovery transport:'],
 ['host_terminal_missing',host,"lastTerminal=Object.freeze({status:'LOCAL_DISPOSITION_RECORDED'","lastTerminal=null;void Object.freeze({status:'LOCAL_DISPOSITION_RECORDED'",'Recovery transport:'],
 ['host_terminal_scope',host,'lastTerminal.session===observation.session&&lastTerminal.turn===observation.turn','lastTerminal.turn===observation.turn','Recovery transport:'],
 ['automatic_retry',store,"turn:prior.turn,state_seq:state.seq,evidence,delivery:'NOT_ATTESTED',automatic_retry:false","turn:prior.turn,state_seq:state.seq,evidence,delivery:'NOT_ATTESTED',automatic_retry:true",'Recovery ephemeral:']
];
const run=(pattern)=>spawnSync(process.execPath,['--test','--test-name-pattern='+pattern,tests],{cwd:root,encoding:'utf8',timeout:45000,maxBuffer:2**20});
const results=[];
try{
 for(const [id,path,before,after,pattern] of attacks){
  const valid=run(pattern);
  if(valid.error||valid.status!==0||!/# pass [1-9]/.test(valid.stdout??''))throw Error('INVALID_BASELINE:'+id+' '+(valid.stdout??'').slice(-1000));
  const filename=join(root,path),original=readFileSync(filename,'utf8');
  if(original.split(before).length!==2)throw Error('INVALID_ANCHOR:'+id);
  writeFileSync(filename,original.replace(before,after));
  const syntax=spawnSync(process.execPath,['--check',path],{cwd:root,encoding:'utf8',timeout:10000});
  if(syntax.error||syntax.status!==0)throw Error('INVALID_SYNTAX:'+id);
  git('add','--',path);
  git('-c','user.name=Mutation Test Fixture','-c','user.email=mutation@example.invalid','commit','-qm','test-only transaction recovery mutant');
  const mutated=run(pattern),output=(mutated.stdout??'')+'\n'+(mutated.stderr??'');
  const killed=!mutated.error&&mutated.status!==0&&output.includes('not ok')&&output.includes(pattern)&&/# fail [1-9]/.test(output);
  results.push({id,outcome:killed?'KILLED':mutated.status===0?'SURVIVED':'INVALID',mutant_commit:git('rev-parse','HEAD')});
  git('reset','--hard',baseline);
 }
}finally{git('reset','--hard',baseline);}
console.log(JSON.stringify({schema:'ikant-transaction-recovery-physical-falsification/1',source:baseline,results},null,2));
if(results.length!==attacks.length||results.some(x=>x.outcome!=='KILLED'))process.exitCode=1;
