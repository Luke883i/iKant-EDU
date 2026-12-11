import test from 'node:test';
import assert from 'node:assert/strict';
import {copyFileSync,existsSync,mkdtempSync,readFileSync,rmSync,writeFileSync} from 'node:fs';
import {dirname,join,relative,resolve,sep} from 'node:path';
import {tmpdir} from 'node:os';
import {fileURLToPath} from 'node:url';

const ROOT=resolve(dirname(fileURLToPath(import.meta.url)),'..');
const CONTRACT='contracts/documentation-reader-dod.json';
const read=p=>readFileSync(join(ROOT,p),'utf8');
const load=()=>JSON.parse(read(CONTRACT));
const errorsUnique=e=>[...new Set(e)];

export function verifyReaderDod(c){
 const errors=[];
 if(c?.schema!=='ikant-doc-reader-reticulum-dod/1'||c?.repository!=='Luke883i/iKant-EDU')
  errors.push('DOC_SCHEMA_OR_TARGET');
 if(c?.authority!=='SUBORDINATE_TO_CANONICAL_K0_K5_NOT_A_ROADMAP'||
    c?.current_result!=='BLOCKED_EXTERNAL')
  errors.push('DOC_FORGED_GLOBAL_PASS');
 const limits=c?.limits||{};
 if(limits.max_readme_words_exclusive!==1800||limits.max_markdown_hops!==2||
    limits.one_canonical_roadmap!=='contracts/canonical-roadmap.json'||
    limits.canonical_gold!=='ontology.json'||
    limits.canonical_project_prompt!=='project/PROMPT.md')
  errors.push('DOC_OWNER_OR_MINIMALITY_DRIFT');
 const gates=c?.logical_model?.gates??{},root=c?.logical_model?.root;
 if(root!=='DOCUMENTATION_ACCEPTED'||
    JSON.stringify(gates[root])!==JSON.stringify([
     'SOURCE_COMPLETENESS_AND_MINIMALITY',
     'TARGET_NATIVE_FALSIFICATION',
     'EXTERNAL_READER_AND_OWNER_ACCEPTANCE']))
  errors.push('DOC_MISSING_AND_ROOT');
 const leaves=Array.isArray(c?.leaves)?c.leaves:[];
 const leafIds=leaves.map(x=>x.id),gateIds=Object.keys(gates);
 const all=[...leafIds,...gateIds];
 if(new Set(all).size!==all.length)errors.push('DOC_DUPLICATE_NODES');
 if(leaves.length!==13)errors.push('DOC_MISSING_LEAF');
 for(const layer of ['SOURCE','TARGET_RUNTIME','EXTERNAL']){
  const count=leaves.filter(x=>x.layer===layer).length;
  if(count!==({SOURCE:6,TARGET_RUNTIME:4,EXTERNAL:3})[layer])
   errors.push('DOC_LAYER_MISSING:'+layer);
 }
 for(const leaf of leaves){
  if(!leaf.owner||!leaf.positive||!leaf.counterexample||!leaf.oracle)
   errors.push('DOC_MISSING_ORACLE:'+leaf.id);
  if(leaf.layer==='EXTERNAL'&&leaf.status!=='BLOCKED_EXTERNAL')
   errors.push('DOC_EXTERNAL_PROMOTION:'+leaf.id);
  if(leaf.layer!=='EXTERNAL'&&leaf.status!=='REQUIRES_SHA_PINNED_NATIVE_PROOF')
   errors.push('DOC_SOURCE_OR_RUNTIME_PROMOTION:'+leaf.id);
 }
 const graph=new Map(Object.entries(gates));
 for(const leaf of leaves)graph.set(leaf.id,[]);
 const seen=new Set(),visiting=new Set();
 function visit(id){
  if(!graph.has(id)){errors.push('DOC_UNKNOWN_DEPENDENCY:'+id);return;}
  if(visiting.has(id)){errors.push('DOC_CYCLE:'+id);return;}
  if(seen.has(id))return;
  visiting.add(id);
  const dependencies=graph.get(id);
  if(!Array.isArray(dependencies)){errors.push('DOC_NON_ARRAY_GATE:'+id);}
  else {
   if(dependencies.length!==new Set(dependencies).size)errors.push('DOC_DUPLICATED_EDGE:'+id);
   for(const dep of dependencies)visit(dep);
  }
  visiting.delete(id);seen.add(id);
 }
 visit(root);
 if(seen.size!==graph.size)errors.push('DOC_UNREACHABLE_LEAF');
 for(const [gate,layer] of [
  ['SOURCE_COMPLETENESS_AND_MINIMALITY','SOURCE'],
  ['TARGET_NATIVE_FALSIFICATION','TARGET_RUNTIME'],
  ['EXTERNAL_READER_AND_OWNER_ACCEPTANCE','EXTERNAL']]){
  const actual=(gates[gate]??[]).slice().sort();
  const expect=leaves.filter(x=>x.layer===layer).map(x=>x.id).sort();
  if(JSON.stringify(actual)!==JSON.stringify(expect))
   errors.push('DOC_WRONG_GATE_COVERAGE:'+gate);
 }
 return errorsUnique(errors);
}
export function verifyFirstReader(readme,index,hasLicense=false){
 const errors=[];
 if(readme.split(/\s+/).length>=1800)errors.push('DOC_README_TOO_LONG');
 for(const p of ['## Two black boxes','## The value proposition',
  '## Product, software, repository','## Run the actual software'])
  if(!readme.includes(p))errors.push('DOC_README_MISSING_PRODUCT:'+p);
 if(!/npm ci\s+npm run demo\s+npm run session-chat/.test(readme)||!readme.includes('`npm test`')||!readme.includes('`npm run test:current`'))
  errors.push('DOC_NO_REPRODUCIBLE_QUICKSTART');
 if(!readme.includes('[repository owner](https://github.com/Luke883i)')||
    !readme.includes('[issues](https://github.com/Luke883i/iKant-EDU/issues)')||
    !readme.includes('[developer/change guide](docs/MCP_FIRST_DEVELOPER.md)'))
  errors.push('DOC_NO_HELP_OR_STEWARDSHIP');
 if(!hasLicense&&!/License:\*\* no .?LICENSE.? is committed/i.test(readme))
  errors.push('DOC_ABSENT_LICENSE_UNDISCLOSED');
 if(hasLicense&&/License:\*\* no .?LICENSE.? is committed/i.test(readme))
  errors.push('DOC_STALE_LICENSE_DISCLOSURE');
 if(!index.includes('[Diátaxis](https://diataxis.fr/start-here/)')||
    !index.includes('tutorials, how-to, explanation, reference')||
    !index.includes('documentation-reader-dod.json'))
  errors.push('DOC_MISSING_DITAXIS_OR_DOD');
 for(const p of ['docs/INDEX.md','docs/DEVELOPMENT_TRAJECTORY.md',
  'docs/DOCUMENTATION_REGISTER.md','docs/MCP_FIRST_DEVELOPER.md',
  'docs/K4_CHATGPT_PLUGIN_PROJECT_PARITY.md']){
  if(!readme.includes(']('+p+')'))errors.push('DOC_FIRST_ROUTE_MISSING:'+p);
 }
 return errorsUnique(errors);
}
function markdownDestinations(p){
 const source=read(p),items=[];
 for(const m of source.matchAll(/\]\(([^)]+)\)/g)){
  const uri=m[1].split('#')[0].trim();
  if(!uri||/^[a-z][a-z0-9+.-]*:/i.test(uri)||uri.startsWith('//')||
      !uri.toLowerCase().endsWith('.md'))continue;
  const candidate=resolve(ROOT,dirname(p),decodeURIComponent(uri));
  const rel=relative(ROOT,candidate);
  if(rel==='..'||rel.startsWith('..'+sep)||rel.startsWith(sep)||!existsSync(candidate))continue;
  items.push(rel.split(sep).join('/'));
 }
 return items;
}
test('DOC ENGINEERING: exact typed backward AND-DoD with no forged external acceptance',()=>{
 const contract=load();
 assert.deepEqual(verifyReaderDod(contract),[]);
 assert.equal(contract.leaves.length,13);
 assert.match(contract.abstract_dod,/first-time reader/);
 assert.match(contract.minimum_information_principle,/not the count of historical/);
});
test('DOC STANDARD: GitHub README quickstart, help, stewardship and candid licensing plus Diataxis entry',()=>{
 const lic=['LICENSE','LICENSE.md','COPYING'].some(p=>existsSync(join(ROOT,p)));
 assert.deepEqual(verifyFirstReader(read('README.md'),read('docs/INDEX.md'),lic),[]);
});
test('DOC MINIMAL PATH: all classified markdown is reachable from root in at most two links',()=>{
 const reg=read('docs/DOCUMENTATION_REGISTER.md');
 const entries=[...reg.matchAll(/^- \[([^\]]+)\]\([^)]+\) — .+$/gm)].map(x=>x[1]);
 assert.ok(entries.length>=45,'the independent full-inventory oracle checks exact coverage');
 const graph=new Map();
 for(const path of ['README.md',...entries]){
  if(!existsSync(join(ROOT,path)))throw new Error('MISSING_MARKDOWN:'+path);
  graph.set(path,markdownDestinations(path));
 }
 const distance=new Map([['README.md',0]]),queue=['README.md'];
 for(let i=0;i<queue.length;i++){
  const path=queue[i],d=distance.get(path);
  for(const next of graph.get(path)||[]){
   if(!distance.has(next)){distance.set(next,d+1);queue.push(next);}
  }
 }
 const max=load().limits.max_markdown_hops;
 for(const path of entries)
  assert.ok(distance.has(path)&&distance.get(path)<=max,
   'DOC_NOT_DISCOVERABLE_WITHIN_TWO_LINKS:'+path);
});
test('DOC FALSIFY: real altered contract files and README content lose acceptance',()=>{
 const d=mkdtempSync(join(tmpdir(),'ikant-doc-architecture-'));
 try{
  const origin=load(),file=join(d,'reader-dod.json');
  const attacks=[
   [x=>x.current_result='PASS_GLOBAL','DOC_FORGED_GLOBAL_PASS'],
   [x=>x.leaves.pop(),'DOC_MISSING_LEAF'],
   [x=>x.leaves.push(structuredClone(x.leaves[0])),'DOC_DUPLICATE_NODES'],
   [x=>x.leaves[0].oracle='','DOC_MISSING_ORACLE'],
   [x=>x.leaves.find(y=>y.layer==='EXTERNAL').status='PASS_SCOPED','DOC_EXTERNAL_PROMOTION'],
   [x=>x.logical_model.gates['SOURCE_COMPLETENESS_AND_MINIMALITY'].push('DOCUMENTATION_ACCEPTED'),'DOC_CYCLE']
  ];
  for(const [lesion,expected] of attacks){
   const mutant=structuredClone(origin);lesion(mutant);
   writeFileSync(file,JSON.stringify(mutant));
   const findings=verifyReaderDod(JSON.parse(readFileSync(file,'utf8')));
   assert.ok(findings.some(x=>x.includes(expected)),expected+':'+findings.join(','));
  }
  const root=join(d,'README.md'),intro=read('README.md'),index=read('docs/INDEX.md');
  copyFileSync(join(ROOT,'README.md'),root);
  writeFileSync(root,intro.replace('npm ci\n',''));
  assert.ok(verifyFirstReader(readFileSync(root,'utf8'),index).includes('DOC_NO_REPRODUCIBLE_QUICKSTART'));
  writeFileSync(root,intro.replace('[issues](https://github.com/Luke883i/iKant-EDU/issues)','help unavailable'));
  assert.ok(verifyFirstReader(readFileSync(root,'utf8'),index).includes('DOC_NO_HELP_OR_STEWARDSHIP'));
  writeFileSync(root,intro.replace('no \`LICENSE\` is committed','open-license approved'));
  assert.ok(verifyFirstReader(readFileSync(root,'utf8'),index).includes('DOC_ABSENT_LICENSE_UNDISCLOSED'));
  assert.deepEqual(verifyFirstReader(intro,index),[]);
 }finally{rmSync(d,{recursive:true,force:true});}
});