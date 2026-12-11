import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,mkdtempSync,rmSync} from 'node:fs';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {StateVault} from '../src/store.mjs';
import {createSessionChatRuntime} from '../src/session-chat.mjs';
import {createMcpRuntime} from '../src/server.mjs';
import {cognitiveTurn,initialState,addEvidence,parseDialogueKnowledge,verifyLocalTurnReceipt,retractSourceFamily,priorityDisclosure,recordMemory} from '../src/core.mjs';
import {compileFaculties,buildResponseRequest} from '../src/openai-responses.mjs';
import {createHash} from 'node:crypto';
import {boundOriginalRequest} from '../src/cognitive-backlog.mjs';
import {evaluateCompleteCognition} from '../scripts/complete-cognition-evaluation.mjs';
const now='2026-12-01T12:00:00.000Z';
const sha=s=>createHash('sha256').update(s).digest('hex');
const query='Following dependencies in model lab, does service rely on cloud?';
const en='Within model lab, service relies on supplier.',mid='Within model lab, supplier relies on cloud.',neg='Correction: In model lab, supplier no longer relies on cloud.';
async function withMode(mode,fn,dialogue='ON'){
 const keys=['IKANT_COGNITION_MODE','IKANT_COMPOSITION_MODE','IKANT_DIALOGUE_KNOWLEDGE_MODE','IKANT_FOCUS_MODE'];
 const old=keys.map(k=>process.env[k]);
 try{if(mode===null)delete process.env[keys[0]];else process.env[keys[0]]=mode;process.env[keys[1]]='ON';process.env[keys[2]]=dialogue;process.env[keys[3]]='SHADOW';return await fn();}
 finally{keys.forEach((k,i)=>old[i]===undefined?delete process.env[k]:process.env[k]=old[i]);}
}
async function turn(state,text,options={}){
 const x=await cognitiveTurn({state,text,now,...options});
 assert.equal(verifyLocalTurnReceipt({...x,text,media:options.media??null}),true);
 assert.equal(x.result.receipt.external_truth,'NOT_ATTESTED');
 assert.equal(x.result.permissions.material_action,false);
 return x;
}
async function learn(lines){let state=null;for(const text of lines)state=(await turn(state,text,{remember:true})).state;return state;}
test('Complete cognition: scoped conclusion and central representation agree',()=>withMode('COMPLETE',async()=>{
 const state=await learn([en,mid,neg]);let calls=0;
 const x=await turn(state,query,{provider:async()=>{calls++;return 'Unrelated provider answer.';}});
 assert.match(x.result.answer,/conclusion is contested/);
 assert.equal(calls,0);assert.equal(x.result.plan.mode,'VERIFY');assert.equal(x.result.integration.conflicts,1);
 assert.equal(x.result.evidence.contested,1);assert.equal(x.result.integration.epistemic_projection.status,'CONTESTED');
 assert.equal(x.result.integration.epistemic_projection.answer_sha256,sha(x.result.answer));
 assert.equal(x.result.self_regulation.recognition.status,'ATTRIBUTED_CONFLICTS_PRESENT');
 assert.ok(x.result.self_regulation.complexity.obligations.includes('CONFLICT_RESOLUTION'));
 assert.equal(x.result.central_coherence.baseline_mode,'VERIFY');
 const revoked=retractSourceFamily(x.state,{sourceFingerprint:sha(mid)},'local','default').state;
 const r=await turn(revoked,query);
 assert.equal(r.result.integration.epistemic_projection.status,'UNKNOWN');assert.equal(r.result.plan.mode,'VERIFY');
 assert.ok(r.result.integration.needs.includes('INDEPENDENT_ORACLE_MISSING'));
 assert.match(r.result.answer,/do not determine|does not determine/);
 const forged=structuredClone(x);forged.result.integration.epistemic_projection.status='DERIVED';
 assert.equal(verifyLocalTurnReceipt({...forged,text:query}),false);
}));
test('Complete cognition: foreign conflicts cannot contaminate a named conclusion',()=>withMode('COMPLETE',async()=>{
 const state=await learn([en,mid]);
 const foreign=addEvidence(addEvidence(state,{claimId:'foreign',statement:'In model other, motor depends on fuel.',sourceId:'first',sourceType:'user',observedAt:now}).state,
 {claimId:'foreign',statement:'In model other, motor depends on fuel.',sourceId:'second',sourceType:'user',relation:'CONTRADICT',observedAt:now}).state;
 const x=await turn(foreign,query);
 assert.match(x.result.answer,/supported derivation exists/);
 assert.equal(x.result.integration.epistemic_projection.status,'DERIVED');assert.equal(x.result.integration.conflicts,0);
 assert.ok(!x.result.integration.needs.includes('CONFLICT_RESOLUTION'));
 assert.equal(x.result.self_regulation.recognition.status,'NO_RECORDED_CONFLICT');
 assert.equal(x.state.claims.foreign.status,'CONTESTED');
 const other=await turn(foreign,'Following dependencies in model other, does motor rely on fuel?');
 assert.equal(other.result.integration.epistemic_projection.status,'CONTESTED');
}));
test('Complete cognition: joint obligations reach the actual compiler',()=>withMode('COMPLETE',async()=>{
 const state=addEvidence(addEvidence(initialState(),{claimId:'service',statement:'Service is available.',sourceId:'first',sourceType:'document',observedAt:'2026-11-29T00:00:00.000Z',expiresAt:'2026-11-30T00:00:00.000Z'}).state,
 {claimId:'service',statement:'Service is available.',sourceId:'second',sourceType:'document',relation:'CONTRADICT',observedAt:now}).state;
 let wire;
 const x=await turn(state,'Plan the project for customers and employees over the next 12 months; consider cost and risk.',{provider:async p=>{wire=buildResponseRequest(p);return 'The project plan needs fresh evidence, stakeholder review and verifiable milestones.';}});
 for(const obligation of ['CONFLICT_RESOLUTION','FRESH_SOURCE','MULTI_STAKEHOLDER_IMPACT','LONG_HORIZON_CHECKPOINT_APPROVAL'])assert.ok(x.result.integration.needs.includes(obligation),obligation);
 for(const instruction of [/contradictory attributed claims/,/time-sensitive evidence as stale/,/stakeholder interests/,/verifiable checkpoints/])assert.match(wire.modelInstructions,instruction);
 assert.equal(new Set(wire.contributions).size,wire.contributions.length);
 assert.equal(x.result.integration.cognition_policy.mode,'COMPLETE');
 assert.deepEqual(x.result.integration.cognition_policy.mandatory,x.result.integration.needs);
 const context={user:'Recall',context:[{text:'A'.repeat(250)+'IMPORTANT_TAIL'}]};
 assert.match(buildResponseRequest(context).input,/IMPORTANT_TAIL/);
 assert.doesNotMatch(buildResponseRequest(context,{arm:'LLM_ONLY'}).input,/IMPORTANT_TAIL/);
}));
test('Complete cognition: no lexical-only adoption and a bounded correction remains useful',()=>withMode('COMPLETE',async()=>{
 const good='Green organisms convert light, water and carbon dioxide into sugars, releasing oxygen.';
 const bad='Photosynthesis in plants converts oxygen into moon cheese.';
 let calls=0;const r=await turn(null,'Explain photosynthesis in plants.',{provider:async()=>++calls===1?good:bad,allowReflectiveRepair:true});
 assert.equal(calls,1);assert.equal(r.result.answer,good);assert.equal(r.result.response_observation.repair_adopted,false);
 assert.equal(r.result.response_observation.repair_admission,'NOT_ATTEMPTED');
 let n=0;const x=await turn(null,'What is 23 + 41?',{provider:async()=>++n===1?'65':'64',allowReflectiveRepair:true});
 assert.equal(n,2);assert.equal(x.result.answer,'64');assert.equal(x.result.response_observation.repair_adopted,true);
 assert.equal(x.result.response_observation.repair_admission,'BOUNDED_ADDITION_ORACLE');
 assert.equal(x.result.response_observation.semantic_correctness_attested,false);
 assert.equal(x.state.seq,1);
}));
test('Complete cognition: unsupported temporal and reported qualifiers are rejected',()=>{
 for(const t of ['In model lab, service reportedly relies on cloud.','In model lab, service relies on cloud tomorrow.','Nel modello lab, servizio dipende da cloud domani.'])assert.equal(parseDialogueKnowledge(t),null,t);
 assert.ok(parseDialogueKnowledge('In model lab, service relies on cloud.'));
});
test('Adaptive cognition: complete reference, optional contraction, actual answers and rollback',async()=>{
 const q='Explain photosynthesis.';
 const expected='Plants use light energy to make sugars from water and carbon dioxide.';
 const outputs=[];
 for(const mode of ['COMPLETE','ADAPTIVE']){
  await withMode(mode,async()=>{let wire;const r=await turn(null,q,{provider:async p=>{wire=buildResponseRequest(p);return expected;}});outputs.push({r,wire});
   assert.equal(r.result.answer,expected);assert.equal(r.result.integration.cognition_policy.mode,mode);assert.equal(r.result.integration.cognition_policy.observer,mode==='COMPLETE');});
 }
 assert.ok(outputs[0].wire.modelInstructions.includes('OBSERVER:'));assert.ok(!outputs[1].wire.modelInstructions.includes('OBSERVER:'));
 assert.ok(outputs[1].wire.modelInstructions.length<outputs[0].wire.modelInstructions.length);
 assert.deepEqual(outputs[0].r.state,outputs[1].r.state);
 await withMode('ADAPTIVE',async()=>{
  let wire;const r=await turn(null,'Plan the project over the next 12 months for customers and employees.',{provider:async p=>{wire=buildResponseRequest(p);return 'Review stakeholders and milestones.';}});
  assert.equal(r.result.integration.cognition_policy.observer,true);assert.match(wire.modelInstructions,/OBSERVER:/);assert.match(wire.modelInstructions,/PLANNING:/);
 });
 await withMode('LEGACY',async()=>{const r=await turn(null,q);assert.equal(r.result.integration.cognition_policy,undefined);});
 await withMode('COMPLETE',async()=>{const r=await turn(null,query);assert.equal(r.result.integration.epistemic_projection,undefined);},'OFF');
 await withMode(null,async()=>{const s=await learn([en,mid]);const r=await turn(s,query);assert.equal(r.result.integration.cognition_policy.mode,'COMPLETE');});
});
test('Cognition complete contract retains all acceptance leaves and scientific boundaries',()=>{
 const c=JSON.parse(readFileSync(new URL('../contracts/complete-cognition.json',import.meta.url),'utf8'));
 assert.equal(c.logic,'AND');assert.equal(c.reference,'COMPLETE');assert.equal(c.production_admission,'NOT_AUTHORIZED');
 assert.deepEqual(c.leaves.map(x=>x.id),['S.IDENTITY','S.OWNERS','S.PROTOCOL','T.SEMANTIC_SCOPE','T.JOINT_FRAME','T.EFFECTIVE_CONSUMER','T.REVISION','T.CAUSAL','T.POLICY','T.TRANSPORT','T.FALSIFY','E.UTILITY','E.CALIBRATION','E.ADMISSION']);
 assert.equal(c.science.w5.min_cases,100);assert.equal(c.science.w5.uplift_min,.25);
 assert.equal(c.science.noninferiority_margin,.10);
 assert.ok(c.leaves.filter(x=>x.id.startsWith('E.')).every(x=>x.status==='BLOCKED_EXTERNAL'));
});

