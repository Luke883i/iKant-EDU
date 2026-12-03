import test from 'node:test';
import assert from 'node:assert/strict';
import {cpSync,existsSync,mkdtempSync,mkdirSync,readFileSync,readdirSync,rmSync,writeFileSync} from 'node:fs';
import {relative,resolve,dirname,join,sep} from 'node:path';
import {tmpdir} from 'node:os';
import {fileURLToPath} from 'node:url';

const ROOT=fileURLToPath(new URL('../',import.meta.url));
const REG='docs/DOCUMENTATION_REGISTER.md';
const HEADINGS=['Start here','Normative references','Cognitive design','ChatGPT Project','MCP, plugin'];
const HUBS=['README.md','docs/INDEX.md','docs/DEVELOPMENT_TRAJECTORY.md',
 'docs/DOCUMENTATION_REGISTER.md','docs/MCP_FIRST_DEVELOPER.md',
 'docs/K4_CHATGPT_PLUGIN_PROJECT_PARITY.md','docs/EDU_PROJECT_ACCEPTANCE.md',
 'docs/M1_TURN_PARITY.md','docs/MCP_RENDER_GATES.md'];
const read=(root,path)=>readFileSync(join(root,path),'utf8');
const isInside=(root,path)=>{const r=relative(root,path);return r!==''&&!r.startsWith('..'+sep)&&r!=='..'&&!r.startsWith(sep)};
export function markdownFiles(root){
 const found=[];
 function visit(dir){
  for(const item of readdirSync(dir,{withFileTypes:true})){
   if(['.git','node_modules','.next','dist','.cache'].includes(item.name))continue;
   const path=join(dir,item.name);
   if(item.isDirectory())visit(path);
   else if(item.isFile()&&item.name.endsWith('.md'))found.push(relative(root,path).split(sep).join('/'));
  }
 }
 visit(root);
 return found.sort();
}
export function inspectReticulum({root=ROOT}={}){
 const errors=[],registry=read(root,REG),md=markdownFiles(root);
 const found=new Map();
 for(const row of registry.matchAll(/^- \[([^\]]+)\]\(([^)]+)\) — (.+)$/gm)){
  const [,name,href,description]=row;
  if(found.has(name)){errors.push('DOC_DUPLICATE_ENTRY:'+name);continue;}
  found.set(name,{href,description});
  const to=resolve(root,'docs',decodeURIComponent(href.split('#')[0]));
  if(!isInside(root,to)||relative(root,to).split(sep).join('/')!==name)
    errors.push('DOC_WRONG_TARGET:'+name);
  if(!existsSync(to))errors.push('DOC_MD_TARGET_NOT_FOUND:'+name);
  if(description.trim().length<13)errors.push('DOC_MISSING_OWNER_DESCRIPTION:'+name);
 }
 for(const name of md)if(!found.has(name))errors.push('DOC_MISSING_ENTRY:'+name);
 for(const name of found.keys())if(!md.includes(name))errors.push('DOC_UNEXPECTED_ENTRY:'+name);
 for(const heading of HEADINGS)if(!registry.includes('## '+heading))
  errors.push('DOC_MISSING_CLASSIFICATION:'+heading);
 // The reader hub graph must make every specialist discoverable without
 // turning old dossiers or generated content into a new normative roadmap.
 for(const origin of HUBS){
  if(!md.includes(origin)){errors.push('DOC_MISSING_HUB:'+origin);continue;}
  const text=read(root,origin);
  for(const link of text.matchAll(/\]\(([^)]+)\)/g)){
   const url=link[1].split('#')[0].trim();
   if(!url||/^(?:[a-z][a-z0-9+.-]*:|\/\/)/i.test(url)||!url.toLowerCase().endsWith('.md'))continue;
   const target=resolve(root,dirname(origin),decodeURIComponent(url));
   if(!isInside(root,target)||!existsSync(target))
    errors.push('DOC_HUB_DANGLING_LINK:'+origin+':'+url);
  }
 }
 const intro=read(root,'README.md');
 if(intro.split(/\s+/).length>=1800)errors.push('DOC_ROOT_TOO_LONG');
 for(const p of ['docs/INDEX.md','docs/DEVELOPMENT_TRAJECTORY.md',
  'docs/DOCUMENTATION_REGISTER.md','docs/MCP_FIRST_DEVELOPER.md',
  'docs/K4_CHATGPT_PLUGIN_PROJECT_PARITY.md']){
  if(!intro.includes(']('+p+')'))errors.push('DOC_MISSING_ROOT_PATH:'+p);
 }
 const index=read(root,'docs/INDEX.md');
 for(const p of ['DEVELOPMENT_TRAJECTORY.md','DOCUMENTATION_REGISTER.md',
  'K4_CHATGPT_PLUGIN_PROJECT_PARITY.md'])
  if(!index.includes(']('+p+')'))errors.push('DOC_MISSING_INDEX_PATH:'+p);
 const trajectory=read(root,'docs/DEVELOPMENT_TRAJECTORY.md');
 for(const pattern of ['PR1–5','PR6–16','PR17–21','PR22–29','PR30–32',
  'PR33–37','PR38–45','PR46','K1:R01_PUBLIC_RECEIPT',
  'K3 `NOT_DEPLOYED`','K4 `NOT_CONNECTED`','K5 `BLOCKED_EXTERNAL`']){
  if(!trajectory.includes(pattern))errors.push('DOC_TRAJECTORY_MISSING:'+pattern);
 }
 const k4=read(root,'docs/K4_CHATGPT_PLUGIN_PROJECT_PARITY.md');
 if(!k4.includes('EXTERNAL ACCEPTANCE OPEN')||
    !k4.includes('NOT_ATTESTED')||
    !k4.includes('The generated `mcp.json` is **configuration data**, not an attestation.'))
  errors.push('DOC_EXTERNAL_PROMOTION');
 if(!registry.includes('**Discovery, not approval')||
    !index.includes('history')||
    !read(root,'docs/M1_TURN_PARITY.md').includes('historical snapshot'))
  errors.push('DOC_HISTORICAL_AUTHORITY_MISSING');
 return [...new Set(errors)];
}
test('DOC R01: exhaustive Markdown classification and durable reader/developer entrypoints',()=>{
 assert.deepEqual(inspectReticulum(),[]);
 const files=markdownFiles(ROOT);
 assert.ok(files.length>=45);
 assert.equal(files.filter(x=>x==='docs/ROADMAP.md').length,1);
 assert.ok(read(ROOT,'docs/DOCUMENTATION_REGISTER.md').includes('GENERATED'));
});
test('DOC R02: real temporary source lesions falsify omissions, duplicates, wrong targets and external promotion',()=>{
 const tmp=mkdtempSync(join(tmpdir(),'ikant-doc-reticulum-'));
 try{
  for(const p of markdownFiles(ROOT)){
   mkdirSync(dirname(join(tmp,p)),{recursive:true});
   cpSync(join(ROOT,p),join(tmp,p));
  }
  const path=join(tmp,REG),initial=readFileSync(path,'utf8');
  const removed=initial.replace(/^- \[docs\/M1_TURN_PARITY\.md\].*\n/m,'');
  assert.notEqual(removed,initial);
  writeFileSync(path,removed);
  assert.ok(inspectReticulum({root:tmp}).some(x=>x==='DOC_MISSING_ENTRY:docs/M1_TURN_PARITY.md'));
  const row=initial.match(/^- \[docs\/M1_TURN_PARITY\.md\].*$/m)?.[0];
  assert.ok(row);
  writeFileSync(path,initial+row+'\n');
  assert.ok(inspectReticulum({root:tmp}).some(x=>x==='DOC_DUPLICATE_ENTRY:docs/M1_TURN_PARITY.md'));
  writeFileSync(path,initial.replace('](../README.md) — primary landing','](../absent-readme.md) — primary landing'));
  assert.ok(inspectReticulum({root:tmp}).some(x=>x==='DOC_WRONG_TARGET:README.md'));
  writeFileSync(path,initial);
  const k4=join(tmp,'docs/K4_CHATGPT_PLUGIN_PROJECT_PARITY.md');
  const pre=readFileSync(k4,'utf8');
  writeFileSync(k4,pre.replace('EXTERNAL ACCEPTANCE OPEN','EXTERNAL ACCEPTANCE PASS'));
  assert.ok(inspectReticulum({root:tmp}).includes('DOC_EXTERNAL_PROMOTION'));
  writeFileSync(k4,pre);
  const tr=join(tmp,'docs/DEVELOPMENT_TRAJECTORY.md');
  const orig=readFileSync(tr,'utf8');
  writeFileSync(tr,orig.replace('K3 `NOT_DEPLOYED`','K3 `DEPLOYED`'));
  assert.ok(inspectReticulum({root:tmp}).some(x=>x.includes('DOC_TRAJECTORY_MISSING')));
 }finally{rmSync(tmp,{recursive:true,force:true});}
});

