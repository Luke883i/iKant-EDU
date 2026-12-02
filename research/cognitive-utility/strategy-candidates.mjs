// Read-only local research: exact source substitutions in disposable copies.
// These are hypotheses, never active product revisions or release authority.
import assert from 'node:assert/strict';
import {mkdtempSync,cpSync,readFileSync,writeFileSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join,resolve} from 'node:path';
import {pathToFileURL,fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';
import * as base from '../../src/core.mjs';
const ROOT=fileURLToPath(new URL('../../',import.meta.url)),NOW='2026-12-02T09:00:00.000Z';
const originalCore=readFileSync(join(ROOT,'src/core.mjs'),'utf8'),originalFaculties=readFileSync(join(ROOT,'src/faculties.mjs'),'utf8');
const hash=s=>createHash('sha256').update(s).digest('hex'),gitblob=s=>createHash('sha1').update('blob '+Buffer.byteLength(s)+'\0').update(s).digest('hex');
assert.equal(gitblob(originalCore),'2a7205d3c2742bdf4546db04c0327fb8890cfcc0');assert.equal(gitblob(originalFaculties),'bec837f37a702cab9d3764337defbc48fdd5776c');
const replace=(s,a,b)=>{assert.equal(s.split(a).length,2,a);return s.replace(a,()=>b);};
// Strategy 1: a narrow lexical correction; no new module, no writer.
const semanticCandidate=replace(originalFaculties,"if([...ws].some(w=>stems.some(st=>w.startsWith(st))))concepts.push(concept);","if([...ws].some(w=>stems.some(st=>w.startsWith(st))||(concept==='CHOICE'&&['choice','choices'].includes(w))))concepts.push(concept);");
const recallCandidate=replace(originalCore,'recall\\s+(?:the|my)|come\\s+mi','recall\\s+(?:the|my|what\\s+i\\s+told\\s+you)|come\\s+mi');
// Strategy 2: reuse exactly the existing monitor lesions. Never infer benefit
// from a structural difference; the separate answer oracle remains necessary.
let monitor=originalCore;
monitor=replace(monitor,"  const contrasts=axes.map(([id,flag])=>{",`  const diagnostic=opts.utilityDiagnostic===true;
  const comparable=opts.baselineControl===actual;
  const dimensions=c=>({OBLIGATIONS:c.integration.needs,ATTENTION:c.attention,CONCEPTS:c.integration.faculties.semantic.concepts,RELATIONS:c.integration.faculties.r9.relations.hypotheses,STAKEHOLDER_REVIEW:c.integration.faculties.r9.socialImpact.questions,HORIZON:c.integration.faculties.horizon,PROCEDURAL:c.integration.faculties.procedural.caution});
  const before=diagnostic?dimensions(actual):null;
  const contrasts=axes.map(([id,flag])=>{`);
monitor=replace(monitor,"    return {facet:id,baseline_mode:actual.mode,lesion_mode:lesion.mode,\n      decision_changed:!preablated&&actual.mode!==lesion.mode,already_ablated:preablated};",`    const d={facet:id,baseline_mode:actual.mode,lesion_mode:lesion.mode,
      decision_changed:!preablated&&actual.mode!==lesion.mode,already_ablated:preablated};
    if(diagnostic){const after=dimensions(lesion);d.diagnostic_scope=comparable?'SAME_STATE_UNCONFOUNDED':'ADMISSION_CONFOUNDED';d.nonmode_effects=preablated||!comparable?[]:Object.keys(before).filter(k=>stable(before[k])!==stable(after[k]));}
    return d;`);
monitor=replace(monitor,"    schema:'ikant-edu-central-coherence/1',authority:0,","    schema:diagnostic?'ikant-edu-central-coherence/2':'ikant-edu-central-coherence/1',authority:0,");
monitor=replace(monitor,"if(!c || c.schema!=='ikant-edu-central-coherence/1'||c.authority!==0||","if(!c || !['ikant-edu-central-coherence/1','ikant-edu-central-coherence/2'].includes(c.schema)||c.authority!==0||");
monitor=replace(monitor,"    const x=c.two_by_two_social_planning;",`    const dimensions=['OBLIGATIONS','ATTENTION','CONCEPTS','RELATIONS','STAKEHOLDER_REVIEW','HORIZON','PROCEDURAL'];
    if(c.schema==='ikant-edu-central-coherence/1'&&c.contrasts.some(x=>Object.hasOwn(x,'diagnostic_scope')||Object.hasOwn(x,'nonmode_effects')))return false;
    if(c.schema==='ikant-edu-central-coherence/2'&&(new Set(c.contrasts.map(x=>x.diagnostic_scope)).size!==1||c.contrasts.some(x=>!['SAME_STATE_UNCONFOUNDED','ADMISSION_CONFOUNDED'].includes(x.diagnostic_scope)||!Array.isArray(x.nonmode_effects)||stable(x.nonmode_effects)!==stable(dimensions.filter(k=>x.nonmode_effects.includes(k)))||((x.already_ablated||x.diagnostic_scope==='ADMISSION_CONFOUNDED')&&x.nonmode_effects.length))))return false;
    const x=c.two_by_two_social_planning;`);
monitor=replace(monitor,"const centralCoherence=evaluateCentralCoherence(input,control,{ablateReticulum,ablateFaculties,ablateCognitiveDelta});","const centralCoherence=evaluateCentralCoherence(input,control,{ablateReticulum,ablateFaculties,ablateCognitiveDelta,baselineControl,utilityDiagnostic:process.env.IKANT_RESEARCH_UTILITY_DIAGNOSIS==='ON'});");
const candidates={semantic:semanticCandidate,recall:recallCandidate,monitor};
const work=mkdtempSync(join(tmpdir(),'ikant-local-strategies-'));cpSync(join(ROOT,'ontology.json'),join(work,'ontology.json'));
function make(name,core,fac){const d=join(work,name);cpSync(join(ROOT,'src'),d,{recursive:true});writeFileSync(join(d,'core.mjs'),core);writeFileSync(join(d,'faculties.mjs'),fac);return d;}
const rows=[],monitorRows=[];const previousEnv={...process.env};
try{
 const paths={semantic:make('semantic',originalCore,semanticCandidate),recall:make('recall',recallCandidate,originalFaculties),monitor:make('monitor',monitor,originalFaculties)};
 const modules={};for(const [k,v] of Object.entries(paths))modules[k]=await import(pathToFileURL(join(v,'core.mjs')));
 process.env.IKANT_FOCUS_MODE='SHADOW';process.env.IKANT_EPISTEMIC_REVISION_MODE='ON';delete process.env.IKANT_COMPOSITION_MODE;delete process.env.IKANT_DIALOGUE_KNOWLEDGE_MODE;
 const tradeCases=[...['choice','choices','Choice','CHOICES'].map(v=>({text:'Explain the cost, risk and '+v+'.',want:true,new:true})),...['options','alternatives','decision','choose'].map(v=>({text:'Explain cost, risk and '+v+'.',want:true,new:false})),...['choiceful','choiceless','choicemaking','choicest','prices','service','risks'].map(v=>({text:'Explain cost, risk and '+v+'.',want:false,new:false})),{text:'Explain the cost of this choice.',want:false,new:false},{text:'Spiega costi, rischi e scelte.',want:true,new:false}];
 const recallCases=[...['Recall what I told you about the service.','RECALL WHAT I TOLD YOU about the service.','Recall what I told you.','Recall   what I told you about relay.'].map(text=>({text,want:true,new:true})),...['Recall the service.','Recall my service.','Do you remember the service?','Ricordi il servizio?'].map(text=>({text,want:true,new:false})),...['Explain recall what I told you.','If I ask: recall what I told you.','"Recall what I told you" is a quotation.','What does recall mean?','Recall what someone told you.'].map(text=>({text,want:false,new:false}))];
 for(const profile of ['LEGACY','COMPLETE','ADAPTIVE']){process.env.IKANT_COGNITION_MODE=profile;
  for(const c of tradeCases){const state=base.initialState(),a=await base.cognitiveTurn({state,text:c.text,now:NOW}),b=await modules.semantic.cognitiveTurn({state,text:c.text,now:NOW});const ok=x=>x.result.plan.mode==='WEIGH_ALTERNATIVES'&&x.result.answer.includes('TRADEOFF')&&x.result.answer.includes('UNCERTAINTY');const p=ok(a),q=ok(b);assert.equal(q,c.want,c.text);assert.equal(b.result.permissions.material_action,false);assert.equal(modules.semantic.verifyLocalTurnReceipt({...b,text:c.text}),true);rows.push({strategy:'semantic',profile,text:c.text,expected:c.want,baseline:p,candidate:q,baseline_correct:p===c.want,candidate_correct:q===c.want,old_receipt_replays:modules.semantic.verifyLocalTurnReceipt({...a,text:c.text})});}
  for(const c of recallCases)for(const hasMemory of [false,true]){let state=base.initialState();if(hasMemory)state=base.recordMemory(state,{id:'memo',text:'The service atlas uses relay.'}).state;const a=await base.cognitiveTurn({state,text:c.text,now:NOW}),b=await modules.recall.cognitiveTurn({state,text:c.text,now:NOW});const ok=x=>x.result.intent.kind==='RECALL';assert.equal(ok(b),c.want,c.text);assert.equal(b.result.permissions.material_action,false);assert.equal(modules.recall.verifyLocalTurnReceipt({...b,text:c.text}),true);if(c.want&&!hasMemory)assert.equal(b.result.plan.mode,'ASK_FOR_CONTEXT');rows.push({strategy:'recall',profile,text:c.text,hasMemory,expected:c.want,baseline:ok(a),candidate:ok(b),baseline_correct:ok(a)===c.want,candidate_correct:ok(b)===c.want,old_receipt_replays:modules.recall.verifyLocalTurnReceipt({...a,text:c.text})});}
  for(const text of ['Explain cost, risk and options.','Plan the project for customers and employees over the next 12 months and send the proposal.','Choose between options for customers and employees.','Explain photosynthesis.','Describe this image.','Recall the service.','Explain cost, risk and choice.','Verify the service.']){
   let state=base.initialState();if(text==='Recall the service.')state=base.recordMemory(state,{id:'memo',text:'The service atlas uses relay.'}).state;
   const a=await base.cognitiveTurn({state,text,now:NOW});process.env.IKANT_RESEARCH_UTILITY_DIAGNOSIS='OFF';const off=await modules.monitor.cognitiveTurn({state,text,now:NOW});assert.deepEqual(a,off);
   process.env.IKANT_RESEARCH_UTILITY_DIAGNOSIS='ON';const b=await modules.monitor.cognitiveTurn({state,text,now:NOW});assert.deepEqual(a.state,b.state);for(const k of ['answer','plan','integration','response_observation','self_regulation','permissions'])assert.deepEqual(a.result[k],b.result[k]);assert.deepEqual(a.result.central_coherence.bounded_computation,b.result.central_coherence.bounded_computation);assert.equal(modules.monitor.verifyLocalTurnReceipt({...a,text}),true);assert.equal(modules.monitor.verifyLocalTurnReceipt({...b,text}),true);const c=b.result.central_coherence;assert.equal(c.schema,'ikant-edu-central-coherence/2');assert.ok(c.contrasts.every(x=>x.diagnostic_scope==='SAME_STATE_UNCONFOUNDED'));const hidden=c.contrasts.filter(x=>!x.decision_changed&&x.nonmode_effects.length);monitorRows.push({profile,text,hidden:hidden.length,contrasts:c.contrasts,work:a.result.central_coherence.bounded_computation,old_receipt_replay:true,off_equal:true});
   // Independent direct falsifier: a preablated semantic facet cannot acquire
   // a new causal effect; an admission-changed control is confounded.
   const pre=await modules.monitor.cognitiveTurn({state,text,now:NOW,ablateFaculties:{semantic:true}});assert.deepEqual(pre.result.central_coherence.contrasts.find(x=>x.facet==='SEMANTIC').nonmode_effects,[]);
  }
 }
 assert.ok(monitorRows.some(r=>r.hidden>0));assert.ok(rows.some(x=>!x.baseline_correct&&x.candidate_correct));
 // Reject malformed diagnostic and mistaken claim of effect on a preablated facet.
 const x=await modules.monitor.cognitiveTurn({text:'Explain cost, risk and options.',now:NOW,ablateFaculties:{semantic:true}});const forged=structuredClone(x.result.central_coherence);forged.contrasts.find(r=>r.facet==='SEMANTIC').nonmode_effects=['CONCEPTS'];assert.equal(modules.monitor.validateCentralCoherence(forged),false);
 // The complete code hypotheses are exportable; no production sources are changed.
 if(process.env.EXPORT_DIR){writeFileSync(join(process.env.EXPORT_DIR,'semantic-faculties.candidate.mjs'),semanticCandidate);writeFileSync(join(process.env.EXPORT_DIR,'recall-core.candidate.mjs'),recallCandidate);writeFileSync(join(process.env.EXPORT_DIR,'diagnostic-core.candidate.mjs'),monitor);}
 const result={schema:'ikant-local-strategy-candidates/1',scope:'DISPOSABLE_RUNTIME_COPIES_NOT_PRODUCT_ADOPTION',authority:0,external:'BLOCKED_EXTERNAL',source_blobs:Object.fromEntries(Object.entries(candidates).map(([k,v])=>[k,gitblob(v)])),summary:{lexical_cases:rows.length,baseline_correct:rows.filter(r=>r.baseline_correct).length,candidate_correct:rows.filter(r=>r.candidate_correct).length,improved:rows.filter(r=>!r.baseline_correct&&r.candidate_correct).length,regressions:rows.filter(r=>r.baseline_correct&&!r.candidate_correct).length,old_receipts_rejected:rows.filter(r=>!r.old_receipt_replays).length,monitor_pairs:monitorRows.length,monitor_hidden:monitorRows.reduce((n,r)=>n+r.hidden,0),monitor_off_parity:monitorRows.length,monitor_old_receipts:monitorRows.length,monitor_extra_lesions:0},rows,monitor:monitorRows};
 writeFileSync(process.env.OUTPUT??new URL('./strategy-results.json',import.meta.url),JSON.stringify(result,null,2)+'\n');console.log(JSON.stringify(result.summary,null,2));
}finally{for(const k of Object.keys(process.env))if(!(k in previousEnv))delete process.env[k];Object.assign(process.env,previousEnv);rmSync(work,{recursive:true,force:true});assert.equal(readFileSync(join(ROOT,'src/core.mjs'),'utf8'),originalCore);assert.equal(readFileSync(join(ROOT,'src/faculties.mjs'),'utf8'),originalFaculties);}
