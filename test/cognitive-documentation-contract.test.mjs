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
 check(readme.split(/\s+/).length<2400,'EPI_ROOT_BUDGET');
 check(readme.indexOf('A fluent AI answer is not necessarily a justified one')>0&&readme.indexOf('A fluent AI answer')<400,'EPI_ROOT_FIRST_SCREEN');
 // The owner-backed accessible text, not the presence of a diagram, is the invariant.
 const cognition=readme.split('## Quick start')[0];
 const journey=readme.split('## Quick start')[1]?.split('## Architecture')[0]??'';
 check(cognition.includes('one Node.js core')&&cognition.includes('optional, replaceable language provider')&&cognition.includes('Precommit rejection blocks writes.')&&journey.includes('independent digest before extraction')&&journey.includes('If blocked, follow EDGE and NEXT.'),'EPI_ROOT_ACCESSIBLE_EXPLANATION');
 check(journey.indexOf('independent digest before extraction')>=0&&journey.indexOf('At READY')>journey.indexOf('independent digest before extraction'),'EPI_ROOT_GATE_ORDER');
 check(readme.includes('## How iKant changes a later choice')&&readme.includes('COGNITIVE_RESPONSIBILITIES.md#current-capability-map')&&['addEvidence','precommitClaimForecast','reconcileClaimOutcome','deriveCognitiveDelta','applyCognitiveDelta','evaluateCognitiveDeltaAblation'].every(x=>model.includes('`'+x+'`')),'EPI_ROOT_CAUSAL_CHAIN');
 check(readme.includes('## What is guaranteed')&&['**SOURCE**','**TARGET_RUNTIME**','**EXTERNAL**','**NOT_ATTESTED**'].every(x=>readme.includes(x)),'EPI_ROOT_ASSURANCE');
 check(['**Bank ICT audit**','**Healthcare document governance**','**Public procurement review**'].every(x=>readme.includes(x)),'EPI_ROOT_INDUSTRY_SCOPE');
 check(readme.includes('A reported outcome may be false')&&model.includes('not through a neural-weight update'),'EPI_ROOT_LIMITS');
 check(readme.includes('**same unwrapped LLM** on the same requests')&&model.includes('Same LLM with iKant controls'),'EPI_ROOT_COMPARATOR');
 check(readme.includes('without retraining the LLM')&&/internal representations.*opaque/.test(readme),'EPI_ROOT_NARRATIVE');
 check(model.includes('qualified claim of local epistemic-semantic superiority')&&model.includes('A net benefit has **not** been measured independently')&&readme.includes('not measured general superiority'),'EPI_ROOT_CALIBRATION');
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
 check(p?.schema==='ikant-public-cognitive-value-dod/1'&&p?.limits?.readme_max_words_exclusive===2400&&p?.limits?.main_diagrams_min===0,'EPI_DOD_BUDGET');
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
  ['readme','**same unwrapped LLM** on the same requests','uncontrolled model','EPI_ROOT_COMPARATOR'],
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
  ['readme','optional, replaceable language provider','mandatory language provider','EPI_ROOT_ACCESSIBLE_EXPLANATION'],
  ['readme','At READY','Before bootstrap','EPI_ROOT_GATE_ORDER'],
  ['readme','Precommit rejection blocks writes.','Precommit rejection permits writes.','EPI_ROOT_ACCESSIBLE_EXPLANATION'],
  ['readme','If blocked, follow EDGE and NEXT.','If blocked, bypass the gate.','EPI_ROOT_ACCESSIBLE_EXPLANATION'],
  ['readme','## How iKant changes a later choice','## Repetition of claims','EPI_ROOT_CAUSAL_CHAIN'],
  ['readme','**EXTERNAL**','**SELF_ATTESTED**','EPI_ROOT_ASSURANCE'],
  ['readme','**Healthcare document governance**','**Healthcare deployment approved**','EPI_ROOT_INDUSTRY_SCOPE'],
  ['readme','A reported outcome may be false','All observed outcomes are true','EPI_ROOT_LIMITS'],
  ['model','Same-source duplicates','Independence is guaranteed','EPI_MODEL_LOCAL_FALSIFIERS'],
  ['sectors','One concrete, testable audit narrative','Bank compliance certified','EPI_SECTOR_NARRATIVE'],
  ['v6','not an executed V6 arm','already executed and proven','EPI_V6_LIMIT'],
  ['contract','"readme_max_words_exclusive": 2400','"readme_max_words_exclusive": 5000','EPI_DOD_BUDGET'],
  ['contract','"current_result": "BLOCKED_EXTERNAL"','"current_result": "PASS_GLOBAL"','EPI_DOD_EXTERNAL']
 ];
 try{
  // The graph orientation is a semiotic choice, not a proof or admission gate.
  const neutralOrientation=base.readme.replace('Copy the Project instructions.','Get the Project instructions.');
  assert.notEqual(neutralOrientation,base.readme);
  assert.deepEqual(inspectCognitiveDocs({...base,readme:neutralOrientation}),[],'neutral instructional wording');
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


// A derived scientific posture is descriptive, not a new Gold, grant or
// evidence of independent cognitive superiority. Validate real owners/oracles.
const postureCeilings=new Map([
 ['EPISTEMIC_PROVENANCE','DECLARED_FAMILIES_NOT_INDEPENDENT_WORLD_TRUTH'],
 ['CAUSAL_INTERVENTION','LOCAL_CAUSAL_EFFECT_NOT_WORLD_CONTROL'],
 ['QUALIFIED_RECURRENCE','LOCAL_RESEARCH_NO_PRODUCT_ADMISSION'],
 ['COGNITIVE_ECONOMY','BOUNDED_NATIVE_ECONOMY_NOT_GLOBAL_SPEEDUP'],
 ['MEMORY_AND_CONTINUITY','BOUNDED_STATE_NOT_BENCHMARK_SUPERIORITY'],
 ['FUNCTIONAL_SELF','PHENOMENOLOGY_UNKNOWN']
]);
export function inspectScientificPosture(o){
 const p=o?.scientific_posture,errors=[],check=(x,e)=>{if(!x)errors.push(e);};
 if(!p)return ['POSTURE_MISSING'];
 check(o.gold?.length===17&&new Set(o.gold.map(x=>x.id)).size===17&&o.identity==='iKant'&&o.one_writer===true&&o.persistence_opt_in===true&&o.authority===0&&o.phenomenology==='UNKNOWN','CONSTITUTION_BOUNDARY');
 check(p.schema==='ikant-functional-cognitive-posture/1'&&p.scope==='DERIVED_FUNCTIONAL_POSTURE_NOT_NEW_GOLD'&&p.authority===0&&p.phenomenology==='UNKNOWN'&&p.productive_cross_turn_learning==='NOT_ADMITTED'&&p.independent_comparative_value==='NOT_MEASURED'&&p.external==='BLOCKED_EXTERNAL','POSTURE_PROMOTION');
 check(p.observation_head==='d2b333e2ae3099f4a8bde843c7254c7a82717aea'&&p.predecessor_ontology_blob==='d95e07312293bd8c35d6d73274ccc359e93234e5','POSTURE_EPOCH');
 const refs=p.references??[],refIds=new Set(refs.map(r=>r.id)),gold=new Set(o.gold?.map(g=>g.id));
 check(refIds.size===13&&refs.length===13&&['AGM','PEARL','PROV','ACTR','RUSSELL_WEFALD','REFLEXION','HUANG','SNELL','LONGMEM','MEMAGENT','FLEMING','COGITATE','ACKERMAN'].every(x=>refIds.has(x))&&refs.every(x=>Number.isSafeInteger(x.year)&&x.title&&/^https:\/\//.test(x.url)),'POSTURE_LITERATURE');
 const axes=p.axes??[];check(axes.length===postureCeilings.size&&new Set(axes.map(x=>x.id)).size===axes.length,'POSTURE_AXIS_SET');
 for(const a of axes){
  check(postureCeilings.get(a.id)===a.ceiling&&a.relation&&a.claim&&a.falsifier&&a.gold?.length&&a.gold.every(x=>gold.has(x))&&a.references?.length&&a.references.every(x=>refIds.has(x)),'POSTURE_AXIS:'+a.id);
  for(const owner of a.owners??[]){const [path,symbol]=owner.split('#');check(/^(?:src|scripts)\/[a-z0-9-]+\.mjs$/.test(path)&&/^[A-Za-z][A-Za-z0-9]*$/.test(symbol??'')&&existsSync(join(ROOT,path))&&new RegExp('(?:function|class)\\s+'+symbol+'\\b').test(read(path)),'POSTURE_OWNER:'+owner);}
  check(a.owners?.length>0,'POSTURE_OWNER_SET:'+a.id);
  check(/^test\/[a-z0-9-]+\.test\.mjs$/.test(a.oracle_path??'')&&existsSync(join(ROOT,a.oracle_path))&&read(a.oracle_path).includes("test('"+a.oracle+"'"),'POSTURE_ORACLE:'+a.id);
 }
 const c=p.comparison,h=c?.history;
 check(c?.required==='SAME_LLM_AND_FULL_ORDINARY_PRODUCT_PLUS_COMPETENT_RAG_MEMORY_BASELINE'&&c.future_oracles?.length>=3&&h?.replacement?.ordinary_accepted===8&&h.replacement.local_delivered_accepted===2&&h.replacement.scope==='HISTORICAL_NATIVE_EIGHT_ROUND_FIXTURE_DIRECT_SUBSTITUTION_REFUTED','POSTURE_COMPARATOR');
 check(h?.ordinary_core?.head===p.observation_head&&h.ordinary_core.lesions_retained===8&&h.ordinary_core.scope.endsWith('NOT_GLOBAL_SPEEDUP')&&h.ordinary_core.empty_cpu_median_ms[1]>h.ordinary_core.empty_cpu_median_ms[0]&&h.ordinary_core.read_counts_after.join(',')==='2,1','POSTURE_ECONOMY_CEILING');
 return unique(errors);
}
test('PR123 scientific posture binds bounded cognitive claims to existing owners and real oracles',()=>{
 assert.deepEqual(inspectScientificPosture(JSON.parse(read('ontology.json'))),[]);
});
test('PR123 scientific posture physical negative source and neutral restoration',()=>{
 const bytes=read('ontology.json'),dir=mkdtempSync(join(tmpdir(),'ikant-posture-')),path=join(dir,'ontology.json');
 const mutants=[
  ['POSTURE_PROMOTION',o=>o.scientific_posture.productive_cross_turn_learning='ADMITTED'],
  ['POSTURE_PROMOTION',o=>o.scientific_posture.independent_comparative_value='PASS_GLOBAL'],
  ['POSTURE_PROMOTION',o=>o.scientific_posture.phenomenology='PROVEN'],
  ['POSTURE_LITERATURE',o=>o.scientific_posture.references.pop()],
  ['POSTURE_AXIS_SET',o=>o.scientific_posture.axes.pop()],
  ['POSTURE_OWNER:src/core.mjs#nonexistent',o=>o.scientific_posture.axes[0].owners[0]='src/core.mjs#nonexistent'],
  ['POSTURE_ORACLE:EPISTEMIC_PROVENANCE',o=>o.scientific_posture.axes[0].oracle='nonexistent'],
  ['POSTURE_COMPARATOR',o=>o.scientific_posture.comparison.history.replacement.local_delivered_accepted=8],
  ['POSTURE_ECONOMY_CEILING',o=>o.scientific_posture.comparison.history.ordinary_core.scope='GLOBAL_SPEEDUP'],
  ['CONSTITUTION_BOUNDARY',o=>o.gold.pop()]
 ];
 try{for(const [oracle,mutate] of mutants){const j=JSON.parse(bytes);mutate(j);writeFileSync(path,JSON.stringify(j));assert.ok(inspectScientificPosture(JSON.parse(readFileSync(path,'utf8'))).includes(oracle),'SURVIVOR '+oracle);writeFileSync(path,bytes);assert.deepEqual(inspectScientificPosture(JSON.parse(readFileSync(path,'utf8'))),[]);}}
 finally{rmSync(dir,{recursive:true,force:true});}
});
test('PR123 posture is exposed by MCP and existing read-only documentation route',async()=>{
 const [{createMcpRuntime},{StateVault},{cognitiveTurn,ONTOLOGY,CONSTITUTION_SHA256},{createHash}]=await Promise.all([import('../src/server.mjs'),import('../src/store.mjs'),import('../src/core.mjs'),import('node:crypto')]);
 const m=createMcpRuntime({vault:new StateVault()});
 try{const r=await m.handle({jsonrpc:'2.0',id:1,method:'resources/read',params:{uri:'ikant://ontology'}});const actual=JSON.parse(r.result.contents[0].text);assert.deepEqual(actual,ONTOLOGY);assert.deepEqual(inspectScientificPosture(actual),[]);assert.equal(CONSTITUTION_SHA256,createHash('sha256').update(read('ontology.json')).digest('hex'));
 const result=await cognitiveTurn({text:'iKant documentation: model#scientific-posture',now:'2026-12-08T10:00:00.000Z'});assert.match(result.result.answer,/COGNITIVE_RESPONSIBILITIES\.md#scientific-posture/);assert.match(result.result.answer,/not an autonomous mind/);assert.match(result.result.answer,/reduced learner/);assert.equal(result.result.provider_executed,false);assert.equal(result.result.receipt.constitution_sha256,CONSTITUTION_SHA256);assert.deepEqual(result.result.permissions,{material_action:false,external_execution:false});
 }finally{m.vault.close();}
});
test('PR123 constitution successor preserves historical Gold and receipt epoch',async()=>{
 const [{execFileSync},{cpSync},{pathToFileURL},{createHash},current]=await Promise.all([import('node:child_process'),import('node:fs'),import('node:url'),import('node:crypto'),import('../src/core.mjs')]);
 const active=JSON.parse(read('ontology.json')),p=active.scientific_posture,old=execFileSync('git',['show',p.observation_head+':ontology.json'],{cwd:ROOT});
 const oldBlob=createHash('sha1').update('blob '+old.length+'\0').update(old).digest('hex');assert.equal(oldBlob,p.predecessor_ontology_blob);
 const {scientific_posture,...preserved}=active;assert.deepEqual(preserved,JSON.parse(old));
 const dir=mkdtempSync(join(tmpdir(),'ikant-constitution-epoch-'));
 try{cpSync(join(ROOT,'src'),join(dir,'src'),{recursive:true});writeFileSync(join(dir,'ontology.json'),old);const prior=await import(pathToFileURL(join(dir,'src/core.mjs')).href);
 const text='Explain alpha',now='2026-12-08T10:00:00.000Z',x=await prior.cognitiveTurn({text,now}),y=await current.cognitiveTurn({text,now});
 assert.equal(x.result.answer,y.result.answer);assert.deepEqual(x.state,y.state);assert.deepEqual(x.result.permissions,y.result.permissions);
 assert.notEqual(prior.CONSTITUTION_SHA256,current.CONSTITUTION_SHA256);assert.equal(prior.verifyLocalTurnReceipt({...x,text}),true);assert.equal(current.verifyLocalTurnReceipt({...y,text}),true);assert.equal(current.verifyLocalTurnReceipt({...x,text}),false);
 }finally{rmSync(dir,{recursive:true,force:true});}
});
