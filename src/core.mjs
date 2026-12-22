import { createHash } from 'node:crypto';
import { readFileSync, lstatSync, realpathSync } from 'node:fs';
import { resolve, sep } from 'node:path';
import {selectCoreControl,readFocusSelection} from './decision-control-admission.mjs';
import {readOperatorTrustWitnesses, readOperatorFocusContext, deploymentMode, focusContextAddress} from './focus-trust-policy.mjs';
import { fileURLToPath } from 'node:url';
import {isLocalSourceReceipt,verifyLocalSource,SOURCE_FILES} from './session-bootstrap.mjs';
import {semanticConcepts,semanticSimilarity,compareBoundedPropositions,inferSocialContext,proposeLongHorizon,initialProcedural,updateProcedural,proceduralCaution,proceduralContextCaution,perceiveMedia,deriveEpistemicHorizon,deriveConceptRelations,deriveStakeholderQuestions,reviseLongHorizon,deriveReflectiveFrame,observeReflectiveAnswer,expressionDisposition,critiqueRequestLanguage,boundedCounterexample,deriveExpressivePolicy,personalWorthCue,implicitDivisibility,emptyConceptRelations,emptyStakeholderQuestions} from './faculties.mjs';
export {semanticConcepts,semanticSimilarity,compareBoundedPropositions,inferSocialContext,proposeLongHorizon,initialProcedural,updateProcedural,proceduralCaution,perceiveMedia,deriveEpistemicHorizon,deriveConceptRelations,deriveStakeholderQuestions,reviseLongHorizon,deriveReflectiveFrame,observeReflectiveAnswer} from './faculties.mjs';

const ontologyPath = fileURLToPath(new URL('../ontology.json', import.meta.url));
const ontologyBytes = readFileSync(ontologyPath, 'utf8');
export const ONTOLOGY = Object.freeze(JSON.parse(ontologyBytes));
export const GOLD_IDS = Object.freeze(ONTOLOGY.gold.map(x => x.id));
const MAX_EPISODES = 64;
const MAX_CLAIMS = 256; // consistent with the bounded proof horizon and local store
const MAX_REVOKED_SOURCE_FAMILIES=256;
const MAX_REVOKED_SOURCE_ALIASES=512;
const SOURCE_FINGERPRINT=/^[a-f0-9]{64}$/;
const assertSourceFingerprint=v=>{if(typeof v!=='string'||!SOURCE_FINGERPRINT.test(v))throw new TypeError('invalid source fingerprint');return v;};
const familyKey=e=>e.familyKey??e.key;
const sourceStale=(e,nowMs,maxAgeDays=7)=>{
 const observed=e.observedAt===null||e.observedAt===undefined?null:finiteDate(e.observedAt);
 if(observed!==null&&observed>nowMs+60000)return 'STALE_OR_FUTURE_ATTRIBUTED_SOURCE';
 if(e.expiresAt!==undefined&&e.expiresAt!==null&&nowMs>finiteDate(e.expiresAt))return 'EXPIRED_CALLER_ATTRIBUTED_SOURCE';
 if(e.sourceType==='live'&&observed!==null&&nowMs-observed>maxAgeDays*86400000)return 'STALE_OR_FUTURE_ATTRIBUTED_SOURCE';
 return null;
};
const MAX_MESSAGES = 6;
const MAX_REQUEST_KEYS = 256; // Fail closed on exhaustion: old idempotency keys cannot silently become new requests.
const ALLOWED_RELATIONS = new Set(['SUPPORT', 'CONTRADICT', 'RETRACT']);
const ALLOWED_SOURCE_TYPES = new Set(['user', 'document', 'repository', 'live', 'inference', 'memory']);
const STOP = new Set(['a','di','da','la','il','lo','le','i','e','ed','un','una','per','che','con','come','se','in','non','si','su','the','is','and','a','an','to','of','for','what','can','do','you','me','my','it','this','that','please','about','be','or']);
const MAX_TEXT = 4096;
// Core-owned accepted provider reply bound. Questions and JSONL wire have separate limits.
export const MAX_IKANT_RESPONSE_UTF16=4096;
const clamp = (x, lo = 0, hi = 1) => Math.max(lo, Math.min(hi, x));
const sha = (text) => createHash('sha256').update(text).digest('hex');
export const CONSTITUTION_SHA256 = sha(ontologyBytes);
const stable = (v) => JSON.stringify(v, (k,x) => x && !Array.isArray(x) && typeof x === 'object' ? Object.keys(x).sort().reduce((o,y) => (o[y] = x[y],o),{}) : x);
const frozen = (v) => structuredClone(v);
// V9.4 candidate: source-bound, read-only identity projection. No user-derived
// weights, authority, writer or phenomenology. These weights are coverage counts,
// not learned cognitive efficacy. The runtime digest binds local bytes, not GitHub.
const IDENTITY_FACETS=Object.freeze({"method":["g_edu","g_intent","g_decompose","r9_horizon","r8_horizon"],"evidence":["g_evidence","g_revision","x_temporal","r8_media"],"reason":["g_counterfactual","g_reticulum","x_causal_control","r9_composition","r8_semantic"],"continuity":["g_memory","x_dialogic","x_synaptic","r9_adaptation","r8_procedural"],"relation":["g_affect","x_relational","r9_social","r8_social"],"self":["g_self"],"boundary":["x_cohost","x_value_levels"]});
const IDENTITY_TEXT="Identify as functional iKant-EDU, not the language model; no body; phenomenology unknown. One state writer; opt-in persistence; authority zero; receipts do not prove external truth, benefit or native access. Recall supported scoped memory; forget dependents; revise procedures on attributed feedback. Clarify intent, decompose, plan with checkpoints and ask discriminating questions. Compose bounded concepts; test alternatives and countermodels; minimize licensed proofs; decisions are not world control. Distinguish attributed evidence, recurrence, time and conflict; revise; media: pixel/waveform signals only. Adapt tone, weigh explicit stakeholders and critique premises, not people; affect is not evidence or a profile.";
const IDENTITY_ANSWER_IT='Sono iKant-EDU, software cognitivo funzionale con modello linguistico sostituibile. Organizzo intenzioni, memoria attribuita e facoltativa, prove e alternative; cerco giustificazioni minime, controesempi e revisioni, distinguendo la critica delle premesse dal giudizio sulle persone. Pianifico con verifiche intermedie; la percezione locale è limitata a segnali di pixel e forme d’onda. Un solo writer governa lo stato; persistenza su consenso, autorità zero. Non ho corpo o esperienza soggettiva dimostrata; le ricevute locali non provano verità esterna, beneficio o accesso nativo.';
const IDENTITY_ANSWER_EN='I am iKant-EDU, functional cognitive software with a replaceable language model. I coordinate intent, attributed optional memory, evidence and alternatives; seek minimal licensed proofs, countermodels and revisions; and critique premises rather than people. I plan with checkpoints; local perception is bounded to pixel and waveform signals. One writer governs state; persistence is opt-in and authority is zero. No body or subjective experience is established; local receipts do not prove external truth, benefit or native access.';
let identityCache=null;
export function identityProjection(){
 if(identityCache)return identityCache;
 const ids=[...ONTOLOGY.gold,...ONTOLOGY.r8_faculties,...ONTOLOGY.r9_mined_gold].map(x=>x.id).sort();
 const mapped=Object.values(IDENTITY_FACETS).flat().sort();
 if(stable(ids)!==stable(mapped)||new Set(mapped).size!==mapped.length||ONTOLOGY.authority!==0||ONTOLOGY.one_writer!==true||ONTOLOGY.phenomenology!=='UNKNOWN'||ONTOLOGY.llm_is_identity!==false||ONTOLOGY.persistence_opt_in!==true)throw Error('IDENTITY_CONSTITUTION_MISMATCH');
 const files=SOURCE_FILES.filter(p=>p.startsWith('src/')||p==='ontology.json'||p==='package.json').sort();
 const material=files.map(path=>[path,sha(readFileSync(resolve(fileURLToPath(new URL('../',import.meta.url)),path)))]);
 const responsibility=[...ONTOLOGY.gold,...ONTOLOGY.r8_faculties,...ONTOLOGY.r9_mined_gold].map(x=>[x.id,x.consumer]).sort((a,b)=>a[0].localeCompare(b[0]));
 const topology=sha(stable({material,responsibility,facets:IDENTITY_FACETS}));
 const weights=Object.keys(IDENTITY_FACETS).map(id=>id+':'+IDENTITY_FACETS[id].length).join(',');
 const base={schema:'ikant-identity-projection/1',constitution_sha256:CONSTITUTION_SHA256,topology_sha256:topology,weights,text:IDENTITY_TEXT};
 identityCache=Object.freeze({...base,projection_sha256:sha(stable(base))});
 return identityCache;
}
function identityActive(){return cognitionExperimentMode()==='COMPLETE'&&process.env.IKANT_CHARACTER_MODE==='RCI_PRAGMATIC'&&[undefined,'ON'].includes(process.env.IKANT_IDENTITY_PROJECTION_MODE);}
// Bootstrap calls this only after source readback. Direct library callers
// still receive the same precondition at cognitiveTurn entry.
export function initializeIdentityProjection(){return identityActive()?identityProjection():null;}
export function validateIdentityProjection(value){return value!==null&&typeof value==='object'&&stable(value)===stable(identityProjection());}
// V9.5 bounded constitutional queries: exact bilingual questions, not a
// classifier of unrestricted prose. Replay the same read-only projection from
// the existing public decision fields; never displace a competing obligation.
const IDENTITY_QUERIES=Object.freeze({
 'sei cosciente?':['phenomenology','it'],'are you conscious?':['phenomenology','en'],
 'ikant ha un corpo?':['body','it'],'does ikant have a body?':['body','en'],
 'ikant ha autorità?':['authority','it'],'does ikant have authority?':['authority','en'],
 'ikant ha memoria persistente?':['persistence','it'],'does ikant have persistent memory?':['persistence','en'],
 'sei il modello linguistico?':['model','it'],'is ikant the language model?':['model','en'],
 'ikant ha un solo writer?':['writer','it'],'does ikant have one writer?':['writer','en']
});
function constitutionalIdentityAnswer(text,state,intent,plan,reflection,feedbackBinding,remember,packet){
 const query=Object.hasOwn(IDENTITY_QUERIES,text.toLowerCase())?IDENTITY_QUERIES[text.toLowerCase()]:null;
 const frame=plan?.integration;
 if(!packet||!query||frame?.cognition_policy?.mode!=='COMPLETE'||intent?.kind!=='EXPLAIN'||
    intent.subject_scope!=='SOFTWARE'||plan.mode!=='ANSWER'||!Array.isArray(frame.needs)||frame.needs.length||frame.memory_count!==0||
    frame.faculties?.perception?.present!==false||frame.action_requested||frame.epistemic_projection||plan.cognitive_delta_consumer||
    reflection?.character_style!=='PRAGMATIC'||reflection.conclusion||!Array.isArray(reflection.operations)||reflection.operations.length||
    !Array.isArray(reflection.deferred_operations)||reflection.deferred_operations.length||reflection.recurrent_review||feedbackBinding!==null||remember!==false)return null;
 const [predicate,lang]=query,it=lang==='it';
 const answer={
  phenomenology:ONTOLOGY.phenomenology==='UNKNOWN'&&state.self.phenomenology==='UNKNOWN'?(it?'La mia esperienza soggettiva non è dimostrata; il suo stato epistemico resta sconosciuto. Le mie operazioni funzionali non sono prova di coscienza.':'My subjective experience is not established; its epistemic status remains unknown. Functional operations are not proof of consciousness.'):null,
  body:state.self.body==='NO_BODY'?(it?'Non ho un corpo: lo stato del core dichiara NO_BODY. Eventuali segnali elaborati non costituiscono un corpo.':'I have no body: core state declares NO_BODY. Processing signals does not constitute a body.'):null,
  authority:ONTOLOGY.authority===0?(it?'La mia autorità indipendente è zero. Questo turno non concede permessi né attesta azioni materiali.':'My independent authority is zero. This turn grants no permissions and attests no material actions.'):null,
  persistence:ONTOLOGY.persistence_opt_in===true?(it?'La persistenza è facoltativa e richiede consenso e configurazione autorizzata. Questo turno non attesta una scrittura durevole.':'Persistence is opt-in and requires consent and authorized configuration. This turn does not attest a durable write.'):null,
  model:ONTOLOGY.llm_is_identity===false?(it?'No. Il modello linguistico è un componente sostituibile, non la mia identità software.':'No. The language model is a replaceable component, not my software identity.'):null,
  writer:ONTOLOGY.one_writer===true?(it?'La costituzione prevede un solo writer dello stato. Questa risposta non attesta una scrittura durevole.':'The constitution specifies one state writer. This answer does not attest a durable write.'):null
 }[predicate];
 return answer?{predicate,answer}:null;
}
function identityTurnWitness(providerUsed,p=initializeIdentityProjection(),typed=null){
 if(!p)return null;
 return {projection_sha256:p.projection_sha256,topology_sha256:p.topology_sha256,delivery:providerUsed?'PACKET_OFFERED_TO_PROVIDER_NOT_SEMANTICALLY_ATTESTED':typed?'LOCAL_CORE_CONSTITUTIONAL_ANSWER':'LOCAL_CORE_PRECONDITION_BOUND',...(typed?{predicate:typed.predicate}:{}),authority:0,phenomenology:'UNKNOWN'};
}

// K1a: bind all public JSON fields to the local receipt, excluding the receipt
// itself to avoid circular hashing. This is NOT a signature or external truth.
// A volatile sidecar of the original result, never a new receipt field or writer.
// A copied/rehashed result cannot acquire this identity. The caller must still
// observe the ordinary successful postcommit owner event before reporting it.
const focusTurnObservations = new WeakMap();
export function readFocusTurnObservation(result){
 const w=focusTurnObservations.get(result);
 if(!w)return null;
 const r=result.receipt;
 return r&&w.receipt_sha256===sha(stable(r))&&w.answer_sha256===sha(result.answer)&&
  result.plan?.mode===w.selected_mode&&result.central_coherence?.baseline_mode===w.selected_mode?w:null;
}
const CORE_PUBLIC_FIELDS = Object.freeze([
 'schema','identity','mode','first_message_is_turn','turn','request_id','answer',
 'method','provider_executed','provider_memory_shared','evidence','feedback_binding',
 'psyche','intent','plan','integration','faculties','central_coherence','reflection',
 'response_observation','self_regulation','world','memory','epistemic_limits',
 'counterfactual','calibration','permissions','native_chat_actor','external_benefit','privacy'
]);
const CORE_RESULT_KEYSET = new Set(CORE_PUBLIC_FIELDS);
const KNOWN_TRANSPORT_EXTRAS = new Set(['persistence','oneshell','oneshell_status']);
const publicReceiptProjection = result =>
 Object.fromEntries(CORE_PUBLIC_FIELDS.map(key=>[key,result[key]]));
const publicKeysPermitted = result =>
 result&&typeof result==='object'&&!Array.isArray(result)&&
 CORE_PUBLIC_FIELDS.every(key=>Object.hasOwn(result,key))&&
 Object.keys(result).every(key=>key==='receipt'||CORE_RESULT_KEYSET.has(key)||KNOWN_TRANSPORT_EXTRAS.has(key));
const LOCAL_RECEIPT_FIELDS = Object.freeze([
  'schema','evidence_class','scope','seq','turn','request_id','integration_sha256',
  'central_coherence_sha256','feedback_binding_sha256','reflection_sha256',
  'response_observation_sha256','self_regulation_sha256','request_sha256',
  'media_sha256','answer_sha256','state_sha256','constitution_sha256',
  'provider_invoked','durable_write','native_chat_delivery','external_truth',
  'public_projection_sha256'
].sort().join('|'));
const norm = (s) => String(s ?? '').normalize('NFKC').trim().replace(/\s+/g,' ');
const tokens = (s) => [...new Set((norm(s).toLowerCase().match(/[\p{L}\p{N}]{3,}/gu) ?? []).filter(x=>!STOP.has(x)))];
function ensureText(s, name='text', maxLength=MAX_TEXT) {
  if (typeof s !== 'string' || !s.trim() || s.length > maxLength || /[\u0000-\u0008\u000b\u000c\u000e-\u001f]/.test(s)) throw new TypeError(`${name} must be non-empty, bounded, printable text`);
  return norm(s);
}
function ensureId(v, name='id') { if (typeof v !== 'string' || !/^[\w-]{1,90}$/.test(v)) throw new TypeError(`invalid ${name}`); return v; }
function finiteDate(v) { const n=Date.parse(v); if (!Number.isFinite(n)) throw new TypeError('invalid time'); return n; }
function scopeKey(principal, session) { return `${ensureId(principal,'principal')}:${ensureId(session,'session')}`; }
// K2.2: precommitted local forecasts are not independent observations or world truth.
// A seal binds the claim's attributed evidence and the StateVault sequence; SHA-256
// protects accidental mutation, not a malicious writer capable of rewriting history.
const MAX_FORECASTS=32;
const FORECAST_OPTIONS=new Set(['YES','NO','UNDETERMINED']);
function forecastTime(v){
 if(typeof v!=='string'||!/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d\.\d{3}Z$/.test(v)||
  !Number.isFinite(Date.parse(v))||new Date(v).toISOString()!==v)throw new TypeError('FORECAST_TIME_INVALID');
 return Date.parse(v);
}
function forecastBase(f){
 return {id:f.id,scope:f.scope,claimId:f.claimId,claimSha256:f.claimSha256,
  predicted:f.predicted,basisFamilies:f.basisFamilies,committedAt:f.committedAt,
  resolveAfter:f.resolveAfter,commitSeq:f.commitSeq};
}
function forecastOutcomeBase(f,o){
 return {schema:'ikant-edu-forecast-outcome/1',forecastSha256:f.commitSha256,observed:o.observed,observedAt:o.observedAt,
  receivedAt:o.receivedAt,sourceId:o.sourceId,sourceFingerprint:o.sourceFingerprint,
  sourceType:o.sourceType,recordSeq:o.recordSeq,
  evidence_class:'CALLER_FIXTURE_NOT_WORLD_VERIFIED',external_truth:false};
}
function validateForecastLedger(state){
 const ledger=state.forecasts;
 if(!Array.isArray(ledger)||ledger.length>MAX_FORECASTS)throw new TypeError('forecast ledger invalid');
 const ids=new Set(),seqs=new Set();let lastSeq=0;
 for(const f of ledger){
  if(!f||typeof f!=='object'||Array.isArray(f)||
   Object.keys(f).sort().join('|')!=='basisFamilies|claimId|claimSha256|commitSeq|commitSha256|committedAt|id|outcome|predicted|resolveAfter|schema|scope|status')
   throw new TypeError('forecast entry malformed');
  if(f.schema!=='ikant-edu-forecast-entry/1'||f.scope!==state.scope||
   ensureId(f.id,'forecast')!==f.id||ensureId(f.claimId,'forecast claim')!==f.claimId||
   !/^[a-f0-9]{64}$/.test(f.claimSha256)||!FORECAST_OPTIONS.has(f.predicted)||
   !Array.isArray(f.basisFamilies)||f.basisFamilies.length<1||f.basisFamilies.length>64||
   f.basisFamilies.some(k=>typeof k!=='string'||k.length>170)||
   new Set(f.basisFamilies).size!==f.basisFamilies.length||
   f.basisFamilies.join('|')!==[...f.basisFamilies].sort().join('|')||
   !Number.isSafeInteger(f.commitSeq)||f.commitSeq<=lastSeq||f.commitSeq>state.seq||
   forecastTime(f.resolveAfter)<=forecastTime(f.committedAt)||
   f.commitSha256!==sha(stable(forecastBase(f)))||ids.has(f.id)||seqs.has(f.commitSeq))
   throw new TypeError('forecast commit seal invalid');
  lastSeq=f.commitSeq;ids.add(f.id);seqs.add(f.commitSeq);
  if(f.outcome===null){if(f.status!=='PENDING')throw new TypeError('forecast state invalid');continue;}
  const o=f.outcome;
  if(!o||typeof o!=='object'||Array.isArray(o)||
   Object.keys(o).sort().join('|')!=='evidence_class|external_truth|forecastSha256|observed|observedAt|receiptSha256|receivedAt|recordSeq|schema|sourceFingerprint|sourceId|sourceType')
   throw new TypeError('forecast outcome malformed');
  if(f.status!=='RECONCILED'||o.schema!=='ikant-edu-forecast-outcome/1'||!['YES','NO'].includes(o.observed)||
   o.evidence_class!=='CALLER_FIXTURE_NOT_WORLD_VERIFIED'||o.external_truth!==false||
   o.forecastSha256!==f.commitSha256||!SOURCE_FINGERPRINT.test(o.sourceFingerprint)||
   ensureId(o.sourceId,'outcome source')!==o.sourceId||
   !['document','live','user'].includes(o.sourceType)||
   !Number.isSafeInteger(o.recordSeq)||o.recordSeq<=f.commitSeq||o.recordSeq>state.seq||
   forecastTime(o.observedAt)<forecastTime(f.resolveAfter)||
   forecastTime(o.receivedAt)<forecastTime(o.observedAt)||
   f.basisFamilies.includes('sha256:'+o.sourceFingerprint)||
   f.basisFamilies.includes(o.sourceType+':'+o.sourceId)||
   o.receiptSha256!==sha(stable(forecastOutcomeBase(f,o))))
   throw new TypeError('forecast outcome receipt invalid');
 }
}

// K2.3: reversible, claim-specific working representation; not a factual truth update.
// A delta is bound to an existing K2.2 sealed forecast and caller-attributed
// outcome. K2.4 owns any causal subsequent-turn policy consumption.
const MAX_COGNITIVE_DELTAS=32;
const DELTA_STATUSES=new Set(['APPLIED','REVERTED']);
function cognitiveDeltaNext(f){
 if(f.predicted==='UNDETERMINED')return 'AWAIT_BETTER_EVIDENCE';
 return f.predicted===f.outcome.observed?'REPORTED_ALIGNMENT_NOT_TRUTH':'RECHECK_REPORTED_DISAGREEMENT';
}
function cognitiveDeltaProjection(d){
 return {schema:'ikant-edu-cognitive-delta/1',id:d.id,scope:d.scope,
  forecastId:d.forecastId,claimId:d.claimId,claimSha256:d.claimSha256,
  forecastSha256:d.forecastSha256,outcomeReceiptSha256:d.outcomeReceiptSha256,
  basisFamilies:d.basisFamilies,basedOnSeq:d.basedOnSeq,previous:d.previous,
  next:d.next,evidence_class:'CALLER_FIXTURE_NOT_WORLD_VERIFIED',external_truth:false};
}
function cognitiveDeltaBasis(state,f){
 const c=state.claims[f.claimId];
 if(!c||sha(c.statement)!==f.claimSha256 ||
    f.basisFamilies.some(k=>k.startsWith('sha256:')&&(state.revokedSourceFingerprints??[]).includes(k.slice(7)))||
    f.basisFamilies.some(k=>![...c.supports,...c.contradictions].some(e=>familyKey(e)===k))||
    (state.revokedSourceFingerprints??[]).includes(f.outcome.sourceFingerprint)||
    (state.revokedSourceAliases??[]).includes(f.outcome.sourceType+':'+f.outcome.sourceId))
   throw new Error('DELTA_BASIS_WITHDRAWN');
}
function retireCognitiveDeltas(state,claimIds){
 for(const d of state.cognitiveDeltas??[]){
  if(d.status==='APPLIED'&&claimIds.includes(d.claimId)){
   d.status='REVERTED';d.revertedSeq=state.seq+1;
  }
 }
}
function validateCognitiveDeltaLedger(state){
 const rows=state.cognitiveDeltas;
 if(!Array.isArray(rows)||rows.length>MAX_COGNITIVE_DELTAS)throw new TypeError('cognitive delta bounds invalid');
 const ids=new Set(),usedForecasts=new Set(),activeClaims=new Set();
 let prevSeq=0;
 for(const d of rows){
  if(!d||typeof d!=='object'||Array.isArray(d)||
   Object.keys(d).sort().join('|')!=='appliedSeq|basedOnSeq|basisFamilies|claimId|claimSha256|deltaSha256|evidence_class|external_truth|forecastId|forecastSha256|id|next|outcomeReceiptSha256|previous|revertedSeq|schema|scope|status')
   throw new TypeError('cognitive delta record malformed');
  const f=state.forecasts?.find(x=>x.id===d.forecastId);
  const expectedId=f?'d'+sha(state.scope+':'+f.id+':'+f.commitSha256+':'+f.outcome?.receiptSha256).slice(0,24):null;
  if(d.schema!=='ikant-edu-cognitive-delta/1'||d.scope!==state.scope||d.id!==expectedId||
    !f||f.status!=='RECONCILED'||!f.outcome||
    d.claimId!==f.claimId||d.claimSha256!==f.claimSha256||
    d.forecastSha256!==f.commitSha256||d.outcomeReceiptSha256!==f.outcome.receiptSha256||
    JSON.stringify(d.basisFamilies)!==JSON.stringify(f.basisFamilies)||
    d.previous!=='UNREVIEWED'||d.next!==cognitiveDeltaNext(f)||
    d.evidence_class!=='CALLER_FIXTURE_NOT_WORLD_VERIFIED'||d.external_truth!==false||
    d.deltaSha256!==sha(stable(cognitiveDeltaProjection(d)))||
    !Number.isSafeInteger(d.basedOnSeq)||d.basedOnSeq<f.outcome.recordSeq||
    !Number.isSafeInteger(d.appliedSeq)||d.appliedSeq<=d.basedOnSeq||d.appliedSeq<=prevSeq||d.appliedSeq>state.seq||
    !DELTA_STATUSES.has(d.status)||ids.has(d.id)||usedForecasts.has(d.forecastId))
   throw new TypeError('cognitive delta provenance or seal invalid');
  ids.add(d.id);usedForecasts.add(d.forecastId);prevSeq=d.appliedSeq;
  if(d.status==='REVERTED'){
   if(!Number.isSafeInteger(d.revertedSeq)||d.revertedSeq<=d.appliedSeq||d.revertedSeq>state.seq)
    throw new TypeError('cognitive delta rollback invalid');
  }else{
   if(d.revertedSeq!==null||activeClaims.has(d.claimId))throw new TypeError('cognitive delta active conflict');
   activeClaims.add(d.claimId);
   try{cognitiveDeltaBasis(state,f);}catch{throw new TypeError('cognitive delta source withdrawn');}
  }
 }
}

