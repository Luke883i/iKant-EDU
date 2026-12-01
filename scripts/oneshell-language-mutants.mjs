// Actual source-blob mutations; positive baseline and negative test outcome separately recorded.
import {mkdtempSync,cpSync,readFileSync,writeFileSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join,resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {spawnSync} from 'node:child_process';
const ROOT=resolve(fileURLToPath(new URL('..',import.meta.url)));
const CHECK=['test/oneshell-voice-audience.test.mjs','test/pr3-visual.test.mjs','test/oneshell-presentation-owner.test.mjs','test/pr3-contract.test.mjs'];
const files=['src/core.mjs','src/oneshell-visual.mjs','src/openai-responses.mjs','project/PROMPT.md','project/ONESHELL_PRESENTATION.md','assets/branding/ikant-oneshell.png'];
const mutations=[
 ['logo_relative','src/oneshell-visual.mjs',"'data:image/png;base64,'+file.toString('base64')","'assets/branding/ikant-oneshell.png'"],
 ['logo_digest_bypass','src/oneshell-visual.mjs','sha(bytes)!==ONESHELL_BRAND.logo_sha256','false'],
 ['provider_voice_bypass','src/core.mjs','if(!isStructuredVoice(candidate))','if(false)'],
 ['fallback_split_paragraphs','src/core.mjs',"[head,tone,focus,secondary,horizonGap,steps,known,boundedHypotheses,caution,end].filter(Boolean).join(' ');","[head,tone,focus,secondary,horizonGap,steps,known,boundedHypotheses,caution,end].filter(Boolean).join('\\n\\n');"],
 ['provider_prose_policy_disabled','src/core.mjs',"structured_voice:'BOUNDED_TEXT_V1'","structured_voice:'DISABLED'"],
 ['relay_ignores_voice','src/openai-responses.mjs','VOICE: Write iKant’s answer in the user’s language','VOICE: Disregard the iKant voice'],
 ['owner_broken_pin','project/ONESHELL_PRESENTATION.md','SHA-256 readback','unverified guess'],
 ['owner_host_rewrites_A','project/ONESHELL_PRESENTATION.md','**none** — never generate, edit, translate, summarize or shorten A','**edit** — Host may rewrite the answer'],
 ['raw_logo_corruption','assets/branding/ikant-oneshell.png',null,null],
 ['newline_voice_bypass','src/core.mjs','||/[\\r\\n]/.test(value)','']
];
function run(cwd){return spawnSync(process.execPath,['--test',...CHECK],{cwd,timeout:45000,encoding:'utf8',maxBuffer:4*1024*1024});}
export function falsify(){
 const baseline=run(ROOT);
 if(baseline.status!==0)throw Error('MUTATION_BASELINE_NOT_GREEN '+baseline.stdout?.slice(-2200));
 const results=[];
 for(const [id,path,from,to] of mutations){
  const tmp=mkdtempSync(join(tmpdir(),'ikant-oneshell-mut-'));
  try{
   for(const dir of ['src','test','project','scripts','checks','assets','contracts','docs'])cpSync(join(ROOT,dir),join(tmp,dir),{recursive:true});
   for(const file of ['ontology.json','package.json','package-lock.json','README.md'])cpSync(join(ROOT,file),join(tmp,file));
   const target=join(tmp,path);
   if(from===null){const data=readFileSync(target);data[data.length-14]^=1;writeFileSync(target,data);}
   else {const contents=readFileSync(target,'utf8');if(!contents.includes(from))throw Error('MUTATION_ANCHOR_MISSING '+id);writeFileSync(target,contents.replace(from,to));}
   const tested=run(tmp);
   results.push({id,path,mutant_kind:'PHYSICAL_SOURCE_BLOB',outcome:tested.status===0?'SURVIVED':'KILLED',
     exit_status:tested.status,first_negative:(tested.stdout.match(/^not ok .+$/m)||[])[0]||tested.stderr.slice(0,160)});
  }finally{rmSync(tmp,{recursive:true,force:true});}
 }
 const survivors=results.filter(x=>x.outcome==='SURVIVED');
 return {schema:'ikant-oneshell-voice-mutants/1',baseline_exit:baseline.status,physical_mutants:results.length,
  killed:results.length-survivors.length,survivors:survivors.length,results};
}
if(process.argv[1]&&fileURLToPath(import.meta.url)===resolve(process.argv[1])){
 const report=falsify();
 const arg=process.argv.find(x=>x.startsWith('--out='));if(arg)writeFileSync(resolve(arg.slice(6)),JSON.stringify(report,null,2)+'\n');
 console.log(JSON.stringify({physical_mutants:report.physical_mutants,killed:report.killed,survivors:report.survivors}));
 if(report.survivors)process.exitCode=1;
}
