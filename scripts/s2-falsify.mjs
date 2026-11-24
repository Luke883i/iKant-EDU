/** Physical, separately specified mutation campaign. Never rewrites the live checkout. */
import {mkdtempSync,cpSync,rmSync,readFileSync,writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join,resolve} from 'node:path';
import {execFileSync} from 'node:child_process';
const ROOT=resolve(new URL('..',import.meta.url).pathname);
const mutants=[
 ['subject-human-missing','const human=/','const human=false;const ignoredHuman=/','S2 subject bounded routing'],
 ['subject-mixed-erased',"h&&sw?'MIXED'","h&&sw?'SOFTWARE'",'S2 subject bounded routing'],
 ['subject-human-answer-replaced',"if(ontological&&scope==='HUMAN')","if(false&&scope==='HUMAN')",'S2 subject real answer'],
 ['feedback-implicit-accepted',"if(!Number.isSafeInteger(feedback.turn)||feedback.turn<1)","if((feedback.turn??=next.turns)<0)",'S2 feedback prior turn'],
 ['feedback-request-id-ignored',"feedback.requestId!==next.last.request_id","false",'S2 feedback request identity'],
 ['feedback-ignores-error',"next.self.prediction_error*.4+(feedback.correct?0:0.6)","next.self.prediction_error*.4",'S2 feedback changes later policy'],
 ['coherence-faked-effect',"conditional_social_effect:pairAvailable?conditionalSocial:null","conditional_social_effect:pairAvailable?false:null",'S2 causal integration'],
 ['feedback-receipt-accepts-forgery',"r.feedback_binding_sha256===sha(stable(result.feedback_binding??null))","true",'S2 receipt tampering'],
 ['false-evidence',"verified_external:0","verified_external:1",'S2 source evidence and authority']
];
function testDir(dir){
 try {execFileSync(process.execPath,['--test','test/s2-integration.test.mjs'],{cwd:dir,timeout:30000,stdio:'pipe'});return {pass:true,log:''};}
 catch(e){return {pass:false,log:String(e.stdout??'')+String(e.stderr??'')};}
}
const result=[];
for(const [id,from,to,oracle] of [...mutants,['neutral-comment','// A local, independently callable integrity oracle.','// A local, independently callable integrity oracle.\n// Editorial note only.','']]){
 const dir=mkdtempSync(join(tmpdir(),'s2-physical-'));
 try {
  for(const path of ['src','assets','contracts','docs','test','package.json','ontology.json'])cpSync(join(ROOT,path),join(dir,path),{recursive:true});
  const file=join(dir,'src/core.mjs');let content=readFileSync(file,'utf8');
  if(content.split(from).length!==2)throw Error('NON_UNIQUE_MUTANT_TARGET:'+id);
  writeFileSync(file,content.replace(from,to));
  const x=testDir(dir),killed=!x.pass&&x.log.split('\n').some(line=>line.startsWith('not ok ')&&line.includes(' - '+oracle));
  const expected=id==='neutral-comment'?'SURVIVE':'KILL';
  const accepted=expected==='SURVIVE'?x.pass:killed;
  result.push({id,expected,observed:x.pass?'SURVIVE':'KILLED',oracle,accepted});
 }finally{rmSync(dir,{recursive:true,force:true})}
}
console.log(JSON.stringify({schema:'ikant-edu-s2-physical-mutants/1',mutants:result,passed:result.filter(x=>x.accepted).length,total:result.length},null,2));
if(result.some(x=>!x.accepted))process.exitCode=1;