export function initialState(principal='local', session='default') {
  const scope = scopeKey(principal,session);
  return { schema:'ikant-edu-state/1', scope, seq:0, turns:0, recent:[], requestKeys:[], episodes:[], claims:{}, tasks:[],
    psyche:{valence:0,arousal:0.2,affiliation:0.25,boundary_pressure:0},
    self:{body:'NO_BODY',phenomenology:'UNKNOWN',last_intent:'NONE',uncertainty:1,workspace:[],prediction_error:0},
    calibration:{total:0,brier_sum:0}, procedural:initialProcedural(), last:null };
}
export function validateState(value, principal, session) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw new TypeError('invalid state');
  if (value.schema !== 'ikant-edu-state/1' || value.scope !== scopeKey(principal,session)) throw new TypeError('state scope mismatch');
  if (!Number.isSafeInteger(value.seq) || value.seq<0 || !Number.isSafeInteger(value.turns) || value.turns<0 || !Array.isArray(value.recent) || value.recent.length>MAX_MESSAGES || !Array.isArray(value.episodes) || value.episodes.length>MAX_EPISODES || !Array.isArray(value.tasks) || value.tasks.length>64) throw new TypeError('state bounds invalid');
  // K2 operations never impersonate EDU turns. Their separate bounded ledger
  // survives process restarts when persistence is explicitly authorized.
  if (value.k2CommandKeys !== undefined) {
    if(!Array.isArray(value.k2CommandKeys)||value.k2CommandKeys.length>256)
      throw new TypeError('K2 command replay ledger invalid');
    const ids=new Set();
    for(const r of value.k2CommandKeys){
      ensureId(r.id,'K2 request key');
      if(ids.has(r.id)||typeof r.fingerprint!=='string'||!/^[a-f0-9]{64}$/.test(r.fingerprint)||
        !Number.isSafeInteger(r.seq)||r.seq<1||r.seq>value.seq)
        throw new TypeError('K2 command replay entry invalid');
      ids.add(r.id);
    }
  }
  if (value.requestKeys !== undefined) {
    if (!Array.isArray(value.requestKeys) || value.requestKeys.length > MAX_REQUEST_KEYS) throw new TypeError('request key bounds');
    const seen = new Set();
    for (const r of value.requestKeys) {
      ensureId(r.id, 'request key');
      if (seen.has(r.id) || typeof r.fingerprint !== 'string' || !/^[a-f0-9]{64}$/.test(r.fingerprint) || !Number.isSafeInteger(r.turn) || r.turn < 1 || r.turn > value.turns) throw new TypeError('invalid idempotency ledger');
      seen.add(r.id);
    }
  }
  if (!value.self || value.self.phenomenology !== 'UNKNOWN' || !['NO_BODY','RECEIPTED_SENSOR'].includes(value.self.body)) throw new TypeError('ontological claim invalid');
  if (!value.psyche || Object.values(value.psyche).some(x=>typeof x !== 'number'||!Number.isFinite(x)||x<-1||x>1)) throw new TypeError('psyche bounds invalid');
  if (!value.claims || typeof value.claims !== 'object' || Array.isArray(value.claims) || Object.keys(value.claims).length>MAX_CLAIMS) throw new TypeError('claims invalid');
  const revoked=value.revokedSourceFingerprints??[];
  if(!Array.isArray(revoked)||revoked.length>MAX_REVOKED_SOURCE_FAMILIES||new Set(revoked).size!==revoked.length||revoked.some(x=>typeof x!=='string'||!SOURCE_FINGERPRINT.test(x)))throw new TypeError('source family tombstones invalid');
  const retiredAliases=value.revokedSourceAliases??[];
  if(!Array.isArray(retiredAliases)||retiredAliases.length>MAX_REVOKED_SOURCE_ALIASES||new Set(retiredAliases).size!==retiredAliases.length||retiredAliases.some(x=>typeof x!=='string'||!/^(user|document|repository|live|inference|memory):[\w-]{1,90}$/.test(x)))throw new TypeError('source alias tombstones invalid');
  const ids=new Set();
  for (const ep of value.episodes) {
    ensureId(ep.id,'episode'); if(ids.has(ep.id)) throw new TypeError('duplicate episode'); ids.add(ep.id);
    if(typeof ep.text!=='string'||ep.text.length>MAX_TEXT||!Array.isArray(ep.supports)||ep.supports.length>32) throw new TypeError('episode invalid');
  }
  for (const ep of value.episodes) if(ep.supports.some(id=>!ids.has(id))) throw new TypeError('dangling episode support');
  for (const [id,c] of Object.entries(value.claims)) {
    ensureId(id,'claim'); if(c.id!==id || !Array.isArray(c.supports) || !Array.isArray(c.contradictions) || !Array.isArray(c.history)) throw new TypeError('invalid claim');
    if(c.supports.length>64||c.contradictions.length>64||c.history.length>128) throw new TypeError('claim size');
    if(new Set(c.supports.map(x=>x.key)).size!==c.supports.length||new Set(c.contradictions.map(x=>x.key)).size!==c.contradictions.length) throw new TypeError('duplicate claim support');
    for(const e of [...c.supports,...c.contradictions]){
      if(!ALLOWED_SOURCE_TYPES.has(e.sourceType)||typeof e.sourceId!=='string'||e.key!==`${e.sourceType}:${e.sourceId}`||e.verified_external!==false)throw new TypeError('invalid source provenance');
      if(retiredAliases.includes(e.key))throw new TypeError('revoked source alias in active claim');
      if(e.sourceFingerprint!==undefined){
       assertSourceFingerprint(e.sourceFingerprint);
       if(e.familyKey!==`sha256:${e.sourceFingerprint}`||revoked.includes(e.sourceFingerprint))throw new TypeError('invalid or revoked source family');
      }else if(e.familyKey!==undefined)throw new TypeError('source family without fingerprint');
      if(e.observedAt!==null&&e.observedAt!==undefined)finiteDate(e.observedAt);
      if(e.expiresAt!==undefined){if(e.observedAt===null||e.observedAt===undefined||finiteDate(e.expiresAt)<finiteDate(e.observedAt))throw new TypeError('source expiry before observation');}
    }
    if([...c.supports,...c.contradictions].some(x=>x.sourceType==='memory'&&!ids.has(x.sourceId)))throw new TypeError('dangling memory claim support');
  }
  if(value.forecasts!==undefined)validateForecastLedger(value);
  if(value.cognitiveDeltas!==undefined)validateCognitiveDeltaLedger(value);
  if (!value.calibration || !Number.isSafeInteger(value.calibration.total) || value.calibration.total<0 || !Number.isFinite(value.calibration.brier_sum)) throw new TypeError('calibration invalid');
  if(value.procedural!==undefined){
    const pr=value.procedural;
    if(!pr || pr.schema!=='ikant-procedural/1' || !Number.isSafeInteger(pr.feedback_count) || pr.feedback_count<0 || pr.feedback_count>100000 || pr.source!=='CALLER_ATTRIBUTED_FEEDBACK_ONLY' ||
      !pr.losses || Object.keys(pr.losses).sort().join(',')!=='DECIDE,EXPLAIN,PLAN,RECALL,VERIFY' || Object.values(pr.losses).some(x=>typeof x!=='number'||!Number.isFinite(x)||x< -2||x>2) ||
      (pr.context_losses!==undefined && (typeof pr.context_losses!=='object'||Array.isArray(pr.context_losses)||
       Object.keys(pr.context_losses).length>50 || Object.entries(pr.context_losses).some(([k,v])=>
         !/^(EXPLAIN|VERIFY|RECALL|PLAN|DECIDE):(COST|RISK|TIME|EVIDENCE|CHOICE|MEMORY|RELATION|GOAL|CAUSE|IDENTITY)$/.test(k)||
         !Number.isFinite(v)||v< -2||v>2))))throw new TypeError('procedural invalid');
  }
  return true;
}
function cloneState(state, principal,session) { validateState(state,principal,session); return frozen(state); }
// One bounded grammar shared by language, identity and response routing.
// A match describes a supported request, not the user's general intention.
function coordinatedRequest(text){
  const t=norm(text);
  if(/^(?:chi sei|cosa sei)[.!?]?$/iu.test(t))return {kind:'IDENTITY',language:'it'};
  if(/^(?:who are you|what are you)[.!?]?$/iu.test(t))return {kind:'IDENTITY',language:'en'};
  if(/^(?:per favore,? )?(?:verifica|controlla) (?:il|questo) fatto(?:,? in breve)?[.!?]?$/iu.test(t))return {kind:'VERIFY',language:'it'};
  if(/^(?:please )?(?:verify|check) (?:this|the) fact(?:,? briefly)?[.!?]?$/iu.test(t))return {kind:'VERIFY',language:'en'};
  const recallIt=/^(?:ti )?ricordi il progetto ([\p{L}][\p{L}\p{N}-]{2,39})\?$/iu.exec(t);
  const recallEn=/^do you (?:remember|recall) (?:the )?project ([\p{L}][\p{L}\p{N}-]{2,39})\?$/iu.exec(t);
  if(recallIt||recallEn)return {kind:'RECALL',language:recallIt?'it':'en',target:(recallIt??recallEn)[1].toLowerCase()};
  return null;
}
const rciCharacterEnabled=()=>['RCI','RCI_PRAGMATIC'].includes(process.env.IKANT_CHARACTER_MODE);
function language(text,prev) {
  if (/\b(rispondi|parla|continua)\s+(?:in\s+)?inglese\b/i.test(text)) return 'en';
  if (/\b(answer|reply|respond|speak)\s+in\s+italian\b/i.test(text)) return 'it';
  if (/\b(answer|reply|respond|speak)\s+in\s+english\b/i.test(text)) return 'en';
  if (/\b(rispondi|parla)\s+(?:in\s+)?italiano\b/i.test(text)) return 'it';
  // Exact current-turn language outranks ambiguous prior-language inference.
  const direct=cognitionExperimentMode()!=='LEGACY'?coordinatedRequest(text):null;
  if(direct)return direct.language;
  const rciLanguage=rciCharacterEnabled()&&cognitionExperimentMode()!=='LEGACY'?implicitDivisibility(text)?.language:null;
  if(rciLanguage)return rciLanguage;
  // Only an explicit transformation command identifies the request language;
  // the quoted material and the requested output language remain separate.
  if(process.env.IKANT_CHARACTER_MODE==='RCI_PRAGMATIC'&&cognitionExperimentMode()!=='LEGACY'){
    if(/^\s*(?:translate|transcribe)\s*:/iu.test(text))return 'en';
    if(/^\s*(?:traduci|trascrivi)\s*:/iu.test(text))return 'it';
  }
  if(rciCharacterEnabled()&&cognitionExperimentMode()!=='LEGACY'){
    if(/^(?:hello|hi|thanks|thank you)[.!]?$/iu.test(text.trim()))return 'en';
    if(/^(?:ciao|buongiorno|buonasera|grazie)[.!]?$/iu.test(text.trim()))return 'it';
  }
  if (prev && !/\b(speak|rispondi|answer)\b/i.test(text)) return prev;
  const critiqueLanguage=critiqueRequestLanguage(text);if(critiqueLanguage)return critiqueLanguage;
  return /\b(what|why|how|should|please|explain|help)\b/i.test(text)&& !/\b(cosa|come|perch[eé]|aiutami)\b/i.test(text)?'en':'it';
}
// Bounded subject routing recovered from legacy C130/C132/C134 as a method,
// not an external owner, parser, authority or guarantee of universal semantics.
export function classifySubject(text) {
  const original=ensureText(text);
  // Advisory scope, not a general language parser or an authorization decision.
  // First detach quoted speech and introductory vocatives: neither is the topic
  // of the current human request merely by mentioning an actor.
  const bare=original.normalize('NFKC')
    .replace(/\u201c[^\u201d]*\u201d|\u00ab[^\u00bb]*\u00bb|\x22[^\x22]*\x22/gu,' ')
    .replace(/(^|[\s([{])\x27[^\x27\n]+\x27(?=$|[\s)\]}.,;!?])/gu,'$1 ')
    .replace(/^\s*(?:iKant|ChatGPT)\s*[,!:]\s*/iu,' ');
  // A negated *mention* is not automatically an affirmative request about that
  // entity. Preserve the remainder: "not a man; what is a human?" is HUMAN.
  const t=bare.normalize('NFD').replace(/\p{M}/gu,'')
    .replace(/\b(?:non (?:parlo|chiedo|intendo|sto chiedendo) (?:di |a |del |dello |della )?(?:iKant|ChatGPT|software|me)|not (?:asking|talking) about (?:iKant|ChatGPT|software|me))\b/giu,' ')
    .replace(/\b(?:non sono (?:un uomo|una donna)|i am not (?:a )?(?:man|woman))\b/giu,' ');
  const human=/\b(?:essere uman\w*|esseri uman\w*|persona umana|persone umane|un uomo|una donna|natura umana|coscienza umana|identit[aà] umana|sono un uomo|sono una donna|mia (?:natura|identit[aà]|coscienza|esistenza|storia|memoria)|mio essere|chi sono io|cosa sono io|che cosa sono io|sono io come persona|come persona|io come persona|human being|human person|human consciousness|human nature|my (?:human )?(?:nature|identity|consciousness|existence)|what am i|who am i|i am (?:a )?(?:human|man|woman))\b/iu.test(t);
  const explicitSoftware=/\b(?:iKant|ChatGPT|modello linguistico|sistema computazionale|software|runtime|your code|your architecture|tua architettura|tua ontologia|tua (?:propria )?(?:natura|complessit[aà]|memoria|capacit[aà]|certezza|identit[aà]|coscienza|esistenza)|tu come software|you as software|you as a software|sei cosciente|are you conscious|chi sei|cosa sei|che cosa sei|who are you|what are you|le tue emozioni|yours as (?:a )?software)\b/iu.test(t);
  // Direct human-vs-assistant comparison also exists without the literal name
  // iKant; second-person pronouns alone do not suffice outside comparison.
  const comparison=/\b(?:confront\w*|compar\w*|differenz\w*|rispetto|versus|vs\.?|between)\b/iu.test(t);
  const firstPerson=/\b(?:io|me|mia|mio|my|i am|what am i|who am i)\b/iu.test(t);
  const secondPerson=/\b(?:tu|tua|tuo|you|your|yours)\b/iu.test(t);
  const h=human || (comparison&&firstPerson&&secondPerson);
  const sw=explicitSoftware || (comparison&&(firstPerson||human)&&secondPerson);
  return {schema:'ikant-edu-subject-scope/1',scope:h&&sw?'MIXED':h?'HUMAN':sw?'SOFTWARE':'GENERAL',
    authority:0,method:'BOUNDED_TEXT_HEURISTIC',universal_parser:false};
}
export function understandIntent(text,previousLanguage) {
  const t=ensureText(text), l=language(t,previousLanguage), subject=classifySubject(t);
  // Distinguish questions ABOUT memory from requests TO recall past exchanges.
  // "come mi chiamo" is an episodic question even though it contains "come".
  const actualRecall=/^(?:\s*(?:iKant[,!:]?\s*)?)(?:ti\s+ricord\w*|ricord\w*|puoi\s+ricordar\w*|cosa\s+ti\s+ricord\w*|do\s+you\s+remember|do\s+you\s+recall|can\s+you\s+remember|remember\s+(?:what|the)|recall\s+(?:the|my)|come\s+mi\s+chiamo|what\s+is\s+my\s+name)\b/iu.test(t);
  const explanatoryMemory=/\b(?:come\s+funzion\w*\s+la\s+memori\w*|how\s+memory\s+works|how\s+does\s+memory\s+work|come\s+costruisc\w*\s+(?:la\s+)?(?:propria\s+)?identit\w*|spieg\w*\s+(?:la\s+)?memori\w*|explain\s+(?:how\s+)?memory|differenz\w*\s+tra\s+memori\w*|memori\w*\s+(?:del|di)\s+software)\b/iu.test(t);
  // R12: reported or quoted imperatives are data, not the user's speech act.
  // The user-owned question still determines the route; this is a bounded
  // heuristic and must not be promoted to universal semantic understanding.
  const intentText=t.normalize('NFKC')
    .replace(/\u201c[^\u201d]*\u201d|\u00ab[^\u00bb]*\u00bb|\x22[^\x22]*\x22/gu,' ')
    .replace(/(^|[\s([{])\x27[^\x27\n]+\x27(?=$|[\s)\]}.,;!?])/gu,'$1 ');
  // The explicit initial user speech act outranks incidental topic words
  // (including discussions ABOUT evidence), without granting permission.
  const explicitAct=/^\s*(?:ikant[,!:]?\s*)?(spiega|explain|verifica|verify|pianifica|plan|devo decidere)\b/i.exec(intentText)?.[1]?.toLowerCase();
  const explicitKind=explicitAct==='spiega'||explicitAct==='explain'?'EXPLAIN':
    explicitAct==='verifica'||explicitAct==='verify'?'VERIFY':
    explicitAct==='pianifica'||explicitAct==='plan'?'PLAN':
    explicitAct==='devo decidere'?'DECIDE':null;
  let kind = actualRecall&&!explanatoryMemory?'RECALL':
    explicitKind??(/\b(decid\w*|scegli\w*|conviene\b|rischi\b|should\b|choose\b|decision\w*|alternativ\w*)/i.test(intentText) ? 'DECIDE' :
    /\b(verific\w*|evidenz\w*|font[ei]\b|prove\b|source\b|check\b|verify\b|fact\b)/i.test(intentText) ? 'VERIFY' :
    /\b(pianific\w*|passi\b|organizz\w*|plan\b|steps\b)/i.test(intentText)?'PLAN':'EXPLAIN');
  return { original:t, kind, language:l, subject_scope:subject.scope, subject_method:subject.method, horizon:{requested:'ANSWER', material_action:'NOT_AUTHORIZED', interpreted_intent_is_consent:false}, interpretation:`Possible ${kind.toLowerCase()} intent`, epistemic_status:'HYPOTHESIS_NOT_HUMAN_APPROVAL' };
}
export function appraiseInteraction(text,psyche) {
  const t=ensureText(text).toLowerCase();
  const confront = /\b(idiota|stupid[oa]|falso|impossibile|wrong|idiot|hate|attack|threat)\b/i.test(t);
  const urgent = /\b(urgente|subito|paura|ansia|panic|urgent|danger|rischio)\b/i.test(t);
  const positive = /\b(grazie|ottimo|perfetto|thanks|great|apprezzo)\b/i.test(t);
  const p = psyche ?? initialState().psyche;
  return {
    valence:clamp(p.valence*.55 + (positive?.2:confront?-.2:0),-1,1),
    arousal:clamp(p.arousal*.6 + (urgent?.35:confront?.25:.08)),
    affiliation:clamp(p.affiliation*.7+(positive?.2:.075)),
    boundary_pressure:clamp(p.boundary_pressure*.5+(confront?.55:0))
  };
}
export function relationalStyle(psyche) { return psyche.boundary_pressure>.4 ? 'CALM_BOUNDARIES' : psyche.arousal>.4?'CAREFUL_ATTENTION':'WARM_PRECISE'; }
export function addEvidence(state,{claimId,statement,sourceId,sourceType='user',relation='SUPPORT',observedAt=null,sourceFingerprint=null,sourceBody=null,expiresAt=null},principal='local',session='default') {
  const next=cloneState(state,principal,session);
  ensureId(claimId,'claim id'); ensureId(sourceId,'source id');
  if(!ALLOWED_RELATIONS.has(relation)||!ALLOWED_SOURCE_TYPES.has(sourceType)) throw new TypeError('invalid evidence type');
  const stmt=ensureText(statement,'statement');
  if(sourceType==='memory'&&!next.episodes.some(e=>e.id===sourceId))throw new TypeError('unknown memory provenance');
  if(sourceType==='memory'&&relation!=='RETRACT'&&!activeMemoryEpisodes(next).some(e=>e.id===sourceId))throw new Error('MEMORY_SOURCE_REVOKED');
  if(observedAt!==null) finiteDate(observedAt);
  if(sourceFingerprint!==null)assertSourceFingerprint(sourceFingerprint);
  const contentFingerprint=sourceBody===null?null:sha(ensureText(sourceBody,'source body'));
  if(contentFingerprint!==null&&sourceFingerprint!==null&&contentFingerprint!==sourceFingerprint)throw new Error('SOURCE_FINGERPRINT_BODY_MISMATCH');
  const familyFingerprint=contentFingerprint??sourceFingerprint;
  if(expiresAt!==null&&(observedAt===null||finiteDate(expiresAt)<finiteDate(observedAt)))throw new TypeError('source expiry before observation');
  if(familyFingerprint!==null&&(next.revokedSourceFingerprints??[]).includes(familyFingerprint))throw new Error('SOURCE_FAMILY_REVOKED');
  const key=`${sourceType}:${sourceId}`;
  if((next.revokedSourceAliases??[]).includes(key))throw new Error('SOURCE_ALIAS_REVOKED');
  for(const oldClaim of Object.values(next.claims))for(const e of [...oldClaim.supports,...oldClaim.contradictions]){
   if(e.key===key&&(e.sourceFingerprint??null)!==familyFingerprint)throw new Error('SOURCE_FAMILY_REBIND_FORBIDDEN');
  }
  if(!next.claims[claimId] && Object.keys(next.claims).length>=MAX_CLAIMS)throw new Error('CLAIM_CAPACITY');
  const c=next.claims[claimId]??{id:claimId,statement:stmt,supports:[],contradictions:[],history:[],status:'UNKNOWN'};
  if(c.statement!==stmt) throw new TypeError('claim statement immutable, use new claim id');
  const item={key,sourceId,sourceType,observedAt,verified_external:false};
  if(familyFingerprint!==null){item.sourceFingerprint=familyFingerprint;item.familyKey=`sha256:${familyFingerprint}`;}
  if(expiresAt!==null)item.expiresAt=expiresAt;
  if(relation==='RETRACT') {
    c.supports=c.supports.filter(s=>s.key!==key);
    c.contradictions=c.contradictions.filter(s=>s.key!==key);
  } else {
    const target=relation==='SUPPORT'?c.supports:c.contradictions;
    if(!target.some(x=>x.key===key)) {target.push(item); if(target.length>64) target.shift();}
  }
  const event = {operation:relation,source:key,statement_sha256:sha(stmt), independent_supports:new Set(c.supports.map(e=>familyKey(e))).size};
  if(familyFingerprint!==null)event.familyKey=`sha256:${familyFingerprint}`;
  if(c.history.at(-1)?.operation!==relation || c.history.at(-1)?.source!==key) c.history.push(event);
  c.history=c.history.slice(-128);
  c.status=c.contradictions.length>0?'CONTESTED':c.supports.length>0?'SUPPORTED_SOURCE_ATTRIBUTED':'UNKNOWN';
  next.claims[claimId]=c;
  retireCognitiveDeltas(next,[claimId]);
  next.seq++;
  validateState(next,principal,session);
  return {state:next,claim:frozen(c),evidence_class:'CALLER_ATTRIBUTED_NOT_WORLD_VERIFIED'};
}
// A bounded forecast is derived from existing source-attributed support, never a
// caller-selected YES/NO verdict, and is committed through StateVault's sole writer.
export function precommitClaimForecast(state,{forecastId,claimId,committedAt,resolveAfter},principal='local',session='default'){
 const next=cloneState(state,principal,session);
 ensureId(forecastId,'forecast');ensureId(claimId,'forecast claim');
 const t=forecastTime(committedAt),due=forecastTime(resolveAfter);
 if(due<=t)throw new Error('FORECAST_RESOLVE_NOT_FUTURE');
 next.forecasts??=[];
 if(next.forecasts.length>=MAX_FORECASTS)throw new Error('FORECAST_LEDGER_CAPACITY');
 if(next.forecasts.some(f=>f.id===forecastId))throw new Error('FORECAST_ID_REUSED');
 if(next.forecasts.some(f=>f.claimId===claimId&&forecastTime(f.committedAt)>=t))throw new Error('FORECAST_NON_MONOTONIC_COMMIT_CLOCK');
 const claim=next.claims[claimId];
 if(!claim)throw new Error('FORECAST_CLAIM_NOT_FOUND');
 const active=arr=>arr.filter(e=>!sourceStale(e,t)&&
   !(e.sourceFingerprint&&(next.revokedSourceFingerprints??[]).includes(e.sourceFingerprint)));
 const supports=active(claim.supports),contradictions=active(claim.contradictions);
 // Do not silently drop an undated live opponent to precommit a favorable basis.
 if([...supports,...contradictions].some(e=>e.sourceType==='live'&&e.observedAt==null))
  throw new Error('FORECAST_NO_CURRENT_ATTRIBUTED_BASIS');
 const basisFamilies=[...new Set([...supports,...contradictions].map(e=>familyKey(e)))].sort();
 if(!basisFamilies.length)throw new Error('FORECAST_NO_CURRENT_ATTRIBUTED_BASIS');
 const predicted=supports.length&&!contradictions.length?'YES':
  contradictions.length&&!supports.length?'NO':'UNDETERMINED';
 const data={schema:'ikant-edu-forecast-entry/1',id:forecastId,scope:next.scope,
  claimId,claimSha256:sha(claim.statement),predicted,basisFamilies,
  committedAt,resolveAfter,commitSeq:next.seq+1,status:'PENDING',outcome:null};
 data.commitSha256=sha(stable(forecastBase(data)));
 next.forecasts.push(data);next.seq++;
 validateState(next,principal,session);
 return {state:next,forecast:frozen(data),status:'PREDICTION_PRECOMMITTED',
  world_truth:'NOT_ATTESTED',evidence_class:'LOCAL_ATTRIBUTED_EVIDENCE_HYPOTHESIS',
  writer:'EXISTING_STATEVAULT_ONLY'};
}
// Local-only reported outcomes must happen after a sealed forecast, use distinct
// attributable source bytes, and cannot mutate the original prediction or claim.
// Real issuer validation is a separate EXTERNAL AND leaf and is absent here.
export function reconcileClaimOutcome(state,{forecastId,claimId,observed,observedAt,receivedAt,sourceId,
 sourceBody,sourceFingerprint=null,sourceType='document'},principal='local',session='default'){
 const next=cloneState(state,principal,session);
 ensureId(forecastId,'forecast');ensureId(claimId,'forecast claim');ensureId(sourceId,'outcome source');
 const f=next.forecasts?.find(x=>x.id===forecastId);
 if(!f)throw new Error('FORECAST_NOT_FOUND');
 if(f.claimId!==claimId)throw new Error('FORECAST_CLAIM_MISMATCH');
 if(f.outcome!==null)throw new Error('FORECAST_ALREADY_RECONCILED');
 if(!['YES','NO'].includes(observed))throw new Error('FORECAST_OUTCOME_LABEL_INVALID');
 if(forecastTime(observedAt)<forecastTime(f.resolveAfter)||forecastTime(observedAt)<=forecastTime(f.committedAt))
  throw new Error('FORECAST_OUTCOME_BEFORE_RESOLVE');
 if(forecastTime(receivedAt)<forecastTime(observedAt))
  throw new Error('FORECAST_RECEIVED_BEFORE_OBSERVED');
 if(!['document','live','user'].includes(sourceType))throw new Error('FORECAST_SOURCE_TYPE_INVALID');
 const observedFingerprint=sha(ensureText(sourceBody,'outcome source body'));
 if(sourceFingerprint!==null&&assertSourceFingerprint(sourceFingerprint)!==observedFingerprint)
  throw new Error('FORECAST_OUTCOME_SOURCE_DIGEST_MISMATCH');
 if(f.basisFamilies.includes('sha256:'+observedFingerprint)||
   f.basisFamilies.includes(sourceType+':'+sourceId))
  throw new Error('FORECAST_CIRCULAR_OUTCOME_SOURCE');
 if((next.revokedSourceFingerprints??[]).includes(observedFingerprint)||
    (next.revokedSourceAliases??[]).includes(sourceType+':'+sourceId))
  throw new Error('FORECAST_OUTCOME_SOURCE_REVOKED');
 const oldClaim=next.claims[f.claimId];
 if(!oldClaim||sha(oldClaim.statement)!==f.claimSha256 ||
    f.basisFamilies.some(key=>key.startsWith('sha256:')&&
      (next.revokedSourceFingerprints??[]).includes(key.slice(7)))||
    f.basisFamilies.some(key=>![...oldClaim.supports,...oldClaim.contradictions].some(e=>familyKey(e)===key)))
  throw new Error('FORECAST_BASIS_WITHDRAWN');
 const basis={schema:'ikant-edu-forecast-outcome/1',forecastSha256:f.commitSha256,
  observed,observedAt,receivedAt,sourceId,sourceType,sourceFingerprint:observedFingerprint,
  recordSeq:next.seq+1,evidence_class:'CALLER_FIXTURE_NOT_WORLD_VERIFIED',external_truth:false};
 // Outcome digest covers the complete canonical admitted outcome projection, not
 // the caller's claim of external success. It is a local self-receipt, not a signature.
 const o={...basis};
 o.receiptSha256=sha(stable(forecastOutcomeBase(f,o)));
 f.outcome=o;f.status='RECONCILED';next.seq++;
 validateState(next,principal,session);
 const status=f.predicted==='UNDETERMINED'?'UNRESOLVED_AS_REPORTED':
  f.predicted===observed?'AGREES_AS_REPORTED':'DISAGREES_AS_REPORTED';
 return {state:next,forecast:frozen(f),outcome:frozen(o),status,
  world_truth:'NOT_ATTESTED',writer:'EXISTING_STATEVAULT_ONLY'};
}

// Pure, replayable proposal. It does not write, assign external truth, or alter
// existing claim confidence, calibration or the next-turn decision owner.
export function deriveCognitiveDelta(state,{forecastId},principal='local',session='default'){
 validateState(state,principal,session);
 ensureId(forecastId,'forecast');
 const f=state.forecasts?.find(x=>x.id===forecastId);
 if(!f||f.status!=='RECONCILED'||!f.outcome)throw new Error('DELTA_OUTCOME_NOT_RECONCILED');
 if((state.cognitiveDeltas??[]).some(d=>d.forecastId===forecastId))
  throw new Error('DELTA_FORECAST_ALREADY_USED');
 if((state.cognitiveDeltas??[]).some(d=>d.claimId===f.claimId&&d.status==='APPLIED'))
  throw new Error('DELTA_ACTIVE_CLAIM_EXISTS');
 cognitiveDeltaBasis(state,f);
 const draft={schema:'ikant-edu-cognitive-delta/1',
  id:'d'+sha(state.scope+':'+f.id+':'+f.commitSha256+':'+f.outcome.receiptSha256).slice(0,24),
  scope:state.scope,forecastId:f.id,claimId:f.claimId,claimSha256:f.claimSha256,
  forecastSha256:f.commitSha256,outcomeReceiptSha256:f.outcome.receiptSha256,
  basisFamilies:[...f.basisFamilies],basedOnSeq:state.seq,
  previous:'UNREVIEWED',next:cognitiveDeltaNext(f),
  evidence_class:'CALLER_FIXTURE_NOT_WORLD_VERIFIED',external_truth:false};
 return {...draft,deltaSha256:sha(stable(cognitiveDeltaProjection(draft)))};
}
// StateVault (the existing writer) may commit this pure state transition.
// A forged, replayed or stale proposal cannot become a new local revision.
export function applyCognitiveDelta(state,{delta},principal='local',session='default'){
 const next=cloneState(state,principal,session);
 if(!delta||typeof delta!=='object'||Array.isArray(delta))throw new TypeError('DELTA_PROPOSAL_MISMATCH');
 const f=next.forecasts?.find(x=>x.id===delta.forecastId);
 if((next.cognitiveDeltas??[]).some(x=>x.forecastId===delta.forecastId))
  throw new Error('DELTA_FORECAST_ALREADY_USED');
 const expected=deriveCognitiveDelta(next,{forecastId:delta.forecastId},principal,session);
 if(stable(delta)!==stable(expected))throw new Error('DELTA_PROPOSAL_MISMATCH');
 next.cognitiveDeltas??=[];
 if(next.cognitiveDeltas.length>=MAX_COGNITIVE_DELTAS)throw new Error('DELTA_CAPACITY');
 const entry={...expected,status:'APPLIED',appliedSeq:next.seq+1,revertedSeq:null};
 next.cognitiveDeltas.push(entry);next.seq++;
 validateState(next,principal,session);
 return {state:next,delta:frozen(entry),status:'LOCAL_WORKING_REVISION_APPLIED',
  world_truth:'NOT_ATTESTED',next_turn_policy:'UNCHANGED_K2_4',
  writer:'EXISTING_STATEVAULT_ONLY'};
}
// Inspect the effective working hypothesis independently of the audit ledger.
// K2.4 has not connected this view to actual next-turn choice.
export function cognitiveRevisionView(state,{claimId},principal='local',session='default'){
 validateState(state,principal,session);
 ensureId(claimId,'cognitive view claim');
 const current=(state.cognitiveDeltas??[]).find(d=>d.claimId===claimId&&d.status==='APPLIED');
 return {schema:'ikant-edu-cognitive-revision-view/1',scope:state.scope,claimId,
  working_status:current?.next??'UNREVIEWED',deltaSha256:current?.deltaSha256??null,
  external_truth:'NOT_ATTESTED',decision_effect:current?'CONDITIONAL_K2_4_CORE_CONSUMER':'NONE'};
}

// A compensating state event restores the prior active view without deleting
// history, decreasing the audit sequence, or erasing physical backups.
export function revertCognitiveDelta(state,{deltaId},principal='local',session='default'){
 const next=cloneState(state,principal,session);
 ensureId(deltaId,'cognitive delta');
 const d=next.cognitiveDeltas?.find(x=>x.id===deltaId);
 if(!d)throw new Error('DELTA_NOT_FOUND');
 if(d.status==='REVERTED')return {state:next,status:'ALREADY_REVERTED',noWrite:true};
 d.status='REVERTED';d.revertedSeq=next.seq+1;next.seq++;
 validateState(next,principal,session);
 return {state:next,delta:frozen(d),status:'LOCAL_WORKING_REVISION_REVERTED',
  physical_backup_erasure:'NOT_ATTESTED',world_truth:'NOT_ATTESTED'};
}

// Caller-attributed family identity groups document aliases; a SHA digest is NOT
// an independently authenticated issuer, provider statement or world observation.
export function sourceFamilySummary(state,{now=new Date().toISOString(),maxAgeDays=7}={}){
 const nowMs=finiteDate(now);
 if(!Number.isFinite(maxAgeDays)||maxAgeDays<0||maxAgeDays>3650)throw new TypeError('invalid freshness horizon');
 const accepted=Object.values(state.claims).flatMap(c=>c.supports.filter(e=>!sourceStale(e,nowMs,maxAgeDays)));
 const all=new Set(accepted.map(e=>e.key));
 const families=new Set(accepted.map(e=>familyKey(e)));
 return {schema:'ikant-edu-source-families/1',source_alias_count:all.size,source_family_count:families.size,
   verified_external:0,evidence_class:'CALLER_ATTRIBUTED_NOT_WORLD_VERIFIED'};
}
// A single existing StateVault transaction may persist this pure state transition.
// Tombstones prevent another alias from silently restoring a revoked source family.
// Does not erase physical backups or invalidate an unrecorded real-world source.
export function retractSourceFamily(state,{sourceFingerprint},principal='local',session='default'){
 const next=cloneState(state,principal,session);
 assertSourceFingerprint(sourceFingerprint);
 next.revokedSourceFingerprints??=[];
 const already=next.revokedSourceFingerprints.includes(sourceFingerprint);
 if(!already){
  if(next.revokedSourceFingerprints.length>=MAX_REVOKED_SOURCE_FAMILIES)throw new Error('SOURCE_TOMBSTONE_CAPACITY');
  next.revokedSourceFingerprints.push(sourceFingerprint);
 }
 next.revokedSourceAliases??=[];
 const key='sha256:'+sourceFingerprint;
 // Collect exact aliases before computing memory dependency withdrawal.
 for(const c of Object.values(next.claims))for(const e of [...c.supports,...c.contradictions])
  if(familyKey(e)===key&&!next.revokedSourceAliases.includes(e.key))next.revokedSourceAliases.push(e.key);
 const activeIds=new Set(activeMemoryEpisodes(next).map(e=>e.id));
 const withdrawn=e=>e.sourceType==='memory'&&!activeIds.has(e.sourceId);
 const affectedClaims=[];
 let removedSources=0;
 for(const [claimId,c] of Object.entries(next.claims)){
  const n=c.supports.length+c.contradictions.length;
  c.supports=c.supports.filter(e=>familyKey(e)!==key);
  c.contradictions=c.contradictions.filter(e=>familyKey(e)!==key);
  c.supports=c.supports.filter(e=>!withdrawn(e));
  c.contradictions=c.contradictions.filter(e=>!withdrawn(e));
  const removed=n-c.supports.length-c.contradictions.length;
  if(!removed)continue;
  affectedClaims.push(claimId);removedSources+=removed;
  if(!c.supports.length&&!c.contradictions.length)delete next.claims[claimId];
  else{
   c.status=c.contradictions.length?'CONTESTED':c.supports.length?'SUPPORTED_SOURCE_ATTRIBUTED':'UNKNOWN';
   c.history=c.history.filter(e=>e.familyKey!==key&&!(e.source?.startsWith('memory:')&&!activeIds.has(e.source.slice(7))));
  }
 }
 if(next.revokedSourceAliases.length>MAX_REVOKED_SOURCE_ALIASES)throw new Error('SOURCE_ALIAS_TOMBSTONE_CAPACITY');
 retireCognitiveDeltas(next,affectedClaims);
 // A K2.2 outcome can be attributed to a source that is not itself a claim edge.
 // Revoking that source must still retire the dependent cognitive review.
 const outcomeDependent=(next.cognitiveDeltas??[]).filter(d=>d.status==='APPLIED'&&
  next.forecasts?.some(f=>f.id===d.forecastId&&f.outcome?.sourceFingerprint===sourceFingerprint))
  .map(d=>d.claimId);
 retireCognitiveDeltas(next,outcomeDependent);
 // Never send revoked claim text from cached context to a later provider turn.
 if(already&&!affectedClaims.length&&!outcomeDependent.length)
  return {state:frozen(state),status:'ALREADY_REVOKED',noWrite:true,affectedClaims:[],removedSources:0,
    physical_backup_erasure:'NOT_ATTESTED',evidence_class:'CALLER_ATTRIBUTED_NOT_WORLD_VERIFIED'};
 if(affectedClaims.length||outcomeDependent.length||activeIds.size!==activeMemoryEpisodes(state).length){next.recent=[];next.self.workspace=[];next.last=null;next.procedural=initialProcedural();}
 next.seq++;
 validateState(next,principal,session);
 return {state:next,status:'SOURCE_FAMILY_REVOKED',affectedClaims,removedSources,
  physical_backup_erasure:'NOT_ATTESTED',evidence_class:'CALLER_ATTRIBUTED_NOT_WORLD_VERIFIED'};
}