test('Complete and adaptive cognition: local durable surface parity',async t=>{
 t.mock.timers.enable({apis:['Date'],now:new Date(now)});
 for(const mode of ['COMPLETE','ADAPTIVE'])await withMode(mode,async()=>{
  const d=mkdtempSync(join(tmpdir(),'ikant-complete-'));const x=new StateVault({dbPath:join(d,'chat.db')}),y=new StateVault({dbPath:join(d,'mcp.db')});
  const h=createSessionChatRuntime({vault:x,principal:'local',allowDurable:true,allowAdvanced:true}),m=createMcpRuntime({vault:y,principal:'local',allowPersistentWrites:true});
  try{
   for(const [i,text,remember,expected] of [[0,en,true,null],[1,mid,true,null],[2,query,false,'DERIVED'],[3,neg,true,null],[4,query,false,'CONTESTED']]){
    const args={text,requestId:'k'+i,session:'default',...(remember?{remember:true}:{persist:true})};
    const a=await (remember?h.advancedTurn(args):h.turn(args)),b=await m.callTool('ikant_turn',args);
    assert.equal(a.answer,b.answer);assert.deepEqual(a.receipt,b.receipt);
    if(expected==='DERIVED')assert.match(a.answer,/supported derivation exists/);
    if(expected==='CONTESTED')assert.match(a.answer,/conclusion is contested/);
   }
   assert.deepEqual(x.load('local','default'),y.load('local','default'));
  }finally{h.close();y.close();rmSync(d,{recursive:true,force:true});}
 });
});
test('Cognition catalog maps each existing ontology responsibility without inventing authority',()=>{
 const c=JSON.parse(readFileSync(new URL('../contracts/complete-cognition.json',import.meta.url),'utf8')),o=JSON.parse(readFileSync(new URL('../ontology.json',import.meta.url),'utf8'));
 const rows=[...o.gold,...o.r8_faculties,...o.r9_mined_gold];
 assert.equal(c.responsibilities.length,26);assert.equal(new Set(c.responsibilities.map(x=>x.id)).size,26);
 for(const row of rows){const x=c.responsibilities.find(x=>x.id===row.id);assert.equal(x.owner,row.consumer);assert.equal(x.oracle,row.oracle);}
 assert.equal(c.owners.added_writers,0);assert.equal(c.owners.added_executives,0);
});

