import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync, writeFileSync, mkdtempSync, rmSync, existsSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join, resolve} from 'node:path';
import {fileURLToPath} from 'node:url';

const ROOT=fileURLToPath(new URL('../',import.meta.url));
const read=p=>readFileSync(resolve(ROOT,p),'utf8');
const files={
 readme:'README.md',
 model:'docs/COGNITIVE_RESPONSIBILITIES.md',
 sectors:'docs/INDUSTRIAL_ASSURANCE.md',
 index:'docs/INDEX.md',
 register:'docs/DOCUMENTATION_REGISTER.md'
};
const original=()=>Object.fromEntries(Object.entries(files).map(([k,p])=>[k,read(p)]));
const unique=a=>[...new Set(a)];
export function inspectCognitiveDocs(d){
 const errors=[];
 const check=(condition,code)=>{if(!condition)errors.push(code);};
 const {readme,model,sectors,index,register}=d;
 check(readme.split(/\s+/).length<1000,'EPI_ROOT_BUDGET');
 check(readme.includes('LLM without external epistemic controls')&&readme.includes('LLM governed by iKant'),'EPI_ROOT_COMPARATOR');
 check(readme.includes('without retraining the LLM')&&readme.includes('internal representations opaque'),'EPI_ROOT_NARRATIVE');
 check(readme.includes('qualified claim of local epistemic-semantic superiority')&&readme.includes('A net benefit has **not** been measured independently'),'EPI_ROOT_CALIBRATION');
 check(readme.includes('docs/COGNITIVE_RESPONSIBILITIES.md')&&readme.includes('docs/INDUSTRIAL_ASSURANCE.md'),'EPI_ROOT_ROUTING');
 check((model.match(/```mermaid\n/g)||[]).length===2,'EPI_MODEL_TWO_DIAGRAMS');
 check(model.includes('Text alternative:')&&model.includes('textual')||model.includes('Text alternative:')&&model.includes('human comparison'),'EPI_MODEL_ACCESSIBILITY');
 check(model.includes('bounded matching rules')&&model.includes('not neural learning'),'EPI_MODEL_LIMITS');
 check(model.includes('SOURCE:')&&model.includes('TARGET_RUNTIME:')&&model.includes('EXTERNAL:')&&model.includes('NOT_ATTESTED'),'EPI_MODEL_PROOF_GATES');
 for(const name of ['addEvidence','precommitClaimForecast','deriveCognitiveDelta','applyCognitiveDelta','evaluateCognitiveDeltaAblation']){
   check(model.includes('`'+name+'`')&&read('src/core.mjs').includes('export function '+name),'EPI_MODEL_OWNER:'+name);
 }
 check(model.includes('`StateVault`')&&read('src/store.mjs').includes('StateVault'),'EPI_MODEL_WRITER');
 for(const path of ['test/source-provenance-contract.test.mjs','test/forecast-commitment-contract.test.mjs','test/evidence-based-belief-revision-contract.test.mjs','test/revision-impact-on-decisions-contract.test.mjs']){
  check(existsSync(resolve(ROOT,path))&&model.includes('../'+path),'EPI_MODEL_NATIVE_ORACLE:'+path);
 }
 check((sectors.match(/```mermaid\n/g)||[]).length===1&&sectors.includes('Text alternative:'),'EPI_SECTOR_DIAGRAM');
 for(const name of ['Banking ICT audit','Healthcare document governance','Public procurement']){
   check(sectors.includes(name),'EPI_SECTOR_SCOPE:'+name);
 }
 for(const term of ['Intended use:','Threat model:','Positive oracle:','Negative oracle:','Measurements:','External gates:']){
   check((sectors.match(new RegExp(term,'g'))||[]).length===3,'EPI_SECTOR_ORACLE:'+term);
 }
 check(sectors.includes('NOT_DEPLOYED / NOT_ATTESTED')&&sectors.includes('BLOCKED_EXTERNAL'),'EPI_SECTOR_EXTERNAL_GATE');
 check(sectors.includes('competent RAG/memory baseline')&&sectors.includes('same-provider/model'),'EPI_SECTOR_FAIR_COMPARATOR');
 for(const target of ['COGNITIVE_RESPONSIBILITIES.md','INDUSTRIAL_ASSURANCE.md']){
   check(index.includes(']('+target+')'),'EPI_INDEX:'+target);
   check(register.includes(']('+target+')'),'EPI_REGISTER:'+target);
 }
 check(!/\b(?:proven superior|certified for banking|clinically validated|fully explainable)\b/i.test(readme+'\n'+model+'\n'+sectors),'EPI_UNSUPPORTED_PROMOTION');
 return unique(errors);
}

test('EPI local/intermediate/global documentation contract: no source owner or claim drift',()=>{
 assert.deepEqual(inspectCognitiveDocs(original()),[]);
 assert.equal(JSON.parse(read('ontology.json')).gold.length,17);
});

test('EPI physical mutations: explicit counterexamples fail; neutral restoration survives',()=>{
 const base=original(),dir=mkdtempSync(join(tmpdir(),'ikant-epi-mutant-'));
 const cases=[
  ['readme','LLM governed by iKant','uncontrolled model','EPI_ROOT_COMPARATOR'],
  ['readme','without retraining the LLM','without evidence','EPI_ROOT_NARRATIVE'],
  ['readme','docs/INDUSTRIAL_ASSURANCE.md','docs/absent.md','EPI_ROOT_ROUTING'],
  ['model','```mermaid\n','```text\n','EPI_MODEL_TWO_DIAGRAMS'],
  ['model','bounded matching rules','unbounded general learning','EPI_MODEL_LIMITS'],
  ['model','TARGET_RUNTIME:','UNVERIFIED:', 'EPI_MODEL_PROOF_GATES'],
  ['sectors','Negative oracle:','Undefined oracle:', 'EPI_SECTOR_ORACLE:Negative oracle:'],
  ['sectors','NOT_DEPLOYED / NOT_ATTESTED','PROVEN TO WORK', 'EPI_SECTOR_EXTERNAL_GATE'],
  ['sectors','competent RAG/memory baseline','no comparator', 'EPI_SECTOR_FAIR_COMPARATOR'],
  ['index','](INDUSTRIAL_ASSURANCE.md)','](missing.md)','EPI_INDEX:INDUSTRIAL_ASSURANCE.md'],
  ['register','](INDUSTRIAL_ASSURANCE.md)','](missing.md)','EPI_REGISTER:INDUSTRIAL_ASSURANCE.md']
 ];
 try{
  for(const [key,from,to,witness] of cases){
   assert.ok(base[key].includes(from),'mutation target missing '+key+':'+from);
   const p=join(dir,key+'.md');
   writeFileSync(p,base[key].replaceAll(from,to));
   const mutant={...base,[key]:readFileSync(p,'utf8')};
   assert.ok(inspectCognitiveDocs(mutant).includes(witness),'SURVIVOR '+witness);
   writeFileSync(p,base[key]);
   assert.deepEqual(inspectCognitiveDocs({...base,[key]:readFileSync(p,'utf8')}),[],'neutral restored');
  }
 }finally{rmSync(dir,{recursive:true,force:true});}
});
