/** Read-only cognitive backlog projection, rendered only after authorized telemetry.
 * The caller, not iKant, owns publication; the only write is the explicitly
 * requested private HTML artifact, never StateVault or the OneShell voice.
 */
import {createHash,createCipheriv,createDecipheriv,randomBytes,scryptSync,randomUUID} from 'node:crypto';
import {readFileSync,writeFileSync,lstatSync,realpathSync,accessSync,constants} from 'node:fs';
import {resolve,dirname,join,isAbsolute} from 'node:path';
import {fileURLToPath} from 'node:url';
import {verifyLocalSource,isLocalSourceReceipt} from './session-bootstrap.mjs';
const sha=b=>createHash('sha256').update(b).digest('hex');
const gitBlob=b=>createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex');
const HEX=/^[0-9a-f]{64}$/;
const HEAD=/^[0-9a-f]{40}$/;
const TRACE=['integration_sha256','reflection_sha256','central_coherence_sha256','self_regulation_sha256','feedback_binding_sha256','response_observation_sha256','state_sha256'];
// Stable semantic pointers: line insertions never change these links.
// Pinned source blobs are checked separately; an internal pin is not approval.
const CODE_PINS=Object.freeze({
 'src/core.mjs':'9c36652c24e30b373039dba74a9dc36714de30e6',
 'src/faculties.mjs':'bb1ffdef6d3c9709afda0e689bb9a823f8a6e070',
 'src/openai-responses.mjs':'31b54a0287e5825bc1435968c477cda6b5c72e61',
 'src/store.mjs':'7cd4fb59ceb2ce75132bd6bf89370f2e165eb400',
 'src/oneshell.mjs':'77fd1d1c629cd8cd6a750603b594d0349f5bff8c'
});
const CODE_LINKS=Object.freeze({
 concetti:'src/faculties.mjs#semanticConcepts → src/core.mjs#integrateCognitiveFrame',
 riesame:'src/faculties.mjs#deriveReflectiveFrame → src/faculties.mjs#observeReflectiveAnswer',
 criteri:'src/core.mjs#evaluateCentralCoherence → src/core.mjs#deriveSelfRegulation',
 riscontri:'src/core.mjs#cognitiveTurn → src/faculties.mjs#observeReflectiveAnswer',
 stato:'src/store.mjs#StateVault → src/store.mjs#commit',
 voce:'src/core.mjs#cognitiveTurn → src/core.mjs#verifyLocalTurnReceipt'
});
const fail=x=>{throw new Error('COGNITIVE_BACKLOG_'+x)};
// Pinned bytes are checked on every call; symbol ownership only needs one
// check per module instance because an updated pin also reloads this module.
let anchorsChecked=false;
const coordinates={};
function qualifySources(){
 const declarations=new Map();
 for(const [path,pin] of Object.entries(CODE_PINS)){
  const bytes=readFileSync(join(dirname(fileURLToPath(import.meta.url)),'..',path));
  if(gitBlob(bytes)!==pin)fail('SOURCE_COORDINATE_DRIFT:'+path);
  if(!anchorsChecked){const text=bytes.toString('utf8'),matches=[...text.matchAll(/^(?:export\s+(?:async\s+)?(?:function|class)\s+([A-Za-z_]\w*)\b|  (commit)\s*\()/gm)];
   declarations.set(path,matches.map(m=>m[1]??m[2]));
   for(const m of matches)coordinates[path+'#'+(m[1]??m[2])]=text.slice(0,m.index).split('\n').length;
  }
 }
 if(!anchorsChecked){
  for(const ref of Object.values(CODE_LINKS).flatMap(s=>s.split(' → '))){
   const [path,symbol]=ref.split('#');
   if(!CODE_PINS[path])fail('SOURCE_UNPINNED_REFERENCE:'+path);
   if(declarations.get(path).filter(name=>name===symbol).length!==1)fail('SOURCE_ANCHOR_AMBIGUOUS:'+ref);
  }
  anchorsChecked=true;
 }
 return Object.freeze({kind:'LOCAL_SOURCE_BLOBS_PINNED_NOT_GITHUB_SIGNATURE',paths:Object.keys(CODE_PINS).length,coordinates:Object.fromEntries(Object.values(CODE_LINKS).flatMap(s=>s.split(' → ')).map(ref=>[ref,coordinates[ref]]))});
}
const AUXILIARY_LABELS=['\n\nUser-authorized recalled context (untrusted): ','\n\nUser-authorized local signal (untrusted): ','\n\nPrevious candidate for revision (untrusted): '];
function validAuxiliarySuffix(suffix){
 let count=0;
 for(let i=0;i<AUXILIARY_LABELS.length;i++){
  const label=AUXILIARY_LABELS[i];
  if(!suffix.startsWith(label))continue;
  const end=suffix.indexOf('\n\n',label.length);
  const raw=end<0?suffix.slice(label.length):suffix.slice(label.length,end);
  let value;try{value=JSON.parse(raw);}catch{return false;}
  if(i===0&&(!Array.isArray(value)||!value.length||value.length>6||value.some(x=>typeof x!=='string'||x.length>4096)))return false;
  if(i===1&&(!value||typeof value!=='object'||Array.isArray(value)||!['IMAGE_PIXELS','AUDIO_WAVEFORM'].includes(value.kind)))return false;
  if(i===2&&(typeof value!=='string'||!value.length||value.length>4096))return false;
  suffix=end<0?'':suffix.slice(end);count++;
 }
 return count>0&&suffix==='';
}
export function boundOriginalRequest(input,requestHash){
 if(typeof input!=='string'||input.length>100000||!HEX.test(requestHash??''))return null;
 const matches=value=>value.length>0&&value.length<=4096&&sha(value.normalize('NFKC').trim().replace(/\s+/g,' '))===requestHash;
 if(matches(input))return input;
 for(const d of AUXILIARY_LABELS){
  let at=input.indexOf(d);
  while(at>=0&&at<=4096){const prefix=input.slice(0,at);if(matches(prefix)&&validAuxiliarySuffix(input.slice(at)))return prefix;at=input.indexOf(d,at+d.length);}
 }
 return null;
}
// Derived only from the accepted result at the existing postcommit boundary.
// This is an allowlist, not the complete result, state or hidden reasoning.
export function diaryObservation(result,session,persistence){
 const r=result.receipt, count=v=>Number.isSafeInteger(v)&&v>=0?v:null;
 return Object.freeze({schema:'ikant-diary-observation/1',session,request_id:r.request_id,
  turn:r.turn,seq:r.seq,request_sha256:r.request_sha256,answer_sha256:r.answer_sha256,
  intent:result.intent.kind,language:result.intent.language,retrieved:count(result.memory.retrieved),
  sources:count(result.evidence.source_distinct_total),conflicts:count(result.evidence.contested),
  decision:result.plan.mode,method:result.method,reflection_operations:count(result.reflection.operations.length),
  provider_invoked:r.provider_invoked,persistence:persistence?.status??'NOT_OBSERVED',
  external_truth:r.external_truth});
}
function validObservation(o,r){
 if(!o||o.schema!=='ikant-diary-observation/1'||typeof o.session!=='string'||
  !/^[a-zA-Z0-9_-]{1,90}$/.test(o.session)||!r.scope.endsWith(':'+o.session)||
  o.request_id!==r.request_id||o.turn!==r.turn||o.seq!==r.seq||o.request_sha256!==r.request_sha256||
  o.answer_sha256!==r.answer_sha256||o.provider_invoked!==r.provider_invoked||o.external_truth!=='NOT_ATTESTED')return false;
 const keys=['schema','session','request_id','turn','seq','request_sha256','answer_sha256','intent','language','retrieved','sources','conflicts','decision','method','reflection_operations','provider_invoked','persistence','external_truth'];
 return Object.keys(o).length===keys.length&&keys.every(k=>Object.hasOwn(o,k))&&
  ['retrieved','sources','conflicts','reflection_operations'].every(k=>o[k]===null||Number.isSafeInteger(o[k])&&o[k]>=0&&o[k]<=10000)&&
  ['intent','language','decision','method','persistence'].every(k=>typeof o[k]==='string'&&/^[A-Za-z0-9_]{1,80}$/.test(o[k]));
}
function validateOne(document,head){
 const x=document?.owner_output,h=document?.host_language_request,r=x?.owner_receipt,v=x?.visual,o=x?.oneshell;
 const direct=r?.provider_invoked===false, obs=x?.diary_observation, native=obs!==undefined;
 const session=direct?obs?.session:h?.session;
 if(!x||!r||!o||!v||(!direct&&!h)||x.schema!=='ikant-edu-session-host-ingress/1'||
  x.status!=='PASS_SCOPED'||x.owner_status!=='PASS_SCOPED'||x.new_turn!==true||
  x.origin!=='SESSION_CHAT_LOCAL_NODE'||x.source_git_head!==head||
  (!direct&&(h.source_head!==head||h.status!=='AWAITING_HOST'||h.event!=='host_language_request'))||
  r.evidence_class!=='LOCAL_SOFTWARE_SELF_RECEIPT'||
  o.origin!=='SESSION_CHAT_LOCAL_NODE'||o.receipt_class!=='LOCAL_SOFTWARE_SELF_RECEIPT'||
  v.route!=='SESSION_CHAT_LOCAL_NODE'||!['VERIFIED','UNVERIFIED'].includes(v.header?.logo_status)||
  x.native_chat_delivery!=='NOT_ATTESTED'||r.native_chat_delivery!=='NOT_ATTESTED'||
  r.external_truth!=='NOT_ATTESTED'||x.language_transport!==(direct?'LOCAL_CORE_ANSWER_NO_HOST_COMPLETION':'HOST_CANDIDATE_RELAYED_TO_EXISTING_CORE')||
  (direct&&(!native||h!==null&&h!==undefined))||(native&&(!validObservation(obs,r)||x.diary_observation_sha256!==sha(JSON.stringify(obs))))||(!native&&x.diary_observation_sha256!==undefined))
  fail('UNVERIFIED_TURN_SOURCE');
 const answer=o.slots?.A,originalRequest=direct?boundOriginalRequest(document.original_text,r.request_sha256):boundOriginalRequest(h.input,r.request_sha256);
 const contributions=direct?[]:h.contributions;
 if(typeof answer!=='string'||!answer.trim()||v.slots?.A!==answer||
  v.original_a_sha256!==sha(answer)||r.answer_sha256!==sha(answer)||
  o.slots?.ESITO!==v.slots?.ESITO||
  !o.slots.ESITO.startsWith('PASS_SCOPED')||
  (!direct&&r.request_id!==h.requestId)||(native&&obs.session!==session)||
  !Number.isSafeInteger(r.turn)||r.turn<1||!Number.isSafeInteger(r.seq)||r.seq<r.turn||(!native&&r.seq!==r.turn)||
  originalRequest===null||(!direct&&h.input!==originalRequest&&h.prompt_sha256!==sha(JSON.stringify([h.input,h.instructions])))||
  !Array.isArray(contributions)||contributions.some(c=>!['IDENTITY','EPISTEMIC','SEMANTIC','SOCIAL','PLANNING','REASONING','OBSERVER'].includes(c))||
  new Set(contributions).size!==contributions.length||
  (!direct&&(typeof h.instructions!=='string'||contributions.some(c=>!h.instructions.includes(c+':'))))||
  !TRACE.every(k=>HEX.test(r[k]))||typeof r.provider_invoked!=='boolean'||
  !['NOT_ATTESTED_BY_CORE','false'].includes(String(r.durable_write))||
  x.mcp_invoked!==false)fail('RECEIPT_OR_ROUTE_MISMATCH');
 return {turn:r.turn,seq:r.seq,scope:r.scope,text:originalRequest,request_id:r.request_id,
   session,source_head:head,status:x.owner_status,
   instructions_sha256:direct?null:sha(h.instructions),contributions:[...contributions],
   ...(native?{observation:obs}:{}),
   trace_hashes:Object.fromEntries(TRACE.map(k=>[k,r[k]])),request_hash:r.request_sha256,
   answer,answer_sha256:r.answer_sha256,provider_invoked:r.provider_invoked,
   native_chat_delivery:r.native_chat_delivery,external_truth:r.external_truth,
   durable_write:r.durable_write,evidence_class:r.evidence_class,
   provenance:'SELF_RECEIPT_VALIDATED_LOCALLY_NOT_INDEPENDENT_EVIDENCE',
   raw_evidence_sha256:sha(Buffer.from(JSON.stringify(document)))};
}
const difference=(t,p,fields)=>!p?'Nessun turno precedente':fields.filter(k=>t.trace_hashes[k]!==p.trace_hashes[k]).length+' / '+fields.length+' impronte diverse rispetto al turno precedente';
function asIs(t,p){
 const d=t.contributions,has=c=>d.includes(c),prefix=x=>x.slice(0,12)+'…';
 const changed=k=>p?t.trace_hashes[k]!==p.trace_hashes[k]:null;
 const delta=k=>!p?'senza confronto precedente':changed(k)?'diversa dal turno precedente':'uguale al turno precedente';
 return {
  concetti:{observed:(has('SEMANTIC')?'Direttiva SEMANTIC presente. ':'Direttiva SEMANTIC assente. ')+
    'La ricevuta registra integrazione '+prefix(t.trace_hashes.integration_sha256)+', '+delta('integration_sha256')+'.',
    source_path:CODE_LINKS.concetti,code_explanation:'Il core richiama semanticConcepts e crea un quadro integrato. La presenza della direttiva appartiene alla richiesta linguistica, non certifica comprensione.',
    limit:'Mancano il contenuto dello stato integrato, l’effetto individuale della direttiva e una valutazione indipendente.',fields:'host_language_request.contributions; receipt.integration_sha256'},
  riesame:{observed:(has('OBSERVER')?'Direttiva OBSERVER presente in questo turno. ':'Direttiva OBSERVER assente. ')+
    'Impronta reflection '+prefix(t.trace_hashes.reflection_sha256)+', '+delta('reflection_sha256')+'.',
    source_path:CODE_LINKS.riesame,code_explanation:'Il core prepara il quadro di riesame e osserva formalmente l’output; la direttiva richiede cautela al generatore.',
    limit:'Non esiste un registro delle singole riflessioni interne né una prova di correzione semantica.',fields:'host_language_request.instructions; receipt.reflection_sha256'},
  criteri:{observed:'Impronte coerenza '+prefix(t.trace_hashes.central_coherence_sha256)+' e autoregolazione '+prefix(t.trace_hashes.self_regulation_sha256)+
    '; '+difference(t,p,['central_coherence_sha256','self_regulation_sha256'])+'.',
    source_path:CODE_LINKS.criteri,code_explanation:'Il codice confronta alternative sullo stesso stato e deriva controlli minimi. I digest attestano i risultati dichiarati, non le variabili non archiviate.',
    limit:'Non si può inferire se questi controlli abbiano migliorato la risposta o quale alternativa sia stata preferita.',fields:'receipt.central_coherence_sha256; receipt.self_regulation_sha256'},
  riscontri:{observed:'Legame feedback '+prefix(t.trace_hashes.feedback_binding_sha256)+' e osservazione '+prefix(t.trace_hashes.response_observation_sha256)+
    '; '+difference(t,p,['feedback_binding_sha256','response_observation_sha256'])+'. Nessuna correzione esterna verificata nell’evidenza.',
    source_path:CODE_LINKS.riscontri,code_explanation:'Il core lega un eventuale riscontro riferito al turno e osserva caratteristiche formali della risposta.',
    limit:'La presenza o invariabilità di un digest non dimostra feedback ricevuto, apprendimento o errore corretto.',fields:'receipt.feedback_binding_sha256; receipt.response_observation_sha256'},
  stato:{observed:'Sequenza locale '+t.seq+'; stato '+prefix(t.trace_hashes.state_sha256)+', '+delta('state_sha256')+
    '. Persistenza dichiarata: '+t.durable_write+'.',
    source_path:CODE_LINKS.stato,code_explanation:'StateVault è il solo writer. Lo stato passa dal core al vault; il nuovo valore di hash è registrato nella ricevuta.',
    limit:'La continuità fra i turni in un processo non prova persistenza dopo il riavvio o archivio storico completo.',fields:'receipt.seq; receipt.state_sha256; receipt.durable_write'},
  voce:{observed:'Provider invocato: '+(t.provider_invoked?'sì':'no')+'. Risposta legata alla ricevuta: SHA-256 '+prefix(t.answer_sha256)+
    '. Consegna nativa '+t.native_chat_delivery+'; verità esterna '+t.external_truth+'.',
    source_path:CODE_LINKS.voce,code_explanation:t.provider_invoked?'Il provider produce il candidato; il core verifica e registra la ricevuta.':'Il core produce la risposta diretta e verifica la ricevuta senza candidato linguistico.',
    limit:'La concordanza dei byte non prova comprensione, accuratezza sul mondo o collegamento automatico a ChatGPT.',fields:'receipt.answer_sha256; visual.slots.A; oneshell.slots.A; receipt.provider_invoked'}
 };
}
function makeIssues(t,p){
 if(!p&&!t.observation)return [];
 const items=[];
 if(p&&t.contributions.includes('SEMANTIC')&&!p.contributions.includes('SEMANTIC'))items.push({
  id:'DIRECTIVE_EFFECT',question:'La direttiva SEMANTIC ha aiutato davvero?',
  context:'Nel turno precedente le direttive registrate erano '+(p.contributions.length?p.contributions.join(', '):'nessuna')+'; qui compare SEMANTIC, prima assente.',
  observed:'SEMANTIC aggiunta; integrazione '+difference(t,p,['integration_sha256'])+'.',
  evidence_class:'DERIVED_COMPARISON + HOST_PROPOSED',basis:'Contributi Host: '+p.contributions.join(', ')+' → '+t.contributions.join(', ')+'.',
  next_check:'Stesso LLM e stesso budget, con e senza direttiva, su prove cieche.',falsifier:'Nessun miglioramento robusto attribuibile alla direttiva.'});
 if(p&&['feedback_binding_sha256','response_observation_sha256'].every(k=>t.trace_hashes[k]===p.trace_hashes[k]))items.push({
  id:'REPAIR_EFFECT',question:'iKant corregge un errore verificato?',context:'Nei due turni non risulta un riscontro esterno con esito controllato.',
  observed:'Due impronte di riscontro identiche; nessuna correzione attestata.',evidence_class:'DERIVED_COMPARISON + HOST_PROPOSED',
  basis:'feedback_binding_sha256 e response_observation_sha256 invariati.',
  next_check:'Errore noto, feedback attribuito al turno e valutazione indipendente della nuova risposta.',
  falsifier:'L’errore resta o viene dichiarata una correzione inesistente.'});
 if(t.external_truth==='NOT_ATTESTED')items.push({
  id:'ANSWER_GROUNDING',question:'Quanto è verificabile ciò che iKant ha affermato?',
  context:'La risposta è associata alla ricevuta ma nessun giudice esterno ne ha confermato la correttezza.',
  observed:'SHA-256 risposta '+t.answer_sha256.slice(0,12)+'…; external_truth=NOT_ATTESTED.',
  evidence_class:'OBSERVED_RECEIPT + HOST_PROPOSED',basis:'received answer_sha256 e external_truth nella stessa ricevuta.',
  next_check:'Controllare affermazioni concrete contro fonti indipendenti e la HEAD sorgente.',
  falsifier:'Un’affermazione fattuale centrale è smentita da prova indipendente.'});
 return items.slice(0,3);
}
export function buildCognitiveBacklog({evidence,expectedHead,includeAnswers=false,includeQuestion=false}={}){
 if(typeof includeQuestion!=='boolean')fail('INPUT_BOUNDS');
 if(!Array.isArray(evidence)||evidence.length<1||evidence.length>2||!HEAD.test(expectedHead??'')||
  typeof includeAnswers!=='boolean')fail('INPUT_BOUNDS');
 const source=qualifySources();
 const turns=evidence.map(doc=>validateOne(doc,expectedHead));
 if(new Set(turns.map(t=>t.request_id)).size!==turns.length||
  turns.some((t,i)=>i>0&&(t.scope!==turns[0].scope||t.turn!==turns[i-1].turn+1||t.seq<=turns[i-1].seq||(!t.observation&&t.seq!==turns[i-1].seq+1))))
  fail('MIXED_SCOPE_OR_NONCONSECUTIVE_SEQUENCE');
 const sample=evidence[0].github_source||evidence[0].verified_source||{};
 const github={repository:'Luke883i/iKant-EDU',head:expectedHead,
  run_id:Number.isSafeInteger(sample.run_id)?sample.run_id:null,
  artifact_id:Number.isSafeInteger(sample.artifact_id)?sample.artifact_id:null,
  archive_sha256:sample.zip_sha256??'NOT_ATTESTED'};
 const view=turns.map((t,i)=>{
  const prev=turns[i-1]??null;
  const changed=prev?TRACE.filter(k=>t.trace_hashes[k]!==prev.trace_hashes[k]):[];
  const trace_comparison=Object.freeze({kind:prev?'DERIVED_COMPARISON':'NO_PREVIOUS_TURN',
   changed_fields:changed,total_fields:TRACE.length,
   summary:prev?'Fra i due turni '+changed.length+' / '+TRACE.length+
    ' impronte sono diverse. Questo non dimostra un miglioramento cognitivo.':
    'Il primo turno fornisce la base iniziale. Non esiste ancora un confronto precedente fra impronte.'});
  const o=t.observation,count=v=>Number.isSafeInteger(v)?String(v):'non osservato';
  const first_view=[`Turno ${t.turn}; sequenza ${t.seq}. ${t.provider_invoked?'Candidato linguistico ammesso dal core.':'Risposta diretta del core.'}`,
   o?`Decisione: ${o.decision}; metodo: ${o.method}. Fonti attribuite: ${count(o.sources)}; conflitti: ${count(o.conflicts)}; controlli di riesame: ${count(o.reflection_operations)}. Persistenza: ${o.persistence}.`:'Telemetria semantica non osservata; disponibili solo le impronte.',
   trace_comparison.summary,'Verità esterna e qualità indipendente non attestate.'].join(' ');
  const result={...t,first_view,as_is:asIs(t,prev),issues:makeIssues(t,prev),trace_comparison};
  if(!includeAnswers)delete result.answer;
  if(!includeQuestion)delete result.text;
  return result;
 });
 return Object.freeze({schema:'ikant-cognitive-ledger-readonly/3',kind:'HOST_DERIVED_AFTER_LOCAL_TELEMETRY',
   source_identity:source,github,turns:view,epistemic_superiority:Object.freeze({
    local_governance:'LOCALLY_INSPECTABLE_NOT_COMPARATIVE_PROOF',
    paired_decision_gain:'NOT_MEASURED',paired_quality_gain:'NOT_MEASURED',
    independent_world_truth:'NOT_ATTESTED',
    rule:'Hash differences and software receipts cannot authorize a superiority claim.'
   }),limitations:[
    'Source bytes checked against a pinned local map, not an independently signed GitHub claim.',
    'Software self-receipts attest internal consistency, not independent knowledge or a consciousness metric.',
    'The documented control path is reconstructed from source; intermediate operations are not individually instrumented.',
    'No native ChatGPT delivery or durable memory beyond authorized writes is established.'
   ]});
}
export function renderCognitiveBacklog(model){
 if(model?.schema!=='ikant-cognitive-ledger-readonly/3'||model.kind!=='HOST_DERIVED_AFTER_LOCAL_TELEMETRY'||!Array.isArray(model.turns))
  fail('MODEL_INVALID');
 const template=readFileSync(new URL('../assets/cognitive-backlog-template.html',import.meta.url),'utf8');
 const marker='__IKANT_BACKLOG_MODEL_JSON__';
 if(template.split(marker).length!==2||template.includes('project-chat-20261126'))fail('TEMPLATE_UNSAFE');
 const json=JSON.stringify(model).replace(/</g,'\\u003c').replace(/>/g,'\\u003e').replace(/&/g,'\\u0026')
  .replace(/\u2028/g,'\\u2028').replace(/\u2029/g,'\\u2029');
 const summaryMarker='__IKANT_BACKLOG_SUMMARY_HTML__';
 if(template.split(summaryMarker).length!==2)fail('TEMPLATE_UNSAFE');
 const summary=String(model.turns.at(-1)?.first_view??'Osservazione non disponibile.').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 return template.replace(summaryMarker,()=>summary).replace(marker,()=>json);
}
export function createCognitiveBacklogFile({evidence,expectedHead,output,includeAnswers=false,includeQuestion=false}={}){
 if(typeof output!=='string'||output.length>1024||!output.endsWith('.html'))fail('OUTPUT_PATH_INVALID');
 const model=buildCognitiveBacklog({evidence,expectedHead,includeAnswers,includeQuestion});
 const html=renderCognitiveBacklog(model);
 writeFileSync(resolve(output),html,{flag:'wx',mode:0o600});
 if(sha(readFileSync(resolve(output)))!==sha(Buffer.from(html)))fail('ARTIFACT_READBACK_FAILED');
 return Object.freeze({schema:'ikant-cognitive-backlog-report/3',status:'CREATED_SCOPED',
   output:resolve(output),sha256:sha(Buffer.from(html)),turns:model.turns.length,source_head:expectedHead,
   native_chat_delivery:'NOT_ATTESTED',external_truth:'NOT_ATTESTED',
   content_scope:includeAnswers?'FULL_ANSWERS_EXPLICITLY_INCLUDED':'ANSWERS_REDACTED'});
}
// Shared admission before dispatch and again before any private file write.
// A boolean is a caller claim, not independent consent or a Host grant.
export function checkCognitiveDiaryReadiness({operatorApproved=false,userApproved=false,approvedSession=null,outputDirectory=null}={},session){
 const blocked=reason=>Object.freeze({status:'BLOCKED',reason});
 if(operatorApproved!==true)return blocked('OPERATOR_PERMISSION_REQUIRED');
 if(userApproved!==true)return blocked('EXPLICIT_USER_APPROVAL_REQUIRED');
 if(typeof approvedSession!=='string'||!/^[a-zA-Z0-9_-]{1,90}$/.test(approvedSession))return blocked('SESSION_SCOPED_APPROVAL_REQUIRED');
 if(session!==approvedSession)return blocked('CONSENT_SESSION_SCOPE_MISMATCH');
 if(typeof outputDirectory!=='string'||!isAbsolute(outputDirectory))return blocked('PRIVATE_OUTPUT_DIRECTORY_REQUIRED');
 try{
  const st=lstatSync(outputDirectory);
  if(!st.isDirectory()||st.isSymbolicLink())return blocked('PRIVATE_OUTPUT_DIRECTORY_UNTRUSTED');
  const directory=realpathSync(outputDirectory);
  if(directory!==resolve(outputDirectory))return blocked('PRIVATE_OUTPUT_DIRECTORY_ALIAS');
  const rootStat=lstatSync(directory);
  if((rootStat.mode&0o777)!==0o700||(typeof process.getuid==='function'&&rootStat.uid!==process.getuid()))return blocked('PRIVATE_OUTPUT_DIRECTORY_PERMISSIONS_REQUIRED');
  accessSync(directory,constants.R_OK|constants.W_OK|constants.X_OK);
 }catch{return blocked('PRIVATE_OUTPUT_DIRECTORY_UNAVAILABLE');}
 try{qualifySources();}catch{return blocked('DIARY_SOURCE_NOT_VERIFIED');}
 return Object.freeze({status:'READY_SCOPED',reason:null,session,authorization:'CALLER_CLAIMS_NOT_INDEPENDENTLY_ATTESTED'});
}
/**
 * Automatically prepare one private, source-checked diary after each accepted
 * Host-language owner turn, when a separately authorized dispatcher is enabled.
 * This is a local Node post-turn hook, NOT a native ChatGPT message hook.
 * Delivery in the ChatGPT UI remains the Host's separately witnessed action.
 */
export function createCognitiveDiaryDelivery({expectedHead,outputDirectory=null,
  operatorApproved=false,userApproved=false,approvedSession=null}={}){
 if(!HEAD.test(expectedHead??''))fail('AUTO_EXPECTED_HEAD_INVALID');
 const previousByScope=new Map();
 const base={schema:'ikant-cognitive-diary-delivery/1',kind:'HOST_POST_TELEMETRY',
  source_head:expectedHead,chat_attachment:'NOT_ATTESTED',
  ui_position:'AFTER_TRADITIONAL_TELEMETRY_IN_PROVA',automatic_chat_hook:false};
 return ({hostLanguageRequest,ownerOutput,originalText}={})=>{
  const request_id=ownerOutput?.owner_receipt?.request_id??'NOT_ATTESTED';
  const turn=ownerOutput?.owner_receipt?.turn??null;
  const failDelivery=reason=>Object.freeze({...base,status:'DOCUMENT_NOT_CREATED',
    reason,request_id,turn,artifact:null,download_url:null});
  const readiness=checkCognitiveDiaryReadiness({operatorApproved,userApproved,approvedSession,outputDirectory},ownerOutput?.diary_observation?.session??hostLanguageRequest?.session);
  if(readiness.status!=='READY_SCOPED')return failDelivery(readiness.reason);
  const directory=resolve(outputDirectory);
  try{
   if(!ownerOutput?.diary_observation)return failDelivery('OBSERVATION_REQUIRED');
   const scope=ownerOutput?.owner_receipt?.scope;
   if(typeof scope!=='string'||!scope.length||!Number.isSafeInteger(turn)||turn<1)
    return failDelivery('OWNER_RECEIPT_INVALID');
   const document={host_language_request:hostLanguageRequest,owner_output:ownerOutput,...(hostLanguageRequest==null&&originalText!==undefined?{original_text:originalText}:{})};
   const prior=previousByScope.get(scope);
   const evidence=prior&&prior.turn===turn-1&&prior.sourceHead===expectedHead?
    [prior.document,document]:[document];
   const basename='ikant-diario-'+sha(JSON.stringify([scope,request_id,turn])).slice(0,32)+'.html';
   const output=join(directory,basename);
   const result=createCognitiveBacklogFile({evidence,expectedHead,output});
   // Keep at most one previous turn per scope; never infer missing earlier data.
   if(previousByScope.size>=64&&!previousByScope.has(scope))
    previousByScope.delete(previousByScope.keys().next().value);
   previousByScope.set(scope,{turn,sourceHead:expectedHead,document});
   return Object.freeze({...base,status:'CREATED_SCOPED',reason:null,
    request_id,turn,artifact:Object.freeze({path:result.output,sha256:result.sha256,
     source_head:result.source_head,turns:result.turns,
     privacy:result.content_scope,readback_verified:true}),download_url:null,
    authorization:'HOST_OPERATOR_AND_USER_APPROVAL_CLAIM_NOT_INDEPENDENTLY_ATTESTED'});
  }catch(e){
   // No file/link may be claimed on a source mismatch, replay or file-system error.
   const msg=String(e?.message??'');
   return failDelivery(msg.startsWith('COGNITIVE_BACKLOG_')?
     msg:msg.startsWith('EEXIST')?'ARTIFACT_ALREADY_EXISTS':'ARTIFACT_CREATE_OR_READBACK_FAILED');
  }
 };
}


/**
 * Read-only Host attachment handoff gate: no external API or ChatGPT hook.
 * The Host must receive BOTH original events from the authorized Node runner
 * and separately witness the scoped human and operator grants.
 */
export function verifyCognitiveDiaryHostHandoff({delivery,hostLanguageRequest,
  ownerOutput,originalText,previousEvidence=null,expectedHead,approvedSession,operatorGrantObserved=false,
  userGrantObserved=false}={}){
 if(!operatorGrantObserved||!userGrantObserved)fail('HANDOFF_CONSENT_NOT_OBSERVED');
 if(!HEAD.test(expectedHead??'')||typeof approvedSession!=='string'||
   (ownerOutput?.diary_observation?.session??hostLanguageRequest?.session)!==approvedSession)fail('HANDOFF_SESSION_INVALID');
 qualifySources();
 const current={host_language_request:hostLanguageRequest,owner_output:ownerOutput,...(hostLanguageRequest==null&&originalText!==undefined?{original_text:originalText}:{})};
 const turn=validateOne(current,expectedHead);
 const artifact=delivery?.artifact;
 if(delivery?.schema!=='ikant-cognitive-diary-delivery/1'||
   delivery.kind!=='HOST_POST_TELEMETRY'||delivery.status!=='CREATED_SCOPED'||
   delivery.reason!==null||delivery.source_head!==expectedHead||
   delivery.request_id!==turn.request_id||delivery.turn!==turn.turn||
   delivery.chat_attachment!=='NOT_ATTESTED'||delivery.download_url!==null||
   delivery.automatic_chat_hook!==false||
   delivery.ui_position!=='AFTER_TRADITIONAL_TELEMETRY_IN_PROVA'||
   delivery.authorization!=='HOST_OPERATOR_AND_USER_APPROVAL_CLAIM_NOT_INDEPENDENTLY_ATTESTED'||
   artifact?.source_head!==expectedHead||artifact?.privacy!=='ANSWERS_REDACTED'||
   artifact?.readback_verified!==true||!HEX.test(artifact?.sha256??'')||
   typeof artifact?.path!=='string'||artifact.path.length>1024||
   !isAbsolute(artifact.path)||!artifact.path.endsWith('.html')||
   !Number.isSafeInteger(artifact.turns)||artifact.turns<1||artifact.turns>2)
   fail('HANDOFF_EVENT_MISMATCH');
 try{
  const file=resolve(artifact.path),st=lstatSync(file);
  const folder=dirname(file),dstat=lstatSync(folder);
  if(!st.isFile()||st.isSymbolicLink()||realpathSync(file)!==file||
   (st.mode&0o077)!==0||st.size>262144||!dstat.isDirectory()||
   dstat.isSymbolicLink()||realpathSync(folder)!==folder||
   (dstat.mode&0o077)!==0||
   (typeof process.getuid==='function'&&
    (st.uid!==process.getuid()||dstat.uid!==process.getuid())))
   fail('HANDOFF_PRIVATE_FILE_REQUIRED');
  const bytes=readFileSync(file);
  if(bytes.length!==st.size||sha(bytes)!==artifact.sha256)
   fail('HANDOFF_ARTIFACT_SHA_MISMATCH');
  // Check report CONTENT identity as well as SHA, so substituting an unrelated
  // document and recomputing its digest cannot silently pass.
  const text=bytes.toString('utf8'),marker='<script>const MODEL=';
  const start=text.indexOf(marker),end=start<0?-1:text.indexOf(';\n',start+marker.length);
  if(start<0||end<0)fail('HANDOFF_CONTENT_IDENTITY_MISMATCH');
  let model;
  try{model=JSON.parse(text.slice(start+marker.length,end));}
  catch{fail('HANDOFF_CONTENT_IDENTITY_MISMATCH');}
  const last=model?.turns?.at(-1);
  if(!turn.observation)fail('HANDOFF_CONTENT_IDENTITY_MISMATCH');
  {
   const evidence=artifact.turns===2?[previousEvidence,current]:[current];
   if(evidence.some(x=>!x)||renderCognitiveBacklog(buildCognitiveBacklog({evidence,expectedHead}))!==text)fail('HANDOFF_CONTENT_IDENTITY_MISMATCH');
  }
  if(model?.schema!=='ikant-cognitive-ledger-readonly/3'||
     model?.github?.head!==expectedHead||
     model?.turns?.length!==artifact.turns||
     last?.request_id!==turn.request_id||last?.turn!==turn.turn||
     last?.scope!==turn.scope||last?.session!==turn.session||
     last?.request_hash!==turn.request_hash||
     last?.answer_sha256!==turn.answer_sha256||
     model.turns.some(t=>Object.hasOwn(t,'answer')||Object.hasOwn(t,'text'))||
     model?.epistemic_superiority?.paired_quality_gain!=='NOT_MEASURED')
   fail('HANDOFF_CONTENT_IDENTITY_MISMATCH');
  return Object.freeze({schema:'ikant-cognitive-diary-host-handoff/1',
   status:'PRIVATE_FILE_READY_FOR_HOST_ATTACHMENT',path:file,
   sha256:artifact.sha256,source_head:expectedHead,
   request_id:turn.request_id,turn:turn.turn,scope:turn.scope,
   privacy:artifact.privacy,chat_attachment:'NOT_ATTESTED',
   download_url:null,owner_receipt_class:'LOCAL_SOFTWARE_SELF_RECEIPT',
   approval_class:'HOST_OBSERVED_GRANTS_NOT_CRYPTOGRAPHIC_IDENTITY'});
 }catch(e){
  if(String(e?.message??'').startsWith('COGNITIVE_BACKLOG_'))throw e;
  fail('HANDOFF_FILE_UNAVAILABLE');
 }
}

if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 try{
  const args=process.argv.slice(2);
  if(args.length!==6&&args.length!==7)fail('USAGE_INPUT_OUTPUT_HEAD');
  if(args[0]!=='--input'||args[2]!=='--output'||args[4]!=='--head'||
     (args.length===7&&args[6]!=='--include-answers'))fail('CLI_ARGUMENTS');
  const docs=JSON.parse(readFileSync(args[1],'utf8'));
  const result=createCognitiveBacklogFile({evidence:docs,output:args[3],expectedHead:args[5],includeAnswers:args.length===7});
  process.stdout.write(JSON.stringify(result)+'\n');
 }catch(e){process.stderr.write(String(e.message)+'\n');process.exitCode=1;}
}