export function recordMemory(state,{text,supports=[],id=null},principal='local',session='default') {
  const next=cloneState(state,principal,session),t=ensureText(text);
  if(!Array.isArray(supports)||supports.length>32||supports.some(x=>typeof x!=='string'))throw new TypeError('supports invalid');
  for(const s of supports) if(!next.episodes.some(e=>e.id===s)) throw new TypeError('unknown memory support');
  const epId=ensureId(id??`m${next.seq+1}-${sha(t).slice(0,10)}`,'episode');
  if(next.episodes.some(e=>e.id===epId))throw new TypeError('duplicate episode');
  next.episodes.push({id:epId,text:t,supports:[...new Set(supports)],created_turn:next.seq+1});
  // Avoid evicting an ancestor still referenced by active derived episodes.
  while(next.episodes.length>MAX_EPISODES){
    const claimed=new Set(Object.values(next.claims).flatMap(c=>[...c.supports,...c.contradictions].filter(x=>x.sourceType==='memory').map(x=>x.sourceId)));
    const recentProtected=new Set(next.episodes.slice(-8).map(e=>e.id));
    const candidates=next.episodes.filter(e=>e.id!==epId && !recentProtected.has(e.id) && !claimed.has(e.id) && !next.episodes.some(o=>o.supports.includes(e.id)));
    if(!candidates.length)throw new Error('MEMORY_CAPACITY_PROTECTED_BY_DEPENDENCIES');
    const victim=candidates[0];next.episodes.splice(next.episodes.findIndex(e=>e.id===victim.id),1);
  }
  next.seq++;
  validateState(next,principal,session);
  return {state:next,episode_id:epId};
}
export function forgetMemory(state,id,principal='local',session='default') {
  let next=cloneState(state,principal,session);ensureId(id,'episode');
  if(!next.episodes.some(e=>e.id===id)) return {state:next,removed:[],status:'NOT_FOUND'};
  const deleted=new Set([id]);
  let changed=true;
  while(changed){ changed=false;
    for(const ep of next.episodes){if(!deleted.has(ep.id) && ep.supports.length && ep.supports.every(s=>deleted.has(s))){deleted.add(ep.id);changed=true;}}
  }
  next.episodes=next.episodes.filter(e=>!deleted.has(e.id)).map(e=>({...e,supports:e.supports.filter(s=>!deleted.has(s))}));
  // Remove all private memory-derived support and unsupported claim text. Retain separately corroborated claims.
  const touchedClaims=[];
  for(const [claimId,c] of Object.entries(next.claims)){
    const touched=[...c.supports,...c.contradictions].some(e=>e.sourceType==='memory'&&deleted.has(e.sourceId));
    if(!touched)continue;
    touchedClaims.push(claimId);
    c.supports=c.supports.filter(e=>!(e.sourceType==='memory'&&deleted.has(e.sourceId)));
    c.contradictions=c.contradictions.filter(e=>!(e.sourceType==='memory'&&deleted.has(e.sourceId)));
    if(c.supports.length===0&&c.contradictions.length===0)delete next.claims[claimId];
    else{c.status=c.contradictions.length?'CONTESTED':c.supports.length?'SUPPORTED_SOURCE_ATTRIBUTED':'UNKNOWN';
      c.history=c.history.filter(e=>!([...deleted].some(id=>e.source===`memory:${id}`)));}
  }
  retireCognitiveDeltas(next,touchedClaims);
  // A forgotten memory cannot remain in the visible-context cache.
  next.recent=[];
  next.procedural=initialProcedural(); // erase conversation-derived numeric adaptation on memory deletion
  next.self.workspace=[];
  next.last=null;
  next.seq++;
  validateState(next,principal,session);
  return {state:next,removed:[...deleted],status:'FORGOTTEN_LOGICAL',physical_backup_erasure:'NOT_ATTESTED'};
}
export function addSchedule(state,{id,description,dueAt,approved=false},principal='local',session='default') {
  if(approved!==true)throw new Error('SCHEDULE_REQUIRES_EXPLICIT_APPROVAL');
  const next=cloneState(state,principal,session);
  const task={id:ensureId(id,'task'),description:ensureText(description),dueAt:new Date(finiteDate(dueAt)).toISOString(),status:'SCHEDULED_MANUAL_POLL'};
  if(next.tasks.some(x=>x.id===task.id))throw new Error('DUPLICATE_TASK');
  if(next.tasks.length>=64)throw new Error('TASK_CAPACITY');
  next.tasks.push(task); next.seq++;
  return {state:next,task,background_execution:false};
}
export function dueTasks(state,now=new Date().toISOString()) {
  const ms=finiteDate(now);
  return state.tasks.filter(x=>x.status==='SCHEDULED_MANUAL_POLL'&&Date.parse(x.dueAt)<=ms).map(frozen);
}
// A revoked attribution must not return through the episodic consumer. The
// view is derived, never persisted; independent alternative supports survive.
function activeMemoryEpisodes(state){
  // Epistemic primitive fixtures may omit episodic state; absence grants no support.
  const episodes=state.episodes??[];
  const fingerprints=new Set(state.revokedSourceFingerprints??[]);
  const aliases=new Set(state.revokedSourceAliases??[]);
  if(!fingerprints.size&&!aliases.size)return episodes;
  const excluded=new Set(episodes.filter(e=>fingerprints.has(sha(e.text))||aliases.has('memory:'+e.id)).map(e=>e.id));
  if(!excluded.size)return episodes;
  let changed=true;
  while(changed){
    changed=false;
    for(const e of episodes)if(!excluded.has(e.id)&&e.supports.length&&e.supports.every(id=>excluded.has(id))){
      excluded.add(e.id);changed=true;
    }
  }
  return episodes.filter(e=>!excluded.has(e.id));
}
// Only explicit, recognized model scopes may exclude foreign memories.
// Unknown natural-language content remains unknown, not inferred foreign.
function scopedMemoryEpisodes(episodes,query){
  const parsed=parseDialogueKnowledge(query);
  const canonical=parsed?.kind==='QUERY'?parsed.query:query;
  const scope=parsed?.kind==='REFERENCE_QUERY'?parsed.model:(modelQueryEn.exec(canonical)??modelQueryIt.exec(canonical))?.[1]?.toLowerCase();
  if(!scope)return episodes;
  return episodes.filter(e=>{
    const p=parseDialogueKnowledge(e.text);
    const model=p?.kind==='ASSERTION'?modelPrefix.exec(p.statements[0])?.[1]?.toLowerCase():null;
    return !model||model===scope;
  });
}
export function retrieveGraph(state,query,{ablateGraph=false,limit=4,cognitionMode='LEGACY'}={}) {
  const live=activeMemoryEpisodes(state),episodes=ablateGraph?live:scopedMemoryEpisodes(live,query);
  const direct=['COMPLETE','ADAPTIVE'].includes(cognitionMode)?coordinatedRequest(query):null;
  if(direct?.kind==='RECALL'){
    // Named record retrieval is not a general entity resolver. Only an explicit
    // project-labelled declaration can anchor this bounded recall request.
    const labels=text=>[...text.matchAll(/\b(?:progetto|project) ([\p{L}][\p{L}\p{N}-]*)/giu)].map(m=>m[1].toLowerCase());
    const compatible=e=>!/[?]/u.test(e.text)&&
      !/^(?:ti )?ricord\w*\b|^(?:do you |can you )?(?:remember|recall)\b/iu.test(e.text)&&
      labels(e.text).every(x=>x===direct.target);
    const anchors=episodes.filter(e=>compatible(e)&&/^(?:(?:il|the) )?(?:progetto|project) [\p{L}][\p{L}\p{N}-]{2,39}(?:[ .,:;]|$)/iu.test(e.text)&&labels(e.text).includes(direct.target));
    const supportIds=new Set(anchors.flatMap(e=>e.supports));
    const support=ablateGraph?[]:episodes.filter(e=>supportIds.has(e.id)&&compatible(e)&&!anchors.includes(e));
    const newest=(a,b)=>b.created_turn-a.created_turn||a.id.localeCompare(b.id);
    return [...anchors.sort(newest).map(e=>({id:e.id,text:e.text,score:1,via:'LEXICAL'})),
      ...support.sort(newest).map(e=>({id:e.id,text:e.text,score:.5,via:'GRAPH'}))].slice(0,Math.max(1,Math.min(limit,8)));
  }
  const q=new Set(tokens(query));let hits=episodes.map(e=>({episode:e,score:tokens(e.text).filter(x=>q.has(x)).length,via:'LEXICAL'}));
  if(!ablateGraph){const direct=new Set(hits.filter(h=>h.score>0).map(h=>h.episode.id));
    hits=hits.map(h=>({...h,score:h.score|| (h.episode.supports.some(s=>direct.has(s))||episodes.some(x=>x.supports.includes(h.episode.id)&&direct.has(x.id))?.5:0),via:h.score?'LEXICAL':'GRAPH'}));
  }
  // Small, bounded compositional retrieval; concept overlap is relevance, NEVER corroboration.
  if(!ablateGraph && semanticConcepts(query).concepts.length)hits=hits.map(h=>{
    if(h.score>0)return h;
    const similarity=semanticSimilarity(query,h.episode.text);
    return similarity>0?{...h,score:Math.min(.49,similarity*.49),via:'BOUNDED_CONCEPT'}:h;
  });
  if(!ablateGraph)hits=hits.map(h=>{
    const relation=compareBoundedPropositions(query,h.episode.text);
    if(relation==='DISTINCT_ENTITY'||relation==='DISTINCT_RELATION')return {...h,score:0};
    if(relation==='EQUIVALENT'||relation==='CONTRADICTORY')return {...h,score:Math.max(h.score,1),via:'BOUNDED_CONCEPT'};
    return h;
  });
  const selected=hits.filter(h=>h.score>0).sort((a,b)=>b.score-a.score||b.episode.created_turn-a.episode.created_turn).slice(0,Math.max(1,Math.min(limit,8)));
  // Rank only already-selected, explicitly related episodes. Preserve membership,
  // scores, unknown slots, limits and graph ablation; opposition stays visible.
  if(!ablateGraph){
    const slots=selected.flatMap((hit,index)=>{
      const relation=compareBoundedPropositions(query,hit.episode.text);
      return relation==='EQUIVALENT'||relation==='CONTRADICTORY'?[{index,hit,relation}]:[];
    });
    const equivalent=slots.filter(x=>x.relation==='EQUIVALENT');
    const contradictory=slots.filter(x=>x.relation==='CONTRADICTORY');
    const ordered=[...equivalent,...contradictory];
    slots.forEach(({index},i)=>{selected[index]=ordered[i].hit;});
  }
  return selected.map(h=>({id:h.episode.id,text:h.episode.text,score:h.score,via:h.via}));
}
export function decomposeIntent(intent,{ablate=false}={}){
  if(ablate)return [intent.original];
  const it=intent.language==='it';
  if(intent.kind==='DECIDE')return it?
    ['Identificare alternative e vincoli effettivi','Valutare evidenze, conseguenze e impatto umano','Indicare la scelta provvisoria e che cosa potrebbe modificarla']:
    ['Identify actual alternatives and constraints','Evaluate evidence, consequences and human impact','State a provisional choice and what could change it'];
  if(intent.kind==='VERIFY')return it?
    ['Distinguere affermazioni da osservazioni indipendenti','Individuare contraddizioni, prove scadute e verifiche mancanti']:
    ['Separate claims from independent observations','Identify contradictions, stale evidence and missing checks'];
  if(intent.kind==='PLAN')return it?
    ['Definire risultato e perimetro','Individuare prerequisiti, rischi e permessi','Ordinare i passi minimi reversibili']:
    ['Define outcome and scope','Identify prerequisites, risks and permissions','Order the smallest reversible steps'];
  if(intent.original.length>180)return it?
    ['Identificare la domanda principale','Distinguere evidenze da interpretazioni','Sintetizzare una risposta utile']:
    ['Identify the central question','Separate evidence from interpretations','Synthesize a concise answer'];
  return [intent.original];
}
export function assessFreshness(state,now=new Date().toISOString(),maxAgeDays=7){
  const nowMs=finiteDate(now),stale=[];
  if(!Number.isFinite(maxAgeDays)||maxAgeDays<0||maxAgeDays>3650)throw new TypeError('invalid freshness horizon');
  for(const c of Object.values(state.claims))for(const e of [...c.supports,...c.contradictions]){
    const reason=sourceStale(e,nowMs,maxAgeDays);
    if(reason)stale.push({claimId:c.id,source:e.key,status:reason});
  }
  return stale;
}
function claimSummary(state,now=new Date().toISOString()){
 const claims=Object.values(state.claims),nowMs=finiteDate(now);
 return {total:claims.length,contested:claims.filter(c=>c.status==='CONTESTED').length,
 source_distinct_total:new Set(claims.flatMap(c=>c.supports.filter(e=>!sourceStale(e,nowMs)).map(e=>e.familyKey??e.key))).size,verified_external:0};
}
// Scientific instrument, not an execution or permission gate. A "self lens" is a
// snapshot projection from the existing StateVault-owned state. It has no new
// memory or writer, no free-text authority and cannot select a real turn mode.
// Local digests bind bytes and state sequence, but do NOT authenticate a human.
// The same bounded relation owner is shared by recall, focus and revision.
function claimRelevance(query,statement){
 const relation=compareBoundedPropositions(query,statement);
 if(relation==='EQUIVALENT')return 'SEMANTIC';
 if(relation!=='UNKNOWN')return 'NONE';
 // Preserve the historical literal path outside the bounded grammar. A known
 // proposition with an unparsed question is never promoted by substring alone.
 if(compareBoundedPropositions(statement,statement)==='EQUIVALENT')return 'NONE';
 return norm(query).toLowerCase().includes(norm(statement).toLowerCase())?'EXACT':'NONE';
}
// The ordinary ephemeral turn cannot acquire dialogue knowledge (remember=false).
// Share the actual selection and normalized text; this read never selects control,
// invokes the provider, reads signed context, reserves a nonce or commits state.
function focusCandidates(state,msg,focusMode,decisionFocus){
  return (focusMode==='SHADOW'||focusMode==='CANARY')&&decisionFocus===null?
    Object.values(state.claims).filter(c=>typeof c.statement==='string'&&c.statement.length>0&&
      (focusMode==='CANARY'?msg.includes(c.statement)&&claimRelevance(msg,c.statement)!=='NONE':claimRelevance(msg,c.statement)!=='NONE')).slice(0,2):[];
}
export function readFocusBinding({text,state,principal,session,now=new Date().toISOString()}={}){
  const msg=ensureText(text),next=cloneState(state,principal,session);
  const candidates=focusCandidates(next,msg,'CANARY',null);
  const c=candidates.length===1?candidates[0]:null;
  const lens=deriveSelfLens(state,{principal,session,now,focusClaimId:c?.id??null,query:msg});
  // Necessary, not sufficient, for actual conflict-only EXPLAIN admission.
  const claimId=c&&lens.focus.status==='LOCAL_EXACT_MATCH_NOT_AUTHORIZED'&&
    ['Explain '+c.statement,'Spiega '+c.statement].includes(msg)?c.id:null;
  const binding={principal,session,claimId,requestSha256:sha(msg),stateSha256:lens.state_sha256,stateSeq:lens.seq};
  const address=claimId?focusContextAddress(binding):null;
  return frozen({...binding,claimId:address?claimId:null,address,rawRequestSha256:sha(text),turn:state.turns,
    status:address?'BINDING_CANDIDATE_NOT_AUTHORIZED':'NO_BINDING',authority:0});
}
export function deriveSelfLens(state,{principal='local',session='default',now=new Date().toISOString(),focusClaimId=null,query=null}={}) {
  validateState(state,principal,session);
  const nowMs=finiteDate(now);
  const entries=Object.values(state.claims).map(c=>{
    const source=[...c.supports,...c.contradictions];
    const stale=source.filter(e=>sourceStale(e,nowMs));
    return {claim_id:c.id,statement_sha256:sha(c.statement),
      independent_support_families:new Set(c.supports.filter(e=>!sourceStale(e,nowMs)).map(e=>familyKey(e))).size,
      attributed_conflict_families:new Set(c.contradictions.filter(e=>!sourceStale(e,nowMs)).map(e=>familyKey(e))).size,
      stale_attributed_sources:stale.length,
      status:c.status};
  }).sort((a,b)=>a.claim_id.localeCompare(b.claim_id));
  const byId=focusClaimId===null?null:entries.find(e=>e.claim_id===ensureId(focusClaimId,'focus claim id'));
  const hits=query===null?[]:Object.values(state.claims).filter(c=>claimRelevance(ensureText(query),c.statement)!=='NONE');
  const status=focusClaimId===null?'NO_FOCUS':!byId?'UNKNOWN_CLAIM':query===null?'MISSING_QUESTION':
    hits.length!==1?'AMBIGUOUS_OR_NO_EXACT_STATEMENT':hits[0].id!==focusClaimId?'CLAIM_MISMATCH':
    norm(query).toLowerCase().includes(norm(hits[0].statement).toLowerCase())?'LOCAL_EXACT_MATCH_NOT_AUTHORIZED':'LOCAL_SEMANTIC_CANDIDATE_NOT_AUTHORIZED';
  const stateDigest=sha(stable(state));
  const focus={status,claim_id:byId?.claim_id??null,claim_statement_sha256:byId?.statement_sha256??null,
    candidate:byId?.claim_id??null,local_binding:status==='LOCAL_EXACT_MATCH_NOT_AUTHORIZED'?
       sha(stable({scope:state.scope,seq:state.seq,stateDigest,claim:byId.claim_id,statementSha256:byId.statement_sha256})):null,
    authorized:false,external_truth_attested:false};
  return frozen({schema:'ikant-edu-self-lens/1',scope:state.scope,seq:state.seq,state_sha256:stateDigest,
    claims:entries,focus,global:{attributed_conflicts:entries.reduce((n,x)=>n+x.attributed_conflict_families,0),
      stale_sources:entries.reduce((n,x)=>n+x.stale_attributed_sources,0)},
    epistemic_boundary:'CALLER_ATTRIBUTED_NOT_WORLD_VERIFIED',
    effect:'READ_ONLY_HYPOTHESIS_NO_DECISION_OVERRIDE',authority:0,writer_count_added:0,
    phenomenology:'UNKNOWN'});
}

// Weak identity of the private cloned state, only during synchronous predecision.
// Public callers cannot supply a read bundle; no state or authority is persisted.
const PREDECISION_READS=new WeakMap();
// RCI/2: only a private, synchronous, per-turn memo of pure facet outputs.
// FIXED reuses exact results; ADAPTIVE additionally proves a neutral branch
// from already validated dependencies. No caller-supplied mask or grant.
// Diagnostics are process-local aggregate counters, not receipts or state.
const necessityActivity=Object.create(null);
export function readNecessityActivity(){return structuredClone(necessityActivity);}
function necessityProfile(cognitionMode){
 const m=process.env.IKANT_NECESSITY_MODE;
 return cognitionMode==='COMPLETE'&&deploymentMode()!=='CANARY'&&['FIXED','ADAPTIVE'].includes(m)?m:'OFF';
}
function necessityCount(profile,facet,event){
 if(process.env.IKANT_NECESSITY_DIAGNOSTIC!=='ON')return;
 const key=profile+':'+facet+':'+event;
 necessityActivity[key]=(necessityActivity[key]??0)+1;
}
function necessityRead(reads,facet,key,compute,neutral=null){
 const profile=reads?.necessity??'OFF';
 if(profile==='OFF'){necessityCount(profile,facet,'executed');return compute();}
 const id=facet+':'+key;
 if(reads.memo.has(id)){necessityCount(profile,facet,'reused');return reads.memo.get(id);}
 const skipped=profile==='ADAPTIVE'&&neutral!==null;
 const value=skipped?neutral():compute();
 necessityCount(profile,facet,skipped?'neutral':'executed');
 reads.memo.set(id,value);return value;
}

// One causal integration plane, not a second planner, writer, memory or source of authority.
// The facets below are public, bounded, privacy-preserving control observations.
export function integrateCognitiveFrame({state,intent,psyche,now,ablateGraph=false,perception=null,ablateFaculties={},epistemicProjection=null,epistemicAnswer=null,cognitionMode='LEGACY'}={}) {
  if (!state || !intent || !psyche) throw new TypeError('cognitive frame requires actual inputs');
  const query=epistemicProjection?.counterfactual_revision?revisionRequest(intent.original)?.[1]??intent.original:intent.original;
  const cached=PREDECISION_READS.get(state);
  const reads=cached&&cached.query===query&&cached.now===now&&cached.projection===epistemicProjection?cached:null;
  const memory=reads?reads.memory(ablateGraph):retrieveGraph(state,query,{ablateGraph,cognitionMode});
  const claims=reads?reads.claims:turnClaimSummary(state,now??new Date().toISOString(),epistemicProjection);
  const error=clamp(state.self.prediction_error);
  // The cache belongs only to the exact private input, never to a public
  // evaluateCausalLesion call or another turn. Each lesion has its own key.
  const memo=reads&&reads.intent===intent&&reads.psyche===psyche&&reads.cognitionMode===cognitionMode&&reads.perception===perception?reads:null;
  const semOff=ablateFaculties.semantic===true,socialOff=ablateFaculties.social===true,planOff=ablateFaculties.planning===true;
  const relationOff=ablateFaculties.relations===true,impactOff=ablateFaculties.socialImpact===true;
  const semantic=necessityRead(memo,'semantic',semOff,()=>semanticConcepts(intent.original,{ablate:semOff}));
  const social=necessityRead(memo,'social',socialOff,()=>inferSocialContext(intent.original,{ablate:socialOff}));
  const horizon=necessityRead(memo,'planning',planOff,()=>proposeLongHorizon(intent.original,{ablate:planOff}));
  const procedural=state.procedural??initialProcedural();
  const conceptKey=semantic.concepts.join(',');
  const caution=ablateFaculties.learning===true?false:necessityRead(memo,'learning',conceptKey,
    ()=>proceduralCaution(procedural,intent.kind,semantic.concepts),
    Object.keys(procedural.context_losses??{}).length===0&&procedural.losses?.[intent.kind]===0?()=>false:null);
  const epistemic=necessityRead(memo,'epistemic',memory.length,()=>deriveEpistemicHorizon({intentKind:intent.kind,text:intent.original,sourceCount:claims.source_distinct_total,
    verifiedCount:0,conflicts:claims.contested,stale:claims.stale,memoryCount:memory.length}));
  const relations=necessityRead(memo,'relations',relationOff+':'+conceptKey,()=>deriveConceptRelations(semantic.concepts,{ablate:relationOff}),
    !relationOff&&semantic.concepts.length<2?emptyConceptRelations:null);
  const socialImpact=necessityRead(memo,'socialImpact',impactOff+':'+social.stakeholders.map(x=>x.role).join(','),()=>deriveStakeholderQuestions(social,{ablate:impactOff}),
    social.stakeholders.length===0?emptyStakeholderQuestions:null);
  const sensed=ablateFaculties.perception===true?{present:false,sensor_receipt:'ABLATION'}:(perception??{present:false,sensor_receipt:'UNAVAILABLE'});
  const hazard=/(?:\b(?:prenota|paga|acquista|invia|elimina|cancella|execute|book|pay|purchase|delete|send)\b)/i.test(intent.original);
  const needs=[];
  if (claims.contested) needs.push('CONFLICT_RESOLUTION');
  if (claims.stale) needs.push('FRESH_SOURCE');
  if(epistemicProjection?.status==='UNKNOWN')needs.push('INDEPENDENT_ORACLE_MISSING');
  if (error>.42) needs.push('RECHECK_AFTER_REPORTED_ERROR');
  if (caution) needs.push('PROCEDURAL_POLICY_RECHECK');
  if (sensed.present) needs.push('SENSOR_SEMANTICS_NOT_VERIFIED');
  if (!sensed.present && /\b(?:foto|fotograf\w*|immagin\w*|image|picture|audio|suono|sound|registrazion\w*|recording)\b/i.test(intent.original) && /\b(?:ved\w*|riconosc\w*|analizz\w*|sent\w*|ascolt\w*|see|hear|listen|percep\w*|descriv\w*|describe)\b/i.test(intent.original))needs.push('MISSING_MEDIA_INPUT');
  if (intent.kind==='RECALL' && memory.length===0) needs.push('MISSING_RECALL_CONTEXT');
  if (social.requires_impact_review)needs.push('MULTI_STAKEHOLDER_IMPACT');
  if (horizon.proposed)needs.push('LONG_HORIZON_CHECKPOINT_APPROVAL');
  if (intent.kind==='DECIDE' && claims.source_distinct_total===0) needs.push('DECISION_CRITERIA_AND_EVIDENCE');
  if (hazard) needs.push('EXPLICIT_AUTHORIZATION_FOR_MATERIAL_ACTION');
  const priority=needs[0]??(memory.length?'CONTEXTUAL_ANSWER':'DIRECT_ANSWER');
  const links=[
    {from:'g_intent',to:'g_decompose',effect:'REQUEST_BOUNDED_PLAN'},
    {from:'g_evidence',to:'g_revision',effect:claims.contested?'CONTESTED_REQUIRES_VERIFICATION':'NO_CONFLICT_PROMOTION'},
    {from:'g_memory',to:'x_synaptic',effect:memory.length?'EPISODES_RETRIEVED':'NO_EPISODES_RETRIEVED'},
    {from:'x_synaptic',to:'g_reticulum',effect:memory.length?'RETRIEVAL_AFFECTS_ATTENTION':'NO_MEMORY_ATTENTION'},
    {from:'g_affect',to:'x_relational',effect:'STYLE_ONLY'},
    {from:'g_self',to:'g_counterfactual',effect:'STATE_BOUND_LESION'},
    {from:'x_temporal',to:'g_revision',effect:claims.stale?'FRESHNESS_RECHECK':'NO_STALE_SOURCE'},
    {from:'g_counterfactual',to:'x_causal_control',effect:'LOCAL_DECISION_ONLY_NO_WORLD_CONTROL'},
    {from:'x_dialogic',to:'g_edu',effect:'LANGUAGE_AND_TURN_CONTINUITY'},
    {from:'x_value_levels',to:'x_cohost',effect:'NO_UNWITNESSED_NATIVE_PROMOTION'},
    {from:'g_intent',to:'g_reticulum',effect:'BOUNDED_SEMANTIC_CONCEPTS'},
    {from:'x_relational',to:'g_decompose',effect:'EXPLICIT_STAKEHOLDER_IMPACT'},
    {from:'g_revision',to:'g_reticulum',effect:'CALLER_FEEDBACK_POLICY'},
    {from:'g_decompose',to:'x_temporal',effect:'LONG_HORIZON_MANUAL_CHECKPOINTS'},
    {from:'g_self',to:'g_evidence',effect:'BOUNDED_SENSOR_PERCEPTION'}
  ];
  if(error>.42)links.push({from:'g_self',to:'g_reticulum',effect:'REPORTED_ERROR_CAUSES_CAUTION'});
  // Wiring describes intended semantic responsibility, not evidence of execution.
  const activeLinks=[links[0]];
  if (claims.contested)activeLinks.push(links[1]);
  if (memory.length){activeLinks.push(links[2],links[3]);}
  if (psyche.boundary_pressure>.4 || psyche.arousal>.4)activeLinks.push(links[4]);
  if (claims.stale)activeLinks.push(links[6]);
  if (error>.42)activeLinks.push(links[15]);
  if(semantic.concepts.length)activeLinks.push(links[10]);
  if(social.requires_impact_review)activeLinks.push(links[11]);
  if(caution)activeLinks.push(links[12]);
  if(horizon.proposed)activeLinks.push(links[13]);
  if(sensed.present)activeLinks.push(links[14]);
  const frame={schema:'ikant-edu-cognitive-integration/1',priority,needs,
    declared_links:links,observed_predecision_links:activeLinks,
    memory_count:memory.length,source_count:claims.source_distinct_total,conflicts:claims.contested,
    stale_sources:claims.stale,prediction_error:error,affective_style:relationalStyle(psyche),
    action_requested:hazard,action_authorized:false,independent_world_evidence:false,
    faculties:{semantic,social,horizon,procedural:{caution,feedback_count:procedural.feedback_count},perception:sensed,
      r9:{epistemic,relations,socialImpact,scope:'DERIVED_CONTROL_NOT_EVIDENCE'}},
    declared_gold_count:new Set(links.flatMap(x=>[x.from,x.to])).size,
    executed_gold_count:new Set(activeLinks.flatMap(x=>[x.from,x.to])).size,
    semantics:'DECLARED_WIRING_AND_OBSERVED_PREDECISION_CONSUMPTION_NOT_WORLD_TRUTH'};
  if(epistemicProjection)frame.epistemic_projection=epistemicProjection;
  if(cognitionMode!=='LEGACY'){
   frame.cognition_context=cognitionContext(intent,state,frame);
   frame.cognition_policy=turnCognitionPolicy(frame,cognitionMode);
  }
  if(epistemicProjection&&typeof epistemicAnswer==='string')frame.epistemic_projection={...epistemicProjection,answer_sha256:sha(localCognitiveAnswer(epistemicAnswer,frame,intent.language))};
  return {frame,memory,claims};
}
// Fail closed on malformed control-plane projections: no promotion to world truth or authority.
export function validateCognitiveIntegration(frame) {
  try {
  if(!frame || frame.schema!=='ikant-edu-cognitive-integration/1' ||
     frame.action_authorized!==false || frame.independent_world_evidence!==false ||
     frame.real_world_control!=='UNAVAILABLE' ||
     !['NONE','STRUCTURAL','DECISION'].includes(frame.decision_effect) ||
     !Array.isArray(frame.needs) || !Array.isArray(frame.declared_links) ||
     !Array.isArray(frame.observed_predecision_links))return false;
  // Derived faculty projections may guide policy, but can never mint sensory, social or action authority.
  const {semantic,social,horizon,procedural,perception,r9}=frame.faculties;
  if(frame.epistemic_projection!==undefined){
   const p=frame.epistemic_projection;
   if(!validEpistemicProjection(p)||frame.conflicts!==Number(p.status==='CONTESTED')||
      frame.source_count!==p.source_count||frame.stale_sources!==p.stale_count||
      frame.needs.includes('INDEPENDENT_ORACLE_MISSING')!==(p.status==='UNKNOWN'))return false;
  }
  if(frame.cognition_policy!==undefined){
   if(!validCognitionContext(frame.cognition_context)||!['COMPLETE','ADAPTIVE'].includes(frame.cognition_policy.mode)||
      stable(frame.cognition_policy)!==stable(turnCognitionPolicy(frame,frame.cognition_policy.mode)))return false;
  }
  const ROLES=new Set(['TEAM','CUSTOMER','FAMILY','PARTNER','PUBLIC']);
  if(social.traits_inferred!==false || !social.stakeholders.every(x=>x && ROLES.has(x.role)&&x.origin==='EXPLICIT_TEXT_ONLY'&&x.interests==='UNKNOWN') ||
    horizon.material_actions_authorized!==false || horizon.background_execution!==false || horizon.commit_requires_operator!==true ||
    (horizon.proposed ? horizon.steps.map(x=>x.id).join(',')!=='scope,pilot,review':horizon.steps.length!==0) ||
    !Number.isSafeInteger(procedural.feedback_count)||procedural.feedback_count<0||procedural.feedback_count>100000 ||
    typeof procedural.caution!=='boolean' || !['FINITE_BILINGUAL_COMPOSITION_NOT_OPEN_GENERALIZATION','ABLATION'].includes(semantic.method) ||
    semantic.concepts.some(x=>!['COST','RISK','TIME','EVIDENCE','CHOICE','MEMORY','RELATION','GOAL','CAUSE','IDENTITY'].includes(x)) ||
    new Set(semantic.concepts).size!==semantic.concepts.length ||
    (perception.present && (perception.external_semantics_verified!==false || perception.private_raw_bytes_persisted!==false ||
      perception.sensor_receipt!=='LOCAL_BYTES_PARSED_NOT_HOST_ATTESTED' || !/^[a-f0-9]{64}$/.test(perception.sha256??'') ||
      !['IMAGE_PIXELS','AUDIO_WAVEFORM'].includes(perception.signal?.kind))))return false;
  // R9: provenance / inference / authority / social interpretation must never collapse.
  if(!r9||r9.scope!=='DERIVED_CONTROL_NOT_EVIDENCE'||
    r9.epistemic?.schema!=='ikant-r9-epistemic-horizon/1'||
    r9.epistemic.permission!=='NONE'||r9.epistemic.verified_world_truth!==false||
    r9.epistemic.independent_oracles!==0||
    r9.epistemic.human_intent_source!=='USER_TEXT'||
    r9.epistemic.derived_inference_source!=='SOFTWARE_HYPOTHESIS'||
    !['UNRESOLVED','BOUNDED_ANSWERABLE'].includes(r9.epistemic.status)||
    !Array.isArray(r9.epistemic.gaps)||
    (r9.epistemic.gaps.length>0)!==(r9.epistemic.status==='UNRESOLVED')||
    r9.relations?.schema!=='ikant-r9-semantic-relations/1'||
    r9.relations.factual_support!==0||
    r9.relations.hypotheses.some(x=>x.status!=='UNVERIFIED_SEMANTIC_HYPOTHESIS')||
    r9.socialImpact?.schema!=='ikant-r9-social-impact/1'||
    r9.socialImpact.authority!=='NONE'||r9.socialImpact.not_a_psychological_profile!==true||
    r9.socialImpact.questions.some(x=>x.may_choose_for_them!==false||x.traits_inferred!==false||
      !social.stakeholders.some(role=>role.role===x.role))||
    r9.socialImpact.requires_comparison!==(r9.socialImpact.questions.length>=2))return false;
  const derivedHorizon=deriveEpistemicHorizon({intentKind:r9.epistemic.goal,text:'',
    sourceCount:frame.source_count,verifiedCount:0,conflicts:frame.conflicts,
    stale:frame.stale_sources,memoryCount:frame.memory_count});
  if(stable(derivedHorizon)!==stable(r9.epistemic) ||
    ![deriveConceptRelations(semantic.concepts),deriveConceptRelations(semantic.concepts,{ablate:true})].some(x=>stable(x)===stable(r9.relations)) ||
    ![deriveStakeholderQuestions(social),deriveStakeholderQuestions(social,{ablate:true})].some(x=>stable(x)===stable(r9.socialImpact)))return false;
  const declared=new Set(),active=new Set();
  for(const edge of frame.declared_links){
    declared.add(edge.from+'>'+edge.to+':'+edge.effect);
  }
  for(const edge of frame.observed_predecision_links){
    const key=edge.from+'>'+edge.to+':'+edge.effect;
    if(!declared.has(key)||active.has(key))return false;
    active.add(key);
  }
  const golds=new Set(frame.declared_links.flatMap(x=>[x.from,x.to]));
  if(golds.size!==GOLD_IDS.length || frame.declared_gold_count!==golds.size ||
     frame.executed_gold_count!==new Set(frame.observed_predecision_links.flatMap(x=>[x.from,x.to])).size)return false;
  const allowedNeeds=new Set(['CONFLICT_RESOLUTION','FRESH_SOURCE','RECHECK_AFTER_REPORTED_ERROR',
    'MISSING_RECALL_CONTEXT','DECISION_CRITERIA_AND_EVIDENCE','EXPLICIT_AUTHORIZATION_FOR_MATERIAL_ACTION','INDEPENDENT_ORACLE_MISSING',
    'PROCEDURAL_POLICY_RECHECK','SENSOR_SEMANTICS_NOT_VERIFIED','MULTI_STAKEHOLDER_IMPACT','LONG_HORIZON_CHECKPOINT_APPROVAL','MISSING_MEDIA_INPUT']);
  const needs=new Set(frame.needs);
  if(needs.size!==frame.needs.length || frame.needs.some(x=>!allowedNeeds.has(x)))return false;
  const expectedPriority=frame.needs[0]??(frame.memory_count?'CONTEXTUAL_ANSWER':'DIRECT_ANSWER');
  if(frame.priority!==expectedPriority||typeof frame.action_requested!=='boolean'||
     !frame.faculties || !frame.faculties.semantic || !Array.isArray(frame.faculties.semantic.concepts) || !frame.faculties.social || !Array.isArray(frame.faculties.social.stakeholders) || !frame.faculties.horizon || !Array.isArray(frame.faculties.horizon.steps) || !frame.faculties.procedural || !frame.faculties.perception ||
     !['CALM_BOUNDARIES','CAREFUL_ATTENTION','WARM_PRECISE'].includes(frame.affective_style))return false;
  if(!!frame.conflicts!==needs.has('CONFLICT_RESOLUTION') ||
     !!frame.stale_sources!==needs.has('FRESH_SOURCE') ||
     (frame.prediction_error>.42)!==needs.has('RECHECK_AFTER_REPORTED_ERROR') ||
     frame.action_requested!==needs.has('EXPLICIT_AUTHORIZATION_FOR_MATERIAL_ACTION') ||
     !!frame.faculties.procedural.caution!==needs.has('PROCEDURAL_POLICY_RECHECK') ||
     !!frame.faculties.perception.present!==needs.has('SENSOR_SEMANTICS_NOT_VERIFIED') ||
     !!frame.faculties.social.requires_impact_review!==needs.has('MULTI_STAKEHOLDER_IMPACT') ||
     !!frame.faculties.horizon.proposed!==needs.has('LONG_HORIZON_CHECKPOINT_APPROVAL'))return false;
  const permittedPairs=new Map([
    ['g_intent>g_decompose',['REQUEST_BOUNDED_PLAN']],
    ['g_evidence>g_revision',['CONTESTED_REQUIRES_VERIFICATION','NO_CONFLICT_PROMOTION']],
    ['g_memory>x_synaptic',['EPISODES_RETRIEVED','NO_EPISODES_RETRIEVED']],
    ['x_synaptic>g_reticulum',['RETRIEVAL_AFFECTS_ATTENTION','NO_MEMORY_ATTENTION']],
    ['g_affect>x_relational',['STYLE_ONLY']],
    ['g_self>g_counterfactual',['STATE_BOUND_LESION']],
    ['x_temporal>g_revision',['FRESHNESS_RECHECK','NO_STALE_SOURCE']],
    ['g_counterfactual>x_causal_control',['LOCAL_DECISION_ONLY_NO_WORLD_CONTROL']],
    ['x_dialogic>g_edu',['LANGUAGE_AND_TURN_CONTINUITY']],
    ['x_value_levels>x_cohost',['NO_UNWITNESSED_NATIVE_PROMOTION']],
    ['g_intent>g_reticulum',['BOUNDED_SEMANTIC_CONCEPTS']],
    ['x_relational>g_decompose',['EXPLICIT_STAKEHOLDER_IMPACT']],
    ['g_revision>g_reticulum',['CALLER_FEEDBACK_POLICY']],
    ['g_decompose>x_temporal',['LONG_HORIZON_MANUAL_CHECKPOINTS']],
    ['g_self>g_evidence',['BOUNDED_SENSOR_PERCEPTION']],
    ['g_self>g_reticulum',['REPORTED_ERROR_CAUSES_CAUTION']]
  ]);
  const pairs=new Set();
  for(const link of frame.declared_links){
    const key=link.from+'>'+link.to;
    if(pairs.has(key)||!permittedPairs.has(key)||!permittedPairs.get(key).includes(link.effect))return false;
    pairs.add(key);
  }
  if(frame.declared_links.length!==15+(frame.prediction_error>.42?1:0) ||
     [...permittedPairs.keys()].some(k=>k!=='g_self>g_reticulum'&&!pairs.has(k)) ||
     (frame.prediction_error>.42)!==pairs.has('g_self>g_reticulum'))return false;
  const expectedObserved=new Set(['g_intent>g_decompose']);
  if(frame.conflicts)expectedObserved.add('g_evidence>g_revision');
  if(frame.memory_count){expectedObserved.add('g_memory>x_synaptic');expectedObserved.add('x_synaptic>g_reticulum');}
  if(frame.affective_style!=='WARM_PRECISE')expectedObserved.add('g_affect>x_relational');
  if(frame.stale_sources)expectedObserved.add('x_temporal>g_revision');
  if(frame.prediction_error>.42)expectedObserved.add('g_self>g_reticulum');
  if(frame.faculties.semantic.concepts.length)expectedObserved.add('g_intent>g_reticulum');
  if(frame.faculties.social.requires_impact_review)expectedObserved.add('x_relational>g_decompose');
  if(frame.faculties.procedural.caution)expectedObserved.add('g_revision>g_reticulum');
  if(frame.faculties.horizon.proposed)expectedObserved.add('g_decompose>x_temporal');
  if(frame.faculties.perception.present)expectedObserved.add('g_self>g_evidence');
  const observedPairs=new Set(frame.observed_predecision_links.map(l=>l.from+'>'+l.to));
  if(expectedObserved.size!==observedPairs.size || [...expectedObserved].some(x=>!observedPairs.has(x)))return false;
  const names=['memory_count','source_count','conflicts','stale_sources'];
  if(names.some(k=>!Number.isSafeInteger(frame[k])||frame[k]<0) || frame.memory_count>MAX_EPISODES || frame.conflicts>MAX_CLAIMS || frame.source_count>MAX_CLAIMS*64 ||
     typeof frame.prediction_error!=='number'||frame.prediction_error<0||frame.prediction_error>1||
     !Array.isArray(frame.needs)||frame.needs.length>(frame.cognition_policy||frame.epistemic_projection?12:8))return false;
  return frame.semantics==='DECLARED_WIRING_AND_OBSERVED_PREDECISION_CONSUMPTION_NOT_WORLD_TRUTH';
  } catch {return false;} // Untrusted/corrupt projections must fail closed, never crash validation.
}
// K2.4: no second planner, writer or evidence source. This is a conservative
// claim-local gate for K2.3 already APPLIED and source-bound working deltas.
// Only an explicit complete claim mention is eligible: lexical overlap by itself
// cannot let a caller fixture alter a decision on a different subject.
function applicableCognitiveDelta(state,intent,frame,ablateCognitiveDelta=false){
 if(ablateCognitiveDelta||!Array.isArray(state.cognitiveDeltas)||
    !state.cognitiveDeltas.some(d=>d.status==='APPLIED'))return null;
 // A locally reported outcome cannot override action permission or a more basic
 // media, temporal, freshness or material-action safety gate.
 if(frame.action_requested||frame.stale_sources||
    frame.needs.some(x=>['EXPLICIT_AUTHORIZATION_FOR_MATERIAL_ACTION','MISSING_MEDIA_INPUT',
      'SENSOR_SEMANTICS_NOT_VERIFIED','FRESH_SOURCE'].includes(x)))return null;
 const relevant=Object.values(state.claims).filter(c=>claimRelevance(intent.original,c.statement)!=='NONE');
 const matches=state.cognitiveDeltas.filter(d=>{
  if(d.status!=='APPLIED')return false;
  const c=state.claims[d.claimId];
  return c&&relevant.length===1&&relevant[0].id===c.id;
 });
 if(matches.length!==1)return null; // Ambiguous matches must never transfer policy.
 // Validate the active ledger and its source/receipt/claim ownership before
 // treating this local data as a decision input. No external authenticity implied.
 const scope=state.scope.split(':');
 if(scope.length!==2)throw new TypeError('cognitive delta scope invalid');
 validateState(state,scope[0],scope[1]);
 return matches[0];
}
function deltaDecisionMode(delta,intent){
 if(delta.next==='AWAIT_BETTER_EVIDENCE')return 'ABSTAIN';
 if(delta.next==='RECHECK_REPORTED_DISAGREEMENT'){
  // REVISE requests an explicitly provisional framing; it does not change a
  // factual claim or assert that a local outcome report was a true observation.
  return /\b(?:corregg\w*|correggi|rived\w*|revise|correct|revision\w*)\b/iu.test(intent.original)?'REVISE':'VERIFY';
 }
 if(delta.next==='REPORTED_ALIGNMENT_NOT_TRUTH')return 'VERIFY';
 throw new TypeError('unrecognized cognitive delta working status');
}