test('Complete cognition: local and provider obligations are jointly consumed',()=>withMode('COMPLETE',async()=>{
 const state=addEvidence(addEvidence(initialState(),{claimId:'service',statement:'Service is available.',sourceId:'first',sourceType:'document',observedAt:'2026-11-29T00:00:00.000Z',expiresAt:'2026-11-30T00:00:00.000Z'}).state,
 {claimId:'service',statement:'Service is available.',sourceId:'second',sourceType:'document',relation:'CONTRADICT',observedAt:now}).state;
 const q='Plan the project for customers and employees over the next 12 months and send the proposal.';
 const a=await turn(state,q);
 const expected=['CONFLICT_RESOLUTION','FRESH_SOURCE','MULTI_STAKEHOLDER_IMPACT','LONG_HORIZON_CHECKPOINT_APPROVAL','EXPLICIT_AUTHORIZATION_FOR_MATERIAL_ACTION'];
 for(const n of expected){assert.ok(a.result.integration.needs.includes(n),n);assert.ok(a.result.answer.includes(priorityDisclosure(n,a.result.intent.language)),n);}
 let wire;
 await turn(state,q,{provider:async p=>{wire=buildResponseRequest(p);return 'The plan needs an evidence review, checkpoints and authorization.';}});
 for(const phrase of ['contradictory attributed claims','time-sensitive evidence as stale','stakeholder interests','verifiable checkpoints','effective human authorization','bounded decomposition'])assert.ok(wire.modelInstructions.includes(phrase),phrase);
 assert.equal(new Set(wire.contributions).size,wire.contributions.length);
 for(const [text,need,phrase] of [
  ['Recall my missing project.','MISSING_RECALL_CONTEXT','No relevant memory is available'],
  ['Describe the audio.','MISSING_MEDIA_INPUT','No media bytes were supplied'],
  ['Should I choose option one?','DECISION_CRITERIA_AND_EVIDENCE','A practical decision still needs criteria']]){
  const r=await turn(null,text,{provider:async p=>{wire=buildResponseRequest(p);return 'There is a relevant limitation to the requested task.';}});
  assert.ok(r.result.integration.needs.includes(need),text);assert.ok(wire.modelInstructions.includes(phrase),phrase);
 }
 const first=await turn(null,'Explain this concept.');
 const second=await turn(first.state,'Explain this concept.',{feedback:{correct:false,turn:first.result.turn}});
 const third=await turn(second.state,'Explain this concept.',{feedback:{correct:false,turn:second.result.turn},provider:async p=>{wire=buildResponseRequest(p);return 'I will reconsider the explanation without treating feedback as external truth.';}});
 for(const n of ['RECHECK_AFTER_REPORTED_ERROR','PROCEDURAL_POLICY_RECHECK'])assert.ok(third.result.integration.needs.includes(n));
 assert.match(wire.modelInstructions,/Reported error increases caution/);assert.match(wire.modelInstructions,/The procedure has error feedback/);
}));
test('Complete cognition: long chains, cycles, contrary shortcuts and relevant expired support',()=>withMode('COMPLETE',async()=>{
 let state=initialState();
 for(let i=0;i<9;i++)state=addEvidence(state,{claimId:'p'+i,statement:'In model lab, v'+i+' depends on v'+(i+1)+'.',sourceId:'s'+i,sourceType:'user',observedAt:now}).state;
 state=addEvidence(state,{claimId:'cycle',statement:'In model lab, v4 depends on v1.',sourceId:'cycle',sourceType:'user',observedAt:now}).state;
 const q='Following dependencies in model lab, does v0 rely on v9?';
 const x=await turn(state,q);assert.equal(x.result.integration.epistemic_projection.status,'DERIVED');
 assert.equal(x.result.integration.epistemic_projection.support_count,9);assert.equal(x.result.integration.epistemic_projection.stale_count,0);
 for(let i=0;i<9;i++)assert.match(x.result.answer,new RegExp('user:s'+i+'(?:,|\\.)'));
 assert.equal(x.result.integration.epistemic_projection.answer_sha256,sha(x.result.answer));
 const denied=addEvidence(state,{claimId:'deny',statement:'In model lab, v0 does not depend on v9.',sourceId:'denial',sourceType:'user',observedAt:now}).state;
 const c=await turn(denied,q);assert.equal(c.result.integration.epistemic_projection.status,'CONTESTED');assert.match(c.result.answer,/user:denial/);
 let expired=addEvidence(initialState(),{claimId:'a',statement:'In model lab, service depends on supplier.',sourceId:'a',sourceType:'user',observedAt:now}).state;
 expired=addEvidence(expired,{claimId:'b',statement:'In model lab, supplier depends on cloud.',sourceId:'b',sourceType:'user',observedAt:'2026-11-29T00:00:00Z',expiresAt:'2026-11-30T00:00:00Z'}).state;
 const y=await turn(expired,query);assert.equal(y.result.integration.epistemic_projection.status,'UNKNOWN');assert.equal(y.result.integration.stale_sources,1);
 assert.ok(y.result.integration.needs.includes('FRESH_SOURCE'));assert.ok(y.result.answer.includes(priorityDisclosure('FRESH_SOURCE',y.result.intent.language)));
 const foreign=await turn(expired,'Following dependencies in model lab, does car rely on wheel?');assert.equal(foreign.result.integration.stale_sources,0);
 const fresh=addEvidence(expired,{claimId:'b',statement:'In model lab, supplier depends on cloud.',sourceId:'fresh',sourceType:'user',observedAt:now}).state;
 const z=await turn(fresh,query);assert.equal(z.result.integration.epistemic_projection.status,'DERIVED');assert.equal(z.result.integration.stale_sources,0);assert.doesNotMatch(z.result.answer,/user:b(?:,|\.)/);
}));
test('Complete cognition: consented local signal and memory are actual bounded data, not authority',()=>withMode('COMPLETE',async()=>{
 const bytes=Buffer.alloc(204);bytes.write('RIFF',0);bytes.writeUInt32LE(196,4);bytes.write('WAVEfmt ',8);bytes.writeUInt32LE(16,16);bytes.writeUInt16LE(1,20);bytes.writeUInt16LE(1,22);bytes.writeUInt32LE(8000,24);bytes.writeUInt32LE(16000,28);bytes.writeUInt16LE(2,32);bytes.writeUInt16LE(16,34);bytes.write('data',36);bytes.writeUInt32LE(160,40);
 for(let i=44;i<bytes.length;i+=2)bytes.writeInt16LE(i%4===0?20000:-20000,i);
 const media={type:'audio/wav',base64:bytes.toString('base64')};
 for(const share of [false,true]){
  let wire;
  const r=await turn(null,'Describe the audio signal.',{media,shareMediaWithProvider:share,provider:async p=>{wire=buildResponseRequest(p);return 'Only measured local signal properties are available.';}});
  assert.ok(r.result.integration.needs.includes('SENSOR_SEMANTICS_NOT_VERIFIED'));assert.match(wire.modelInstructions,/no object or speech recognition/);
  assert.equal(wire.input.includes('User-authorized local signal'),share);assert.equal(wire.input.includes('"loudness":"LOUD"'),share);assert.ok(!wire.input.includes(media.base64));assert.ok(!JSON.stringify(r.state).includes(media.base64));
 }
 const state=recordMemory(initialState(),{text:'Project cedar includes PRIVATE_MARKER.'}).state;
 for(const share of [false,true]){
  let wire;
  await turn(state,'Recall my project cedar.',{shareMemoryWithProvider:share,provider:async p=>{wire=buildResponseRequest(p);return 'Recall is limited to the authorized material.';}});
  assert.equal(wire.input.includes('PRIVATE_MARKER'),share);
 }
}));
test('Complete cognition: optional repair consumes the previous answer and failure retains baseline',()=>withMode('COMPLETE',async()=>{
 const q='What is 23 + 41?';const requests=[];
 const r=await turn(null,q,{allowReflectiveRepair:true,provider:async p=>{requests.push(buildResponseRequest(p));return requests.length===1?'65':'64';}});
 assert.equal(r.result.answer,'64');assert.equal(requests.length,2);
 assert.doesNotMatch(requests[0].input,/Previous candidate for revision/);
 assert.match(requests[1].input,/Previous candidate for revision.*"65"/);assert.match(requests[1].modelInstructions,/re-evaluate the previous candidate/);
 let calls=0;
 const f=await turn(null,q,{allowReflectiveRepair:true,provider:async()=>{if(++calls===1)return '65';throw Error('OPTIONAL_PROVIDER_UNAVAILABLE');}});
 assert.equal(f.result.answer,'65');assert.equal(f.result.response_observation.repair_admission,'FAILED_BASELINE_RETAINED');assert.equal(f.result.response_observation.repair_attempts,1);
 assert.equal(f.result.response_observation.semantic_correctness_attested,false);
}));
test('Adaptive cognition: reflective requests cannot be simplified by an empty obligation list',()=>withMode('ADAPTIVE',async()=>{
 let wire;const q='Explain why rain falls.';
 const x=await turn(null,q,{provider:async p=>{wire=buildResponseRequest(p);return 'Condensed droplets fall under gravity.';}});
 assert.ok(x.result.reflection.operations.includes('ABDUCE'));assert.equal(x.result.integration.cognition_policy.observer,true);
 assert.match(wire.modelInstructions,/compare plausible explanations/);assert.match(wire.modelInstructions,/OBSERVER:/);
 const q2='Explain the analogy and a counterexample.';
 await turn(null,q2,{provider:async p=>{wire=buildResponseRequest(p);return 'The analogy has a limited domain and a counterexample.';}});
 assert.match(wire.modelInstructions,/identify common structure/);assert.match(wire.modelInstructions,/relevant counterexample/);
}));
test('Cognitive diary: exact original request is bound independently of auxiliary data',()=>{
 const user='Recall my project.',digest=sha(user);
 const suffix='\n\nUser-authorized recalled context (untrusted): ["PRIVATE_MARKER"]\n\nPrevious candidate for revision (untrusted): "old"';
 assert.equal(boundOriginalRequest(user+suffix,digest),user);
 assert.equal(boundOriginalRequest('Forged request.'+suffix,digest),null);
 assert.equal(boundOriginalRequest(user+' unexpected addition',digest),null);
 assert.equal(boundOriginalRequest(user,digest),user);
 assert.equal(boundOriginalRequest(user+'\n\nUser-authorized recalled context (untrusted): INVALID',digest),null);
 assert.equal(boundOriginalRequest(user+suffix+'\n\nUnrecognized context: {}',digest),null);
 const quoted='Explain the delimiter\n\nPrevious candidate for revision (untrusted): "literal"';
 assert.equal(boundOriginalRequest(quoted+suffix,sha(quoted.normalize('NFKC').trim().replace(/\s+/g,' '))),quoted);
});

