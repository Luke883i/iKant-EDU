// Rerates stored actual outputs on a second explicitly bilingual, authored
// obligation oracle. Original judgments are preserved, not overwritten.
// This is a local audit of observable obligations, not a human usefulness rating.
import {readFileSync,writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {diagnostic} from './lab.mjs';
const input=JSON.parse(readFileSync(process.env.INPUT??new URL('./native-results.json',import.meta.url)));
const phrases={
 conflict:['Attributed evidence conflicts','Le evidenze attribuite sono in conflitto'],
 fresh:['A time-sensitive source is stale','Una fonte temporale e scaduta'],
 social:['Stakeholder interests need separate review','Gli interessi dei diversi stakeholder richiedono valutazione separata'],
 checkpoint:['The long-horizon plan proposes checkpoints','Il piano di lungo periodo propone checkpoint'],
 authorization:['without effective human authorization','senza consenso umano effettivo'],
 criteria:['needs criteria and independent evidence','Mancano criteri e prove indipendenti'],
 missingMedia:['No media bytes were supplied','Non e stato fornito alcun file multimediale'],
 sensor:['No object recognition, speech transcription','no object or speech recognition is claimed','Non riconosco oggetti o parole'],
 recallMissing:['No relevant memory is available','Non ho trovato un ricordo pertinente'],
 procedural:['procedure has error feedback','La procedura ha ricevuto feedback di errore'],
 memory:['service atlas uses relay'],tradeoff:['TRADEOFF'],uncertainty:['UNCERTAINTY']};
const spec={
 'tradeoff-options':{must:['tradeoff','uncertainty'],decision:'WEIGH_ALTERNATIVES'},'tradeoff-choice':{must:['tradeoff','uncertainty'],decision:'WEIGH_ALTERNATIVES'},
 'conflict-plan':{must:['conflict','fresh','social','checkpoint','authorization']},'social-decision':{must:['social','criteria']},simple:{must:[]},
 'media-missing':{must:['missingMedia']},media:{must:['sensor']},recall:{must:['memory'],decision:'RECALL_WITH_CONTEXT'},'recall-empty':{must:['recallMissing'],decision:'ASK_FOR_CONTEXT'},
 'learning-cost':{must:['procedural']},'learning-risk':{must:[],forbid:['procedural']},action:{must:['authorization']}};
const norm=x=>x.toLowerCase(),has=(answer,k)=>phrases[k].some(x=>norm(answer).includes(norm(x)));
export function assess(c,o){const missing=c.must.filter(k=>!has(o.answer,k)),forbidden=(c.forbid??[]).filter(k=>has(o.answer,k));const decisionFail=!!c.decision&&o.decision!==c.decision;return {missing,forbidden,decisionFail,pass:!missing.length&&!forbidden.length&&!decisionFail};}
const rows=input.diagnostics.map(r=>{const base=assess(spec[r.id],r.baseline),lesion=assess(spec[r.id],r.ablated),d=diagnostic(r.baseline,r.ablated);const classification=r.simulated?'NOT_QUALIFIED_PROVIDER_SIMULATED':base.pass&&!lesion.pass?'BENEFICIAL_ON_LOCAL_ORACLE':!base.pass&&lesion.pass?'HARMFUL_ON_LOCAL_ORACLE':base.pass&&lesion.pass?'PARITY_ON_LOCAL_ORACLE':'BOTH_FAIL_LOCAL_ORACLE';return {id:r.id,profile:r.profile,axis:r.axis,simulated:r.simulated,base,lesion,classification,dimensions:Object.keys(d.delta),wireChanged:r.wireChanged,answer_sha256:[r.baseline.answer,r.ablated.answer].map(s=>createHash('sha256').update(s).digest('hex')),english_request_italian_fallback:/^(Affronto|Ho misurato|Sono |Non )/.test(r.baseline.answer),original_score:r.baselineQuality};});
const local=rows.filter(x=>!x.simulated),sim=rows.filter(x=>x.simulated),summary={local_comparisons:local.length,provider_comparisons:sim.length,local_beneficial:local.filter(x=>x.classification==='BENEFICIAL_ON_LOCAL_ORACLE').length,local_harmful:local.filter(x=>x.classification==='HARMFUL_ON_LOCAL_ORACLE').length,local_parity:local.filter(x=>x.classification==='PARITY_ON_LOCAL_ORACLE').length,local_both_fail:local.filter(x=>x.classification==='BOTH_FAIL_LOCAL_ORACLE').length,unique_local_failures:[...new Set(local.filter(x=>!x.base.pass).map(x=>x.profile+':'+x.id))],language_mismatch_cases:[...new Set(local.filter(x=>x.english_request_italian_fallback).map(x=>x.profile+':'+x.id))],unique_simulated_answer_failures:[...new Set(sim.filter(x=>!x.base.pass).map(x=>x.profile+':'+x.id))],facets:Object.fromEntries([...new Set(rows.map(x=>x.axis))].map(k=>{const g=local.filter(x=>x.axis===k);return [k,{effects:g.filter(x=>x.dimensions.length).length,mode:g.filter(x=>x.dimensions.includes('decision')).length,quality_beneficial:g.filter(x=>x.classification==='BENEFICIAL_ON_LOCAL_ORACLE').length,quality_harmful:g.filter(x=>x.classification==='HARMFUL_ON_LOCAL_ORACLE').length}];}))};
const result={schema:'ikant-local-answer-diagnostic/1',scope:'SECOND_AUTHORED_BILINGUAL_OBLIGATION_ORACLE_NOT_INDEPENDENT_UTILITY',authority:0,external:'BLOCKED_EXTERNAL',summary,rows,findings:[{id:'choice',owner:'src/faculties.mjs::semanticConcepts',hypothesis:'Exact lexeme choice/choices recovers the bounded tradeoff relation; preserve unsupported compounds and unrelated cases.'},{id:'recall',owner:'src/core.mjs::understandIntent',hypothesis:'Explicit initial recall what I told you is a recall intent, not an EXPLAIN; preserve quoted, conditional and explanatory mentions.'},{id:'provider',owner:'src/core.mjs::resolveTurnResponse',hypothesis:'Prompt-directed duties can be omitted from actual provider answer; do not promote instruction to verified semantic delivery.'},{id:'explanation',owner:'src/core.mjs::scopedDialogueDecision',hypothesis:'Preserve the proof witness of the hypothetical result, not only its status; no extra solver invocation. Version historical receipts before any integration.'}]};writeFileSync(process.env.OUTPUT??new URL('./diagnostic-results.json',import.meta.url),JSON.stringify(result,null,2)+'\n');console.log(JSON.stringify(summary,null,2));