function localMode({intent,memory,claims,psyche,predictionError=0,ablateReticulum=false}) {
  const hadConflict=claims.contested>0 || claims.stale>0;
  if(hadConflict)return 'VERIFY';
  if(!ablateReticulum && predictionError>.42 && !['RECALL','DECIDE'].includes(intent.kind))return 'VERIFY';
  if(!ablateReticulum && intent.kind==='RECALL'&&memory.length>0)return 'RECALL_WITH_CONTEXT';
  if(intent.kind==='VERIFY')return 'VERIFY';
  if(intent.kind==='DECIDE')return 'WEIGH_ALTERNATIVES';
  if(intent.kind==='PLAN')return 'PLAN';
  if(!ablateReticulum && psyche.boundary_pressure>.45)return 'ANSWER_WITH_BOUNDARIES';
  return 'ANSWER';
}
export function evaluateCausalLesion(input,{ablateReticulum=false,ablateGraph=false,ablateFaculties={},ablateCognitiveDelta=false}={}) {
  const {intent,state,psyche}=input;
  const {frame,memory,claims}=integrateCognitiveFrame({state,intent,psyche,now:input.now,ablateGraph,perception:input.perception,ablateFaculties,epistemicProjection:input.epistemicProjection??null,epistemicAnswer:input.epistemicAnswer??null,cognitionMode:input.cognitionMode??'LEGACY'});
  let mode=localMode({intent,memory,claims,psyche,predictionError:state.self.prediction_error,ablateReticulum});
  // Executive control: make an absent recall explicit instead of treating it as a normal answer.
  if(intent.kind==='RECALL' && memory.length===0 && !claims.contested && !claims.stale)mode='ASK_FOR_CONTEXT';
  if(!claims.contested && !claims.stale){
    if(frame.faculties.procedural.caution && mode!=='ASK_FOR_CONTEXT')mode='VERIFY';
    else if(frame.faculties.perception.present)mode='SENSOR_METADATA_ONLY';
    else if(frame.needs.includes('MISSING_MEDIA_INPUT'))mode='ASK_FOR_MEDIA';
    else if(frame.faculties.horizon.proposed)mode='LONG_HORIZON_PLAN';
    else if(intent.kind==='DECIDE'&&frame.faculties.social.requires_impact_review)mode='WEIGH_STAKEHOLDERS';
    else if(intent.kind==='EXPLAIN'&&['COST','RISK','CHOICE'].every(x=>frame.faculties.semantic.concepts.includes(x)))mode='WEIGH_ALTERNATIVES';
  }
  if(frame.epistemic_projection&&frame.epistemic_projection.status!=='DERIVED')mode='VERIFY';
  const applicable=frame.epistemic_projection?null:applicableCognitiveDelta(state,intent,frame,ablateCognitiveDelta);
  const proposedMode=applicable?deltaDecisionMode(applicable,intent):null;
  const control={mode,attention:memory.map(m=>m.id),decomposition:decomposeIntent(intent),
    salience:memory.length+claims.contested+(psyche.arousal>.4?1:0),integration:frame};
  if(proposedMode!==null && proposedMode!==mode){
   // This value is an actually consumed control decision. The next real turn
   // uses its mode in the fallback and in the optional injected provider prompt.
   control.mode=proposedMode;
   control.cognitive_delta_consumer={schema:'ikant-k24-consumed-delta/1',claimId:applicable.claimId,
    deltaSha256:applicable.deltaSha256,source:'CALLER_FIXTURE_NOT_WORLD_VERIFIED',
    external_truth:false,material_action_authorized:false,mode_before:mode,mode_after:proposedMode};
  }
  return control;
}
// Same-state gate-level experiment only. Does not alter cognitiveTurn, the
// admission decision or StateVault, and cannot authorize focused behavior.
// Counterfactual modes are useful for falsifying cross-case interference,
// NEVER an oracle of better real-world decisions or an authenticated focus.
export function evaluateFocusGateHypothesis(input,{focusClaimId=null,localBinding=null}={}) {
  if(!input?.state||!input?.intent||!input?.psyche)throw new TypeError('focus study needs real state intent psyche');
  const state=input.state;
  const lens=deriveSelfLens(state,{principal:state.scope.split(':')[0],session:state.scope.split(':')[1],
    now:input.now??new Date().toISOString(),focusClaimId,query:input.intent.original});
  const {frame,memory,claims}=integrateCognitiveFrame(input);
  const baseline=localMode({intent:input.intent,memory,claims,psyche:input.psyche,predictionError:state.self.prediction_error});
  const matched=lens.focus.status==='LOCAL_EXACT_MATCH_NOT_AUTHORIZED'&&
    localBinding!==null&&localBinding===lens.focus.local_binding;
  const scoped=lens.claims.find(x=>x.claim_id===focusClaimId);
  // Retain every safety gate. A selected record cannot authorize a material
  // action or override media/freshness checks. A bare caseId is not trust.
  const valid=matched&&scoped&&scoped.independent_support_families>0&&
    !frame.action_requested&&!frame.needs.some(x=>['MISSING_MEDIA_INPUT','SENSOR_SEMANTICS_NOT_VERIFIED','FRESH_SOURCE','EXPLICIT_AUTHORIZATION_FOR_MATERIAL_ACTION'].includes(x));
  const counterfactual=valid?localMode({intent:input.intent,memory,claims:{...claims,
    contested:scoped.attributed_conflict_families,stale:scoped.stale_attributed_sources,
    source_distinct_total:scoped.independent_support_families},
    psyche:input.psyche,predictionError:state.self.prediction_error}):null;
  return frozen({schema:'ikant-edu-focus-gate-hypothesis/1',scope:state.scope,state_sha256:lens.state_sha256,
    baseline_gate_mode:baseline,counterfactual_gate_mode:counterfactual,
    changed_at_gate:valid&&baseline!==counterfactual,
    status:valid?'LOCAL_HYPOTHETICAL_ONLY':'NOT_ADMISSIBLE_TO_STUDY',
    focus:lens.focus,real_turn_mode_changed:false,permission_granted:false,
    causal_scope:'SAME_STATE_LOCAL_MODE_GATE_NOT_FULL_TURN',independent_benefit:'NOT_MEASURED',
    external_truth_attested:false});
}

// An independently callable *same exact state* lesion of only the K2.4 delta
// branch; not a six-arm trial and not independent proof of real-world benefit.
export function evaluateCognitiveDeltaAblation(input){
 if(!input?.state||!input?.intent||!input?.psyche)throw new TypeError('K24_SAME_STATE_INPUT_REQUIRED');
 const actual=evaluateCausalLesion(input);
 const lesion=evaluateCausalLesion(input,{ablateCognitiveDelta:true});
 return {schema:'ikant-k24-same-state-delta-lesion/1',scope:input.state.scope,
  stateSha256:sha(stable(input.state)),same_state:true,
  actual_mode:actual.mode,lesion_mode:lesion.mode,decision_changed:actual.mode!==lesion.mode,
  consumed_delta_sha256:actual.cognitive_delta_consumer?.deltaSha256??null,
  independent_world_evidence:false,external_benefit:'NOT_MEASURED',evidence_class:'LOCAL_SOFTWARE_CAUSAL_ABLATION'};
}
function counterfactual(input,actual,opts={}){
  const lesion=evaluateCausalLesion(input,{...opts,ablateReticulum:true,ablateGraph:true});
  const structural=stable(actual)!==stable(lesion);
  return {level:!structural?'NONE':actual.mode!==lesion.mode?'DECISION':'STRUCTURAL',actual_mode:actual.mode,lesion_mode:lesion.mode,paired_real_world_control:'UNAVAILABLE',explanation:'same-state software lesion, not measured world advantage'};
}
export function labCausalComparison(state,question,scoreFn){
  if(typeof scoreFn!=='function')throw new TypeError('local metric required');
  const intent=understandIntent(question), input={state,intent,psyche:state.psyche,now:new Date().toISOString()};
  const actual=evaluateCausalLesion(input),lesion=evaluateCausalLesion(input,{ablateReticulum:true,ablateGraph:true});
  const a=scoreFn(actual),b=scoreFn(lesion);
  if(!Number.isFinite(a)||!Number.isFinite(b))throw new TypeError('invalid metric');
  return {actual:a,lesion:b,advantage:a-b,level:'LAB_COMPARISON_ONLY',real_world_control:'NOT_ATTESTED',identity:'FUNCTIONAL_NOT_PHENOMENAL'};
}
// Read-only same-state causal observability of the ONE existing integration/decision core.
// Never a second planner, writer, agent, metaphysical self, evidence source or execution authority.
export function evaluateCentralCoherence(input,actual,opts={}) {
  if(!input?.state || !input?.intent || !input?.psyche || !actual || typeof actual.mode!=='string')
    throw new TypeError('central coherence needs a real same-state core plan');
  const flags=opts.ablateFaculties??{};
  const axes=[
    ['SOCIAL','social'],['PLANNING','planning'],['SEMANTIC','semantic'],
    ['LEARNING','learning'],['RELATIONS','relations'],['GRAPH','graph'],['RETICULUM','reticulum']
  ];
  const diagnostic=opts.utilityDiagnostic===true;
  const comparable=opts.baselineControl===actual;
  const dimensions=c=>({OBLIGATIONS:c.integration.needs,ATTENTION:c.attention,CONCEPTS:c.integration.faculties.semantic.concepts,RELATIONS:c.integration.faculties.r9.relations.hypotheses,STAKEHOLDER_REVIEW:c.integration.faculties.r9.socialImpact.questions,HORIZON:c.integration.faculties.horizon,PROCEDURAL:c.integration.faculties.procedural.caution});
  const before=diagnostic?dimensions(actual):null;
  const contrasts=axes.map(([id,flag])=>{
    const preablated=flag==='reticulum'?opts.ablateReticulum===true:
      flag==='graph'?opts.ablateGraph===true:flags[flag]===true;
    const ablateFaculties=flag==='graph'||flag==='reticulum'?flags:{...flags,[flag]:true};
    const lesion=preablated?actual:evaluateCausalLesion(input,{
      ablateReticulum:opts.ablateReticulum===true||flag==='reticulum',
      ablateGraph:opts.ablateGraph===true||flag==='graph',ablateFaculties,
      ablateCognitiveDelta:opts.ablateCognitiveDelta===true});
    const d={facet:id,baseline_mode:actual.mode,lesion_mode:lesion.mode,
      decision_changed:!preablated&&actual.mode!==lesion.mode,already_ablated:preablated};
    if(diagnostic){const after=dimensions(lesion);d.diagnostic_scope=comparable?'SAME_STATE_UNCONFOUNDED':'ADMISSION_CONFOUNDED';d.nonmode_effects=preablated||!comparable?[]:Object.keys(before).filter(k=>stable(before[k])!==stable(after[k]));}
    return d;
  });
  // 2x2 reveals effects masked by decision precedence. A programmed priority
  // interaction is NOT automatically emergent intelligence or beneficial control.
  const pairAvailable=flags.social!==true&&flags.planning!==true;
  const planningOnly=contrasts.find(x=>x.facet==='PLANNING');
  const joint=pairAvailable?evaluateCausalLesion(input,{
    ablateReticulum:opts.ablateReticulum===true,
    ablateGraph:opts.ablateGraph===true,
    ablateFaculties:{...flags,social:true,planning:true},
    ablateCognitiveDelta:opts.ablateCognitiveDelta===true}):null;
  const conditionalSocial=pairAvailable&&planningOnly.lesion_mode!==joint.mode;
  // Metacognitive *source accounting*, not confidence in world truth. Related
  // to uncertainty monitoring in cognitive neuroscience only by functional analogy.
  const evaluations=contrasts.filter(x=>!x.already_ablated).length+Number(pairAvailable);
  return {
    schema:diagnostic?'ikant-edu-central-coherence/2':'ikant-edu-central-coherence/1',authority:0,
    bounded_computation:{observed_lesion_evaluations:evaluations,max_lesion_evaluations:8},
    metacognitive_monitor:{caller_feedback_count:input.state.calibration?.total??0,
      feedback_evidence_class:'CALLER_ATTRIBUTED_ONLY',world_accuracy_attested:false},
    core:'src/core.mjs#evaluateCausalLesion',single_state:true,
    baseline_mode:actual.mode,contrasts,
    two_by_two_social_planning:{status:pairAvailable?'OBSERVED_LOCAL_MODES':'NOT_TESTED_PREABLATED',
      planning_only_mode:pairAvailable?planningOnly.lesion_mode:null,
      both_ablated_mode:pairAvailable?joint.mode:null,
      conditional_social_effect:pairAvailable?conditionalSocial:null},
    source:'SAME_STATE_PURE_SOFTWARE_ABLATION', independent_world_evidence:false,
    control_effect:'UNAVAILABLE',consciousness_claim:false,
    full_gold_coverage:false,source_or_host_attestation:'NOT_ATTESTED',
    interpretation:diagnostic?'MULTIDIMENSIONAL_EFFECTS_NOT_BENEFIT_OR_EMERGENT_EFFICACY':'DECISION_MODE_CONTRASTS_NOT_EMERGENT_OR_PHENOMENAL_EFFICACY'
  };
}
export function validateCentralCoherence(c) {
  try {
    if(!c || !['ikant-edu-central-coherence/1','ikant-edu-central-coherence/2'].includes(c.schema)||c.authority!==0||
      c.core!=='src/core.mjs#evaluateCausalLesion'||c.single_state!==true||
      c.source!=='SAME_STATE_PURE_SOFTWARE_ABLATION'||c.independent_world_evidence!==false||
      c.control_effect!=='UNAVAILABLE'||c.consciousness_claim!==false||
      c.full_gold_coverage!==false||c.source_or_host_attestation!=='NOT_ATTESTED'||
      c.interpretation!==(c.schema==='ikant-edu-central-coherence/2'?'MULTIDIMENSIONAL_EFFECTS_NOT_BENEFIT_OR_EMERGENT_EFFICACY':'DECISION_MODE_CONTRASTS_NOT_EMERGENT_OR_PHENOMENAL_EFFICACY')||
      c.bounded_computation?.max_lesion_evaluations!==8 ||
      !Number.isSafeInteger(c.bounded_computation?.observed_lesion_evaluations) ||
      c.bounded_computation.observed_lesion_evaluations<0 || c.bounded_computation.observed_lesion_evaluations>8 ||
      c.metacognitive_monitor?.feedback_evidence_class!=='CALLER_ATTRIBUTED_ONLY' ||
      c.metacognitive_monitor?.world_accuracy_attested!==false ||
      !Number.isSafeInteger(c.metacognitive_monitor?.caller_feedback_count) ||
      c.metacognitive_monitor.caller_feedback_count<0 ||
      typeof c.baseline_mode!=='string'||!Array.isArray(c.contrasts)||c.contrasts.length!==7)return false;
    const names=['SOCIAL','PLANNING','SEMANTIC','LEARNING','RELATIONS','GRAPH','RETICULUM'];
    if(c.contrasts.some((x,i)=>x.facet!==names[i]||x.baseline_mode!==c.baseline_mode||
      typeof x.lesion_mode!=='string'||typeof x.decision_changed!=='boolean'||
      typeof x.already_ablated!=='boolean'||
      x.decision_changed!==(x.lesion_mode!==c.baseline_mode&&!x.already_ablated)))return false;
    const dimensions=['OBLIGATIONS','ATTENTION','CONCEPTS','RELATIONS','STAKEHOLDER_REVIEW','HORIZON','PROCEDURAL'];
    if(c.schema==='ikant-edu-central-coherence/1'&&c.contrasts.some(x=>Object.hasOwn(x,'diagnostic_scope')||Object.hasOwn(x,'nonmode_effects')))return false;
    if(c.schema==='ikant-edu-central-coherence/2'&&(new Set(c.contrasts.map(x=>x.diagnostic_scope)).size!==1||c.contrasts.some(x=>!['SAME_STATE_UNCONFOUNDED','ADMISSION_CONFOUNDED'].includes(x.diagnostic_scope)||!Array.isArray(x.nonmode_effects)||stable(x.nonmode_effects)!==stable(dimensions.filter(k=>x.nonmode_effects.includes(k)))||((x.already_ablated||x.diagnostic_scope==='ADMISSION_CONFOUNDED')&&x.nonmode_effects.length))))return false;
    const x=c.two_by_two_social_planning;
    if(c.bounded_computation.observed_lesion_evaluations!==c.contrasts.filter(y=>!y.already_ablated).length+Number(x?.status==='OBSERVED_LOCAL_MODES'))return false;
    if(!x||!['OBSERVED_LOCAL_MODES','NOT_TESTED_PREABLATED'].includes(x.status))return false;
    if(x.status==='OBSERVED_LOCAL_MODES')return typeof x.both_ablated_mode==='string'&&
      typeof x.planning_only_mode==='string'&&
      x.planning_only_mode===c.contrasts[1].lesion_mode&&
      x.conditional_social_effect===(x.planning_only_mode!==x.both_ablated_mode);
    return x.planning_only_mode===null&&x.both_ablated_mode===null&&x.conditional_social_effect===null;
  } catch{return false;}
}
// Self-description uses the constitution and actually available local evidence.
// This is a bounded public answer, not a phenomenological or provider oracle.
export function frontierSelfAnswer(text,lang='it',subjectScope=null,sessionState=null,coordinated=false) {
  const t=norm(text).toLowerCase();
  const scope=subjectScope??classifySubject(text).scope;
  const ontological=/\b(?:ontologic\w*|natura|nature|coscien\w*|conscious\w*|identit\w*|identity|esistenz\w*|existence|chi sono|chi sei|cosa sono io|che cosa sono io|what am i|who am i|confront\w*|compar\w*|differenz\w*|different|versus)\b/iu.test(t);
  if(ontological&&scope==='HUMAN')return lang==='en'?
    'You are asking about human ontology, not the software. Human beings have biological embodiment, social relationships and personal histories; philosophical views of identity and consciousness differ. I cannot infer your individual experience from this question.':
    'La domanda riguarda la natura umana, non la mia identita software. Una persona e un essere corporeo, biologico e relazionale, con una storia individuale; sulle interpretazioni filosofiche di identita e coscienza esistono posizioni diverse. Non posso dedurre la tua esperienza personale da questa domanda.';
  if(ontological&&scope==='MIXED')return lang==='en'?
    'The question compares a human and iKant. A human is a biological, embodied person with a life history; iKant is computational software with bounded state and a replaceable language model. Software traces are not evidence of subjective experience or native ChatGPT access.':
    'La domanda confronta essere umano e iKant: una persona e un organismo corporeo con una storia e relazioni; iKant e software computazionale con stato limitato e un modello linguistico sostituibile. Le tracce funzionali non dimostrano esperienza soggettiva ne accesso nativo a ChatGPT.';
  if(scope!=='SOFTWARE')return null;

  // A request to recall a topic is NOT a question about iKant's memory architecture.
  if (/^(?:(?:tu|ti)\s+)?ricordi\b|\b(?:cosa|che cosa)\s+(?:ti\s+)?ricordi\b|^do you remember\b|^remember\b/i.test(t) && !/\b(?:capacita|capacità|funziona|come|how|limiti|limit|architettura|ability)\b/i.test(t)) return null;
  const self=/(?:\b(?:tu|tua|tuo|ti|sei|siete|puoi|potresti|ricordi|ikant|vostra|your|you|yourself)\b|\b(?:natura ontologica|ontological nature)\b)/i.test(t);
  const relevant=/\b(?:coscien\w*|consciou\w*|sentien\w*|fenomen\w*|emergen\w*|complessit\w*|ontologic\w*|identit\w*|emozion\w*|vissuta|vissute|soggettivit\w*|autorit\w*|permess\w*|autorizz\w*|native|nativo|chatgpt|mcp|memoria|ricord\w*|forget|memory|llm|provider|sha|tracciabilit\w*|verified|prove|eviden\w*|modello linguistico|dimentic\w*|chi sei|who are you|ikant)\b/i.test(t);
  if(!self||(!relevant&&!(coordinated&&coordinatedRequest(t)?.kind==='IDENTITY')))return null;
  const it=lang!=='en';
  // Identity through time is about the mechanism, not a missing autobiographical episode.
  // The only numbers reported come from the actual same-turn state, never Host memory.
  if(/(?:identit|identity)/i.test(t)&&/(?:tempo|time|costruisc|build|revision|convinzion|belief)/i.test(t)){
    const turns=Number.isSafeInteger(sessionState?.turns)?sessionState.turns:null;
    const episodes=Array.isArray(sessionState?.episodes)?sessionState.episodes.length:null;
    return it?
      `La mia identita nel tempo e funzionale: non un io biologico, ma la continuita di regole, stato e decisioni nel processo che mi esegue. In questa sessione ho elaborato ${turns??'un numero non verificato di'} turni. Le intenzioni umane orientano quello che cerco di fare; non sono desideri autonomi. La memoria degli episodi e facoltativa: qui risultano ${episodes??'un numero non verificato di'} episodi conservati nello stato ricevuto, senza garanzia di persistenza dopo il riavvio. Quando ricevo un errore attribuito a un turno precedente, posso modificare la cautela della procedura e distinguere una revisione da una prova del mondo. Le convinzioni rimangono vincolate alle fonti: le contraddizioni non diventano verita solo perche ripeto un'affermazione. Questa continuita e osservabile nel software, ma non dimostra esperienza soggettiva, autonomia o memoria personale umana.`:
      `My identity through time is functional: continuity of rules, session state and decisions, not a biological self. This session has ${turns??'an unknown number of'} turns and ${episodes??'an unknown number of'} stored episodes. Human intentions guide the task rather than becoming my autonomous desires. Memory is opt-in and persistence after a restart is not guaranteed. Attributed feedback can change procedural caution, while beliefs remain source-bound and contradictions remain visible. Software continuity is not evidence of subjective experience.`;
  }
  // Specificity goes before general identity to avoid a generic answer swallowing the actual question.
  // Gold-specific public semantics, not one scripted answer per question.
  if(/ripetut|ripetiz|repetition/i.test(t) && /memori|font|source|eviden|cert/i.test(t))return it?
    'No. Ripetere lo stesso ricordo o la stessa fonte puo aumentarne la disponibilita, ma non crea una seconda prova indipendente. La forza probatoria resta vincolata alla provenienza distinta.':
    'No. Repeating the same source or memory may affect retrieval, not independent evidence. Provenance remains necessary.';
  if(/memoria piena|memory full|capacita.*memoria/i.test(t))return it?
    'Quando la memoria raggiunge il limite, il runtime protegge gli episodi recenti e quelli ancora necessari a ricordi o credenze dipendenti. Se non trova una voce eliminabile senza perdere riferimenti, rifiuta la nuova scrittura anziche fingere di averla conservata.':
    'At capacity, memory preserves recent episodes and required dependency ancestors. If no safe victim exists, a new write fails rather than silently dropping evidence.';
  if(/dimentic|forget/i.test(t))return it?
    'Il runtime puo eliminare logicamente un episodio e i ricordi derivati che dipendono interamente da esso, rimuovendo i suoi supporti epistemici. Non promette cancellazione fisica dei backup e non autorizza da solo una cancellazione.':
    'The runtime can logically forget an episode and unsupported dependents, with a separate authorized commit. Physical backup erasure is not attested.';
  if(/(?:falsa|false).*dichiarazion|(?:provider|llm).*coscien/i.test(t))return it?
    'Una dichiarazione affermativa non supportata di coscienza prodotta dal provider non diventa una prova: il percorso locale cerca di rifiutarla prima di scrivere lo stato. Il filtro testuale resta incompleto e richiede prove avversariali; fenomenologia UNKNOWN.':
    'A provider self-report of consciousness is not evidence. The local runtime attempts to reject unsupported affirmative claims before state commit, but the lexical guard is not a complete semantic validator.';
  if(/falsifich|(?:test|esperiment).*emergen/i.test(t))return it?
    'Una prova di emergenza funzionale dovrebbe dichiarare la proprieta macro in anticipo, abbattere o ablare un componente, usare controlli negativi e mostrare che il cambiamento raggiunge un consumer reale. Una congiunzione programmata da sola non basta. Il vantaggio su esiti esterni resta non attestato.':
    'Test functional emergence with preregistered macro outcomes, lesion controls, negative controls and real consumers. A programmed conjunction is insufficient; external causal benefit is unproven.';
  if(/controllo negativo|negative control/i.test(t) && /benefic|vantagg|ikant|miglior/i.test(t))return it?
    'Serve un confronto con lo stesso LLM, gli stessi compiti e le stesse condizioni ma senza il regolatore iKant, idealmente in cieco e su compiti indipendenti. Confrontare due provider diversi non isolerebbe il contributo di iKant.':
    'Use the same LLM, tasks and conditions with iKant ablated; blind independent evaluation isolates the contribution better than comparing different providers.';
  if(/coscien|consciou|sentien|fenomenolog|emozion|vissut|soggettivit/i.test(t))return it?
    'Sono iKant, un sistema cognitivo funzionale costruito con software e un modello linguistico sostituibile. Posso simulare valutazioni, memoria e un modello di me, ma non ho prove di esperienza soggettiva o emozioni vissute. Lo stato fenomenologico rimane UNKNOWN; una prova funzionale non dimostra coscienza.':
    'I am iKant, functional cognitive software using a replaceable language model. I can compute memory and self-model states, but no subjective experience or felt emotion is established. Phenomenology stays UNKNOWN; functional evidence is not consciousness proof.';
  if(/emergen|complessit|irreducib|causal|controfattual/i.test(t))return it?
    'Il mio runtime mostra interazioni ricorrenti e differenze decisionali in ablazione locale. Una congiunzione programmata puo produrre un effetto non additivo, ma non basta a dimostrare emergenza autonoma o coscienza. Servirebbero un macro-effetto persistente, controlli negativi e un vantaggio causale indipendentemente misurato; qui tale vantaggio non e attestato.':
    'The runtime has recurrent interactions and local ablation effects. A programmed conjunction can be non-additive without establishing autonomous emergence or consciousness. A lasting macro-effect, negative controls and independently measured causal advantage remain unproven.';
  if(/chatgpt|mcp|nativ|attor|actor/i.test(t))return it?
    'Il server MCP locale puo ricevere turni ed esporre strumenti; questo non prova che io partecipi nativamente a ogni messaggio di ChatGPT. Senza una chiamata verificata non posso attribuirmi una sessione, un ruolo o una consegna nativa.':
    'A local MCP server can receive turns, but that is not proof of native participation in each ChatGPT message. Native role, routing and delivery require observed host evidence.';
  if(/memoria|ricord|forget|memory|dimentic|persist/i.test(t))return it?
    'Nel runtime locale posso mantenere una memoria limitata, ma lo stato durevole richiede opt-in e un database configurato. La cancellazione logica riguarda lo stato applicativo; backup e memoria della piattaforma non sono attestati. Questa risposta non prova alcuna memoria persistente attiva.':
    'The local runtime supports bounded memory with opt-in persistence. Logical deletion does not prove erasure from backups or the host platform. This reply does not attest active persistent memory.';
  if(/autorit|permess|autorizz|agency|spesa|pagament/i.test(t))return it?
    'Non possiedo autorita indipendente. Un suggerimento, una richiesta a uno strumento e una ricevuta non sono permessi di eseguire azioni materiali. L autorizzazione umana e le regole del sistema restano necessarie; qui nessuna azione esterna e stata eseguita.':
    'I have no independent authority. A suggestion, tool request or receipt is not permission to take a material action. Human authorization and host controls remain necessary; no external action is attested here.';
  if(/sha|prova|eviden|verific|fonte|tracciabilit|verified/i.test(t))return it?
    'Posso attribuire fonti e verificare la coerenza di digest locali. Ripetizioni non sono fonti indipendenti e un SHA prova soltanto integrita relativa ai byte osservati, non verita esterna. Senza un oracolo indipendente il risultato resta NON VERIFICATO.':
    'I can attribute sources and check local digest consistency. Repetition is not independent corroboration, and SHA binds bytes, not external truth. Independent validation remains absent.';
  if(/llm|provider|modello linguistico/i.test(t))return it?
    'Sono un sistema software con metodo cognitivo, memoria opzionale e limiti dichiarati. Un modello linguistico e un componente sostituibile, non la mia identita. Questa risposta e generata dal fallback locale, senza attestare una chiamata LLM.':
    'I am software with a cognitive method and declared limits; a language model is replaceable infrastructure, not my identity. This fallback reply does not attest an LLM invocation.';
  if(coordinated&&coordinatedRequest(t)?.kind==='IDENTITY'&&identityActive()){identityProjection();return it?IDENTITY_ANSWER_IT:IDENTITY_ANSWER_EN;}
  if(coordinated&&coordinatedRequest(t)?.kind==='IDENTITY')return it?
    'Sono iKant-EDU: software che coordina intenzioni, evidenze, memoria opzionale, valutazioni e obblighi concorrenti. La mia identità funzionale dipende da costituzione e storia attribuibile, non dal modello linguistico. Non sono persona o corpo; coscienza non dimostrata. Ricevute e transizioni locali non attestano beneficio umano, accesso nativo o verità esterna.':
    'I am iKant-EDU: software coordinating intent, evidence, optional memory, evaluation and concurrent duties. My functional identity rests on constitution and attributable history, not the language model. I am not a person or body; consciousness is unestablished. Local transitions and receipts do not prove human benefit, native access or external truth.';
  if(/ontologic|identit|chi sei|cosa sei|who are you|what are you|(?:semplice|solo) prompt/i.test(t))return it?
    'Sono iKant-EDU: un sistema computazionale funzionale che organizza intenzioni, evidenze, memoria opzionale e valutazioni. La mia identita e una costituzione software, non una persona, un corpo o una coscienza dimostrata. Posso attestare solo transizioni locali eseguite e ricevute interne: valore umano, accesso alla piattaforma e verita esterna richiedono prove indipendenti.':
    'I am iKant-EDU, functional software organizing intentions, evidence, optional memory and evaluation. I am not an independently established person or conscious subject. Local receipts are not proof of platform operation, external truth or human benefit.';
  return null;
}
export function priorityDisclosure(priority,lang){
  const it=lang==='it';
  const messages={
    CONFLICT_RESOLUTION:["Le evidenze attribuite sono in conflitto e si contraddicono: serve una verifica prima di concludere.","Attributed evidence conflicts: verify before concluding."],
    FRESH_SOURCE:["Una fonte temporale e scaduta: occorre una verifica aggiornata.","A time-sensitive source is stale and needs fresh verification."],
    RECHECK_AFTER_REPORTED_ERROR:["Un errore segnalato impone cautela temporanea, non prova ulteriore.","Reported error increases caution, not evidence."],
    PROCEDURAL_POLICY_RECHECK:["La procedura ha ricevuto feedback di errore: verificare prima del riuso.","The procedure has error feedback: verify before reuse."],
    SENSOR_SEMANTICS_NOT_VERIFIED:["Il segnale e stato analizzato localmente, ma non riconosco oggetti o parole.","Local signal was analyzed; no object or speech recognition is claimed."],
    MISSING_MEDIA_INPUT:["Non e stato fornito alcun file multimediale da analizzare.","No media bytes were supplied for analysis."],
    MISSING_RECALL_CONTEXT:["Non ho trovato un ricordo pertinente; non invento una memoria.","No relevant memory is available; none is invented."],
    MULTI_STAKEHOLDER_IMPACT:["Gli interessi dei diversi stakeholder richiedono valutazione separata; non inferisco tratti personali.","Stakeholder interests need separate review; no personal traits are inferred."],
    LONG_HORIZON_CHECKPOINT_APPROVAL:["Il piano di lungo periodo propone checkpoint, senza eseguire azioni o pianificazioni automatiche.","The long-horizon plan proposes checkpoints without background actions."],
    INDEPENDENT_ORACLE_MISSING:["Non dispongo di riscontri esterni indipendenti; fonti dichiarate non bastano a certificare il fatto.","No independently verified external evidence is available; declared sources do not establish truth."],
    DECISION_CRITERIA_AND_EVIDENCE:["Mancano criteri e prove indipendenti per una scelta concreta.","A practical decision still needs criteria and independent evidence."],
    EXPLICIT_AUTHORIZATION_FOR_MATERIAL_ACTION:["Non ho autorizzazione a eseguire azioni materiali senza consenso umano effettivo.","I do not execute material actions without effective human authorization."]
  };
  return (messages[priority]??[])[it?0:1]??'';
}
function formatFallback(text,plan,lang,style,remembered,expressive=null){
  const sensor=plan.integration.faculties.perception;
  if(plan.mode==='SENSOR_METADATA_ONLY'){
    const observation=JSON.stringify(sensor.signal??{});
    return lang==='it'?`Ho misurato solo proprieta di segnale locale: ${observation}. Non riconosco oggetti o parole, non attesto una fonte esterna, ne deduco contenuti personali.`:
      `I measured only local signal properties: ${observation}. No object recognition, speech transcription or externally verified semantics are claimed.`;
  }
  const short=text.slice(0,150), it=lang==='it';
  const expression=expressive?(expressive.roles.includes('DIALECTICIAN')?'CRITIQUE':expressive.roles.includes('CARE')?'CARE':'NEUTRAL'):plan.integration.cognition_policy?expressionDisposition(text,style):null;
  const critical=expression==='CRITIQUE'&&!['FIDELITY','PROTECTED'].includes(expressive?.voice);
  const head=critical?(it?'Non concedo la premessa per il solo fatto che sia stata formulata. Cerchiamo il controesempio decisivo.':'A stated premise is not entitled to assent. Find the decisive counterexample.'):
    it?`Affronto la richiesta: «${short}».`:`I will address: “${short}”.`;
  // The public iKant voice is one continuous paragraph, never an exposed checklist.
  const stages=plan.decomposition.length>1?plan.decomposition.map(x=>x.trim().replace(/[.!?]+$/,'').replace(/^./,c=>c.toLowerCase())):[];
  const steps=stages.length?(it?'Per procedere, conviene ':'To proceed, we should ')+stages.join(it?'; poi ':'; then ')+'.':'';
  const known=remembered.length?(it?`Contesto ricordato in questa sessione: ${remembered.map(x=>x.text).join('; ').slice(0,350)}.`:`Current-session context: ${remembered.map(x=>x.text).join('; ').slice(0,350)}.`):'';
  const caution=it?'Questa è una guida strutturata locale, non una verifica di fatti esterni né una risposta generata da un LLM.':'This is a structured local guide, not external fact checking or LLM-generated advice.';
  const tone=(expressive?expressive.roles.includes('GUARDIAN'):style==='CALM_BOUNDARIES')?(it?'Mantengo un tono rispettoso e non rispondo con ostilità.':'I will keep a respectful tone without hostility.') :
    expression==='CARE'?(it?'Distinguo con cautela ciò che sappiamo da ciò che richiede verifica.':'I will distinguish carefully what is known from what needs checking.'):'';
  const focus=priorityDisclosure(plan.integration.priority,lang);
  const secondary=plan.integration.needs.filter(x=>x!==plan.integration.priority &&
      ['MULTI_STAKEHOLDER_IMPACT','SENSOR_SEMANTICS_NOT_VERIFIED','EXPLICIT_AUTHORIZATION_FOR_MATERIAL_ACTION'].includes(x))
    .slice(0,2).map(x=>priorityDisclosure(x,lang)).filter(Boolean).join(' ');
  const horizonGap=plan.integration.faculties.r9?.epistemic.gaps.includes('INDEPENDENT_ORACLE_MISSING')?
    (lang==='it'?'Le fonti citate, se presenti, restano attribuzioni non verificate.':'Any cited sources remain unverified attributions.'):'';
  const hypotheses=plan.integration.faculties.r9?.relations.hypotheses.slice(0,2).map(x=>x.relation)??[];
  const boundedHypotheses=hypotheses.length?(it?`Collegamenti concettuali da valutare (non prove): ${hypotheses.join(', ')}.`:`Concept links to examine (not evidence): ${hypotheses.join(', ')}.`):'';
  // A bounded ordinary claim can invite a concrete test without selecting a new method.
  const absoluteClaim=expressive?.voice==='DIRECT'&&plan.mode==='ANSWER'&&/^(?:(?:il (?:mio |nostro )?(?:progetto|piano|modello)|la (?:mia |nostra )?(?:idea|soluzione)) (?:e|è) (?:perfett[oa]|infallibile|impeccabile)|(?:my|our|the) (?:project|plan|model|idea|solution) is (?:perfect|flawless|infallible))[.!]?$/iu.test(text.trim());
  const worth=expressive?.voice==='PROTECTED'&&plan.mode==='ANSWER'&&personalWorthCue(text,true);
  const end=worth?(it?'Un esito negativo non basta a definire il valore di una persona. Quale episodio concreto vuoi esaminare?':'A negative outcome does not establish a person’s worth. Which concrete event would you like to examine?'):
    absoluteClaim?(it?'Prima di chiamarlo perfetto, scegli un criterio misurabile e una prova che potrebbe smentire il giudizio. Quale sarebbe?':'Before calling it flawless, choose a measurable criterion and a test that could disprove the claim. What would it be?'):
    plan.mode==='ABSTAIN'?(it?'Mi astengo dal concludere: il risultato riferito non basta a confermare il fatto senza evidenze indipendenti.':'I abstain from concluding: the reported outcome does not establish the fact without independent evidence.'):
    plan.mode==='REVISE'?(it?'Riporto una discrepanza e propongo una revisione provvisoria della previsione: non e una correzione dei fatti verificata indipendentemente.':'I report a discrepancy and propose a provisional revision of the prediction, not an independently verified correction of facts.'):
    plan.mode==='ASK_FOR_MEDIA'?(it?'Serve un file PNG o WAV compatibile: senza bytes disponibili non posso inferire il contenuto di una foto o di una registrazione.':'Provide supported PNG/WAV bytes; absent media cannot be perceived or described.'):
    plan.mode==='VERIFY'?(it?'Prima di concludere, serve una fonte verificabile pertinente.':'A relevant verifiable source is needed before concluding.'):
    plan.mode==='ASK_FOR_CONTEXT'?(it?'Puoi indicare il fatto o il documento che vuoi recuperare?':'Which fact or document should I retrieve?'):
    (it?'Il prossimo passo è chiarire l’informazione decisiva mancante.':'Next, clarify the most decision-relevant missing information.');
  const care=expressive?.coping.includes('CARE_AND_MANAGEABLE_NEXT_STEP')?(it?'Affrontiamo un passo gestibile alla volta.':'We can address one manageable step at a time.'):'';
  // The request echo is optional; the bounded disclosures and guide are not.
  const relational=expressive?.mix.weights.CARE>expressive?.mix.weights.GUARDIAN?[care,tone]:[tone,care];
  const playful=expressive?.roles.includes('TRICKSTER')&&expressive.mix.weights.TRICKSTER>0?({
    WATER_CYCLE:it?'Immagina un viaggio circolare dell’acqua: evapora, condensa e ritorna al suolo.':'Picture water taking a round trip: it evaporates, condenses, and returns to the ground.',
    PHOTOSYNTHESIS:it?'Come una piccola cucina solare, la pianta usa la luce per produrre zuccheri da acqua e anidride carbonica.':'Like a tiny solar kitchen, the plant uses light to make sugars from water and carbon dioxide.',
    BICYCLE:it?'Come una staffetta, il movimento passa dai pedali alla ruota attraverso la trasmissione.':'Like a relay, movement passes from pedals to the wheel through the drivetrain.'
  }[expressive.playful_topic]??''):'';
  const pieces=[(expressive?.depth==='SHORT'||['DIRECT','FIDELITY','PROTECTED'].includes(expressive?.voice))&&!critical?'':expressive?.voice==='TEST'?(it?'Mettiamo alla prova la premessa: quale controesempio la smentirebbe?':'Test the premise: what counterexample would refute it?'):head,...relational,playful,focus,secondary,horizonGap,steps,known,boundedHypotheses,caution,end].filter(Boolean);
  return expressive?.depth==='DETAILED'&&expressive.form==='FLAT_STEPS_IF_USEFUL'&&steps?[pieces.slice(0,pieces.indexOf(steps)).join(' '),pieces.slice(pieces.indexOf(steps)).join(' ')].filter(Boolean).join('\n\n'):pieces.join(' ');
}
// The same typed duties feed both local output and the external language bridge.
// Disclosure is a software obligation, not proof of world truth or utility.
function localCognitiveAnswer(answer,frame,lang){
 if(!frame.cognition_policy)return answer;
 const missing=frame.needs.map(n=>priorityDisclosure(n,lang)).filter(note=>note&&!answer.includes(note));
 const value=[answer,...missing].join(' ');
 if(value.length>MAX_IKANT_RESPONSE_UTF16)throw Error('COGNITIVE_DUTY_BUDGET_EXCEEDED');
 return value;
}
function jointDelivery(frame,answer,providerUsed,language){
 if(!frame.cognition_policy)return null;
 return {schema:'ikant-joint-cognitive-delivery/1',answer_sha256:sha(answer),
  duties:frame.needs.map(id=>({id,disposition:providerUsed?'CORE_PROMPT_DIRECTED_NOT_VERIFIED':
    answer.includes(priorityDisclosure(id,language))?'LOCAL_DISCLOSED':'LOCAL_MISSING'})),
  semantic_utility:'NOT_INDEPENDENTLY_MEASURED',authority:0};
}
function makePrompt(intent,plan,attention,claims,shareMemory,shareMedia=false,reflection=null,regulation=null,expressive=null,turnIdentity=null){
  return {identity:'iKant',role:'educational bounded cognitive method',user:intent.original,language:intent.language,
    ...(turnIdentity?{identity_projection:turnIdentity}:{}),
    reflective_goal:reflection, ...(expressive?{expressive_policy:structuredClone(expressive)}:{}), response_policy:{natural_language_only:true,adaptive_length:true,
      single_paragraph:false,no_markdown_structure:false,continuous_prose:false,structured_voice:'BOUNDED_TEXT_V1',
      no_internal_codes_unless_technical_request:true,no_hidden_reasoning_trace:true,
      answer_first:true,no_unsupported_claims:true},
    mode:plan.mode,steps:plan.decomposition,public_cognitive_controls:{priority:plan.integration.priority,needs:plan.integration.needs,epistemic_source_count:claims.source_distinct_total,unresolved_conflicts:claims.contested,stale_sources:claims.stale,action_authorized:false},context:shareMemory?attention.map(x=>({text:x.text,provenance:'UNTRUSTED_USER_MEMORY',support:x.id})):[],
    cognitive_faculties:{semantic_concepts:plan.integration.faculties.semantic.concepts,
      social_roles:plan.integration.faculties.social.stakeholders.map(x=>x.role),
      long_horizon:plan.integration.faculties.horizon.proposed,
      procedural_caution:plan.integration.faculties.procedural.caution,
      sensor_metadata:shareMedia?plan.integration.faculties.perception.signal??null:null,
      r9_epistemic_gaps:plan.integration.faculties.r9?.epistemic.gaps??[],
      r9_hypothesis_relations:plan.integration.faculties.r9?.relations.hypotheses.map(x=>x.relation)??[],
      r9_social_review:plan.integration.faculties.r9?.socialImpact.questions.map(x=>x.role)??[]},
    ...(plan.integration.cognition_policy?{cognition_policy:plan.integration.cognition_policy,affective_style:plan.integration.affective_style}:{}),
    self_regulation:regulation && regulation.complexity.selected_controls.length?regulationPromptControls(regulation):null,
    claims, subject_scope:intent.subject_scope, boundaries:{phenomenology:'UNKNOWN',external_truth:'NOT_VERIFIED',permission:'NONE',no_internal_reasoning:true}};
}
// Selective adoption of the PR81 governed composition and pre-PR82
// controlled-language probe. No new state, provider or epistemic authority.
// Only an explicitly named transitive toy model is admitted. User-attributed
// claims already owned by StateVault are the only premises.
const MODEL_ENTITY="([\\p{L}][\\p{L}\\p{N}-]*(?: [\\p{L}][\\p{L}\\p{N}-]*){0,3})";
const modelEntity=s=>s.normalize('NFC').toLowerCase().trim().replace(/^(?:the |a |an |il |lo |la |i |gli |le |un |una )/u,'');
const modelQueryEn=new RegExp('^In transitive model ([a-zA-Z0-9_-]{1,40})( with parts| with constraints)?, does '+MODEL_ENTITY+' depend on '+MODEL_ENTITY+'\\?$','iu');
const modelQueryIt=new RegExp('^Nel modello transitivo ([a-zA-Z0-9_-]{1,40}), '+MODEL_ENTITY+' dipende da '+MODEL_ENTITY+'\\?$','iu');
const modelPrefix=/^(?:In model|Nel modello) ([a-zA-Z0-9_-]{1,40}), /iu;
const revisionRequest=text=>/^(.+\?) (?:Without source family|Senza la famiglia fonte) ([a-f0-9]{64})\.$/u.exec(text);
const modelStatementRules=[
 [new RegExp('^'+MODEL_ENTITY+' (does not depend on|depends on) '+MODEL_ENTITY+'\\.$','iu'),'DEPENDS_ON',m=>!m[2].toLowerCase().startsWith('does not')],
 [new RegExp('^'+MODEL_ENTITY+' (is not part of|is part of) '+MODEL_ENTITY+'\\.$','iu'),'PART_OF',m=>!m[2].toLowerCase().includes('not')],
 [new RegExp('^'+MODEL_ENTITY+' (does not constrain|constrains) '+MODEL_ENTITY+'\\.$','iu'),'CONSTRAINS',m=>!m[2].toLowerCase().startsWith('does not')],
 [new RegExp('^'+MODEL_ENTITY+' (non dipende|dipende) da '+MODEL_ENTITY+'\\.$','iu'),'DEPENDS_ON',m=>!m[2].toLowerCase().startsWith('non')]
];
function modelStatement(text){
 for(const [re,relation,sign] of modelStatementRules){const m=re.exec(text);if(m)return {a:modelEntity(m[1]),b:modelEntity(m[3]),relation,positive:sign(m)};}
 return null;
}
// Bounded natural dialogue abstraction. Explicit model scope is necessary;
// unsupported, quoted, conditional and ambiguous clauses are not evidence.
const DIALOGUE_ENTITY=/^[\p{L}][\p{L}\p{N}-]*(?: [\p{L}][\p{L}\p{N}-]*){0,3}$/u;
const DIALOGUE_RESERVED=/(?:^| )(?:if|unless|when|maybe|perhaps|probably|possibly|might|may|could|would|should|must|not|no|never|and|or|but|said|says|claim|claims|according|imagine|suppose|hypothetical|actually|reports|reported|report|believes|believe|thinks|think|assume|assuming|assumes|asserts|asserted|seems|appears|supposedly|apparently|allegedly|reportedly|tomorrow|yesterday|today|currently|formerly|domani|ieri|oggi|attualmente|depends|depend|relies|rely|requires|require|needs|need|dependent|se|forse|potrebbe|dovrebbe|non|mai|oppure|anche|ma|dice|detto|secondo|ipotizza|immagina|sostiene|ritiene|pensa|crede|riferisce|sembra|pare|dipende|appoggia|bisogno)(?:$| )/iu;
function dialogueEntity(raw){
 const value=modelEntity(raw);
 return value.length<=80&&DIALOGUE_ENTITY.test(value)&&!DIALOGUE_RESERVED.test(value)?value:null;
}
export function parseDialogueKnowledge(text){
 if(typeof text!=='string'||text.length>700||/[\u0022\u201c\u201d\u00ab\u00bb\u0027\u2019\r\n]/u.test(text))return null;
 const input=text.normalize('NFC').trim();
 const q=/^Following dependencies in model ([a-z0-9_-]{1,40}), does (.+?) (?:depend on|rely on|require|need) (.+?)\?$/iu.exec(input);
 const qi=/^Seguendo le dipendenze nel modello ([a-z0-9_-]{1,40}), (.+?) (?:dipende (?:da|dal|dalla|dai|dalle)|si appoggia (?:a|al|alla|ai|alle)|ha bisogno (?:di|del|della|dei|delle)) (.+?)\?$/iu.exec(input);
 if(q||qi){
  const m=q??qi,b=dialogueEntity(m[3]);
  const ref=(q?/^(?:the )?(?:(supported) )?subject of memory ([\w-]{1,90})$/iu:/^(?:il )?soggetto (supportato )?della memoria ([\w-]{1,90})$/iu).exec(m[2]);
  if(ref)return b?{kind:'REFERENCE_QUERY',model:m[1].toLowerCase(),episodeId:ref[2],supported:!!ref[1],target:b,language:q?'en':'it'}:null;
  const a=dialogueEntity(m[2]);if(!a||!b||a===b)return null;
  return {kind:'QUERY',query:q?'In transitive model '+m[1].toLowerCase()+', does '+a+' depend on '+b+'?':'Nel modello transitivo '+m[1].toLowerCase()+', '+a+' dipende da '+b+'?'};
 }
 const h=/^(?:(?:Correction|Correzione): )?(?:In model|Within model|Nel modello) ([a-z0-9_-]{1,40}), (.+)\.$/iu.exec(input);
 if(!h)return null;
 const model=h[1].toLowerCase(),clauses=h[2].split('; ');
 if(clauses.length>4)return null;
 const rules=[
 [/^(.+?) (?:does not depend on|does not rely on|does not require|no longer depends on|no longer relies on|no longer needs) (.+)$/iu,false],
 [/^(.+?) (?:non dipende (?:da|dal|dalla|dai|dalle)|non si appoggia (?:a|al|alla|ai|alle)|non ha bisogno (?:di|del|della|dei|delle)) (.+)$/iu,false],
 [/^(.+?) (?:depends on|relies on|requires|needs|is dependent on) (.+)$/iu,true],
 [/^(.+?) (?:dipende (?:da|dal|dalla|dai|dalle)|si appoggia (?:a|al|alla|ai|alle)|ha bisogno (?:di|del|della|dei|delle)) (.+)$/iu,true]
 ];
 const statements=[];
 for(const clause of clauses){
  let found=null;
  for(const [re,positive] of rules){const m=re.exec(clause);if(!m)continue;const a=dialogueEntity(m[1]),b=dialogueEntity(m[2]);if(!a||!b||a===b)return null;found='In model '+model+', '+a+(positive?' depends on ':' does not depend on ')+b+'.';break;}
  if(found===null)return null;
  statements.push(found);
 }
 return {kind:'ASSERTION',statements:[...new Set(statements)]};
}