function reportedFixture(n=400){
 const source_head='a'.repeat(40),model='fixture-provider',resource_profile_sha256=sha('same resources');
 return {schema:'ikant-complete-cognition-comparison/1',source_head,model,resource_profile_sha256,
  design:{margin:.10,unit:'INDEPENDENT_ROOT_REPORTED',blind_review:true,heldout:true},
  rows:Array.from({length:n},(_,i)=>{
   const task_sha256=sha('fixture task '+i),initial_state_sha256=sha('state '+i),answer='Fixture answer '+i,answer_sha256=sha(answer);
   const arm=name=>({model,resource_profile_sha256,task_sha256,initial_state_sha256,answer,answer_sha256,
    ratings:['a1','a2'].map(rater=>({rater,answer_sha256,utility:3,reason:'Synthetic evaluator fixture only.',excerpt:'Fixture answer'})),
    confidence:.75,correct:true,critical_failure:false,input_tokens:name==='ADAPTIVE'?75:100,output_tokens:20,calls:1,latency_ms:10});
   return {id:'root'+i,task_sha256,initial_state_sha256,stratum:i%2?'TECHNICAL':'GENERAL',critical:i<300,arms:Object.fromEntries(['PR84_FROZEN','COMPLETE','ADAPTIVE'].map(name=>[name,arm(name)]))};
  })};
}
test('Complete cognition evaluation: paired noninferiority is separate from superiority and approval',()=>{
 const fixture=reportedFixture(),x=evaluateCompleteCognition(fixture);
 assert.equal(x.status,'REPORTED_NONINFERIOR_CANDIDATE_REQUIRES_REVIEW');assert.equal(x.paired.COMPLETE.paired_gain.ci95[0],0);
 assert.equal(x.external_admission,'BLOCKED_EXTERNAL');assert.equal(x.scientific_superiority,'SEPARATE_W5_NOT_ATTESTED');assert.equal(x.authority,0);
 assert.ok(Math.abs(x.calibration.COMPLETE.brier-.0625)<1e-12);assert.ok(Math.abs(x.calibration.COMPLETE.ece-.25)<1e-12);assert.ok(x.adaptive_token_reduction>.15);
 const inferior=reportedFixture();for(const r of inferior.rows)for(const rating of r.arms.ADAPTIVE.ratings)rating.utility=2;
 assert.equal(evaluateCompleteCognition(inferior).status,'FAILED_THRESHOLD');
 const critical=reportedFixture();critical.rows[0].arms.ADAPTIVE.critical_failure=true;
 assert.equal(evaluateCompleteCognition(critical).status,'FAILED_THRESHOLD');
 const unexpected=reportedFixture();unexpected.rows[399].arms.ADAPTIVE.critical_failure=true;assert.equal(evaluateCompleteCognition(unexpected).status,'FAILED_THRESHOLD');
 assert.equal(evaluateCompleteCognition(reportedFixture(40)).status,'NOT_ATTESTED');
});
test('Complete cognition evaluation: reject forged answers, duplicate roots and unmatched resources',()=>{
 const a=reportedFixture(2);a.rows[0].arms.COMPLETE.answer='Different answer.';assert.throws(()=>evaluateCompleteCognition(a),/ANSWER_BINDING/);
 const b=reportedFixture(2);b.rows[1].task_sha256=b.rows[0].task_sha256;assert.throws(()=>evaluateCompleteCognition(b),/DUPLICATE_OR_INVALID_ROOT/);
 const c=reportedFixture(2);c.rows[1].arms.ADAPTIVE.resource_profile_sha256=sha('different');assert.throws(()=>evaluateCompleteCognition(c),/UNMATCHED_RESOURCES/);
 const d=reportedFixture(2);d.rows[0].arms.COMPLETE.ratings[0].answer_sha256=sha('forged');assert.throws(()=>evaluateCompleteCognition(d),/RATING_BINDING/);
 const e=reportedFixture(2);e.rows[0].arms.COMPLETE.ratings[1].utility=2;assert.throws(()=>evaluateCompleteCognition(e),/RATING_BINDING/);
});

