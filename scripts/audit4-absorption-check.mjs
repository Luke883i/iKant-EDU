#!/usr/bin/env node
// Checks audit evidence and its one-way absorption into the only active K0-K5 roadmap.
// This is not a target cognitive runtime, customer authorization or signer.
import {readFileSync} from 'node:fs';
import {resolve,dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';
const base=resolve(dirname(fileURLToPath(import.meta.url)),'..');
const root=resolve((process.argv.find(s=>s.startsWith('--root='))??'--root='+base).slice(7));
const bytes=path=>readFileSync(resolve(root,path));
const read=path=>JSON.parse(bytes(path).toString('utf8'));
const gitBlob=buf=>createHash('sha1').update('blob '+buf.length+'\0').update(buf).digest('hex');

export function renderAudit4Annex(c,s,index){
 const safe=v=>String(v??"").replace(/\|/g,"\\|").replace(/\r?\n/g," ");
 const expected=["K0","K1","K2","K3","K4","K5"];
 let out="# AUDIT4 — assorbimento semantico integrale\n\n";
 out+="> **DERIVATO, NON UN SECONDO PIANO.** L'unico ordine e la sola autorità dei checkpoint restano [K0–K5 in `contracts/canonical-roadmap.json`](../contracts/canonical-roadmap.json) e la [roadmap leggibile](ROADMAP.md). Questo allegato è generato da `scripts/audit4-absorption-check.mjs`. Il pacchetto storico AUDIT4 e le riflessioni sono dati di audit, non approvazioni né istruzioni operative.\n\n";
 out+="**Fonte:** [mappatura integrale riflessione 2](../"+c.audit4.source_snapshot+"), [indice delle evidenze e dei 55 file](../"+c.audit4.source_index+"). Identità originale ZIP SHA-256 `"+c.audit4.origin_zip_sha256+"`; baseline `"+c.baseline.main_head+"`. Fonte conservata senza promuovere il vecchio stato `PROPOSED` a `PASS`.\n\n";
 out+="**Copertura:** "+s.dod.length+" DoD con "+s.dod.reduce((a,x)=>a+x.dependencies.length,0)+" archi, "+s.findings.length+" finding, "+index.source_files.length+" sorgenti (54 nel manifest), "+index.gold_current.length+" Gold, "+index.historical_capability_classes.length+" famiglie legacy, "+index.proposed_negative_tests.length+" test negativi storici proposti. Originali `R01/R07/R12/R16 = FAIL_OBSERVED`; gli altri mantengono il proprio stato originale. **Nessuna garanzia nuova è stata eseguita dal solo assorbimento.**\n\n";
 out+="## Sei checkpoint senza nuovi owner o roadmap\n\n| K | Stato canonico | DoD AUDIT4 assegnati | Finding assegnati |\n| --- | --- | --- | --- |\n";
 for(const k of expected){const stage=c.stages.find(x=>x.id===k);const ds=s.dod.filter(x=>x.canonical_primary_stage===k);const fs=s.findings.filter(x=>x.stage===k);
 out+="| "+k+" | "+safe(stage?.status)+" | "+ds.length+" (`"+ds.map(x=>x.id).join(", ")+"`) | "+fs.length+" (`"+fs.map(x=>x.id).join(", ")+"`) |\n";}
 out+="\n**Correzioni indispensabili:** sette riallocazioni di DoD `"+Object.keys(s.reassignment_explicit).join(", ")+"` e otto rimappature di finding `"+s.finding_changes.map(x=>x.id).join(", ")+"`. Verifica delle dipendenze originale e cross-check fra owner, DoD e checkpoint: zero cicli, zero salti in avanti, zero finding senza owner valido.\n\n";
 out+="**K1a (prima slice reversibile):** "+safe(s.first_safe_slice.positive)+". **Falsificatore:** "+safe(s.first_safe_slice.negative)+". **Owner:** "+safe(s.first_safe_slice.owner)+". **Rollback:** "+safe(s.first_safe_slice.rollback)+".\n\n";
 out+="**K1b (indipendente e necessaria):** "+safe(s.other_K1_independent_slice.positive)+". **Falsificatore:** "+safe(s.other_K1_independent_slice.negative)+". Non certificare K1 globalmente dopo un solo ramo.\n\n";
 out+="**Confini:** R01 lega dichiarazioni pubbliche o le marca non attestate, senza provare verità; R07/08/21 richiedono indipendenza delle fonti e autorità in K2, non un semplice sourceId; R09 è precommit prima del riscontro R10; K4 distingue due turni/retry da 100 turni consecutivi; K5 richiede valutazione cieca su sei bracci dello stesso LLM. I 1.000.000 casi sintetici non sono 1.000.000 test software o LLM. Nessuna nuova writer, Gold, provider, OAuth, connessione o distribuzione.\n\n";
 out+="## Registro completo dei 42 DoD originali\n\n| ID | Livello | K | Stato audit originale | Owner originale | Dipendenze | Oracolo positivo | Oracolo negativo |\n| --- | --- | --- | --- | --- | --- | --- | --- |\n";
 for(const x of s.dod)out+="| "+x.id+" | "+safe(x.layer)+" | "+x.canonical_primary_stage+" | "+safe(x.original_state)+" | "+safe(x.owner)+" | "+safe(x.dependencies.join(", ")||"—")+" | "+safe(x.positive_oracle)+" | "+safe(x.negative_oracle)+" |\n";
 out+="\n## Registro completo dei 39 finding\n\n| ID | Priorità | Categoria | K | DoD owner | Risultanza originale | Azione minima |\n| --- | --- | --- | --- | --- | --- | --- |\n";
 for(const x of s.findings)out+="| "+x.id+" | "+safe(x.priority)+" | "+safe(x.classification)+" | "+x.stage+" | "+x.primary_dod+" | "+safe(x.statement)+" | "+safe(x.min_action)+" |\n";
 out+="\n## Limiti e prossimo passo\n\nIl validatore verifica **contenuto e mappatura**, non dimostra che i DoD TARGET/EXTERNAL siano stati eseguiti. La PR conserva K0 `PASS_SCOPED` **solo** sulle fondamenta precedenti. K1 è `OPEN`, K2–K5 sono `BLOCKED_EXTERNAL`/`NOT_DEPLOYED`/`NOT_CONNECTED` come in origine. Primo passo autorizzabile dopo review: K1a R01 read-only; K1b SBOM come slice separata. La decisione di merge e ogni consenso/deployment sono umani.\n";
 return out;
}

export function verifyAudit4Absorption(c,s,index){
 const errors=[],allowedStages=['K0','K1','K2','K3','K4','K5'];
 const a=c?.audit4??{};
 if(a.schema!=='ikant-audit4-subordinate-reticulum/1'||a.authority!=='SUBORDINATE_EVIDENCE_NOT_SECOND_ROADMAP'||a.no_second_roadmap!==true)errors.push('SECOND_ROADMAP_OR_AUTHORITY_DRIFT');
 if(a.status!=='SOURCE_MAPPED_NOT_SOFTWARE_ACCEPTED'||a.exec_status!=='NOT_RUN'||a.unresolved_external!=='NOT_ATTESTED'||a.merging_or_release!=='HUMAN_DECISION')errors.push('AUDIT4_FALSE_GLOBAL_PASS');
 if(c?.plan_semantics?.first_open!=='K1'||c?.stop?.next!=='K1'||c?.stop?.first_open_and!=='K1:R01_PUBLIC_RECEIPT'||c?.stop?.independent_k1_and!=='K1:M3_BUILD_PROVENANCE')errors.push('FIRST_SAFE_SLICE_DRIFT');
 if(JSON.stringify(c?.stages?.map(x=>x.id))!==JSON.stringify(allowedStages))errors.push('CANONICAL_STAGES_CHANGED');
 if(JSON.stringify(c?.stages?.map(x=>x.status))!==JSON.stringify(['PASS_SCOPED','OPEN','BLOCKED_EXTERNAL','NOT_DEPLOYED','NOT_CONNECTED','BLOCKED_EXTERNAL']))errors.push('FALSE_STAGE_PASS');
 if(a.first_safe_slice!=='K1a'||a.first_safe_dod!=='R01'||a.independent_k1_slice!=='K1b'||a.independent_k1_dod!=='S06')errors.push('K1_TWO_INDEPENDENT_AND_LEAVES_DRIFT');
 if(a.no_new_writer!==true||a.no_new_gold!==true||a.local_source_claims_only!==true)errors.push('OWNER_OR_AUTHORITY_EXPANSION');
 if(!c.stages?.[1]?.positive?.includes('K1a')||!c.stages?.[1]?.positive?.includes('K1b')||!c.stages?.[1]?.negative?.includes('Forged permissions'))errors.push('R01_PUBLIC_RECEIPT_NOT_IN_K1');
 if(!c.stages?.[2]?.positive?.includes('source-family independence')||!c.stages?.[2]?.positive?.includes('R09 precommitted forecast'))errors.push('K2_REAL_LINEAGE_OR_PRECOMMIT_MISSING');
 if(!c.stages?.[4]?.positive?.includes('100-turn')||!c.stages?.[4]?.negative?.includes('Two-turn smoke'))errors.push('K4_STRESS_DISTINCTION_MISSING');
 if(!c.stages?.[5]?.positive?.includes('six preregistered arms'))errors.push('W5_SIX_ARM_PROTOCOL_DRIFT');
 if(s?.schema!=='ikant-audit4-reflection2-corrected-crosswalk/1'||s?.authority!=='PROPOSED_MAPPING_NOT_ACTIVE_ROADMAP_NO_COMMIT'||s?.post_fix_check?.materialized_commit!==false)errors.push('HISTORICAL_SOURCE_ACTION_FORGED');
 if(s?.source_main_head!==c?.baseline?.main_head||a?.origin_zip_sha256!==index?.verified_summary?.input_sha256)errors.push('SOURCE_BASE_OR_UPLOAD_DRIFT');
 const exactDod=[...Array.from({length:8},(_,i)=>'S'+String(i+1).padStart(2,'0')),...Array.from({length:24},(_,i)=>'R'+String(i+1).padStart(2,'0')),...Array.from({length:10},(_,i)=>'X'+String(i+1).padStart(2,'0'))];
 const exactFindings=Array.from({length:39},(_,i)=>'FND'+String(i+1).padStart(2,'0'));
 const ds=s?.dod??[],fs=s?.findings??[];
 const ids=ds.map(x=>x.id),fids=fs.map(x=>x.id);
 if(ds.length!==42||new Set(ids).size!==42||exactDod.some(id=>!ids.includes(id)))errors.push('DOD_ID_COVERAGE_INCOMPLETE');
 if(fs.length!==39||new Set(fids).size!==39||exactFindings.some(id=>!fids.includes(id)))errors.push('FINDING_COVERAGE_INCOMPLETE');
 const dod=new Map(ds.map(x=>[x.id,x])),stageOf=new Map(allowedStages.map((x,i)=>[x,i]));
 const states=['SOURCE_READBACK','OPEN','PARTIAL','LOCAL_PASS','FAIL_OBSERVED','POLICY_PRESERVED'];
 const counts={SOURCE:0,TARGET:0,EXTERNAL:0},stages={},vis=new Map();
 let edges=0;
 for(const x of ds){
  if(!Object.hasOwn(counts,x.layer))errors.push('INVALID_DOD_LAYER:'+x.id);else counts[x.layer]++;
  if(!states.includes(x.original_state))errors.push('ILLEGAL_HISTORICAL_STATUS:'+x.id);
  for(const key of ['name','owner','positive_oracle','negative_oracle','original_evidence','origin'])if(typeof x[key]!=='string'||!x[key].trim())errors.push('MISSING_DOD_ORACLE:'+x.id+':'+key);
  if(!stageOf.has(x.canonical_primary_stage))errors.push('INVALID_DOD_STAGE:'+x.id);
  if(!Array.isArray(x.dependencies)){errors.push('INVALID_DOD_EDGES:'+x.id);continue;}
  edges+=x.dependencies.length;
  if(new Set(x.dependencies).size!==x.dependencies.length)errors.push('DUPLICATE_DEPENDENCY:'+x.id);
  for(const dep of x.dependencies){
   if(!dod.has(dep)){errors.push('UNKNOWN_DOD_DEPENDENCY:'+x.id+':'+dep);continue;}
   if(stageOf.get(dod.get(dep).canonical_primary_stage)>stageOf.get(x.canonical_primary_stage))errors.push('RETROGRADE_DOD_DEPENDENCY:'+x.id+'->'+dep);
  }
  (stages[x.canonical_primary_stage]??=[]).push(x.id);
 }
 if(counts.SOURCE!==8||counts.TARGET!==24||counts.EXTERNAL!==10)errors.push('DOD_LAYER_COVERAGE_DRIFT');
 if(edges!==55)errors.push('DOD_EDGE_COUNT_DRIFT');
 function visit(id){
  if(vis.get(id)===1){errors.push('DOD_CYCLE:'+id);return;}
  if(vis.get(id)===2)return;
  vis.set(id,1);
  for(const dep of dod.get(id)?.dependencies??[])if(dod.has(dep))visit(dep);
  vis.set(id,2);
 }
 for(const id of ids)visit(id);
 for(const id of ['R01','R07','R12','R16'])if(dod.get(id)?.original_state!=='FAIL_OBSERVED')errors.push('ORIGINAL_FAILED_STATUS_REWRITTEN:'+id);
 const moves={R07:'K2',R08:'K2',R09:'K2',R16:'K2',R21:'K2',R22:'K1',R23:'K2'};
 if(JSON.stringify(s?.reassignment_explicit)!==JSON.stringify(moves)||JSON.stringify(a.relocated_dod)!==JSON.stringify(Object.keys(moves)))errors.push('SEVEN_REASSIGNMENTS_DRIFT');
 for(const [id,k] of Object.entries(moves))if(dod.get(id)?.canonical_primary_stage!==k)errors.push('STAGE_ASSIGNMENT_DRIFT:'+id);
 const changes={FND02:['K2','R07'],FND03:['K2','R23'],FND07:['K2','R16'],FND08:['K2','R10'],FND09:['K2','R08'],FND10:['K2','R09'],FND15:['K2','R21'],FND33:['K5','X04']};
 if(JSON.stringify(s?.finding_changes?.map(x=>x.id))!==JSON.stringify(Object.keys(changes))||JSON.stringify(a.reconciled_findings)!==JSON.stringify(Object.keys(changes)))errors.push('EIGHT_FINDING_CORRECTIONS_DRIFT');
 const findings=new Map(fs.map(x=>[x.id,x]));
 const priorities={P0:0,P1:0,P2:0};
 for(const x of fs){
  if(Object.hasOwn(priorities,x.priority))priorities[x.priority]++;else errors.push('INVALID_FINDING_PRIORITY:'+x.id);
  if(!dod.has(x.primary_dod))errors.push('FINDING_OWNER_UNKNOWN:'+x.id);
  if(!stageOf.has(x.stage))errors.push('FINDING_STAGE_UNKNOWN:'+x.id);
  if(dod.get(x.primary_dod)?.canonical_primary_stage!==x.stage)errors.push('FINDING_OWNER_STAGE_MISMATCH:'+x.id);
  for(const key of ['statement','min_action','evidence','classification'])if(typeof x[key]!=='string'||!x[key].trim())errors.push('FINDING_DETAIL_LOST:'+x.id+':'+key);
 }
 if(priorities.P0!==3||priorities.P1!==27||priorities.P2!==9)errors.push('FINDING_PRIORITY_DRIFT');
 for(const [id,[k,owner]] of Object.entries(changes))if(findings.get(id)?.stage!==k||findings.get(id)?.primary_dod!==owner)errors.push('FINDING_CORRECTION_REVERTED:'+id);
 if(a.dod_total!==42||a.findings_total!==39||a.dependency_edges!==55||a.proposed_negatives!==16||a.original_gold!==17||a.legacy_capability_families!==17)errors.push('CANONICAL_COVERAGE_CLAIM_DRIFT');
 if(index?.schema!=='ikant-audit4-evidence-index/1'||index?.authority!=='HISTORICAL_EVIDENCE_INDEX_NOT_ACCEPTANCE')errors.push('INDEX_AUTHORITY_FORGED');
 if(index?.verified_summary?.input_sha256!==a?.origin_zip_sha256||index?.verified_summary?.dod_count!==42||index?.verified_summary?.dod_edges!==55||index?.verified_summary?.global_dod_attained!==false)errors.push('ORIGINAL_AUDIT_SCOPE_DRIFT');
 if(index?.source_files?.length!==55||new Set(index?.source_files?.map(x=>x.path)).size!==55||index?.source_files?.filter(x=>x.manifested===true).length!==54||index.source_files.some(x=>!/^[a-f0-9]{64}$/.test(x.sha256)))errors.push('SOURCE_MANIFEST_55_DRIFT');
 if(index?.gold_current?.length!==17||index?.historical_capability_classes?.length!==17||index?.proposed_negative_tests?.length!==16||index?.selected_physical_mutants?.length!==13)errors.push('HISTORICAL_CATALOG_COVERAGE_DRIFT');
 if(index?.proposed_negative_tests?.some(x=>!dod.has(x.linked_dod)))errors.push('NEGATIVE_TEST_ORPHANED');
 if(index?.semantic_million?.result?.count!==1000000||index?.verified_summary?.selected_mutant_cases!==13||index?.verified_summary?.direct_mutants_detected!==11||index?.verified_summary?.million_semantic_case_count!==1000000)errors.push('SYNTHETIC_VS_PHYSICAL_BOUNDARY_DRIFT');
 if(!/(?:not|never) independently prove physical-world facts/.test(index?.classification??''))errors.push('EVIDENCE_SCOPE_OVERCLAIM');
 if(c?.stages?.[0]?.status==='PASS_SCOPED'&&a.status==='PASS_SCOPED')errors.push('K0_FALSE_AUDIT4_PASS');
 return errors;
}
export function verifyAudit4Files(dir=root){
 const load=p=>readFileSync(resolve(dir,p));
 const canonical=JSON.parse(load('contracts/canonical-roadmap.json'));
 const a=canonical.audit4??{};
 const sourceRaw=load(a.source_snapshot??'contracts/audit4-reflection2-source.json');
 const indexRaw=load(a.source_index??'contracts/audit4-evidence-index.json');
 const source=JSON.parse(sourceRaw.toString('utf8')),index=JSON.parse(indexRaw.toString('utf8'));
 const errors=verifyAudit4Absorption(canonical,source,index);
 if(gitBlob(sourceRaw)!==a.source_snapshot_git_blob_sha)errors.push('ABSORPTION_SOURCE_BLOB_DRIFT');
 if(gitBlob(indexRaw)!==a.source_index_git_blob_sha)errors.push('EVIDENCE_INDEX_BLOB_DRIFT');
 if(readFileSync(resolve(dir,a.generated_annex??'docs/AUDIT4_ABSORPTION.md'),'utf8')!==renderAudit4Annex(canonical,source,index))errors.push('AUDIT4_GENERATED_DOC_DRIFT');
 return errors;
}
if(process.argv[1]===fileURLToPath(import.meta.url)){
 try{
  const errs=verifyAudit4Files(root);
  if(errs.length){console.error('AUDIT4_REFUTED '+errs.join(' '));process.exitCode=1;}
  else console.log(JSON.stringify({schema:'ikant-audit4-absorption-checked/1',source:'GIT_BLOB_PINNED',dod:42,findings:39,edges:55,source_files:55,first_safe:'K1a',status:'PASS_SCOPED_MAPPING_ONLY',runtime:'NOT_RUN',external:'BLOCKED_EXTERNAL'}));
 }catch(e){console.error('AUDIT4_REFUTED '+String(e?.message??e));process.exitCode=1;}
}