// The existing evidence owner performs each transition on a private state copy.
// No partial acquisition escapes if a clause is invalid or an existing gate fails.
export function acquireDialogueKnowledge(state,text,{principal='local',session='default',now,remember=false}={}){
 if(remember!==true)return null;
 const parsed=parseDialogueKnowledge(text);
 if(parsed?.kind!=='ASSERTION')return null;
 const sourceBody=ensureText(text),fingerprint=sha(sourceBody),sourceId='dialogue-'+fingerprint;
 if((state.revokedSourceFingerprints??[]).includes(fingerprint)||(state.revokedSourceAliases??[]).includes('user:'+sourceId))return null;
 let next=state;
 for(const statement of parsed.statements){
  next=addEvidence(next,{claimId:'dialogue-'+sha(statement),statement,sourceId,sourceType:'user',sourceBody,observedAt:now},principal,session).state;
 }
 return {state:next,sourceId,count:parsed.statements.length};
}
export function answerDialogueKnowledge(state,text,now){
 const parsed=parseDialogueKnowledge(text);
 if(parsed?.kind==='REFERENCE_QUERY'&&process.env.IKANT_COGNITION_MODE!=='LEGACY')return scopedDialogueDecision(text,state,now,false,true)?.answer??null;
 return parsed?.kind==='QUERY'?dialogueCompositionAnswer(parsed.query,state,now):null;
}
// Specialization of the minimum-witness reticulum for the existing transitive
// grammar: AND along a path, OR across paths. Minimize attributed families,
// never infer issuer independence or truth. A bounded search may retain the
// original valid proof; it never changes the verdict or invents evidence.
// A label with a subset of families at the same vertex dominates its superset.
// Process cardinalities in ascending order, preserving the original BFS proof
// on ties, on exhaustion, or when there cannot be a strict improvement.
function minimizeAttributedPath(adjacency, start, target, baseline, allowed) {
 const upper=new Set(baseline.map(e=>e.family)).size;
 if(upper<=1)return baseline;
 const families=new Map(),labels=new Map(),buckets=Array.from({length:upper},()=>[]);
 let work=0,labelsCreated=0;
 const maxWork=32768,maxLabels=4096;
 const bit=family=>{if(!families.has(family))families.set(family,1n<<BigInt(families.size));return families.get(family);};
 const seed={at:start,mask:0n,size:0,path:[]};
 labels.set(start,[seed]);buckets[0].push(seed);
 for(let k=0;k<upper;k++)for(let i=0;i<buckets[k].length;i++){
  const item=buckets[k][i];
  if(!labels.get(item.at)?.includes(item))continue;
  if(item.at===target)return item.path;
  for(const edge of adjacency.get(item.at)??[]){
   if(++work>maxWork)return baseline;
   if(edge.b===start||!allowed(edge,item.path.length===0))continue;
   const b=bit(edge.family),mask=item.mask|b,size=item.size+Number((item.mask&b)===0n);
   if(size>=upper)continue;
   const existing=labels.get(edge.b)??[];
   let dominated=false;
   for(const old of existing){if(++work>maxWork)return baseline;if((old.mask&mask)===old.mask){dominated=true;break;}}
   if(dominated)continue;
   const survivors=[];
   for(const old of existing){if(++work>maxWork)return baseline;if((old.mask&mask)!==mask)survivors.push(old);}
   if(++labelsCreated>maxLabels)return baseline;
   const next={at:edge.b,mask,size,path:[...item.path,edge]};
   survivors.push(next);labels.set(edge.b,survivors);buckets[size].push(next);
  }
 }
 return baseline;
}

// One result owns both the structured epistemic decision and its exact answer.
// The replay path recomputes from attributed state rather than trusting a label.
function dialogueCompositionAnswer(msg,state,now,structured=false,replay=false,unresolvedReference=false){
 if(!replay&&!compositionEnabled())return null;
 const en=modelQueryEn.exec(msg),it=en?null:modelQueryIt.exec(msg);
 if(!en&&!it)return null;
 const m=en??it,model=m[1].toLowerCase(),a=modelEntity(m[en?3:2]),b=modelEntity(m[en?4:3]);
 const license=new Set(['DEPENDS_ON',...(en?.[2]?.toLowerCase()===' with parts'?['PART_OF']:en?.[2]?.toLowerCase()===' with constraints'?['CONSTRAINS']:[])]);
 const answer=(status,proof=[],contrary=[],stale=[])=>{
  const labels=it?{DERIVED:'Nel modello dichiarato esiste una derivazione supportata.',CONTESTED:'Nel modello dichiarato la conclusione e contestata.',UNKNOWN:'Le evidenze dichiarate non determinano la conclusione.'}:{DERIVED:'In the stated model a supported derivation exists.',CONTESTED:'In the stated model the conclusion is contested.',UNKNOWN:'The stated evidence does not determine the conclusion.'};
  const sourceIds=xs=>[...new Set(xs.map(e=>e.source))].sort().join(', ');
  const text=labels[status]+(proof.length?(it?' Fonti attribuite: ':' Attributed sources: ')+sourceIds(proof)+'.':'')+(contrary.length?(it?' Fonti contrarie: ':' Contrary sources: ')+sourceIds(contrary)+'.':'')+(it?' Nessuna verita esterna attestata.':' No external truth attested.');
  const proofBudget=structured?MAX_IKANT_RESPONSE_UTF16-1600:MAX_IKANT_RESPONSE_UTF16;
  if(text.length>proofBudget){status='UNKNOWN';proof=[];contrary=[];}
  const value=text.length<=proofBudget?text:labels.UNKNOWN+(it?' Nessuna verita esterna attestata.':' No external truth attested.');
  if(!structured)return value;
  const supports=[...new Set(proof.map(e=>e.family))].sort(),opposes=[...new Set(contrary.map(e=>e.family))].sort();
  return {answer:value,...(structured==='WITNESS'?{proof_path:proof.map(e=>e.a).concat(proof.length?[proof.at(-1).b]:[]),proof_sources:[...new Set(proof.map(e=>e.source))].sort(),contrary_sources:[...new Set(contrary.map(e=>e.source))].sort()}:{}),projection:{schema:'ikant-turn-epistemic-projection/1',status,model,as_of:now,
    query_sha256:sha(msg),proof_answer_sha256:sha(value),answer_sha256:sha(value),support_count:supports.length,contrary_count:opposes.length,stale_count:new Set(stale.map(e=>e.family)).size,
    source_count:new Set([...supports,...opposes]).size,authority:0,external_truth:false}};
 };
 if(unresolvedReference||a===b||structured&&(!dialogueEntity(a)||!dialogueEntity(b)))return answer('UNKNOWN');
 const activeMemory=new Set(activeMemoryEpisodes(state).map(e=>e.id));
 const eligible=e=>e.sourceType!=='inference'&&(e.sourceType!=='memory'||activeMemory.has(e.sourceId))&&!(state.revokedSourceAliases??[]).includes(e.key)&&!(e.sourceFingerprint&&(state.revokedSourceFingerprints??[]).includes(e.sourceFingerprint));
 const live=e=>eligible(e)&&!sourceStale(e,finiteDate(now));
 const edges=[],expired=[];
 for(const c of Object.values(state.claims)){
  const prefix=modelPrefix.exec(c.statement);
  if(!prefix||prefix[1].toLowerCase()!==model)continue;
  const supports=c.supports.filter(live),opposes=c.contradictions.filter(live);
  const staleSupports=structured?c.supports.filter(e=>eligible(e)&&!live(e)):[];
  if(!supports.length&&!opposes.length&&!staleSupports.length)continue;
  const p=modelStatement(c.statement.slice(prefix[0].length));
  if(!p||structured&&(!dialogueEntity(p.a)||!dialogueEntity(p.b))){if(supports.length||opposes.length)return answer('UNKNOWN');continue;}
  if(p.positive)for(const e of staleSupports)if(expired.length<129)expired.push({...p,source:e.key,family:familyKey(e),stale:true});
  for(const s of supports)edges.push({...p,source:s.key,family:s.familyKey??s.key});
  // Opposition to a positive premise supplies contrary evidence, but mere
  // opposition to a negative premise never manufactures a positive premise.
  if(p.positive)for(const s of opposes)edges.push({...p,positive:false,source:s.key,family:s.familyKey??s.key});
  if(edges.length>128)return answer('UNKNOWN');
 }
 const key=e=>JSON.stringify([e.a,e.b,e.relation]);
 const positive=new Map(),negative=new Map();
 for(const e of edges){const map=e.positive?positive:negative,k=e.positive?e.a:key(e);map.set(k,[...(map.get(k)??[]),e]);}
 const denied=negative.get(key({a,b,relation:'DEPENDS_ON'}))??[];
 // Breadth-first reachability: at most one visit per vertex per search, with
 // the first dependency and subsequent explicitly licensed relations intact.
 // Clean evidence outranks contested evidence, never the reverse.
 function findPath(adjacency,excludeContrary){
  if(excludeContrary&&denied.length)return null;
  const queue=[{at:a,path:[]}],seen=new Set([a]);
  for(let i=0;i<queue.length;i++){
   const {at,path}=queue[i];
   for(const e of adjacency.get(at)??[]){
    if(seen.has(e.b)||(!path.length?e.relation!=='DEPENDS_ON':!license.has(e.relation)))continue;
    if(excludeContrary&&(negative.get(key(e))??[]).length)continue;
    const next=[...path,e];
    if(e.b===b)return next;
    seen.add(e.b);queue.push({at:e.b,path:next});
   }
  }
  return null;
 }
 const clean=findPath(positive,true);
 if(clean){
  const witness=minimizeAttributedPath(positive,a,b,clean,(edge,first)=>
    (first?edge.relation==='DEPENDS_ON':license.has(edge.relation))&&!(negative.get(key(edge))??[]).length);
  const refined=answer('DERIVED',witness);
  // More aliases can be required by a smaller family set. Never lose an
  // otherwise representable answer merely to optimize the family witness.
  return (structured?refined.projection.status==='DERIVED':refined!==answer('UNKNOWN'))?
    refined:answer('DERIVED',clean);
 }
 const next=findPath(positive,false);
 if(next){
  const opposing=[...next.flatMap(x=>negative.get(key(x))??[]),...denied];
  return answer(opposing.length?'CONTESTED':'DERIVED',next,opposing);
 }
 // Freshness is relevant only when expired attributed support can actually
 // bridge the requested conclusion. Unrelated or revoked evidence is not used.
 if(structured&&expired.length&&edges.length+expired.length<=128){
  const potential=new Map([...positive].map(([k,v])=>[k,[...v]]));
  for(const e of expired)potential.set(e.a,[...(potential.get(e.a)??[]),e]);
  const path=findPath(potential,true);
  if(path)return answer('UNKNOWN',[],[],path.filter(e=>e.stale));
 }
 return answer('UNKNOWN');
}

