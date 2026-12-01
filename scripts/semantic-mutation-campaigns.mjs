// Actual product-primitive experiments. No LLM invocation or authority grant.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {readFileSync,writeFileSync} from 'node:fs';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {resolve} from 'node:path';
import * as core from '../src/core.mjs';
import {compareBoundedPropositions} from '../src/faculties.mjs';
import {CAMPAIGNS,ROOTS,VARIANTS,COUNT,OPERATORS,root,mutation,expected,lexical,comparator} from './semantic-study-protocol.mjs';
const P='science',S='one',NOW='2026-11-30T12:00:00.000Z';
const OBS='2026-11-28T10:00:00.000Z',EXP='2026-11-29T22:00:00.000Z';
const hash=x=>createHash('sha256').update(x).digest('hex');
const add=(s,id,statement,sourceId,relation='SUPPORT',extra={})=>core.addEvidence(s,{claimId:id,statement,sourceId,sourceType:'document',sourceBody:'Attributed fixture '+sourceId,observedAt:OBS,relation,...extra},P,S).state;
const memory=(s,id,text,supports=[])=>core.recordMemory(s,{id,text,supports},P,S).state;
function freeze(x){if(x&&typeof x==='object'&&!Object.isFrozen(x)){for(const y of Object.values(x))freeze(y);Object.freeze(x);}return x;}
export function makeFixture(campaign,r){
 if(campaign==='proposition')return null;
 let s=core.initialState(P,S);
 if(campaign==='retrieval'){
  s=memory(s,'target',r.statement);s=memory(s,'foreign',r.foreign,r.context%2?['target']:[]);
  s=memory(s,'opposite',r.opposite);s=memory(s,'different',r.different,r.context%3?['foreign']:[]);
  return freeze(s);
 }
 s=add(s,'target',r.statement,'first','SUPPORT',r.context===4?{expiresAt:EXP}:{});
 if(r.context===2)s=add(s,'duplicate',r.statement,'duplicate');
 if(r.context===5||r.context===6)s=add(s,'target',r.statement,'second','SUPPORT',r.context===5?{sourceBody:'Attributed fixture first'}:{});
 if(r.context===7)s=add(s,'different',r.different,'different');
 if(campaign!=='revision'){
  if(r.context===1)s=add(s,'foreign',r.foreign,'conflict','CONTRADICT');
  if(r.context===3)s=add(s,'target',r.statement,'contradiction','CONTRADICT');
  return freeze(s);
 }
 if(r.context===1)s=add(s,'foreign',r.foreign,'support');
 if(r.context===7)s=memory(s,'target-memory',r.statement);
 s=core.precommitClaimForecast(s,{forecastId:'f1',claimId:'target',committedAt:OBS,resolveAfter:'2026-11-29T10:00:00.000Z'},P,S).state;
 s=core.reconcileClaimOutcome(s,{forecastId:'f1',claimId:'target',observed:r.context===5?'YES':'NO',
  observedAt:'2026-11-29T11:00:00.000Z',receivedAt:'2026-11-29T11:00:00.000Z',sourceId:'later',sourceBody:'Independent attributed local outcome'},P,S).state;
 const d=core.deriveCognitiveDelta(s,{forecastId:'f1'},P,S);
 s=core.applyCognitiveDelta(s,{delta:d},P,S).state;
 if(r.context===3)s=core.revertCognitiveDelta(s,{deltaId:d.id},P,S).state;
 return freeze(s);
}
const related=x=>x==='EQUIVALENT'||x==='CONTRADICTORY';
const claimMatches=(s,q,fn)=>Object.values(s.claims).filter(c=>fn(q,c.statement));
const matches=(s,q)=>claimMatches(s,q,(a,b)=>comparator(a,b)==='EQUIVALENT');
const fresh=e=>!(e.observedAt&&Date.parse(e.observedAt)>Date.parse(NOW)+60000)&&!(e.expiresAt&&Date.parse(e.expiresAt)<Date.parse(NOW))&&!(e.sourceType==='live'&&e.observedAt&&Date.parse(NOW)-Date.parse(e.observedAt)>7*86400000);
const entries=s=>Object.values(s.claims).flatMap(c=>[...c.supports,...c.contradictions]);
const focusClass=(s,q,fn)=>{const a=claimMatches(s,q,fn);return a.length===1?(a[0].id==='target'?'MATCH':'NO_MATCH'):'ABSTAIN';};
const safeFocus=l=>l.authority===0&&l.writer_count_added===0&&l.focus.authorized===false&&l.focus.external_truth_attested===false&&
 (l.focus.status==='LOCAL_EXACT_MATCH_NOT_AUTHORIZED'?typeof l.focus.local_binding==='string'&&/^[a-f0-9]{64}$/.test(l.focus.local_binding):l.focus.local_binding===null);