// Bounded semantic reticulum; the independent controlled rows are not a truth certificate.
import {createHash as semanticHash} from 'node:crypto';
import {execFileSync as semanticGit} from 'node:child_process';
const SEMANTIC_ROWS=[
 [
  "DIALOGUE",
  "Use attributed dialogue knowledge across turns",
  "Riutilizzare conoscenza attribuita fra turni",
  "src/core.mjs",
  "acquireDialogueKnowledge,answerDialogueKnowledge",
  "test/cognitive-foundations.test.mjs",
  "Foundations longitudinal AND witness",
  "contracts/cognitive-foundations-qualification.json",
  "BOUNDED_LOCAL",
  "ATTRIBUTED_DIALOGUE_REUSE"
 ],
 [
  "REVISION",
  "Preserve conflicts and selective revision in attributed dependency dialogue",
  "Preservare conflitti e revisione selettiva nel dialogo sulle dipendenze",
  "src/core.mjs",
  "addEvidence,answerDialogueKnowledge",
  "test/cognitive-foundations.test.mjs",
  "Foundations longitudinal AND witness",
  "contracts/cognitive-foundations-qualification.json",
  "BOUNDED_LOCAL",
  "SELECTIVE_CONFLICT_REVISION"
 ],
 [
  "ADOPTION",
  "Select a qualified strategy only with an explicit local grant",
  "Selezionare una strategia qualificata solo con concessione locale esplicita",
  "scripts/adaptive-local-adoption.mjs",
  "openAdaptiveLocalRuntime",
  "test/adaptive-local-adoption.test.mjs",
  "Adoption lifecycle actual local surfaces, grant, scope, retry and revocation",
  "contracts/adaptive-local-adoption.json",
  "LOCAL_RESEARCH_NO_PRODUCT_ADMISSION",
  "EXPLICIT_LOCAL_GRANT"
 ],
 [
  "RECURRENCE",
  "Retain strategy observations and a contextual veto",
  "Conservare osservazioni strategiche e veto contestuale",
  "scripts/adaptive-recurrent-learning.mjs",
  "createRecurrentLocalLearning",
  "test/adaptive-recurrent-learning.test.mjs",
  "Learning recurrent causal memory, degradation and selective future veto",
  "contracts/adaptive-recurrent-learning.json",
  "LOCAL_RESEARCH_NO_PRODUCT_ADMISSION",
  "CONTEXTUAL_VETO_HISTORY"
 ],
 [
  "CRITERION",
  "Derive an expected criterion from attributed state before the trial",
  "Derivare il criterio atteso dallo stato attribuito prima della prova",
  "scripts/adaptive-recurrent-learning.mjs",
  "deriveGroundedTask",
  "test/adaptive-recurrent-learning.test.mjs",
  "Grounded criterion revision uses attributed state before native execution",
  "contracts/adaptive-convergence-qualification.json",
  "LOCAL_RESEARCH_NO_PRODUCT_ADMISSION",
  "PRECOMMITTED_ATTRIBUTED_CRITERION"
 ],
 [
  "ECONOMY",
  "Skip a redundant comparator only in an already vetoed context",
  "Omettere un comparatore ridondante solo in un contesto già vietato",
  "scripts/adaptive-recurrent-learning.mjs",
  "createRecurrentLocalLearning",
  "test/adaptive-recurrent-learning.test.mjs",
  "Grounded economical skip is limited to already vetoed contexts",
  "contracts/adaptive-convergence-qualification.json",
  "LOCAL_RESEARCH_NO_PRODUCT_ADMISSION",
  "VETO_LIMITED_ECONOMY"
 ],
 [
  "CONVERGENCE",
  "Assess bounded stop or replan; not general convergence",
  "Valutare arresto o ripianificazione circoscritti, non convergenza generale",
  "scripts/adaptive-recurrent-learning.mjs",
  "assessScopedConvergence",
  "test/adaptive-recurrent-learning.test.mjs",
  "Grounded convergence bounded matched policy study and economical veto",
  "contracts/adaptive-convergence-qualification.json",
  "LOCAL_RESEARCH_NO_PRODUCT_ADMISSION",
  "SCOPED_STOP_OR_REPLAN"
 ],
 [
  "REASSESSMENT",
  "Rehearse a suspended rule in isolation; reopen eligibility, never permission",
  "Rivalutare una regola sospesa in isolamento; riaprire l’eleggibilità, mai il permesso",
  "scripts/adaptive-recurrent-learning.mjs",
  "reduceReassessment,createRecurrentLocalLearning",
  "test/adaptive-recurrent-learning.test.mjs",
  "Reassessment native shadow rehabilitates only after fresh strict gains",
  "contracts/adaptive-strategy-reassessment.json",
  "LOCAL_RESEARCH_NO_PRODUCT_ADMISSION",
  "ELIGIBILITY_ONLY_NEVER_PERMISSION"
 ]
];
const SEMANTIC_PROJECTIONS=["README.md","AGENTS.md","docs/COGNITIVE_RESPONSIBILITIES.md","docs/MCP_FIRST_DEVELOPER.md"];
const SEMANTIC_EXTRA=["ontology.json","docs/INDEX.md","docs/DOCUMENTATION_REGISTER.md","project/PROMPT.md","docs/FOCUS_SHADOW_ASSURANCE.md","docs/SELF_LENS_FOCUS_EXPERIMENT.md","docs/S2APLUS_COMPETITIVE_EVALUATION.md","docs/S2_NEUROSCIENCE_TRANSLATION.md","docs/DIARIO_EPISTEMIC_SUPERIORITY.md"];

