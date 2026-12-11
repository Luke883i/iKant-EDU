import {readFileSync,writeFileSync} from 'node:fs';
import {validateAlignment,renderAlignment,liveNext,operationalNext} from './roadmap-alignment.mjs';
import {resolve,dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
import {verifyContinuationContract,replayContinuation,renderContinuationPolicy,verifyLocalWorkPolicy,replayLocalWork,renderLocalWorkPolicy} from './roadmap-continuation.mjs';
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

export function renderCognitiveRefactor(r){
 const safe=x=>String(x??'').replace(/\|/g,'\\|').replace(/\r?\n/g,' ');
 let out="\n## CORA · DoD finale e reticolo cognitivo retrogrado (ipotesi)\n\n";
 out+="> **PROPOSTA SUBORDINATA.** Non è una seconda roadmap né una modifica agli stati K0–K5. Questo blocco è generato dal solo contratto canonico, non approvazione o software eseguito.\n\n";
 out+="**DoD astratto finale:** "+r.abstract_dod+"\n\n**DoD ingegneristico globale (AND):** "+r.global_engineering_dod+"\n\n";
 out+="**Minimalità:** "+r.minimality.claim+"; "+r.minimality.enumerated_subsets+" alternative finite, "+r.minimality.feasible_subsets+" ammissibili; costo soggettivo "+r.minimality.subjective_cost_units+". Nessuna ottimalità universale certificata.\n\n";
 out+="**Sequenza operativa minima:** "+r.sequence.map(s=>s.id).join(" → ")+". **Prima foglia aperta:** "+r.current_first_open+" (review esterna); **prossima slice ingegneristica proposta:** "+r.next_engineering_slice+".\n\n";
 out+="| Slice | Checkpoint | Stato del DoD proposto | Evidenza positiva necessaria | Falsificatore |\n| --- | --- | --- | --- | --- |\n";
 out+=r.sequence.map(s=>"| "+s.id+" · "+safe(s.title)+" | "+s.stage+" | "+s.status+" | "+safe(s.positive)+" | "+safe(s.negative)+" |").join("\n")+"\n\n";
 out+="### Contratti locali AND, retroderivati dall'uscita finale\n\n";
 for(const s of r.sequence){
  out+="**"+s.id+" — dipende da:** "+(s.requires.join(", ")||"baseline K0")+"; **owner:** "+s.owner+"; **DoD AUDIT4 owner:** "+(s.audit4_owner_ids.join(", ")||"nessuno (prototipo anticipato)")+"; **prototipi K5 non promossi:** "+(s.early_prototype_for.join(", ")||"—")+".\n\n";
  for(const g of s.gates)out+="- "+g.layer+" / "+g.id+": "+g.positive_oracle+" **Negativo:** "+g.negative_oracle+" ["+g.status+"]\n";
  out+="\n**Rollback:** "+s.rollback+"\n\n";
 }
 out+="**Stop:** "+r.early_study_rule+" "+r.sequencing_rule+" Nessun lavoro remoto, firma umana, OAuth, merge, deployment o connessione ChatGPT è autorizzato da questo piano.\n";
 return out;
}

export function verifyCognitiveRefactor(r,c){
 const errors=[];
 if(!r||r.schema!=='ikant-cora-cognitive-roadmap/1'||r.authority!=='SUBORDINATE_TO_CANONICAL_K0_K5')return ['REFACTOR_ABSENT_OR_SECOND_ROADMAP'];
 if(r.status!=='PROPOSED_NOT_RUN'||r.global_acceptance!=='AND_NOT_WEIGHTED')errors.push('REFACTOR_PREMATURE_PASS');
 const ids=['K1.REVIEW','K2.LINEAGE','K2.PRECOMMIT','K2.DELTA','K2.CONSUMER','K3.STAGING','K4.CHATGPT','K5.VALUE'];
 const stages=['K1','K2','K2','K2','K2','K3','K4','K5'];
 if(!Array.isArray(r.sequence)){errors.push('REFACTOR_SEQUENCE_DRIFT');return errors;}
 const got=r.sequence.map(s=>s.id);
 if(!got.includes('K2.CONSUMER'))errors.push('COGNITIVE_CONSUMER_MISSING');
 if(JSON.stringify(got)!==JSON.stringify(ids))errors.push('REFACTOR_ORDER_DRIFT');
 if(JSON.stringify(r.global_leaf_ids)!==JSON.stringify(r.sequence.flatMap(s=>s.gates?.map(g=>g.id)??[])))errors.push('REFACTOR_GLOBAL_LEAF_DRIFT');
 if(r.current_first_open!=='K1.REVIEW'||r.next_engineering_slice!=='K2.LINEAGE'||c?.stop?.next!=='K1')errors.push('REFACTOR_FIRST_OPEN_DRIFT');
 if(r.final_node!=='K5.VALUE'||!r.abstract_dod?.includes('same LLM')&&!r.abstract_dod?.includes('same-LLM')&&!r.abstract_dod?.includes('very same LLM'))errors.push('REFACTOR_FINAL_DOD_DRIFT');
 if(typeof r.abstract_dod!=='string'||r.abstract_dod.length<100||typeof r.global_engineering_dod!=='string'||r.global_engineering_dod.length<100)errors.push('REFACTOR_GLOBAL_DOD_MISSING');
 if(r.minimality?.claim!=='CONDITIONAL_FINITE_MINIMUM_NOT_UNIVERSAL_OPTIMUM'||r.minimality?.enumerated_subsets!==16384||r.minimality?.feasible_subsets!==8||r.minimality?.subjective_cost_units!==21||r.minimality?.avoid?.includes('SECOND_WRITER')!==true||r.minimality?.reuse?.includes('R5_CONSUMER')!==true)errors.push('REFACTOR_MINIMALITY_OVERCLAIM');
 if(!r.invariants?.single_writer||r.invariants?.new_gold!==false||r.invariants?.new_provider!==false||r.invariants?.deploy_without_human!==false||r.invariants?.consciousness_claim!==false||r.invariants?.local_hash_is_external_truth!==false)errors.push('REFACTOR_OWNER_DRIFT');
 if(!r.invariants?.cognitive_benefit_requires_independent_same_llm||!r.invariants?.source_and_runtime_executed_not_from_documents)errors.push('REFACTOR_SELF_REVIEW');
 const ownerIDs=[
 ['S04','S05','S06','R01','R06','R22'],
 ['R07','R08','R21','X08'],
 ['R09','R10','R16','R23'],
 [],[],['R24'],['X07'],
 ['R11','R12','R13','R14','R15','R19','X01','X02','X03','X04','X05','X06','X09']
 ];
 for(let i=0;i<r.sequence.length;i++){
  const s=r.sequence[i];
  if(!s||s.stage!==stages[i]||JSON.stringify(s.requires)!==JSON.stringify(i?[ids[i-1]]:[]))errors.push('REFACTOR_CHAIN_BROKEN:'+String(s?.id));
  if(s.status!==(i===0?'BLOCKED_EXTERNAL':'NOT_RUN'))errors.push('REFACTOR_PREMATURE_PASS:'+String(s.id));
  if(JSON.stringify(s.audit4_owner_ids)!==JSON.stringify(ownerIDs[i])||JSON.stringify(s.early_prototype_for)!==JSON.stringify(i===3?['R11']:i===4?['R12','R13']:[]))errors.push('REFACTOR_AUDIT_OWNER_DRIFT:'+String(s.id));
  for(const k of ['owner','positive','negative','rollback'])if(typeof s[k]!=='string'||s[k].length<35)errors.push('REFACTOR_ORACLE_MISSING:'+String(s.id)+':'+k);
  if(JSON.stringify(s.gates?.map(g=>g.layer))!==JSON.stringify(['SOURCE','TARGET_RUNTIME','EXTERNAL']))errors.push('REFACTOR_GATE_LAYER_DRIFT:'+String(s.id));
  for(const g of s.gates??[]){
   if(!g.id||g.id!==s.id+':'+({SOURCE:'S',TARGET_RUNTIME:'T',EXTERNAL:'E'}[g.layer]??'?')||typeof g.owner!=='string'||g.owner.length<8||typeof g.positive_oracle!=='string'||g.positive_oracle.length<35||typeof g.negative_oracle!=='string'||g.negative_oracle.length<35)errors.push('REFACTOR_ORACLE_MISSING:'+String(s.id)+':'+String(g.id));
   if(g.status!==(g.layer==='EXTERNAL'?'BLOCKED_EXTERNAL':'NOT_RUN'))errors.push('REFACTOR_EXTERNAL_TRUST_FORGED:'+String(g.id));
  }
 }
 if(!r.early_study_rule?.includes('remain K5')||!r.sequencing_rule?.includes('mock-only')||!r.scope?.includes('NO_RUNTIME_CHANGE'))errors.push('REFACTOR_EARLY_RESEARCH_PROMOTION');
 if(c.stages?.[1]?.status!=='OPEN'||c.stages?.[2]?.status!=='BLOCKED_EXTERNAL'||c.stages?.[3]?.status!=='NOT_DEPLOYED'||c.stages?.[4]?.status!=='NOT_CONNECTED'||c.stages?.[5]?.status!=='BLOCKED_EXTERNAL')errors.push('REFACTOR_FALSE_STAGE_PASS');
 return errors;
}

/** Historical K0-K5 global AND states remain immutable. Later local K2 work
 * is a subordinate evidence overlay INSIDE the one canonical roadmap. */
export function verifyLocalDeliveryOverlay(c){
 const p=c?.local_delivery,problems=[];
 const expected=['K2.1','K2.2','K2.3','K2.4'];
 if(p?.schema!=='ikant-local-k2-delivery/1'||
   p?.authority!=='SUBORDINATE_PROGRESS_IN_CANONICAL_ROADMAP_NOT_GLOBAL_ACCEPTANCE'||
   p?.parent_main_head!=='2f51de3b1915d6e1e6d3f42204162a91bd9cffa7')
  problems.push('K2_LOCAL_DELIVERY_SOURCE_DRIFT');
 if(JSON.stringify(p?.completed_locally?.map(x=>x.id))!==JSON.stringify(expected)||
   p?.completed_locally?.some(x=>x.status!=='PARENT_PASS_SCOPED'||
    x.owner!=='src/core.mjs'||!x.oracle?.startsWith('test/k2-')))
  problems.push('K2_LOCAL_IMPLEMENTATION_DRIFT');
 if(p?.current_candidate?.id!=='K2.HANDOFF'||
   p.current_candidate.status!=='MERGED_PASS_SCOPED'||
   p.current_candidate.merge_pr!==37||
   p.current_candidate.merge_commit!=='0ebdf8ab4a1e25faeb9e5907bfc28ac0c506b7f0'||
   p.current_candidate.merge_tree!=='c03e5313177e35fc9566b5f57e1ba355fd7cb54f'||
   p.current_candidate.source_oracle!=='test/k2-session-handoff.test.mjs'||
   p.current_candidate.zip_oracle!=='test/session-handoff.test.mjs'||
   p.current_candidate.contract!=='contracts/k2-handoff-closure-dod.json')
  problems.push('K2_LOCAL_HANDOFF_FALSE_COMPLETION');
 if(JSON.stringify(p?.next_local_order)!==JSON.stringify(['K3','K4','K5'])||
   p?.external_gates?.native_chatgpt_dispatch!=='BLOCKED_EXTERNAL'||
   p?.external_gates?.actual_github_artifact!=='NOT_ATTESTED'||
   p?.external_gates?.third_party_acceptance!=='BLOCKED_EXTERNAL'||
   p?.global_k2_identity!=='BLOCKED_EXTERNAL'||
   p?.global_and_not_averaged!==true||p?.no_second_roadmap!==true)
  problems.push('K2_LOCAL_EXTERNAL_AUTHORITY_PROMOTION');
 return problems;
}
function renderLocalDeliveryOverlay(p){
 const rows=p.completed_locally.map(x=>`| ${x.id} | ${x.status} | \`${x.oracle}\` |`).join('\n');
 return `\n## Avanzamento locale K2 (subordinato, non seconda roadmap)\n\nQuesta sezione aggiorna la realizzazione K2 del software senza cambiare la baseline storica PR28 o promuovere K2 globale, OAuth, Render o ChatGPT a PASS. Sorgente di confronto: \`main@${p.parent_main_head}\`. Le prove locali devono essere rieseguite sul commit candidato e dopo merge.\n\n| Slice | Stato parent | Oracolo |\n| --- | --- | --- |\n${rows}\n\n**Micro-slice corrente:** \`${p.current_candidate.id}\` — \`${p.current_candidate.status}\` (sorgente \`${p.current_candidate.source_oracle}\`, archivio \`${p.current_candidate.zip_oracle}\`).\n\n**Dopo la qualificazione locale:** ${p.next_local_order.join(' → ')}. **Gates esterni:** ChatGPT nativo ${p.external_gates.native_chatgpt_dispatch}, artefatto remoto ${p.external_gates.actual_github_artifact}, revisione terza ${p.external_gates.third_party_acceptance}. K2 identita globale: ${p.global_k2_identity}. Gli AND non si mediano.\n`;
}

export function verifyK3PreflightOverlay(c){
 const p=c?.k3_preflight,errors=[];
 if(p?.schema!=='ikant-k3-local-staging-preflight/1'||
  p?.authority!=='SUBORDINATE_TO_SINGLE_CANONICAL_ROADMAP'||
  p?.merge_parent_head!=='0ebdf8ab4a1e25faeb9e5907bfc28ac0c506b7f0'||
  p?.merge_parent_tree!=='c03e5313177e35fc9566b5f57e1ba355fd7cb54f')
  errors.push('K3_LOCAL_SOURCE_PIN_DRIFT');
 if(p?.slice!=='K3.PREFLIGHT'||p?.status!=='MERGED_PASS_SCOPED'||
  p?.merge_pr!==38||p?.merge_commit!=='b4b87d4e87689ca02db13aa73c847cd2f89089bc'||
  p?.merge_tree!=='16b44d8a21fc55e560c6a1d6802d67ac9f2806b6'||
  p?.scope!=='SOURCE_AND_LOOPBACK_RUNTIME_ONLY'||
  p?.contract!=='contracts/k3-staging-preflight-dod.json')
  errors.push('K3_LOCAL_SCOPE_DRIFT');
 if(p?.source_oracle!=='node scripts/k3-contract-check.mjs'||
  p?.runtime_oracle!=='node scripts/k3-staging-preflight.mjs'||
  p?.negative_oracle!=='node scripts/k3-preflight-mutants.mjs')
  errors.push('K3_LOCAL_ORACLE_MISSING');
 if(p?.next_after_scoped_preflight!=='K3_HARDEN_LOCAL_AND_EXTERNAL_STAGING_OWNER'||
  p?.global_k3!=='NOT_DEPLOYED'||p?.external_identity!=='BLOCKED_EXTERNAL'||
  p?.native_chatgpt!=='NOT_CONNECTED'||p?.human_release_authority!=='NOT_GRANTED')
  errors.push('K3_EXTERNAL_FALSE_PASS');
 return errors;
}
function renderK3PreflightOverlay(p){
 return `\n## K3.PREFLIGHT — staging locale, non deployment\n\n`+
 `**BASE merged:** \`${p.merge_parent_head}\` (tree \`${p.merge_parent_tree}\`). `+
 `**Slice:** \`${p.slice}\`, \`${p.status}\`; unico owner MCP M2 su loopback. `+
 `Il DoD è [contratto K3](../${p.contract}) e resta subordinato a questa roadmap.\n\n`+
 `**Prove native:** \`${p.source_oracle}\` · \`${p.runtime_oracle}\` · \`${p.negative_oracle}\`. `+
 `Readiness minima opt-in, sola funzione ikant_turn, due identità sintetiche, replay e ripristino locale della configurazione; `+
 `il test non verifica una reale immagine Render.\n\n`+
 `**Fermate obbligatorie:** K3 globale \`${p.global_k3}\`, identità reale \`${p.external_identity}\`, `+
 `ChatGPT \`${p.native_chatgpt}\`, autorizzazione rilascio \`${p.human_release_authority}\`. `+
 `Prossimo attore: \`${p.next_after_scoped_preflight}\`. Nessun render.yaml o merge automatico.\n`;
}

export function verifyK3HardeningOverlay(c){
 const p=c?.k3_hardening,errors=[];
 if(p?.schema!=='ikant-k3-local-hardening/1'||p?.authority!=='SUBORDINATE_TO_SINGLE_CANONICAL_ROADMAP'||
    p?.base_main!=='b4b87d4e87689ca02db13aa73c847cd2f89089bc'||
    p?.base_tree!=='16b44d8a21fc55e560c6a1d6802d67ac9f2806b6')errors.push('K3_HARDEN_PIN_DRIFT');
 if(p?.slice!=='K3.HARDEN'||p?.status!=='MERGED_PASS_SCOPED'||
    p?.merge_pr!==39||p?.merge_commit!=='0a86f6ba4791450d3fc7c00f7e1d164cbd8671a8'||
    p?.merge_tree!=='0c2633c38fc9acafd655f503c8fbb9c5142130f8'||
    p?.contract!=='contracts/k3-staging-hardening-dod.json'||
    p?.source_oracle!=='node scripts/k3-hardening-check.mjs'||
    p?.runtime_oracle!=='node --test test/k3-staging-hardening.test.mjs'||
    p?.negative_oracle!=='node scripts/k3-hardening-mutants.mjs')errors.push('K3_HARDEN_ORACLE_DRIFT');
 const ci=p?.postmerge_ci,expected=[
  ['k1-signed-source-release',46258057882,'SUCCESS'],
  ['session-chat-offline-handoff',46258057909,'SUCCESS'],
  ['local-runtime',46258057893,'SUCCESS']
 ];
 if(ci?.source_head!==p?.merge_commit||ci?.source_tree!==p?.merge_tree||
    JSON.stringify(ci?.runs?.map(x=>[x.workflow,x.run_id,x.result]))!==JSON.stringify(expected)||
    ci?.runs?.some(x=>x.head_sha!==ci.source_head)||
    ci?.runtime_witness!=='PASS_SCOPED_GITHUB_CI'||ci?.all_green_postmerge!==true||
    ci?.source_kind!=='GITHUB_WORKFLOW_RUN_READBACK_NOT_EXTERNAL_ACCEPTANCE')
  errors.push('K3_HARDEN_POSTMERGE_CI_DRIFT');
 if(p?.next_local_slice!=='K3.RELEASE_CANDIDATE')errors.push('K3_NEXT_SLICE_DRIFT');
 if(p?.k3_global!=='NOT_DEPLOYED'||p?.real_oauth!=='BLOCKED_EXTERNAL'||
    p?.render!=='NOT_DEPLOYED'||p?.restart_idempotency!=='NOT_ATTESTED'||
    p?.human_release!=='NOT_GRANTED'||p?.no_second_roadmap!==true)errors.push('K3_HARDEN_FALSE_EXTERNAL_PASS');
 return errors;
}
function renderK3HardeningOverlay(p){
 return `\n## K3.HARDEN — readiness verificabile e confini di riavvio\n\n`+
 `**BASE post-merge:** \`${p.base_main}\` (tree \`${p.base_tree}\`). `+
 `**Slice:** \`${p.slice}\`, \`${p.status}\` sotto la roadmap canonica. `+
 `Contratto: [K3.HARDEN](../${p.contract}).\n\n`+
 `**PR39 merged:** \`${p.merge_commit}\` (tree \`${p.merge_tree}\`). `+
 `**CI post-merge (snapshot):** ${p.postmerge_ci.runs.map(r=>r.workflow+' #'+r.run_id+' = '+r.result).join('; ')}. `+
 `Runtime post-merge \`${p.postmerge_ci.runtime_witness}\`, nessuna accettazione globale implicita.\n\n`+
 `**Prossima slice locale:** \`${p.next_local_slice}\` — preparazione release candidate senza pubblicazione.\n\n`+
 `**Oracoli:** \`${p.source_oracle}\` · \`${p.runtime_oracle}\` · \`${p.negative_oracle}\`. `+
 `Readiness 503 su dipendenza/capacità non disponibile; un riavvio con StateVault effimero `+
 `non dimostra idempotenza durevole. Nessun nuovo writer o tool MCP.\n\n`+
 `**Confini:** K3 globale \`${p.k3_global}\`; OAuth \`${p.real_oauth}\`; Render \`${p.render}\`; `+
 `replay dopo riavvio \`${p.restart_idempotency}\`; release umana \`${p.human_release}\`.\n`;
}

export function verifyK3ReleaseCandidateOverlay(c){
 const p=c?.k3_release_candidate,errors=[];
 if(p?.schema!=='ikant-k3-local-release-candidate/1'||
    p?.authority!=='SUBORDINATE_TO_SINGLE_CANONICAL_ROADMAP'||
    p?.parent_main!=='38374dc27a26c661721b70c5c2ea67f2b229cbcc'||
    p?.parent_tree!=='51834cde17d8a4bc48be9807f8bdf5dccff9cbd8'||
    p?.slice!=='K3.RELEASE_CANDIDATE'||p?.status!=='MERGED_PASS_SCOPED'||
    p?.merge_pr!==41||p?.merge_commit!=='d7630f615ab7a702cfb0b7bfb56b6098581ae8f3'||
    p?.merge_tree!=='094c44368816907fd970eeeabed253068ef4a6d7'||
    p?.contract!=='contracts/k3-release-candidate-dod.json'||
    p?.source_oracle!=='node scripts/k3-release-check.mjs'||
    p?.native_oracle!=='node --test test/k3-release-candidate.test.mjs'||
    p?.negative_oracle!=='node scripts/k3-release-mutants.mjs')errors.push('K3R_SOURCE_GRAPH_DRIFT');
 if(p?.source_scope!=='PINNED_K1_ARCHIVE_AND_LOCAL_M2_STARTUP_ONLY'||
    p?.global_k3!=='NOT_DEPLOYED'||p?.external_oauth!=='BLOCKED_EXTERNAL'||
    p?.public_ingress!=='NOT_DEPLOYED'||p?.signed_live_release!=='NOT_ATTESTED'||
    p?.rollback_real_image!=='NOT_RUN'||p?.human_release!=='NOT_GRANTED'||
    p?.next_local_slice!=='K4.DUAL_SURFACE_CONTRACT'||p?.no_second_roadmap!==true)
   errors.push('K3R_FALSE_DEPLOYMENT');
 return errors;
}
function renderK3ReleaseCandidateOverlay(p){
 return `\n## K3.RELEASE_CANDIDATE — local executable, no deployment\n\n`+
 `**Parent main:** \`${p.parent_main}\` (tree \`${p.parent_tree}\`). `+
 `**Slice:** \`${p.slice}\` — \`${p.status}\`; `+
 `contract: [K3 release AND DoD](../${p.contract}).\n\n`+
 `**Target-owned oracles:** \`${p.source_oracle}\` · \`${p.native_oracle}\` · \`${p.negative_oracle}\`. `+
 `The existing K1 source archive boots the existing M2 owner on loopback after source-byte checks. `+
 `An ephemeral restart never attests durable replay.\n\n`+
 `**External stop:** K3 \`${p.global_k3}\`, OAuth \`${p.external_oauth}\`, `+
 `public ingress \`${p.public_ingress}\`, live signed release \`${p.signed_live_release}\`, `+
 `real image rollback \`${p.rollback_real_image}\`, human release \`${p.human_release}\`. `+
 `**Next:** \`${p.next_local_slice}\` only after authorized external identity and release owners.\n`;
}


/** K4 has TWO independently accepted product surfaces and one bounded parity
 * contract. The historic K0-K5 work order is not a technical prerequisite
 * for a local EDU Project field trial. Its native external witness is not CI. */
export function verifyK4DualSurfaceOverlay(c){
 const p=c?.k4_dual_surface,k4=c?.stages?.find(x=>x.id==='K4');
 const errors=[];
 if(p?.schema!=='ikant-k4-dual-surface-roadmap/1'||
    p?.authority!=='SUBORDINATE_TO_SINGLE_CANONICAL_ROADMAP'||
    p?.base_main!=='d7630f615ab7a702cfb0b7bfb56b6098581ae8f3'||
    p?.base_tree!=='094c44368816907fd970eeeabed253068ef4a6d7'||
    p?.slice!=='K4.DUAL_SURFACE_CONTRACT'||
    p?.status!=='CANDIDATE_SOURCE_AND_RUNTIME_PROOFS_ONLY'||
    p?.contract!=='contracts/k4-dual-surface-dod.json'||
    p?.source_oracle!=='node scripts/k4-dual-surface-check.mjs'||
    p?.native_oracle!=='node --test test/k4-dual-surface.test.mjs'||
    p?.negative_oracle!=='node scripts/k4-dual-surface-mutants.mjs')
  errors.push('K4_DUAL_SOURCE_GRAPH_DRIFT');
 if(p?.global_k4!=='NOT_CONNECTED'||p?.edu_project!=='BLOCKED_EXTERNAL'||
    p?.mcp_chatgpt!=='BLOCKED_EXTERNAL'||p?.m1_parity!=='PASS_SCOPED_COMMON_TEXT_ONLY'||
    p?.edu_requires_k3!==false||p?.mcp_requires_k3!==true||
    p?.first_next_slice!=='K4.EDU_PROJECT_FIELD_ACCEPTANCE'||
    p?.next_mcp_slice!=='K3.STAGING_EXTERNAL_GATE'||
    p?.first_global_blocker!=='K1:R01_PUBLIC_RECEIPT'||
    p?.no_second_roadmap!==true||p?.release_authority!=='NOT_GRANTED')
  errors.push('K4_FALSE_SURFACE_OR_AUTHORITY');
 if(k4?.title!=='Consegna reale EDU Project e MCP ChatGPT (due superfici)'||
    k4?.status!=='NOT_CONNECTED'||JSON.stringify(k4?.needs)!==JSON.stringify(['K3'])||
    !k4?.covers?.includes('EDU_PROJECT_REAL_DELIVERY')||
    !k4?.covers?.includes('M2_GLOBAL')||
    !['K4.E','K4.M','K4.P'].every(id=>k4?.positive?.includes(id))||
    !k4?.oracle?.includes('EDU Project')||
    !k4?.negative?.includes('MCP client success never proves EDU Project'))
  errors.push('K4_MCP_ONLY_OR_FALSE_PARITY');
 return errors;
}
function renderK4DualSurfaceOverlay(p){
 return `\n## K4.DUAL_SURFACE_CONTRACT — two product surfaces, one bounded core\n\n`+
 `**Source parent:** \`${p.base_main}\` (tree \`${p.base_tree}\`). `+
 `**Slice:** \`${p.slice}\`, \`${p.status}\`; contract [K4 dual surface AND-DoD](../${p.contract}).\n\n`+
 `**K4.E (EDU Project):** independently installed ChatGPT Project prompt and Sources, authentic manual ZIP, `+
 `real authorized Node per-message dispatch, causally consumed K2 and actual OneShell. `+
 `Does NOT require Render/K3; without actual runner A stays blank. **Status:** \`${p.edu_project}\`.\n\n`+
 `**K4.M (ChatGPT MCP):** distinct authorized client and OAuth, signed live staging, two native turns `+
 `plus retry and separately witnessed 100-turn real-client reliability. Depends on K2/K3. `+
 `**Status:** \`${p.mcp_chatgpt}\`.\n\n`+
 `**K4.P (common core):** only M1 shared text-mode answer, state and core receipt; `+
 `never claim identical UI, K2 commands, private tools or OAuth. **Status:** \`${p.m1_parity}\` locally.\n\n`+
 `**Global K4 = K4.E AND K4.M AND K4.P:** \`${p.global_k4}\`. `+
 `**Native oracles:** \`${p.source_oracle}\` · \`${p.native_oracle}\` · \`${p.negative_oracle}\`. `+
 `**First next local slice:** \`${p.first_next_slice}\`; parallel external MCP step \`${p.next_mcp_slice}\`. `+
 `Global first blocker \`${p.first_global_blocker}\`; release owner \`${p.release_authority}\`.\n`;
}

/** K3 Render deployment readiness is SOURCE/TARGET preparation, not a live
 * Render acceptance. EDU Project field report is not independent runtime proof. */
export function verifyK3RenderOverlay(c){
 const p=c?.k3_render_readiness,errors=[];
 if(p?.schema!=='ikant-k3-render-readiness-overlay/1'||
   p?.authority!=='SUBORDINATE_TO_SINGLE_CANONICAL_ROADMAP'||
   p?.base_head!=='2192e4479e2bf737ffb634094e9d40d777d87f2f'||
   p?.base_tree!=='5625f9db9afe8386804c756d65c5509eff81a62c'||
   p?.slice!=='K3.RENDER_DEPLOYMENT_READINESS'||
   p?.status!=='CANDIDATE_SOURCE_AND_RUNTIME_ONLY'||
   p?.contract!=='contracts/k3-render-deployment-readiness-dod.json'||
   p?.source_oracle!=='node scripts/k3-render-readiness-check.mjs'||
   p?.runtime_oracle!=='node --test test/render-ingress.test.mjs'||
   p?.negative_oracle!=='node scripts/k3-render-readiness-mutants.mjs')
  errors.push('K3_RENDER_SOURCE_OVERLAY_DRIFT');
 if(p?.default_admission!=='SEALED_MCP_503'||p?.deployment!=='NOT_RUN'||
   p?.live_signed_release!=='NOT_ATTESTED'||p?.external_oauth!=='BLOCKED_EXTERNAL'||
   p?.k3_global!=='NOT_DEPLOYED'||p?.k4_global!=='NOT_CONNECTED'||
   p?.user_reported_edu!=='DONE_REPORTED_NOT_INDEPENDENTLY_ATTESTED'||
   p?.next_external_step!=='K3.STAGING_EXTERNAL_GATE'||p?.no_second_roadmap!==true)
  errors.push('K3_RENDER_EXTERNAL_FALSE_PASS');
 return errors;
}
function renderK3RenderOverlay(p){
 return `\n## K3.RENDER_DEPLOYMENT_READINESS — Blueprint sealed, no release\n\n`+
 `**Source main:** \`${p.base_head}\` (tree \`${p.base_tree}\`). `+
 `**Slice:** \`${p.slice}\` — \`${p.status}\`; `+
 `contract [K3 Render readiness DoD](../${p.contract}).\n\n`+
 `**Product/repository/software:** Render Blueprint \`render.yaml\`, pinned Node, `+
 `sealed public adapter \`src/render-ingress.mjs\` around the unchanged M2 loopback. `+
 `MCP remains denied (503) until an operator configures external issuer, audience, `+
 `source commit and admission. No automatic deploy or credentials in Git.\n\n`+
 `**Oracles:** \`${p.source_oracle}\` · \`${p.runtime_oracle}\` · `+
 `\`${p.negative_oracle}\`. `+
 `**EDU Project:** \`${p.user_reported_edu}\` (user observation, not independent platform witness).\n\n`+
 `**Global K3:** \`${p.k3_global}\`; external OAuth \`${p.external_oauth}\`; `+
 `actual Render deployment \`${p.deployment}\`; signed live release \`${p.live_signed_release}\`; `+
 `K4 \`${p.k4_global}\`. **Next external step:** \`${p.next_external_step}\`.\n`;
}

function renderProductDelivery(x){
 return "\n## Operatività E2E — qualificazione operativa\n\n"+
 "Baseline di confronto: `"+x.base+"` (tree `"+x.base_tree+"`). Qualificazione cognitiva: `"+x.qualification+"`. "+
 "Contratto subordinato: [`"+x.contract+"`](../"+x.contract+"). Stato della candidata: `"+x.status+"`.\n\n"+
 "Responsabilità: "+x.local_order.join(" → ")+". EDU Project non dipende tecnicamente da Render. "+
 "Primo gate globale: `"+x.global_first_open+"`; accettazione esterna `"+x.external+"`; rilascio `"+x.release+"`.\n\n"+
 "Le verifiche di distribuzione in CI non attestano un download umano, OAuth reale, un deployment o un client ChatGPT nativo. "+
 "Le baseline e le decisioni storiche restano immutate.\n";
}
function renderFunctionalDelivery(o){
 return "\n## Convergenza operativa — consegna incrementale\n\n"+
 "**Baseline:** `"+o.base+"` · PR"+o.prior_merge+" merged. Contratto subordinato: `"+o.contract+"`. Stato: `"+o.status+"`.\n\n"+
 "| ID | Responsabilità | Uscita necessaria |\n| --- | --- | --- |\n"+
 o.local_order.map(x=>"| "+x.id+" | "+x.title+" | "+x.exit+" |").join("\n")+"\n\n"+
 "Handoff: `"+o.handoff+"`. "+o.early_study+"\n\n"+
 "Primo gate globale: `"+o.global_first_open+"`; esterno `"+o.external+"`; rilascio `"+o.release+"`. Le soglie e foglie canoniche storiche restano vincolanti; nessun numero fisso di PR.\n";
}
export function renderCanonicalRoadmap(c){
 const f=x=>x.replace(/\|/g,"\\|").replace(/\n/g," ");
 const rows=c.stages.map(x=>"| **"+x.id+" · "+f(x.title)+"** | "+x.status+" | "+f(x.actor)+" | "+f(x.positive)+" |").join("\n");
 const details=c.stages.map(x=>"### "+x.id+" · "+x.title+"\n\n**Positivo:** "+x.positive+"\n\n**Falsificatore:** "+x.negative+"\n\n**Oracolo:** "+x.oracle+"\n\n**Rollback:** "+x.rollback+(x.scientific_note?"\n\n**Indipendenza scientifica:** "+x.scientific_note:"")+"\n").join("\n");
 const base = "# Roadmap unica iKant-EDU\n\n> **DERIVATA, NON AUTONOMA.** Unica fonte normativa: [`contracts/canonical-roadmap.json`](../contracts/canonical-roadmap.json). Questo file è generato da `scripts/canonical-roadmap-check.mjs`; non modificarlo direttamente. Baseline verificata `main@"+c.baseline.main_head+"` (tree `"+c.baseline.main_tree+"`). La PR che contiene il documento non è automaticamente accettata da questi workflow storici.\n\n**Obiettivo:** "+c.goal+"\n\n**Regola:** una sola sequenza di priorità K0 → K1 → K2 → K3 → K4 → K5. Il completamento è AND, mai una media degli stati. La sequenza di lavoro non crea falsi prerequisiti tecnici: W4, W5 e prove degli sviluppatori possono essere svolte indipendentemente da Render. Nessuna fase può diventare PASS per la sola esistenza di documenti, link o hash.\n\n| Checkpoint | Stato sulla baseline | Owner | Uscita positiva necessaria |\n| --- | --- | --- | --- |\n"+rows+"\n\n**Primo blocco:** `"+c.stop.first_open_and+"`. **M2_GLOBAL** si chiude soltanto in K4, dopo la prova di identità reale e staging, evitando il ciclo M3 ↔ M2_GLOBAL. Nessun merge, deployment o grant umano è autorizzato da questa roadmap.\n\n## Falsificatori, oracoli e rollback\n\n"+details+"\n## Fonti archiviate (non roadmap attive)\n\n"+c.archived_roadmaps.map(x=>"- `"+x+"` — prova genealogica interna, non fonte attuale degli stati.").join("\n")+"\n\n**Controlli:** `node scripts/canonical-roadmap-check.mjs --check` e `node scripts/canonical-roadmap-mutants.mjs` dopo checkout autorizzato. `PASS_SCOPED` del checkpoint K0 non significa M1_PRODUCT, M2_GLOBAL, M3, M4, W4, W5 o rilascio.\n";
 const withLocal=base.replace('\n## Fonti archiviate (non roadmap attive)\n',renderLocalDeliveryOverlay(c.local_delivery)+'\n## Fonti archiviate (non roadmap attive)\n');
 const withK3=withLocal.replace('\n## Fonti archiviate (non roadmap attive)\n',renderK3PreflightOverlay(c.k3_preflight)+'\n## Fonti archiviate (non roadmap attive)\n');
 const withK3H=withK3.replace('\n## Fonti archiviate (non roadmap attive)\n',renderK3HardeningOverlay(c.k3_hardening)+'\n## Fonti archiviate (non roadmap attive)\n');
 const withK3R=withK3H.replace('\n## Fonti archiviate (non roadmap attive)\n',renderK3ReleaseCandidateOverlay(c.k3_release_candidate)+'\n## Fonti archiviate (non roadmap attive)\n');
 const withK4=withK3R.replace('\n## Fonti archiviate (non roadmap attive)\n',renderK4DualSurfaceOverlay(c.k4_dual_surface)+'\n## Fonti archiviate (non roadmap attive)\n');
 const withRender=withK4.replace('\n## Fonti archiviate (non roadmap attive)\n',renderK3RenderOverlay(c.k3_render_readiness)+'\n## Fonti archiviate (non roadmap attive)\n');
 const prior=c.audit4 ? withRender.replace('\n## Fonti archiviate (non roadmap attive)\n',audit4Section(c.audit4)+'\n## Fonti archiviate (non roadmap attive)\n') : withK3R;
 const body=c.refactor_hypothesis?prior+renderCognitiveRefactor(c.refactor_hypothesis):prior;
 const priorText=c.refactor_hypothesis?.continuation?body+renderContinuationPolicy(c.refactor_hypothesis.continuation):body;
 const legacyText=c.refactor_hypothesis?.local_work_policy?priorText+renderLocalWorkPolicy(c.refactor_hypothesis.local_work_policy):priorText;
 const historical=legacyText+(c.product_delivery?renderProductDelivery(c.product_delivery):'')+(c.functional_delivery?renderFunctionalDelivery(c.functional_delivery):'');
 return historical.replace('# Roadmap unica iKant-EDU\n\n','# Roadmap unica iKant-EDU\n\n'+renderAlignment(c));
}

export function verifyCanonicalRoadmap(c,{legacySources=null}={}){
 const errors=[...validateAlignment(c),...verifyLocalDeliveryOverlay(c),...verifyK3PreflightOverlay(c),...verifyK3HardeningOverlay(c),...verifyK3ReleaseCandidateOverlay(c),...verifyK4DualSurfaceOverlay(c),...verifyK3RenderOverlay(c)];
 const functional=c?.functional_delivery;
 if(functional?.schema!=='ikant-functional-delivery-overlay/1'||functional?.authority!=='SUBORDINATE_TO_CANONICAL_K0_K5'||functional?.base!=='b14c1f8ec87eb8ace5af3ff57638dfc881c5d7c7'||functional?.base_tree!=='181019f771dca38322f374bbc1d40c14a943246a'||functional?.prior_merge!==78||functional?.prior_candidate!=='fb97a0142eabcca79647e797048c766a517171ce'||functional?.planning_model!=='77d16a086e5c78bb795a9f3946485bfd79a8e322'||functional?.contract!=='contracts/functional-access.json'||functional?.status!=='CANDIDATE_PENDING_NATIVE_AND_EXTERNAL'||functional?.handoff!=='EACH_AFFECTED_SLICE'||functional?.external!=='BLOCKED_EXTERNAL'||functional?.release!=='NOT_AUTHORIZED'||functional?.global_first_open!=='K1.REVIEW'||functional?.fixed_pr_count!==false||JSON.stringify(functional?.local_order?.map(x=>x.id))!==JSON.stringify(['4.5.4','4.6','4.7','5','6'])||functional?.local_order?.some(x=>!x.title||!x.exit)||!functional?.early_study?.includes('production integration needs stable common contract'))
  errors.push('FUNCTIONAL_DELIVERY_FALSE_SCOPE_OR_PROVENANCE');
 const delivery=c?.product_delivery;
 if(delivery?.schema!=='ikant-product-delivery-roadmap-overlay/1'||delivery?.authority!=='SUBORDINATE_TO_CANONICAL_K0_K5'||
    delivery?.base!=='244dc14f5ea73d1b8d686fa303a5246eb521eb72'||delivery?.base_tree!=='d998b0fc6615a0b0dce715b787673ad7a9b5e5e0'||
    delivery?.contract!=='contracts/product-delivery.json'||delivery?.status!=='PENDING_FINAL_SHA_NATIVE'||
    delivery?.qualification!=='MERGED_PASS_SCOPED'||delivery?.global_first_open!=='K1.REVIEW'||
    delivery?.external!=='BLOCKED_EXTERNAL'||delivery?.edu_requires_render!==false||delivery?.release!=='NOT_AUTHORIZED'||
    JSON.stringify(delivery?.local_order)!==JSON.stringify(["Ricevute e provenienza","Identità e fiducia","EDU Project","Render","MCP ChatGPT"])||
    delivery?.baseline_evidence?.qualification_run!==46687544928||delivery?.baseline_evidence?.build_run!==46689717724||
    delivery?.baseline_evidence?.handoff_run!==46689717047)errors.push('DELIVERY_OVERLAY_FALSE_SCOPE_OR_PROVENANCE');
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
 const expectedCoverage=['M0','S-LOCAL','M1_ENGINEERING','M2_LOCAL','D0','M3_SBOM','M3_BUILD_PROVENANCE','D1_DOC_SYNC','M2_OAUTH_REAL','M2_PRM','M2_REVOCATION','M3_RENDER_STAGING','M3_RUNTIME_IDENTITY','M3_ROLLBACK','M2_GLOBAL','M4_REAL_CLIENT','M4_TWO_TURNS_RETRY','EDU_PROJECT_REAL_DELIVERY','D2_FIRST_PRODUCT_VALUE','D3_DEV_GOVERNANCE','E00_COLD_START','W4_UX','W5_SAME_LLM'];
 for(const ref of expectedCoverage)if(!covers.has(ref))errors.push('MISSING_CROSSWALK:'+ref);
 if(covers.size!==expectedCoverage.length)errors.push('EXTRA_OR_DUPLICATE_CROSSWALK');
 if(covers.get('M2_GLOBAL')!=='K4'||covers.get('EDU_PROJECT_REAL_DELIVERY')!=='K4'||covers.get('M3_RENDER_STAGING')!=='K3')errors.push('M2_GLOBAL_BEFORE_STAGING');
 if(covers.get('W5_SAME_LLM')!=='K5'||!c.stages[5].scientific_note?.includes('do NOT technically require Render'))errors.push('W5_FALSE_RENDER_DEPENDENCY');
 if(c.stages[0].status!=='PASS_SCOPED'||c.stages[1].status!=='OPEN'||c.stages[2].status!=='BLOCKED_EXTERNAL'||c.stages[3].status!=='NOT_DEPLOYED'||c.stages[4].status!=='NOT_CONNECTED'||c.stages[5].status!=='BLOCKED_EXTERNAL')errors.push('PREMATURE_STATUS_PROMOTION');
 const first=c.stages.find(s=>s.status!=='PASS_SCOPED');
 if(c.plan_semantics?.first_open!==first?.id||c.stop?.next!==first?.id||c.stop?.first_open_and!=='K1:R01_PUBLIC_RECEIPT'||c.stop?.independent_k1_and!=='K1:M3_BUILD_PROVENANCE')errors.push('FIRST_UNRESOLVED_DRIFT');
 if(!c.plan_semantics?.no_weighted_acceptance||c.plan_semantics?.deployment_authority!=='HUMAN_ONLY'||c.stop?.external_acceptance!=='BLOCKED_EXTERNAL'||c.stop?.release!=='NOT_AUTHORIZED')errors.push('FALSE_EXTERNAL_AUTHORITY');
 if(c.baseline?.main_head!=='42493b2aebabc6dea0a1fdcd1a50a93171675fd7'||c.baseline?.main_tree!=='e6b13fe1a0381a0f3150e46fcd00828329bce6d0')errors.push('UNPINNED_SOURCE');
 const ci=c.baseline?.postmerge_ci??[];
 if(ci.length!==2||ci.some(r=>r.result!=='SUCCESS'||r.head!==c.baseline.main_head)||!ci.some(r=>r.run_id===46167167538)||!ci.some(r=>r.run_id===46167167609))errors.push('SOURCE_CI_EVIDENCE_DRIFT');
 const legacy=['archive/legacy/contracts/mcp-r10-release-gate.json','archive/legacy/contracts/mcp-release-roadmap-r10.json','archive/legacy/contracts/m1-linear-roadmap.json','archive/legacy/contracts/m2-linear-roadmap.json'];
 if(JSON.stringify(c.archived_roadmaps)!==JSON.stringify(legacy))errors.push('LEGACY_SOURCE_SET_DRIFT');
 if(legacySources){
  for(const p of legacy){
   const item=legacySources[p];
   if(!item||item.roadmap_authority!=='HISTORICAL_SNAPSHOT'||item.superseded_by!=='contracts/canonical-roadmap.json')errors.push('COMPETING_ACTIVE_ROADMAP:'+p);
  }
 }
 errors.push(...verifyCognitiveRefactor(c.refactor_hypothesis,c));
 const auditSource=read('contracts/audit4-reflection2-source.json');
 errors.push(...verifyContinuationContract(c,auditSource));
 errors.push(...verifyLocalWorkPolicy(c,auditSource));
 if(!errors.length){const progress=replayContinuation(c,auditSource);if(progress.final.status==='BLOCK_AND_REPLAN')errors.push('NO_PROGRESS_STOP');}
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
  if(process.argv.includes('--write')){const c=read('contracts/canonical-roadmap.json');const old=Object.fromEntries(c.archived_roadmaps.map(p=>[p,read(p)]));const errors=verifyCanonicalRoadmap(c,{legacySources:old});if(errors.length)throw Error(errors.join(','));writeFileSync(resolve(root,'docs/ROADMAP.md'),renderCanonicalRoadmap(c));}
  const errors=verifyCanonicalFiles(root);
  if(errors.length){console.error('ROADMAP_REFUTED '+errors.join(','));process.exitCode=1;}
  else {const c=read('contracts/canonical-roadmap.json'),a=read('contracts/audit4-reflection2-source.json');const local=replayLocalWork(c,a);
   console.log(JSON.stringify({schema:'ikant-edu-roadmap-check/1',canonical:'contracts/canonical-roadmap.json',six_stages:6,first_open:'K1',local_next:operationalNext(c),historical_detail_next:liveNext(c),historical_local_next:c.k3_render_readiness?.next_external_step??c.k4_dual_surface?.first_next_slice??(c.k3_hardening?.status==='MERGED_PASS_SCOPED'?c.k3_hardening.next_local_slice:local.final.next_step.slice),status:'PASS_SCOPED_SOURCE_ONLY',external:'BLOCKED_EXTERNAL'}));}
 }catch(e){console.error('ROADMAP_REFUTED '+String(e?.message??e));process.exitCode=1;}
}