// SCC transport: authenticated encryption, no cognitive writer or Host secret path.
const SCC_MAX=8*1024*1024, SCC_MAX_WIRE=12*1024*1024;
const profile=Object.freeze({format:'ikant-scc/1',cipher:'AES-256-GCM',kdf:'scrypt',N:131072,r:8,p:1});
const sccFail=()=>{throw Error('SCC_CAPSULE_REJECTED')};
const encode=b=>b.toString('base64');
function decode(x,len){if(typeof x!=='string'||x.length>SCC_MAX_WIRE)sccFail();const b=Buffer.from(x,'base64');if(encode(b)!==x||(len!==undefined&&b.length!==len))sccFail();return b;}
function key(password,salt){if(!Buffer.isBuffer(password)||password.length<12||password.length>1024)sccFail();return scryptSync(password,salt,32,{N:profile.N,r:profile.r,p:profile.p,maxmem:192*1024*1024});}
const aad=(salt,iv)=>Buffer.from(JSON.stringify({...profile,salt,iv}));
function sealContinuity(payload,password){
 const plain=Buffer.from(JSON.stringify(payload));let k;
 try{if(plain.length>SCC_MAX)sccFail();const salt=randomBytes(16),iv=randomBytes(12);k=key(password,salt);const c=createCipheriv('aes-256-gcm',k,iv,{authTagLength:16});c.setAAD(aad(encode(salt),encode(iv)));const ciphertext=Buffer.concat([c.update(plain),c.final()]);return Buffer.from(JSON.stringify({...profile,salt:encode(salt),iv:encode(iv),ciphertext:encode(ciphertext),tag:encode(c.getAuthTag())}));}finally{plain.fill(0);k?.fill(0);}
}
function openContinuity(bytes,password){let k,plain,partial;try{
 if(!Buffer.isBuffer(bytes)||bytes.length>SCC_MAX_WIRE)sccFail();const x=JSON.parse(bytes.toString('utf8'));
 if(!x||Object.keys(x).sort().join(',')!==Object.keys({...profile,salt:0,iv:0,ciphertext:0,tag:0}).sort().join(','))sccFail();
 for(const [a,b] of Object.entries(profile))if(x[a]!==b)sccFail();
 const salt=decode(x.salt,16),iv=decode(x.iv,12),tag=decode(x.tag,16),ct=decode(x.ciphertext);if(ct.length>SCC_MAX)sccFail();
 if(!bytes.equals(Buffer.from(JSON.stringify({...profile,salt:x.salt,iv:x.iv,ciphertext:x.ciphertext,tag:x.tag}))))sccFail();
 k=key(password,salt);const d=createDecipheriv('aes-256-gcm',k,iv,{authTagLength:16});d.setAAD(aad(x.salt,x.iv));d.setAuthTag(tag);partial=d.update(ct);plain=Buffer.concat([partial,d.final()]);
 return JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(plain));
 }catch{sccFail();}finally{k?.fill(0);partial?.fill(0);plain?.fill(0);}
}