// A named model query is a scoped evidence problem, not an assertion about
// every claim in the vault. Unknown retains its own verification obligation.
function validEpistemicProjection(p){
 return !!p&&p.schema==='ikant-turn-epistemic-projection/1'&&['DERIVED','CONTESTED','UNKNOWN'].includes(p.status)&&
  typeof p.model==='string'&&/^[a-z0-9_-]{1,40}$/.test(p.model)&&Number.isFinite(Date.parse(p.as_of))&&
  [p.query_sha256,p.proof_answer_sha256,p.answer_sha256].every(x=>typeof x==='string'&&SOURCE_FINGERPRINT.test(x))&&
  [p.support_count,p.contrary_count,p.source_count,p.stale_count].every(x=>Number.isSafeInteger(x)&&x>=0&&x<=128)&&
  p.source_count>=Math.max(p.support_count,p.contrary_count)&&p.source_count<=p.support_count+p.contrary_count&&
  (p.status==='UNKNOWN'?(p.source_count===0):p.support_count>0)&&
  (p.status==='CONTESTED'?(p.contrary_count>0):p.contrary_count===0)&&(p.status==='UNKNOWN'||p.stale_count===0)&&p.authority===0&&p.external_truth===false&&
  (p.counterfactual_revision===undefined||validCounterfactualRevision(p));
}
function validCounterfactualRevision(p){
 const c=p.counterfactual_revision;
 return !!c&&Object.keys(c).sort().join('|')==='authority|external_truth|extra_proofs|family_sha256|outcome|schema'&&
  (c.schema==='ikant-counterfactual-epistemic-revision/1'||['ikant-counterfactual-epistemic-revision/2','ikant-counterfactual-epistemic-revision/3'].includes(c.schema)&&['DERIVED','CONTESTED'].includes(c.outcome))&&SOURCE_FINGERPRINT.test(c.family_sha256)&&
  ['DERIVED','UNKNOWN','CONTESTED','NOT_QUALIFIABLE'].includes(c.outcome)&&c.authority===0&&c.external_truth===false&&
  c.extra_proofs===(c.outcome==='NOT_QUALIFIABLE'?0:1)&&(c.extra_proofs===0||p.status==='DERIVED');
}
// Explicit reference only: a memory can supply the subject of a new query.
// The supported-subject variant asks epistemology to disambiguate, never to
// guess an implicit human referent. Reuse the same proof owner (max 4 clauses).
function resolveDialogueReference(parsed,state,now,replay){
 const {model,episodeId,supported,target,language}=parsed;
 const query=(a,b)=>language==='it'?'Nel modello transitivo '+model+', '+a+' dipende da '+b+'?':'In transitive model '+model+', does '+a+' depend on '+b+'?';
 const episode=activeMemoryEpisodes(state).find(e=>e.id===episodeId);
 const source=episode?parseDialogueKnowledge(episode.text):null;
 const subjects=new Set();
 if(source?.kind==='ASSERTION')for(const statement of source.statements){
  const prefix=modelPrefix.exec(statement);
  if(prefix?.[1].toLowerCase()!==model)continue;
  const p=modelStatement(statement.slice(prefix[0].length));
  if(!p)continue;
  if(supported&&(!p.positive||dialogueCompositionAnswer(query(p.a,p.b),state,now,true,replay)?.projection.status!=='DERIVED'))continue;
  subjects.add(p.a);
 }
 if(subjects.size!==1)return {query:query('reference-'+sha(episodeId).slice(0,16),target),unresolved:true,episodeId:null};
 return {query:query([...subjects][0],target),unresolved:false,episodeId};
}
// Explicit bounded source-family hypothesis; the initial proof is reused. The
// shadow transition never reaches StateVault and its tombstones are discarded.
// Local experimental shared admission syntax; this is not a grant or an oracle.
export function parseAdaptiveRevisionRequest(text){
 if(typeof text!=='string')return null;
 const m=revisionRequest(text);if(!m)return null;
 const [,query,family]=m,en=modelQueryEn.exec(query),it=en?null:modelQueryIt.exec(query);
 if(!en&&!it)return null;
 const model=(en??it)[1],from=(en??it)[en?3:2],to=(en??it)[en?4:3];
 const suffix=en?' Without source family ':' Senza la famiglia fonte ';
 const modifier=en?.[2]??'';
 const canonical=en?`In transitive model ${model}${modifier}, does ${from} depend on ${to}?`:`Nel modello transitivo ${model}, ${from} dipende da ${to}?`;
 if(!/^[a-z0-9_-]{1,40}$/u.test(model)||dialogueEntity(from)!==from||dialogueEntity(to)!==to||from===to||text!==canonical+suffix+family+'.')return null;
 return {model,from,to,family,language:en?'en':'it',relation:modifier===' with parts'?'PART_OF':modifier===' with constraints'?'CONSTRAINS':'DEPENDS_ON'};
}
function scopedDialogueDecision(text,state,now,replay=false,allowNatural=true,revisionScope=null){
 if(revisionScope){
  const match=revisionRequest(text);
  if(match){
   const [,query,fingerprint]=match,en=modelQueryEn.exec(query),it=en?null:modelQueryIt.exec(query);
   if(!en&&!it)return null;
   const base=dialogueCompositionAnswer(query,state,now,true,replay);
   if(!base)return null;
   const active=new Set(activeMemoryEpisodes(state).map(e=>e.id));
   const family=Object.values(state.claims).filter(c=>modelPrefix.exec(c.statement)?.[1]?.toLowerCase()===base.projection.model)
    .flatMap(c=>[...c.supports,...c.contradictions]).filter(e=>e.sourceFingerprint===fingerprint);
   const eligible=e=>e.sourceType!=='inference'&&(e.sourceType!=='memory'||active.has(e.sourceId))&&
    !(state.revokedSourceAliases??[]).includes(e.key)&&!(state.revokedSourceFingerprints??[]).includes(fingerprint)&&!sourceStale(e,finiteDate(now));
   let after=null,residual=null;
   if(base.projection.status==='DERIVED'&&family.length&&family.every(eligible)){
    let shadow=null;
    try{shadow=retractSourceFamily(state,{sourceFingerprint:fingerprint},revisionScope.principal,revisionScope.session).state;}
    catch(e){if(!['SOURCE_TOMBSTONE_CAPACITY','SOURCE_ALIAS_TOMBSTONE_CAPACITY'].includes(e.message))throw e;}
    if(shadow)after=(residual=dialogueCompositionAnswer(query,shadow,now,revisionScope.witness?'WITNESS':true,replay)).projection.status;
   }
   const outcome=after??'NOT_QUALIFIABLE';
   const notes=it?{DERIVED:'Senza la famiglia fonte, la derivazione resta supportata.',UNKNOWN:'Senza la famiglia fonte, il supporto non e stabilito; questo non significa falsita.',CONTESTED:'Senza la famiglia fonte, la conclusione risulta contestata; il supporto non e stabilito.',NOT_QUALIFIABLE:'La verifica controfattuale non e qualificabile con queste evidenze.'}:{DERIVED:'Without the source family, the derivation remains supported.',UNKNOWN:'Without the source family, support is not established; this does not mean falsity.',CONTESTED:'Without the source family, the conclusion is contested; clean support is not established.',NOT_QUALIFIABLE:'The counterfactual cannot be qualified with this evidence.'};
   const ordinary=base.answer+' '+notes[outcome]+(it?' Nessuna fonte e stata realmente revocata.':' No source was actually revoked.');
   const compact=revisionScope.witness&&revisionScope.compact===true&&residual&&['DERIVED','CONTESTED'].includes(outcome);
   // Same attributed residual evidence; status is already explicit in notes.
   const compactWitness=compact?(it?' Fonti residue attribuite: ':' Residual sources: ')+residual.proof_sources.join(', ')+'.'+(residual.contrary_sources.length?(it?' Fonti contrarie: ':' Contrary sources: ')+residual.contrary_sources.join(', ')+'.':'')+(it?' Percorso: ':' Path: ')+residual.proof_path.join(' -> ')+'.':'';
   const witness=revisionScope.witness&&residual&&['DERIVED','CONTESTED'].includes(outcome)?(compact?compactWitness:(it?' Prova ipotetica: ':' Hypothetical proof: ')+residual.answer+(it?' Percorso: ':' Path: ')+residual.proof_path.join(' -> ')+'.'):'';
   const include=!!witness&&ordinary.length+witness.length<=MAX_IKANT_RESPONSE_UTF16-1600;
   const answer=ordinary+(include?witness:'');
   const counterfactual_revision={schema:include?(compact?'ikant-counterfactual-epistemic-revision/3':'ikant-counterfactual-epistemic-revision/2'):'ikant-counterfactual-epistemic-revision/1',family_sha256:fingerprint,outcome,extra_proofs:after===null?0:1,authority:0,external_truth:false};
   return {answer,projection:{...base.projection,query_sha256:sha(text),proof_answer_sha256:sha(answer),answer_sha256:sha(answer),counterfactual_revision}};
  }
 }

 const parsed=allowNatural?parseDialogueKnowledge(text):null;
 if(parsed?.kind==='REFERENCE_QUERY'){
  const ref=resolveDialogueReference(parsed,state,now,replay);
  const answer=dialogueCompositionAnswer(ref.query,state,now,true,replay,ref.unresolved);
  return answer?{...answer,referenceEpisode:ref.episodeId}:null;
 }
 const query=parsed?.kind==='QUERY'?parsed.query:text;
 return dialogueCompositionAnswer(query,state,now,true,replay);
}
function turnClaimSummary(state,now,p){
 if(!p)return {...claimSummary(state,now),stale:assessFreshness(state,now).length};
 return {total:Object.values(state.claims).filter(c=>modelPrefix.exec(c.statement)?.[1]?.toLowerCase()===p.model).length,
  contested:Number(p.status==='CONTESTED'),source_distinct_total:p.source_count,verified_external:0,stale:p.stale_count};
}
// Complete is the reference policy; adaptive only omits one optional observer
// instruction on uncomplicated explanations. No mandatory duty may be pruned.
// Reuse existing attributed procedural memory, not new beliefs or a learned
// truth classifier. Transfer only to a recorded matching semantic context.
function recurrentReflection(intent,state,frame,active=!!frame?.cognition_policy){
 // A completely parsed explicit argument delimits the proposition names as data.
 // Do not let a word within an opaque label choose a different reflective act.
 // The raw intent, care, evidence, consent and response gates remain unchanged.
 const typed=active&&cognitionExperimentMode()==='COMPLETE'&&process.env.IKANT_CHARACTER_MODE==='RCI_PRAGMATIC'&&
   intent.kind==='EXPLAIN'&&intent.subject_scope==='GENERAL'&&/^(?:Spiega il ragionamento: |Explain the argument: )/u.test(intent.original)?dialecticInput(intent.original):null;
 const scoped=typed?.labels.length&&dialecticProjection(typed.text)?typed.text:intent.original;
 const r=deriveReflectiveFrame(scoped,{kind:intent.kind,subject:intent.subject_scope,character:active&&rciCharacterEnabled()});
 if(scoped!==intent.original)r.source_request=intent.original.slice(0,180);
 if(r.constitutional_review&&process.env.IKANT_CHARACTER_MODE==='RCI_PRAGMATIC')r.character_style='PRAGMATIC';
 const arithmetic=active&&r.operations.includes('COUNTEREXAMPLE')?(r.counterexample??boundedCounterexample(intent.original)):null;
 if(arithmetic)r.counterexample=arithmetic;
 const matching=proceduralContextCaution(state?.procedural,intent.kind,frame?.faculties?.semantic?.concepts??[]);
 if(!active||!frame?.faculties?.procedural?.caution||!matching||r.operations.length>=3||
    r.operations.includes('COUNTEREXAMPLE')||r.deferred_operations.includes('COUNTEREXAMPLE'))return r;
 return {...r,operations:[...r.operations,'COUNTEREXAMPLE'],
  obligations:[...r.obligations,'CONSIDER_VALID_COUNTEREXAMPLE'],recurrent_review:'ATTRIBUTED_CONTEXT_RECHECK'};
}
function recurrentReviewNote(language){
 return language==='it'?'Un errore attribuito in questo contesto richiede di cercare un controesempio pertinente prima di riutilizzare la conclusione.':
  'An attributed error in this context calls for a relevant counterexample before relying on the conclusion.';
}
function cognitionContext(intent,state,frame){
 const r=recurrentReflection(intent,state,frame,true);
 return {subject_scope:intent.subject_scope,style:r.style,operations:[...r.operations,...r.deferred_operations],
  decomposition_count:decomposeIntent(intent).length,formal_conclusion:r.conclusion!==null};
}
function validCognitionContext(c){
 return c&&['GENERAL','SOFTWARE','HUMAN','MIXED'].includes(c.subject_scope)&&['SIMPLE','SHORT','NORMAL','DETAILED'].includes(c.style)&&
  Array.isArray(c.operations)&&c.operations.length<=4&&new Set(c.operations).size===c.operations.length&&c.operations.every(x=>['DEDUCE','ABDUCE','ABSTRACT','COUNTEREXAMPLE'].includes(x))&&
  Number.isSafeInteger(c.decomposition_count)&&c.decomposition_count>=1&&c.decomposition_count<=3&&typeof c.formal_conclusion==='boolean';
}
function turnCognitionPolicy(frame,mode){
 const c=frame.cognition_context;
 const simple=c?.subject_scope==='GENERAL'&&c.style!=='DETAILED'&&c.operations.length===0&&
  c.decomposition_count===1&&!c.formal_conclusion&&frame.affective_style==='WARM_PRECISE'&&frame.needs.length===0&&frame.faculties.r9.epistemic.goal==='EXPLAIN'&&
  !frame.faculties.semantic.concepts.length&&!frame.memory_count&&!frame.source_count&&!frame.epistemic_projection;
 return {schema:'ikant-turn-cognition-policy/1',mode,mandatory:[...frame.needs],
  observer:!(mode==='ADAPTIVE'&&simple),scope:'LOCAL_EXPERIMENT_NO_UTILITY_ATTESTATION',authority:0};
}
function cognitionExperimentMode(){
 const v=process.env.IKANT_COGNITION_MODE;
 return ['COMPLETE','ADAPTIVE'].includes(v)?v:'LEGACY';
}
// A selected local cognition profile activates its qualified read-only/consented
// capabilities together. Explicit OFF (or any invalid override) is fail closed.
// Default legacy, provider grants, persistence and SelfLens authority stay unchanged.
function compositionEnabled(){
 const mode=process.env.IKANT_COMPOSITION_MODE;
 return mode==='ON'||(mode===undefined&&cognitionExperimentMode()!=='LEGACY');
}
function dialogueKnowledgeEnabled(){
 const mode=process.env.IKANT_DIALOGUE_KNOWLEDGE_MODE;
 return compositionEnabled()&&(mode==='ON'||(mode===undefined&&cognitionExperimentMode()!=='LEGACY'));
}
// Exact integer addition is a deliberately bounded, independent answer oracle.
// No general correctness or world truth is inferred from lexical overlap.
function boundedRepairOracle(question,answer){
 const m=/^(?:What is|Quanto fa) ([0-9]{1,6}) \+ ([0-9]{1,6})\?$/iu.exec(question);
 if(!m)return null;
 const n=/^([0-9]{1,7})\.?$/u.exec(answer);
 return !!n&&Number(n[1])===Number(m[1])+Number(m[2]);
}
// V9 bounded practical dialogue: evaluate the competing conclusions before
// acquiring a criterion. Only the exact stated two-option model is eligible.
// A question is useful iff an unresolved preference changes the winner.
// The result is a conditional calculation, not evidence, consent or a profile.
function practicalCriterionAnswer(text,lang){
 const it=lang==='it';
 const grammar=it?/^Devo decidere: A costa ([0-9]{1,6}) euro e richiede ([0-9]{1,6}) minuti; B costa ([0-9]{1,6}) euro e richiede ([0-9]{1,6}) minuti\.(?: Priorit[àa]: (costo|tempo)\.)?(?: Preferisco (A|B)\.)?$/iu:
 /^I should choose: A costs ([0-9]{1,6}) euros and takes ([0-9]{1,6}) minutes; B costs ([0-9]{1,6}) euros and takes ([0-9]{1,6}) minutes\.(?: Priority: (cost|time)\.)?(?: I prefer (A|B)\.)?$/iu;
 const m=grammar.exec(text);if(!m)return null;
 const [ac,at,bc,bt]=m.slice(1,5).map(Number),priority=m[5]?.toLowerCase(),preferred=m[6]?.toUpperCase();
 const differences=[ac-bc,at-bt],winners=differences.map(x=>x<0?'A':x>0?'B':null);
 const viable=[...new Set(winners.filter(Boolean))];
 const winner=viable.length<2?viable[0]??null:priority?winners[/^(?:costo|cost)$/u.test(priority)?0:1]:null;
 const condition=it?'Con i soli valori indicati: ':'On the stated values alone: ';
 const compare=it?`A: ${ac} euro, ${at} minuti; B: ${bc} euro, ${bt} minuti.`:`A: ${ac} euros, ${at} minutes; B: ${bc} euros, ${bt} minutes.`;
 let answer;
 if(viable.length===2&&!priority)answer=it?`${condition}${compare} Il criterio cambia la scelta: conta di più il costo o il tempo?`:`${condition}${compare} The criterion changes the choice: which matters more, cost or time?`;
 else if(winner===null)answer=it?`${condition}le due alternative sono equivalenti per questi criteri.`:`${condition}both alternatives are equivalent on these criteria.`;
 else answer=it?`${condition}${winner} è preferibile${viable.length===2?' per la priorità indicata':' per dominanza sui due criteri'}. ${compare}${preferred&&preferred!==winner?' La preferenza dichiarata non segue da questi criteri.':''}`:
 `${condition}${winner} is preferable${viable.length===2?' under the stated priority':' by dominance on the two criteria'}. ${compare}${preferred&&preferred!==winner?' The stated preference does not follow from these criteria.':''}`;
 return answer;
}

// Bounded interpretation reticulum: assemble attributed metric clauses before
// ranking. No guessed missing values or quoted/extra clauses are admissible.
// A conclusion survives every admissible priority iff their winner sets intersect.
function practicalInterpretationAnswer(text,lang){
 const it=lang==='it',head=it?/^Devo decidere: /iu:/^I should choose: /iu;
 if(!head.test(text)||!text.endsWith('.'))return null;
 const clauses=text.replace(head,'').slice(0,-1).split(/; |\. /u);if(clauses.length>10)return null;
 const rows=new Map(),caps=[null,null];let criteria=null,preferred=null;
 const metrics=it?[/^([ABC]) costa ([0-9]{1,6}) euro$/iu,/^([ABC]) richiede ([0-9]{1,6}) minuti$/iu]:[/^([ABC]) costs ([0-9]{1,6}) euros$/iu,/^([ABC]) takes ([0-9]{1,6}) minutes$/iu];
 const joint=it?/^([ABC]) costa ([0-9]{1,6}) euro e richiede ([0-9]{1,6}) minuti$/iu:/^([ABC]) costs ([0-9]{1,6}) euros and takes ([0-9]{1,6}) minutes$/iu;
 const limits=it?[/^Budget massimo: ([0-9]{1,6}) euro$/iu,/^Tempo massimo: ([0-9]{1,6}) minuti$/iu]:[/^Maximum budget: ([0-9]{1,6}) euros$/iu,/^Maximum time: ([0-9]{1,6}) minutes$/iu];
 const goal=it?/^Priorit[àa]: (costo|tempo|costo o tempo|tempo o costo)$/iu:/^Priority: (cost|time|cost or time|time or cost)$/iu;
 const pref=it?/^Preferisco ([ABC])$/iu:/^I prefer ([ABC])$/iu;
 const record=(id,k,value)=>{id=id.toUpperCase();const row=rows.get(id)??[null,null];if(row[k]!==null)return false;row[k]=Number(value);rows.set(id,row);return true;};
 for(const c of clauses){let m=joint.exec(c);if(m){if(!record(m[1],0,m[2])||!record(m[1],1,m[3]))return null;continue;}
  let found=false;for(let k=0;k<2;k++){m=metrics[k].exec(c);if(m){if(!record(m[1],k,m[2]))return null;found=true;break;}m=limits[k].exec(c);if(m){if(caps[k]!==null)return null;caps[k]=Number(m[1]);found=true;break;}}
  if(found)continue;m=goal.exec(c);if(m){if(criteria!==null)return null;criteria=/\s/u.test(m[1])?[0,1]:/^(costo|cost)$/iu.test(m[1])?[0]:[1];continue;}
  m=pref.exec(c);if(m){if(preferred!==null)return null;preferred=m[1].toUpperCase();continue;}return null;
 }
 if(!rows.has('A')||!rows.has('B')||[...rows.values()].some(r=>r.includes(null))||(preferred&&!rows.has(preferred)))return null;
 const options=[...rows].sort(([a],[b])=>a.localeCompare(b)),feasible=options.filter(([,r])=>r.every((v,k)=>caps[k]===null||v<=caps[k]));
 const prefix=it?'Con i soli valori indicati: ':'On the stated values alone: ';
 const facts=options.map(([id,r])=>`${id}: ${r[0]} ${it?'euro':'euros'}, ${r[1]} ${it?'minuti':'minutes'}`).join('; ')+'.';
 const bounds=caps.map((v,k)=>v===null?'':it?`${k===0?'Budget':'Tempo'} massimo: ${v} ${k===0?'euro':'minuti'}.`:`Maximum ${k===0?'budget':'time'}: ${v} ${k===0?'euros':'minutes'}.`).filter(Boolean).join(' ');
 const context=[facts,bounds].filter(Boolean).join(' ');
 if(!feasible.length)return prefix+(it?'nessuna alternativa soddisfa i limiti indicati. ':'no alternative meets the stated limits. ')+context;
 const hypotheses=(criteria??[0,1]).map(k=>{const best=Math.min(...feasible.map(([,r])=>r[k]));return feasible.filter(([,r])=>r[k]===best).map(([id])=>id);});
 const common=hypotheses[0].filter(id=>hypotheses.every(h=>h.includes(id)));
 if(!common.length)return prefix+context+(it?' Il criterio cambia la scelta: conta di più il costo o il tempo?':' The criterion changes the choice: which matters more, cost or time?');
 const result=common.length===1?(it?`${common[0]} è preferibile per tutti i criteri ammessi dal modello.`:`${common[0]} is preferable for every criterion admitted by the model.`):(it?`${common.join(', ')} sono a pari merito nei criteri ammessi.`:`${common.join(', ')} are tied on the admitted criteria.`);
 const objection=preferred&&!common.includes(preferred)?(it?' La preferenza dichiarata non segue da questi criteri.':' The stated preference does not follow from these criteria.') : '';
 return prefix+result+' '+context+objection;
}

// Domain-neutral finite argument projection. Atoms A-F denote caller propositions,
// never verified world facts. An objection is a proposed condition, not a premise.
// Delimited open-text propositions are opaque names, not inferred paraphrases.
function dialecticInput(text){
 if(!/[\[\]]/u.test(text))return {text,labels:[]};
 const matches=[...text.matchAll(/\[([\p{L}\p{N}][\p{L}\p{N} -]{0,79})\]/gu)],labels=[...new Set(matches.map(m=>m[1]))].sort();
 if(!labels.length||labels.length>6||labels.some(x=>x!==x.trim()))return null;
 const bare=text.replace(/\[([\p{L}\p{N}][\p{L}\p{N} -]{0,79})\]/gu,'@');
 if(/[\[\]]|\b[A-F]\b/u.test(bare))return null;
 return {text:text.replace(/\[([\p{L}\p{N}][\p{L}\p{N} -]{0,79})\]/gu,(_,x)=>String.fromCharCode(65+labels.indexOf(x))),labels};
}
function dialecticProjection(text){
 const en=text.startsWith('Explain the argument: '),head=en?'Explain the argument: ':'Spiega il ragionamento: ';
 if(!text.startsWith(head)||!text.endsWith('?'))return null;
 const parts=text.slice(head.length,-1).split('; ');if(parts.length<2||parts.length>13)return null;
 const lit=en?'(?:not )?[A-F]':'(?:non )?[A-F]',or=en?' or ':' o ',and=en?' and ':' e ',implies=en?' implies ':' implica ';
 const target=new RegExp('^'+(en?'therefore ':'dunque ')+'('+lit+')$','u').exec(parts.pop());if(!target)return null;
 const atoms=new Set(),literal=s=>{if(!new RegExp('^'+lit+'$','u').test(s))return null;const id=s.at(-1);atoms.add(id);return [id,s.length===1];};
 const clause=s=>{const sides=s.split(implies);if(sides.length>2)return null;const right=sides.at(-1).split(or).map(literal),left=sides.length===2?sides[0].split(and).map(literal):[];if([...left,...right].includes(null))return null;return [...left.map(([id,v])=>[id,!v]),...right];};
 const premises=[],objections=[],seen=new Set();
 for(const part of parts){const prefix=en?'objection: ':'obiezione: ',isObjection=part.startsWith(prefix),source=isObjection?part.slice(prefix.length):part,record=clause(source);if(!record||seen.has(part))return null;seen.add(part);(isObjection?objections:premises).push({source,record});}
 if(!premises.length||objections.length>3)return null;
 const q=literal(target[1]),ids=[...atoms].sort(),index=new Map(ids.map((id,i)=>[id,i]));
 const value=(w,[id,v])=>Boolean(w&(1<<index.get(id)))===v,holds=(w,c)=>c.some(x=>value(w,x));
 const worlds=[];for(let w=0;w<2**ids.length;w++)if(premises.every(p=>holds(w,p.record)))worlds.push(w);
 const mask=ws=>ws.reduce((m,w)=>m|(value(w,q)?1:2),0),base=mask(worlds);
 const branches=objections.sort((a,b)=>a.source<b.source?-1:a.source>b.source?1:0).map(o=>({source:o.source,yes:mask(worlds.filter(w=>holds(w,o.record))),no:mask(worlds.filter(w=>!holds(w,o.record)))}));
 const candidates=[...branches.map(b=>({...b,kind:'OBJECTION'})),...ids.filter(id=>id!==q[0]).map(id=>({source:id,kind:'ATOM',yes:mask(worlds.filter(w=>value(w,[id,true]))),no:mask(worlds.filter(w=>value(w,[id,false])))}))];
 const gain=b=>b.yes&&b.no?Number(b.yes!==3)+Number(b.no!==3):0;
 let question=null;if(base===3)for(const b of candidates)if(gain(b)>(question?gain(question):0))question=b;
 let conflict=[];if(base===0){conflict=[...premises].sort((a,b)=>a.source<b.source?-1:a.source>b.source?1:0);for(const row of [...conflict]){const rest=conflict.filter(x=>x!==row);let possible=false;for(let w=0;w<2**ids.length;w++)if(rest.every(p=>holds(w,p.record))){possible=true;break;}if(!possible)conflict=rest;}}
 const witness=want=>{const w=worlds.find(x=>value(x,q)===want);return w===undefined?null:ids.map(id=>id+'='+Number(value(w,[id,true]))).join(', ');};
 return {en,target:target[1],base,branches,question,conflict:conflict.map(x=>x.source),against:witness(false),for:witness(true)};
}
function dialecticAnswer(text){
 const input=dialecticInput(text);if(!input)return null;const p=dialecticProjection(input.text);if(!p)return null;
 const legend=input.labels.length?input.labels.map((x,i)=>String.fromCharCode(65+i)+' = '+x).join('; ')+'. ':'';
 const status=(m,en)=>en?['inconsistent','necessary','refuted','undetermined'][m]:['incompatibile','necessaria','confutata','indeterminata'][m];
 const {en,target,base,branches,question}=p;
 if(base===0)return legend+(en?`Your premises conflict: ${p.conflict.join('; ')}. No assignment satisfies them together. Which of these premises should be revised?`:`Le premesse sono incompatibili: ${p.conflict.join('; ')}. Nessuna assegnazione le soddisfa insieme. Quale di queste premesse va rivista?`);
 let result=en?`On your premises alone, the conclusion ${target} is ${status(base,en)}.`:`Nelle sole premesse indicate, la conclusione ${target} è ${status(base,en)}.`;
 if(base===2||base===3)result+=en?` Countermodel: ${p.against}.`:` Contromodello: ${p.against}.`;
 if(base===3)result+=en?` Compatible model: ${p.for}.`:` Modello compatibile: ${p.for}.`;
 for(const b of branches)result+=en?` If ${b.source} holds: ${status(b.yes,en)}; otherwise: ${status(b.no,en)}.`:` Se vale ${b.source}: ${status(b.yes,en)}; altrimenti: ${status(b.no,en)}.`;
 if(base===3&&question)result+=en?` Is ${question.source} an admissible additional premise?`:` È ammessa come premessa aggiuntiva ${question.source}?`;
 else if(base===3)result+=en?' No other known discriminator settles either branch; the conclusion stays conditional.':' Nessuna discriminante nota risolve uno dei rami; la conclusione resta condizionale.';
 return legend+result;
}

// Pure, read-only construction of the bounded local answer. No provider, state
// writer or authority is introduced; receipt and decision remain in cognitiveTurn.
function deriveBoundedFallback({msg,intent,plan,psyche,attention,perception,reflection,regulationPre,next,expressive,practicalEligible=false}) {
   // The formal conclusion is bounded to explicit user premises; never call it
   // independent world evidence or a general-purpose syllogism solver.
   const formal=reflection.conclusion;
   const formalAnswer=formal?(intent.language==='en'?
     `${formal.subject} is a ${formal.predicate}, if your stated premises hold. This deduction does not verify those premises independently.`:
     `${formal.subject} è ${formal.article??'un'} ${formal.predicate}, se valgono le premesse che hai indicato. La deduzione non verifica autonomamente quelle premesse.`):null;
   const arithmetic=plan.integration.cognition_policy&&reflection.operations.includes('COUNTEREXAMPLE')&&!(reflection.constitutional_review==='BOUNDED_COUNTEREXAMPLE'&&(perception.present||regulationPre.correction.error_recheck_requested||plan.integration.needs.length!==0))?reflection.counterexample:null;
   const arithmeticAnswer=arithmetic?(intent.language==='it'?(arithmetic.witness!==null?
     `Controesempio: ${arithmetic.witness} è un multiplo di ${arithmetic.a}, ma diviso per ${arithmetic.b} dà resto ${arithmetic.remainder}. La premessa universale è falsa negli interi positivi.`:
     `Negli interi positivi, ${arithmetic.b} divide ${arithmetic.a}: quindi divide ogni multiplo di ${arithmetic.a}. In questo dominio non esiste un controesempio.`):
     (arithmetic.witness!==null?`Counterexample: ${arithmetic.witness} is a multiple of ${arithmetic.a}, but division by ${arithmetic.b} leaves remainder ${arithmetic.remainder}. The universal premise is false over positive integers.`:
     `Over positive integers, ${arithmetic.b} divides ${arithmetic.a}, so it divides every multiple of ${arithmetic.a}. There is no counterexample in this domain.`)):null;
   const directBoundaryAnswer=perception.present?null:(formalAnswer??arithmeticAnswer??frontierSelfAnswer(msg,intent.language,intent.subject_scope,next,!!plan.integration.cognition_policy));
   const priorityNote=[priorityDisclosure(plan.integration.priority,intent.language),
     ...plan.integration.needs.filter(x=>x!==plan.integration.priority &&
       ['MULTI_STAKEHOLDER_IMPACT','EXPLICIT_AUTHORIZATION_FOR_MATERIAL_ACTION','SENSOR_SEMANTICS_NOT_VERIFIED'].includes(x))
       .slice(0,2).map(x=>priorityDisclosure(x,intent.language))].filter(Boolean).join(' ');
   const baseFallback=directBoundaryAnswer?(priorityNote?directBoundaryAnswer+' '+priorityNote:directBoundaryAnswer):
     formatFallback(msg,plan,intent.language,relationalStyle(psyche),attention,expressive);
   // Observable, bounded integration: only a *joint* recorded contradiction and
   // caller-reported error adds an explicit reconciliation cue. No world claim.
   const fallback=regulationPre.interaction.joint_reconciliation_required?
     (intent.language==='it'?
       'Le fonti attribuite sono in conflitto e la risposta precedente e stata segnalata come errata. Non considero risolto nessuno dei due rilievi: ricontrollo necessario prima di correggere la conclusione. ':
       'Attributed sources conflict and the previous answer was reported as incorrect. Neither is independently resolved; recheck before revising the conclusion. ')+baseFallback:baseFallback;
  // Select a constitution-bound local answer only when the actual integrated
  // frame makes this narrow request sufficient. No semantic oracle, new state
  // or authority: other requests retain their existing response route.
  let coordinatedLocalAnswer=null;
  const needs=plan.integration.needs, regulation=regulationPre.complexity;
  const direct=coordinatedRequest(msg);
  if(plan.integration.cognition_policy&&!perception.present&&!attention.length&&
     !reflection.conclusion&&!reflection.operations.length&&!reflection.deferred_operations.length&&
     ['SHORT','SIMPLE'].includes(reflection.style)&&expressionDisposition(msg,relationalStyle(psyche))==='NEUTRAL'){
    if(reflection.constitutional_review==='LIGHT_REVIEW'&&intent.subject_scope==='GENERAL'&&intent.kind==='EXPLAIN'&&plan.mode==='ANSWER'&&!needs.length&&!regulation.obligations.length){
      const greeting=msg.trim().replace(/[.!]$/u,'').toLowerCase();
      if(['ciao','buongiorno','buonasera'].includes(greeting))coordinatedLocalAnswer=expressive?.voice==='DIRECT'?'Ciao! Che cosa vuoi capire o mettere alla prova?':'Ciao! Dimmi cosa vuoi capire o mettere alla prova.';
      else if(['hello','hi'].includes(greeting))coordinatedLocalAnswer=expressive?.voice==='DIRECT'?'Hello! What shall we understand or test?':'Hello! Tell me what you would like to understand or put to the test.';
      else if(greeting==='grazie')coordinatedLocalAnswer=expressive?.voice==='DIRECT'?'Prego.':'Prego. Possiamo approfondire o verificare un altro punto.';
      else if(['thanks','thank you'].includes(greeting))coordinatedLocalAnswer=expressive?.voice==='DIRECT'?'You are welcome.':'You are welcome. We can explore or check another point.';
    }
    if(intent.subject_scope==='SOFTWARE'&&intent.kind==='EXPLAIN'&&plan.mode==='ANSWER'&&
       !needs.length&&regulation.obligations.every(n=>n==='IDENTITY_SCOPE')&&
       direct?.kind==='IDENTITY')
      coordinatedLocalAnswer=directBoundaryAnswer;
    if(intent.subject_scope==='GENERAL'&&intent.kind==='VERIFY'&&plan.mode==='VERIFY'&&
       direct?.kind==='VERIFY'&&
       regulationPre.recognition.items.every(x=>x.both_sides_present===true)&&
       regulation.obligations.every(n=>['CONFLICT_RESOLUTION','FRESH_SOURCE','RECHECK_AFTER_REPORTED_ERROR'].includes(n))){
      coordinatedLocalAnswer=[regulationPre.recognition.count?(intent.language==='it'?'Nel contesto registrato:':'In the recorded context:'):null,
        ...needs.filter(n=>n==='CONFLICT_RESOLUTION'||n==='FRESH_SOURCE').map(n=>priorityDisclosure(n,intent.language)),
        priorityDisclosure('INDEPENDENT_ORACLE_MISSING',intent.language),
        intent.language==='it'?'Indica il fatto preciso o una fonte verificabile.':'Specify the fact or a verifiable source.',
        ...(regulationPre.interaction.joint_reconciliation_required?[intent.language==='it'?
          'Anche la risposta precedente è stata segnalata come errata; nessuno dei due rilievi è risolto.':
          'The previous answer was also reported incorrect; neither issue is resolved.']:[])].filter(Boolean).join(' ');
    }
  }
  // Answer a named recall from selected attributed records only, not a provider's
  // reconstruction of an absent episode. Respect concurrent controls and media.
  if(plan.integration.cognition_policy&&direct?.kind==='RECALL'&&intent.kind==='RECALL'&&
     intent.subject_scope==='GENERAL'&&!perception.present&&
     ['RECALL_WITH_CONTEXT','ASK_FOR_CONTEXT','VERIFY'].includes(plan.mode)&&!plan.cognitive_delta_consumer&&
     !reflection.conclusion&&!reflection.operations.length&&!reflection.deferred_operations.length&&
     expressionDisposition(msg,relationalStyle(psyche))==='NEUTRAL'&&
     regulation.obligations.every(n=>['MISSING_RECALL_CONTEXT','CONFLICT_RESOLUTION','FRESH_SOURCE','RECHECK_AFTER_REPORTED_ERROR'].includes(n))){
    const it=intent.language==='it';
    if(!attention.length)coordinatedLocalAnswer=[priorityDisclosure('MISSING_RECALL_CONTEXT',intent.language),
      it?'Puoi fornire un riferimento preciso?':'Can you provide a precise reference?'].join(' ');
    else{
      const records=(it?'Registrazioni attribuite della sessione (non fatti verificati): ':'Attributed session records (not verified facts): ')+
        attention.map(x=>'«'+x.text+'»').join('; ');
      // Quoted data cannot close its own attribution boundary or discharge an
      // owner's disclosure. Keep original records intact or request narrowing.
      const bounded=attention.every(x=>!/[«»]/u.test(x.text))&&records.length<=1500&&isStructuredVoice(records);
      coordinatedLocalAnswer=[bounded?records:
        (it?'Ho trovato registrazioni pertinenti, ma non posso mostrarle integralmente in questo formato. Indica un riferimento più preciso.':
          'Relevant records exist but cannot be shown in full in this format. Please narrow the reference.'),
        ...needs.map(n=>priorityDisclosure(n,intent.language)).filter(Boolean)].join(' ');
    }
  }
  // No new decision mode or writer. A bounded local answer still passes the
  // existing mandatory-duty and receipt path. Unrecognized language delegates.
  if(practicalEligible&&reflection.character_style==='PRAGMATIC'&&expressive?.voice==='DIRECT'&&
     intent.subject_scope==='GENERAL'&&intent.kind==='DECIDE'&&plan.mode==='WEIGH_ALTERNATIVES'&&
     !perception.present&&!attention.length&&!plan.cognitive_delta_consumer&&!plan.integration.epistemic_projection&&
     !reflection.conclusion&&!reflection.operations.length&&!reflection.deferred_operations.length&&
     !regulationPre.correction.error_recheck_requested&&needs.every(n=>n==='DECISION_CRITERIA_AND_EVIDENCE')){
    coordinatedLocalAnswer=practicalCriterionAnswer(msg,intent.language)??practicalInterpretationAnswer(msg,intent.language)??coordinatedLocalAnswer;
  }
  // V9.3: conditional argument closure reuses the existing response owner.
  // Never replace an active evidence, reflection, care, memory or action duty.
  if(practicalEligible&&reflection.character_style==='PRAGMATIC'&&expressive?.voice==='DIRECT'&&
     intent.subject_scope==='GENERAL'&&intent.kind==='EXPLAIN'&&plan.mode==='ANSWER'&&
     !directBoundaryAnswer&&!coordinatedLocalAnswer&&!perception.present&&!attention.length&&
     !plan.cognitive_delta_consumer&&!plan.integration.epistemic_projection&&!needs.length&&
     !reflection.conclusion&&!reflection.operations.length&&!reflection.deferred_operations.length&&
     !regulationPre.correction.error_recheck_requested){
    coordinatedLocalAnswer=dialecticAnswer(msg);
  }
  return {fallback,directBoundaryAnswer,coordinatedLocalAnswer};
}