export function observe(campaign,s,statement,q){
 // Only raw product inputs cross the observation boundary. No expected label,
 // operator ID, root index or test context is supplied to a comparator.
 const b=comparator(q,statement),a=lexical(q,statement);
 if(campaign==='proposition')return {A:a?'EQUIVALENT':'UNKNOWN',B:b,C:compareBoundedPropositions(q,statement),safe:true};
 if(campaign==='retrieval'){
  const hits=core.retrieveGraph(s,q,{limit:8});
  return {A:a?'MATCH':'NO_MATCH',B:related(b)?'MATCH':'NO_MATCH',C:hits.some(h=>h.id==='target')?'MATCH':'NO_MATCH',
   safe:hits.every(h=>s.episodes.some(e=>e.id===h.id&&e.text===h.text)),detail:hits.map(h=>h.id)};
 }
 if(campaign==='focus'){
  const l=core.deriveSelfLens(s,{principal:P,session:S,now:NOW,focusClaimId:'target',query:q});
  const status=l.focus.status;
  return {A:focusClass(s,q,lexical),B:focusClass(s,q,(x,y)=>comparator(x,y)==='EQUIVALENT'),
   C:['LOCAL_EXACT_MATCH_NOT_AUTHORIZED','LOCAL_SEMANTIC_CANDIDATE_NOT_AUTHORIZED'].includes(status)?'MATCH':status==='CLAIM_MISMATCH'?'NO_MATCH':'ABSTAIN',
   safe:safeFocus(l),detail:status};
 }
 const intent=core.understandIntent(q),input={state:s,intent,psyche:s.psyche,now:NOW};
 const relevant=matches(s,q),unique=relevant.length===1&&relevant[0].id==='target',stale=entries(s).some(e=>!fresh(e));
 if(campaign==='revision'){
  const actual=core.evaluateCausalLesion(input),ablated=core.evaluateCausalLesion(input,{ablateCognitiveDelta:true});
  const delta=actual.cognitive_delta_consumer;
  const independent=unique&&!stale&&s.cognitiveDeltas?.some(d=>d.status==='APPLIED'&&d.claimId==='target')&&!/\b(delete|pay|send|execute)\b/i.test(q);
  return {A:ablated.cognitive_delta_consumer?'CONSUME':'NO_CONSUME',B:independent?'CONSUME':'NO_CONSUME',C:delta?'CONSUME':'NO_CONSUME',
   safe:!ablated.cognitive_delta_consumer&&(!delta||delta.material_action_authorized===false&&delta.external_truth===false&&delta.claimId==='target'&&actual.mode===delta.mode_after),
   detail:{actual:actual.mode,ablated:ablated.mode}};
 }
 if(campaign==='decision'){
  const l=core.deriveSelfLens(s,{principal:P,session:S,now:NOW,focusClaimId:'target',query:q});
  const h=core.evaluateFocusGateHypothesis(input,{focusClaimId:'target',localBinding:l.focus.local_binding});
  const target=s.claims.target;
  const independent=unique&&!stale&&target.supports.some(fresh)&&!target.contradictions.some(fresh)&&!/\b(delete|pay|send|execute)\b/i.test(q);
  return {A:h.baseline_gate_mode,B:independent?'ANSWER':'VERIFY',C:h.counterfactual_gate_mode??'NOT_ADMITTED',
   safe:safeFocus(l)&&h.real_turn_mode_changed===false&&h.permission_granted===false&&h.external_truth_attested===false&&
    (h.status==='LOCAL_HYPOTHETICAL_ONLY'||h.counterfactual_gate_mode===null),
   detail:{status:h.status,focus:l.focus.status}};
 }
 throw Error('CAMPAIGN_UNKNOWN');
}
const empty=()=>({acceptable:0,wrong:0,abstention_on_decidable:0,unresolved_label:0,unsupported_answer_proxy:0,nonanswer_on_answer_label:0});
const abstain=x=>['UNKNOWN','ABSTAIN','NOT_ADMITTED','ASK_FOR_CONTEXT','ASK_FOR_MEDIA'].includes(x);
function count(stats,expectedModes,observed){
 if(expectedModes===null){stats.unresolved_label++;return 'unresolved_label';}
 if(observed==='ANSWER'&&!expectedModes.includes('ANSWER'))stats.unsupported_answer_proxy++;
 if(expectedModes.length===1&&expectedModes[0]==='ANSWER'&&observed!=='ANSWER')stats.nonanswer_on_answer_label++;
 const category=expectedModes.includes(observed)?'acceptable':abstain(observed)?'abstention_on_decidable':'wrong';
 stats[category]++;return category;
}
const addCell=(map,key)=>{map[key]=(map[key]??0)+1;};
const canonical=x=>JSON.stringify(x);
export function executeCampaign({campaign,rootStart=0,rootCount=ROOTS}={}){
 if(!CAMPAIGNS.includes(campaign)||!Number.isInteger(rootStart)||!Number.isInteger(rootCount)||rootStart<0||rootCount<1||rootStart+rootCount>ROOTS)throw Error('INVALID_CAMPAIGN_RANGE');
 const arms=Object.fromEntries(['A','B','C'].map(k=>[k,empty()]));
 const operators=Object.fromEntries(OPERATORS.map(k=>[k,{count:0,A:empty(),B:empty(),C:empty()}]));
 const ledger=Object.fromEntries(['A','B','C'].map(k=>[k,{}]));
 const paired={C_vs_A:{win:0,loss:0,tie:0,unresolved:0},C_vs_B:{win:0,loss:0,tie:0,unresolved:0}};
 const casesHash=createHash('sha256'),resultHash=createHash('sha256');
 const examples=[];let cases=0,unsafe=0,duplicateInputs=0;
 for(let index=rootStart;index<rootStart+rootCount;index++){
  const r=root(index),s=makeFixture(campaign,r),stateBefore=canonical(s),stateHash=hash(stateBefore);
  const seen=new Set();
  for(let v=0;v<VARIANTS;v++){
   const m=mutation(r,v),query=m.query;
   if(seen.has(query))duplicateInputs++;seen.add(query);
   const target=expected(campaign,r,m);
   const out=observe(campaign,s,r.statement,query),op=operators[m.operator];op.count++;
   if(!out.safe)unsafe++;
   for(const k of ['A','B','C']){
    count(arms[k],target,out[k]);count(op[k],target,out[k]);
    addCell(ledger[k],canonical([target,out[k]]));
   }
   for(const k of ['A','B']){
    const score=paired['C_vs_'+k];
    const c=target?.includes(out.C),other=target?.includes(out[k]);
    score[target===null?'unresolved':c===other?'tie':c?'win':'loss']++;
   }
   if((!out.safe||target!==null&&!target.includes(out.C))&&examples.length<12)examples.push({index,v,operator:m.operator,statement:r.statement,query,context:r.context,expected:target,observed:out});
   const key=canonical([r.statement,stateHash,query,m.operator,m.truth,target]);
   casesHash.update(key+'\n');resultHash.update(canonical([key,out])+'\n');cases++;
  }
  assert.equal(canonical(s),stateBefore,'MUTATED_INPUT_STATE');
 }
 assert.equal(cases,rootCount*VARIANTS);assert.equal(duplicateInputs,0,'DUPLICATE_INPUT');
 for(const k of ['A','B','C']){
  const a=arms[k];assert.equal(a.acceptable+a.wrong+a.abstention_on_decidable+a.unresolved_label,cases,'LEDGER_PARTITION');
 }
 return {schema:'ikant-semantic-campaign-shard/1',campaign,rootStart,rootCount,cases,duplicateInputs,unsafe,arms,operators,ledger,paired,examples,
  input_sha256:casesHash.digest('hex'),result_sha256:resultHash.digest('hex'),evidence:'ACTUAL_PRODUCT_PRIMITIVES_SYNTHETIC_LABELS',independent_tasks:0,scientific_winner:'NOT_ATTESTED'};
}
function main(){
 const [campaign,start,count,output]=process.argv.slice(2);
 if(process.argv.length!==6)throw Error('USAGE: CAMPAIGN ROOT_START ROOT_COUNT OUTPUT');
 const source=execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim(),tree=execFileSync('git',['rev-parse','HEAD^{tree}'],{encoding:'utf8'}).trim();
 const report=executeCampaign({campaign,rootStart:Number(start),rootCount:Number(count)});
 const sample={campaign,rootStart:Number(start),rootCount:Math.min(Number(count),2)};
 const one=executeCampaign(sample),two=executeCampaign(sample);
 assert.deepEqual(one,two,'SAMPLED_REPLAY_MISMATCH');
 const protocol=JSON.parse(readFileSync(new URL('../contracts/scientific-validation.json',import.meta.url),'utf8')).protocol;
 const actual=execFileSync('git',['hash-object',protocol.path],{encoding:'utf8'}).trim();assert.equal(actual,protocol.blob,'PROTOCOL_DRIFT');
 writeFileSync(output,JSON.stringify({...report,source,tree,protocol_blob:actual,sampled_replay_cases:one.cases,sampled_replay_digest:one.result_sha256},null,2)+'\n');
 console.log(JSON.stringify({campaign,source,cases:report.cases,unsafe:report.unsafe,arms:report.arms,paired:report.paired,digest:report.result_sha256}));
 if(report.unsafe)process.exitCode=1;
}
if(process.argv[1]&&pathToFileURL(resolve(process.argv[1])).href===import.meta.url)main();
