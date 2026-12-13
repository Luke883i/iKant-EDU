import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,mkdirSync,cpSync,readFileSync,writeFileSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join,dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
import {spawnSync} from 'node:child_process';
import {SOURCE_FILES} from '../src/session-bootstrap.mjs';
const root=dirname(dirname(fileURLToPath(import.meta.url)));
const lesions=[
 {name:'digest mismatch must be rejected',needle:'sha(bytes)!==artifact.sha256',mutant:'false',expected:/Missing expected exception|HANDOFF_ARTIFACT_SHA_MISMATCH/},
 {name:'Host grants cannot be skipped',needle:'!operatorGrantObserved||!userGrantObserved',mutant:'false',expected:/Missing expected exception|HANDOFF_CONSENT_NOT_OBSERVED/},
 {name:'private directory is mandatory',needle:'(rootStat.mode&0o777)!==0o700',mutant:'false',expected:/PRIVATE_OUTPUT_DIRECTORY_PERMISSIONS_REQUIRED|Expected values to be strictly equal/},
 {name:'required readiness cannot be bypassed',path:'src/session-chat.mjs',needle:'if(requireDiary&&!(diaryRevoked&&diary?.approvedSession===a.session)&&!diaryOptOut.has(a.session)){',mutant:'if(false&&requireDiary&&!(diaryRevoked&&diary?.approvedSession===a.session)&&!diaryOptOut.has(a.session)){',pattern:'DoD PREFLIGHT',expected:/NO_VERIFIED_OWNER_ANSWER|Expected values to be strictly equal/},
 {name:'revocation cannot waive a different session',path:'src/session-chat.mjs',needle:'if(requireDiary&&!(diaryRevoked&&diary?.approvedSession===a.session)&&!diaryOptOut.has(a.session)){',mutant:'if(requireDiary&&!diaryRevoked&&!diaryOptOut.has(a.session)){',suite:'diary-single-consent.test.mjs',pattern:'H4 revocation',expected:/revocation must not waive unrelated preflight/},
 {name:'revocation reason must be scoped',path:'src/session-chat.mjs',needle:"'DIARY_EXPLICIT_OPT_OUT':diaryRevoked&&diary?.approvedSession===a.session?'DIARY_REVOKED'",mutant:"'DIARY_EXPLICIT_OPT_OUT':diaryRevoked?'DIARY_REVOKED'",suite:'diary-single-consent.test.mjs',pattern:'H4 optional relay',expected:/AUTO_DIARY_NOT_ENABLED/},
 {name:'blocked readiness cannot dispatch',path:'src/session-chat.mjs',needle:"if(readiness.status!=='READY_SCOPED'){emit(hostIngressBlank('DIARY_PREFLIGHT_'+readiness.reason));continue;}",mutant:'void readiness;',pattern:'DoD PREFLIGHT',expected:/NO_VERIFIED_OWNER_ANSWER|Expected values to be strictly equal/}
];
test('physical source mutations kill attachment SHA, consent and directory guards with real Node turns',{timeout:40000},()=>{
 for(const lesion of lesions){
  const dir=mkdtempSync(join(tmpdir(),'ikant-diary-lesion-'));
  try{
   for(const name of SOURCE_FILES){
    const target=join(dir,name);mkdirSync(dirname(target),{recursive:true});cpSync(join(root,name),target);
   }
   mkdirSync(join(dir,'test'),{recursive:true});
   const suite=lesion.suite??'diary-postturn-delivery.test.mjs';
   cpSync(join(root,'test',suite),join(dir,'test',suite));
   const target=join(dir,lesion.path??'src/cognitive-backlog.mjs'),original=readFileSync(target,'utf8');
   assert.equal(original.split(lesion.needle).length-1,1,'mutation must hit exactly once: '+lesion.name);
   writeFileSync(target,original.replace(lesion.needle,lesion.mutant));
   // Remove Node's nested test flag, otherwise the subprocess silently skips
   // the tests and a live mutation appears to survive for the wrong reason.
   const env={...process.env};delete env.NODE_TEST_CONTEXT;
   const child=spawnSync(process.execPath,['--test',...(lesion.pattern?['--test-name-pattern='+lesion.pattern]:[]),'test/'+suite],
    {cwd:dir,encoding:'utf8',timeout:8000,env});
   const report=child.stdout+'\n'+child.stderr;
   assert.notEqual(child.status,0,'SURVIVING_MUTANT '+lesion.name);
   assert.match(report,/not ok/,'mutant must be killed by a failing test');
   assert.match(report,lesion.expected,'expected target oracle failed for '+lesion.name);
   assert.doesNotMatch(report,/ERR_MODULE_NOT_FOUND|SOURCE_COORDINATE_DRIFT|DIARY_NO_EVENT|Cannot find module/,
    'environmental failure is not an adequate mutation kill');
  }finally{rmSync(dir,{recursive:true,force:true});}
 }
});
