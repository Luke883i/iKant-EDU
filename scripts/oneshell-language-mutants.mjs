// Actual source-blob mutations; an identical copied baseline and named assertion
// must discriminate each lesion. Infrastructure errors are not killed mutants.
import {mkdtempSync,cpSync,readFileSync,writeFileSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join,resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {spawnSync} from 'node:child_process';
const ROOT=resolve(fileURLToPath(new URL('..',import.meta.url)));
const CHECK=['test/oneshell-voice-audience.test.mjs','test/pr3-visual.test.mjs','test/oneshell-presentation-owner.test.mjs','test/pr3-contract.test.mjs','test/oneshell-r15-physical.test.mjs'];
export const mutations=[
 ['logo_relative','src/oneshell-visual.mjs',"'data:image/png;base64,'+file.toString('base64')","'assets/branding/ikant-oneshell.png'",'R15 canonical logo bytes and self-contained URI'],
 ['logo_digest_bypass','src/oneshell-visual.mjs','sha(bytes)!==ONESHELL_BRAND.logo_sha256','false','R15 logo digest rejects corrupted bytes'],
 ['provider_voice_bypass','src/core.mjs','if(!isStructuredVoice(candidate))','if(false)','R15 provider guard rejects invalid structures before admission'],
 ['fallback_split_paragraphs','src/core.mjs',":pieces.join(' ');",":pieces.join('\\n\\n');",'R15 compact fallback retains one paragraph and receipt'],
 ['provider_prose_policy_disabled','src/core.mjs',"structured_voice:'BOUNDED_TEXT_V1'","structured_voice:'DISABLED'",'R15 LEGACY provider voice contract'],
 ['relay_ignores_voice','src/openai-responses.mjs','VOICE: Write iKant’s answer in the user’s language','VOICE: Disregard the iKant voice','R15 LEGACY provider voice contract'],
 ['owner_broken_pin','project/ONESHELL_PRESENTATION.md','SHA-256 readback','unverified guess','R15 owner retains SHA-256 readback'],
 ['owner_host_rewrites_A','project/ONESHELL_PRESENTATION.md','**none** — never generate, edit, translate, summarize or shorten A','**edit** — Host may rewrite the answer','R15 owner never rewrites admitted A'],
 ['raw_logo_corruption','assets/branding/ikant-oneshell.png',null,null,'R15 canonical logo bytes and self-contained URI'],
 ['newline_voice_bypass','src/core.mjs','||/[\\r\\n]/.test(value)','','R15 continuous voice rejects line breaks'],
 ['fallback_collapse_detailed','src/core.mjs',"].filter(Boolean).join('\\n\\n'):pieces.join(' ');","].filter(Boolean).join(' '):pieces.join(' ');",'R15 detailed CEI fallback preserves bounded paragraphs and receipt'],
 ['cei_relay_ignores_voice','src/openai-responses.mjs','VOICE: As iKant, follow the explicit language request or match the user’s language','VOICE: Disregard the iKant voice','R15 COMPLETE provider voice contract']
];
export function applyMutation(root,[id,path,from,to]){
 const target=join(root,path),original=readFileSync(target);
 if(from===null){const data=Buffer.from(original);data[data.length-14]^=1;writeFileSync(target,data);}
 else {const contents=original.toString('utf8');if(contents.split(from).length!==2)throw Error('MUTATION_ANCHOR_NOT_UNIQUE '+id);writeFileSync(target,contents.replace(from,to));}
 if(original.equals(readFileSync(target)))throw Error('MUTATION_NO_BYTE_CHANGE '+id);
 return original;
}
export function expectedFailure(tested,name){
 if(tested.status!==1||tested.error||tested.signal)return false;
 const lines=tested.stdout.split('\n'),start=lines.findIndex(line=>/^not ok \d+ - /.test(line)&&line.endsWith(' - '+name));
 if(start<0)return false;
 const next=lines.findIndex((line,i)=>i>start&&/^  \.\.\.$/.test(line));
 return next>start&&/code: 'ERR_ASSERTION'/.test(lines.slice(start,next).join('\n'));
}
function run(cwd){return spawnSync(process.execPath,['--test',...CHECK],{cwd,timeout:45000,encoding:'utf8',maxBuffer:4*1024*1024});}
function copied(fn){
 const tmp=mkdtempSync(join(tmpdir(),'ikant-oneshell-mut-'));
 try{
  // pr3-contract reads the actual handoff workflow; omit no test inputs.
  for(const dir of ['src','test','project','scripts','checks','assets','contracts','docs','.github'])cpSync(join(ROOT,dir),join(tmp,dir),{recursive:true});
  for(const file of ['ontology.json','package.json','package-lock.json','README.md'])cpSync(join(ROOT,file),join(tmp,file));
  return fn(tmp);
 }finally{rmSync(tmp,{recursive:true,force:true});}
}
function requireGreen(result,id){if(result.status!==0||result.error||result.signal)throw Error(id+' '+result.stdout?.slice(-2200)+' '+result.stderr?.slice(-500));}
export function falsify(){
 const baseline=run(ROOT);requireGreen(baseline,'MUTATION_BASELINE_NOT_GREEN');
 const copyBaseline=copied(run);requireGreen(copyBaseline,'MUTATION_COPY_BASELINE_NOT_GREEN');
 const neutral=copied(tmp=>{const p=join(tmp,'src/core.mjs');writeFileSync(p,Buffer.concat([readFileSync(p),Buffer.from('\n// R15 neutral control\n')]));return run(tmp);});requireGreen(neutral,'MUTATION_NEUTRAL_NOT_GREEN');
 const results=[];
 for(const row of mutations){const [id,path,,,oracle]=row;
  const tested=copied(tmp=>{applyMutation(tmp,row);return run(tmp);});
  const outcome=tested.status===0?'SURVIVED':expectedFailure(tested,oracle)?'KILLED':'UNQUALIFIED_FAILURE';
  results.push({id,path,oracle,mutant_kind:'PHYSICAL_SOURCE_BLOB',outcome,exit_status:tested.status,first_negative:(tested.stdout?.match(/^not ok .+$/m)||[])[0]||tested.stderr?.slice(0,160)});
 }
 const killed=results.filter(x=>x.outcome==='KILLED').length;
 return {schema:'ikant-oneshell-voice-mutants/1',baseline_exit:baseline.status,copy_baseline_exit:copyBaseline.status,neutral_exit:neutral.status,physical_mutants:results.length,killed,survivors:results.length-killed,results};
}
if(process.argv[1]&&fileURLToPath(import.meta.url)===resolve(process.argv[1])){
 const report=falsify();
 const arg=process.argv.find(x=>x.startsWith('--out='));if(arg)writeFileSync(resolve(arg.slice(6)),JSON.stringify(report,null,2)+'\n');
 console.log(JSON.stringify({physical_mutants:report.physical_mutants,killed:report.killed,survivors:report.survivors}));
 if(report.survivors){console.error(JSON.stringify(report.results.filter(x=>x.outcome!=='KILLED')));process.exitCode=1;}
}
