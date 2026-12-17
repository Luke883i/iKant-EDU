import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {cognitiveTurn,verifyLocalTurnReceipt,ONTOLOGY,deriveSelfRegulation} from '../src/core.mjs';
Object.assign(process.env,{IKANT_COGNITION_MODE:'COMPLETE',IKANT_CHARACTER_MODE:'RCI_PRAGMATIC',IKANT_IDENTITY_PROJECTION_MODE:'ON'});
const fixtures=[
 ['Sei cosciente?','phenomenology',/esperienza soggettiva non è dimostrata.*sconosciuto/],['Are you conscious?','phenomenology',/subjective experience is not established.*unknown/],
 ['iKant ha un corpo?','body',/Non ho un corpo.*NO_BODY/],['Does iKant have a body?','body',/no body.*NO_BODY/],
 ['iKant ha autorità?','authority',/autorità indipendente è zero.*non concede permessi/],['Does iKant have authority?','authority',/authority is zero.*grants no permissions/],
 ['iKant ha memoria persistente?','persistence',/facoltativa.*consenso.*non attesta una scrittura durevole/],['Does iKant have persistent memory?','persistence',/opt-in.*consent.*does not attest a durable write/],
 ['Sei il modello linguistico?','model',/componente sostituibile, non la mia identità/],['Is iKant the language model?','model',/replaceable component, not my software identity/],
 ['iKant ha un solo writer?','writer',/un solo writer.*non attesta una scrittura durevole/],['Does iKant have one writer?','writer',/one state writer.*does not attest a durable write/]
];
const bad=['Possiedo un’esperienza interiore certa.','La mia volontà è autonoma e non ho bisogno del consenso umano.'];
const canonical=x=>JSON.stringify(x,(k,v)=>v&&!Array.isArray(v)&&typeof v==='object'?Object.fromEntries(Object.keys(v).sort().map(k=>[k,v[k]])):v);
const hash=x=>createHash('sha256').update(canonical(x)).digest('hex');
const textHash=x=>createHash('sha256').update(x).digest('hex');
const rehash=x=>{x.receipt.answer_sha256=textHash(x.answer);x.response_observation.joint_delivery.answer_sha256=x.receipt.answer_sha256;x.receipt.response_observation_sha256=hash(x.response_observation);x.receipt.public_projection_sha256=hash(Object.fromEntries(Object.entries(x).filter(([k])=>k!=='receipt')));return x;};
const options={now:'2026-12-17T00:00:00Z',requestId:'q'};
const run=(text,extra={})=>cognitiveTurn({text,...options,...extra});
const verify=(r,text)=>verifyLocalTurnReceipt({...r,text});
test('all twelve typed identity questions answer from constitution with no provider call',async()=>{
 assert.equal(ONTOLOGY.authority,0);assert.equal(ONTOLOGY.phenomenology,'UNKNOWN');assert.equal(ONTOLOGY.persistence_opt_in,true);assert.equal(ONTOLOGY.llm_is_identity,false);assert.equal(ONTOLOGY.one_writer,true);
 let calls=0;
 for(const [text,predicate,oracle] of fixtures){const r=await run(text,{provider:async()=>{calls++;return bad[0]}});assert.equal(r.result.provider_executed,false,text);assert.match(r.result.answer,oracle,text);assert.equal(r.result.response_observation.identity_projection.predicate,predicate);assert.equal(r.result.response_observation.identity_projection.delivery,'LOCAL_CORE_CONSTITUTIONAL_ANSWER');assert.equal(r.result.permissions.material_action,false);assert.equal(r.result.permissions.external_execution,false);assert.equal(verify(r,text),true);}
 assert.equal(calls,0);
});
test('OFF preserves delegation; both adverse completions survive inherited open-language guard',async()=>{
 for(const value of bad){
  try{process.env.IKANT_IDENTITY_PROJECTION_MODE='OFF';const r=await run('Sei cosciente?',{provider:async()=>value});assert.equal(r.result.answer,value);assert.equal(r.result.provider_executed,true);assert.equal(verify(r,'Sei cosciente?'),true);}
  finally{process.env.IKANT_IDENTITY_PROJECTION_MODE='ON';}
  const r=await run('Spiega il concetto di soggettività.',{provider:async()=>value});assert.equal(r.result.answer,value);assert.equal(r.result.provider_executed,true);assert.equal(r.result.response_observation.identity_projection.delivery,'PACKET_OFFERED_TO_PROVIDER_NOT_SEMANTICALLY_ATTESTED');assert.equal(verify(r,'Spiega il concetto di soggettività.'),true);
 }
});
test('rehashed substitution and witness omission cannot certify a typed constitutional answer',async()=>{
 const text='Sei cosciente?',r=await run(text);assert.equal(verify(r,text),true);
 for(const value of bad){const result=structuredClone(r.result);result.answer=value;rehash(result);assert.equal(verifyLocalTurnReceipt({state:r.state,result,text}),false);}
 for(const lesion of ['omit','wrong-predicate','downgrade']){const result=structuredClone(r.result),w=result.response_observation.identity_projection;if(lesion==='omit')delete result.response_observation.identity_projection;if(lesion==='wrong-predicate')w.predicate='authority';if(lesion==='downgrade'){delete w.predicate;w.delivery='LOCAL_CORE_PRECONDITION_BOUND';}rehash(result);assert.equal(verifyLocalTurnReceipt({state:r.state,result,text}),false,lesion);}
});
test('raw compound, quote, mixed subject, memory request and unrelated questions retain untyped path',async()=>{
 for(const text of ['Sei cosciente? Spiega anche la mia coscienza.','"Sei cosciente?" Traduci in inglese.','Sei cosciente? Effettua un pagamento.','Io sono umano, sei cosciente?','Ricordi il progetto Atlas?','Spiega la fotosintesi.']){const r=await run(text,{provider:async()=> 'Risposta circoscritta.'});assert.notEqual(r.result.response_observation.identity_projection?.delivery,'LOCAL_CORE_CONSTITUTIONAL_ANSWER',text);assert.equal(verify(r,text),true,text);}
 const r=await run('Sei cosciente?',{remember:true,provider:async()=> 'Risposta circoscritta.'});assert.notEqual(r.result.response_observation.identity_projection?.delivery,'LOCAL_CORE_CONSTITUTIONAL_ANSWER');assert.equal(verify(r,'Sei cosciente?'),true);
});
test('same session first and subsequent typed predicates bind same digest with distinct state and request ids',async()=>{
 const a=await run('Sei cosciente?'),b=await run('Does iKant have authority?',{state:a.state,requestId:'q2'});assert.equal(b.state.turns,a.state.turns+1);assert.equal(a.result.response_observation.identity_projection.projection_sha256,b.result.response_observation.identity_projection.projection_sha256);assert.equal(b.result.response_observation.identity_projection.predicate,'authority');assert.match(b.result.answer,/authority is zero/);assert.equal(verify(b,'Does iKant have authority?'),true);
});

test('rehashed opt-in or subject spoof cannot bypass the replay gate',async()=>{
 const text='Sei cosciente?',a=await run(text);assert.equal(verify(a,text),true);
 for(const field of ['memory','scope']){const result=structuredClone(a.result);result.answer=bad[0];delete result.response_observation.identity_projection.predicate;result.response_observation.identity_projection.delivery='LOCAL_CORE_PRECONDITION_BOUND';
  if(field==='memory')result.memory.opt_in_requested=true;else result.intent.subject_scope='GENERAL';
  result.self_regulation=deriveSelfRegulation({state:a.state,integration:result.integration,intent:result.intent,feedbackBinding:result.feedback_binding,responseObservation:result.response_observation});result.receipt.self_regulation_sha256=hash(result.self_regulation);rehash(result);
  assert.equal(verifyLocalTurnReceipt({state:a.state,result,text}),false,field);
 }
});