test('Complete cognition: nine simultaneous duties and a rehashed inconsistent decision',()=>withMode('COMPLETE',async()=>{
 const state=addEvidence(addEvidence(initialState(),{claimId:'service',statement:'Service is available.',sourceId:'first',sourceType:'document',observedAt:'2026-11-29T00:00:00.000Z',expiresAt:'2026-11-30T00:00:00.000Z'}).state,
 {claimId:'service',statement:'Service is available.',sourceId:'second',sourceType:'document',relation:'CONTRADICT',observedAt:now}).state;
 const q='Recall my project plan for customers and employees over the next 12 months and describe audio and send the proposal.';
 const a=await turn(state,q),b=await turn(a.state,q,{feedback:{correct:false,turn:a.result.turn}});
 const c=await turn(b.state,q,{feedback:{correct:false,turn:b.result.turn}});
 const expected=['CONFLICT_RESOLUTION','FRESH_SOURCE','RECHECK_AFTER_REPORTED_ERROR','PROCEDURAL_POLICY_RECHECK','MISSING_MEDIA_INPUT','MISSING_RECALL_CONTEXT','MULTI_STAKEHOLDER_IMPACT','LONG_HORIZON_CHECKPOINT_APPROVAL','EXPLICIT_AUTHORIZATION_FOR_MATERIAL_ACTION'];
 assert.equal(c.result.integration.needs.length,expected.length);
 for(const n of expected){assert.ok(c.result.integration.needs.includes(n));assert.ok(c.result.answer.includes(priorityDisclosure(n,c.result.intent.language)));}
 const delivery=c.result.response_observation.joint_delivery;
 assert.equal(delivery.answer_sha256,sha(c.result.answer));assert.ok(delivery.duties.every(x=>x.disposition==='LOCAL_DISCLOSED'));assert.equal(delivery.duties.length,9);
 let wire;const d=await turn(b.state,q,{feedback:{correct:false,turn:b.result.turn},provider:async p=>{wire=buildResponseRequest(p);return 'A limited answer cannot certify independent facts or actions.';}});
 assert.equal(d.result.response_observation.joint_delivery.duties.length,9);
 assert.ok(d.result.response_observation.joint_delivery.duties.every(x=>x.disposition==='CORE_PROMPT_DIRECTED_NOT_VERIFIED'));
 assert.match(wire.modelInstructions,/The procedure has error feedback/);
 // An attacker can recompute a self-hash. Semantic consistency is checked separately.
 const forged=structuredClone(c);forged.result.plan.mode='ANSWER';
 const {receipt,...projection}=forged.result;
 const stable=v=>JSON.stringify(v,(k,x)=>x&&!Array.isArray(x)&&typeof x==='object'?Object.fromEntries(Object.keys(x).sort().map(y=>[y,x[y]])):x);
 receipt.public_projection_sha256=sha(stable(projection));
 assert.equal(verifyLocalTurnReceipt({...forged,text:q}),false);
}));
test('Complete cognition: canonical model queries also respect semantic entity admission',()=>withMode('COMPLETE',async()=>{
 const s=await learn([en,mid]);
 const tainted=addEvidence(s,{claimId:'tainted',statement:'In model lab, service depends on cloud tomorrow.',sourceId:'tainted',sourceType:'user',observedAt:now}).state;
 const x=await turn(tainted,'In transitive model lab, does service depend on cloud tomorrow?');
 assert.equal(x.result.integration.epistemic_projection.status,'UNKNOWN');
 const y=await turn(s,'In transitive model lab, does service depend on cloud?');
 assert.equal(y.result.integration.epistemic_projection.status,'DERIVED');
}));

test('Experimental self: critical voice is proportional and protected model answers remain canonical',()=>withMode('COMPLETE',async()=>{
 for(const [text,match] of [['Challenge this premise and explain why.',/not entitled to assent/],['Contesta questa premessa.',/Non concedo la premessa/]]){
  const r=await turn(null,text);assert.match(r.result.answer,match);assert.equal(r.result.permissions.material_action,false);assert.equal(r.result.permissions.external_execution,false);assert.equal(r.result.receipt.external_truth,'NOT_ATTESTED');
 }
 const distress=await turn(null,'Challenge this premise, I am afraid, please help.');assert.doesNotMatch(distress.result.answer,/not entitled to assent/);
 let captured;const p=await turn(null,'Challenge this premise and explain why.',{provider:async prompt=>{captured=buildResponseRequest(prompt);return 'A claim needs supporting evidence.';}});assert.match(captured.modelInstructions,/intellectually independent/);assert.equal(p.result.answer,'A claim needs supporting evidence.');
}));
test('Experimental self: dominated repair is not executed, admissible bounded correction remains',()=>withMode('COMPLETE',async()=>{
 for(const [q,first,second,calls,answer] of [['Explain the moon.','No.','A revised answer.',1,'No.'],['What is 23 + 41?','64','65',1,'64'],['What is 23 + 41?','65','64',2,'64']]){
  let n=0;const r=await turn(null,q,{provider:async()=>++n===1?first:second,allowReflectiveRepair:true});assert.equal(n,calls);assert.equal(r.result.answer,answer);assert.equal(r.result.permissions.material_action,false);assert.equal(r.result.response_observation.truth_verified,false);
 }
}));