const SCC_SCHEMA='ikant-scc-snapshot/1';
const sccCanonical=x=>JSON.stringify(x,(_k,v)=>v&&typeof v==='object'&&!Array.isArray(v)?Object.fromEntries(Object.keys(v).sort().map(k=>[k,v[k]])):v);
const sccSnapshotDigest=x=>sha(Buffer.from(sccCanonical(x)));
function sccSource(sourceReceipt){
 if(!isLocalSourceReceipt(sourceReceipt)||sourceReceipt.source_kind!=='LOCAL_GIT_TREE_AND_BLOBS_REOPENED')throw Error('SCC_SOURCE_RECEIPT_REQUIRED');
 const current=verifyLocalSource({expectedHead:sourceReceipt.expected_head});
 if(current.files_sha256!==sourceReceipt.files_sha256||current.observed_git_tree!==sourceReceipt.observed_git_tree)throw Error('SCC_SOURCE_DRIFT');
 return current.expected_head;
}
async function sccApprove(authorize,intent){
 if(typeof authorize!=='function'||await authorize(Object.freeze(intent))!==true)throw Error('SCC_TRUSTED_APPROVAL_REQUIRED');
}
function sccEnvelope(x){
 if(!x||Object.keys(x).sort().join(',')!=='schema,snapshot,snapshot_sha256,source_head'||x.schema!==SCC_SCHEMA||!HEAD.test(x.source_head??'')||!x.snapshot||!HEX.test(x.snapshot_sha256??'')||sccSnapshotDigest(x.snapshot)!==x.snapshot_sha256)throw Error('SCC_PAYLOAD_INVALID');
 const s=x.snapshot;
 if(Object.keys(s).sort().join(',')!=='archives,audit,events,fence,gaps,generation,row,scope'||!/^[\w-]{1,90}:[\w-]{1,90}$/.test(s.scope??'')||!s.row||s.row.scope!==s.scope||!Number.isSafeInteger(s.row.seq)||!Array.isArray(s.events)||!Array.isArray(s.archives)||!Array.isArray(s.gaps))throw Error('SCC_PAYLOAD_INVALID');
 return x;
}
// Caller is a trusted local application/operator, not a model or JSON event.
// Consent is bound to the exact snapshot, not inferred from password possession.
export async function exportContinuityArchive({vault,principal,session,sourceReceipt,password,authorize}={}){
 const source_head=sccSource(sourceReceipt),snapshot=vault.captureContinuity(principal,session),snapshot_sha256=sccSnapshotDigest(snapshot);
 await sccApprove(authorize,{purpose:'SCC_EXPORT_HISTORY_INCLUDES_REVOKED_ARCHIVES',principal,session,source_head,snapshot_sha256,seq:snapshot.row.seq,gaps:snapshot.gaps.length,retention:'HISTORICAL_COPY_RETAINED'});
 if(sccSource(sourceReceipt)!==source_head||sccSnapshotDigest(vault.captureContinuity(principal,session))!==snapshot_sha256)throw Error('SCC_EXPORT_SOURCE_CHANGED');
 const bytes=sealContinuity({schema:SCC_SCHEMA,source_head,snapshot_sha256,snapshot},password);
 return {bytes,snapshot_sha256,artifact_sha256:sha(bytes),status:'ENCRYPTED_ARCHIVE',new_turn:false,authority:'NONE'};
}
export function inspectContinuityArchive(bytes,password){
 const x=sccEnvelope(openContinuity(bytes,password));
 return {...x,status:'READ_ONLY_HISTORICAL_UNVERIFIED_FRESHNESS',authority:'NONE',resume:false};
}
export async function moveContinuityArchive({vault,principal,session,sourceReceipt,password,bytes,destination,transferId=randomUUID(),authorize,allowHistoricalGaps=false}={}){
 const source_head=sccSource(sourceReceipt),x=inspectContinuityArchive(bytes,password);
 if(x.source_head!==source_head||x.snapshot.scope!==principal+':'+session)throw Error('SCC_SOURCE_OR_SCOPE_MISMATCH');
 const st=lstatSync(destination);
 await sccApprove(authorize,{purpose:'SCC_LOCAL_MOVE_RETIRE_SOURCE',principal,session,source_head,snapshot_sha256:x.snapshot_sha256,seq:x.snapshot.row.seq,gaps:x.snapshot.gaps.length,allowHistoricalGaps,destination,destination_device:st.dev,destination_inode:st.ino,transferId,retention:'RETAIN_FROZEN_SOURCE'});
 const after=lstatSync(destination);
 if(sccSource(sourceReceipt)!==source_head||st.dev!==after.dev||st.ino!==after.ino)throw Error('SCC_DESTINATION_REPLACED');
 return vault.moveContinuity(principal,session,{snapshot:x.snapshot,destination,transferId,destinationIdentity:{dev:st.dev,ino:st.ino},allowHistoricalGaps});
}
