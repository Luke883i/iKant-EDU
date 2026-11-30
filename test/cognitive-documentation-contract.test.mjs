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
 register:'docs/DOCUMENTATION_REGISTER.md',
 v6:'docs/V6_SAME_LLM_COORDINATION.md',
 contract:'contracts/documentation-reader-dod.json'
};
const original=()=>Object.fromEntries(Object.entries(files).map(([k,p])=>[k,read(p)]));
const unique=a=>[...new Set(a)];
export function inspectCognitiveDocs(d){
 const errors=[];
 const check=(condition,code)=>{if(!condition)errors.push(code);};
 const {readme,model,sectors,index,register,v6,contract}=d;
 check(readme.split(/\s+/).length<1800,'EPI_ROOT_BUDGET');
 check(readme.indexOf('A fluent AI answer is not necessarily a justified one')>0&&readme.indexOf('A fluent AI answer')<400,'EPI_ROOT_FIRST_SCREEN');
 check((readme.match(/```mermaid\\n/g)||[]).length===1&&readme.includes('Read without the diagram:'),'EPI_ROOT_ACCESSIBLE_DIAGRAM');
 check(readme.includes('flowchart LR\n')&&!readme.includes('flowchart TD\n'),'EPI_ROOT_HORIZONTAL_DIAGRAM');
 check(readme.includes('## How iKant changes a later choice')&&['addEvidence','precommitClaimForecast','reconcileClaimOutcome','deriveCognitiveDelta','applyCognitiveDelta','evaluateCognitiveDeltaAblation'].every(x=>readme.includes('`'+x+'`')),'EPI_ROOT_CAUSAL_CHAIN');
 check(readme.includes('## What is guaranteed')&&['**SOURCE**','**TARGET_RUNTIME**','**EXTERNAL**','**NOT_ATTESTED**'].every(x=>readme.includes(x)),'EPI_ROOT_ASSURANCE');
 check(['**Bank ICT audit**','**Healthcare document governance**','**Public procurement review**'].every(x=>readme.includes(x)),'EPI_ROOT_INDUSTRY_SCOPE');
 check(readme.includes('A reported outcome may be false')&&readme.includes('not a neural-weight update'),'EPI_ROOT_LIMITS');
 check(readme.includes('LLM without external epistemic controls')&&readme.includes('LLM governed by iKant'),'EPI_ROOT_COMPARATOR');
 check(readme.includes('without retraining the LLM')&&readme.includes('internal representations opaque'),'EPI_ROOT_NARRATIVE');
 check(readme.includes('qualified claim of local epistemic-semantic superiority')&&readme.includes('A net benefit has **not** been measured independently'),'EPI_ROOT_CALIBRATION');
 check(readme.includes('docs/COGNITIVE_RESPONSIBILITIES.md')&&readme.includes('docs/INDUSTRIAL_ASSURANCE.md'),'EPI_ROOT_ROUTING');
 check((model.match(/```mermaid\n/g)||[]).length===2,'EPI_MODEL_TWO_DIAGRAMS');
 check(model.includes('Text alternative:')&&model.includes('textual')||model.includes('Text alternative:')&&model.includes('human comparison'),'EPI_MODEL_ACCESSIBILITY');
 check(model.includes('bounded matching rules')&&model.includes('not neural learning'),'EPI_MODEL_LIMITS');
 check(model.includes('Reading the five-step cycle: observation is not omniscience')&&model.includes('Same-source duplicates'),'EPI_MODEL_LOCAL_FALSIFIERS');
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
 check(sectors.includes('One concrete, testable audit narrative')&&sectors.includes('a fabricated later result'),'EPI_SECTOR_NARRATIVE');
 check(v6.includes('Proposed RAG/memory fairness extension')&&v6.includes('not an executed V6 arm'),'EPI_V6_LIMIT');
 let p=null;
 try {p=JSON.parse(contract).public_value_dod;} catch { /* malformed contract */ }
 check(p?.schema==='ikant-public-cognitive-value-dod/1'&&p?.limits?.readme_max_words_exclusive===1800,'EPI_DOD_BUDGET');
 check(p?.current_result==='BLOCKED_EXTERNAL'&&p?.leaves?.length===13&&p.leaves.filter(l=>l.layer==='EXTERNAL').every(l=>l.status==='BLOCKED_EXTERNAL'),'EPI_DOD_EXTERNAL');
 if(p?.gates&&p?.leaves){
  const g=p.gates;
  check(JSON.stringify(g.PUBLIC_VALUE_ACCEPTED)===JSON.stringify(['SOURCE_EXPLANATION_AND_OWNERS','TARGET_RUNTIME_FALSIFICATION','EXTERNAL_READER_AND_SECTOR_VALIDATION']),'EPI_DOD_AND');
  for(const [gate,layer] of [['SOURCE_EXPLANATION_AND_OWNERS','SOURCE'],['TARGET_RUNTIME_FALSIFICATION','TARGET_RUNTIME'],['EXTERNAL_READER_AND_SECTOR_VALIDATION','EXTERNAL']]){
   const actual=new Set(g[gate]||[]),expected=p.leaves.filter(x=>x.layer===layer);
   check(actual.size===expected.length&&expected.every(x=>actual.has(x.id)&&x.owner&&x.counterexample&&x.oracle),'EPI_DOD_COVERAGE:'+layer);
  }
 } else check(false,'EPI_DOD_AND');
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
  ['register','](INDUSTRIAL_ASSURANCE.md)','](missing.md)','EPI_REGISTER:INDUSTRIAL_ASSURANCE.md'],
  ['readme','A fluent AI answer is not necessarily a justified one','An AI system knows the truth','EPI_ROOT_FIRST_SCREEN'],
  ['readme','```mermaid\n','```text\n','EPI_ROOT_ACCESSIBLE_DIAGRAM'],
  ['readme','flowchart LR\n','flowchart TD\n','EPI_ROOT_HORIZONTAL_DIAGRAM'],
  ['readme','## How iKant changes a later choice','## Repetition of claims','EPI_ROOT_CAUSAL_CHAIN'],
  ['readme','**EXTERNAL**','**SELF_ATTESTED**','EPI_ROOT_ASSURANCE'],
  ['readme','**Healthcare document governance**','**Healthcare deployment approved**','EPI_ROOT_INDUSTRY_SCOPE'],
  ['readme','A reported outcome may be false','All observed outcomes are true','EPI_ROOT_LIMITS'],
  ['model','Same-source duplicates','Independence is guaranteed','EPI_MODEL_LOCAL_FALSIFIERS'],
  ['sectors','One concrete, testable audit narrative','Bank compliance certified','EPI_SECTOR_NARRATIVE'],
  ['v6','not an executed V6 arm','already executed and proven','EPI_V6_LIMIT'],
  ['contract','"readme_max_words_exclusive": 1800','"readme_max_words_exclusive": 5000','EPI_DOD_BUDGET'],
  ['contract','"current_result": "BLOCKED_EXTERNAL"','"current_result": "PASS_GLOBAL"','EPI_DOD_EXTERNAL']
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
