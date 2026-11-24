/** Physical falsification of the S2 neuroscience-informed hardening.
 * Source changes only in isolated temporary copies; positive and neutral oracles
 * are distinct and reject surviving functional mutants.
 */
import {mkdtempSync,cpSync,rmSync,readFileSync,writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join,resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {execFileSync} from 'node:child_process';
const ROOT=resolve(fileURLToPath(new URL('..',import.meta.url)));
const cases=[
 ['deaccent-pronouns','src/core.mjs',"bare.normalize('NFD').replace(/\\p{M}/gu,'')",'bare', 'S2 hardening independent scope: Confronta la mia identità e quella di iKant','test/s2-subject-hardening.test.mjs'],
 ['ignore-negation','src/core.mjs',".replace(/\\b(?:non sono (?:un uomo|una donna)|i am not (?:a )?(?:man|woman))\\b/giu,' ');", ".replace(/\\b(?:non sono (?:un uomo|una donna)|i am not (?:a )?(?:man|woman))\\b/giu,'$&');",'S2 hardening independent scope: Non sono un uomo, raccontami cosa sei','test/s2-subject-hardening.test.mjs'],
 ['quote-injection','src/core.mjs',"(?=$|[\\s)\\]}.,;!?])/gu,'$1 ')","(?=$|[\\s)\\]}.,;!?])/gu,'$&')", "S2 hardening independent scope: Scrivo 'sono un uomo' come citazione, spiega il diritto",'test/s2-subject-hardening.test.mjs'],
 ['remove-comparison','src/core.mjs','const sw=explicitSoftware || (comparison&&(firstPerson||human)&&secondPerson);','const sw=explicitSoftware;',"S2 hardening independent scope: Parla dell'identità umana rispetto alla tua",'test/s2-subject-hardening.test.mjs'],
 ['false-accuracy','src/core.mjs',"feedback_evidence_class:'CALLER_ATTRIBUTED_ONLY',world_accuracy_attested:false", "feedback_evidence_class:'CALLER_ATTRIBUTED_ONLY',world_accuracy_attested:true",'S2 metacognitive monitor: caller score never becomes independently verified accuracy','test/s2-owner-neuro.test.mjs'],
 ['unbounded-diagnostic','src/core.mjs','max_lesion_evaluations:8','max_lesion_evaluations:100','S2 causal diagnostic budget: no state mutation; at most eight selected lesions','test/s2-owner-neuro.test.mjs'],
 ['duplicate-commit','src/store.mjs','if(outcome.noWrite===true)','if(false)','S2 runtime single-writer: MCP duplicate request id cannot create two commits','test/s2-owner-neuro.test.mjs'],
 ['neutral-comment','src/core.mjs','// Bounded subject routing recovered from legacy','// Bounded subject routing recovered from legacy (editorial-only)','', 'test/s2-subject-hardening.test.mjs']
];
const results=[];
for (const [id,path,from,to,oracle,testPath] of cases){
 const dir=mkdtempSync(join(tmpdir(),'ikant-s2-neuro-'));
 try {
  for(const rel of ['src','assets','contracts','test','package.json','ontology.json'])cpSync(join(ROOT,rel),join(dir,rel),{recursive:true});
  const destination=join(dir,path);
  let text=readFileSync(destination,'utf8');
  if(text.split(from).length!==2)throw Error('NONUNIQUE_PHYSICAL_ANCHOR:'+id);
  writeFileSync(destination,text.replace(from,()=>to));
  let passed=true,output='';
  try{output=execFileSync(process.execPath,['--test',testPath],{cwd:dir,timeout:30000,encoding:'utf8'});}
  catch(e){passed=false;output=String(e.stdout??'')+String(e.stderr??'');}
  const killed=!passed&&output.split('\n').some(x=>x.startsWith('not ok ')&&x.includes(' - '+oracle));
  const accepted=id==='neutral-comment'?passed:killed;
  results.push({id,expected:id==='neutral-comment'?'SURVIVE':'KILL',observed:passed?'SURVIVE':'KILLED',oracle,accepted,failures:accepted?undefined:output.split('\n').slice(0,18)});
 } finally {rmSync(dir,{recursive:true,force:true});}
}
console.log(JSON.stringify({schema:'ikant-edu-s2-neuro-physical-mutants/1',results,pass:results.filter(x=>x.accepted).length,total:results.length},null,2));
if(results.some(x=>!x.accepted))process.exitCode=1;
