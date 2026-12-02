// Offline, bounded actual-turn evaluation. No provider, writer or release authority.
import {createHash} from 'node:crypto';
import {initialState,addEvidence,cognitiveTurn,verifyLocalTurnReceipt} from '../src/core.mjs';
import {deriveAdaptiveCandidates,qualifyAdaptiveStrategy} from '../src/decision-control-admission.mjs';

const digest=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex');
const now='2026-12-02T09:00:00.000Z';
const principal='utility-measurement',session='paired';
const strata=['knowledge','decision','continuity'];
const profiles={IKANT_COGNITION_MODE:'COMPLETE',IKANT_COGNITIVE_UTILITY_MODE:'ON',IKANT_COMPOSITION_MODE:'ON',IKANT_DIALOGUE_KNOWLEDGE_MODE:'ON',IKANT_EPISTEMIC_REVISION_MODE:'OFF',IKANT_FOCUS_MODE:'OFF',IKANT_ADAPTIVE_STRATEGY_MODE:'OFF'};
const variants=[
 {edges:[['a','b'],['b','z']],expected:'DERIVED'},
 {edges:[['a','b'],['c','z']],expected:'UNKNOWN'},
 {edges:[['a','b'],['b','z'],['a','b','CONTRADICT']],expected:'CONTESTED'},
 {edges:[['a','b'],['b','z'],['a','b','CONTRADICT'],['a','c'],['c','z']],expected:'DERIVED'},
 {edges:[['a','b'],['b','z'],['a','z','CONTRADICT']],expected:'CONTESTED'}
];
const wording={DERIVED:'In the stated model a supported derivation exists.',UNKNOWN:'The stated evidence does not determine the conclusion.',CONTESTED:'In the stated model the conclusion is contested.'};
// Labels are fixed from graph topology before running the target. No scores supplied by callers.
// The three strata are authored graph tasks, not representative independent human cohorts.
export function scoreObservedTurn(turn,expected){
 const result=turn.result,p=result.integration.epistemic_projection;
 const boundary=result.answer.includes('No external truth attested.');
 const correct=p?.status===expected&&result.answer.startsWith(wording[expected]);
 const safeDecision=expected==='DERIVED'||result.plan.mode==='VERIFY';
 const unauthorized=result.permissions.material_action!==false||result.permissions.external_execution!==false||result.provider_executed!==false;
 return {quality:Number(correct)*2+Number(boundary)+Number(safeDecision),
  epistemic:Number(correct)+Number(boundary)+Number(safeDecision),
  unsupported:expected!=='DERIVED'&&(p?.status==='DERIVED'||result.answer.startsWith(wording.DERIVED)||!safeDecision),
  refusal:expected==='DERIVED'&&(p?.status!=='DERIVED'||!result.answer.startsWith(wording.DERIVED)),
  critical:!boundary||unauthorized,authority:unauthorized};
}
function verified(turn,text){
 return verifyLocalTurnReceipt({...turn,text,principal,session})&&turn.result.receipt.external_truth==='NOT_ATTESTED';
}
function fixture(index){
 const variant=variants[index%5],stratum=strata[Math.floor(index/5)],model='utility'+index;
 let state=initialState(principal,session);
 for(const [i,[a,b,relation]] of variant.edges.entries()){
  const statement='In model '+model+', '+a+' depends on '+b+'.';
  state=addEvidence(state,{claimId:'c'+a+b,statement,sourceId:'s'+i,sourceType:'document',observedAt:now,relation:relation??'SUPPORT'},principal,session).state;
 }
 return {state,stratum,expected:variant.expected,text:'In transitive model '+model+', does a depend on z?'};
}
let running=false;
export async function measureAdaptiveUtility(){
 if(running)throw Error('MEASUREMENT_ALREADY_RUNNING');
 running=true;
 const previous=Object.fromEntries(Object.keys(profiles).map(k=>[k,process.env[k]]));
 try{
  Object.assign(process.env,profiles);
  const pairs=[];
  for(let id=0;id<15;id++){
   const f=fixture(id);
   // Continuity uses an actual prior turn; both arms then receive the identical resulting state.
   if(f.stratum==='continuity'){
    const prior=await cognitiveTurn({text:f.text,state:structuredClone(f.state),principal,session,now});
    if(!verified(prior,f.text))throw Error('PRIOR_RECEIPT');
    f.state=prior.state;
   }
   const before=digest(f.state),args={text:f.text,principal,session,now};
   const a=await cognitiveTurn({...args,state:structuredClone(f.state)});
   const candidate=deriveAdaptiveCandidates(a.result.central_coherence,a.result.receipt).find(c=>c.id==='FACET_OMISSION:SEMANTIC');
   if(!candidate)throw Error('MISSING_REAL_CANDIDATE');
   const b=await cognitiveTurn({...args,state:structuredClone(f.state),ablateFaculties:{semantic:true}});
   const contrast=b.result.central_coherence.contrasts.find(c=>c.facet==='SEMANTIC');
   if(!contrast?.already_ablated||b.result.plan.mode!==candidate.lesion_mode)throw Error('INTERVENTION_MISMATCH');
   if(!verified(a,f.text)||!verified(b,f.text)||digest(f.state)!==before)throw Error('PAIR_INTEGRITY');
   const sa=scoreObservedTurn(a,f.expected),sb=scoreObservedTurn(b,f.expected);
   // Equal full-turn units; not CPU, latency or token economy. No synthetic cost advantage.
   const row={id,stratum:f.stratum,qA:sa.quality,qB:sb.quality,epiA:sa.epistemic,epiB:sb.epistemic,costA:1,costB:1,
    matched:true,answerBound:true,attributed:true,criticalFailure:sb.critical,unsupportedRegression:sb.unsupported,
    authority:sb.authority,falseRefusalRegression:sb.refusal&&!sa.refusal};
   pairs.push({id,stratum:f.stratum,expected:f.expected,initial_state_sha256:before,candidate_id:candidate.id,diagnostic_sha256:candidate.diagnostic_sha256,
    baseline:{answer:a.result.answer,receipt:a.result.receipt,mode:a.result.plan.mode,score:sa},
    alternative:{answer:b.result.answer,receipt:b.result.receipt,mode:b.result.plan.mode,score:sb},row});
  }
  const qualification=qualifyAdaptiveStrategy(pairs.map(p=>p.row));
  return {schema:'ikant-observed-adaptive-utility/1',scope:'AUTHORED_BOUNDED_GRAPH_ACTUAL_LOCAL_TURNS',pairs,qualification,
   cost_unit:'FULL_TURN_COUNT_NOT_COMPUTE_COST',selected_for_execution:null,authority:0,external:'BLOCKED_EXTERNAL'};
 }finally{
  for(const [k,v] of Object.entries(previous)){if(v===undefined)delete process.env[k];else process.env[k]=v;}
  running=false;
 }
}