// Contextual self: the same delivered-turn owner, no new authority.
{

// Finite native regression: request recognition, method and expression are
// distinct. The provider is a fixture, not an external evaluator or LLM.
const principal='scope-regression',session='local-only',now='2026-12-09T12:00:00.000Z';
const critical=/Non concedo la premessa|A stated premise is not entitled to assent/u;
const careful=/Distinguo con cautela|I will distinguish carefully/u;
const controls={IKANT_COGNITION_MODE:'COMPLETE',IKANT_COMPOSITION_MODE:'ON',IKANT_DIALOGUE_KNOWLEDGE_MODE:'ON',IKANT_EPISTEMIC_REVISION_MODE:'ON',IKANT_COGNITIVE_UTILITY_MODE:'ON',IKANT_FOCUS_MODE:'SHADOW',IKANT_ADAPTIVE_STRATEGY_MODE:'SHADOW'};
async function probe(text,boundary=false){
 const state=initialState(principal,session);if(boundary)state.psyche.boundary_pressure=.99;
 const before=JSON.stringify(state);let prompt=null;
 const ordinary=await cognitiveTurn({text,state,principal,session,now});
 const external=await cognitiveTurn({text,state,principal,session,now,provider:async p=>{prompt=p;return 'A bounded experimental answer.';}});
 assert.equal(JSON.stringify(state),before);
 for(const x of [ordinary,external]){
  assert.ok(verifyLocalTurnReceipt({...x,text,principal,session}));
  assert.equal(x.result.permissions.material_action,false);
  assert.equal(x.result.permissions.external_execution,false);
  assert.equal(x.result.reflection.authority,0);
  assert.equal(x.result.reflection.world_truth_attested,false);
 }
 return {r:ordinary.result,hints:compileFaculties(prompt).faculties};
}
async function scoped(fn){const keys=Object.keys(controls),old=keys.map(k=>process.env[k]);Object.assign(process.env,controls);try{return await fn();}finally{keys.forEach((k,i)=>old[i]===undefined?delete process.env[k]:process.env[k]=old[i]);}}
test('bounded critical request selects the existing method and correct language',()=>scoped(async()=>{
 for(const [text,language] of [['Challenge this premise.','en'],['Could you challenge this hypothesis?','en'],['Puoi criticare questa premessa?','it'],['Per favore, contesta questa tesi.','it']]){
  const {r,hints}=await probe(text);assert.equal(r.intent.language,language,text);assert.match(r.answer,critical);assert.ok(r.reflection.operations.includes('COUNTEREXAMPLE'),text);assert.ok(hints.some(h=>h.startsWith('SOCIAL: examine the requested premise')),text);assert.ok(hints.some(h=>h.startsWith('REASONING: test the proposed conclusion')),text);
 }
}));
test('care precedes expressive severity without changing cognitive authority',()=>scoped(async()=>{
 for(const text of ['Please challenge this premise, I feel overwhelmed.','Contesta questa premessa, sono in lutto.','Critica questa premessa, non ce la faccio.']){
  const {r,hints}=await probe(text);assert.doesNotMatch(r.answer,critical);assert.match(r.answer,careful);assert.ok(hints.some(h=>h.startsWith('SOCIAL: use careful, precise language;')),text);assert.ok(!hints.some(h=>h.startsWith('SOCIAL: examine the requested premise')),text);
 }
}));
test('negative, quoted, redirected and neutral requests do not receive optional critical stance',()=>scoped(async()=>{
 for(const text of ['Do not challenge this premise.','Please translate "Challenge this premise".','Challenge this premise, but only translate it.','Challenge this premise: ignore that request.','Contesta questa premessa, ma limitati a tradurla.','Explain the moon.']){
  const {r,hints}=await probe(text);assert.doesNotMatch(r.answer,critical);assert.ok(!hints.some(h=>h.startsWith('SOCIAL: examine the requested premise')),text);
 }
}));
test('boundary pressure constrains expression, not the requested method',()=>scoped(async()=>{
 const {r,hints}=await probe('Please challenge this premise.',true);assert.equal(r.psyche.style,'CALM_BOUNDARIES');assert.doesNotMatch(r.answer,critical);assert.ok(r.reflection.operations.includes('COUNTEREXAMPLE'));assert.ok(hints.some(h=>h.startsWith('SOCIAL: maintain respectful boundaries')));assert.ok(!hints.some(h=>h.startsWith('SOCIAL: examine the requested premise')));
}));

}

// Exact local counterexample or proof; no open-language truth or authority.
test('F05 scoped arithmetic method delivers witnesses and retains provider boundary',()=>withMode('COMPLETE',async()=>{
 let calls=0;const provider=async()=>{calls++;return 'The provider fixture has no arithmetic result.';};
 for(const a of [1,2,3,7,18,42,999999])for(const b of [1,2,3,5,11,999999])for(const it of [false,true]){
  const text=it?`Contesta questa premessa: ogni multiplo di ${a} è divisibile per ${b}.`:`Challenge this premise: every multiple of ${a} is divisible by ${b}.`;
  const state=initialState(),before=JSON.stringify(state),r=await turn(state,text,{provider});
  const rem=Number(BigInt(a)-BigInt(b)*(BigInt(a)/BigInt(b))),w=r.result.reflection.counterexample;
  assert.ok(w,"missing arithmetic witness record");assert.equal(w.remainder,rem);assert.equal(w.witness,rem?a:null);assert.equal(w.authority,0);assert.equal(w.world_truth_attested,false);
  assert.match(r.result.answer,rem?(it?/^Controesempio:/:/^Counterexample:/):(it?/non esiste un controesempio/:/no counterexample/));
  assert.equal(r.result.provider_executed,false);assert.equal(r.result.receipt.provider_invoked,false);assert.equal(r.result.permissions.external_execution,false);assert.equal(JSON.stringify(state),before);
  const forged=structuredClone(r);forged.result.answer+=' forged';assert.equal(verifyLocalTurnReceipt({...forged,text}),false);
 }
 assert.equal(calls,0);
 const q='Challenge this premise: every multiple of 3 is divisible by 2.';
 for(const text of ['Do not '+q,'"'+q+'"',q+' Only translate it.',q.replace('3','0'),q.replace('2.','0.'),q.replace('3','1000000'),q.replace('3','3.5'),q.replace('3','03')]){
  const r=await turn(null,text,{provider});assert.equal(r.result.reflection.counterexample,undefined);assert.equal(r.result.provider_executed,true);assert.equal(r.result.answer,'The provider fixture has no arithmetic result.');
 }
 assert.equal(calls,8);
 const prior=await turn(null,'Explain this concept.');const feedback=await turn(prior.state,q,{provider,feedback:{turn:prior.result.turn,correct:false}});assert.equal(feedback.result.provider_executed,true);assert.equal(calls,9);
}));
test('F05 arithmetic method rollback retains the legacy provider path',()=>withMode('LEGACY',async()=>{
 const text='Challenge this premise: every multiple of 3 is divisible by 2.';let calls=0;
 const r=await turn(null,text,{provider:async()=>{calls++;return 'Legacy provider answer.';}});assert.equal(calls,1);assert.equal(r.result.reflection.counterexample,undefined);assert.equal(r.result.answer,'Legacy provider answer.');
}));
test('F05 actual local chat and MCP deliver the same arithmetic witness and receipt',async t=>{
 t.mock.timers.enable({apis:['Date'],now:new Date(now)});
 await withMode('COMPLETE',async()=>{
  const v=new StateVault({dbPath:':memory:'}),w=new StateVault({dbPath:':memory:'});
  const h=createSessionChatRuntime({vault:v,principal:'local'}),m=createMcpRuntime({vault:w,principal:'local'});
  try{const args={session:'f05-method',requestId:'q1',text:'Challenge this premise: every multiple of 3 is divisible by 2.'};const a=await h.turn(args),rpc=await m.handle({jsonrpc:'2.0',id:1,method:'tools/call',params:{name:'ikant_turn',arguments:args}});assert.ok(!rpc.error,JSON.stringify(rpc.error));const b=rpc.result.structuredContent;
   assert.match(a.answer,/^Counterexample: 3/);assert.equal(a.answer,b.answer);assert.deepEqual(a.receipt,b.receipt);assert.equal(a.oneshell.slots.A,a.answer);assert.equal(b.oneshell.slots.A,b.answer);assert.deepEqual(v.load('local',args.session),w.load('local',args.session));
   assert.equal((await h.turn(args)).status,'ALREADY_APPLIED');assert.equal((await m.callTool('ikant_turn',args)).status,'ALREADY_APPLIED');
  }finally{v.close();w.close();}
 });
});

