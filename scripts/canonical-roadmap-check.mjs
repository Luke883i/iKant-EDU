import {readFileSync} from 'node:fs';
import {resolve,dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
const defaultRoot=resolve(dirname(fileURLToPath(import.meta.url)),'..');
const rootFlag=process.argv.find(x=>x.startsWith('--root='));
const root=rootFlag?resolve(rootFlag.slice(7)):defaultRoot;
const read=(p)=>JSON.parse(readFileSync(resolve(root,p),'utf8'));
export function audit4Section(a){
 return "\n## AUDIT4 — assorbimento semantico subordinato\n\n"+
 "**Unica autorità di checkpoint:** questo contratto canonico K0–K5. [Registro integrale AUDIT4]("+a.generated_annex.replace("docs/","")+") (derivato), [42 DoD e 39 finding originali](../"+a.source_snapshot+"), [indice di 55 evidenze](../"+a.source_index+").\n\n"+
 "**Copertura preservata:** "+a.dod_total+" DoD (8 SOURCE / 24 TARGET / 10 EXTERNAL), "+a.findings_total+" finding, "+a.dependency_edges+" archi, "+a.original_gold+" Gold attuali, "+a.legacy_capability_families+" classi legacy e "+a.proposed_negatives+" test negativi proposti; non sono nuove esecuzioni runtime.\n\n"+
 "**Primo lavoro reversibile in K1:** `"+a.first_safe_slice+"` = R01 integrità dei campi pubblici della ricevuta, **separato** da `"+a.independent_k1_slice+"` = build/SBOM firmata. Entrambi devono superare DoD propri; nessun PASS K1 attribuito. La mappatura ha sette riallocazioni semantiche e otto riallineamenti dei finding.\n\n"+
 "**Falsi completamenti vietati:** firme/digest locali non provano verità indipendente, deduplicazione per sourceId non prova indipendenza delle fonti, due turni ChatGPT non equivalgono a stress di 100, 1.000.000 di maschere sintetiche non equivalgono a mutazioni del codice né task LLM, e i sei bracci W5 necessitano valutazione indipendente.\n\n"+
 "**Stato di questo assorbimento:** `"+a.status+"` · `"+a.exec_status+"` sul software cognitivo; M2 OAuth, staging, connessione e beneficio restano aperti.\n";
}
export function renderCanonicalRoadmap(c){
 const f=x=>x.replace(/\|/g,"\\|").replace(/\n/g," ");
 const rows=c.stages.map(x=>"| **"+x.id+" · "+f(x.title)+"** | "+x.status+" | "+f(x.actor)+" | "+f(x.positive)+" |").join("\n");
 const details=c.stages.map(x=>"### "+x.id+" · "+x.title+"\n\n**Positivo:** "+x.positive+"\n\n**Falsificatore:** "+x.negative+"\n\n**Oracolo:** "+x.oracle+"\n\n**Rollback:** "+x.rollback+(x.scientific_note?"\n\n**Indipendenza scientifica:** "+x.scientific_note:"")+"\n").join("\n");
 const base = "# Roadmap unica iKant-EDU\n\n> **DERIVATA, NON AUTONOMA.** Unica fonte normativa: [`contracts/canonical-roadmap.json`](../contracts/canonical-roadmap.json). Questo file è generato da `scripts/canonical-roadmap-check.mjs`; non modificarlo direttamente. Baseline verificata `main@"+c.baseline.main_head+"` (tree `"+c.baseline.main_tree+"`). La PR che contiene il documento non è automaticamente accettata da questi workflow storici.\n\n**Obiettivo:** "+c.goal+"\n\n**Regola:** una sola sequenza di priorità K0 → K1 → K2 → K3 → K4 → K5. Il completamento è AND, mai una media degli stati. La sequenza di lavoro non crea falsi prerequisiti tecnici: W4, W5 e prove degli sviluppatori possono essere svolte indipendentemente da Render. Nessuna fase può diventare PASS per la sola esistenza di documenti, link o hash.\n\n| Checkpoint | Stato sulla baseline | Owner | Uscita positiva necessaria |\n| --- | --- | --- | --- |\n"+rows+"\n\n**Primo blocco:** `"+c.stop.first_open_and+"`. **M2_GLOBAL** si chiude soltanto in K4, dopo la prova di identità reale e staging, evitando il ciclo M3 ↔ M2_GLOBAL. Nessun merge, deployment o grant umano è autorizzato da questa roadmap.\n\n## Falsificatori, oracoli e rollback\n\n"+details+"\n## Fonti archiviate (non roadmap attive)\n\n"+c.archived_roadmaps.map(x=>"- `"+x+"` — prova genealogica interna, non fonte attuale degli stati.").join("\n")+"\n\n**Controlli:** `node scripts/canonical-roadmap-check.mjs --check` e `node scripts/canonical-roadmap-mutants.mjs` dopo checkout autorizzato. `PASS_SCOPED` del checkpoint K0 non significa M1_PRODUCT, M2_GLOBAL, M3, M4, W4, W5 o rilascio.\n";
 return c.audit4 ? base.replace('\n## Fonti archiviate (non roadmap attive)\n',audit4Section(c.audit4)+'\n## Fonti archiviate (non roadmap attive)\n') : base;
}

export function verifyCanonicalRoadmap(c,{legacySources=null}={}){
 const errors=[];
 const ids=['K0','K1','K2','K3','K4','K5'];
 if(c?.schema!=='ikant-edu-canonical-roadmap/1'||c?.authority!=='SINGLE_LIVE_EXECUTION_PLAN')errors.push('CANONICAL_AUTHORITY_MISSING');
 if(!Array.isArray(c?.stages)||c.stages.length!==6)return [...errors,'STAGE_COUNT_DRIFT'];
 if(JSON.stringify(c.stages.map(x=>x.id))!==JSON.stringify(ids))errors.push('LINEAR_ORDER_DRIFT');
 const active=new Set(),covers=new Map(),validStatuses=['PASS_SCOPED','OPEN','BLOCKED_EXTERNAL','NOT_DEPLOYED','NOT_CONNECTED'];
 c.stages.forEach((s,i)=>{
  if(active.has(s.id))errors.push('DUPLICATE_STAGE:'+s.id);
  active.add(s.id);
  if(JSON.stringify(s.needs)!==JSON.stringify(i?[ids[i-1]]:[]))errors.push('NOT_LINEAR:'+s.id);
  if(!validStatuses.includes(s.status))errors.push('UNKNOWN_STATUS:'+s.id);
  for(const k of ['actor','scope','positive','negative','oracle','rollback']){
   if(k==='scope'){
    if(!['SOURCE + TARGET_RUNTIME','EXTERNAL + TARGET_RUNTIME','TARGET_RUNTIME + EXTERNAL','EXTERNAL'].includes(s[k]))errors.push('INVALID_SCOPE:'+s.id);
   }else if(typeof s[k]!=='string'||s[k].length<16)errors.push('MISSING_GATE:'+s.id+':'+k);
  }
  if(!Array.isArray(s.covers)||s.covers.length===0)errors.push('EMPTY_CROSSWALK:'+s.id);
  for(const ref of s.covers??[]){if(covers.has(ref))errors.push('DUPLICATE_CROSSWALK:'+ref);covers.set(ref,s.id);}
  if(i>0 && s.status==='PASS_SCOPED')errors.push('UNATTESTED_PASS:'+s.id);
 });
 const expectedCoverage=['M0','S-LOCAL','M1_ENGINEERING','M2_LOCAL','D0','M3_SBOM','M3_BUILD_PROVENANCE','D1_DOC_SYNC','M2_OAUTH_REAL','M2_PRM','M2_REVOCATION','M3_RENDER_STAGING','M3_RUNTIME_IDENTITY','M3_ROLLBACK','M2_GLOBAL','M4_REAL_CLIENT','M4_TWO_TURNS_RETRY','D2_FIRST_PRODUCT_VALUE','D3_DEV_GOVERNANCE','E00_COLD_START','W4_UX','W5_SAME_LLM'];
 for(const ref of expectedCoverage)if(!covers.has(ref))errors.push('MISSING_CROSSWALK:'+ref);
 if(covers.size!==expectedCoverage.length)errors.push('EXTRA_OR_DUPLICATE_CROSSWALK');
 if(covers.get('M2_GLOBAL')!=='K4'||covers.get('M3_RENDER_STAGING')!=='K3')errors.push('M2_GLOBAL_BEFORE_STAGING');
 if(covers.get('W5_SAME_LLM')!=='K5'||!c.stages[5].scientific_note?.includes('do NOT technically require Render'))errors.push('W5_FALSE_RENDER_DEPENDENCY');
 if(c.stages[0].status!=='PASS_SCOPED'||c.stages[1].status!=='OPEN'||c.stages[2].status!=='BLOCKED_EXTERNAL'||c.stages[3].status!=='NOT_DEPLOYED'||c.stages[4].status!=='NOT_CONNECTED'||c.stages[5].status!=='BLOCKED_EXTERNAL')errors.push('PREMATURE_STATUS_PROMOTION');
 const first=c.stages.find(s=>s.status!=='PASS_SCOPED');
 if(c.plan_semantics?.first_open!==first?.id||c.stop?.next!==first?.id||c.stop?.first_open_and!=='K1:R01_PUBLIC_RECEIPT'||c.stop?.independent_k1_and!=='K1:M3_BUILD_PROVENANCE')errors.push('FIRST_UNRESOLVED_DRIFT');
 if(!c.plan_semantics?.no_weighted_acceptance||c.plan_semantics?.deployment_authority!=='HUMAN_ONLY'||c.stop?.external_acceptance!=='BLOCKED_EXTERNAL'||c.stop?.release!=='NOT_AUTHORIZED')errors.push('FALSE_EXTERNAL_AUTHORITY');
 if(c.baseline?.main_head!=='42493b2aebabc6dea0a1fdcd1a50a93171675fd7'||c.baseline?.main_tree!=='e6b13fe1a0381a0f3150e46fcd00828329bce6d0')errors.push('UNPINNED_SOURCE');
 const ci=c.baseline?.postmerge_ci??[];
 if(ci.length!==2||ci.some(r=>r.result!=='SUCCESS'||r.head!==c.baseline.main_head)||!ci.some(r=>r.run_id===46167167538)||!ci.some(r=>r.run_id===46167167609))errors.push('SOURCE_CI_EVIDENCE_DRIFT');
 const legacy=['contracts/mcp-r10-release-gate.json','contracts/mcp-release-roadmap-r10.json','contracts/m1-linear-roadmap.json','contracts/m2-linear-roadmap.json'];
 if(JSON.stringify(c.archived_roadmaps)!==JSON.stringify(legacy))errors.push('LEGACY_SOURCE_SET_DRIFT');
 if(legacySources){
  for(const p of legacy){
   const item=legacySources[p];
   if(!item||item.roadmap_authority!=='HISTORICAL_SNAPSHOT'||item.superseded_by!=='contracts/canonical-roadmap.json')errors.push('COMPETING_ACTIVE_ROADMAP:'+p);
  }
 }
 return errors;
}

export function verifyCanonicalFiles(dir=root){
 const c=JSON.parse(readFileSync(resolve(dir,'contracts/canonical-roadmap.json'),'utf8'));
 const old=Object.fromEntries(c.archived_roadmaps.map(p=>[p,JSON.parse(readFileSync(resolve(dir,p),'utf8'))]));
 const problems=verifyCanonicalRoadmap(c,{legacySources:old});
 const expected=renderCanonicalRoadmap(c);
 const actual=readFileSync(resolve(dir,'docs/ROADMAP.md'),'utf8');
 if(actual!==expected)problems.push('GENERATED_DOC_DRIFT');
 for(const path of ['README.md','docs/INDEX.md']){
  const s=readFileSync(resolve(dir,path),'utf8');
  const roadmapAnchor=path==='docs/INDEX.md'?'(ROADMAP.md)':'docs/ROADMAP.md';
  if(!s.includes(roadmapAnchor)||!s.includes('contracts/canonical-roadmap.json'))problems.push('CANONICAL_LINK_MISSING:'+path);
 }
 return problems;
}
if(process.argv[1]===fileURLToPath(import.meta.url)){
 try{
  const errors=verifyCanonicalFiles(root);
  if(errors.length){console.error('ROADMAP_REFUTED '+errors.join(','));process.exitCode=1;}
  else console.log(JSON.stringify({schema:'ikant-edu-roadmap-check/1',canonical:'contracts/canonical-roadmap.json',six_stages:6,first_open:'K1',status:'PASS_SCOPED_SOURCE_ONLY',external:'BLOCKED_EXTERNAL'}));
 }catch(e){console.error('ROADMAP_REFUTED '+String(e?.message??e));process.exitCode=1;}
}
