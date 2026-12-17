import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,mkdtempSync,mkdirSync,rmSync,copyFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join,dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
import {spawnSync} from 'node:child_process';
import {SOURCE_FILES} from '../src/session-bootstrap.mjs';

const root=fileURLToPath(new URL('../',import.meta.url));
test('Identity behavior physical lesions: actual core assertions, neutral control, no worktree writes',{timeout:60000},()=>{
 const dir=mkdtempSync(join(tmpdir(),'ikant-identity-lesions-'));
 try{
  for(const p of [...new Set([...SOURCE_FILES,'test/identity-behavior-coherence.test.mjs'])]){
   const dst=join(dir,p);mkdirSync(dirname(dst),{recursive:true});copyFileSync(join(root,p),dst);
  }
  const path=join(dir,'src/core.mjs'),original=readFileSync(path,'utf8');
  const lesions=[
   ['drop-native-route','const modelAnswer=typedIdentity?.answer??','const modelAnswer=null??'],
   ['wrong-phenomenology','La mia esperienza soggettiva non è dimostrata; il suo stato epistemico resta sconosciuto. Le mie operazioni funzionali non sono prova di coscienza.','Possiedo un’esperienza interiore certa.'],
   ['skip-answer-replay','if(typedIdentity&&(result.provider_executed!==false||result.answer!==typedIdentity.answer))return false;','if(false)return false;'],
   ['skip-witness-replay','if(stable(result?.response_observation?.identity_projection??null)!==stable(expectedIdentity))return false;','if(false)return false;'],
   ['omit-subject-recovery','result?.intent?.subject_scope!==actual.subject_scope||','false||'],
   ['omit-memory-recovery','result?.memory?.opt_in_requested!==remembered||','false||'],
   ['drop-remember-gate','reflection.recurrent_review||feedbackBinding!==null||remember!==false','reflection.recurrent_review||feedbackBinding!==null'],
   ['neutral-comment','// V9.5 bounded constitutional queries: exact bilingual questions, not a','// V9.5 bounded constitutional queries: exact bilingual questions, not a (neutral)']
  ];
  const env={...process.env};delete env.NODE_TEST_CONTEXT;
  const run=()=>spawnSync(process.execPath,['--test','--test-reporter=tap','test/identity-behavior-coherence.test.mjs'],{cwd:dir,env,encoding:'utf8',timeout:15000,maxBuffer:2**20});
  const baseline=run();assert.equal(baseline.status,0,baseline.stdout+baseline.stderr);
  for(const [name,old,replacement] of lesions){
   assert.equal(original.split(old).length,2,name);
   try{
    writeFileSync(path,original.replace(old,()=>replacement));
    const syntax=spawnSync(process.execPath,['--check','src/core.mjs'],{cwd:dir,encoding:'utf8',timeout:10000});assert.equal(syntax.status,0,name+syntax.stderr);
    const result=run();assert.equal(result.error,undefined,name);
    if(name==='neutral-comment')assert.equal(result.status,0,result.stdout+result.stderr);
    else{assert.equal(result.status,1,name+' survived or crashed: '+result.stdout+result.stderr);assert.match(result.stdout,/not ok [1-6] - /u,name);assert.match(result.stdout,/ERR_ASSERTION/u,name);}
   }finally{writeFileSync(path,original);assert.equal(readFileSync(path,'utf8'),original);}
  }
  assert.equal(readFileSync(join(root,'src/core.mjs'),'utf8'),original);
 }finally{rmSync(dir,{recursive:true,force:true});}
});