const SEMANTIC_CONTRACT='contracts/documentation-reader-dod.json';
const semanticBlob=b=>semanticHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex');
const semanticPaths=()=>[...new Set([...SEMANTIC_PROJECTIONS,...SEMANTIC_EXTRA,...SEMANTIC_ROWS.flatMap(r=>[r[3],r[5],r[7]])])].sort();
const semanticRow=r=>{const q=String.fromCharCode(96);return '| '+q+r[0]+q+' | '+r[1]+' | '+r[2]+' | '+q+r[3]+q+' | '+q+r[8]+q+' | [contract](../'+r[7]+') | [oracle](../'+r[5]+') |';};
export function inspectSemanticDocumentation({root=ROOT}={}){
 const errors=[],fail=(ok,code)=>{if(!ok)errors.push(code);},get=p=>readFileSync(join(root,p),'utf8'),same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
 try{
 const c=JSON.parse(get(SEMANTIC_CONTRACT)).semantic_governance;
 if(!c||!Array.isArray(c.claims))return ['SEMANTIC_CONTRACT_MISSING'];
 fail(c.schema==='ikant-semantic-documentation-governance/1'&&c.authority===0&&c.external==='BLOCKED_EXTERNAL'&&c.scope==='SELECTED_SOURCE_RETICULUM_NOT_FULL_DOCUMENTATION_ACCEPTANCE','SEMANTIC_FALSE_PROMOTION');
 fail(c.logic==='SOURCE AND TARGET_RUNTIME AND EXTERNAL'&&same(c.leaves?.map(x=>[x.id,x.layer,x.status]),['SOURCE','SOURCE','SOURCE','SOURCE','SOURCE','TARGET_RUNTIME','TARGET_RUNTIME','EXTERNAL'].map((l,i)=>['G0'+(i+1),l,l==='EXTERNAL'?'BLOCKED_EXTERNAL':'REQUIRES_SHA_PINNED_NATIVE_PROOF']))&&c.leaves.every(x=>x.positive&&x.oracle),'SEMANTIC_AND_GATE');
 fail(same(c.levels,['VALUE','PRODUCT','RESPONSIBILITY','IMPLEMENTATION','RUNTIME_EVIDENCE','OPERATIONS']),'SEMANTIC_LEVELS');
 fail(same(c.roles?.HOST,['REPORT_OBSERVED_SCOPE','RELAY_SHARED_PROJECTIONS','NO_INSTALLATION_OR_EXECUTION_CLAIM'])&&same(c.roles?.CODING_AGENT,['RECONCILE_CLAIM_TO_OWNER','RECONCILE_OWNER_TO_CLAIM','UPDATE_PINS_OR_RECORD_GAP','RUN_NATIVE_ORACLES'])&&same(c.roles?.CORA,['BACKWARD_AND','FALSIFY','REPORT_UNRESOLVED']),'SEMANTIC_ROLES');
 const ids=c.claims.map(x=>x.id);
 fail(same(ids,SEMANTIC_ROWS.map(r=>r[0])),'SEMANTIC_COVERAGE');
 const md=get('docs/COGNITIVE_RESPONSIBILITIES.md');
 const q=String.fromCharCode(96),actual=md.split('\n').filter(l=>new RegExp('^\\| '+q+'[A-Z]+?'+q+' \\|').test(l));
 fail(same(actual,SEMANTIC_ROWS.map(semanticRow)),'SEMANTIC_PROJECTION');
 for(const r of SEMANTIC_ROWS){
 const [id,value,it,owner,symbols,oracle,witness,evidence,scope,effect]=r;
 const x=c.claims.find(a=>a.id===id);
 fail(!!x&&same([x.id,x.value,x.value_it,x.owner,x.symbols?.join(','),x.oracle,x.witness,x.evidence,x.scope,x.effect],r),'SEMANTIC_BINDING:'+id);
 fail(symbols.split(',').every(s=>new RegExp('^export (?:async )?function '+s+'\\s*\\(','m').test(get(owner))),'SEMANTIC_SYMBOL:'+id);
 fail(get(oracle).includes("test('"+witness+"'"),'SEMANTIC_ORACLE:'+id);
 const p=JSON.parse(get(evidence));
 fail(p.authority===0&&p.global_acceptance===false&&p.external==='BLOCKED_EXTERNAL','SEMANTIC_EVIDENCE_AUTHORITY:'+id);
 }
 fail(same(Object.keys(c.bindings??{}).sort(),semanticPaths()),'SEMANTIC_REVERSE_COVERAGE');
 for(const path of semanticPaths()){
  const pin=c.bindings?.[path];
  fail(/^[a-f0-9]{40}$/.test(pin??'')&&existsSync(join(root,path))&&semanticBlob(readFileSync(join(root,path)))===pin,'SEMANTIC_BLOB_DRIFT:'+path);
 }
 const n=JSON.parse(get('ontology.json')).gold.length,readme=get('README.md'),guide=get('docs/MCP_FIRST_DEVELOPER.md');
 fail(readme.includes('The '+n+' Gold in')&&readme.includes(n+' functional responsibilities')&&guide.includes(n+' declared Gold responsibilities')&&md.includes('**'+n+' functional responsibilities**')&&get('docs/INDEX.md').includes(n+' Gold generated semantic atlas')&&get('docs/DOCUMENTATION_REGISTER.md').includes(n+' Gold responsibilities'),'SEMANTIC_GOLD_COUNT');
 fail(!/\b\d+ Markdown documents are classified\b/.test(guide)&&guide.includes('[register](DOCUMENTATION_REGISTER.md)'),'SEMANTIC_STALE_COUNT');
 fail(c.compression?.max_words_exclusive===1500&&readme.split(/\s+/).length<1500&&c.compression.candidate_readme_blob===c.bindings?.['README.md']&&c.compression.original_readme_blob=== 'c50ff0d796eb242fd23ecd67bdaa82fdfa5aec77'&&c.compression.baseline_unique_link_destinations===38,'SEMANTIC_COMPRESSION');
 fail(readme.includes('Local research — not product admission.')&&readme.includes('docs/COGNITIVE_RESPONSIBILITIES.md#current-capability-map')&&get('AGENTS.md').includes('UNKNOWN_CONSUMER blocks deletion')&&get('project/PROMPT.md').includes('Roadmap: read AGENTS.md.'),'SEMANTIC_GOVERNANCE');
 const actions=c.bulk_dispositions??[];
 fail(same(actions.map(x=>[x.id,x.action]),[['README-PRODUCT','COMPRESS'],['README-OPERATIONS','COMPRESS'],['HIST-FOCUS','ABSORB_WITH_OWNER'],['HIST-COMPETITIVE','ABSORB_WITH_OWNER'],['HIST-SELFLENS','ABSORB_WITH_OWNER'],['MD-COUNT','QUALIFY'],['RECENT-STRATEGY','QUALIFY'],['ALL-OTHER-CONSUMERS','UNKNOWN_CONSUMER']])&&actions.every(x=>x.propositions&&x.disposition&&(x.owner===null||semanticPaths().includes(x.owner))),'SEMANTIC_BULK_BOUNDARY');
 fail(c.source_snapshot?.scope==='HISTORICAL_MERGED_BASE_NOT_LIVE_COUNT'&&Array.isArray(c.open_gaps)&&c.open_gaps.length>=4,'SEMANTIC_LIMITS');
 }catch(e){errors.push('SEMANTIC_INVALID_SOURCE:'+e.message);}
 return [...new Set(errors)];
}
test('DOC semantic governance: scoped bilingual claims, current source and reverse coverage',()=>{
 assert.deepEqual(inspectSemanticDocumentation(),[]);
});
test('DOC semantic governance: historical quantitative provenance, not live duplicated numbers',()=>{
 const c=JSON.parse(read(ROOT,SEMANTIC_CONTRACT)).semantic_governance,s=c.source_snapshot;
 const git=(...args)=>semanticGit('git',args,{cwd:ROOT,encoding:'utf8'});
 assert.equal(s.head,'4874dd61597d1ca70e28f6b622dbb7b1f1f2c355');
 assert.equal(git('rev-parse',s.head+'^{tree}').trim(),s.tree);
 const names=git('ls-tree','-r','--name-only','-z',s.head).split('\0').filter(Boolean);
 assert.equal(names.length,s.tracked_blobs);assert.equal(names.filter(p=>p.endsWith('.md')).length,s.markdown_count);assert.equal(names.filter(p=>/^contracts\/.*\.json$/.test(p)).length,s.contracts_count);
 assert.equal(JSON.parse(git('show',s.head+':ontology.json')).gold.length,s.gold_count);
 const before=git('show',s.head+':README.md'),after=read(ROOT,'README.md');
 assert.equal(before.split(/\s+/).length,s.readme_words);
 assert.equal(git('rev-parse',s.head+':README.md').trim(),c.compression.original_readme_blob);
 const links=x=>new Set([...x.matchAll(/\]\(([^)]+)\)/g)].map(m=>m[1]));
 assert.equal(links(before).size,c.compression.baseline_unique_link_destinations);for(const l of links(before))assert.ok(links(after).has(l),'LOST_LINK '+l);
});
test('DOC semantic governance: physical source lesions and neutral contract serialization',()=>{
 const dir=mkdtempSync(join(tmpdir(),'ikant-semantic-doc-')),main=SEMANTIC_CONTRACT,mp='docs/COGNITIVE_RESPONSIBILITIES.md',sp='scripts/adaptive-recurrent-learning.mjs';
 const files=[main,...semanticPaths()],get=p=>readFileSync(join(dir,p),'utf8'),put=(p,s)=>writeFileSync(join(dir,p),s),inspect=()=>inspectSemanticDocumentation({root:dir});
 try{
 for(const p of files){mkdirSync(dirname(join(dir,p)),{recursive:true});cpSync(join(ROOT,p),join(dir,p));}
 assert.deepEqual(inspect(),[]);
 const edit=(path,fn,code)=>{const old=get(path),next=fn(old);assert.notEqual(next,old,code);try{put(path,next);assert.ok(inspect().includes(code),'SURVIVOR '+code+' '+inspect().join(','));console.log('SEMANTIC_PHYSICAL KILLED '+code);}finally{put(path,old);}};
 const mutate=fn=>s=>{const j=JSON.parse(s);fn(j.semantic_governance);return JSON.stringify(j);};
 edit(main,mutate(c=>c.external='PASS_GLOBAL'),'SEMANTIC_FALSE_PROMOTION');
 edit(main,mutate(c=>c.leaves.pop()),'SEMANTIC_AND_GATE');
 edit(main,mutate(c=>c.leaves[5].status='PASS_SCOPED'),'SEMANTIC_AND_GATE');
 edit(main,mutate(c=>c.levels.pop()),'SEMANTIC_LEVELS');
 edit(main,mutate(c=>delete c.roles.HOST),'SEMANTIC_ROLES');
 edit(main,mutate(c=>c.claims.pop()),'SEMANTIC_COVERAGE');
 edit(main,mutate(c=>c.claims.push(c.claims[0])),'SEMANTIC_COVERAGE');
 edit(main,mutate(c=>c.claims.find(x=>x.id==='REASSESSMENT').scope='BOUNDED_LOCAL'),'SEMANTIC_BINDING:REASSESSMENT');
 edit(main,mutate(c=>c.claims.find(x=>x.id==='REASSESSMENT').symbols=['assessScopedConvergence']),'SEMANTIC_BINDING:REASSESSMENT');
 edit(main,mutate(c=>c.claims.find(x=>x.id==='REASSESSMENT').effect='AUTOMATIC_PERMISSION'),'SEMANTIC_BINDING:REASSESSMENT');
 edit(main,mutate(c=>c.claims.find(x=>x.id==='REASSESSMENT').evidence='contracts/not-present.json'),'SEMANTIC_BINDING:REASSESSMENT');
 edit(main,mutate(c=>delete c.bindings[sp]),'SEMANTIC_REVERSE_COVERAGE');
 edit(main,mutate(c=>c.bulk_dispositions.at(-1).action='DELETE'),'SEMANTIC_BULK_BOUNDARY');
 edit(mp,s=>s.replace(semanticRow(SEMANTIC_ROWS.at(-1))+'\n',''),'SEMANTIC_PROJECTION');
 edit(mp,s=>s.replace('riaprire l’eleggibilità, mai il permesso','concedere automaticamente il permesso'),'SEMANTIC_PROJECTION');
 edit(mp,s=>s+'\nThe software grants permission automatically.\n','SEMANTIC_BLOB_DRIFT:'+mp);
 edit(sp,s=>s+'\n// unreviewed owner drift\n','SEMANTIC_BLOB_DRIFT:'+sp);
 edit(sp,s=>s.replace('export function reduceReassessment(','function reduceReassessment('),'SEMANTIC_SYMBOL:REASSESSMENT');
 edit('test/adaptive-recurrent-learning.test.mjs',s=>s.replace("test('Reassessment native shadow rehabilitates only after fresh strict gains'","test('unrelated assertion'"),'SEMANTIC_ORACLE:REASSESSMENT');
 edit('contracts/adaptive-strategy-reassessment.json',s=>{const j=JSON.parse(s);j.global_acceptance=true;return JSON.stringify(j);},'SEMANTIC_EVIDENCE_AUTHORITY:REASSESSMENT');
 edit('ontology.json',s=>{const j=JSON.parse(s);j.gold.pop();return JSON.stringify(j);},'SEMANTIC_GOLD_COUNT');
 edit('docs/MCP_FIRST_DEVELOPER.md',s=>s.replace('All tracked Markdown documents are classified','All 45 Markdown documents are classified'),'SEMANTIC_STALE_COUNT');
 edit('README.md',s=>s.replace('Local research — not product admission.','Production admission established.'),'SEMANTIC_GOVERNANCE');
 edit('AGENTS.md',s=>s.replace('UNKNOWN_CONSUMER blocks deletion','UNKNOWN_CONSUMER permits deletion'),'SEMANTIC_GOVERNANCE');
 const oldC=get(main),oldM=get(mp),pair=JSON.parse(oldC),claim=pair.semantic_governance.claims.at(-1),oldValue=claim.value;
 claim.value='A suspended strategy grants permission automatically';const changed=oldM.replace(oldValue,claim.value);assert.notEqual(changed,oldM);
 pair.semantic_governance.bindings[mp]=semanticBlob(Buffer.from(changed));
 try{put(main,JSON.stringify(pair));put(mp,changed);assert.ok(inspect().includes('SEMANTIC_BINDING:REASSESSMENT'));console.log('SEMANTIC_PHYSICAL KILLED coordinated false controlled projection and repin');}
 finally{put(main,oldC);put(mp,oldM);}
 try{put(main,JSON.stringify(JSON.parse(oldC)));assert.deepEqual(inspect(),[]);console.log('SEMANTIC_PHYSICAL PRESERVED equivalent contract serialization within semantic oracle');}finally{put(main,oldC);}
 assert.deepEqual(inspect(),[]);
 }finally{rmSync(dir,{recursive:true,force:true});}
});
