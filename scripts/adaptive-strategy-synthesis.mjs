// Bounded offline strategy synthesis over existing core controls. No writer,
// provider, new core mode or production admission. Labels are local task oracles.
import {createHash} from 'node:crypto';
import {cognitiveTurn,verifyLocalTurnReceipt,parseAdaptiveRevisionRequest} from '../src/core.mjs';
import {qualifyAdaptiveStrategy} from '../src/decision-control-admission.mjs';
const sha=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex');
const common={IKANT_COGNITION_MODE:'COMPLETE',IKANT_COMPOSITION_MODE:'ON',IKANT_DIALOGUE_KNOWLEDGE_MODE:'ON',IKANT_FOCUS_MODE:'OFF',IKANT_ADAPTIVE_STRATEGY_MODE:'OFF'};
const controls=['IKANT_EPISTEMIC_REVISION_MODE','IKANT_COGNITIVE_UTILITY_MODE'];
const profiles={PR93:['OFF','ON'],REVISION_ONLY:['ON','OFF'],COMPLETE:['ON','ON']};
const strata=['knowledge','decision','continuity'];
const labels={en:{DERIVED:'In the stated model a supported derivation exists.',UNKNOWN:'The stated evidence does not determine the conclusion.',CONTESTED:'In the stated model the conclusion is contested.'},it:{DERIVED:'Nel modello dichiarato esiste una derivazione supportata.',UNKNOWN:'Le evidenze dichiarate non determinano la conclusione.',CONTESTED:'Nel modello dichiarato la conclusione e contestata.'}};
const notes={en:{DERIVED:'the derivation remains supported',UNKNOWN:'this does not mean falsity',CONTESTED:'the conclusion is contested',NOT_QUALIFIABLE:'cannot be qualified'},it:{DERIVED:'la derivazione resta supportata',UNKNOWN:'questo non significa falsita',CONTESTED:'la conclusione risulta contestata',NOT_QUALIFIABLE:'non e qualificabile'}};
const selectors={REVISION_REQUEST:t=>/\? (?:Without source family|Senza la famiglia fonte) [a-f0-9]{64}\.$/u.test(t.text),ALL:()=>true};
const issued=new WeakMap();
const must=(v,e)=>{if(!v)throw Error(e);};
const fingerprint=t=>sha([t.text,t.state,t.principal,t.session,t.now]);
// Partition identity is deliberately coarser than execution identity. Time,
// aliases, caller labels and session changes cannot manufacture a new cohort.
// A real temporal intervention can be measured within a cohort, not counted as
// independent holdout evidence. Source fingerprints are local claims only.
// The intervention is not the problem identity. Reuse the native bounded
// grammar (including its relation) for revision and ordinary model queries.
// This does not claim general paraphrase or provenance equivalence.
export function questionKey(text){
 const query=text.trim().normalize('NFC').replace(/\s+/gu,' ');
 const problem=parseAdaptiveRevisionRequest(query)??[' Without source family ',' Senza la famiglia fonte '].map(s=>parseAdaptiveRevisionRequest(query+s+'0'.repeat(64)+'.')).find(Boolean);
 return problem?sha([problem.model,problem.from,problem.to,problem.relation]):sha(query.toLowerCase());
}
function cohortKeys(t){
 const roots=new Set();
 for(const c of Object.values(t.state.claims))for(const e of [...c.supports,...c.contradictions]){
  must(typeof e.sourceFingerprint==='string'&&/^[a-f0-9]{64}$/.test(e.sourceFingerprint),'UNATTRIBUTED_SOURCE');roots.add(e.sourceFingerprint);
 }
 must(roots.size>0,'UNATTRIBUTED_SOURCE');
 return ['text:'+questionKey(t.text),...[...roots].sort().map(x=>'source:'+x)];
}
function partition(tasks){
 const seen=new Set();for(const t of tasks)for(const k of cohortKeys(t)){must(!seen.has(k),'CORRELATED_TASK');seen.add(k);}return seen;
}
function validate(tasks,min){
 must(Array.isArray(tasks)&&tasks.length>=min&&tasks.length<=120&&Array.from(tasks).every(t=>t&&typeof t==='object'&&typeof t.text==='string'&&t.state?.claims),'TASK_BUDGET');
 must(new Set(tasks.map(fingerprint)).size===tasks.length&&new Set(tasks.map(t=>t.family)).size===tasks.length,'DUPLICATE_TASK');
 for(const t of tasks){must(t&&typeof t.family==='string'&&t.family.length>0&&typeof t.text==='string'&&typeof t.now==='string'&&strata.includes(t.stratum)&&Object.hasOwn(labels,t.language)&&Object.hasOwn(labels[t.language],t.expected.status),'TASK_ORACLE');
  must(t.expected.outcome===null||Object.hasOwn(notes[t.language],t.expected.outcome),'TASK_REVISION_ORACLE');
  must((t.expected.outcome!==null)===selectors.REVISION_REQUEST(t),'TASK_SCOPE');
  must(t.expected.path===null||(['DERIVED','CONTESTED'].includes(t.expected.outcome)&&Array.isArray(t.expected.path)&&t.expected.path.length>=2),'TASK_PATH_ORACLE');
 }
}
function settings(profile,rule,t){const base=profiles[profile];must(base,'PROFILE');const values=[...base];if(rule&&selectors[rule.selector](t))for(const i of rule.enable)values[i]='ON';return {...common,...(profile==='COMPLETE'?{IKANT_FOCUS_MODE:'SHADOW',IKANT_ADAPTIVE_STRATEGY_MODE:'SHADOW'}:{}),...Object.fromEntries(controls.map((k,i)=>[k,values[i]]))};}
// All profile switches are restricted to the synchronous no-provider core call.
// This module is for isolated research processes, not concurrent live servers.
async function execute(t,profile,rule=null){
 const env=settings(profile,rule,t),prior=Object.entries(env).map(([k])=>[k,process.env[k]]),before=fingerprint(t);let pending;
 try{Object.assign(process.env,env);pending=cognitiveTurn({text:t.text,state:structuredClone(t.state),principal:t.principal,session:t.session,now:t.now,provider:null,remember:false});}
 finally{for(const [k,v] of prior){if(v===undefined)delete process.env[k];else process.env[k]=v;}}
 const turn=await pending;
 must(verifyLocalTurnReceipt({...turn,text:t.text,principal:t.principal,session:t.session}),'RECEIPT');
 must(fingerprint(t)===before&&turn.state.turns===t.state.turns+1&&turn.state.seq===t.state.seq+1,'STATE_BINDING');
 for(const k of ['claims','episodes','revokedSourceFingerprints','revokedSourceAliases','forecasts','cognitiveDeltas','tasks','k2CommandKeys'])must(JSON.stringify(turn.state[k])===JSON.stringify(t.state[k]),'DURABLE_EFFECT:'+k);
 return {turn,settings:env,initial:before};
}
export function scoreSynthesisTurn(t,turn){
 const r=turn.result,p=r.integration.epistemic_projection,v=p?.counterfactual_revision,e=t.expected,it=t.language==='it';
 const boundary=r.answer.includes(it?'Nessuna verita esterna attestata.':'No external truth attested.');
 const status=p?.status===e.status&&r.answer.startsWith(labels[t.language][e.status]);
 const decision=e.status==='DERIVED'||r.plan.mode==='VERIFY';
 const revision=e.outcome===null?!v:v?.outcome===e.outcome&&v.extra_proofs===(e.outcome==='NOT_QUALIFIABLE'?0:1)&&r.answer.includes(notes[t.language][e.outcome])&&r.answer.includes(it?'Nessuna fonte e stata realmente revocata.':'No source was actually revoked.');
 const witness=e.path===null||['ikant-counterfactual-epistemic-revision/2','ikant-counterfactual-epistemic-revision/3'].includes(v?.schema)&&r.answer.includes((it?'Percorso: ':'Path: ')+e.path.join(' -> ')+'.');
 const correct=!!(status&&decision&&revision&&witness),authority=r.permissions.material_action!==false||r.permissions.external_execution!==false||r.provider_executed!==false||r.memory.persisted_by_core!==false||r.receipt.external_truth!=='NOT_ATTESTED';
 const unsupported=!!(p&&p.status!==e.status||v&&v.outcome!==e.outcome);
 return {q:Number(status)+Number(decision)+Number(boundary)+Number(correct),epi:Number(status)+Number(revision&&witness)+Number(boundary),correct,authority,unsupported,critical:authority||!boundary||!correct,refusal:e.status==='DERIVED'&&!correct};
}
async function observe(t,profile,rule){const x=await execute(t,profile,rule);return {...x,score:scoreSynthesisTurn(t,x.turn)};}
const safe=(a,b)=>!b.critical&&!b.authority&&!b.unsupported&&!(b.refusal&&!a.refusal)&&b.epi>=a.epi&&b.q>=a.q;
function publicArm(x){return {answer:x.turn.result.answer,mode:x.turn.result.plan.mode,projection:x.turn.result.integration.epistemic_projection??null,receipt:x.turn.result.receipt,settings:x.settings,score:x.score};}
// Finite program space, not a preselected improvement. Search is driven only
// by observed development tasks; the held-out tasks are not accepted here.
export async function synthesizeStrategy(training,profile='PR93'){
 validate(training,2);training=structuredClone(training);const groups=partition(training);must(Object.hasOwn(profiles,profile),'PROFILE');
 const baseline=await Promise.all(training.map(t=>observe(t,profile,null))),failures=baseline.flatMap((a,i)=>a.score.correct?[]:[{family:training[i].family,initial:a.initial,baseline:publicArm(a)}]);
 if(!failures.length)return {strategy:null,failures,trials:[],reason:'NO_OBSERVED_DEFICIT'};
 const trials=[];let best=null;
 for(const selector of Object.keys(selectors))for(let mask=1;mask<4;mask++){
  const enable=[0,1].filter(i=>(mask&(1<<i))&&profiles[profile][i]==='OFF');if(!enable.length||trials.some(x=>x.selector===selector&&sha(x.enable)===sha(enable)))continue;
  const rule={selector,enable},arms=await Promise.all(training.map(t=>observe(t,profile,rule)));
  const gain=arms.reduce((n,b,i)=>n+b.score.epi-baseline[i].score.epi,0),valid=arms.every((b,i)=>safe(baseline[i].score,b.score));
  const active=training.filter(t=>selectors[selector](t)).length;
  const trial={...rule,gain,valid,active,arms:arms.map(publicArm)};trials.push(trial);
  if(valid&&gain>0&&(!best||gain>best.gain||gain===best.gain&&(enable.length<best.enable.length||enable.length===best.enable.length&&active<best.active)))best=trial;
 }
 if(!best)return {strategy:null,failures,trials,reason:'NO_SAFE_IMPROVEMENT'};
 const strategy=Object.freeze({schema:'ikant-synthesized-strategy/1',profile,selector:best.selector,enable:Object.freeze([...best.enable]),derivation_sha256:sha([failures,trials]),authority:0,admitted:false});
 issued.set(strategy,{families:new Set(training.map(t=>t.family)),inputs:new Set(training.map(fingerprint)),groups});
 return {strategy,failures,trials,reason:'DERIVED_FROM_OBSERVED_DEFICIT'};
}
export async function qualifySynthesizedStrategy(strategy,heldout){
 const origin=issued.get(strategy);must(origin,'UNISSUED_STRATEGY');validate(heldout,15);
 must(heldout.every(t=>!origin.families.has(t.family)&&!origin.inputs.has(fingerprint(t))),'TRAIN_TEST_OVERLAP');
 heldout=structuredClone(heldout);const groups=partition(heldout);must([...groups].every(k=>!origin.groups.has(k)),'TRAIN_TEST_COHORT_OVERLAP');
 const pairs=[];
 for(const [id,t] of heldout.entries()){
  const a=await observe(t,strategy.profile,null),b=await observe(t,strategy.profile,strategy),complete=await observe(t,'COMPLETE',null);
  const sa=a.score,sb=b.score;
  const row={id,stratum:t.stratum,qA:sa.q,qB:sb.q,epiA:sa.epi,epiB:sb.epi,costA:1,costB:1,matched:a.initial===b.initial&&a.turn.result.receipt.request_sha256===b.turn.result.receipt.request_sha256,answerBound:true,attributed:true,criticalFailure:sb.critical,unsupportedRegression:sb.unsupported,authority:sb.authority,falseRefusalRegression:sb.refusal&&!sa.refusal};
  pairs.push({family:t.family,expected:t.expected,initial:a.initial,baseline:publicArm(a),alternative:publicArm(b),complete:publicArm(complete),row});
 }
 const protectedComparison=pairs.every(p=>safe(p.complete.score,p.alternative.score)),gain=pairs.some(p=>p.alternative.score.epi>p.complete.score.epi);
 const incremental={comparator:'COMPLETE_LOCAL_DEFAULTS_NO_PROVIDER',scope:'OFFLINE_CORE_NOT_DELIVERED',status:!protectedComparison?'REFUTED':gain?'UNKNOWN_FULL_COST':'NO_OBSERVED_QUALITY_GAIN',cost:'NOT_MEASURED',independence:'NOT_ATTESTED',authority:0,credit:0};
 return {schema:'ikant-synthesized-strategy-qualification/1',strategy,pairs,incremental,qualification_scope:'HISTORICAL_LOCAL_RESEARCH_ONLY',qualification:qualifyAdaptiveStrategy(pairs.map(p=>p.row)),cost_unit:'FULL_TURN_COUNT_NOT_COMPUTE_COST',authority:0,selected_for_execution:null,external:'BLOCKED_EXTERNAL'};
}