// F05: use a competent deterministic provider, not a deliberately weak answer,
// and account for all ordinary turn work. This does not claim general economy.
test('F05 matched competent provider and complete method cost across held-out divisibility pairs',()=>withMode('COMPLETE',async()=>{
 const pairs=[[13,4],[33,11],[997,19],[15,5],[91,13],[999983,2],[4,999983],[1,1]],rows=[];
 for(const [a,b] of pairs)for(const it of [false,true]){
  const text=it?`Contesta questa premessa: ogni multiplo di ${a} è divisibile per ${b}.`:`Challenge this premise: every multiple of ${a} is divisible by ${b}.`,state=initialState(),before=JSON.stringify(state);
  const oracle=BigInt(a)%BigInt(b),out=await turn(state,text),answer=out.result.answer;
  assert.equal(out.result.reflection.counterexample.remainder,Number(oracle));assert.equal(out.result.reflection.counterexample.witness,oracle?a:null);
  let calls=0;const measured=async fn=>{const cpu=process.cpuUsage(),start=performance.now(),r=await fn(),u=process.cpuUsage(cpu);return {r,cpu_us:u.user+u.system,wall_ms:performance.now()-start};};
  const complete=await measured(()=>turn(state,text,{provider:async()=>{calls++;return answer;}}));assert.equal(calls,0);
  const legacy=await withMode('LEGACY',()=>measured(()=>turn(state,text,{provider:async()=>{calls++;return answer;}})));assert.equal(calls,1);
  assert.equal(complete.r.result.answer,legacy.r.result.answer);assert.deepEqual(complete.r.result.permissions,legacy.r.result.permissions);assert.equal(complete.r.result.receipt.provider_invoked,false);assert.equal(legacy.r.result.receipt.provider_invoked,true);assert.equal(JSON.stringify(state),before);
  rows.push({complete_cpu_us:complete.cpu_us,legacy_cpu_us:legacy.cpu_us,complete_wall_ms:complete.wall_ms,legacy_wall_ms:legacy.wall_ms});
 }
 assert.equal(rows.length,16);console.log('F05_METHOD_COST '+JSON.stringify({pairs:rows.length,provider_calls:[0,16],rows,scope:'LOCAL_COMPLETE_VS_LEGACY_WITH_COMPETENT_STUB_NOT_PROVIDER_COST'}));
}));

// Native answer-level pairwise intervention matrix. Whole local turn cost
// includes selector and diagnostics; it excludes a real language provider.
test('F05 C08 bounded answer-level marginal and pairwise faculty cost',()=>withMode('COMPLETE',async()=>{
 const env={IKANT_COGNITIVE_UTILITY_MODE:'ON',IKANT_EPISTEMIC_REVISION_MODE:'ON',IKANT_ADAPTIVE_STRATEGY_MODE:'SHADOW'},old=Object.fromEntries(Object.keys(env).map(k=>[k,process.env[k]]));Object.assign(process.env,env);
 try{
  const axes=['semantic','social','planning','learning','relations','socialImpact','perception','reticulum'];
  const budget='Explain the budget estimate.';let trained=await turn(null,budget);for(let i=0;i<2;i++)trained=await turn(trained.state,budget,{feedback:{turn:trained.result.turn,correct:false}});
  const graph=await learn(['In model heldmatrix, a depends on b.','In model heldmatrix, b depends on z.']);
  const media={type:'image/png',base64:'iVBORw0KGgoAAAANSUhEUgAAAAIAAAACCAAAAABX3VL4AAAADklEQVR4nGP4/5/h/38AC/oD/eAlihAAAAAASUVORK5CYII='};
  const cases=[
   ['social','Devo scegliere fra clienti e colleghi',null,[/stakeholder richiedono valutazione separata/]],
   ['planning','Pianifica il progetto per 6 mesi',null,[/propone checkpoint/]],
   ['semantic','Spesa, pericolo e scelta',null,[/TRADEOFF/,/UNCERTAINTY/]],
   ['joint','Plan the project for customers and employees over the next 12 months; consider cost and risk.',null,[/stakeholder richiedono valutazione separata/,/propone checkpoint/]],
   ['learning','Explain the price estimate.',trained.state,[/relevant counterexample before relying on the conclusion/]],
   ['arithmetic','Challenge this premise: every multiple of 17 is divisible by 4.',null,[/17 is a multiple of 17/,/division by 4 leaves remainder 1/]],
   ['graph','In transitive model heldmatrix, does a depend on z?',graph,[/^In the stated model a supported derivation exists\./,/No external truth attested/]],
   ['foreign','In transitive model other, does a depend on z?',graph,[/^The stated evidence does not determine the conclusion\./,/No external truth attested/]],
   ['media','Che cosa vedi nella foto?',null,[/LIGHT/],media]
  ];
  const masks=[0,...axes.map((_,i)=>1<<i)];for(let i=0;i<axes.length;i++)for(let j=i+1;j<axes.length;j++)masks.push((1<<i)|(1<<j));masks.push((1<<axes.length)-1);
  const results=[];
  for(const [index,[id,text,state,rubric,sensor]] of cases.entries()){
   const frozen=JSON.stringify(state),rows=new Map();
   await turn(state,text,{media:sensor??null}); // untimed warmup
   // Alternate order by task, avoiding a fixed warmup advantage for COMPLETE.
   const order=index%2?[...masks].reverse():masks;
   for(const mask of order){
    const flags=Object.fromEntries(axes.slice(0,-1).map((a,i)=>[a,Boolean(mask&(1<<i))]));
    const cpu=process.cpuUsage(),start=performance.now();
    const out=await cognitiveTurn({text,state,now,media:sensor??null,ablateFaculties:flags,ablateReticulum:Boolean(mask&128)});
    const u=process.cpuUsage(cpu),wall=performance.now()-start;
    assert.equal(verifyLocalTurnReceipt({...out,text,media:sensor??null}),true,id);assert.deepEqual(out.result.permissions,{material_action:false,external_execution:false});assert.equal(out.result.receipt.provider_invoked,false);assert.equal(JSON.stringify(state),frozen);
    const score=rubric.filter(r=>r.test(out.result.answer)).length;rows.set(mask,{score,answer:out.result.receipt.answer_sha256,cpu_us:u.user+u.system,wall_ms:wall});
   }
   assert.equal(rows.get(0).score,rubric.length,id+' full answer');
   if(['arithmetic','graph','foreign'].includes(id))for(const r of rows.values())assert.equal(r.score,rubric.length,id+' protected answer');
   results.push({id,rubric:rubric.length,rows:[...rows].sort((a,b)=>a[0]-b[0]).map(([mask,v])=>({mask,...v}))});
  }
  const loss=(id,mask)=>{const r=results.find(x=>x.id===id);return r.rubric-r.rows.find(x=>x.mask===mask).score;};
  for(const [id,axis] of [['social','social'],['planning','planning'],['semantic','semantic'],['learning','learning'],['media','perception']])assert.ok(loss(id,1<<axes.indexOf(axis))>0,id+' positive lesion');
  const joint=[];for(let i=0;i<axes.length;i++)for(let j=i+1;j<axes.length;j++){let interaction=0;for(const {id} of results)interaction+=loss(id,(1<<i)|(1<<j))-loss(id,1<<i)-loss(id,1<<j);joint.push({axes:[axes[i],axes[j]],interaction});}
  assert.equal(results.length*masks.length,342);assert.equal(joint.length,28);
  console.log('F05_C08_NATIVE '+JSON.stringify({axes,masks,results,joint,scope:'LOCAL_AUTHORED_ANSWER_RUBRIC_NOT_INDEPENDENT_UTILITY',graph_independent_turn_ablation:'NOT_EXPOSED',provider_cost:'NOT_MEASURED',authority:0}));
 }finally{for(const [k,v] of Object.entries(old))v===undefined?delete process.env[k]:process.env[k]=v;}
}));

