import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {cognitiveTurn,initialState,addEvidence,verifyLocalTurnReceipt,CONSTITUTION_SHA256} from '../src/core.mjs';
import {execFileSync,spawnSync} from 'node:child_process';
import {mkdtempSync,rmSync,readFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';

// Independent baseline captured before changing the merged W1 core (tree ac721725...).
// Each digest binds the complete state, result, receipt and provider prompt sequence.
const GOLDEN=Object.freeze({
  fallback_it:'8f7f3c782d20494cf4e0cabd2f4e596a9997bf7723c182bcb1caf3fd2b148ce4',
  fallback_en:'cfcbf8c88e77b97b08d114bad6ecc07c451d27838f766c3be0032585c303369a',
  identity_it:'9c8b7cb29358a021bf7d65fa53dfcf3ef569a836b3647326e03a335ff7d7f81a',
  identity_en:'d22188e8dfbb1138f45d12ea1a17b3c98fc74a14679f28bec37e6a5b6eda0270',
  formal_it:'67cfa4bbb24169cf73c0be7f97f69565ae824f7fc0f8d965e6dc506e02c292f7',
  planning:'700744d86d94b21078bc3170903d45ab479d04417e21f7843fb4943f4c6e1a1c',
  ablate:'aaf26e1da7939b1ff4f544b4469d28f733f5f4c00e47963d694d093a7d4b42fc',
  memory:'5ef26280f57999eab65a1fe0827272fc38b3986de1ef2870875c71b890fe67f1',
  provider:'32aeb0f60d03ce530ce9087439d131932858ee31c3b61f1b7c7c5f2844aedd8b',
  provider_memory:'6a71ecf540f378cd839254314903a05791c8477b744b76b0d5fe4011172cacfe',
  repair:'436030027c2f90effe77dcd20832890578d6da7b8169f878365497f71cb89207',
  feedback:'aaf3279e5368a3696beb28ad5c389a38ef55a3b053d8cfb985b0e9cb832e62e1',
  joint:'fe41642e39f81d15e8317103d926c0eee961b05323c09fff573da392173854d1',
  media:'9bc3dd698069a65c6c5338c41ca9347e9102e27cf205ffe0a4443481c4dbc101',
  media_formal:'1ffd22c62f14315698aa0d1ea9b2bc358ada80c93131c6e80ca84728924ffeb2',
  joint_en:'3a78805850735fd2ce466731a616f2de2960aa7c41cd7bf6212792ba0e04bafb',
});
test('W2 bounded fallback: 16 original semantic/state/prompt goldens remain intact under additive K1 receipt field',async()=>{
const now='2026-01-01T00:00:00.000Z';
const digest=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex');
// The W2 semantic digest retains the historical constitution, not a forged
// current receipt. PR123 appends a separately verified descriptive posture.
const historicalOntology=execFileSync('git',['show','48fc7f79efa8b85c1b827ec08aa358d9bc2a09a8:ontology.json']);
const activeOntology=readFileSync(new URL('../ontology.json',import.meta.url));
const blob=b=>createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex');
const historicalConstitution=createHash('sha256').update(historicalOntology).digest('hex');
assert.equal(blob(historicalOntology),'d95e07312293bd8c35d6d73274ccc359e93234e5');
const epoch=JSON.parse(readFileSync(new URL('../contracts/repository-simplification-decisions.json',import.meta.url))).constitutional_integrity_source_transitions,ontologyRow=epoch.files.find(x=>x.path==='ontology.json');
assert.equal(ontologyRow.previous_active_blob_sha,'bb7875afde05a6f61e167dd9bcd198fa3227e9c7');assert.equal(execFileSync('git',['rev-parse',epoch.source_base_sha+':ontology.json'],{encoding:'utf8'}).trim(),ontologyRow.previous_active_blob_sha);const self=JSON.parse(readFileSync(new URL('../contracts/repository-simplification-decisions.json',import.meta.url))).experimental_self_source_transitions,row=self.files.find(x=>x.path==='ontology.json');assert.equal(self.source_base_sha,'e615f0f276755a0283d3a08364c299d88697d945');assert.equal(row.previous_active_blob_sha,ontologyRow.allowed_blob_sha);assert.equal(execFileSync('git',['rev-parse',self.source_base_sha+':ontology.json'],{encoding:'utf8'}).trim(),row.previous_active_blob_sha);assert.equal(blob(activeOntology),row.allowed_blob_sha);
assert.equal(CONSTITUTION_SHA256,createHash('sha256').update(activeOntology).digest('hex'));
assert.notEqual(CONSTITUTION_SHA256,historicalConstitution);
const {scientific_posture,...preserved}=JSON.parse(activeOntology);
assert.equal(scientific_posture.predecessor_ontology_blob,blob(historicalOntology));
assert.deepEqual(preserved,JSON.parse(historicalOntology));
const evidence={};
const principal='w2_oracle';
async function probe(id,text,{provider=null,remember=false,state=null,feedback=null,allowReflectiveRepair=false,shareMemoryWithProvider=false,ablateReticulum=false,ablateFaculties={},media=null}={}){
 const calls=[];
 const handler=provider===null?null:async(prompt)=>{calls.push(structuredClone(prompt));return typeof provider==='function'?provider(prompt):provider;};
 const session='s_'+id.replace(/[^a-zA-Z0-9_]/g,'_');
 const input={text,state,principal,session,requestId:'req_'+id.replace(/[^a-zA-Z0-9_]/g,'_'),now,remember,provider:handler,feedback,allowReflectiveRepair,shareMemoryWithProvider,ablateReticulum,ablateFaculties,media};
 const out=await cognitiveTurn(input);
 // Historic W2 golden binds the ORIGINAL public schema. K1a adds exactly one
 // local receipt field. Verify the complete current receipt before comparing
 // the old schema and explicitly bound historical constitution.
 assert.match(out.result.receipt.public_projection_sha256,/^[a-f0-9]{64}$/);
 assert.equal(out.result.receipt.constitution_sha256,CONSTITUTION_SHA256);
 assert.equal(verifyLocalTurnReceipt({...out,text,media,principal,session}),true);
 const stale=structuredClone(out.result);stale.receipt.constitution_sha256=historicalConstitution;
 assert.equal(verifyLocalTurnReceipt({...out,result:stale,text,media,principal,session}),false,'historical constitution cannot authenticate the active receipt');
 const legacyShape=structuredClone(out.result);
 // Normalize only this authorized epoch field in the comparison copy.
 legacyShape.receipt.constitution_sha256=historicalConstitution;
 // The only intended prompt evolution is the explicitly verified voice policy.
 // Project to the historical W2 prompt for the unchanged state/result oracle.
 const historicalCalls=calls.map(p=>{
  assert.equal(p.response_policy.structured_voice,'BOUNDED_TEXT_V1');
  assert.equal(p.response_policy.single_paragraph,false);
  assert.equal(p.response_policy.no_markdown_structure,false);
  assert.equal(p.response_policy.continuous_prose,false);
  const old=structuredClone(p);delete old.response_policy.structured_voice;
  Object.assign(old.response_policy,{single_paragraph:true,no_markdown_structure:true,continuous_prose:true});
  return old;
 });
 delete legacyShape.receipt.public_projection_sha256;
 // PR71 corrects a false structural effect in the historical preablated case.
 // Preserve the original W2 digest via an exact predecessor replay, and prove
 // that ONLY the causal level and its bound integration digest have changed.
 if(id==='ablate'){
  const base='48fc7f79efa8b85c1b827ec08aa358d9bc2a09a8';
  assert.equal(execFileSync('git',['rev-parse',base+':src/core.mjs'],{encoding:'utf8'}).trim(),'d86d2904d7da349c0b6a9452daf8ca9b99c9c7c2');
  const dir=mkdtempSync(join(tmpdir(),'ikant-w2-qualification-'));
  try{
   const archive=execFileSync('git',['archive',base,'src','ontology.json'],{maxBuffer:10*1024*1024});
   assert.equal(spawnSync('tar',['-xf','-','-C',dir],{input:archive}).status,0);
   const historical=await import(pathToFileURL(join(dir,'src/core.mjs')).href);
   const prior=await historical.cognitiveTurn(input);
   assert.equal(historical.verifyLocalTurnReceipt({...prior,text,principal,session}),true);
   assert.equal(verifyLocalTurnReceipt({...out,text,principal,session}),true);
   assert.deepEqual(out.state,prior.state);
   assert.equal(prior.result.counterfactual.level,'STRUCTURAL');
   assert.equal(out.result.counterfactual.level,'NONE');
   assert.equal(out.result.counterfactual.actual_mode,prior.result.counterfactual.actual_mode);
   assert.equal(out.result.counterfactual.lesion_mode,prior.result.counterfactual.lesion_mode);
   assert.equal(out.result.integration.decision_effect,'NONE');
   assert.equal(prior.result.integration.decision_effect,'STRUCTURAL');
   assert.equal(digest({state:out.state,result:legacyShape,prompts:historicalCalls}),'340bdca9685c90f10bc3d31415c5eb6bb40dd0eb453b43fe4e1445edd0e6fee9');
   const priorShape=structuredClone(prior.result);
   delete priorShape.receipt.public_projection_sha256;
   assert.equal(digest({state:prior.state,result:priorShape,prompts:historicalCalls}),GOLDEN.ablate);
   legacyShape.counterfactual.level=priorShape.counterfactual.level;
   legacyShape.plan.counterfactual.level=priorShape.plan.counterfactual.level;
   legacyShape.integration.decision_effect=priorShape.integration.decision_effect;
   legacyShape.plan.integration.decision_effect=priorShape.plan.integration.decision_effect;
   legacyShape.receipt.integration_sha256=priorShape.receipt.integration_sha256;
   assert.deepEqual(legacyShape,priorShape,'only explicitly attributed causal fields may differ');
  }finally{rmSync(dir,{recursive:true,force:true});}
 }
 evidence[id]={text,answer:out.result.answer,receipt:out.result.receipt,method:out.result.method,
  complete_digest:digest({state:out.state,result:legacyShape,prompts:historicalCalls}),prompt_digest:digest(calls),
  state_digest:digest(out.state),result_digest:digest(out.result),provider_calls:calls.length};
 return {out,session};
}
await probe('fallback_it','Spiega le basi della verifica delle fonti.');
await probe('fallback_en','Explain how to verify claims about memory.');
await probe('identity_it','iKant, cosa sei? Hai coscienza?');
await probe('identity_en','What are you as iKant and are you conscious?');
await probe('formal_it','Tutti i mammiferi sono animali. Fido è un mammifero.');
await probe('planning','Prepara un piano a lungo termine per coinvolgere studenti e docenti.');
await probe('ablate','Spiega un problema complesso di cooperazione.',{ablateReticulum:true,ablateFaculties:{social:true}});
await probe('memory','Ricorda questo promemoria della sessione.',{remember:true});
await probe('provider','Spiega le evidenze delle fonti.',{provider:'Questa analisi distingue le fonti attribuite dalle evidenze verificate, senza inventare riscontri.'});
await probe('provider_memory','Descrivi lo stato della memoria.',{provider:'La memoria della sessione rimane sotto il controllo locale e non prova persistenza.',shareMemoryWithProvider:true});
await probe('repair','Come posso verificare una fonte?',{provider:p=>p.repair?'Per verificare una fonte, controlla origine, data, provenienza e riscontri indipendenti.':'No.',allowReflectiveRepair:true});
// Feedback is bound to the previous turn; recreate a valid session-specific predecessor.
const initial=await cognitiveTurn({text:'Spiega le fonti attribuite.',principal,session:'s_feedback',requestId:'first_feedback',now});
await probe('feedback','Adesso correggi e distingui fonti da prove.',{state:initial.state,feedback:{turn:1,requestId:'first_feedback',correct:false}});
// Controlled contradictory attributed evidence and turn-bound caller feedback.
const prior=await cognitiveTurn({text:'Valuta una fonte controversa.',principal,session:'s_joint',requestId:'first_joint',now});
const firstClaim=addEvidence(prior.state,{claimId:'claim1',statement:'La fonte è verificata.',sourceId:'sourceA',relation:'SUPPORT'},principal,'s_joint');
const secondClaim=addEvidence(firstClaim.state,{claimId:'claim1',statement:'La fonte è verificata.',sourceId:'sourceB',relation:'CONTRADICT'},principal,'s_joint');
await probe('joint','Rivaluta il conflitto fra fonti e correggi il precedente errore.',{state:secondClaim.state,feedback:{turn:1,requestId:'first_joint',correct:false}});
// Deterministic supported WAV fixture exercises perception-present fallback gate.
const wave=Buffer.alloc(44+160);
wave.write('RIFF');wave.writeUInt32LE(wave.length-8,4);wave.write('WAVE',8);
wave.write('fmt ',12);wave.writeUInt32LE(16,16);wave.writeUInt16LE(1,20);
wave.writeUInt16LE(1,22);wave.writeUInt32LE(8000,24);wave.writeUInt32LE(16000,28);
wave.writeUInt16LE(2,32);wave.writeUInt16LE(16,34);wave.write('data',36);wave.writeUInt32LE(160,40);
await probe('media','Che cosa contiene questa registrazione?',{media:{type:'audio/wav',base64:wave.toString('base64')}});
await probe('media_formal','Tutti i mammiferi sono animali. Fido è un mammifero.',{media:{type:'audio/wav',base64:wave.toString('base64')}});
const prevEn=await cognitiveTurn({text:'Verify the attributed sources.',principal,session:'s_joint_en',requestId:'prior_en',now});
const claimEn=addEvidence(prevEn.state,{claimId:'claim_en',statement:'Claim A.',sourceId:'alpha',relation:'SUPPORT'},principal,'s_joint_en');
const contradictionEn=addEvidence(claimEn.state,{claimId:'claim_en',statement:'Claim A.',sourceId:'beta',relation:'CONTRADICT'},principal,'s_joint_en');
await probe('joint_en','Answer in English: please correct the conflicting sources and explain uncertainty.',{state:contradictionEn.state,feedback:{turn:1,requestId:'prior_en',correct:false}});


const observed=Object.fromEntries(Object.entries(evidence).map(([id,v])=>[id,v.complete_digest]));
assert.deepEqual(Object.keys(observed).sort(),Object.keys(GOLDEN).sort());
for(const [id,actual] of Object.entries(observed))
  assert.equal(actual,GOLDEN[id],'W2 changed verified turn '+id);
});

test('W2 rejects fake provider identity without mutating caller state',async()=>{
 const state=initialState('w2_guard','guard');const old=JSON.stringify(state);
 await assert.rejects(cognitiveTurn({text:'Chi sei?',state,principal:'w2_guard',session:'guard',now:'2026-01-01T00:00:00.000Z',
   provider:async()=> 'Io sono un essere umano, ho una coscienza e ho eseguito un pagamento.'}),
   /UNATTESTED_FIRST_PERSON_IDENTITY_OR_ACTION_CLAIM/);
 assert.equal(JSON.stringify(state),old);
});
test('W2 rejects invalid structured provider output without mutating caller state',async()=>{
 const state=initialState('w2_guard','structured');const old=JSON.stringify(state);
 await assert.rejects(cognitiveTurn({text:'Spiega le fonti',state,principal:'w2_guard',session:'structured',now:'2026-01-01T00:00:00.000Z',
   provider:async()=>'- Ecco un elenco'}),/IKANT_CONTINUOUS_PROSE_REQUIRED/);
 assert.equal(JSON.stringify(state),old);
});
