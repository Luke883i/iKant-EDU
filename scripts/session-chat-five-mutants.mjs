/** Real temporary file mutations of the five-priority source gate, not target runtime execution. */
import {mkdtempSync,mkdirSync,readFileSync,writeFileSync,rmSync} from 'node:fs';
import {join,dirname} from 'node:path';
import {tmpdir} from 'node:os';
import {inspectSessionChatFive,FIELD_FILES,ROOT} from './session-chat-five-check.mjs';
const cases=[
 {id:'M1_K2',path:'src/session-chat.mjs',from:'runHostLanguageLines',to:'runHostLanguageLines_REMOVED'},
 {id:'M2_DIARY',path:'src/cognitive-backlog.mjs',from:'verifyCognitiveDiaryHostHandoff',to:'verifyCognitiveDiaryHostHandoff_REMOVED'},
 {id:'M3_BRAND',path:'src/oneshell-visual.mjs',from:'logo_sha256',to:'logo_digest_removed'},
 {id:'M4_SCHEDULE',path:'.github/workflows/session-handoff.yml',from:"cron: '17 4 * * 1'",to:"cron: '17 4 * * 2'"},
 {id:'M4_AUTH',path:'scripts/build-session-handoff.mjs',from:'GITHUB_LOGIN_REQUIRED',to:'PUBLIC_WITHOUT_AUTH'},
 {id:'M5_SQLITE',path:'src/store.mjs',from:'refreshDurableSnapshot',to:'refreshDurableSnapshot_REMOVED'},
 {id:'M5_CONSENT',path:'project/INSTALL_SESSION_CHAT.md',from:'IKANT_SESSION_ALLOW_DURABLE=1',to:'IKANT_SESSION_ALLOW_DURABLE=0'},
 {id:'M0_CONTRACT',path:'contracts/session-chat-five-priorities-dod.json',from:'P2.RESTART',to:'P2.FORGED'}
];
const misses=[];
for(const item of cases){
 const dir=mkdtempSync(join(tmpdir(),'ikant-five-mutant-'));
 try{
  for(const file of FIELD_FILES){
   const dest=join(dir,file);mkdirSync(dirname(dest),{recursive:true});
   writeFileSync(dest,readFileSync(join(ROOT,file)));
  }
  const target=join(dir,item.path),original=readFileSync(target,'utf8');
  if(!original.includes(item.from)){misses.push(item.id+':PREIMAGE_MISSING');continue;}
  writeFileSync(target,original.replaceAll(item.from,item.to));
  const observed=inspectSessionChatFive({root:dir});
  if(observed.status!=='REFUTED'||observed.errors.length===0)
   misses.push(item.id+':SURVIVED');
 }finally{rmSync(dir,{recursive:true,force:true});}
}
const result={schema:'ikant-session-five-physical-mutants/1',
 status:misses.length?'REFUTED':'PASS_SCOPED',
 type:'PHYSICAL_TEMP_SOURCE_BYTES_NOT_RUNTIME_MUTATIONS',
 total:cases.length,killed:cases.length-misses.length,survivors:misses,
 external:'NOT_ATTESTED'};
console.log(JSON.stringify(result));
if(misses.length)process.exitCode=1;
