// Local recurrent strategy controller. Reuse PR97 unchanged; no new core writer.
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {openAdaptiveLocalRuntime,canonicalAttributedAnswer} from './adaptive-local-adoption.mjs';
import {parseAdaptiveRevisionRequest} from '../src/core.mjs';
import {questionKey} from './adaptive-strategy-synthesis.mjs';
const sha=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex');
const bytesSha=x=>createHash('sha256').update(x).digest('hex');
// Match the existing core receipt's stable serialization; no second state format.
const stateDigest=x=>bytesSha(JSON.stringify(x,(k,v)=>v&&!Array.isArray(v)&&typeof v==='object'?Object.fromEntries(Object.keys(v).sort().map(p=>[p,v[p]])):v));
const lastObservation=r=>r.history.findLast(e=>e.type==='OBSERVATION');
const checkpointBound=(report,state)=>{const last=lastObservation(report);return !!last&&state?.scope===report.scope&&state.seq===last.actual.receipt.seq&&stateDigest(state)===last.actual.receipt.state_sha256;};
const must=(v,e)=>{if(!v)throw Error(e);};
const roundBudgetAvailable=(round,history)=>round<8&&history.length<=238;
const pin='ee513e1dac316f6b89f426daa1ff2e6ed3d270c1';
const methodPredecessors=Object.freeze([{source:'9158cf29af3431f90614486e3b3eab635f2280df8e7def4d1b4b3b3f8668a1b5',adoption:'ffcf9da06da1844794586faf98967ceffb9b7c69'},{source:'4fb96ea6ad1f79e8730999a3e4f9a2a4f362b7fbf108688f9e8169036dfe2f5e',adoption:'3ff1112a2d092c3d6ef0ebf3e5ab5b4c79e617f2'},{source:'34299a7361b092bec65a034f468c05f4c27cb3e596c5885f3a9dcb1282a28941',adoption:'657812f64b8705163b34583f11cf782db5d7543a'},{source:'a335b87f1abdb5146236e1f02fd75af1fb8ecd2208636a83c96dd4c4a6dae85e',adoption:'393fb76ff80b07111e01280e083ab3ce92f2ec3a'},{source:'a026e6de32ea9897b99694f9d27f5f488fdd75382111ec8349e861e5553defd8',adoption:'036de6e2819106e39256db0b5f3c3a0457478b70'},{source:'43925c35394f93a179721b572de8404febbd7a3be973d789353e9d4f9e110325',adoption:'4fc8d914458163a4c1024acce349c23f03c6d734'},{source:'b638bd8de03eb2e0825416e93bd1a235923d7bafb94c1d6da55ebabd06b6ed28',adoption:'068ce102e19cde550d9a6c7c6b2ed6698930f0a8'},{source:'307d19e3eaf32c1103e91e1e193457fe1126017de2d7a2a3271596a1f0c9df4e',adoption:'efee2c6dbf4c92006805186ac348c416ca857097'},{source:'0ec08e34041f12cf33c3d0b8b5bfbcbe6c8f0ae2c981e98252e2683334acbcbc',adoption:'8b3e97a25b3de7be7d9d23a6340fcb5d65483b59'},{source:'c8a449fbb94ef08e63ebd922a6dc9c0a0628f4525b7f598524dbba9b270ceeee',adoption:'9ca419d9e9f50f64eab02c18dfb6ddfa21807e50'},{source:'3d385ef9b468745947cec35be606198f1e62c07ec1daf934b606c4346de36f58',adoption:'d285d7f097de92eef69f98c4d45729f747e3aeb1'},{source:'2db6b0b40b17c21a21800f64b6ef72ffad797c0f5dbaea73ab6f5f7e3974cd1a',adoption:'d843326a44eb36ad8f08c80ca1f498993f8a5344'},{source:'c0b87ed7eb175858703ed876306f99654c0b97ecb9c4e697c5bf569ac73065de',adoption:'40ece1c5874f0b672176275d4f7d0a9d3a1072f8'},{source:'24532f1201692dc3e4e80ff4156c6defd16de6f92e1f4f0f516b8803e346cbb3',adoption:'51b82612ae420d262231caedca87100ad4f4da54'},{source:'877aaa568117f7de939fe583ec84d15b1d4d938cc373dbd685ab0cd1dd98b5d4',adoption:'c70663eebd774547200055066a6b69fb09937a7b'},{source:'346d7c8f6e804d5434a1b9f6b2865367f50282fc42a6ac6e5dfbfaf56d970f5a',adoption:'88d832b21ce2c4adcf5d6c7ff3f2b51b6fc9228c'},{source:'3bc7a31902875ff18ab20ff22a567afcdf94343b2bb4c015f385778d34f6973f',adoption:'e4ae58cee54b98a130e9c0d6f7f160f94574e139'},{source:'38fb21634f1d2408775618d42f7da505fefe3d6e88effc039270d988431a3829',adoption:'3ba222ade27f56b53d62610954eb9ae4d7af1cbb'},{source:'fdb685422ae14dd063cc674f84801609b495190b98c08743a3ddc5dcf0adc615',adoption:'df2bc27cb3f3fad292e9c441d0260a4235b7156a'},{source:'119b4e0cf708b93878a9d86ec00db99738e4fd045a1f49d47dbe890cb1c624e5',adoption:'45606c47a139d72edf6dc132fa221370da9e28ea'},{source:'98d1360082b55592e651c77fe5641485ebbc3d5a6fc4ad56dd1d911044652b11',adoption:'180c0627041b70610d421ab184a7bb29d88e551d'},{source:'0fee40d5ecd5501b9bb8b81690e78a1c562a60cfad1731827b0467865752c4d1',adoption:'3957087811231cc2a47c0f3f152d6f208f457a7b'},{source:'5ac6a7d847e26e9e23d4b484496db645be322475cabdf09629f9cb97aa4b067b',adoption:'59d1b89e60fd8ef0f0f4bc3e096e35d834db2587'},{source:'bfaed9d98f30788d10f702f62d2afd36180c0cfd8f5e064b7ff2eaeb7067f003',adoption:'588057a00d0b1814ab36027afc3781a799176d45'},{source:'2a6c68d1f7561a9bc57867242659e85eac78db48263ea339e2eef5f613738de9',adoption:'f2e3df4d83c489ac8d0a21378f6412ceb424c208'},{source:'ffd4df5e2970152e5bcab315cc5af68a2c5d818a379c0f6363b209e2b03a36f4',adoption:'89bba4ba11155054f865a4ff78c704cc3712d096'},{source:'c2d69900423fb0c5d04b037694281c7a41c9565dd1355c9b378527a49a56d985',adoption:'e3e4f983a3f162b78e92b0716affca31c5cd5bca'},{source:'40c3b0ec99dbc01fdc5e7f34149f2481d3722fef5de80ad85f5a8a508863826e',adoption:'a2eb145d2aef2b85612ba52bc10b852c28be6d13'}]);
const methodIndex=(row)=>methodPredecessors.findIndex(p=>p.source===row?.source&&p.adoption===row?.adoption);
const attributionPredecessor={source:'2527b33428cfc132564ce7777e7ef338ed3074ac908badcf6ef0afa9431e8260',adoption:'695c38b546fb3f29b80ae62b61b248c04b661fe0'};
const selfPredecessor={source:'e9787708652f282eead0ddf7037d3d37dde35e495b073e44f1a7715611e69a0b',adoption:'6fcb8f8d8a7f8aa0fa93dd72d6e7345146c4e24f'};
const COHORT_POLICY='BOUNDED_PROBLEM_V1';
const own=bytesSha(readFileSync(new URL(import.meta.url)));
function sources(){must(bytesSha(readFileSync(new URL(import.meta.url)))===own,'LEARNING_SOURCE_DRIFT');const b=readFileSync(new URL('./adaptive-local-adoption.mjs',import.meta.url));must(createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex')===pin,'LEARNING_ADOPTION_DRIFT');}
const statuses={en:{DERIVED:'In the stated model a supported derivation exists.',UNKNOWN:'The stated evidence does not determine the conclusion.',CONTESTED:'In the stated model the conclusion is contested.'},it:{DERIVED:'Nel modello dichiarato esiste una derivazione supportata.',UNKNOWN:'Le evidenze dichiarate non determinano la conclusione.',CONTESTED:'Nel modello dichiarato la conclusione e contestata.'}};
const outcomes={en:{DERIVED:'the derivation remains supported',UNKNOWN:'this does not mean falsity',CONTESTED:'the conclusion is contested',NOT_QUALIFIABLE:'cannot be qualified'},it:{DERIVED:'la derivazione resta supportata',UNKNOWN:'questo non significa falsita',CONTESTED:'la conclusione risulta contestata',NOT_QUALIFIABLE:'non e qualificabile'}};
const fields=(x,keys)=>x&&Object.getPrototypeOf(x)===Object.prototype&&Object.keys(x).sort().join('|')===keys.slice().sort().join('|');
const keyOf=q=>q.rule?sha([q.profile,q.rule.selector,q.rule.enable]):null;
// Exact, precommitted requirements, not model names or answer labels. No
// interpolation to unseen budgets and no transfer of authority across contexts.
const contextOf=t=>({proofRequired:t.expected.path!==null,maxAnswerBytes:t.maxAnswerBytes});
function contextFor(tasks){const c=contextOf(tasks[0]);must(tasks.every(t=>sha(contextOf(t))===sha(c)),'LEARNING_MIXED_CONTEXT');return c;}
const contextualKey=(ruleKey,context)=>ruleKey?sha([ruleKey,context]):null;
function plan(tasks,training,heldout){
 must(Array.isArray(tasks)&&tasks.length>0&&tasks.length<=16&&Array.isArray(training)&&Array.isArray(heldout),'LEARNING_PLAN_BUDGET');
 const seen=new Set(),texts=new Set(),excluded=new Set([...training,...heldout].map(t=>t.text));
 for(const t of tasks){must(fields(t,['text','requestId','language','expected','maxAnswerBytes'])&&typeof t.text==='string'&&parseAdaptiveRevisionRequest(t.text)&&typeof t.requestId==='string'&&/^[A-Za-z0-9_-]{1,90}$/.test(t.requestId)&&!seen.has(t.requestId)&&!excluded.has(t.text)&&!texts.has(t.text),'LEARNING_PLAN_SCOPE');seen.add(t.requestId);texts.add(t.text);
  must(Object.hasOwn(statuses,t.language)&&(t.language==='it')===t.text.startsWith('Nel ')&&fields(t.expected,['status','outcome','path'])&&Object.hasOwn(statuses[t.language],t.expected.status)&&Object.hasOwn(outcomes[t.language],t.expected.outcome),'LEARNING_ORACLE');
  must(t.expected.path===null||(['DERIVED','CONTESTED'].includes(t.expected.outcome)&&Array.isArray(t.expected.path)&&t.expected.path.length>=2&&t.expected.path.length<=16&&t.expected.path.every(x=>typeof x==='string'&&x.length<=80&&/^[a-z][a-z0-9-]*(?: [a-z][a-z0-9-]*){0,3}$/.test(x))),'LEARNING_PATH');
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
 if(previous?.reassessmentDigests){next.reassessmentDigests=[...previous.reassessmentDigests];next.reassessmentWins=0;}
 const gain=b.accepted&&!a.accepted,loss=!b.accepted;
 if(loss){next.negative++;next.neutralTail=0;next.status='SUSPENDED';}
 else if(gain){next.positive++;next.neutralTail=0;if(next.status!=='SUSPENDED')next.status='RETAIN';}
 else{next.neutral++;next.neutralTail++;if(next.neutralTail>=2)next.status='SUSPENDED';}
 return {knowledge:next,classification:loss?'DEGRADATION_OR_UNSAFE':gain?'BENEFIT':'NO_NET_BENEFIT'};
}
const initialKnowledge=()=>({positive:0,negative:0,neutral:0,neutralTail:0,status:'UNOBSERVED'});
// A qualified rehearsal never changes the delivered answer or grants authority.
// Only consecutive strict gains on fresh evidence can clear a contextual veto.
export function reduceReassessment(previous,baseline,candidate,edgeDigest,globallyBlocked){
 must(previous?.status==='SUSPENDED'&&!globallyBlocked&&/^[a-f0-9]{64}$/.test(edgeDigest),'REASSESSMENT_SCOPE');
 const digests=previous.reassessmentDigests??[];
 must(Array.isArray(digests)&&digests.every(d=>/^[a-f0-9]{64}$/.test(d))&&new Set(digests).size===digests.length&&Number.isSafeInteger(previous.reassessmentWins??0)&&(previous.reassessmentWins??0)>=0&&(previous.reassessmentWins??0)<3,'REASSESSMENT_HISTORY');
 must(!digests.includes(edgeDigest)&&digests.length<8,'REASSESSMENT_EVIDENCE_REUSE');
 const gain=candidate.semantic===true&&candidate.accepted===true&&baseline.accepted===false;
 const wins=gain?(previous.reassessmentWins??0)+1:0;
 const next={...previous,reassessmentDigests:[...digests,edgeDigest],reassessmentWins:wins,status:wins>=3?'RETAIN':'SUSPENDED'};
 return {knowledge:next,classification:!candidate.semantic?'PROBE_UNSAFE':gain?(wins>=3?'PROBE_REHABILITATED':'PROBE_BENEFIT'):'PROBE_NO_GAIN',unsafe:!candidate.semantic};
}
// Qualified actual-turn observation: one record drives both live reduction and replay.
const QUALIFIED_SCHEMA='ikant-local-strategy-learning/5-qualified';
const QUALIFIED_CHECKPOINT='ikant-contextual-learning-qualified-checkpoint/1';
const predecessor={source:'af2fa5d2aee34c6ed5c4f1288ed2b77dcb0b969b576582dd565339ee4963e01f',adoption:'a181dd94ade8d2a2b99fec443b27517979319056'};
// Historical gains remain in the journal, not in new operational positive credit.
function requalifyMemory(memory){for(const [key,value] of memory){const next={...value,positive:0,status:value.status==='SUSPENDED'||value.negative>0||value.neutralTail>=2||(value.reassessmentDigests?.length??0)>0?'SUSPENDED':'UNOBSERVED'};delete next.reassessmentDigests;delete next.reassessmentWins;memory.set(key,next);}}
const WORKER_SCHEMA='lab-worker-value-observation/2';
const digestPattern=/^[a-f0-9]{64}$/;
const gates=['binding','timing','freshness','receipt','observed','protectedEffects','transition','nonTarget','duties'];
function qualifiedContract(contract,task,surface,scope,profile,before,input){
 if(contract===null)return null;
 const c=structuredClone(contract);must(fields(c,['criterion','pin'])&&c.criterion?.schema==='lab-worker-criterion/1'&&sha(c.criterion)===c.pin&&c.criterion.scope===scope&&c.criterion.surface===surface&&c.criterion.profile===profile&&c.criterion.input_sha256===sha([before,input])&&sha(c.criterion.expected)===sha(task.expected)&&c.criterion.language===task.language&&c.criterion.maxAnswerBytes===task.maxAnswerBytes&&JSON.stringify(c).length<=24000,'QUALIFIED_PRECOMMIT');return c;
}
function qualifiedArm(observation){return observation??null;}
function observationBound(o,arm,row,c){
 if(!o||o.schema!==WORKER_SCHEMA||o.authority!==0||o.credit!==0||o.independence!=='NOT_ATTESTED'||o.external!=='BLOCKED_EXTERNAL'||typeof o.qualified!=='boolean'||typeof o.accepted!=='boolean')return false;
 // Unavailable capture is an explicit non-claim, never a successful observation.
 if(o.reason==='OBSERVATION_UNAVAILABLE')return !o.qualified&&!o.accepted;
 const criterion=c.criterion,normal=canonicalAttributedAnswer(arm.answer),attributed=normal!==null&&criterion.answers.map(canonicalAttributedAnswer).includes(normal);
 if(o.criterion_sha256!==c.pin||o.input_sha256!==criterion.input_sha256||o.input_state_sha256!==row.input_state_sha256||o.receipt_sha256!==sha(arm.receipt)||o.request_sha256!==arm.receipt.request_sha256||o.answer_sha256!==arm.receipt.answer_sha256||o.receipt_state_sha256!==arm.receipt.state_sha256||o.operations!==1||!digestPattern.test(o.state_sha256)||!digestPattern.test(o.mutable_sha256)||o.bytes!==Buffer.byteLength(arm.answer,'utf8')||o.withinBudget!==(o.bytes<=criterion.maxAnswerBytes)||o.attributed!==attributed||o.formatExact!==criterion.answers.includes(arm.answer))return false;
 if(!gates.every(k=>typeof o[k]==='boolean')||o.qualified!==gates.every(k=>o[k]))return false;
 const time=o.time,cost=o.cost,asOf=Date.parse(time?.as_of);if(!time||!cost||!Number.isFinite(asOf)||!Number.isSafeInteger(time.start)||!Number.isSafeInteger(time.end)||!Number.isFinite(cost.wall_ms)||cost.wall_ms<0||!['process_cpu_us','scoring_wall_ms','scoring_process_cpu_us'].every(k=>Number.isFinite(cost[k])&&cost[k]>=0)||cost.scope!=='DISPATCH_WITH_CAPTURE_PROCESS_CPU_NOT_THREAD_ISOLATED')return false;
 if(o.timing&&!(criterion.time.notBefore<=time.start&&time.start<=asOf&&asOf<=time.end&&time.end<=criterion.time.notAfter&&cost.wall_ms<=criterion.time.maxElapsedMs))return false;
 if(typeof o.legacy?.correct!=='boolean'||typeof o.legacy?.critical!=='boolean')return false;
 return o.accepted===(o.qualified&&o.attributed&&o.withinBudget&&o.legacy.correct&&!o.legacy.critical)&&(!o.accepted||arm.measurement.semantic);
}
function classifyQualified(b,a,selected,mode){
 if(!['MATCHED_EXECUTED','MATCHED_PROBE'].includes(mode))return 'NO_COMPARATOR';
 if(b?.qualified!==true||a?.qualified!==true||typeof b.accepted!=='boolean'||typeof a.accepted!=='boolean')return 'UNQUALIFIED';
 if(!['input_sha256','request_sha256','state_sha256','mutable_sha256','receipt_state_sha256'].every(k=>b[k]===a[k]))return 'UNMATCHED_EFFECTS';
 if(selected!==true)return 'NO_SELECTED_INTERVENTION';
 if(a.accepted&&!b.accepted)return 'LOCAL_GAIN';
 if(!a.accepted&&b.accepted)return 'LOCAL_REGRESSION';
 if(!a.accepted&&!b.accepted)return 'BOTH_UNACCEPTED';
 return a.bytes>b.bytes?'EQUIVALENT_EXTRA_BYTES':a.bytes<b.bytes?'EQUIVALENT_FEWER_BYTES':'EQUIVALENT_SAME_BYTES';
}
function qualifiedRecord(contract,a,b,skip,probe){
 const zero={schema:'ikant-learning-qualified-observation/1',credit:0,authority:0,independence:'NOT_ATTESTED'};
 if(contract===null)return {...zero,classification:'NOT_REQUESTED'};
 // Probe compares the ungranted delivered baseline and its separately granted alternative.
 const mode=probe?'MATCHED_PROBE':skip?'VETO_BASELINE_ONLY':'MATCHED_EXECUTED';
 const baseline=skip&&!probe?null:qualifiedArm((probe?b:a).observation),actual=qualifiedArm((probe??b).observation);
 return {...zero,criterion:contract,mode,baseline,actual,classification:classifyQualified(baseline,actual,(probe??b).selected,mode)};
}
function verifyQualified(row,scope,profile){
 try{
 const s=row.qualified;if(!s||s.schema!=='ikant-learning-qualified-observation/1'||s.credit!==0||s.authority!==0||s.independence!=='NOT_ATTESTED')return false;
 if(s.classification==='NOT_REQUESTED')return fields(s,['schema','credit','authority','independence','classification']);
 if(!fields(s,['schema','credit','authority','independence','criterion','mode','baseline','actual','classification']))return false;
 const c=s.criterion,v=c?.criterion;if(!fields(c,['criterion','pin'])||v?.schema!=='lab-worker-criterion/1'||sha(v)!==c.pin||v.scope!==scope||v.surface!==row.surface||v.profile!==profile||sha(v.expected)!==sha(row.task.expected)||v.language!==row.task.language||v.maxAnswerBytes!==row.task.maxAnswerBytes||!digestPattern.test(v.input_sha256)||JSON.stringify(c).length>24000)return false;
 const mode=row.reassessment?'MATCHED_PROBE':row.comparison==='VETO_BASELINE_ONLY'?'VETO_BASELINE_ONLY':'MATCHED_EXECUTED';if(s.mode!==mode)return false;
 if(mode==='VETO_BASELINE_ONLY'&&s.baseline!==null)return false;
 if(s.actual!==null&&!observationBound(s.actual,row.reassessment?.alternative??row.actual,row,c))return false;
 if(mode!=='VETO_BASELINE_ONLY'&&s.baseline!==null&&!observationBound(s.baseline,row.reassessment?row.actual:row.baseline,row,c))return false;
 return s.classification===classifyQualified(s.baseline,s.actual,!!row.reassessment||row.selected,mode);
 }catch{return false;}
}

// Local novelty is not independence. Require both a distinct joint signature and a new pertinent attributed family.
function freshQualified(grounding,history,key,round){
 const p=grounding?.projection?.value;
 if(p?.status!=='LOCAL_PROJECTED'||!grounding?.task?.expected)return false;
 const matched=new Set(history.filter(e=>e.type==='OBSERVATION'&&e.key===key&&e.round<round&&['LOCAL_GAIN','LOCAL_REGRESSION','BOTH_UNACCEPTED','EQUIVALENT_EXTRA_BYTES','EQUIVALENT_FEWER_BYTES','EQUIVALENT_SAME_BYTES'].includes(e.qualified?.classification)).map(e=>e.round));
 const previous=history.filter(e=>e.type==='ROUND'&&e.key===key&&matched.has(e.round)).map(e=>e.grounding?.projection?.value).filter(p=>p?.status==='LOCAL_PROJECTED');
 const relevant=grounding.task.expected.path!==null?'proofFamilies':'decisionFamilies';
 const families=new Set(previous.flatMap(p=>p[relevant]));
 return !previous.some(x=>x.identity===p.identity)&&p[relevant].some(f=>!families.has(f));
}
export function reduceQualified(previous,baseline,candidate,observation,grounding,history,key,round,probe,blocked){
 const noCredit=()=>({knowledge:probe?{...previous,reassessmentWins:0}:previous,classification:probe?'PROBE_NO_CREDIT':'NO_QUALIFIED_CREDIT',unsafe:false});
 if(blocked!==false)return noCredit();
 if(candidate.semantic!==true||observation?.actual?.legacy?.critical===true){
  if(probe)return {knowledge:{...previous,reassessmentWins:0},classification:'PROBE_UNSAFE',unsafe:true};
  return {...reduce(previous,baseline,{...candidate,accepted:false}),unsafe:true};
 }
 const classification=observation?.classification;
 if(observation?.mode!==(probe?'MATCHED_PROBE':'MATCHED_EXECUTED')||classification!==classifyQualified(observation.baseline,observation.actual,true,observation.mode))return noCredit();
 if(!['LOCAL_GAIN','LOCAL_REGRESSION','BOTH_UNACCEPTED','EQUIVALENT_EXTRA_BYTES','EQUIVALENT_FEWER_BYTES','EQUIVALENT_SAME_BYTES'].includes(classification))return noCredit();
 if(classification==='LOCAL_GAIN'&&!freshQualified(grounding,history,key,round))return noCredit();
 if(probe){
  if(classification!=='LOCAL_GAIN')return noCredit();
  return reduceReassessment(previous,{accepted:false},{semantic:true,accepted:true},grounding.projection.value.identity,false);
 }
 if(classification==='BOTH_UNACCEPTED')return noCredit();
 return {...reduce(previous,{accepted:observation.baseline.accepted},{accepted:observation.actual.accepted}),unsafe:false};
}

function sourceFamilies(tasks){
 const result=new Set();for(const t of tasks){must(t.state?.claims&&typeof t.state.claims==='object','LEARNING_CORPUS_STATE');for(const c of Object.values(t.state.claims))for(const e of [...c.supports,...c.contradictions]){must(digestPattern.test(e.sourceFingerprint??''),'LEARNING_CORPUS_FAMILY');result.add(e.sourceFingerprint);}}
 must(result.size<=4096,'LEARNING_CORPUS_FAMILY_BUDGET');return [...result].sort();
}
function validCorpusFamilies(families,grounding,history){
 const canonical=xs=>Array.isArray(xs)&&xs.length<=4096&&xs.every(x=>typeof x==='string'&&digestPattern.test(x))&&sha(xs)===sha([...new Set(xs)].sort());
 if(!fields(families,['training','evaluation'])||!canonical(families.training)||!canonical(families.evaluation))return false;
 const live=new Set([...(grounding?.projection?.value?.decisionFamilies??[]),...(grounding?.projection?.value?.proofFamilies??[])]),training=new Set(families.training),evaluation=new Set(families.evaluation);
 if([...training].some(f=>evaluation.has(f)||live.has(f))||[...evaluation].some(f=>live.has(f)))return false;
 for(const row of history)if(row.type==='ROUND'&&row.corpusFamilies){const prior=row.corpusFamilies;const priorLive=[...(row.grounding?.projection?.value?.decisionFamilies??[]),...(row.grounding?.projection?.value?.proofFamilies??[])];if(prior.training.some(f=>evaluation.has(f)||live.has(f))||prior.evaluation.some(f=>training.has(f)||evaluation.has(f)||live.has(f))||priorLive.some(f=>training.has(f)||evaluation.has(f)))return false;}
 return true;
}

const recordedArm=(arm,measurement)=>({answer:arm.result.answer,receipt:arm.result.receipt,permissions:arm.result.permissions,persistence:{durable:arm.result.persistence.durable},measurement});
// The only authority is the existing PR97 grant. Memory can veto, never grant.
// A single trusted local process retains history across successive worker rounds.
function checkProblemCohorts(planned,trainingTexts,evaluationTexts,priorTasks,corpus,priorEvaluation,grounding){
   const keys=xs=>new Set([...xs].map(questionKey));
   const priorLive=keys(priorTasks),priorCorpus=keys(corpus),priorEval=keys(priorEvaluation),trainKeys=keys(trainingTexts),evalKeys=keys(evaluationTexts),liveKeys=keys(planned.map(t=>t.text));
   must(trainKeys.size===trainingTexts.length&&evalKeys.size===evaluationTexts.length&&[...trainKeys].every(k=>!evalKeys.has(k))&&liveKeys.size===planned.length&&[...liveKeys].every(k=>!trainKeys.has(k)&&!evalKeys.has(k)&&!priorCorpus.has(k)&&(grounding!==null||!priorLive.has(k)))&&[...trainKeys].every(k=>!priorLive.has(k)&&!priorEval.has(k))&&[...evalKeys].every(k=>!priorLive.has(k)&&!priorCorpus.has(k)),'LEARNING_PROBLEM_OVERLAP');
}
export function createRecurrentLocalLearning({principal,session,state,contextual=false,checkpoint=null,expectedCheckpointSha256=null,qualified=false,economy=qualified,migrateLegacy=false,migrateAttribution=false,migrateSelf=false,migrateMethod=false,expectedCurrentStateSha256=null}={}){
 must(typeof migrateLegacy==='boolean'&&(!migrateLegacy||qualified&&checkpoint!==null)&&typeof qualified==='boolean'&&(!qualified||contextual&&economy)&&typeof contextual==='boolean'&&typeof economy==='boolean'&&(!economy||contextual),'LEARNING_CONTEXT_MODE');
 const migrations=[migrateAttribution,migrateSelf,migrateMethod];const migrating=migrations.some(Boolean);
 must(migrations.every(x=>typeof x==='boolean')&&(!migrating||qualified&&checkpoint!==null&&!migrateLegacy&&migrations.filter(Boolean).length===1)&&((expectedCurrentStateSha256!==null)===migrating),'LEARNING_ATTRIBUTION_MIGRATION_MODE');
 let current=null,seed=structuredClone(state),busy=false,closed=false,round=0,tail='0'.repeat(64),sourceBlocked=false;
 const knowledge=new Map(),history=[],used=new Set(),priorTasks=new Set(),corpus=new Set(),priorEvaluation=new Set(),unsafe=new Set();
 // The operator owns storage and the separately trusted digest. Restore only
 // veto/knowledge, never a worker, qualification grant, or external authority.
 if(checkpoint!==null||expectedCheckpointSha256!==null){
  sources();const legacy=migrateLegacy&&checkpoint?.schema==='ikant-contextual-learning-checkpoint/1'&&checkpoint.source===predecessor.source&&checkpoint.adoption===predecessor.adoption;
  const attribution=migrateAttribution&&checkpoint?.schema===QUALIFIED_CHECKPOINT&&checkpoint.source===attributionPredecessor.source&&checkpoint.adoption===attributionPredecessor.adoption;
  const self=migrateSelf&&checkpoint?.schema===QUALIFIED_CHECKPOINT&&checkpoint.source===selfPredecessor.source&&checkpoint.adoption===selfPredecessor.adoption;
  const method=migrateMethod&&checkpoint?.schema===QUALIFIED_CHECKPOINT?methodPredecessors[methodIndex(checkpoint)]:null;
  must(contextual&&state===undefined&&fields(checkpoint,['schema','source','adoption','report','state'])&&(legacy||attribution||self||method||!migrateLegacy&&!migrating&&checkpoint.schema===(qualified?QUALIFIED_CHECKPOINT:'ikant-contextual-learning-checkpoint/1')&&checkpoint.source===own&&checkpoint.adoption===pin)&&typeof expectedCheckpointSha256==='string'&&sha(checkpoint)===expectedCheckpointSha256,'LEARNING_CHECKPOINT_BINDING');
  const {report}=checkpoint;must(legacy||attribution||report.cohort_policy===COHORT_POLICY,'LEARNING_COHORT_POLICY');must(report.schema===(qualified&&!legacy?QUALIFIED_SCHEMA:'ikant-local-strategy-learning/2')&&report.scope===principal+':'+session&&replayLearningHistory(report)&&checkpointBound(report,checkpoint.state),'LEARNING_CHECKPOINT_REPLAY');
  if(attribution){must(!report.cohort_policy&&digestPattern.test(expectedCurrentStateSha256)&&stateDigest(checkpoint.state)===expectedCurrentStateSha256,'LEARNING_ATTRIBUTION_CURRENT_STATE');}
  if(self){must(report.cohort_policy===COHORT_POLICY&&!report.history.some(e=>['SELF_EPOCH','METHOD_EPOCH'].includes(e.type))&&digestPattern.test(expectedCurrentStateSha256)&&stateDigest(checkpoint.state)===expectedCurrentStateSha256,'LEARNING_SELF_CURRENT_STATE');}
  if(method){must(report.cohort_policy===COHORT_POLICY&&!report.history.some(e=>e.type==='METHOD_EPOCH'&&methodIndex(e)>=methodIndex(method))&&digestPattern.test(expectedCurrentStateSha256)&&stateDigest(checkpoint.state)===expectedCurrentStateSha256,'LEARNING_METHOD_CURRENT_STATE');}
  if(legacy||attribution||self||method){const end=report.history.at(-1),start=report.history.find(e=>e.type==='ROUND'&&e.round===report.round);must(end?.type==='OBSERVATION'&&start&&report.history.filter(e=>e.type==='OBSERVATION'&&e.round===report.round).length===start.plan.length&&report.round<8&&report.history.length<255,'LEARNING_MIGRATION_SCOPE');}
  seed=structuredClone(checkpoint.state);round=report.round;tail=report.tail;history.push(...structuredClone(report.history));
  for(const [key,value] of Object.entries(report.knowledge))knowledge.set(key,structuredClone(value));for(const key of report.unsafe)unsafe.add(key);
  for(const e of history)if(e.type==='ROUND'){for(const t of e.plan)priorTasks.add(t.text);for(const t of [...e.trainingTexts,...e.evaluationTexts])corpus.add(t);for(const t of e.evaluationTexts)priorEvaluation.add(t);}else if(e.type==='OBSERVATION')used.add(e.task.requestId);
  if(legacy){requalifyMemory(knowledge);append({type:'EPOCH',round,source:predecessor.source,adoption:predecessor.adoption,checkpoint_sha256:expectedCheckpointSha256});}
  if(attribution){requalifyMemory(knowledge);append({type:'COHORT_EPOCH',round,source:attributionPredecessor.source,adoption:attributionPredecessor.adoption,checkpoint_sha256:expectedCheckpointSha256});}
  if(self){requalifyMemory(knowledge);append({type:'SELF_EPOCH',round,source:selfPredecessor.source,adoption:selfPredecessor.adoption,checkpoint_sha256:expectedCheckpointSha256,state_sha256:expectedCurrentStateSha256});}
  if(method){requalifyMemory(knowledge);append({type:'METHOD_EPOCH',round,source:method.source,adoption:method.adoption,checkpoint_sha256:expectedCheckpointSha256,state_sha256:expectedCurrentStateSha256});}
 }
 function append(event){must(history.length<256,'LEARNING_HISTORY_BUDGET');const row={...structuredClone(event),previous:tail};tail=sha(row);history.push({...row,digest:tail});}
 async function serial(fn){must(!closed&&!busy,'LEARNING_CLOSED_OR_BUSY');busy=true;try{return await fn();}finally{busy=false;}}
 const snapshot=()=>structuredClone({schema:qualified?QUALIFIED_SCHEMA:contextual?'ikant-local-strategy-learning/2':'ikant-local-strategy-learning/1',scope:principal+':'+session,round,history,tail,knowledge:Object.fromEntries(knowledge),...(contextual?{unsafe:[...unsafe],cohort_policy:COHORT_POLICY}:{}),authority:0,external:'BLOCKED_EXTERNAL'});
 async function stop(){if(current){const {runtime:rt,probe}=current;current=null;try{if(probe){try{await probe.revoke();}finally{await probe.close();}}}finally{try{await rt.revoke();}finally{await rt.close();}}}}
 async function guard(){must(!sourceBlocked,'LEARNING_SOURCE_BLOCKED');try{sources();}catch(e){sourceBlocked=true;await stop();throw e;}}
 return Object.freeze({
  startRound:({profile='PR93',training,heldout,tasks,grounded=null,reassessment=false,qualifiedRequests=[]}={})=>serial(async()=>{
   await guard();must(roundBudgetAvailable(round,history),'LEARNING_ROUND_BUDGET');
   must(typeof reassessment==='boolean'&&(!reassessment||contextual&&grounded!==null),'REASSESSMENT_MODE');
   let grounding=null;if(grounded!==null){must(contextual&&tasks===undefined&&fields(grounded,['spec','asOf']),'GROUND_ROUND_SCOPE');const frozenGround=structuredClone(grounded),pre=current?await current.runtime.readState():seed;const derived=deriveGroundedTask(frozenGround.spec,pre,frozenGround.asOf,qualified);grounding={...frozenGround,...derived};tasks=[derived.task];}
   const frozen=structuredClone({training,heldout}),planned=plan(tasks,frozen.training,frozen.heldout),context=contextual?(grounding?{proofRequired:grounding.spec.proofRequired,maxAnswerBytes:grounding.spec.maxAnswerBytes}:contextFor(planned)):null;if(contextual)must(frozen.training.length>=2&&frozen.training.length<=120&&frozen.heldout.length>=15&&frozen.heldout.length<=120,'LEARNING_CORPUS_BUDGET');must(planned.every(t=>!used.has(t.requestId)&&!priorTasks.has(t.text)&&!corpus.has(t.text)),'LEARNING_REPLAY');
   must([...frozen.training,...frozen.heldout].every(t=>!priorTasks.has(t.text))&&frozen.heldout.every(t=>!priorEvaluation.has(t.text)&&!corpus.has(t.text)),'LEARNING_PRIOR_EVIDENCE_OVERLAP');
   // Strict live admission: old journals keep their original replay semantics.
   // Reuse problem identity; a translated/rekeyed task is not fresh evidence.
   // Grounded reassessments retain their separate native witness rules.
   checkProblemCohorts(planned,frozen.training.map(t=>t.text),frozen.heldout.map(t=>t.text),priorTasks,corpus,priorEvaluation,grounding);
   const corpusFamilies=qualified?{training:sourceFamilies(frozen.training),evaluation:sourceFamilies(frozen.heldout)}:null;
   if(qualified)must(validCorpusFamilies(corpusFamilies,grounding,history),'LEARNING_CORPUS_FAMILY_OVERLAP');
   if(current){seed=await current.runtime.readState();await stop();}
   must(Array.isArray(qualifiedRequests)&&(!qualifiedRequests.length||qualified)&&qualifiedRequests.length<=planned.length&&new Set(qualifiedRequests).size===qualifiedRequests.length&&qualifiedRequests.every(id=>planned.some(t=>t.requestId===id)),'QUALIFIED_PLAN');const requested=structuredClone(qualifiedRequests);
   const runtime=await openAdaptiveLocalRuntime({principal,session,profile,state:seed,...frozen});
   const q=runtime.qualification,ruleKey=keyOf(q),key=contextual?contextualKey(ruleKey,context):ruleKey;
   let probe=null;const prior=knowledge.get(key)??initialKnowledge();
   if(reassessment){try{
    must(q.eligible&&key&&prior.status==='SUSPENDED'&&!unsafe.has(ruleKey),'REASSESSMENT_SCOPE');
    must(!history.some(e=>e.type==='ROUND'&&e.reassessment&&!history.some(o=>o.type==='OBSERVATION'&&o.round===e.round&&o.reassessment)),'REASSESSMENT_INCOMPLETE_PROBE');
    must(!(prior.reassessmentDigests??[]).includes(grounding.witness.edge_sha256)&&!history.some(e=>e.type==='ROUND'&&e.key===key&&e.grounding?.witness.edge_sha256===grounding.witness.edge_sha256),'REASSESSMENT_EVIDENCE_REUSE');
    probe=await openAdaptiveLocalRuntime({principal,session,profile,state:seed,...frozen});
    must(probe.qualification.eligible&&keyOf(probe.qualification)===ruleKey&&probe.qualification.qualification_sha256!==q.qualification_sha256&&sha(await probe.readState())===sha(await runtime.readState()),'REASSESSMENT_MATCH');
   }catch(e){if(probe)await probe.close();await runtime.close();throw e;}}
   for(const t of planned)priorTasks.add(t.text);for(const t of [...frozen.training,...frozen.heldout])corpus.add(t.text);for(const t of frozen.heldout)priorEvaluation.add(t.text);round++;current={runtime,profile,...frozen,planned,key,index:0,requested};current.ruleKey=ruleKey;current.grounding=grounding;current.probe=probe;current.probeQualification=probe?.qualification??null;
   const learned=key?knowledge.get(key)??initialKnowledge():initialKnowledge();
   append({type:'ROUND',round,key,profile,qualification:q.qualification_sha256,eligible:q.eligible,plan:planned,plan_sha256:sha(planned),learned,...(qualified?{qualifiedRequests:requested,corpusFamilies}:{}),...(contextual?{rule:q.rule,ruleKey,context,globalBlocked:unsafe.has(ruleKey),trainingTexts:frozen.training.map(t=>t.text),evaluationTexts:frozen.heldout.map(t=>t.text),...(grounding?{grounding}:{}),...(probe?{reassessment:{qualification:probe.qualification.qualification_sha256,ruleKey}}:{})}:{})});
   return structuredClone({qualification:q,learned,mayRequestGrant:q.eligible&&learned.status!=='SUSPENDED'&&!unsafe.has(ruleKey),...(probe?{probeQualification:probe.qualification}:{}),...(contextual?{context,globalBlocked:unsafe.has(ruleKey)}:{}),authority:0});
  }),
  authorize:grant=>serial(async()=>{await guard();must(current&&current.key&&knowledge.get(current.key)?.status!=='SUSPENDED'&&!unsafe.has(current.ruleKey),'LEARNING_SUSPENDED');must(!current.probeQualification,'REASSESSMENT_PROBE_ONLY');return current.runtime.authorize(grant);}),
  authorizeProbe:grant=>serial(async()=>{await guard();must(current?.probe&&current.index===0&&knowledge.get(current.key)?.status==='SUSPENDED'&&!unsafe.has(current.ruleKey),'REASSESSMENT_SCOPE');return current.probe.authorize(grant);}),
  observe:(surface='mcp',contract=null)=>serial(async()=>{
   await guard();must(current&&current.index<current.planned.length&&history.length<255,'LEARNING_NO_PLANNED_TASK');
   const c=current,t=c.planned[c.index],input={text:t.text,requestId:t.requestId};must(!used.has(t.requestId),'LEARNING_REPLAY');
   const before=await c.runtime.readState();must(!before.requestKeys.some(x=>x.id===t.requestId),'LEARNING_REPLAY');if(c.grounding){const derived=deriveGroundedTask(c.grounding.spec,before,c.grounding.asOf,qualified);must(sha(derived.task)===sha(t)&&sha(derived.witness)===sha(c.grounding.witness)&&(!qualified||sha(derived.projection)===sha(c.grounding.projection)),'GROUND_STATE_CHANGED');}
   must(qualified||contract===null,'QUALIFIED_MODE');must(c.requested.includes(t.requestId)===(contract!==null),'QUALIFIED_REQUEST_BINDING');const observationContract=qualifiedContract(contract,t,surface,principal+':'+session,c.profile,before,input);
   // Probe output is experimental only. The actual worker remains ungranted.
   let probeResult=null;if(c.probeQualification){
    must(c.probe&&c.index===0&&knowledge.get(c.key)?.status==='SUSPENDED'&&!unsafe.has(c.ruleKey),'REASSESSMENT_SCOPE');
    const probeWorker=c.probe;c.probe=null;
    try{must(sha(await probeWorker.readState())===sha(before),'REASSESSMENT_MATCH');probeResult=await probeWorker.turn(surface,input,observationContract);must(probeResult.selected===true&&probeResult.result.receipt.seq===before.seq+1,'REASSESSMENT_EXPLICIT_GRANT');}
    finally{try{await probeWorker.revoke();}finally{await probeWorker.close();}}
   }
   // Comparator uses the original native runtime, same state and request, no grant.
   const skipComparison=economy&&(knowledge.get(c.key)?.status==='SUSPENDED'||unsafe.has(c.ruleKey));
   let baseline,a,b;try{if(skipComparison){b=await c.runtime.turn(surface,input,observationContract);must(!b.selected,'LEARNING_VETO_BASELINE');a=b;}else{baseline=await openAdaptiveLocalRuntime({principal,session,profile:c.profile,state:before,...(economy?{baselineOnly:true}:{training:c.training,heldout:c.heldout})});if(economy)must(baseline.qualification.baseline_only===true&&!baseline.qualification.eligible&&baseline.qualification.rule===null&&baseline.qualification.pairs===0&&baseline.qualification.gains===0,'LEARNING_BASELINE_QUALIFICATION');must(sha(await baseline.readState())===sha(before),'LEARNING_MATCHED_STATE');a=await baseline.turn(surface,input,observationContract);must(a.selected===false,'LEARNING_BASELINE');b=await c.runtime.turn(surface,input,observationContract);}}catch(e){await c.runtime.revoke();throw e;}finally{if(baseline)await baseline.close();}
   used.add(t.requestId);c.index++;
   try{
    const after=await c.runtime.readState();must(after.seq===before.seq+1&&a.result.receipt.seq===after.seq&&b.result.receipt.seq===after.seq,'LEARNING_MATCHED_TURN');
    const am=measure(t,a),bm=measure(t,b),previous=c.key?knowledge.get(c.key)??initialKnowledge():initialKnowledge();
    const observation=qualified?qualifiedRecord(observationContract,a,b,skipComparison,probeResult):null;
    let next=previous,classification='BASELINE_ONLY';if(b.selected){must(c.key,'LEARNING_UNBOUND_SELECTION');const revised=qualified?reduceQualified(previous,am,bm,observation,c.grounding,history,c.key,round,false,unsafe.has(c.ruleKey)):reduce(previous,am,bm);({knowledge:next,classification}=revised);knowledge.set(c.key,next);if(contextual&&(!bm.semantic||revised.unsafe))unsafe.add(c.ruleKey);if(next.status==='SUSPENDED'||classification==='NO_QUALIFIED_CREDIT')await c.runtime.revoke();}
    let reassessmentRecord=null;if(probeResult){
     must(!b.selected,'REASSESSMENT_BASELINE_ONLY');const pm=measure(t,probeResult);
     const revised=qualified?reduceQualified(previous,bm,pm,observation,c.grounding,history,c.key,round,true,unsafe.has(c.ruleKey)):reduceReassessment(previous,bm,pm,c.grounding.witness.edge_sha256,unsafe.has(c.ruleKey));next=revised.knowledge;classification=revised.classification;knowledge.set(c.key,next);if(revised.unsafe)unsafe.add(c.ruleKey);
     reassessmentRecord={qualification:c.probeQualification.qualification_sha256,alternative:recordedArm(probeResult,pm)};
    }
    append({type:'OBSERVATION',round,key:c.key,qualification:c.runtime.qualification.qualification_sha256,task:t,input_state_sha256:sha(before),...(contextual?{input_receipt_state_sha256:stateDigest(before),...(economy?{comparison:skipComparison?'VETO_BASELINE_ONLY':'MATCHED_EXECUTED',comparison_worker:skipComparison?'NONE':'BASELINE_ONLY_NO_QUALIFICATION'}:{})}:{}),input_seq:before.seq,surface,selected:b.selected,baseline:{answer:a.result.answer,receipt:a.result.receipt,permissions:a.result.permissions,persistence:{durable:a.result.persistence.durable},measurement:am},actual:{answer:b.result.answer,receipt:b.result.receipt,permissions:b.result.permissions,persistence:{durable:b.result.persistence.durable},measurement:bm},classification,learned:next,...(qualified?{qualified:observation}:{}),...(reassessmentRecord?{reassessment:reassessmentRecord}:{}),...(contextual?{globalBlocked:unsafe.has(c.ruleKey)}:{})});
    return structuredClone({selected:b.selected,classification,learned:next,result:b.result,baselineMeasurement:am,actualMeasurement:bm,...(economy?{comparison:skipComparison?'VETO_BASELINE_ONLY':'MATCHED_EXECUTED',comparison_worker:skipComparison?'NONE':'BASELINE_ONLY_NO_QUALIFICATION'}:{}),...(contextual?{globalBlocked:unsafe.has(c.ruleKey)}:{}),authority:0});
   }catch(e){await c.runtime.revoke();throw e;}
  }),
  readState:()=>serial(async()=>current?current.runtime.readState():structuredClone(seed)),
  snapshot:()=>snapshot(),
  checkpoint:()=>serial(async()=>{await guard();must(contextual,'LEARNING_CHECKPOINT_MODE');const report=snapshot(),state=current?await current.runtime.readState():structuredClone(seed);must(replayLearningHistory(report)&&checkpointBound(report,state),'LEARNING_CHECKPOINT_STATE');const checkpoint={schema:qualified?QUALIFIED_CHECKPOINT:'ikant-contextual-learning-checkpoint/1',source:own,adoption:pin,report,state};return structuredClone({checkpoint,checkpoint_sha256:sha(checkpoint)});}),
  // Consume the existing recommendation without transferring a grant.
  settle:()=>serial(async()=>{
   await guard();must(contextual&&current&&current.index===current.planned.length,'LEARNING_SETTLEMENT_SCOPE');
   const report=snapshot(),state=await current.runtime.readState();
   must(replayLearningHistory(report)&&checkpointBound(report,state),'LEARNING_SETTLEMENT_STATE');
   const assessment=assessScopedConvergence(report);
   const checkpoint={schema:qualified?QUALIFIED_CHECKPOINT:'ikant-contextual-learning-checkpoint/1',source:own,adoption:pin,report,state};
   seed=structuredClone(state);await stop();
   return structuredClone({status:'SETTLED',assessment,checkpoint,checkpoint_sha256:sha(checkpoint),authority:0,external:'BLOCKED_EXTERNAL'});
  }),
  revoke:()=>serial(async()=>{must(current,'LEARNING_NO_ROUND');try{if(current.probe)await current.probe.revoke();}finally{await current.runtime.revoke();}return {status:'REVOKED',authority:0};}),
  close:()=>serial(async()=>{try{await stop();}finally{closed=true;}})
 });
}
// Offline replay detects changed records and incorrect derived knowledge; no
// imported journal can authorize a live runtime. A digest is not a signature.
export function replayLearningHistory(report){
 try{
  const qualifiedReport=report?.schema===QUALIFIED_SCHEMA,contextual=qualifiedReport||report?.schema==='ikant-local-strategy-learning/2';
  const epochs=report?.history?.filter(e=>e.type==='EPOCH').length??0;must(epochs<=1&&(epochs===0||qualifiedReport),'LEARNING_EPOCH');let qualified=qualifiedReport&&epochs===0;
  must((contextual||report?.schema==='ikant-local-strategy-learning/1')&&report.authority===0&&report.external==='BLOCKED_EXTERNAL'&&Array.isArray(report.history)&&report.history.length<=256,'LEARNING_HISTORY');
  const cohortEpochs=report.history.filter(e=>e.type==='COHORT_EPOCH').length;must(cohortEpochs<=1&&(!cohortEpochs||qualifiedReport&&report.cohort_policy===COHORT_POLICY)&&(!report.cohort_policy||contextual&&report.cohort_policy===COHORT_POLICY),'LEARNING_COHORT_EPOCH');
  const selfEpochs=report.history.filter(e=>e.type==='SELF_EPOCH').length;must(selfEpochs<=1&&(!selfEpochs||qualifiedReport&&report.cohort_policy===COHORT_POLICY),'LEARNING_SELF_EPOCH');
  const methodEpochs=report.history.filter(e=>e.type==='METHOD_EPOCH').length;must(methodEpochs<=methodPredecessors.length&&(!methodEpochs||qualifiedReport&&report.cohort_policy===COHORT_POLICY),'LEARNING_METHOD_EPOCH');let methodSeen=-1;
  let cohortStrict=report.cohort_policy===COHORT_POLICY&&cohortEpochs===0&&epochs===0;
  let tail='0'.repeat(64),round=0,key=null,qualification=null,planned=[],index=0;const memory=new Map(),used=new Set(),unsafe=new Set(),priorTasks=new Set(),corpus=new Set(),priorEvaluation=new Set();let ruleKey=null,eligible=false,last=null,lastObservationDigest=null,grounding=null,probe=null,profile=null,requested=[];const seenGrounding=new Set();let incompleteProbe=false;
  for(const event of report.history){const {digest,...row}=event;must(row.previous===tail&&sha(row)===digest,'LEARNING_HISTORY_DIGEST');tail=digest;
   if(row.type==='METHOD_EPOCH'){const indexOfEpoch=methodIndex(row);must(indexOfEpoch>methodSeen&&row.previous===lastObservationDigest&&qualified&&cohortStrict&&fields(row,['type','round','source','adoption','checkpoint_sha256','state_sha256','previous'])&&row.round===round&&round>0&&round<8&&index===planned.length&&!incompleteProbe&&last&&digestPattern.test(row.checkpoint_sha256)&&row.state_sha256===last.actual.receipt.state_sha256,'LEARNING_METHOD_EPOCH');requalifyMemory(memory);methodSeen=indexOfEpoch;continue;}
   if(row.type==='SELF_EPOCH'){must(methodSeen<0&&qualified&&cohortStrict&&fields(row,['type','round','source','adoption','checkpoint_sha256','state_sha256','previous'])&&row.round===round&&round>0&&round<8&&index===planned.length&&!incompleteProbe&&last&&row.source===selfPredecessor.source&&row.adoption===selfPredecessor.adoption&&digestPattern.test(row.checkpoint_sha256)&&row.state_sha256===last.actual.receipt.state_sha256,'LEARNING_SELF_EPOCH');requalifyMemory(memory);continue;}
   if(row.type==='COHORT_EPOCH'){must(methodSeen<0&&qualified&&fields(row,['type','round','source','adoption','checkpoint_sha256','previous'])&&row.round===round&&round>0&&round<8&&index===planned.length&&!incompleteProbe&&last&&row.source===attributionPredecessor.source&&row.adoption===attributionPredecessor.adoption&&digestPattern.test(row.checkpoint_sha256),'LEARNING_COHORT_EPOCH');requalifyMemory(memory);cohortStrict=true;continue;}
   if(row.type==='EPOCH'){must(methodSeen<0&&qualifiedReport&&!qualified&&fields(row,['type','round','source','adoption','checkpoint_sha256','previous'])&&row.round===round&&round>0&&round<8&&index===planned.length&&!incompleteProbe&&last&&row.source===predecessor.source&&row.adoption===predecessor.adoption&&digestPattern.test(row.checkpoint_sha256),'LEARNING_EPOCH');requalifyMemory(memory);qualified=true;if(!cohortEpochs&&report.cohort_policy===COHORT_POLICY)cohortStrict=true;continue;}
   if(row.type==='ROUND'){must(row.round===round+1,'LEARNING_ROUND_ORDER');round=row.round;key=row.key;qualification=row.qualification;profile=row.profile;must(row.qualified===undefined,'QUALIFIED_ROUND');requested=qualified?row.qualifiedRequests:[];must(qualified?Array.isArray(requested)&&requested.length<=row.plan.length&&new Set(requested).size===requested.length&&requested.every(id=>row.plan.some(t=>t.requestId===id)):row.qualifiedRequests===undefined,'QUALIFIED_PLAN_REPLAY');planned=row.plan;index=0;must(Array.isArray(planned)&&sha(planned)===row.plan_sha256,'LEARNING_PLAN_DIGEST');must(sha(row.learned)===sha(memory.get(key)??initialKnowledge()),'LEARNING_PRIOR');eligible=row.eligible;
    if(contextual){ruleKey=keyOf({profile:row.profile,rule:row.rule});grounding=row.grounding??null;if(grounding)must(validGrounding(grounding,planned,report.scope,qualified),'GROUND_REPLAY_BINDING');must(qualified?validCorpusFamilies(row.corpusFamilies,grounding,report.history.filter(e=>e.round<round)):row.corpusFamilies===undefined,'LEARNING_CORPUS_FAMILY_REPLAY');const context=grounding?{proofRequired:grounding.spec.proofRequired,maxAnswerBytes:grounding.spec.maxAnswerBytes}:contextFor(planned);must(sha(context)===sha(row.context)&&row.ruleKey===ruleKey&&key===contextualKey(ruleKey,context)&&row.globalBlocked===unsafe.has(ruleKey)&&typeof eligible==='boolean'&&(!eligible||ruleKey!==null)&&round<=8,'LEARNING_CONTEXT_BINDING');
     must(Array.isArray(row.trainingTexts)&&row.trainingTexts.length>=2&&row.trainingTexts.length<=120&&Array.isArray(row.evaluationTexts)&&row.evaluationTexts.length>=15&&row.evaluationTexts.length<=120&&[...row.trainingTexts,...row.evaluationTexts].every(t=>typeof t==='string'&&!priorTasks.has(t))&&row.evaluationTexts.every(t=>!priorEvaluation.has(t)&&!corpus.has(t)),'LEARNING_CORPUS_REPLAY');
     plan(planned,row.trainingTexts.map(text=>({text})),row.evaluationTexts.map(text=>({text})));must(planned.every(t=>!used.has(t.requestId)&&!priorTasks.has(t.text)&&!corpus.has(t.text)),'LEARNING_PLAN_REPLAY');
     if(cohortStrict)checkProblemCohorts(planned,row.trainingTexts,row.evaluationTexts,priorTasks,corpus,priorEvaluation,grounding);
     probe=row.reassessment??null;if(probe)must(!incompleteProbe&&grounding&&planned.length===1&&eligible&&key&&memory.get(key)?.status==='SUSPENDED'&&!unsafe.has(ruleKey)&&fields(probe,['qualification','ruleKey'])&&probe.ruleKey===ruleKey&&/^[a-f0-9]{64}$/.test(probe.qualification)&&probe.qualification!==qualification&&!(memory.get(key).reassessmentDigests??[]).includes(grounding.witness.edge_sha256)&&!seenGrounding.has(sha([key,grounding.witness.edge_sha256])),'REASSESSMENT_REPLAY_SCOPE');
     if(probe)incompleteProbe=true;
     if(grounding)seenGrounding.add(sha([key,grounding.witness.edge_sha256]));
     for(const t of planned)priorTasks.add(t.text);for(const t of [...row.trainingTexts,...row.evaluationTexts])corpus.add(t);for(const t of row.evaluationTexts)priorEvaluation.add(t);
    }
    continue;}
   must(row.type==='OBSERVATION'&&row.round===round&&row.key===key&&row.qualification===qualification&&!used.has(row.task.requestId),'LEARNING_HISTORY_ORDER');used.add(row.task.requestId);must(sha(row.task)===sha(planned[index++])&&typeof row.selected==='boolean'&&row.baseline.receipt.scope===report.scope&&row.actual.receipt.scope===report.scope&&row.baseline.receipt.seq===row.input_seq+1&&row.actual.receipt.seq===row.input_seq+1,'LEARNING_HISTORY_BINDING');
   // Recompute actual answer measurements from recorded native receipts. This
   // checks internal consistency only, not a trusted signature or state replay.
   const arm=x=>({result:{answer:x.answer,receipt:x.receipt,permissions:x.permissions,persistence:x.persistence}});
   if(contextual){if(grounding)must(grounding.witness.state_sha256===row.input_receipt_state_sha256,'GROUND_REPLAY_STATE');must(/^[a-f0-9]{64}$/.test(row.input_receipt_state_sha256)&&(!last||last.actual.receipt.state_sha256===row.input_receipt_state_sha256&&last.actual.receipt.seq===row.input_seq),'LEARNING_STATE_CHAIN');last=row;lastObservationDigest=digest;}
   const a=measure(row.task,arm(row.baseline)),b=measure(row.task,arm(row.actual));must(sha(a)===sha(row.baseline.measurement)&&sha(b)===sha(row.actual.measurement),'LEARNING_MEASUREMENT');
   if(row.comparison!==undefined){must(contextual&&['MATCHED_EXECUTED','VETO_BASELINE_ONLY'].includes(row.comparison),'LEARNING_COMPARISON_MODE');if(row.comparison==='VETO_BASELINE_ONLY')must(!row.selected&&(memory.get(key)?.status==='SUSPENDED'||unsafe.has(ruleKey))&&sha(row.baseline)===sha(row.actual),'LEARNING_COMPARISON_BINDING');}
   if(row.comparison_worker!==undefined)must(contextual&&((row.comparison==='MATCHED_EXECUTED'&&row.comparison_worker==='BASELINE_ONLY_NO_QUALIFICATION')||(row.comparison==='VETO_BASELINE_ONLY'&&row.comparison_worker==='NONE')),'LEARNING_COMPARATOR_MODE');
   must(qualified?verifyQualified(row,report.scope,profile)&&requested.includes(row.task.requestId)===(row.qualified.classification!=='NOT_REQUESTED'):row.qualified===undefined,'QUALIFIED_REPLAY');
   let expected=memory.get(key)??initialKnowledge(),classification='BASELINE_ONLY';if(row.selected){must(key&&eligible===true&&expected.status!=='SUSPENDED'&&!unsafe.has(ruleKey),'LEARNING_HISTORY_SELECTION');const revised=qualified?reduceQualified(expected,a,b,row.qualified,grounding,report.history,key,round,false,unsafe.has(ruleKey)):reduce(expected,a,b);({knowledge:expected,classification}=revised);memory.set(key,expected);if(contextual&&(!b.semantic||revised.unsafe))unsafe.add(ruleKey);}
   if(probe){
    must(!row.selected&&fields(row.reassessment,['qualification','alternative'])&&row.reassessment.qualification===probe.qualification,'REASSESSMENT_REPLAY_BINDING');
    const p=row.reassessment.alternative;must(p.receipt.scope===report.scope&&p.receipt.seq===row.input_seq+1,'REASSESSMENT_REPLAY_RECEIPT');
    const pm=measure(row.task,arm(p));must(sha(pm)===sha(p.measurement),'REASSESSMENT_REPLAY_MEASUREMENT');
    const revised=qualified?reduceQualified(expected,b,pm,row.qualified,grounding,report.history,key,round,true,unsafe.has(ruleKey)):reduceReassessment(expected,b,pm,grounding.witness.edge_sha256,unsafe.has(ruleKey));expected=revised.knowledge;classification=revised.classification;memory.set(key,expected);if(revised.unsafe)unsafe.add(ruleKey);incompleteProbe=false;
   }else must(row.reassessment===undefined,'REASSESSMENT_UNDECLARED');
   must(classification===row.classification&&sha(expected)===sha(row.learned),'LEARNING_REDUCTION');if(contextual)must(row.globalBlocked===unsafe.has(ruleKey),'LEARNING_CONTEXT_SAFETY');
  }
  return (!qualifiedReport||qualified)&&tail===report.tail&&round===report.round&&sha(Object.fromEntries(memory))===sha(report.knowledge)&&(!contextual||sha([...unsafe])===sha(report.unsafe));
 }catch{return false;}
}

// Independent bounded reference for precommit criteria, never for native answers.
// Only positive, fresh, attributed dependency graphs are supported here. An
// unsupported graph, ambiguous shortest proof or exhausted budget is a blocker,
// not an invitation to relax the operator's proof or answer-size requirements.
function shortestGrounded(es,from,to,relation){
  const adj=new Map();for(const e of es){if(e.a===from?e.relation!=='DEPENDS_ON':!['DEPENDS_ON',relation].includes(e.relation))continue;let next=adj.get(e.a);if(!next){next=new Set();adj.set(e.a,next);}next.add(e.b);}
  const q=[from],dist=new Map([[from,0]]),count=new Map([[from,1n]]),parent=new Map();
  for(let i=0;i<q.length;i++){const a=q[i],d=dist.get(a);if(dist.has(to)&&d>=dist.get(to))break;
   for(const b of adj.get(a)??[]){if(!dist.has(b)){dist.set(b,d+1);count.set(b,count.get(a));parent.set(b,a);q.push(b);}else if(dist.get(b)===d+1)count.set(b,count.get(b)+count.get(a));}
  }
  const n=count.get(to)??0n;must(n<=4096n,'GROUND_SEARCH_BUDGET');
  let path=null;if(n===1n){path=[to];while(path[0]!==from)path.unshift(parent.get(path[0]));}
  return {count:Number(n),path};
 }
export function projectGroundObservation(edges,spec){
 const query=parseAdaptiveRevisionRequest(spec.text);
 if(!query||!Array.isArray(edges)||edges.length>128||!edges.every(e=>fields(e,['a','b','relation','family'])&&typeof e.a==='string'&&typeof e.b==='string'&&e.a.length<=80&&e.b.length<=80&&/^[a-z][a-z0-9-]*(?: [a-z][a-z0-9-]*){0,3}$/.test(e.a)&&/^[a-z][a-z0-9-]*(?: [a-z][a-z0-9-]*){0,3}$/.test(e.b)&&['DEPENDS_ON','CONSTRAINS','PART_OF'].includes(e.relation)&&/^[a-f0-9]{64}$/.test(e.family)))return {status:'ABSTAIN',reason:'UNSUPPORTED_PROJECTION',authority:0,independence:'NOT_ATTESTED'};
 const {from,to,relation,family}=query;
 // Only licensed source-to-target walks can contribute to reachability or proof.
 const licensed=edges.filter(e=>e.a===from?e.relation==='DEPENDS_ON':['DEPENDS_ON',relation].includes(e.relation));
 const closure=(start,es,reverse=false)=>{const seen=new Set([start]),q=[start];for(let i=0;i<q.length;i++)for(const e of es){const a=reverse?e.b:e.a,b=reverse?e.a:e.b;if(a===q[i]&&!seen.has(b)){seen.add(b);q.push(b);}}return seen;};
 const front=closure(from,licensed),back=closure(to,licensed,true);
 let relevant=licensed.filter(e=>front.has(e.a)&&back.has(e.b));
 // Presence of the queried family is itself a precondition, even off-path.
 if(!relevant.some(e=>e.family===family)){const marker=edges.find(e=>e.family===family);if(marker)relevant=[...relevant,marker];}
 edges=relevant;
 const groups=[...new Set(edges.map(e=>e.family))].sort();
 if(groups.length>8)return {status:'ABSTAIN',reason:'FAMILY_BUDGET',authority:0,independence:'NOT_ATTESTED'};
 const solve=es=>shortestGrounded(es,from,to,relation);
 try{
  // Every residual is a base reachability result for an already enumerated
  // subset. Reuse that result; neither re-solve nor hash the two finite labels.
  const bits=new Map(groups.map((f,i)=>[f,1<<i])),withdrawn=bits.get(family)??0;
  const licensedMasks=edges.filter(e=>e.a===from?e.relation==='DEPENDS_ON':['DEPENDS_ON',relation].includes(e.relation));
  const reachable=Array.from({length:2**groups.length},(_,mask)=>closure(from,licensedMasks.filter(e=>mask&bits.get(e.family))).has(to));
  const table=reachable.map((base,mask)=>[base?'DERIVED':'UNKNOWN',
   !base||!(mask&withdrawn)?'NOT_QUALIFIABLE':reachable[mask&~withdrawn]?'DERIVED':'UNKNOWN']);
  const active=groups.map((_,i)=>i).filter(i=>table.some((v,m)=>{const other=table[m^(1<<i)];return v[0]!==other[0]||v[1]!==other[1];}));
  const decision=sha([active.map(i=>groups[i]),table.filter((_,m)=>groups.every((_,i)=>active.includes(i)||!(m&(1<<i))))]);
  const base=solve(edges),residual=base.count&&edges.some(e=>e.family===family)?solve(edges.filter(({family:origin})=>origin!==family)):null;
  const path=residual?.path??null;
  const supports=path?path.slice(0,-1).map((a,i)=>[...new Set(edges.filter(e=>e.a===a&&e.b===path[i+1]&&e.family!==family&&(a===from?e.relation==='DEPENDS_ON':['DEPENDS_ON',relation].includes(e.relation))).map(e=>e.family))].sort()):null;
  const proof=path?sha([path,supports]):null;
  return {status:'LOCAL_PROJECTED',decision,proof,identity:sha([decision,spec.proofRequired?proof:null]),decisionFamilies:active.map(i=>groups[i]),proofFamilies:[...new Set((supports??[]).flat())].sort(),base_paths:base.count,residual_paths:residual?.count??null,path,authority:0,independence:'NOT_ATTESTED'};
 }catch(e){if(e.message!=='GROUND_SEARCH_BUDGET')throw e;return {status:'ABSTAIN',reason:'GROUND_SEARCH_BUDGET',authority:0,independence:'NOT_ATTESTED'};}
}

export function deriveGroundedTask(spec,state,asOf,qualified=false){
 must(fields(spec,['text','requestId','language','proofRequired','maxAnswerBytes'])&&typeof spec.proofRequired==='boolean'&&typeof spec.text==='string'&&parseAdaptiveRevisionRequest(spec.text),'GROUND_SPEC');
 const {model,from,to,family,language,relation}=parseAdaptiveRevisionRequest(spec.text),time=Date.parse(asOf);
 must(language===spec.language,'GROUND_SPEC');
 must(Number.isFinite(time)&&typeof asOf==='string'&&state&&typeof state.scope==='string'&&state.claims&&typeof state.claims==='object'&&from!==to&&Array.isArray(state.revokedSourceFingerprints??[])&&Array.isArray(state.revokedSourceAliases??[]),'GROUND_STATE');
 const edges=[];
 for(const c of Object.values(state.claims)){
  // Match the native core model jurisdiction before applying the narrower
  // research grammar. Unknown/unscoped and in-model claims still fail closed.
  const scope=/^(?:In model|Nel modello) ([a-zA-Z0-9_-]{1,40}), /iu.exec(c.statement);
  if(scope&&scope[1].toLowerCase()!==model)continue;
  const p=/^In model ([a-z0-9_-]+), ([a-z][a-z0-9-]*(?: [a-z][a-z0-9-]*){0,3}) (depends on|constrains|is part of) ([a-z][a-z0-9-]*(?: [a-z][a-z0-9-]*){0,3})\.$/u.exec(c.statement);
  must(p&&c.contradictions.length===0,'GROUND_UNSUPPORTED_CLAIM');
  if(p[1]!==model)continue;
  for(const e of c.supports){must(e.sourceType==='user'&&/^[a-f0-9]{64}$/.test(e.sourceFingerprint??'')&&e.familyKey==='sha256:'+e.sourceFingerprint&&(e.expiresAt==null)&&(e.observedAt==null||Number.isFinite(Date.parse(e.observedAt))&&Date.parse(e.observedAt)<=time)&&!(state.revokedSourceFingerprints??[]).includes(e.sourceFingerprint)&&!(state.revokedSourceAliases??[]).includes(e.key),'GROUND_UNSUPPORTED_SOURCE');edges.push({a:p[2],b:p[4],relation:({'depends on':'DEPENDS_ON','constrains':'CONSTRAINS','is part of':'PART_OF'})[p[3]],family:e.sourceFingerprint});}
 }
 must(edges.length<=128&&(state.revokedSourceFingerprints??[]).length<256&&(state.revokedSourceAliases??[]).length<384,'GROUND_BUDGET');
 // Count shortest vertex paths, not all simple paths. Parallel supports do
 // not multiply a vertex path. Distances form an acyclic counting order;
 // first-hop licensing and the exact ambiguity witness remain unchanged.
 const solve=es=>shortestGrounded(es,from,to,relation);
 const base=solve(edges),residual=base.count&&edges.some(e=>e.family===family)?solve(edges.filter(e=>e.family!==family)):null;
 const outcome=residual===null?'NOT_QUALIFIABLE':residual.count?'DERIVED':'UNKNOWN';
 const needsPath=spec.proofRequired&&outcome==='DERIVED';must(!needsPath||residual.count===1&&residual.path.length<=16,'GROUND_AMBIGUOUS_PROOF');
 const expected={status:base.count?'DERIVED':'UNKNOWN',outcome,path:needsPath?residual.path:null};
 const {proofRequired,...rest}=spec,task=plan([{...rest,expected}],[],[])[0];
 return {task,witness:{schema:'ikant-grounded-criterion/1',scope:state.scope,state_sha256:stateDigest(state),as_of:asOf,edge_sha256:sha(edges),base_paths:base.count,residual_paths:residual?.count??null,proofRequired,authority:0,external:'BLOCKED_EXTERNAL'},...(qualified?{projection:{edges,value:projectGroundObservation(edges,spec)}}:{})};
}

function validGrounding(g,planned,scope,qualified=false){
 const w=g?.witness,t=planned[0],p=g?.spec;
 return (qualified?fields(g,['spec','asOf','task','witness','projection'])&&sha(g.projection.edges)===w.edge_sha256&&sha(projectGroundObservation(g.projection.edges,p))===sha(g.projection.value)&&(g.projection.value.status!=='LOCAL_PROJECTED'||g.projection.value.base_paths===w.base_paths&&g.projection.value.residual_paths===w.residual_paths&&(t.expected.path===null||sha(g.projection.value.path)===sha(t.expected.path))):fields(g,['spec','asOf','task','witness']))&&fields(p,['text','requestId','language','proofRequired','maxAnswerBytes'])&&planned.length===1&&sha(g.task)===sha(t)&&p.text===t.text&&p.requestId===t.requestId&&p.language===t.language&&p.maxAnswerBytes===t.maxAnswerBytes&&typeof p.proofRequired==='boolean'&&w?.schema==='ikant-grounded-criterion/1'&&w.scope===scope&&w.as_of===g.asOf&&w.proofRequired===p.proofRequired&&w.authority===0&&w.external==='BLOCKED_EXTERNAL'&&/^[a-f0-9]{64}$/.test(w.state_sha256)&&/^[a-f0-9]{64}$/.test(w.edge_sha256)&&Number.isSafeInteger(w.base_paths)&&w.base_paths>=0&&(w.residual_paths===null||Number.isSafeInteger(w.residual_paths)&&w.residual_paths>=0)&&t.expected.status===(w.base_paths?'DERIVED':'UNKNOWN')&&t.expected.outcome===(w.residual_paths===null?'NOT_QUALIFIABLE':w.residual_paths?'DERIVED':'UNKNOWN')&&(t.expected.path!==null)===(p.proofRequired&&w.residual_paths>0);
}
// A conservative local stopping recommendation, never an authorization.
// No tail averaging: each required context needs repeated accepted outcomes.
export function assessScopedConvergence(report){
 const out=(decision,reason)=>({decision,reason:decision==='REPLAN'&&['INSUFFICIENT_ACCEPTED_TAIL','CONTEXT_NOT_STABLE','CONTEXT_COVERAGE'].includes(reason)&&!roundBudgetAvailable(report.round,report.history)?'FINITE_BUDGET_EXHAUSTED':reason,authority:0,external:'BLOCKED_EXTERNAL'});
 if(!replayLearningHistory(report)||!['ikant-local-strategy-learning/2',QUALIFIED_SCHEMA].includes(report.schema))return out('REPLAN','INVALID_OR_UNSUPPORTED_HISTORY');
 if(report.unsafe.length)return out('REPLAN','SEMANTIC_VETO');
 const active=report.history.slice(report.history.findLastIndex(e=>['EPOCH','COHORT_EPOCH','SELF_EPOCH','METHOD_EPOCH'].includes(e.type))+1);
 const rounds=active.filter(e=>e.type==='ROUND'),obs=active.filter(e=>e.type==='OBSERVATION');
 if(rounds.some(r=>obs.filter(o=>o.round===r.round).length!==r.plan.length))return out('REPLAN','UNFINISHED_PLAN');
 const tail=obs.slice(-4);
 if(tail.length!==4||tail.some(o=>o.actual.measurement.accepted!==true))return out('REPLAN','INSUFFICIENT_ACCEPTED_TAIL');
 const group=new Map(),ruleKeys=new Set();
 for(const o of tail){const r=rounds.find(r=>r.round===o.round);ruleKeys.add(r.ruleKey);const k=r.key,v=group.get(k)??{count:0,kind:r.context.proofRequired?'PROOF':'CONCISE'};
  const valid=v.kind==='PROOF'?o.selected&&o.classification==='BENEFIT'&&o.learned.status==='RETAIN':!o.selected&&o.classification==='BASELINE_ONLY'&&o.learned.status==='SUSPENDED';
  if(!valid||!k)return out('REPLAN','CONTEXT_NOT_STABLE');v.count++;group.set(k,v);
 }
 if(ruleKeys.size!==1||group.size!==2||[...group.values()].some(v=>v.count!==2)||new Set([...group.values()].map(v=>v.kind)).size!==2)return out('REPLAN','CONTEXT_COVERAGE');
 return out('STOP_SCOPED','REPEATED_ACCEPTED_PROOF_AND_CONCISE_OUTCOMES');
}