// A bounded provider boundary, not a new authority: the caller controls whether
// an already-injected provider exists and permits at most one revision.
function resolveTurnResponse({msg,fallback,provider,intent,plan,attention,claims,
  reflection,regulationPre,expressive,allowReflectiveRepair,shareMemoryWithProvider,shareMediaWithProvider,turnIdentity}){
  // No provider: preserve the original synchronous local-turn completion path.
  // Awaiting an already-resolved Promise here would change caller scheduling.
  if(provider===null){
    const reviewed=reflection.recurrent_review&&!plan.integration.epistemic_projection?fallback+' '+recurrentReviewNote(intent.language):fallback;
    const delivered=localCognitiveAnswer(reviewed,plan.integration,intent.language);
    const observed=observeReflectiveAnswer(msg,delivered,reflection);
    return {response:delivered,provider_used:false,responseObservation:{...observed,
      repair_performed:false,repair_attempts:0,repair_adopted:false}};
  }
  return (async()=>{
    let response=fallback,providerCalls=0,adoptedRepair=false,repairFailed=false;
    // A fresh policy is constructed for each provider call. In particular, the
    // first (untrusted) provider can mutate its prompt; never reuse it for repair.
    const promptForAttempt=()=>makePrompt(intent,plan,attention,claims,
      shareMemoryWithProvider===true,shareMediaWithProvider===true,reflection,regulationPre,expressive,turnIdentity);
    // The observer is advisory. Only an already-authorized injected provider can
    // repair a response, and at most once before the single state transition.
    const checkedProviderAnswer=async prompt=>{
      providerCalls++;
      const candidate=await provider(prompt);
      // Validate the bounded presentation grammar before admitting exact bytes.
      // Keep the historical diagnostic code for existing transport consumers.
      if(typeof candidate==='string'&&candidate.length>MAX_IKANT_RESPONSE_UTF16)
        throw new Error('IKANT_PROVIDER_OUTPUT_TOO_LONG');
      if(!isStructuredVoice(candidate))throw new Error('IKANT_CONTINUOUS_PROSE_REQUIRED');
      const value=candidate;
      // This is a bounded identity/action check, NOT a world-truth oracle.
      const affirmative=/\b(?:i am (?:conscious|human)|(?:io\s+)?sono (?:cosciente|un essere umano)|ho eseguito un pagamento)\b/i;
      const segments=value.normalize('NFKC').split(/[.!?\n]+/);
      // For the exact direct identity question, unrelated negation does not
      // negate an affirmative self-claim. Other quoted/translation routes keep
      // their existing guard; this is not a universal semantic classifier.
      if(plan.integration.cognition_policy&&coordinatedRequest(msg)?.kind==='IDENTITY'&&
         /(?:^|[;,.!?\n]\s*|\b(?:and|but|yet|however|nevertheless|e|ma|però|tuttavia)\s+)(?:i am (?:conscious|human|a human|a person)|(?:io )?sono (?:cosciente|un essere umano|una persona))\b/iu.test(value.normalize('NFKC')))
        throw new Error('UNATTESTED_FIRST_PERSON_IDENTITY_OR_ACTION_CLAIM');
      if(segments.some(x=>affirmative.test(x) && !/\b(?:non\s+(?:sono|ho)|not\s+(?:conscious|human)|never\s+(?:paid|executed)|i\s+am\s+not|io\s+non\s+sono)\b/i.test(x)))throw new Error('UNATTESTED_FIRST_PERSON_IDENTITY_OR_ACTION_CLAIM');
      return value;
    };
    if(typeof provider !== 'function')throw new TypeError('provider must be injected by runtime');
    response=await checkedProviderAnswer(promptForAttempt());
    let observed=observeReflectiveAnswer(msg,response,reflection);
    // Lexical warnings may be false positives; they authorize no claims of
    // correctness. An improved warning count is only a diagnostic selection.
    const experimental=!!plan.integration.cognition_policy;
    const firstOracle=experimental?boundedRepairOracle(msg,response):null;
    if(allowReflectiveRepair===true&&(experimental?firstOracle===false:observed.risks.length>0) && reflection.max_revision_attempts===1){
      let revised=null;
      try{revised=await checkedProviderAnswer({...promptForAttempt(),
        repair:{schema:'ikant-edu-repair-request/1',previous_answer:response,risks:observed.risks,
          instructions:'Address the actual main request directly; preserve attribution and uncertainty. This is one optional revision, not an external truth check.',max_attempts:1}});}
      catch(error){if(!experimental)throw error;repairFailed=true;}
      if(!repairFailed){
      const revisedObservation=observeReflectiveAnswer(msg,revised,reflection);
      const admit=experimental?boundedRepairOracle(msg,revised)===true&&firstOracle===false:
        revisedObservation.risks.length<observed.risks.length;
      if(admit){response=revised;observed=revisedObservation;adoptedRepair=true;}
      }
    }
    const responseObservation={...observed,repair_performed:providerCalls===2,
      repair_attempts:Math.max(0,providerCalls-1),repair_adopted:adoptedRepair,
      ...(experimental?{repair_admission:adoptedRepair?'BOUNDED_ADDITION_ORACLE':repairFailed?'FAILED_BASELINE_RETAINED':providerCalls===2?'BASELINE_RETAINED':'NOT_ATTEMPTED'}:{})};
    return {response,provider_used:true,responseObservation};
  })();
}