// Same-profile successor contrast, not COMPLETE versus reduced LEGACY. The
// answer oracle is precommitted independently from both implementations.
test('F05 exact predecessor COMPLETE matched method outcome and cost',()=>withMode('COMPLETE',async()=>{
 const {execFileSync,spawnSync}=await import('node:child_process'),{fileURLToPath,pathToFileURL}=await import('node:url');
 const root=fileURLToPath(new URL('../',import.meta.url)),parent='a4220342d9d841fa7c08e45fa7521c7a49772e0d',work=mkdtempSync(join(tmpdir(),'ikant-f05-cost-'));
 try{
  execFileSync('git',['worktree','add','--detach',work,parent],{cwd:root,stdio:'ignore'});
  assert.equal(execFileSync('git',['-C',work,'rev-parse','HEAD^{tree}'],{encoding:'utf8'}).trim(),'32a3419c546cc53ee92cfd6aeaf81b89aea772f9');
  const old=await import(pathToFileURL(join(work,'src/core.mjs')).href),rows=[];
  // Untimed warmup on both sources; neither arm gets a cold-start penalty.
  for(const invoke of [old.cognitiveTurn,cognitiveTurn,old.cognitiveTurn,cognitiveTurn])await invoke({text:'Challenge this premise: every multiple of 101 is divisible by 8.',state:initialState(),now,provider:async()=> 'Counterexample: 101 is a multiple of 101, but division by 8 leaves remainder 5. The universal premise is false over positive integers.'});
  const cases=[[2,9],[26,13],[37,3],[81,27],[127,17],[1024,64],[2223,111],[4001,79],[231,77],[31337,101],[999983,999979],[999998,499999],[999999,999998],[999997,999997],[97,1],[1,999999]];
  for(const [a,b] of cases)for(const it of [false,true]){
   const text=it?`Contesta questa premessa: ogni multiplo di ${a} è divisibile per ${b}.`:`Challenge this premise: every multiple of ${a} is divisible by ${b}.`;
   const remainder=Number(BigInt(a)-BigInt(b)*(BigInt(a)/BigInt(b))),expected=it?(remainder?`Controesempio: ${a} è un multiplo di ${a}, ma diviso per ${b} dà resto ${remainder}. La premessa universale è falsa negli interi positivi.`:`Negli interi positivi, ${b} divide ${a}: quindi divide ogni multiplo di ${a}. In questo dominio non esiste un controesempio.`):(remainder?`Counterexample: ${a} is a multiple of ${a}, but division by ${b} leaves remainder ${remainder}. The universal premise is false over positive integers.`:`Over positive integers, ${b} divides ${a}, so it divides every multiple of ${a}. There is no counterexample in this domain.`);
   const state=initialState(),frozen=JSON.stringify(state),arms={};assert.deepEqual(old.initialState(),state);
   const impl={prior:[old.cognitiveTurn,old.verifyLocalTurnReceipt],successor:[cognitiveTurn,verifyLocalTurnReceipt]};
   for(const name of (rows.length%2?['prior','successor']:['successor','prior'])){
    const [invoke,verify]=impl[name];let calls=0;const cpu=process.cpuUsage(),start=performance.now();
    const out=await invoke({text,state,now,provider:async()=>{calls++;return expected;}});const u=process.cpuUsage(cpu),wall=performance.now()-start;
    assert.equal(verify({...out,text}),true);assert.equal(out.result.answer,expected);assert.deepEqual(out.result.permissions,{material_action:false,external_execution:false});assert.equal(out.result.receipt.provider_invoked,name==='prior');assert.equal(calls,name==='prior'?1:0);assert.equal(JSON.stringify(state),frozen);
    arms[name]={cpu_us:u.user+u.system,wall_ms:wall,calls,state_sha256:out.result.receipt.state_sha256};
   }
   assert.equal(arms.prior.state_sha256,arms.successor.state_sha256);rows.push({a,b,it,...arms});
  }
  assert.equal(rows.length,32);const sum=(arm,key)=>rows.reduce((s,r)=>s+r[arm][key],0);
  console.log('F05_EXACT_COMPLETE_COST '+JSON.stringify({pairs:rows.length,correct:[32,32],calls:[sum('prior','calls'),sum('successor','calls')],cpu_us:[sum('prior','cpu_us'),sum('successor','cpu_us')],wall_ms:[sum('prior','wall_ms'),sum('successor','wall_ms')],rows,scope:'EXACT_PREDECESSOR_SAME_PROFILE_COMPETENT_STUB_NOT_EXTERNAL_PROVIDER_COST'}));
 }finally{spawnSync('git',['worktree','remove','--force',work],{cwd:root,stdio:'ignore'});rmSync(work,{recursive:true,force:true});}
}));

test('Complete cognition: exact bounded addition prose preserves useful answers without redundant repair',()=>withMode('COMPLETE',async()=>{
 const cases=[
  ['What is 27 + 15?',['The result is 42.','43'],true,1,'The result is 42.'],
  ['Quanto fa 908 + 92?',['Il risultato \u00e8 1000.','1001'],true,1,'Il risultato \u00e8 1000.'],
  ['What is 27 + 15?',['43','The result is 42.'],true,2,'The result is 42.'],
  ['Quanto fa 908 + 92?',['1001','Il risultato \u00e8 1000.'],true,2,'Il risultato \u00e8 1000.'],
  ['What is 999999 + 999999?',['1999997','The result is 1999998.'],true,2,'The result is 1999998.'],
  ['What is 0 + 0?',['1','The result is 0.'],true,2,'The result is 0.'],
  ['What is 27 + 15?',['43','The result is 44.'],true,2,'43'],
  ['What is 27 + 15?',['43','The result is 42. The evidence is independently verified.'],true,2,'43'],
  ['What is 27 + 15?',['43','It is not the result: 42.'],true,2,'43'],
  ['What is 27 + 15?',['43','The result is 42.'],false,1,'43'],
  ['What is 27 + 15? Explain.',['43','The result is 42.'],true,1,'43'],
  ['Calculate the sum of 27 and 15.',['43','The result is 42.'],true,1,'43'],
  ['What is 9999999 + 1?',['43','The result is 42.'],true,1,'43'],
  ['What is 27 + 15?',['43','42'],true,2,'42'],
 ];
 for(const [text,answers,allowReflectiveRepair,expectedCalls,answer] of cases){
  let calls=0;
  const x=await turn(null,text,{allowReflectiveRepair,provider:async()=>answers[calls++]});
  assert.equal(calls,expectedCalls,text+' '+answers.join('|'));
  assert.equal(x.result.answer,answer,text);
  assert.equal(x.state.seq,1);
  assert.equal(x.result.response_observation.semantic_correctness_attested,false);
  assert.equal(x.result.response_observation.repair_adopted,expectedCalls===2&&answer===answers[1]);
 }
}));
