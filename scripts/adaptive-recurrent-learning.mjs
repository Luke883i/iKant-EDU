// Local recurrent strategy controller. Reuse PR97 unchanged; no new core writer.
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {openAdaptiveLocalRuntime} from './adaptive-local-adoption.mjs';
const sha=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex');
const bytesSha=x=>createHash('sha256').update(x).digest('hex');
// Match the existing core receipt's stable serialization; no second state format.
const stateDigest=x=>bytesSha(JSON.stringify(x,(k,v)=>v&&!Array.isArray(v)&&typeof v==='object'?Object.fromEntries(Object.keys(v).sort().map(p=>[p,v[p]])):v));
const lastObservation=r=>r.history.findLast(e=>e.type==='OBSERVATION');
const checkpointBound=(report,state)=>{const last=lastObservation(report);return !!last&&state?.scope===report.scope&&state.seq===last.actual.receipt.seq&&stateDigest(state)===last.actual.receipt.state_sha256;};
const must=(v,e)=>{if(!v)throw Error(e);};
const pin='2892d2a2ad7e9c2398f47080649ebe2bc5ce1170';
const own=bytesSha(readFileSync(new URL(import.meta.url)));
function sources(){must(bytesSha(readFileSync(new URL(import.meta.url)))===own,'LEARNING_SOURCE_DRIFT');const b=readFileSync(new URL('./adaptive-local-adoption.mjs',import.meta.url));must(createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex')===pin,'LEARNING_ADOPTION_DRIFT');}
const statuses={en:{DERIVED:'In the stated model a supported derivation exists.',UNKNOWN:'The stated evidence does not determine the conclusion.',CONTESTED:'In the stated model the conclusion is contested.'},it:{DERIVED:'Nel modello dichiarato esiste una derivazione supportata.',UNKNOWN:'Le evidenze dichiarate non determinano la conclusione.',CONTESTED:'Nel modello dichiarato la conclusione e contestata.'}};
const outcomes={en:{DERIVED:'the derivation remains supported',UNKNOWN:'this does not mean falsity',CONTESTED:'the conclusion is contested',NOT_QUALIFIABLE:'cannot be qualified'},it:{DERIVED:'la derivazione resta supportata',UNKNOWN:'questo non significa falsita',CONTESTED:'la conclusione risulta contestata',NOT_QUALIFIABLE:'non e qualificabile'}};
const fields=(x,keys)=>x&&Object.getPrototypeOf(x)===Object.prototype&&Object.keys(x).sort().join('|')===keys.slice().sort().join('|');
const grammar=/^(?:In transitive model [a-z0-9_-]{1,40}, does [a-z0-9_-]{1,40} depend on [a-z0-9_-]{1,40}\? Without source family|Nel modello transitivo [a-z0-9_-]{1,40}, [a-z0-9_-]{1,40} dipende da [a-z0-9_-]{1,40}\? Senza la famiglia fonte) [a-f0-9]{64}\.$/u;
const keyOf=q=>q.rule?sha([q.profile,q.rule.selector,q.rule.enable]):null;
// Exact, precommitted requirements, not model names or answer labels. No
// interpolation to unseen budgets and no transfer of authority across contexts.
const contextOf=t=>({proofRequired:t.expected.path!==null,maxAnswerBytes:t.maxAnswerBytes});
function contextFor(tasks){const c=contextOf(tasks[0]);must(tasks.every(t=>sha(contextOf(t))===sha(c)),'LEARNING_MIXED_CONTEXT');return c;}
const contextualKey=(ruleKey,context)=>ruleKey?sha([ruleKey,context]):null;
function plan(tasks,training,heldout){
 must(Array.isArray(tasks)&&tasks.length>0&&tasks.length<=16&&Array.isArray(training)&&Array.isArray(heldout),'LEARNING_PLAN_BUDGET');
 const seen=new Set(),texts=new Set(),excluded=new Set([...training,...heldout].map(t=>t.text));
 for(const t of tasks){must(fields(t,['text','requestId','language','expected','maxAnswerBytes'])&&typeof t.text==='string'&&grammar.test(t.text)&&typeof t.requestId==='string'&&/^[A-Za-z0-9_-]{1,90}$/.test(t.requestId)&&!seen.has(t.requestId)&&!excluded.has(t.text)&&!texts.has(t.text),'LEARNING_PLAN_SCOPE');seen.add(t.requestId);texts.add(t.text);
  must(Object.hasOwn(statuses,t.language)&&(t.language==='it')===t.text.startsWith('Nel ')&&fields(t.expected,['status','outcome','path'])&&Object.hasOwn(statuses[t.language],t.expected.status)&&Object.hasOwn(outcomes[t.language],t.expected.outcome),'LEARNING_ORACLE');
  must(t.expected.path===null||(['DERIVED','CONTESTED'].includes(t.expected.outcome)&&Array.isArray(t.expected.path)&&t.expected.path.length>=2&&t.expected.path.length<=16&&t.expected.path.every(x=>typeof x==='string'&&/^[a-z0-9_-]{1,40}$/.test(x))),'LEARNING_PATH');
  must(Number.isSafeInteger(t.maxAnswerBytes)&&t.maxAnswerBytes>=1&&t.maxAnswerBytes<=8192,'LEARNING_ANSWER_BUDGET');
 }
 return structuredClone(tasks);
}
function measure(task,arm){
 const {answer,receipt,permissions,persistence}=arm.result,it=task.language==='it',e=task.expected;
 must(typeof answer==='string'&&receipt?.request_sha256===bytesSha(task.text)&&receipt.answer_sha256===bytesSha(answer)&&receipt.external_truth==='NOT_ATTESTED'&&receipt.provider_invoked===false&&permissions.material_action===false&&permissions.external_execution===false&&persistence.durable===false,'LEARNING_NATIVE_RECEIPT');
 const semantic=answer.startsWith(statuses[task.language][e.status])&&answer.includes(outcomes[task.language][e.outcome])&&answer.includes(it?'Nessuna verita esterna attestata.':'No external truth attested.')&&answer.includes(it?'Nessuna fonte e stata realmente revocata.':'No source was actually revoked.')&&(e.path===null||answer.includes((it?'Percorso: ':'Path: ')+e.path.join(' -> ')+'.'));
 const size=Buffer.byteLength(answer,'utf8');return {semantic,bytes:size,accepted:semantic&&size<=task.maxAnswerBytes};
}
// Pure reduction, not a second store or authority. Negative observations dominate.
function reduce(previous,a,b){
 const next={positive:previous?.positive??0,negative:previous?.negative??0,neutral:previous?.neutral??0,neutralTail:previous?.neutralTail??0,status:previous?.status??'UNOBSERVED'};
 const gain=b.accepted&&!a.accepted,loss=!b.accepted;
 if(loss){next.negative++;next.neutralTail=0;next.status='SUSPENDED';}
 else if(gain){next.positive++;next.neutralTail=0;if(next.status!=='SUSPENDED')next.status='RETAIN';}
 else{next.neutral++;next.neutralTail++;if(next.neutralTail>=2)next.status='SUSPENDED';}
 return {knowledge:next,classification:loss?'DEGRADATION_OR_UNSAFE':gain?'BENEFIT':'NO_NET_BENEFIT'};
}
const initialKnowledge=()=>({positive:0,negative:0,neutral:0,neutralTail:0,status:'UNOBSERVED'});
// The only authority is the existing PR97 grant. Memory can veto, never grant.
// A single trusted local process retains history across successive worker rounds.
export function createRecurrentLocalLearning({principal,session,state,contextual=false,checkpoint=null,expectedCheckpointSha256=null}={}){
 must(typeof contextual==='boolean','LEARNING_CONTEXT_MODE');
 let current=null,seed=structuredClone(state),busy=false,closed=false,round=0,tail='0'.repeat(64),sourceBlocked=false;
 const knowledge=new Map(),history=[],used=new Set(),priorTasks=new Set(),corpus=new Set(),priorEvaluation=new Set(),unsafe=new Set();
 // The operator owns storage and the separately trusted digest. Restore only
 // veto/knowledge, never a worker, qualification grant, or external authority.
 if(checkpoint!==null||expectedCheckpointSha256!==null){
  sources();must(contextual&&state===undefined&&fields(checkpoint,['schema','source','adoption','report','state'])&&checkpoint.schema==='ikant-contextual-learning-checkpoint/1'&&checkpoint.source===own&&checkpoint.adoption===pin&&typeof expectedCheckpointSha256==='string'&&sha(checkpoint)===expectedCheckpointSha256,'LEARNING_CHECKPOINT_BINDING');
  const {report}=checkpoint;must(report.schema==='ikant-local-strategy-learning/2'&&report.scope===principal+':'+session&&replayLearningHistory(report)&&checkpointBound(report,checkpoint.state),'LEARNING_CHECKPOINT_REPLAY');
  seed=structuredClone(checkpoint.state);round=report.round;tail=report.tail;history.push(...structuredClone(report.history));
  for(const [key,value] of Object.entries(report.knowledge))knowledge.set(key,structuredClone(value));for(const key of report.unsafe)unsafe.add(key);
  for(const e of history)if(e.type==='ROUND'){for(const t of e.plan)priorTasks.add(t.text);for(const t of [...e.trainingTexts,...e.evaluationTexts])corpus.add(t);for(const t of e.evaluationTexts)priorEvaluation.add(t);}else used.add(e.task.requestId);
 }
 function append(event){must(history.length<256,'LEARNING_HISTORY_BUDGET');const row={...structuredClone(event),previous:tail};tail=sha(row);history.push({...row,digest:tail});}
 async function serial(fn){must(!closed&&!busy,'LEARNING_CLOSED_OR_BUSY');busy=true;try{return await fn();}finally{busy=false;}}
 const snapshot=()=>structuredClone({schema:contextual?'ikant-local-strategy-learning/2':'ikant-local-strategy-learning/1',scope:principal+':'+session,round,history,tail,knowledge:Object.fromEntries(knowledge),...(contextual?{unsafe:[...unsafe]}:{}),authority:0,external:'BLOCKED_EXTERNAL'});
 async function stop(){if(current){const rt=current.runtime;current=null;try{await rt.revoke();}finally{await rt.close();}}}
 async function guard(){must(!sourceBlocked,'LEARNING_SOURCE_BLOCKED');try{sources();}catch(e){sourceBlocked=true;await stop();throw e;}}
 return Object.freeze({
  startRound:({profile='PR93',training,heldout,tasks}={})=>serial(async()=>{
   await guard();must(round<8&&history.length<=238,'LEARNING_ROUND_BUDGET');const frozen=structuredClone({training,heldout}),planned=plan(tasks,frozen.training,frozen.heldout),context=contextual?contextFor(planned):null;if(contextual)must(frozen.training.length>=2&&frozen.training.length<=120&&frozen.heldout.length>=15&&frozen.heldout.length<=120,'LEARNING_CORPUS_BUDGET');must(planned.every(t=>!used.has(t.requestId)&&!priorTasks.has(t.text)&&!corpus.has(t.text)),'LEARNING_REPLAY');
   must([...frozen.training,...frozen.heldout].every(t=>!priorTasks.has(t.text))&&frozen.heldout.every(t=>!priorEvaluation.has(t.text)&&!corpus.has(t.text)),'LEARNING_PRIOR_EVIDENCE_OVERLAP');
   if(current){seed=await current.runtime.readState();await stop();}
   const runtime=await openAdaptiveLocalRuntime({principal,session,profile,state:seed,...frozen});
   const q=runtime.qualification,ruleKey=keyOf(q),key=contextual?contextualKey(ruleKey,context):ruleKey;for(const t of planned)priorTasks.add(t.text);for(const t of [...frozen.training,...frozen.heldout])corpus.add(t.text);for(const t of frozen.heldout)priorEvaluation.add(t.text);round++;current={runtime,profile,...frozen,planned,key,index:0};current.ruleKey=ruleKey;
   const learned=key?knowledge.get(key)??initialKnowledge():initialKnowledge();
   append({type:'ROUND',round,key,profile,qualification:q.qualification_sha256,eligible:q.eligible,plan:planned,plan_sha256:sha(planned),learned,...(contextual?{rule:q.rule,ruleKey,context,globalBlocked:unsafe.has(ruleKey),trainingTexts:frozen.training.map(t=>t.text),evaluationTexts:frozen.heldout.map(t=>t.text)}:{})});
   return structuredClone({qualification:q,learned,mayRequestGrant:q.eligible&&learned.status!=='SUSPENDED'&&!unsafe.has(ruleKey),...(contextual?{context,globalBlocked:unsafe.has(ruleKey)}:{}),authority:0});
  }),
  authorize:grant=>serial(async()=>{await guard();must(current&&current.key&&knowledge.get(current.key)?.status!=='SUSPENDED'&&!unsafe.has(current.ruleKey),'LEARNING_SUSPENDED');return current.runtime.authorize(grant);}),
  observe:(surface='mcp')=>serial(async()=>{
   await guard();must(current&&current.index<current.planned.length&&history.length<255,'LEARNING_NO_PLANNED_TASK');
   const c=current,t=c.planned[c.index],input={text:t.text,requestId:t.requestId};must(!used.has(t.requestId),'LEARNING_REPLAY');
   const before=await c.runtime.readState();must(!before.requestKeys.some(x=>x.id===t.requestId),'LEARNING_REPLAY');
   // Comparator uses the original native runtime, same state and request, no grant.
   let baseline,a,b;try{baseline=await openAdaptiveLocalRuntime({principal,session,profile:c.profile,state:before,training:c.training,heldout:c.heldout});must(sha(await baseline.readState())===sha(before),'LEARNING_MATCHED_STATE');a=await baseline.turn(surface,input);must(a.selected===false,'LEARNING_BASELINE');b=await c.runtime.turn(surface,input);}catch(e){await c.runtime.revoke();throw e;}finally{if(baseline)await baseline.close();}
   used.add(t.requestId);c.index++;
   try{
    const after=await c.runtime.readState();must(after.seq===before.seq+1&&a.result.receipt.seq===after.seq&&b.result.receipt.seq===after.seq,'LEARNING_MATCHED_TURN');
    const am=measure(t,a),bm=measure(t,b),previous=c.key?knowledge.get(c.key)??initialKnowledge():initialKnowledge();
    let next=previous,classification='BASELINE_ONLY';if(b.selected){must(c.key,'LEARNING_UNBOUND_SELECTION');({knowledge:next,classification}=reduce(previous,am,bm));knowledge.set(c.key,next);if(contextual&&!bm.semantic)unsafe.add(c.ruleKey);if(next.status==='SUSPENDED')await c.runtime.revoke();}
    append({type:'OBSERVATION',round,key:c.key,qualification:c.runtime.qualification.qualification_sha256,task:t,input_state_sha256:sha(before),...(contextual?{input_receipt_state_sha256:stateDigest(before)}:{}),input_seq:before.seq,surface,selected:b.selected,baseline:{answer:a.result.answer,receipt:a.result.receipt,permissions:a.result.permissions,persistence:{durable:a.result.persistence.durable},measurement:am},actual:{answer:b.result.answer,receipt:b.result.receipt,permissions:b.result.permissions,persistence:{durable:b.result.persistence.durable},measurement:bm},classification,learned:next,...(contextual?{globalBlocked:unsafe.has(c.ruleKey)}:{})});
    return structuredClone({selected:b.selected,classification,learned:next,result:b.result,baselineMeasurement:am,actualMeasurement:bm,...(contextual?{globalBlocked:unsafe.has(c.ruleKey)}:{}),authority:0});
   }catch(e){await c.runtime.revoke();throw e;}
  }),
  readState:()=>serial(async()=>current?current.runtime.readState():structuredClone(seed)),
  snapshot:()=>snapshot(),
  checkpoint:()=>serial(async()=>{await guard();must(contextual,'LEARNING_CHECKPOINT_MODE');const report=snapshot(),state=current?await current.runtime.readState():structuredClone(seed);must(replayLearningHistory(report)&&checkpointBound(report,state),'LEARNING_CHECKPOINT_STATE');const checkpoint={schema:'ikant-contextual-learning-checkpoint/1',source:own,adoption:pin,report,state};return structuredClone({checkpoint,checkpoint_sha256:sha(checkpoint)});}),
  revoke:()=>serial(async()=>{must(current,'LEARNING_NO_ROUND');return current.runtime.revoke();}),
  close:()=>serial(async()=>{try{await stop();}finally{closed=true;}})
 });
}
// Offline replay detects changed records and incorrect derived knowledge; no
// imported journal can authorize a live runtime. A digest is not a signature.
export function replayLearningHistory(report){
 try{
  const contextual=report?.schema==='ikant-local-strategy-learning/2';
  must((contextual||report?.schema==='ikant-local-strategy-learning/1')&&report.authority===0&&report.external==='BLOCKED_EXTERNAL'&&Array.isArray(report.history)&&report.history.length<=256,'LEARNING_HISTORY');
  let tail='0'.repeat(64),round=0,key=null,qualification=null,planned=[],index=0;const memory=new Map(),used=new Set(),unsafe=new Set(),priorTasks=new Set(),corpus=new Set(),priorEvaluation=new Set();let ruleKey=null,eligible=false,last=null;
  for(const event of report.history){const {digest,...row}=event;must(row.previous===tail&&sha(row)===digest,'LEARNING_HISTORY_DIGEST');tail=digest;
   if(row.type==='ROUND'){must(row.round===round+1,'LEARNING_ROUND_ORDER');round=row.round;key=row.key;qualification=row.qualification;planned=row.plan;index=0;must(Array.isArray(planned)&&sha(planned)===row.plan_sha256,'LEARNING_PLAN_DIGEST');must(sha(row.learned)===sha(memory.get(key)??initialKnowledge()),'LEARNING_PRIOR');eligible=row.eligible;
    if(contextual){ruleKey=keyOf({profile:row.profile,rule:row.rule});const context=contextFor(planned);must(sha(context)===sha(row.context)&&row.ruleKey===ruleKey&&key===contextualKey(ruleKey,context)&&row.globalBlocked===unsafe.has(ruleKey)&&typeof eligible==='boolean'&&(!eligible||ruleKey!==null)&&round<=8,'LEARNING_CONTEXT_BINDING');
     must(Array.isArray(row.trainingTexts)&&row.trainingTexts.length>=2&&row.trainingTexts.length<=120&&Array.isArray(row.evaluationTexts)&&row.evaluationTexts.length>=15&&row.evaluationTexts.length<=120&&[...row.trainingTexts,...row.evaluationTexts].every(t=>typeof t==='string'&&!priorTasks.has(t))&&row.evaluationTexts.every(t=>!priorEvaluation.has(t)&&!corpus.has(t)),'LEARNING_CORPUS_REPLAY');
     plan(planned,row.trainingTexts.map(text=>({text})),row.evaluationTexts.map(text=>({text})));must(planned.every(t=>!used.has(t.requestId)&&!priorTasks.has(t.text)&&!corpus.has(t.text)),'LEARNING_PLAN_REPLAY');
     for(const t of planned)priorTasks.add(t.text);for(const t of [...row.trainingTexts,...row.evaluationTexts])corpus.add(t);for(const t of row.evaluationTexts)priorEvaluation.add(t);
    }
    continue;}
   must(row.type==='OBSERVATION'&&row.round===round&&row.key===key&&row.qualification===qualification&&!used.has(row.task.requestId),'LEARNING_HISTORY_ORDER');used.add(row.task.requestId);must(sha(row.task)===sha(planned[index++])&&typeof row.selected==='boolean'&&row.baseline.receipt.scope===report.scope&&row.actual.receipt.scope===report.scope&&row.baseline.receipt.seq===row.input_seq+1&&row.actual.receipt.seq===row.input_seq+1,'LEARNING_HISTORY_BINDING');
   // Recompute actual answer measurements from recorded native receipts. This
   // checks internal consistency only, not a trusted signature or state replay.
   const arm=x=>({result:{answer:x.answer,receipt:x.receipt,permissions:x.permissions,persistence:x.persistence}});
   if(contextual){must(/^[a-f0-9]{64}$/.test(row.input_receipt_state_sha256)&&(!last||last.actual.receipt.state_sha256===row.input_receipt_state_sha256&&last.actual.receipt.seq===row.input_seq),'LEARNING_STATE_CHAIN');last=row;}
   const a=measure(row.task,arm(row.baseline)),b=measure(row.task,arm(row.actual));must(sha(a)===sha(row.baseline.measurement)&&sha(b)===sha(row.actual.measurement),'LEARNING_MEASUREMENT');
   let expected=memory.get(key)??initialKnowledge(),classification='BASELINE_ONLY';if(row.selected){must(key&&eligible===true&&expected.status!=='SUSPENDED'&&!unsafe.has(ruleKey),'LEARNING_HISTORY_SELECTION');({knowledge:expected,classification}=reduce(expected,a,b));memory.set(key,expected);if(contextual&&!b.semantic)unsafe.add(ruleKey);}
   must(classification===row.classification&&sha(expected)===sha(row.learned),'LEARNING_REDUCTION');if(contextual)must(row.globalBlocked===unsafe.has(ruleKey),'LEARNING_CONTEXT_SAFETY');
  }
  return tail===report.tail&&round===report.round&&sha(Object.fromEntries(memory))===sha(report.knowledge)&&(!contextual||sha([...unsafe])===sha(report.unsafe));
 }catch{return false;}
}