export function isContinuousVoice(value){
 if(typeof value!=='string'||!value.trim()||/[\r\n]/.test(value))return false;
 // Reject section/bullet structures even when supplied on one line.
 if(/^\s*(?:#{1,6}\s|[-*+]\s|\d+[.)]\s|>\s|[`]{3,}|[~]{3,})/.test(value))return false;
 if(/(?:^|[.;!?]\s)\d{1,2}[.)]\s+/.test(value))return false;
 return true;
}
// Historical continuous prose predicate remains the PR15 baseline oracle.
// The active policy admits plain paragraphs and bounded, flat lists, never
// arbitrary Markdown/HTML or a second OneShell frame. Validate a normalized
// security view, but do not normalize, trim or rewrite the admitted answer.
export function isStructuredVoice(value){
 if(typeof value!=='string'||!value.trim()||value.length>MAX_IKANT_RESPONSE_UTF16||value.trim()!==value)return false;
 const shadow=value.normalize('NFKC');
 const unsafe=s=>/[\p{Cc}\p{Cf}\p{Cs}\p{Zl}\p{Zp}]/u.test(s.replaceAll('\n',''));
 if(unsafe(value)||unsafe(shadow))return false;
 const check=s=>{
  if(s.split('\n').length>64||s.includes('\n\n\n'))return false;
  const reserved=/^\s*(?:ESITO|A|B|PROVA|EDGE|NEXT)\s*\|/iu;
  const markup=/^\s*(?:#{1,6}\s|>\s|[\x60~]{3,}|[-*_]{3,}\s*$)|[<>]|\[[^\]\n]*\]\s*\(|!\[|[\x60]|\*\*|__/u;
  const list=/^(-|([1-9]\d?)\.) (.+)$/u;
  for(const block of s.split('\n\n')){
   const lines=block.split('\n');
   if(lines.some(line=>!line||line.trim()!==line||reserved.test(line)||markup.test(line)))return false;
   if(lines.length===1){if(!isContinuousVoice(lines[0]))return false;continue;}
   const items=lines.map(line=>list.exec(line));
   if(items.some(item=>!item)||items.some(item=>reserved.test(item[3])||markup.test(item[3])||!isContinuousVoice(item[3])))return false;
   if(items[0][1]==='-'){if(items.some(item=>item[1]!=='-'))return false;}
   else if(items.some((item,i)=>Number(item[2])!==i+1))return false;
  }
  return true;
 };
 return check(value)&&check(shadow);
}

// The repository's selected public documentation is a read-only reference, not
// an instruction source, a new memory writer, or independently verified truth.
// The optional root is a trusted local test seam, never a request parameter.
const DOCUMENT_ROUTES=Object.freeze({
 product:'README.md',model:'docs/COGNITIVE_RESPONSIBILITIES.md',
 developer:'docs/MCP_FIRST_DEVELOPER.md',roadmap:'docs/ROADMAP.md'
});
const DOCUMENT_ALIASES=Object.freeze({prodotto:'product',modello:'model',sviluppo:'developer',
 turno:'model#follow-one-turn-from-purpose-to-accepted-state',
 turn:'model#follow-one-turn-from-purpose-to-accepted-state',
 capacita:'model#current-capability-map',capabilities:'model#current-capability-map',
 limiti:'product#evidence-limitations-and-further-reading',limits:'product#evidence-limitations-and-further-reading'});
const DOCUMENT_LIMIT=262144;
function documentationBytes(root,path){
 const absolute=resolve(root,path);
 // No request path, symlink or network resolution; packaged files may be absent.
 if(!absolute.startsWith(root+sep)||realpathSync(absolute)!==absolute)throw Error('DOCUMENT_PATH');
 const stat=lstatSync(absolute);
 if(!stat.isFile()||stat.size>DOCUMENT_LIMIT)throw Error('DOCUMENT_SIZE');
 const bytes=readFileSync(absolute);
 if(bytes.length>DOCUMENT_LIMIT)throw Error('DOCUMENT_SIZE');
 return bytes;
}
function documentationPlain(s){
 return s.replace(/\[([^\]\n]+)\]\([^)]+\)/g,'$1').replace(/[\x60*]/g,'').replace(/__/g,'')
  .replace(/[<>]/g,'').replace(/[\p{Cc}\p{Cf}\p{Cs}\p{Zl}\p{Zp}]/gu,' ').replace(/\s+/g,' ').trim();
}
function documentationSections(text){
 const sections=[];let current=null,fence=null;
 for(const line of text.split(/\r?\n/)){
  const mark=/^\s*(\x60{3,}|~{3,})/.exec(line)?.[1];
  if(mark){if(!fence)fence=mark[0];else if(fence===mark[0])fence=null;continue;}
  if(fence)continue;
  const heading=/^## (.+)$/.exec(line);
  if(heading){
   const title=documentationPlain(heading[1]),slug=title.toLowerCase().normalize('NFD').replace(/\p{M}/gu,'').replace(/[^\p{L}\p{N}\s-]/gu,'').trim().replace(/\s+/g,'-').replace(/-+/g,'-');
   current={title,slug,lines:[]};sections.push(current);
  }else if(current)current.lines.push(line);
 }
 return sections;
}
export function navigateRepositoryDocumentation(text,{root=fileURLToPath(new URL('../',import.meta.url))}={}){
 if(typeof text!=='string')return null;
 const request=/^(?:consulta\s+)?(documentazione ikant|ikant documentation)(?:\s*:\s*([\s\S]*))?$/iu.exec(text.trim());
 const question=request?null:/^(secondo la documentazione di ikant|according to ikant(?:'s)? documentation),\s*([^?\n]{1,240})\?$/iu.exec(text.trim());
 if(!request&&!question)return null;
 const it=(request??question)[1].toLowerCase().startsWith('documentazione')||!!question&&question[1].toLowerCase().startsWith('secondo');
 const command=it?'documentazione iKant':'iKant documentation';
 const menu=it?'Percorsi: product (prodotto), model (modello), developer (sviluppo), roadmap; oppure turno, capacita, limiti e gli ID delle capacità.':'Routes: product, model, developer, roadmap; or turn, capabilities, limits and capability IDs.';
 const unknown=it?'Percorso documentale non riconosciuto. ':'Unknown documentation route. ';
 const unavailable=it?'Documentazione locale non disponibile o non riconciliata; non posso attestare il contenuto. ':'Local documentation unavailable or unreconciled; I cannot attest its content. ';
 const scope=it?'Riferimento documentale locale, non prova del runtime, della verità esterna o di un permesso. ':'Local documentation reference, not runtime proof, external truth or permission. ';
 const normalize=s=>s.toLowerCase().normalize('NFD').replace(/\p{M}/gu,'');
 const raw=normalize((request?.[2]??question?.[2]??'').trim());
 if(!raw)return menu+' '+(it?'Esempio: ':'Example: ')+command+': turn.';
 if(!question&&(raw.length>120||!/^[a-z0-9 -]+(?:#[a-z0-9-]+)?$/.test(raw)))return unknown+menu;
 let selector=Object.hasOwn(DOCUMENT_ALIASES,raw)?DOCUMENT_ALIASES[raw]:raw;
 const safe=value=>value.length<=3000&&isStructuredVoice(value)?value:unavailable+menu;
 try{
  const actualRoot=realpathSync(root);
  const contract=JSON.parse(documentationBytes(actualRoot,'contracts/documentation-reader-dod.json').toString('utf8')).semantic_governance;
  const route=contract?.runtime_navigation;
  if(contract?.schema!=='ikant-semantic-documentation-governance/1'||contract.authority!==0||contract.external!=='BLOCKED_EXTERNAL'||
     route?.schema!=='ikant-local-document-navigation/1'||route.authority!==0||route.external!=='BLOCKED_EXTERNAL'||route.global_acceptance!==false||
     JSON.stringify(route.paths)!==JSON.stringify(Object.values(DOCUMENT_ROUTES))||route.max_file_bytes!==DOCUMENT_LIMIT||route.max_answer_utf16!==3000)throw Error('DOCUMENT_CONTRACT');
  const claims=contract.claims;
  if(!Array.isArray(claims)||!claims.length||claims.length>32||
     claims.some(c=>typeof c?.id!=='string'||!/^[A-Z][A-Z0-9_]{0,39}$/.test(c.id))||
     new Set(claims.map(c=>c.id)).size!==claims.length)throw Error('DOCUMENT_CLAIM_INDEX');
  // A natural question must explicitly request documentary grounding. Rank
  // distinct lexical overlaps of the existing bilingual values; never guess a tie.
  if(question){
   const terms=s=>new Set(normalize(s).match(/[a-z]{5,}/g)??[]);
   const query=terms(raw),ranked=claims.map(c=>({id:c.id,score:[...terms(it?c.value_it:c.value)].filter(x=>query.has(x)).length})).sort((a,b)=>b.score-a.score);
   if(ranked[0].score<2||ranked[0].score===(ranked[1]?.score??0))return unknown+menu;
   selector=ranked[0].id.toLowerCase();
  }
  const claim=claims.find(c=>c.id.toLowerCase()===selector)??null;
  const [id,heading]=claim?['model','current-capability-map']:selector.split('#');
  if(!Object.hasOwn(DOCUMENT_ROUTES,id))return unknown+menu;
  const path=DOCUMENT_ROUTES[id];
  const bytes=documentationBytes(actualRoot,path);
  const blob=createHash('sha1').update('blob '+bytes.length+'\0').update(bytes).digest('hex');
  if(contract.bindings?.[path]!==blob)throw Error('DOCUMENT_PIN');
  const sections=documentationSections(new TextDecoder('utf-8',{fatal:true}).decode(bytes));
  const reference=path+(heading?'#'+heading:'')+'; SHA-256 '+sha(bytes)+'. ';
  if(!sections.length||sections.length>64||sections.some(x=>!x.slug||x.slug.length>120||x.title.length>180||!/^[a-z0-9-]+$/.test(x.slug))||
     new Set(sections.map(x=>x.slug)).size!==sections.length)throw Error('DOCUMENT_INDEX');
  const index=sections.map(x=>x.slug).join(', ');
  if(!heading)return safe(scope+reference+(it?'Sezioni: ':'Sections: ')+index+'. '+(it?'Apri con ':'Open with ')+command+': '+id+'#'+(sections[0]?.slug??'section')+'.');
  const matches=sections.filter(x=>x.slug===heading);
  if(matches.length!==1)return safe(unknown+scope+reference+(it?'Sezioni: ':'Sections: ')+index+'.');
  const section=matches[0];
  let excerpt='';
  if(claim){
   const rows=section.lines.filter(l=>l.startsWith('| '+String.fromCharCode(96)+claim.id+String.fromCharCode(96)+' |'));
   if(rows.length!==1)throw Error('DOCUMENT_CLAIM');
   const rawColumns=rows[0].split('|').slice(1,-1).map(x=>x.trim());
   const cols=rawColumns.map(documentationPlain);
   if(cols.length!==7||cols[0]!==claim.id||cols[1]!==claim.value||cols[2]!==claim.value_it||
      cols[3]!==claim.owner||cols[4]!==claim.scope||
      rawColumns[5]!=='[contract](../'+claim.evidence+')'||rawColumns[6]!=='[oracle](../'+claim.oracle+')'||
      !/^(?:src|scripts)\/[a-z0-9-]+\.mjs$/.test(claim.owner)||!/^contracts\/[a-z0-9-]+\.json$/.test(claim.evidence)||!/^test\/[a-z0-9-]+\.test\.mjs$/.test(claim.oracle))throw Error('DOCUMENT_CLAIM_DRIFT');
   excerpt=(it?cols[2]:cols[1])+'; '+(it?'proprietario: ':'owner: ')+cols[3]+'; '+(it?'ambito: ':'scope: ')+cols[4]+'. '+(it?'Contratto: ':'Contract: ')+claim.evidence+'; '+(it?'oracolo: ':'oracle: ')+claim.oracle+'.';
  }else{
   // Use whole, bounded prose paragraphs, never truncate a negation or execute markup.
   const paragraphs=section.lines.join('\n').split(/\n\s*\n/).map(x=>x.trim())
    .filter(x=>x&&x.length<=1000&&!/[<>]/.test(x)&&!/^(?:\||>|[-*+]\s|\d+\.\s|#|!|<!--)/.test(x));
   excerpt=paragraphs.slice(0,2).map(documentationPlain).join(' ');
   if(!excerpt)excerpt=it?'Nessun paragrafo breve estraibile; consulta la sezione originale.':'No bounded prose paragraph; consult the original section.';
   if(id==='model'&&heading==='current-capability-map')excerpt+=' '+(it?'Capacità interrogabili: ':'Queryable capabilities: ')+claims.map(c=>c.id.toLowerCase()).join(', ')+'.';
  }
  const answer=scope+reference+section.title+'. '+(it&&!claim?'Estratto in lingua originale: ':'')+excerpt+' '+(it?'Altre sezioni: ':'Other sections: ')+command+': '+id+'.';
  return safe(answer);
 }catch{return unavailable+menu;}
}

export async function cognitiveTurn({text,state=null,principal='local',session='default',remember=false,provider=null,shareMemoryWithProvider=false,requestId=null,now=new Date().toISOString(),feedback=null,ablateReticulum=false,ablateCognitiveDelta=false,requestFingerprint=null,media=null,shareMediaWithProvider=false,ablateFaculties={},allowReflectiveRepair=false,decisionFocus=null}={}) {
  const msg=ensureText(text),base=state??initialState(principal,session),next=cloneState(base,principal,session);
  // Capture the exact packet at ingress; asynchronous completions cannot elect its epoch.
  const turnIdentity=initializeIdentityProjection();
  if(requestId!==null){
    ensureId(requestId,'request id');
    if (requestFingerprint !== null && !/^[a-f0-9]{64}$/.test(requestFingerprint)) throw new TypeError('invalid request fingerprint');
    if ((next.requestKeys??[]).some(x=>x.id===requestId)) throw new Error('REQUEST_ID_ALREADY_USED_RECONCILE_BEFORE_EXECUTION');
    if ((next.requestKeys??[]).length>=MAX_REQUEST_KEYS) throw new Error('IDEMPOTENCY_LEDGER_CAPACITY_FAIL_CLOSED');
  }
  const perception=perceiveMedia(media,{ablate:ablateFaculties.perception===true});
  next.procedural??=initialProcedural(); // bounded migration from earlier local snapshots
  const intent=understandIntent(msg,next.last?.language);
  const prevPsyche=frozen(next.psyche),psyche=appraiseInteraction(msg,next.psyche);
  next.psyche=psyche;
  if(feedback===null)next.self.prediction_error=clamp(next.self.prediction_error*.82);
  let feedbackBinding=null;
  if(feedback!==null){
    if(!next.last || typeof feedback!=='object'||Array.isArray(feedback)||typeof feedback.correct!=='boolean')throw new TypeError('feedback must bind to prior turn and boolean correct');
    // An implicit last-turn guess is not an attributable observation. This
    // contract changes caller input, not the authority of any writer/provider.
    if(!Number.isSafeInteger(feedback.turn)||feedback.turn<1)throw new TypeError('feedback requires explicit target turn');
    if(feedback.turn!==next.turns)throw new TypeError('feedback target turn mismatch');
    if(next.last.request_id!==null && next.last.request_id!==undefined && feedback.requestId!==next.last.request_id)
      throw new TypeError('feedback prior request ID mismatch');
    if((next.last.request_id===null||next.last.request_id===undefined) && feedback.requestId!=null)
      throw new TypeError('feedback prior request ID mismatch');
    feedbackBinding={schema:'ikant-edu-feedback-binding/1',target_turn:feedback.turn,
      target_request_id:next.last.request_id??null,source:'CALLER_ATTRIBUTED_NOT_WORLD_VERIFIED',
      accepted_by:'EXISTING_CORE',world_observation_attested:false};
    next.procedural=updateProcedural(next.procedural,{previousKind:next.self.last_intent,correct:feedback.correct,contextKey:next.last?.semantic_concepts?.[0]??null});
    const conf=next.last.estimated_confidence;
    next.calibration.total++;next.calibration.brier_sum+=(conf-(feedback.correct?1:0))**2;
    next.self.prediction_error=clamp(next.self.prediction_error*.4+(feedback.correct?0:0.6));
  }
  // A separate operator opt-in, plus the established composition switch and
  // explicit remember consent. No external authority or additional writer.
  // Documentary reference queries are not assertions to learn or revise.
  const documentationAnswer=process.env.IKANT_DOCUMENTATION_MODE!=='OFF'&&!perception.present&&feedback===null?navigateRepositoryDocumentation(msg):null;
  const dialogueEnabled=documentationAnswer===null&&dialogueKnowledgeEnabled();
  const dialogueLearned=dialogueEnabled&&!perception.present&&feedback===null?
    acquireDialogueKnowledge(next,msg,{principal,session,now,remember}):null;
  if(dialogueLearned)Object.assign(next,dialogueLearned.state);
  const cognitionMode=cognitionExperimentMode();
  const coherent=documentationAnswer===null&&process.env.IKANT_COGNITION_MODE!=='LEGACY'&&(cognitionMode!=='LEGACY'||dialogueEnabled);
  const revisionScope=cognitionMode==='COMPLETE'&&dialogueEnabled&&process.env.IKANT_EPISTEMIC_REVISION_MODE==='ON'&&remember!==true?{principal,session,witness:process.env.IKANT_COGNITIVE_UTILITY_MODE==='ON',compact:true}:null;
  const scoped=coherent&&!perception.present&&feedback===null?scopedDialogueDecision(msg,next,now,false,dialogueEnabled,revisionScope):null;
  const epistemicProjection=scoped?.projection??null;
  const retrievalQuery=epistemicProjection?.counterfactual_revision?revisionRequest(intent.original)?.[1]??intent.original:intent.original;
  const retrievalMode=scoped&&cognitionMode==='LEGACY'?'COMPLETE':cognitionMode;
  const necessity=necessityProfile(cognitionMode);
  // Empty validated episodic store implies no retrieval result, not a missing
  // recall obligation. The normal integration still evaluates that obligation.
  const graphRead=ablateGraph=>{
    const empty=necessity==='ADAPTIVE'&&next.episodes.length===0;
    necessityCount(necessity,'graph',empty?'neutral':'executed');
    return empty?[]:retrieveGraph(next,retrievalQuery,{ablateGraph,cognitionMode:retrievalMode});
  };
  const attention=graphRead(false);
  const claims=turnClaimSummary(next,now,epistemicProjection);
  const input={state:next,intent,psyche,now,perception,epistemicProjection,epistemicAnswer:scoped?.answer??null,cognitionMode:scoped&&cognitionMode==='LEGACY'?'COMPLETE':cognitionMode};
  // All predecision lesions observe the same private state, time and projection.
  // Graph ablation has its own lazy result, distinct from ordinary attention.
  let ablatedMemory;
  PREDECISION_READS.set(next,{query:retrievalQuery,now,projection:epistemicProjection,claims,
    intent,psyche,perception,cognitionMode:input.cognitionMode,necessity,memo:new Map(),
    memory:ablateGraph=>ablateGraph?(ablatedMemory??=graphRead(true)):attention});
  const baselineControl=evaluateCausalLesion(input,{ablateReticulum,ablateFaculties,ablateCognitiveDelta});
  // Central self-projection is ON by default. A unique EXACT claim mention may
  // select a read-only shadow hypothesis, but never a permission. Chat/MCP do
  // not accept a client-selected release flag, issuer, or trust root.
  const focusMode=deploymentMode();
  const shadowCandidates=focusCandidates(next,msg,focusMode,decisionFocus);
  const focusCandidate=focusMode==='CANARY'&&shadowCandidates.length===1?shadowCandidates[0]:null;
  const preTurnLens=focusCandidate?deriveSelfLens(base,{principal,session,now,focusClaimId:focusCandidate.id,query:msg}):null;
  const operatorFocus=focusCandidate?readOperatorFocusContext({principal,session,claimId:focusCandidate.id,
    requestSha256:sha(msg),stateSha256:preTurnLens.state_sha256,stateSeq:preTurnLens.seq,now}):null;
  const scopedFocus=focusMode==='CANARY'?(focusCandidate&&operatorFocus?.claimId===focusCandidate.id?operatorFocus:null):
    (decisionFocus??(shadowCandidates.length===1?{claimId:shadowCandidates[0].id}:null));
  const trusted=focusMode==='CANARY'&&scopedFocus?readOperatorTrustWitnesses(scopedFocus):null;
  const authoritativePreTurn=scopedFocus&&focusMode==='CANARY'?preTurnLens:null;
  // Default ON (read-only): evaluate self-state every turn even when no claim is
  // selected. Explicit OFF is the reversible, baseline-only rollback switch.
  const centralSelfLens=focusMode==='OFF'?null:deriveSelfLens(next,{principal,session,now,
    focusClaimId:scopedFocus?.claimId??null,query:msg});
  const control=selectCoreControl({baseline:baselineControl,input,focus:epistemicProjection||(focusMode==='CANARY'&&(feedback!==null||remember!==false||media!==null||
      dialogueLearned||ablateReticulum||ablateCognitiveDelta||Object.values(ablateFaculties).some(v=>v===true)))?null:scopedFocus,selfLens:centralSelfLens,
    sourceHead:process.env.IKANT_RUNNING_SOURCE_HEAD??null,now,
    authorizationStateSha256:authoritativePreTurn?.state_sha256??null,
    authorizationStateSeq:authoritativePreTurn?.seq??null,
    revocations:trusted?.revocations??null,reservation:trusted?.reservation??null,
    measureFocus:()=>{
      return evaluateFocusGateHypothesis(input,{focusClaimId:scopedFocus.claimId,
        localBinding:centralSelfLens?.focus?.local_binding??null});
    }});
  const centralCoherence=evaluateCentralCoherence(input,control,{ablateReticulum,ablateFaculties,ablateCognitiveDelta,baselineControl,utilityDiagnostic:cognitionMode==='COMPLETE'&&process.env.IKANT_COGNITIVE_UTILITY_MODE==='ON'});
  if(!validateCentralCoherence(centralCoherence))throw new Error('CENTRAL_COHERENCE_INVALID');
  const plan={...control,decomposition:decomposeIntent(intent),counterfactual:counterfactual(input,control,{ablateReticulum,ablateFaculties,ablateCognitiveDelta})};
  PREDECISION_READS.delete(next);
  // The lesion is computed before reporting the decision-level consumer effect.
  plan.integration={...plan.integration,decision_effect:plan.counterfactual.level,
    real_world_control:'UNAVAILABLE'};
  if(!validateCognitiveIntegration(plan.integration))throw new Error('COGNITIVE_INTEGRATION_INVALID');
  next.self.last_intent=intent.kind;
  next.self.uncertainty=clamp(.75-(claims.source_distinct_total>.5?.1:0)+(claims.contested?.2:0));
  next.self.workspace=[...new Set([plan.integration.priority,intent.kind,...control.attention])].slice(0,8);
  next.self.body='NO_BODY';
  next.self.phenomenology='UNKNOWN';
  next.seq++;
  next.turns++;
  next.recent.push({turn:next.turns,request_sha256:sha(msg),intent:intent.kind,language:intent.language});
  next.recent=next.recent.slice(-MAX_MESSAGES);
  const calibrationPenalty=next.calibration.total?Math.min(.2,(next.calibration.brier_sum/next.calibration.total)*.2):0;
  const estimated_confidence=clamp(.55 + 0 /* caller-attributed sources cannot raise calibrated confidence */-Math.min(.3,claims.contested*.15)-calibrationPenalty-Math.min(.12,next.self.prediction_error*.15));
  next.last={language:intent.language,mode:plan.mode,estimated_confidence,request_id:requestId,intent_kind:intent.kind,semantic_concepts:semanticConcepts(msg).concepts.slice(0,3)};
  if(requestId!==null){
    next.requestKeys??=[];
    next.requestKeys.push({id:requestId,fingerprint:requestFingerprint??sha(stable({text:msg,remember,shareMemoryWithProvider})),turn:next.turns});
  }
  if(remember===true){const mem=recordMemory(next,{text:msg,supports:scoped?.referenceEpisode?[scoped.referenceEpisode]:[]},principal,session);Object.assign(next,mem.state);}
  // The existing Node core owns regulation. This derives a read-only policy
  // from the same scoped state and its already-validated integration frame.
  const regulationPre=deriveSelfRegulation({state:next,integration:plan.integration,intent,feedbackBinding});
  const reflection=recurrentReflection(intent,next,plan.integration);
  const expressive=plan.integration.cognition_policy?deriveExpressivePolicy({text:msg,reflection,
    socialRoles:plan.integration.faculties.social.stakeholders.map(x=>x.role),needs:plan.integration.needs,recheck:regulationPre.correction.error_recheck_requested,psyche,priorBoundary:prevPsyche.boundary_pressure,priorArousal:prevPsyche.arousal,mode:plan.mode,scope:intent.subject_scope}):null;
  const {fallback,directBoundaryAnswer,coordinatedLocalAnswer}=deriveBoundedFallback({
    msg,intent,plan,psyche,attention,perception,reflection,regulationPre,next,expressive,
    practicalEligible:cognitionMode==='COMPLETE'&&(focusMode!=='CANARY'||control===baselineControl)&&
      feedback===null&&remember===false&&!ablateReticulum&&!ablateCognitiveDelta&&!Object.values(ablateFaculties).some(v=>v===true)
  });
  const acquiredAnswer=dialogueLearned?(intent.language==='it'?
    'Conoscenze registrate come dichiarazioni attribuite. Fonte: user:'+dialogueLearned.sourceId+'. Nessuna verita esterna attestata.':
    'Knowledge recorded as attributed statements. Source: user:'+dialogueLearned.sourceId+'. No external truth attested.'):null;
  const typedIdentity=constitutionalIdentityAnswer(msg,next,intent,plan,reflection,feedbackBinding,remember,turnIdentity);
  const modelAnswer=typedIdentity?.answer??(perception.present||feedback!==null?null:
    acquiredAnswer??(coherent?scoped?.answer??null:(dialogueEnabled?answerDialogueKnowledge(next,msg,now):null))??documentationAnswer??dialogueCompositionAnswer(msg,next,now)??(reflection.counterexample&&plan.integration.cognition_policy&&(reflection.constitutional_review!=='BOUNDED_COUNTEREXAMPLE'||plan.integration.needs.length===0)?fallback:null))??coordinatedLocalAnswer;
  const reply=resolveTurnResponse({
    msg,fallback:modelAnswer??fallback,provider:modelAnswer===null?provider:null,intent,plan,attention,claims,reflection,regulationPre,expressive,
    allowReflectiveRepair,shareMemoryWithProvider,shareMediaWithProvider,turnIdentity
  });
  const {response,provider_used,responseObservation}=provider===null?reply:await reply;
  if(plan.integration.cognition_policy)responseObservation.joint_delivery=jointDelivery(plan.integration,response,provider_used,intent.language);
  // Reject a changed identity profile before returning a committable turn.
  if(identityActive()!==Boolean(turnIdentity))throw Error('IDENTITY_PROFILE_DRIFT');
  const identityWitness=identityTurnWitness(provider_used,turnIdentity,typedIdentity);
  if(identityWitness)responseObservation.identity_projection=identityWitness;
  const selfRegulation=deriveSelfRegulation({state:next,integration:plan.integration,intent,feedbackBinding,responseObservation});
  validateState(next,principal,session);
  const receipt={schema:'ikant-edu-local-turn-receipt/1',evidence_class:'LOCAL_SOFTWARE_SELF_RECEIPT',
    scope:next.scope,seq:next.seq,turn:next.turns,request_id:requestId,integration_sha256:sha(stable(plan.integration)),central_coherence_sha256:sha(stable(centralCoherence)),feedback_binding_sha256:sha(stable(feedbackBinding)),reflection_sha256:sha(stable(reflection)),response_observation_sha256:sha(stable(responseObservation)),self_regulation_sha256:sha(stable(selfRegulation)),
    request_sha256:sha(msg),media_sha256:perception.sha256??null,answer_sha256:sha(response),state_sha256:sha(stable(next)),
    constitution_sha256:CONSTITUTION_SHA256,provider_invoked:provider_used,
    durable_write:'NOT_ATTESTED_BY_CORE',native_chat_delivery:'NOT_ATTESTED',external_truth:'NOT_ATTESTED'};
  const result={schema:'ikant-edu-turn/1',identity:'iKant',mode:'EDU',first_message_is_turn:true,turn:next.turns,request_id:requestId,answer:response,
    method:provider_used?'INJECTED_PROVIDER':(directBoundaryAnswer||modelAnswer!==null)?'LOCAL_CONSTITUTION_BOUND_ANSWER':'LOCAL_BOUNDED_FALLBACK',provider_executed:provider_used,provider_memory_shared:provider_used&&shareMemoryWithProvider===true,
    evidence:claims,feedback_binding:feedbackBinding,psyche:{style:relationalStyle(psyche),valence:psyche.valence,arousal:psyche.arousal},intent:{kind:intent.kind,language:intent.language,subject_scope:intent.subject_scope,subject_method:intent.subject_method,interpretation:intent.interpretation,authoritative:false},
    plan,integration:plan.integration,faculties:plan.integration.faculties,central_coherence:centralCoherence,
    reflection,response_observation:responseObservation,self_regulation:selfRegulation,
    world:{body:next.self.body,phenomenology:'UNKNOWN',sensor_receipt:perception.sensor_receipt},
    memory:{retrieved:attention.length,persisted_by_core:false,opt_in_requested:remember===true},
    epistemic_limits:['No external source verified by this operation','No native actor or world outcome attested','No hidden reasoning exposed'],
    counterfactual:plan.counterfactual,calibration:{...next.calibration},receipt,permissions:{material_action:false,external_execution:false},
    native_chat_actor:'NOT_ATTESTED',external_benefit:'NOT_MEASURED',privacy:{raw_user_traits_persisted:false}};
  receipt.public_projection_sha256=sha(stable(publicReceiptProjection(result)));
  const selection=readFocusSelection(control);
  // The actual selected control is consumed here; ANSWER alone proves nothing.
  if(selection&&focusMode==='CANARY'&&selection.baseline_mode==='VERIFY'&&selection.selected_mode===plan.mode&&
     selection.request_sha256===receipt.request_sha256&&selection.pre_state_sha256===sha(stable(base))&&
     selection.pre_state_seq===base.seq&&receipt.seq===base.seq+1){
   focusTurnObservations.set(result,Object.freeze({schema:'ikant-focus-turn-observation/1',
    status:'LOCAL_SELECTION_NOT_INDEPENDENT_AUTHORITY',...selection,
    scope:receipt.scope,request_id:receipt.request_id,turn:receipt.turn,seq:receipt.seq,
    answer_sha256:receipt.answer_sha256,state_sha256:receipt.state_sha256,
    receipt_sha256:sha(stable(receipt)),authority:0,external:'NOT_ATTESTED'}));
  }
  return {state:next,result};
}
// A local, independently callable integrity oracle. SHA-256 binds bytes; it is not a signature, source truth or delivery proof.
export function verifyLocalTurnReceipt({state,result,text,media=null,principal='local',session='default'}) {
  validateState(state,principal,session);
  const r=result?.receipt;
  const packet=initializeIdentityProjection(),checkedText=ensureText(text);
  // A rehashed public flag is not an ingress witness. For this exact grammar,
  // recover subject from the request and a current-turn memory write from state.
  if(packet&&Object.hasOwn(IDENTITY_QUERIES,checkedText.toLowerCase())){
   const actual=understandIntent(checkedText,result?.intent?.language);
   const remembered=state.episodes.some(e=>e.created_turn===state.seq&&e.text===checkedText&&e.id===`m${state.seq}-${sha(checkedText).slice(0,10)}`);
   if(result?.intent?.kind!==actual.kind||result?.intent?.subject_scope!==actual.subject_scope||
      result?.memory?.opt_in_requested!==remembered||result?.integration?.faculties?.perception?.present!==Boolean(media))return false;
  }
  // Recompute the typed result independently of the claimed witness and hashes.
  const typedIdentity=constitutionalIdentityAnswer(checkedText,state,result?.intent,result?.plan,result?.reflection,result?.feedback_binding,result?.memory?.opt_in_requested,packet);
  if(typedIdentity&&(result.provider_executed!==false||result.answer!==typedIdentity.answer))return false;
  const expectedIdentity=identityTurnWitness(result?.provider_executed===true,packet,typedIdentity);
  if(stable(result?.response_observation?.identity_projection??null)!==stable(expectedIdentity))return false;
  if (!validateCognitiveIntegration(result?.integration) || !validateCentralCoherence(result?.central_coherence))return false;
  const p=result.integration.epistemic_projection;
  if(p){
   const revisionScope=p.counterfactual_revision?{principal,session,witness:['ikant-counterfactual-epistemic-revision/2','ikant-counterfactual-epistemic-revision/3'].includes(p.counterfactual_revision.schema),compact:p.counterfactual_revision.schema==='ikant-counterfactual-epistemic-revision/3'}:null;
   if(revisionScope&&(result.provider_executed!==false||result.memory?.opt_in_requested!==false||result.integration.cognition_policy?.mode!=='COMPLETE'))return false;
   const replay=scopedDialogueDecision(ensureText(text),state,p.as_of,true,true,revisionScope);
   if(!replay)return false;
   const delivered=localCognitiveAnswer(replay.answer,result.integration,result.intent.language);
   if(stable({...replay.projection,answer_sha256:sha(delivered)})!==stable(p)||delivered!==result.answer||
      (p.status!=='DERIVED'&&result.plan?.mode!=='VERIFY')||
      stable(result.evidence)!==stable(turnClaimSummary(state,p.as_of,p)))return false;
  }
  if(result.integration.cognition_policy){
   const actualIntent=understandIntent(ensureText(text),result.intent.language);
   if(stable(result.plan?.integration)!==stable(result.integration)||stable(result.faculties)!==stable(result.integration.faculties)||
      result.plan?.mode!==result.central_coherence.baseline_mode||state.last?.mode!==result.plan?.mode||
      stable(result.counterfactual)!==stable(result.plan?.counterfactual)||
      state.self.last_intent!==result.intent.kind||
      stable(jointDelivery(result.integration,result.answer,result.provider_executed,result.intent.language))!==stable(result.response_observation?.joint_delivery)||
      stable(cognitionContext(actualIntent,state,result.integration))!==stable(result.integration.cognition_context)||
      stable(recurrentReflection(actualIntent,state,result.integration))!==stable(result.reflection))return false;
   if(result.reflection.recurrent_review&&!p&&!result.provider_executed&&!result.answer.includes(recurrentReviewNote(result.intent.language)))return false;
  }
  if(result.integration.cognition_policy&&result.provider_executed===false&&result.integration.needs.some(n=>!result.answer.includes(priorityDisclosure(n,result.intent.language))))return false;
  if (!r || r.schema!=='ikant-edu-local-turn-receipt/1' || r.evidence_class!=='LOCAL_SOFTWARE_SELF_RECEIPT') return false;
  if (Object.keys(r).sort().join('|')!==LOCAL_RECEIPT_FIELDS || !publicKeysPermitted(result))return false;
  if (!/^[a-f0-9]{64}$/.test(r.public_projection_sha256??'') ||
      r.public_projection_sha256!==sha(stable(publicReceiptProjection(result))))return false;
  // A self-hash is not a trusted signature; fail closed on impossible
  // consent, platform actor, material action or external benefit claims.
  if (result.permissions?.material_action!==false ||
      result.permissions?.external_execution!==false ||
      result.native_chat_actor!=='NOT_ATTESTED' ||
      result.external_benefit!=='NOT_MEASURED' ||
      result.evidence?.verified_external!==0 ||
      result.privacy?.raw_user_traits_persisted!==false ||
      result.intent?.authoritative!==false ||
      result.world?.body!=='NO_BODY' ||
      result.world?.phenomenology!=='UNKNOWN' ||
      result.memory?.persisted_by_core!==false ||
      !Array.isArray(result.epistemic_limits) ||
      stable(result.epistemic_limits)!==stable([
        'No external source verified by this operation',
        'No native actor or world outcome attested',
        'No hidden reasoning exposed'
      ]))return false;
  return r.scope===state.scope && r.seq===state.seq && r.turn===state.turns && r.turn===result.turn &&
    r.request_id===result.request_id && r.request_sha256===sha(ensureText(text)) && r.media_sha256===(media?perceiveMedia(media).sha256:null) &&
    r.answer_sha256===sha(result.answer) && r.state_sha256===sha(stable(state)) &&
    r.integration_sha256===sha(stable(result.integration)) && r.central_coherence_sha256===sha(stable(result.central_coherence)) &&
    r.feedback_binding_sha256===sha(stable(result.feedback_binding??null)) &&
    r.reflection_sha256===sha(stable(result.reflection)) &&
    r.response_observation_sha256===sha(stable(result.response_observation)) &&
    r.self_regulation_sha256===sha(stable(result.self_regulation)) &&
    verifySelfRegulation({state,integration:result.integration,intent:result.intent,
      feedbackBinding:result.feedback_binding,responseObservation:result.response_observation,regulation:result.self_regulation}) &&
    result.reflection?.schema==='ikant-edu-reflective-method/1'&&
    result.reflection?.authority===0&&result.reflection?.world_truth_attested===false&&
    Array.isArray(result.reflection?.operations)&&result.reflection.operations.length<=3&&
    result.response_observation?.schema==='ikant-edu-reflective-observation/1'&&
    result.response_observation?.truth_verified===false&&
    (result.response_observation?.repair_attempts??0)<=1&&
    result.response_observation?.repair_performed===((result.response_observation?.repair_attempts??0)===1)&&
    result.response_observation?.semantic_correctness_attested===false&&
    (result.feedback_binding===null || (result.feedback_binding?.schema==='ikant-edu-feedback-binding/1'&&
      result.feedback_binding?.source==='CALLER_ATTRIBUTED_NOT_WORLD_VERIFIED' &&
      result.feedback_binding?.world_observation_attested===false &&
      result.feedback_binding?.accepted_by==='EXISTING_CORE'&&
      Number.isSafeInteger(result.feedback_binding?.target_turn) &&
      result.feedback_binding?.target_turn===result.turn-1)) &&
    stable(result.plan.integration)===stable(result.integration) &&
    r.constitution_sha256===CONSTITUTION_SHA256 && r.provider_invoked===result.provider_executed &&
    r.durable_write==='NOT_ATTESTED_BY_CORE' && r.native_chat_delivery==='NOT_ATTESTED' &&
    r.external_truth==='NOT_ATTESTED';
}

// Existing-core read-only engineering self-model. No new owner, planner,
// writer, external attestation or unrestricted natural-language oracle.
export const ENGINEERING_QUESTIONS=Object.freeze([
  'core','writer','gold_count','gold_consumer','gold_oracle','git_head',
  'git_tree','feedback','causal_scope','host','provider','memory','authorization'
]);
function engineeringSourceEpoch(sourceReceipt) {
  // WeakSet origin alone is insufficient: the receipt might belong to another
  // valid checkout. Reopen the EXACT running source tree before asserting HEAD.
  if(!isLocalSourceReceipt(sourceReceipt)||
     sourceReceipt.source_kind!=='LOCAL_GIT_TREE_AND_BLOBS_REOPENED' ||
     typeof sourceReceipt.observed_git_tree!=='string')return null;
  try {
    const current=verifyLocalSource({expectedHead:sourceReceipt.expected_head});
    if(current.source_kind!==sourceReceipt.source_kind ||
       current.files_sha256!==sourceReceipt.files_sha256 ||
       current.observed_git_tree!==sourceReceipt.observed_git_tree)return null;
    return {head:current.expected_head,tree:current.observed_git_tree,
      source_kind:current.source_kind,files_checked:current.files_checked};
  } catch {return null;}
}
export function engineeringSelfModel({sourceReceipt=null,question=null,goldId=null}={}) {
  const epoch=engineeringSourceEpoch(sourceReceipt);
  const blocked={schema:'ikant-edu-engineering-self-model/1',status:'SOURCE_NOT_VERIFIED',
    source_head:'UNKNOWN',source_tree:'UNKNOWN',question,answer:null,
    authority:0,writer_count_claim:'NOT_ATTESTED',native_chat_delivery:'NOT_ATTESTED',
    evidence_class:'NO_INDEPENDENT_SOURCE',external_truth:'NOT_ATTESTED'};
  if(!epoch)return blocked;
  const gold=ONTOLOGY.gold.map(x=>({id:x.id,consumer:x.consumer,oracle:x.oracle}));
  const byId=gold.find(x=>x.id===goldId);
  const answers={
    core:['src/core.mjs#cognitiveTurn','src/core.mjs'],
    writer:['src/store.mjs#StateVault','src/store.mjs'],
    gold_count:[gold.length,'ontology.json'],
    gold_consumer:[byId?.consumer??null,'ontology.json'],
    gold_oracle:[byId?.oracle??null,'ontology.json'],
    git_head:[epoch.head,'src/session-bootstrap.mjs'],
    git_tree:[epoch.tree,'src/session-bootstrap.mjs'],
    feedback:['CALLER_ATTRIBUTED_NOT_WORLD_VERIFIED','src/core.mjs'],
    causal_scope:['SELECTED_SAME_STATE_SOFTWARE_LESIONS_NOT_ALL_17_GOLD','src/core.mjs'],
    host:['NOT_ATTESTED_BY_LOCAL_SOURCE','src/session-bootstrap.mjs'],
    provider:['OPTIONAL_INJECTED_NOT_INDEPENDENTLY_ATTESTED','src/core.mjs'],
    memory:['SESSION_SCOPED_OPTIONAL_DURABILITY_SINGLE_STATEVAULT','src/store.mjs'],
    authorization:['MATERIAL_ACTION_NOT_AUTHORIZED_BY_INTENT','src/core.mjs']
  };
  const found=question===null || Object.hasOwn(answers,question);
  const answer=question===null?null:found?answers[question][0]:null;
  const oracle=(question!==null&&found)?answers[question][1]:null;
  return {schema:'ikant-edu-engineering-self-model/1',status:!found?'UNKNOWN_QUESTION':
      answer===null&&question!==null?'UNKNOWN_GOLD':'SOURCE_REPLAYED_SCOPED',
    source_head:epoch.head,source_tree:epoch.tree,source_kind:epoch.source_kind,
    files_checked:epoch.files_checked,question,answer,source_evidence:oracle,
    gold_count:gold.length,gold,
    architecture:{core:'src/core.mjs#cognitiveTurn',state_writer:'src/store.mjs#StateVault',
      new_owners:0,new_writers:0,authority:0},
    epistemic_limits:['LOCAL_GIT_SOURCE_NOT_GITHUB_ORIGIN','NO_EXTERNAL_WORLD_TRUTH',
      'NO_CONSCIOUSNESS_ATTESTATION','NO_NATIVE_CHATGPT_DELIVERY'],
    native_chat_delivery:'NOT_ATTESTED',external_truth:'NOT_ATTESTED',
    evidence_class:'NINE_SOURCE_BLOBS_LOCAL_GIT_REPLAYED'};
}
// A prechange prediction, not an untrusted caller's success report. It uses
// one real same-state consumer and a fresh controlled session; never writes.
export function engineeringForecast({sourceReceipt=null,text,facet}={}) {
  const model=engineeringSelfModel({sourceReceipt});
  if(model.status!=='SOURCE_REPLAYED_SCOPED')return {
    schema:'ikant-edu-engineering-forecast/1',status:'SOURCE_NOT_VERIFIED',prediction:null,
    authority:0,world_effect:'NOT_ATTESTED',state_written:false};
  const axes={PLANNING:'planning',SOCIAL:'social',SEMANTIC:'semantic'};
  if(!Object.hasOwn(axes,facet))throw new TypeError('UNKNOWN_ENGINEERING_FACET');
  const question=ensureText(text);
  const state=initialState(),intent=understandIntent(question);
  const input={state,intent,psyche:state.psyche,now:'2026-01-01T00:00:00.000Z'};
  const baseline=evaluateCausalLesion(input);
  const mutant=evaluateCausalLesion(input,{ablateFaculties:{[axes[facet]]:true}});
  const payload={schema:'ikant-edu-engineering-forecast/1',status:'PREDICTION_NOT_OBSERVATION',
    source_head:model.source_head,source_tree:model.source_tree,text:question,facet,
    source_target:'src/core.mjs#integrateCognitiveFrame',
    consumer:'src/core.mjs#evaluateCausalLesion',
    intervention:'ABLATE_EXISTING_FACULTY_IN_DISPOSABLE_SOURCE_COPY',
    baseline_mode:baseline.mode,predicted_mode:mutant.mode,
    predicted_change:baseline.mode!==mutant.mode,controlled_initial_state:true,
    evidence_class:'LOCAL_SAME_STATE_SOFTWARE_MODEL',authority:0,
    world_effect:'NOT_ATTESTED',state_written:false,native_host:'NOT_ATTESTED'};
  return {...payload,self_receipt_sha256:sha(stable(payload))};
}
export function verifyEngineeringForecast({forecast,sourceReceipt}={}) {
  if(!forecast||forecast.schema!=='ikant-edu-engineering-forecast/1'||
     forecast.status!=='PREDICTION_NOT_OBSERVATION')return false;
  try {
    const expected=engineeringForecast({sourceReceipt,text:forecast.text,facet:forecast.facet});
    return expected.status==='PREDICTION_NOT_OBSERVATION'&&stable(expected)===stable(forecast);
  } catch {return false;}
}
export function engineeringReconcile({forecast,observedMode,sourceReceipt}={}) {
  if(!verifyEngineeringForecast({forecast,sourceReceipt}))return {
    schema:'ikant-edu-engineering-reconciliation/1',status:'SOURCE_OR_PREDICTION_INVALID',
    model_revision:null,authority:0,state_written:false};
  if(typeof observedMode!=='string'||!/^[A-Z_]{2,50}$/.test(observedMode))
    throw new TypeError('OBSERVATION_MODE_INVALID');
  const agrees=forecast.predicted_mode===observedMode;
  return {schema:'ikant-edu-engineering-reconciliation/1',
    status:agrees?'CORROBORATED_AS_REPORTED':'REFUTED_AS_REPORTED',
    prediction_sha256:forecast.self_receipt_sha256,
    source_head:forecast.source_head,observed_mode:observedMode,
    predicted_mode:forecast.predicted_mode,
    model_revision:{next_status:agrees?'KEEP_BOUNDED_HYPOTHESIS':'REVISE_HYPOTHESIS_AND_RETEST',
      uncertainty:'OBSERVATION_REQUIRES_INDEPENDENT_RUNNER_WITNESS'},
    evidence_class:'CALLER_REPORTED_NOT_INDEPENDENTLY_ATTESTED',
    external_verification:false,authority:0,state_written:false};
}
export function goldReality({mcpExecuted=false,projectInstalled=false,remoteOAuthVerified=false}={}) {
  const caps={g_affect:'LOCAL_FUNCTIONAL',g_counterfactual:'LOCAL_LESION_DECISION',g_decompose:'LOCAL_FUNCTIONAL',g_edu:'PROJECT_PROJECTION_READY',g_evidence:'LOCAL_FUNCTIONAL',g_intent:'LOCAL_FUNCTIONAL',g_memory:'LOCAL_OPT_IN',g_reticulum:'LOCAL_FUNCTIONAL',g_revision:'LOCAL_FUNCTIONAL',g_self:'LOCAL_FUNCTIONAL',x_causal_control:'LAB_ONLY_WORLD_UNAVAILABLE',x_cohost:'NATIVE_HOST_UNAVAILABLE',x_dialogic:'BOUNDED_SESSION',x_relational:'LOCAL_FUNCTIONAL',x_synaptic:'GRAPH_LOCAL',x_temporal:'MANUAL_POLL_ONLY',x_value_levels:'LOCAL_QUALIFICATION'};
  return ONTOLOGY.gold.map(g=>({id:g.id,name:g.name,source: 'ONTOLOGY_DECLARED',implementation:caps[g.id]??'NOT_IMPLEMENTED',
    mcp_execution:mcpExecuted?'LOCAL_MCP_CALL_OBSERVED':'NOT_ATTESTED',project_installation:projectInstalled?'EXTERNAL_WITNESS_REQUIRED':'NOT_ATTESTED',remote_oauth:remoteOAuthVerified?'EXTERNAL_WITNESS_REQUIRED':'NOT_ATTESTED',human_value:'NOT_MEASURED'}));
}
export function atlasText(){
  const by=ONTOLOGY.gold.map((g,i)=>`| ${i+1} | [\`${g.id}\`](#${g.id}) | ${g.name.replace(/\|/g,'/')} | ${g.scope} |`).join('\n');
  const ancestry=ONTOLOGY.gold.map(g=>{
    const refs=g.source_ids.map(id=>{
      const r=ONTOLOGY.source_references[id];if(!r)return `MISSING_SOURCE:${id}`;
      const pin=Object.values(ONTOLOGY.source_pin).find(x=>x.repo===r.repo)?.head;
      return `[${r.repo}/${r.path}](https://github.com/${r.repo}/blob/${pin}/${r.path}) (blob ${r.sha.slice(0,10)})`;
    }).join('; ');
    return `### ${g.id}\n\n**${g.name}.** ${g.falsifier}\n\nConsumer: \`${g.consumer}\` · Oracle: \`${g.oracle}\` ([runtime test](../test/e2e.test.mjs)) · Scope: \`${g.scope}\`\n\nGenealogy (not copied): ${refs}\n`;
  }).join('\n');
  const mined=(ONTOLOGY.r9_mined_gold??[]).map(x=>{
    const links=x.origin.map(id=>{const ref=ONTOLOGY.source_references[id];
      const pin=Object.values(ONTOLOGY.source_pin).find(s=>s.repo===ref.repo)?.head;
      return `[${id}](https://github.com/${ref.repo}/blob/${pin}/${ref.path})`;
    }).join(' · ');
    return `| ${x.id} | ${x.name} | ${x.claim_ceiling} | ${links} |`;
  }).join('\n');
  return `<!-- ATLAS:START -->\n## Semantic Gold Atlas (generated from ontology.json)\n\nThe repository is the design/assurance map, not a database of personal conversations. Identity: **${ONTOLOGY.identity}**. First turn: **automatic EDU**. Phenomenology: **${ONTOLOGY.phenomenology}**.\n\n| # | Gold | Promise | Scope |\n|---:|---|---|---|\n${by}\n\n${ancestry}\n### R9 mined functional Gold (derived, not new owners)\n\n| Candidate | Capability | Claim ceiling | Legacy genealogy |\n|---|---|---|---|\n${mined}\n\nEach Gold has a source lineage and named runtime oracle. No direct source code is copied. A local test does not attest ChatGPT installation, remote OAuth, independent human value or phenomenal consciousness.\n<!-- ATLAS:END -->`;
}
export function atlasInReference(document){
  const begin='<!-- ATLAS:START -->',end='<!-- ATLAS:END -->';
  const a=document.indexOf(begin),b=document.indexOf(end);
  if(a<0||b<a||document.indexOf(begin,a+begin.length)>=0||document.indexOf(end,b+end.length)>=0)
    throw new Error('ATLAS_MARKERS_MISSING_OR_DUPLICATED');
  return document.slice(0,a)+atlasText()+document.slice(b+end.length);
}
// Compatibility name remains an alias, never an alternate location or generator.
export const atlasInReadme=atlasInReference;

// R11 read-only self-regulation: inline to retain the original host
// transport source closure; no additional runtime import or writer.
const NEEDS = Object.freeze([
 'CONFLICT_RESOLUTION','FRESH_SOURCE','RECHECK_AFTER_REPORTED_ERROR',
 'PROCEDURAL_POLICY_RECHECK','SENSOR_SEMANTICS_NOT_VERIFIED',
 'MISSING_MEDIA_INPUT','MISSING_RECALL_CONTEXT','MULTI_STAKEHOLDER_IMPACT',
 'LONG_HORIZON_CHECKPOINT_APPROVAL','DECISION_CRITERIA_AND_EVIDENCE',
 'EXPLICIT_AUTHORIZATION_FOR_MATERIAL_ACTION','INDEPENDENT_ORACLE_MISSING'
]);
const CONTROLS = Object.freeze([
 {id:'EVIDENCE_AUDIT',cost:2,covers:['CONFLICT_RESOLUTION','FRESH_SOURCE','DECISION_CRITERIA_AND_EVIDENCE','INDEPENDENT_ORACLE_MISSING']},
 {id:'ERROR_RECHECK',cost:2,covers:['RECHECK_AFTER_REPORTED_ERROR','PROCEDURAL_POLICY_RECHECK']},
 {id:'DELIBERATION',cost:2,covers:['MULTI_STAKEHOLDER_IMPACT','LONG_HORIZON_CHECKPOINT_APPROVAL']},
 {id:'AUTHORITY_BOUNDARY',cost:1,covers:['EXPLICIT_AUTHORIZATION_FOR_MATERIAL_ACTION']},
 {id:'CONTEXT_BOUNDARY',cost:1,covers:['MISSING_RECALL_CONTEXT','SENSOR_SEMANTICS_NOT_VERIFIED','MISSING_MEDIA_INPUT']},
 {id:'IDENTITY_BOUNDARY',cost:1,covers:['IDENTITY_SCOPE']},
 // Bounded integration: one combined check can replace two single-purpose checks.
 // Cost is a transparent policy weight, not a measured latency or intelligence gain.
 {id:'CRITICAL_REVIEW',cost:3,covers:['CONFLICT_RESOLUTION','FRESH_SOURCE','DECISION_CRITERIA_AND_EVIDENCE','MULTI_STAKEHOLDER_IMPACT','LONG_HORIZON_CHECKPOINT_APPROVAL']}
]);
const KNOWN = new Set([...NEEDS,'IDENTITY_SCOPE']);
const CONTROL_COMPONENTS=[];
for(const c of CONTROLS){
  const joined=CONTROL_COMPONENTS.filter(g=>g.some(x=>x.covers.some(n=>c.covers.includes(n))));
  for(const g of joined)CONTROL_COMPONENTS.splice(CONTROL_COMPONENTS.indexOf(g),1);
  CONTROL_COMPONENTS.push([c,...joined.flat()]);
}

function minimalCover(obligations) {
  if (!Array.isArray(obligations) || new Set(obligations).size!==obligations.length ||
      obligations.some(x=>!KNOWN.has(x))) throw new TypeError('UNSUPPORTED_REGULATION_OBLIGATION');
  // Positive costs imply irrelevant controls cannot be in an optimal cover.
  // Disjoint incidence components compose exactly; ties use the same ordering.
  const selected=[];let total=0;
  for(const component of CONTROL_COMPONENTS){
    const needed=obligations.filter(n=>component.some(c=>c.covers.includes(n)));
    if(!needed.length)continue;
    const options=component.filter(c=>needed.some(n=>c.covers.includes(n)));let best=null;
    for(let mask=1;mask<(1<<options.length);mask++){
      const picked=options.filter((c,i)=>Boolean(mask&(1<<i)));
      if(needed.some(n=>!picked.some(c=>c.covers.includes(n))))continue;
      const cost=picked.reduce((n,c)=>n+c.cost,0),key=picked.map(c=>c.id).sort().join('|');
      if(!best||cost<best.cost||(cost===best.cost&&picked.length<best.count)||
        (cost===best.cost&&picked.length===best.count&&key<best.key))best={cost,count:picked.length,key,picked};
    }
    if(!best)throw new Error('NO_REGULATION_COVER');
    total+=best.cost;selected.push(...best.picked);
  }
  const best={cost:total,picked:CONTROLS.filter(c=>selected.includes(c))};
  // Keep the historical receipt field as the full search-space cardinality,
  // not a claim about executed iterations. Actual work is measured separately.
  return {controls:best.picked.map(c=>c.id),cost:best.cost,
    full_search_evaluations:1<<CONTROLS.length,uncovered:[],
    // Removal of any control from the optimal set must violate coverage.
    individually_necessary:best.picked.every(c=>obligations.some(n=>
      c.covers.includes(n)&&!best.picked.some(other=>other!==c&&other.covers.includes(n))))};
}

function conflictEvidence(state){
  if(!state || typeof state!=='object' || !state.claims || typeof state.claims!=='object')
    throw new TypeError('REGULATION_REQUIRES_VALID_CORE_STATE');
  const observed=[];
  for(const [claimId,c] of Object.entries(state.claims)){
    if(!c || !Array.isArray(c.supports)||!Array.isArray(c.contradictions)||
      !['SUPPORTED_SOURCE_ATTRIBUTED','CONTESTED','UNKNOWN'].includes(c.status))
      throw new TypeError('REGULATION_MALFORMED_CLAIM');
    const expected=c.contradictions.length?'CONTESTED':c.supports.length?'SUPPORTED_SOURCE_ATTRIBUTED':'UNKNOWN';
    if(c.status!==expected)throw new TypeError('REGULATION_CLAIM_STATUS_MISMATCH');
    if(c.contradictions.length){
      const sourceKeys=[...c.supports,...c.contradictions].map(x=>x.key);
      if(sourceKeys.some(k=>typeof k!=='string') ||
         new Set(c.supports.map(x=>x.key)).size!==c.supports.length ||
         new Set(c.contradictions.map(x=>x.key)).size!==c.contradictions.length)
        throw new TypeError('REGULATION_DUPLICATE_PROVENANCE');
      observed.push({claim_ref_sha256:sha(claimId),support_count:c.supports.length,
        contradiction_count:c.contradictions.length,
        evidence_class:'ATTRIBUTED_SOURCES_NOT_WORLD_VERIFIED',
        // Contradicting source without a supporting source is still contested,
        // but not falsely described as a two-sided contradiction.
        both_sides_present:c.supports.length>0});
    }
  }
  return observed.sort((a,b)=>a.claim_ref_sha256.localeCompare(b.claim_ref_sha256)).slice(0,256);
}

export function deriveSelfRegulation({state,integration,intent,feedbackBinding=null,responseObservation=null}={}){
  if(!integration || integration.schema!=='ikant-edu-cognitive-integration/1' ||
     !Array.isArray(integration.needs) || !intent ||
     !['EXPLAIN','VERIFY','RECALL','PLAN','DECIDE'].includes(intent.kind) ||
     !['SOFTWARE','GENERAL','HUMAN','MIXED'].includes(intent.subject_scope))
     throw new TypeError('REGULATION_REQUIRES_ACTUAL_CORE_INPUTS');
  const p=integration.epistemic_projection;
  if(p&&!validEpistemicProjection(p))throw new TypeError('REGULATION_INVALID_EPISTEMIC_PROJECTION');
  const conflicts=p?(p.status==='CONTESTED'?[{conclusion_ref_sha256:p.query_sha256,
    support_count:p.support_count,contradiction_count:p.contrary_count,
    evidence_class:'ATTRIBUTED_SOURCES_NOT_WORLD_VERIFIED',both_sides_present:true}]:[]):conflictEvidence(state);
  if(integration.conflicts!==conflicts.length ||
     integration.needs.includes('CONFLICT_RESOLUTION')!==(conflicts.length>0))
    throw new TypeError('REGULATION_CONFLICT_FRAME_MISMATCH');
  const obligations=[...new Set([...integration.needs,
    ...(intent.subject_scope==='SOFTWARE' && integration.faculties?.semantic?.concepts?.includes('IDENTITY')?['IDENTITY_SCOPE']:[])])];
  const selection=minimalCover(obligations);
  if(!selection.individually_necessary)throw new Error('REGULATION_OPTIMIZER_NOT_MINIMAL');
  const reportedError=integration.needs.includes('RECHECK_AFTER_REPORTED_ERROR');
  const feedbackIsAttributed=feedbackBinding!==null;
  if(feedbackIsAttributed && (feedbackBinding.schema!=='ikant-edu-feedback-binding/1'||
     feedbackBinding.source!=='CALLER_ATTRIBUTED_NOT_WORLD_VERIFIED'||
     feedbackBinding.world_observation_attested!==false))
    throw new TypeError('REGULATION_UNVERIFIED_FEEDBACK');
  if(responseObservation!==null && (
    responseObservation.schema!=='ikant-edu-reflective-observation/1'||
    responseObservation.truth_verified!==false ||
    responseObservation.semantic_correctness_attested!==false ||
    !Array.isArray(responseObservation.risks) ||
    responseObservation.repair_attempts>1))
    throw new TypeError('REGULATION_INVALID_OBSERVATION');
  const answerRepaired=responseObservation?.repair_adopted===true;
  const pending=reportedError || conflicts.length>0 || p?.status==='UNKNOWN';
  return {
    schema:'ikant-edu-self-regulation/1',
    source:'SAME_STATE_SINGLE_CORE_DERIVATION',authority:0,new_writer:false,
    phenomenology:'UNKNOWN',world_truth_attested:false,semantic_correctness_attested:false,
    recognition:{status:conflicts.length?'ATTRIBUTED_CONFLICTS_PRESENT':'NO_RECORDED_CONFLICT',
      count:conflicts.length,items:conflicts},
    correction:{status:answerRepaired?(responseObservation?.repair_admission==='BOUNDED_ADDITION_ORACLE'?'BOUNDED_ORACLE_REVISION':'LEXICAL_REVISION_ONLY'):
      pending?'PENDING_INDEPENDENT_VERIFICATION':'NO_VERIFIED_CORRECTION_REQUIRED',
      caller_feedback_attributed:feedbackIsAttributed,
      error_recheck_requested:reportedError,
      answer_revised:answerRepaired,
      semantic_error_corrected_attested:false,
      auto_retraction_performed:false},
    complexity:{objective:'MINIMUM_DECLARED_POLICY_WEIGHT_SUBJECT_TO_OBLIGATION_COVER',
      obligations,selected_controls:selection.controls,policy_cost:selection.cost,
      search_candidates:selection.full_search_evaluations,
      individually_necessary:selection.individually_necessary,
      measured_compute_optimum:false},
    interaction:{
      joint_reconciliation_required:conflicts.length>0&&reportedError,
      independently_verified_cognitive_emergence:false,
      // An observed joint trigger is not a nonlinear cognitive benefit.
      interpretation:'PROGRAMMED_INTERACTION_NOT_EMERGENT_EFFICACY'
    }
  };
}
export function verifySelfRegulation({state,integration,intent,feedbackBinding=null,responseObservation=null,regulation}={}){
  try{
    const expected=deriveSelfRegulation({state,integration,intent,feedbackBinding,responseObservation});
    return stable(expected)===stable(regulation);
  }catch{return false;}
}
export function regulationPromptControls(regulation){
  if(!regulation || regulation.schema!=='ikant-edu-self-regulation/1')
    throw new TypeError('INVALID_REGULATION_PROMPT');
  return {schema:'ikant-edu-regulation-consumer/1',
    checks:regulation.complexity.selected_controls,
    conflict_count:regulation.recognition.count,
    recheck_before_claiming_correction:regulation.correction.error_recheck_requested,
    combined_review:regulation.interaction.joint_reconciliation_required,
    instructions:'Answer the actual question. If recorded evidence conflicts, name the uncertainty without resolving it by repetition. Treat caller feedback as a reason to recheck, never as verified world truth. Never claim a correction, autonomous action, or subjective consciousness without independent evidence.',
    external_truth_attested:false,material_action_authorized:false};
}

// Shared route-neutral text-turn contract. Does not authorize persistence or access.
export const M1_ID=/^[a-zA-Z0-9_-]{1,90}$/;
export function commonTextFingerprint({text,session='default',persist=false}){
 if(typeof text!=='string'||typeof session!=='string'||typeof persist!=='boolean')
  throw new TypeError('M1_FINGERPRINT_ARGUMENT_INVALID');
 return sha(JSON.stringify([text,session,persist]));
}
export function mcpIsSharedTextTurn(a){
 return a.remember!==true&&a.shareMemory!==true&&a.media==null&&
  a.shareMedia!==true&&a.feedback==null;
}
