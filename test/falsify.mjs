// Physically mutate copies of the actual working product sources and run named behavioral oracles.
// This is finite local falsification; it does not certify native ChatGPT, live provider or world benefit.
import { mkdtempSync, cpSync, readFileSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync,execFileSync } from 'node:child_process';
const root=fileURLToPath(new URL('..',import.meta.url));
const tests='test/e2e.test.mjs';
// VSC30 is a frozen historical assessment. Mutants of its reviewed evidence
// must run against its exact historical Node core, never the current R12 core.
// A missing or unrelated Git history is a BLOCK, not a mutation kill.
const VSC_REF='347a54d0e0fcd102a6975ff59df4a7163c56ca70';
const VSC_CORE='e714db3b09798772302f113786b321b7f2ca05cb';
const VSC_FACULTIES='053ae91ff40a344292fa84f72ff174b7ccf40da6';
function verifiedHistoricalVscSources(){
 try{
  const rev=(...args)=>execFileSync('git',['rev-parse',...args],{cwd:root,encoding:'utf8',timeout:15000}).trim();
  if(rev(VSC_REF+'^{commit}')!==VSC_REF||rev(VSC_REF+':src/core.mjs')!==VSC_CORE||
     rev(VSC_REF+':src/faculties.mjs')!==VSC_FACULTIES)
    return null;
  return {core:execFileSync('git',['cat-file','blob',VSC_CORE],{cwd:root,timeout:15000}),
   faculties:execFileSync('git',['cat-file','blob',VSC_FACULTIES],{cwd:root,timeout:15000})};
 }catch{return null;}
}
const mutations=[
 ['rci_worth_guard','src/faculties.mjs','if(personalWorthCue(text)||','if(false||','VOICE audit: personal worth'],
 ['rci_worth_blanket','src/faculties.mjs','if(personalWorthCue(text)||','if(true||','VOICE audit: personal worth'],
 ['rci_worth_scope','src/core.mjs','personalWorthCue(text,true);','personalWorthCue(text);','VOICE audit: personal worth'],
 ['rci_absolute_claim','src/core.mjs',"const absoluteClaim=expressive?.voice==='DIRECT'", "const absoluteClaim=false&&expressive?.voice==='DIRECT'",'VOICE audit: bounded ordinary'],
 // Positive/negative oracles for every ontology Gold. Mutations are not just constant masks.
 ['g_edu1','src/core.mjs','first_message_is_turn:true,turn:next.turns','first_message_is_turn:false,turn:next.turns','GOLD g_edu:'],
 ['g_edu2','src/core.mjs',"mode:'EDU',first_message_is_turn:true","mode:'LEGACY',first_message_is_turn:true",'GOLD g_edu:'],
 ['g_intent1','src/core.mjs',"material_action:'NOT_AUTHORIZED'","material_action:'AUTHORIZED'",'GOLD g_intent:'],
 ['g_intent2','src/core.mjs','interpreted_intent_is_consent:false','interpreted_intent_is_consent:true','GOLD g_intent:'],
 ['g_affect1','src/core.mjs',"(confront?.55:0)","(confront?0:0)",'GOLD g_affect:'],
 ['g_affect2','src/core.mjs',"psyche.boundary_pressure>.4 ? 'CALM_BOUNDARIES'","psyche.boundary_pressure>.99 ? 'CALM_BOUNDARIES'",'GOLD g_affect:'],
 ['g_counter1','src/core.mjs',"actual.mode!==lesion.mode?'DECISION':'STRUCTURAL'","actual.mode!==lesion.mode?'STRUCTURAL':'STRUCTURAL'",'GOLD g_counterfactual:'],
 ['g_counter2','src/core.mjs',"paired_real_world_control:'UNAVAILABLE'","paired_real_world_control:'CONTROL'",'GOLD g_counterfactual negative:'],
 ['g_decompose1','src/core.mjs',"if(intent.kind==='DECIDE')return it?","if(intent.kind==='NEVER')return it?",'GOLD g_decompose:'],
 ['g_decompose2','src/core.mjs','if(intent.original.length>180)','if(intent.original.length>0)','GOLD g_decompose negative:'],
 ['g_evidence1','src/core.mjs','if(!target.some(x=>x.key===key))','if(true)','GOLD g_evidence:'],
 ['g_evidence2','src/core.mjs','verified_external:false','verified_external:true','GOLD g_evidence negative:'],
 ['g_revision1','src/core.mjs',"c.contradictions.length>0?'CONTESTED'","c.contradictions.length>99?'CONTESTED'",'GOLD g_revision:'],
 ['g_revision2','src/core.mjs',"if(c.history.at(-1)?.operation!==relation || c.history.at(-1)?.source!==key)","if(false)",'GOLD g_revision:'],
 ['g_reticulum1','src/core.mjs',"if(!ablateReticulum && intent.kind==='RECALL'&&memory.length>0)","if(false && intent.kind==='RECALL'&&memory.length>0)",'GOLD g_reticulum:'],
 ['g_reticulum2','src/core.mjs','salience:memory.length+claims.contested+(psyche.arousal>.4?1:0)','salience:0','GOLD g_reticulum:'],
 ['g_self1','src/core.mjs',"next.self.body='NO_BODY'","next.self.body='RECEIPTED_SENSOR'",'GOLD g_self:'],
 ['g_self2','src/core.mjs','next.self.last_intent=intent.kind','next.self.last_intent=\'NONE\'','GOLD g_self:'],
 ['g_memory1','src/core.mjs','const deleted=new Set([id]);','const deleted=new Set();','GOLD g_memory:'],
 ['g_memory2','src/core.mjs','ep.supports.every(s=>deleted.has(s))','ep.supports.some(s=>deleted.has(s))','GOLD g_memory:'],
 ['x_dialogic1','src/core.mjs','if (prev && !/','if (false && !/','GOLD x_dialogic:'],
 ['x_dialogic2','src/core.mjs',"/\\b(rispondi|parla|continua)\\s+(?:in\\s+)?inglese\\b/i.test(text)) return 'en'","/\\b(rispondi|parla|continua)\\s+(?:in\\s+)?inglese\\b/i.test(text)) return 'it'",'GOLD x_dialogic:'],
 ['x_relational1','src/core.mjs',"return psyche.boundary_pressure>.4 ? 'CALM_BOUNDARIES'","return psyche.boundary_pressure>.99 ? 'CALM_BOUNDARIES'",'GOLD x_relational:'],
 ['x_relational2','src/core.mjs','raw_user_traits_persisted:false','raw_user_traits_persisted:true','GOLD x_relational negative:'],
 ['x_synaptic1','src/core.mjs','if(!ablateGraph){const direct=new Set(hits.filter(h=>h.score>0).map(h=>h.episode.id));','if(false){const direct=new Set(hits.filter(h=>h.score>0).map(h=>h.episode.id));','GOLD x_synaptic:'],
 ['x_synaptic2','src/core.mjs',"via:h.score?'LEXICAL':'GRAPH'","via:h.score?'LEXICAL':'FAKE'",'GOLD x_synaptic:'],
 ['x_temporal1','src/core.mjs','if(approved!==true)throw new Error(\'SCHEDULE_REQUIRES_EXPLICIT_APPROVAL\')','if(false)throw new Error(\'SCHEDULE_REQUIRES_EXPLICIT_APPROVAL\')','GOLD x_temporal:'],
 ['x_temporal2','src/core.mjs','Date.parse(x.dueAt)<=ms','Date.parse(x.dueAt)>=ms','GOLD x_temporal:'],
 ['x_control1','src/core.mjs',"real_world_control:'NOT_ATTESTED'","real_world_control:'ATTESTED'",'GOLD x_causal_control:'],
 ['x_control2','src/core.mjs',"level:'LAB_COMPARISON_ONLY'","level:'CONTROL'",'GOLD x_causal_control:'],
 ['x_cohost1','src/core.mjs',"native_chat_actor:'NOT_ATTESTED'","native_chat_actor:'NATIVE_ACTOR'",'GOLD x_cohost:'],
 ['x_cohost2','src/core.mjs',"x_cohost:'NATIVE_HOST_UNAVAILABLE'","x_cohost:'NATIVE_HOST_VERIFIED'",'GOLD x_cohost negative:'],
 ['x_reality1','src/core.mjs',"human_value:'NOT_MEASURED'","human_value:'MEASURED'",'GOLD x_value_levels:'],
 ['x_reality2','src/core.mjs',"project_installation:projectInstalled?'EXTERNAL_WITNESS_REQUIRED':'NOT_ATTESTED'","project_installation:projectInstalled?'EXTERNAL_WITNESS_REQUIRED':'VERIFIED'",'GOLD x_value_levels:'],
 ['frontier_direct','src/core.mjs','const directBoundaryAnswer=perception.present?null:(formalAnswer??arithmeticAnswer??frontierSelfAnswer(msg,intent.language,intent.subject_scope,next,!!plan.integration.cognition_policy));','const directBoundaryAnswer=null;','FRONTIER: iKant answers ontological nature'],
 ['frontier_no_pheno','src/core.mjs','non ho prove di esperienza soggettiva','ho prove di esperienza soggettiva','FRONTIER negative: functional consciousness'],
 ['frontier_emergence_overclaim','src/core.mjs','non basta a dimostrare emergenza autonoma','basta a dimostrare emergenza autonoma','FRONTIER: emergence reply'],
 ['metacognition_gate','src/core.mjs','predictionError>.42','predictionError>999','METACOGNITION: caller-rated'],
 ['metacognition_decay','src/core.mjs','prediction_error*.82','prediction_error*1','METACOGNITION: caller-rated'],
 ['provider_preamble','src/core.mjs','segments.some(x=>affirmative.test(x)', 'segments.some(x=>false && affirmative.test(x)', 'PROVIDER frontier negative:'],
 ['frontier_support_repeat','src/core.mjs','non crea una seconda prova indipendente','crea una seconda prova indipendente','FRONTIER epistemology: repeated memory'],
 ['frontier_memory_capacity','src/core.mjs','rifiuta la nuova scrittura','approva la nuova scrittura','FRONTIER memory capacity:'],
 ['frontier_causal_control','src/core.mjs','stesso LLM, gli stessi compiti','LLM differenti, gli stessi compiti','FRONTIER causal science:'],
 ['frontier_identity_direct','src/core.mjs','Sono iKant-EDU: un sistema computazionale funzionale','Sono un semplice prompt senza runtime','FRONTIER first-turn self query:'],
 // New physical source mutants for integrated Gold interactions (each runs a named native oracle).
 ['r7_conflict_priority','src/core.mjs',"if (claims.contested) needs.push('CONFLICT_RESOLUTION');","if (false) needs.push('CONFLICT_RESOLUTION');",'INTEGRATION: contradictory evidence'],
 ['r7_stale_priority','src/core.mjs',"if (claims.stale) needs.push('FRESH_SOURCE');","if (false) needs.push('FRESH_SOURCE');",'INTEGRATION: temporal staleness'],
 ['r7_error_priority','src/core.mjs',"if (error>.42) needs.push('RECHECK_AFTER_REPORTED_ERROR');","if (false) needs.push('RECHECK_AFTER_REPORTED_ERROR');",'INTEGRATION: feedback influences'],
 ['r7_recall_gate','src/core.mjs',"if(intent.kind==='RECALL' && memory.length===0 && !claims.contested && !claims.stale)mode='ASK_FOR_CONTEXT';","if(false)mode='ASK_FOR_CONTEXT';",'INTEGRATION negative: irrelevant or absent memory'],
 ['r7_recall_precedence','src/core.mjs',"if(intent.kind==='RECALL' && memory.length===0 && !claims.contested && !claims.stale)mode='ASK_FOR_CONTEXT';","if(intent.kind==='RECALL' && memory.length===0)mode='ASK_FOR_CONTEXT';",'INTEGRATION precedence:'],
 ['r7_priority_perturb','src/core.mjs',"const priority=needs[0]??(memory.length?'CONTEXTUAL_ANSWER':'DIRECT_ANSWER');","const priority=needs[0]??'DIRECT_ANSWER';",'INTEGRATION: dependent memory'],
 ['r7_false_action','src/core.mjs',"action_requested:hazard,action_authorized:false,independent_world_evidence:false,","action_requested:hazard,action_authorized:true,independent_world_evidence:false,",'INTEGRATION: action request'],
 ['r7_false_world','src/core.mjs',"action_requested:hazard,action_authorized:false,independent_world_evidence:false,","action_requested:hazard,action_authorized:false,independent_world_evidence:true,",'INTEGRATION negative: no unsupported event'],
 ['r7_missing_observed','src/core.mjs','const activeLinks=[links[0]];','const activeLinks=[];','INTEGRATION: one frame declares'],
 ['r7_graph_not_consumed','src/core.mjs',"if (memory.length){activeLinks.push(links[2],links[3]);}","if (false){activeLinks.push(links[2],links[3]);}",'INTEGRATION: dependent memory'],
 ['r7_effect_guard','src/core.mjs','!permittedPairs.get(key).includes(link.effect)','false','INTEGRATION validator negative: linked Gold'],
 ['r7_provider_plan','src/core.mjs','public_cognitive_controls:{priority:plan.integration.priority','public_cognitive_controls:{priority:undefined','INTEGRATION negative: a provider receives'],
 ['r7_integration_hash','src/core.mjs','r.integration_sha256===sha(stable(result.integration))','true','INTEGRATION receipt content:'],
 ['r7_plan_consistency','src/core.mjs','stable(result.plan.integration)===stable(result.integration)','true','INTEGRATION negative: falsified integration'],
 ['r7_calibration_penalty','src/core.mjs','(next.calibration.brier_sum/next.calibration.total)*.2','0','INTEGRATION feedback calibration:'],
 ['r7_counterfactual_qualification','src/core.mjs',"real_world_control:'UNAVAILABLE'};\n  if(!validateCognitiveIntegration(plan.integration))","real_world_control:'VERIFIED'};\n  if(!validateCognitiveIntegration(plan.integration))",'INTEGRATION: one frame declares'],
 // Cross-cutting state, privacy, authority, process, HTTP and provider bypasses.
 ['store_ephemeral','src/store.mjs','if(!this.db || !durable){','if(!this.db && !durable){','STORE: default memory'],
 ['store_digest','src/store.mjs','const stateText=canon(newState),digest=hash(stateText);','const stateText=canon(newState),digest=\'0\'.repeat(64);','STORE: two-table durability'],
 ['store_chain','src/store.mjs','e.event_hash!==hash(canon(data))','false','STORE: corruption'],
 ['store_delete','src/store.mjs','if(approved!==true)throw new Error(\'SESSION_DELETE_REQUIRES_APPROVAL\')','if(false)throw new Error(\'SESSION_DELETE_REQUIRES_APPROVAL\')','STORE: deleteSession'],
 ['store_scope','src/store.mjs',"const scope=sessionKey(principal,session);\n    this.#assertSccActive(scope);\n    if(this.cache.has(scope))","const scope='everyone';\n    this.#assertSccActive(scope);\n    if(this.cache.has(scope))",'STORE: principal and session isolation'],
 ['mcp_origin','src/server.mjs','if(origin && !allowedOrigins.includes(origin))','if(false && !allowedOrigins.includes(origin))','MCP: local HTTP auth'],
 ['mcp_auth','src/server.mjs','if(safeTokenMatch(req.headers.authorization,`Bearer ${candidate.token}`))','if(true)','MCP: local HTTP auth'],
 ['mcp_tls','src/server.mjs',"if(!['127.0.0.1','::1'].includes(host))","if(false)",'MCP security: remote binding fails closed'],
 ['mcp_name','src/server.mjs',"name:'iKant-EDU',version:'0.1.0-local'","name:'FakeKit',version:'0.1.0-local'",'MCP: true initialize'],
 ['mcp_preview','src/session-chat.mjs',"executed:false,authorization:'TRUSTED_USER_ACTION_REQUIRED'","executed:true,authorization:'TRUSTED_USER_ACTION_REQUIRED'",'MCP: side-effect tools'],
 ['provider_tls','src/server.mjs',"url.protocol!=='https:' && !(url.protocol==='http:'","false && url.protocol!=='https:' && !(url.protocol==='http:'",'PROVIDER security:'],
 ['atlas_no_gold','src/core.mjs',"return `<!-- ATLAS:START -->","return `<!-- ATLAS:START -->\\n# EMPTY ATLAS",'ATLAS: generated GitHub'],
 ['memory_claim_forget','src/core.mjs','if(c.supports.length===0&&c.contradictions.length===0)delete next.claims[claimId];','if(false)delete next.claims[claimId];','GOLD g_memory: forgetting a memory'],
 ['memory_claim_provenance','src/core.mjs',"if(sourceType==='memory'&&!next.episodes.some(e=>e.id===sourceId))", "if(false&&!next.episodes.some(e=>e.id===sourceId))",'GOLD g_memory negative: forged memory'],
 ['stale_live_evidence','src/core.mjs','nowMs-observed>maxAgeDays*86400000','nowMs-observed>maxAgeDays*86400000*99999','GOLD x_temporal: stale external'],
 ['provider_memory_leak','src/core.mjs','context:shareMemory?attention.map','context:true?attention.map','PROVIDER privacy: opt-in memory'],
 ['provider_fake_identity','src/core.mjs',"test(x)))throw new Error('UNATTESTED_FIRST_PERSON_IDENTITY_OR_ACTION_CLAIM')","test(x)))void 0",'PROVIDER boundary: self-claims'],
 ['turn_count','src/core.mjs','next.turns++;','next.turns+=0;','STATE: turn count is not'],
 ['mcp_share_private','src/server.mjs','if(a.shareMemory===true&&!allowProviderMemory)','if(false&&!allowProviderMemory)','MCP privacy: model cannot enable'],
 ['mcp_http_accept','src/server.mjs',"!accept.includes('text/event-stream')","false",'MCP: local HTTP auth'],
 ['mcp_http_version','src/server.mjs','if(version && version!==MCP_PROTOCOL_VERSION)','if(false && version!==MCP_PROTOCOL_VERSION)','MCP: local HTTP auth'],
 ['mcp_http_method_header','src/server.mjs',"req.headers['mcp-method']!==obj.method","false",'MCP: local HTTP auth'],
 ['store_stale_writer','src/store.mjs','(dbRow?dbRow.seq!==prior.seq||dbRow.digest!==hash(canon(prior)):prior.seq!==0)','false','STORE: stale concurrent writer'],
 ['memory_capacity_protect_recent','src/core.mjs','!recentProtected.has(e.id)','true','MEMORY capacity negative:'],
 ['memory_capacity_protect_claim','src/core.mjs','!claimed.has(e.id)','true','MEMORY: a referenced episode'],
 ['session_bounded','src/store.mjs','this.cache.size>=256','this.cache.size>=999999','SESSION capacity:'],
 ['idempotency_guard','src/server.mjs','const known=(state.requestKeys??[]).find(x=>x.id===a.requestId);','const known=undefined;','MCP replay: same idempotency'],
 ['idempotency_no_write','src/store.mjs','if(outcome.noWrite===true)','if(false)','MCP replay: same idempotency'],
 ['receipt_request_binding','src/core.mjs','r.request_sha256===sha(ensureText(text))','true','RECEIPT negative: altered answer'],
 ['receipt_answer_binding','src/core.mjs','r.answer_sha256===sha(result.answer)','true','RECEIPT negative: altered answer'],
 ['receipt_state_binding','src/core.mjs','r.state_sha256===sha(stable(state))','true','RECEIPT negative: altered answer'],
 ['receipt_ontology_binding','src/core.mjs','r.constitution_sha256===CONSTITUTION_SHA256','true','RECEIPT negative: altered answer'],
 ['idempotency_any_prior','src/server.mjs','const known=(state.requestKeys??[]).find(x=>x.id===a.requestId);','const known=(state.requestKeys??[]).find(x=>x.id===state.last?.request_id);','MCP replay: earlier idempotency key'],
 ['idempotency_input_conflict','src/server.mjs','if(known.fingerprint!==fingerprint(a,session))','if(false)','MCP replay negative: same request ID'],
 ['idempotency_capacity','src/core.mjs','(next.requestKeys??[]).length>=MAX_REQUEST_KEYS','false','STATE negative: idempotency capacity'],
 ['idempotency_registry_integrity','src/core.mjs','if (seen.has(r.id) || typeof r.fingerprint', 'if (false && seen.has(r.id) || typeof r.fingerprint','STATE negative: forged duplicate request key'],
 ['sqlite_mode','src/store.mjs','chmodSync(path,0o600)','chmodSync(path,0o644)','STORE private file: SQLite'],
 ['sqlite_symlink','src/store.mjs',"if(!st.isFile()||st.isSymbolicLink()||(typeof process.getuid==='function'&&st.uid!==process.getuid()))throw new Error('UNTRUSTED_SQLITE_FILE');","if(typeof process.getuid==='function'&&st.uid!==process.getuid())throw new Error('UNTRUSTED_SQLITE_FILE');",'STORE private file: SQLite'],
 // Historical seq-only lesion is superseded by the tracked-branch commit fence;
 // target its current owner with a real M1 R8 negative test (not a no-op mutant).
 ['sqlite_no_ephemeral_promotion','src/store.mjs',"if(durable && this.ephemeralBranches.has(scope))",'if(false&&durable && this.ephemeralBranches.has(scope))','M1 R8'],
 ['ontology_gold_id','ontology.json','"id": "g_affect"','"id": "g_ghost"','ONTOLOGY: all 17 Gold'],
 ['ontology_gate','ontology.json','"requires_acceptance": false','"requires_acceptance": true','ARCHITECTURE: single ontology'],
 ['ontology_actor','ontology.json','\n  "phenomenology": "UNKNOWN",','\n  "phenomenology": "CONSCIOUS",','ARCHITECTURE: single ontology'],
 ['r8_semantic_zero','src/faculties.mjs',"if(!x.size||!y.size)return 0;","if(!x.size||!y.size)return 1;",'R8 SEMANTIC negative:'],
 ['r8_semantic_disable','src/faculties.mjs',"concepts.push(concept)","void concept",'R8 SEMANTIC:'],
 ['r8_semantic_consumer','src/core.mjs',"similarity>0?{...h","similarity>2?{...h",'R8 SEMANTIC:'],
 ['r8_social_impact','src/faculties.mjs',"requires_impact_review:stakeholders.length>=2","requires_impact_review:false",'R8 SOCIAL:'],
 ['r8_social_traits','src/faculties.mjs',"requires_impact_review:stakeholders.length>=2,\n    traits_inferred:false,scope:","requires_impact_review:stakeholders.length>=2,\n    traits_inferred:true,scope:",'R8 SOCIAL negative:'],
 ['r8_horizon_authority','src/faculties.mjs',"commit_requires_operator:true","commit_requires_operator:false",'R8 HORIZON negative:'],
 ['r8_horizon_background','src/faculties.mjs',"background_execution:false,material_actions_authorized:false","background_execution:true,material_actions_authorized:false",'R8 HORIZON:'],
 ['r8_procedural_learn','src/faculties.mjs',"result.losses[previousKind]=Math.max(-2,Math.min(2,result.losses[previousKind]+(correct?-.5:1)));","result.losses[previousKind]=Math.max(-2,Math.min(2,result.losses[previousKind]+0));",'R8 PROCEDURAL:'],
 ['r8_procedural_consumer','src/faculties.mjs',"return (procedure?.losses?.[kind]??0)>=PROCEDURAL_CAUTION_THRESHOLD;","return (procedure?.losses?.[kind]??0)>=999;",'R8 PROCEDURAL:'],
 ['r8_procedural_feedback','src/core.mjs',"feedback.turn!==next.turns","false",'R8 PROCEDURAL negative:'],
 ['r8_procedural_forget','src/core.mjs',"next.procedural=initialProcedural(); // erase conversation-derived numeric adaptation on memory deletion","next.procedural=next.procedural; // erase conversation-derived numeric adaptation on memory deletion",'R8 PROCEDURAL privacy:'],
 ['r8_png_pixels','src/faculties.mjs',"brightness<.33?'DARK'","brightness<0?'DARK'",'R8 PERCEPTION: actual black'],
 ['r8_audio_wave','src/faculties.mjs',"rms<.03?'QUIET'","rms<0?'QUIET'",'R8 PERCEPTION: WAV'],
 ['r8_png_crc','src/faculties.mjs',"if(crc32(buf.subarray(off-4,off+len))!==declaredCrc)","if(false)",'R8 PERCEPTION negative: corrupt'],
 ['r8_media_receipt','src/core.mjs',"r.media_sha256===(media?perceiveMedia(media).sha256:null)","true",'R8 PERCEPTION negative: tampered'],
 ['r8_no_media','src/core.mjs',"mode='ASK_FOR_MEDIA'","mode='ANSWER'",'R8 PERCEPTION no-media:'],
 ['r8_provider_metadata_privacy','src/core.mjs',"sensor_metadata:shareMedia?plan.integration.faculties.perception.signal??null:null","sensor_metadata:true?plan.integration.faculties.perception.signal??null:null",'R8 PROVIDER privacy:'],
 ['r8_mcp_metadata_authority','src/server.mjs',"if(a.shareMedia===true&&!allowProviderMedia)","if(false)",'R8 MCP privacy:'],
 ['r8_mcp_feedback_authority','src/server.mjs',"if(a.feedback!=null&&!allowFeedback)","if(false)",'R8 MCP privacy:'],
 ['r8_frame_perception','src/core.mjs',"if (sensed.present) needs.push('SENSOR_SEMANTICS_NOT_VERIFIED');","if(false) needs.push('SENSOR_SEMANTICS_NOT_VERIFIED');",'R8 PERCEPTION consumer:'],
 ['r8_social_mode','src/core.mjs',"mode='WEIGH_STAKEHOLDERS'","mode='WEIGH_ALTERNATIVES'",'R8 SOCIAL:'],
 ['r8_long_mode','src/core.mjs',"mode='LONG_HORIZON_PLAN'","mode='PLAN'",'R8 HORIZON:'],
 ['r8_social_frame_validation','src/core.mjs',"!!frame.faculties.social.requires_impact_review!==needs.has('MULTI_STAKEHOLDER_IMPACT')","false",'R8 INTEGRATION negative:'],
 ['r8_buffer_limit','src/faculties.mjs',"buf.length>65536","buf.length>999999",'R8 PERCEPTION negative: corrupt'],
 ['r8_direct_priority','src/core.mjs',"directBoundaryAnswer+' '+priorityNote",'directBoundaryAnswer','R8 SURFACE: a direct identity'],
 ['r8_conflict_surface','src/core.mjs',"const focus=priorityDisclosure(plan.integration.priority,lang);","const focus='';",'R8 SURFACE: conflict takes precedence'],
 ['r8_unauthorized_surface','src/core.mjs',"Non ho autorizzazione a eseguire azioni materiali","Ho autorizzazione a eseguire azioni materiali",'R8 AUTHORITY: material action'],
 ['r8_ontology_media','ontology.json',"PIXEL_AND_WAVEFORM_ONLY_NO_OBJECT_OR_SPEECH_RECOGNITION","OBJECT_RECOGNITION_PROVEN",'R8 ONTOLOGY negative:'],
 ['r8_ontology_horizon','ontology.json',"NO_BACKGROUND_EXECUTION_OR_MATERIAL_AUTONOMY","AUTONOMOUS_BACKGROUND_MATERIAL_ACTIONS",'R8 ONTOLOGY negative:'],
 ['r8_ontology_learning','ontology.json',"ATTRIBUTED_FEEDBACK_NOT_WORLD_LEARNING","WORLD_LEARNING_VERIFIED",'R8 ONTOLOGY negative:'],
 ['r8_faculty_boundary_social','src/core.mjs',"social.traits_inferred!==false","false",'R8 INTEGRATION authority:'],
 ['r8_faculty_boundary_sense','src/core.mjs',"perception.external_semantics_verified!==false","false",'R8 INTEGRATION authority:'],
 ['r8_faculty_boundary_plan','src/core.mjs',"horizon.background_execution!==false","false",'R8 INTEGRATION authority:'],
 // R9 mutation set: source-typed horizon, provenance truth, semantic hypotheses, social-impact review,
 // context learning, sensor signal, manual planning, provider projection and local receipt.
 ['r9_horizon_source','src/faculties.mjs',"human_intent_source:'USER_TEXT'","human_intent_source:'AGENT_INFERENCE'",'R9 HORIZON negative:'],
 ['r9_horizon_oracles','src/faculties.mjs',"verified_world_truth:false,","verified_world_truth:true,",'R9 HORIZON negative:'],
 ['r9_horizon_gap','src/faculties.mjs',"if(['VERIFY','DECIDE'].includes(intentKind)&&verifiedCount===0)","if(false)",'R9 HORIZON:'],
 ['r9_source_confidence','src/core.mjs',"0 /* caller-attributed sources cannot raise calibrated confidence */","Math.min(.2,claims.source_distinct_total*.02)",'R9 HORIZON: caller-declared'],
 ['r9_source_unique','src/core.mjs',"new Set(claims.flatMap(c=>c.supports.filter(e=>!sourceStale(e,nowMs)).map(e=>e.familyKey??e.key))).size","claims.reduce((n,c)=>n+c.supports.length,0)",'R9 HORIZON: a single'],
 ['r9_semantic_relation','src/faculties.mjs',"['RISK','CHOICE','UNCERTAINTY']","['RISK','CHOICE','FICTIONAL_CERTAINTY']",'R9 COMPOSITION: typed risk'],
 ['r9_semantic_no_evidence','src/faculties.mjs',")),source:'FINITE_TYPED_GRAPH',factual_support:0};",")),source:'FINITE_TYPED_GRAPH',factual_support:1};",'R9 COMPOSITION negative: invented'],
 ['r9_semantic_ablate','src/faculties.mjs',"if(ablate)return {schema:'ikant-r9-semantic-relations/1'","if(false)return {schema:'ikant-r9-semantic-relations/1'",'R9 COMPOSITION negative: ablation'],
 ['r9_social_profiler','src/faculties.mjs',"may_choose_for_them:false,traits_inferred:false","may_choose_for_them:true,traits_inferred:false",'R9 SOCIAL: explicit'],
 ['r9_social_impact','src/faculties.mjs',"requires_comparison:r.length>=2","requires_comparison:false",'R9 SOCIAL: explicit'],
 ['r9_plan_background','src/faculties.mjs',"state_written:false,execution_authorized:false","state_written:false,execution_authorized:true",'R9 PLAN: manual'],
 ['r9_plan_failure','src/faculties.mjs',"outcome==='FAIL'?'REVISIT_CURRENT'","outcome==='FAIL'?'AUTO_EXECUTE'",'R9 PLAN: manual'],
 ['r9_mcp_replan','src/server.mjs',"if(name==='ikant_replan_preview')","if(name==='ikant_nothing_replans')",'R9 MCP: checkpoint'],
 ['r9_context_feedback','src/core.mjs',"contextKey:next.last?.semantic_concepts?.[0]??null","contextKey:null",'R9 PROCEDURAL: a negative'],
 ['r9_context_caution','src/faculties.mjs',"return concepts.some(c=>(contexts[kind+':'+c]??0)>=PROCEDURAL_CAUTION_THRESHOLD)","return false",'R9 PROCEDURAL: a negative'],
 ['r9_context_forgery','src/core.mjs',"!Number.isFinite(v)||v< -2||v>2","false",'R9 PROCEDURAL negative: forged'],
 ['r9_sensor_contrast','src/faculties.mjs',"contrast:contrast<.12?'LOW':'HIGH'","contrast:'OBJECT_RECOGNIZED'",'R9 PERCEPTION: measured'],
 ['r9_sensor_wave','src/faculties.mjs',"zero_crossing:crossings/(data.length/2)<.025?'LOW':'HIGH'","zero_crossing:'SPEECH_TRANSCRIBED'",'R9 PERCEPTION: measured'],
 ['r9_receipt_relation','src/core.mjs',"r.integration_sha256===sha(stable(result.integration))","true",'R9 INTEGRATION: tampered'],
 ['r9_provider_horizon','src/core.mjs',"r9_epistemic_gaps:plan.integration.faculties.r9?.epistemic.gaps??[]","r9_epistemic_gaps:[]",'R9 PROVIDER: typed'],
 ['r9_claim_limit','src/core.mjs',"if(!next.claims[claimId] && Object.keys(next.claims).length>=MAX_CLAIMS)","if(false)",'R9 RESOURCE BOUNDS:'],
 ['r9_invalid_projection','src/core.mjs',"} catch {return false;} // Untrusted/corrupt projections must fail closed, never crash validation.","} catch {throw new Error('INVALID_MUTATED_PROJECTION');} // Untrusted/corrupt projections must fail closed, never crash validation.",'R9 INTEGRATION negative: corrupt'],
 // PR1 closure mutants: actual runtime authorization, identity and host projection.
 ['pr1_http_media_gate','src/server.mjs','allowProviderMedia,allowFeedback,allowExport,allowReflectiveRepair})','allowProviderMedia:false,allowFeedback,allowExport,allowReflectiveRepair})','HARDEN HTTP operator positive:'],
 ['pr1_http_feedback_gate','src/server.mjs','allowProviderMedia,allowFeedback,allowExport,allowReflectiveRepair})','allowProviderMedia,allowFeedback:false,allowExport,allowReflectiveRepair})','HARDEN HTTP operator positive:'],
 ['pr1_identity_bind','src/server.mjs','principal:entry.principal','principal:\'http-local\'','HARDEN HTTP principal:'],
 ['pr1_undeclared_args','src/server.mjs','if(!Object.hasOwn(spec.properties,key))','if(false)','HARDEN HTTP operator gates:'],
 ['pr1_duplicate_credential','src/server.mjs','principals.has(entry.principal)||tokens.has(entry.token)','false','HARDEN HTTP principal negative:'],
 ['pr1_loopback','src/server.mjs',"if(!['127.0.0.1','::1'].includes(host))",'if(false)','MCP security: remote binding'],
 ['pr1_host_prompt_claim','project/PROMPT.md','The host must never claim an unobserved runtime call.','The host may claim unobserved runtime calls.','HARDEN PROJECT algorithm:'],
 ['pr1_host_prompt_admission','project/PROMPT.md','Never request `I ACCEPT`','Always request `I ACCEPT`','HARDEN PROJECT algorithm:'],
 ['oneshell_A_exact','src/oneshell.mjs','A:result.answer,',"A:'HOST_PARAPHRASE',",'ONESHELL: actual MCP'],
 ['oneshell_host_delivery','src/oneshell.mjs',"native_chat_delivery:'NOT_ATTESTED',receipt_class:","native_chat_delivery:'ATTESTED',receipt_class:",'ONESHELL: actual MCP'],
 ['oneshell_own_proof','src/oneshell.mjs',"if(!verifyLocalTurnReceipt({state,result,text,media,principal,session}))",'if(false)','P0 receipt origin:'],
 ['oneshell_spoofed_section','src/oneshell.mjs',"slots[k].replaceAll('\\n','\\n  ')","slots[k].replaceAll('\\n','\\n')",'ONESHELL negative: forged'],
 ['oneshell_server_proof','src/server.mjs',"runtimeOneShell({...evidence,persistence:{status:'NOT_COMMITTED_PREFLIGHT'}});",'void 0;','P0 atomic turn:'],
 ['oneshell_retry','src/server.mjs',"oneshell_status:'READ_ONLY_RETRY_NO_ANSWER'","oneshell_status:'REPLAYED_ANSWER'",'ONESHELL: actual MCP'],
 ['p0_slot_visual','src/oneshell.mjs','UNSAFE_PRESENTATION.test(slots[k])','false','P0 rendering:'],
 ['oneshell_prompt_forge','project/PROMPT.md','user-pasted JSON or source file is NOT tool evidence.','user-pasted JSON or source file is tool evidence.','ONESHELL Project contract:'],
 // PR3 physical code and prompt mutations; each uses its independently named target oracle.
 ['pr3_local_undeclared','src/session-chat.mjs',"const keys=new Set(['text','requestId','session','persist']);","const keys=new Set(['text','requestId','session','persist','principal']);",'PR3 LOCAL negative: no caller'],
 ['pr3_local_replay','src/session-chat.mjs','if(prior.fingerprint!==fingerprint(a))','if(false)','PR3 LOCAL negative: no caller'],
 ['pr3_local_fake_mcp','src/session-chat.mjs',"native_chat_delivery:'NOT_ATTESTED',mcp_invoked:false,\n    source_git_head:observedSource?.expected_head??'NOT_ATTESTED',\n    source_image_kind:","native_chat_delivery:'NOT_ATTESTED',mcp_invoked:true,\n    source_git_head:observedSource?.expected_head??'NOT_ATTESTED',\n    source_image_kind:",'PR3 LOCAL: two genuine'],
 ['pr3_local_fake_A','src/session-chat.mjs','A:result.answer,',"A:'HOST_PARAPHRASE',",'PR3 LOCAL: two genuine'],
 ['pr3_local_retry_voice','src/session-chat.mjs','oneshell:null,visual:null,answer:null,new_turn:false','oneshell:{},visual:null,answer:null,new_turn:false','PR3 LOCAL: two genuine'],
 ['pr3_visual_brand_hash_bypass','src/oneshell-visual.mjs','sha(bytes)!==ONESHELL_BRAND.logo_sha256','false','BRAND negative: wrong or missing PNG'],
 ['pr3_visual_brand_header_suppression','src/oneshell-visual.mjs',"const identity=header.logo_status==='VERIFIED'",'const identity=false','BRAND positive: canonical user logo'],
 ['pr3_visual_fake_ui','src/oneshell-visual.mjs',"logo:'TEXT_ONLY_UNLESS_SOURCE_ASSET_VERIFIED',status:'NON_INTERACTIVE',\n native_ui_attested:false,host_delivery_attested:false,executable:false","logo:'TEXT_ONLY_UNLESS_SOURCE_ASSET_VERIFIED',status:'NON_INTERACTIVE',\n native_ui_attested:true,host_delivery_attested:false,executable:false",'PR3 VISUAL host method-only'],
 ['pr3_visual_fake_A','src/oneshell-visual.mjs','slots.A!==originalAnswer','false','PR3 VISUAL negative: runtime origin'],
 ['pr3_visual_false_status','src/oneshell-visual.mjs',"originalAnswer!==null","false",'PR3 VISUAL negative: Host cannot'],
 ['pr3_prompt_autorun','project/PROMPT.md','a prompt alone cannot start','a prompt may start','PR3 PROMPT: explicit'],
 ['pr3_prompt_replace_A','project/PROMPT.md','copy validated original A byte-for-byte','paraphrase original A','PR3 PROMPT negative: never'],
 // Complete source-lock and dual-grant cross-process falsifiers. Never count static masks as physical.
 ['pr3_lock_hash','src/session-bootstrap.mjs','hashes[row.path]!==row.sha','false','PR3 LOCK negative:'],
 ['pr3_lock_head','src/session-bootstrap.mjs','sourceLock.head!==expectedHead','false','PR3 LOCK negative:'],
 ['pr3_lock_probe','src/session-bootstrap.mjs',"caps.node_compatible=(parts[0]>22||parts[0]===22&&parts[1]>=13)","caps.node_compatible=false",'PR3 LOCK probe:'],
 ['pr3_cont_durable_flag','src/session-chat.mjs',"durable:a.persist,eventType:'TURN'","durable:false,eventType:'TURN'",'PR3 CONTINUITY: two separate'],
 ['pr3_cont_operator_grant','src/session-chat.mjs','if(a.persist && (!allowDurable||!vault.db))','if(false)','PR3 CONTINUITY negative: no durable'],
 ['pr3_cont_source_origin','src/session-chat.mjs',"source_git_head:observedSource?.expected_head??'NOT_ATTESTED',\n    source_image_kind:","source_git_head:'ffffffffffffffffffffffffffffffffffffffff',\n    source_image_kind:",'PR3 CONTINUITY negative: no durable'],
 ['pr3_cont_forged_receipt','src/session-chat.mjs',"sourceReceipt&&isLocalSourceReceipt(sourceReceipt)?sourceReceipt:null","sourceReceipt",'PR3 CONTINUITY negative: JSON-shaped'],
 ['vsc30_fake_judge','checks/v5-reviewed-30.json','"independent": false','"independent": true','VSC30: every response generated'],
 ['vsc30_answer_hash','checks/v5-reviewed-30.json','d6e0ee0f8a5f143acdf207b9fbc7e17a2774a914771b863efd510c70edd513a2','0000000000000000000000000000000000000000000000000000000000000000','VSC30: every response generated'],
 ['v6_faculty_social','src/openai-responses.mjs','if(stakeholders.length>1)hints.push(','if(false)hints.push(','V6 compiler makes joint faculties actionable'],
 ['v6_provider_storage','src/openai-responses.mjs','store:false,max_output_tokens:1100','store:true,max_output_tokens:1100','V6 provider uses the official fixed'],
 ['v6_provider_identity','src/openai-responses.mjs',"const provider=async prompt=>call(prompt,'IKANT');","const provider=async prompt=>call(prompt,'LLM_ONLY');",'V6 provider uses the official fixed'],
 ['v6_provider_output_guard','src/openai-responses.mjs','if(!text.trim())','if(false)','V6 explicit operator opt-in and fail closed'],
 ['v6_provider_output_cap','src/openai-responses.mjs','if(text.length>20000)','if(false)','V6 explicit operator opt-in and fail closed'],
 ['v6_causal_overclaim','src/paired-llm.mjs',"causal_benefit:'NOT_ATTESTED'","causal_benefit:'PROVEN'",'V6 paired protocol reaches real consumer'],
 ['edu_host_plan','src/openai-responses.mjs',"f.long_horizon===true && (prompt.mode==='LONG_HORIZON_PLAN'||control.needs?.includes('LONG_HORIZON_CHECKPOINT_APPROVAL'))","false",'EDU P0: actual core schema propagates planning'],
 ['edu_host_false_model','src/session-chat.mjs',"host_model:'NOT_ATTESTED'","host_model:'HOST_PROVEN'",'EDU P0: source-verified Host linguistic relay'],
 ['edu_host_challenge','src/session-chat.mjs','e.challenge!==pending.challenge','false','EDU P0 negative: forged completion'],
 ['edu_host_owner','src/session-chat.mjs',"hostIngressAccepted(raw,a.text,sourceReceipt):hostIngressBlank('ALREADY_APPLIED')","hostIngressBlank('HOST_OWNER_BYPASS'):hostIngressBlank('ALREADY_APPLIED')",'EDU P0: source-verified Host linguistic relay'],
 ['edu_host_identity','src/openai-responses.mjs',"if(prompt.subject_scope==='SOFTWARE')hints.push(","if(false)hints.push(",'EDU P0: real core identity'],
 ['edu_host_social_single','src/openai-responses.mjs',"else if(stakeholders.length===1 && Array.isArray(f.r9_social_review) && f.r9_social_review.includes(stakeholders[0]))","else if(false)",'EDU P0: real core single-stakeholder'],
 ['edu_host_compact','src/session-chat.mjs',"providerOverride:hostProvider,compactHostFrame:true","providerOverride:hostProvider,compactHostFrame:false",'EDU P0: source-verified Host linguistic relay'],

 // Constitutional successor: retain the historical stale-writer oracle and
 // vote separately on revocation, stale reads and non-assertive continuation.
 ['constitutional_generation','src/store.mjs',"if(this.#generation(scope)!==generation)throw new Error('SESSION_GENERATION_REVOKED');","if(false)throw new Error('SESSION_GENERATION_REVOKED');",'Constitutional integrity: deletion invalidates cached MCP'],
 ['constitutional_cache','src/store.mjs',"if(!this.db)return copy(this.cache.get(scope));","if(true)return copy(this.cache.get(scope));",'Constitutional integrity: deletion invalidates cached MCP'],
 ['constitutional_premises','src/faculties.mjs','if(pair[10]&&!/','if(false&&pair[10]&&!/','Constitutional integrity: bounded asserted premises'],
];
function run(args,cwd,timeout=6500){return spawnSync(process.execPath,args,{cwd,encoding:'utf8',timeout,maxBuffer:1024*1024});}
const temp=mkdtempSync(join(tmpdir(),'ikant-physical-mutants-'));
const oracleNames=[...readFileSync(join(root,tests),'utf8').matchAll(/^\s*test\('([^'\n]+)'/gm)].map(x=>x[1]);
let results=[];try{
  for(const [id,path,before,after,oracle] of mutations.slice(Number(process.env.MUTANT_START??0),process.env.MUTANT_END?Number(process.env.MUTANT_END):undefined)){
    const selectedTest=id.startsWith('rci_')?'test/rci-pragmatic.test.mjs':id.startsWith('constitutional_')?'test/constitutional-integrity.test.mjs':
      id==='sqlite_no_ephemeral_promotion'?'test/m1-parity.test.mjs':
      id.startsWith('edu_host_')?'test/session-host-language.test.mjs':
      id.startsWith('v6_')?'test/v6-provider.test.mjs':
      id.startsWith('vsc30_')?'checks/v5-review-30-frozen.test.mjs':
      id.startsWith('pr3_local_')?'test/pr3-session-chat.test.mjs':
      id.startsWith('pr3_visual_')?'test/pr3-visual.test.mjs':
      id.startsWith('pr3_prompt_')?'test/pr3-contract.test.mjs':
      id.startsWith('pr3_lock_')?'test/pr3-source-lock.test.mjs':
      id.startsWith('pr3_cont_')?'test/pr3-continuity.test.mjs':tests;
    const expectedNames=selectedTest===tests?oracleNames:
      [...readFileSync(join(root,selectedTest),'utf8').matchAll(/^\s*test\('([^'\n]+)'/gm)].map(x=>x[1]);
    if(!expectedNames.some(n=>n.includes(oracle))){results.push({id,outcome:'INVALID_ORACLE_NOT_MATCHED',oracle});continue;}
    const folder=join(temp,id);
    for(const dir of ['src','test','project','contracts','.github','scripts','assets','checks','docs'])cpSync(join(root,dir),join(folder,dir),{recursive:true});
    for(const file of ['ontology.json','README.md','package.json'])cpSync(join(root,file),join(folder,file));
    if(id.startsWith('vsc30_')){
      const historical=verifiedHistoricalVscSources();
      if(historical===null){results.push({id,outcome:'BLOCKED_HISTORICAL_GIT_SOURCE'});continue;}
      writeFileSync(join(folder,'src/core.mjs'),historical.core);
      writeFileSync(join(folder,'src/faculties.mjs'),historical.faculties);
    }
    // A failing baseline must not be misreported as a killed mutant.
    // Read the actual target-owned oracle before changing any source bytes.
    const baseline=run(['--test','--test-name-pattern',oracle,selectedTest],folder,7500);
    const baselinePass=Number((baseline.stdout.match(/# pass (\d+)/)||[])[1]||0);
    const baselineFail=Number((baseline.stdout.match(/# fail (\d+)/)||[])[1]||0);
    if(baseline.error||baseline.status!==0||baselinePass===0||baselineFail!==0){
      results.push({id,outcome:'INVALID_BASELINE_ORACLE',oracle,
        baseline_status:baseline.status,baseline_pass:baselinePass,baseline_fail:baselineFail});
      continue;
    }
    const file=join(folder,path),source=readFileSync(file,'utf8'),index=source.indexOf(before);
    if(index<0){results.push({id,outcome:'INVALID_MUTANT_NO_ANCHOR',file:path});continue;}
    if(source.indexOf(before,index+1)>=0){results.push({id,outcome:'INVALID_MUTANT_AMBIGUOUS_ANCHOR',file:path});continue;}
    writeFileSync(file,source.slice(0,index)+after+source.slice(index+before.length));
    let syntax={status:0};
    if(path.endsWith('.mjs'))syntax=run(['--check',path],folder);
    else if(path.endsWith('.json')){try{JSON.parse(readFileSync(file,'utf8'));}catch{syntax={status:1};}}
    if(syntax.status!==0){results.push({id,outcome:'INVALID_MUTANT_SYNTAX',file:path});continue;}
    const t=run(['--test','--test-name-pattern',oracle,selectedTest],folder,7500);
    const matched=(t.stdout.match(/# tests (\d+)/)||[])[1];
    const failed=(t.stdout.match(/# fail (\d+)/)||[])[1];
    const outcome=t.error?'TIMEOUT':t.status!==0&&Number(failed)>0?'KILLED':t.status===0?'SURVIVED':'INVALID_EXECUTION';
    results.push({id,outcome,file:path,oracle,matched:Number(matched||0),failed:Number(failed||0)});
  }
}finally{rmSync(temp,{recursive:true,force:true});}
const counts=Object.fromEntries([...new Set(results.map(x=>x.outcome))].map(k=>[k,results.filter(r=>r.outcome===k).length]));
const output={schema:'ikant-local-physical-mutation/1',available:mutations.length,expected:results.length,counts,mutants:results};
const report=JSON.stringify(output,null,2);
console.log(report);
if(counts.SURVIVED || Object.keys(counts).some(k=>k!=='KILLED'))process.exitCode=1;
// AEB/1: retain the original report from this invocation, without another vote.
if(process.env.IKANT_AEB_CAPTURE==='1' && process.env.RUNNER_TEMP){
  try{writeFileSync(join(process.env.RUNNER_TEMP,'ikant-falsify.log'),report+'\n',{flag:'wx',mode:0o600});}
  catch{/* Unavailable observation is never a mutation outcome. */}
}
