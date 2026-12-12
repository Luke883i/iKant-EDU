// Explicit local operator host, not a network service or production admission.
// A dedicated worker owns one ephemeral StateVault and serial native turns.
import {Worker,isMainThread,parentPort,workerData} from 'node:worker_threads';
import {createHash,randomBytes} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {performance} from 'node:perf_hooks';
const sha=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex');
const pins={
 'assets/branding/ikant-oneshell.png':'cc6fa4eeb31ae76c4db35d8a571799c355014a1a',
 'ontology.json':'bce115479b4762f36de641eba686718f3a350756',
 'scripts/adaptive-strategy-synthesis.mjs':'2227432ac75341045ec53aa37a36104128b65e00',
 'src/cognitive-backlog.mjs':'35bd963f5819d1dc2e1accc3cb214ed838c41858',
 'src/core.mjs':'9c36652c24e30b373039dba74a9dc36714de30e6',
 'src/decision-control-admission.mjs':'74e09913f838a8adf5d627a16e02d6ef4119f719',
 'src/faculties.mjs':'bb1ffdef6d3c9709afda0e689bb9a823f8a6e070',
 'src/focus-trust-policy.mjs':'613df8beee52d3a7180b938b0ac705721dc29f97',
 'src/governed-session.mjs':'8116a256d0f4c5133df8c4ab112b7e79e415d674',
 'src/k3-release-candidate.mjs':'38595d06e889cd6572dd3396dfb27770d67a9f43',
 'src/m2-identity.mjs':'47a1ccd5504e5f62fb932c5b593c020cd0cef46b',
 'src/m2-loopback.mjs':'0c006208dc3e834be10f044185a14a3d10cdca4a',
 'src/m2-workos-identity.mjs':'002f17b1ef3835d4e4d42b39b4a348544eabac6e',
 'src/oneshell-visual.mjs':'ab46c26cc5992d04d7c9066de1fbd5cad6538396',
 'src/oneshell.mjs':'77fd1d1c629cd8cd6a750603b594d0349f5bff8c',
 'src/openai-responses.mjs':'31b54a0287e5825bc1435968c477cda6b5c72e61',
 'src/paired-llm.mjs':'3988b9424ec367057731998538de0a6ca4f92ec2',
 'src/render-ingress.mjs':'8ab60fa8011e741186d12cfe222e251a405c98bf',
 'src/server.mjs':'df26d6665275dd1ee4c04ff03d0f0399c6aa83ae',
 'src/session-bootstrap.mjs':'ff53d43df8c9323b9711362a481e27ef37d21e06',
 'src/session-chat.mjs':'2c67e3e5a917d7fee521cb3b624332d7240d4c70',
 'src/shared-ux-projection.mjs':'8a7144d0c06f324f99683e3a834455e50ee1baba',
 'src/store.mjs':'6d07f92fb7a40c519a1627d6afc15e5414ca8cb0',
 'src/witness-fence.mjs':'db7a4f2d441a326a2c67b1c1ce6ac1b0875a1c2b'};
const must=(v,e)=>{if(!v)throw Error(e);};
const adapterSha=createHash('sha256').update(readFileSync(new URL(import.meta.url))).digest('hex');
function verifySources(){must(createHash('sha256').update(readFileSync(new URL(import.meta.url))).digest('hex')===adapterSha,'ADOPTION_ADAPTER_DRIFT');for(const [p,expected] of Object.entries(pins)){const b=readFileSync(new URL('../'+p,import.meta.url));must(createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex')===expected,'SOURCE_DRIFT:'+p);}}
const common={IKANT_COGNITION_MODE:'COMPLETE',IKANT_COMPOSITION_MODE:'ON',IKANT_DIALOGUE_KNOWLEDGE_MODE:'ON',IKANT_FOCUS_MODE:'OFF',IKANT_ADAPTIVE_STRATEGY_MODE:'OFF'};
const controls=['IKANT_EPISTEMIC_REVISION_MODE','IKANT_COGNITIVE_UTILITY_MODE'];
const profiles={PR93:['OFF','ON'],REVISION_ONLY:['ON','OFF'],COMPLETE:['ON','ON']};
const settings=(profile,enable=[])=>({...common,...(profile==='COMPLETE'?{IKANT_FOCUS_MODE:'SHADOW',IKANT_ADAPTIVE_STRATEGY_MODE:'SHADOW'}:{}),...Object.fromEntries(controls.map((k,i)=>[k,enable.includes(i)?'ON':profiles[profile][i]]))});
const name=/^[A-Za-z0-9_-]{1,90}$/u;
const fields=(x,keys)=>x&&Object.getPrototypeOf(x)===Object.prototype&&Object.keys(x).sort().join('|')===keys.slice().sort().join('|');
// One postcommit observation, no change to public Chat/MCP.
// A trusted caller supplies the pin before dispatch; not an external signature.
export function canonicalAttributedAnswer(answer){
 if(typeof answer!=='string'||answer.length>8192)return null;
 let valid=true;const normalized=answer.replace(/(Attributed sources|Residual sources|Contrary sources|Fonti attribuite|Fonti residue attribuite|Fonti contrarie): ([^.]+)\./gu,(whole,label,list)=>{
  const ids=list.split(', ');if(ids.some(x=>!/^(?:user|document|repository|live|inference|memory):[\w-]{1,90}$/u.test(x))||new Set(ids).size!==ids.length){valid=false;return whole;}
  return label+': '+ids.sort().join(', ')+'.';
 });return valid?normalized:null;
}
export function scoreWorkerObservation({criterion:c,pin,before,after,initial,turn,result,input,surface,principal,session,profile,start,end,elapsed,cpu,operations}, {verifyLocalTurnReceipt,commonTextFingerprint,scoreSynthesisTurn,assessFreshness}){
 const zero={schema:'lab-worker-value-observation/2',qualified:false,accepted:false,credit:0,authority:0,independence:'NOT_ATTESTED',external:'BLOCKED_EXTERNAL'};
 try{
  const r=turn.result,p=r.integration.epistemic_projection;
  const keys=['schema','scope','profile','surface','input_sha256','expected','answers','language','stratum','mandatory','maxAnswerBytes','time'];
  const binding=fields(c,keys)&&c.schema==='lab-worker-criterion/1'&&sha(c)===pin&&c.scope===principal+':'+session&&c.profile===profile&&c.surface===surface&&c.input_sha256===sha([before,input])&&['en','it'].includes(c.language)&&['knowledge','decision','continuity'].includes(c.stratum)&&Array.isArray(c.mandatory)&&fields(c.expected,['status','outcome','path'])&&Array.isArray(c.answers)&&c.answers.length>=1&&c.answers.length<=(c.expected.path===null?2:1)&&c.answers.every(x=>typeof x==='string'&&canonicalAttributedAnswer(x)!==null)&&new Set(c.answers.map(canonicalAttributedAnswer)).size===c.answers.length&&Number.isSafeInteger(c.maxAnswerBytes)&&c.maxAnswerBytes>0&&c.maxAnswerBytes<=8192;
  const timeShape=fields(c.time,['notBefore','notAfter','maxElapsedMs'])&&Number.isSafeInteger(c.time.notBefore)&&Number.isSafeInteger(c.time.notAfter)&&c.time.notAfter>=c.time.notBefore&&c.time.notAfter-c.time.notBefore<=60000&&Number.isSafeInteger(c.time.maxElapsedMs)&&c.time.maxElapsedMs>0&&c.time.maxElapsedMs<=60000;
  const asOf=Date.parse(p?.as_of),timing=timeShape&&start>=c.time.notBefore&&end<=c.time.notAfter&&end>=start&&asOf>=start&&asOf<=end&&elapsed>=0&&elapsed<=c.time.maxElapsedMs&&p.query_sha256===createHash('sha256').update(input.text.trim()).digest('hex')&&(c.expected.outcome===null||p.counterfactual_revision?.family_sha256===input.text.slice(-65,-1));
  // Same interval does not establish a matched causal exposure if evidence expires.
  // Reuse the native freshness projection; this is deliberately conservative.
  const freshness=timeShape&&sha(assessFreshness(before,new Date(c.time.notBefore).toISOString()))===sha(assessFreshness(before,new Date(c.time.notAfter).toISOString()));
  const receipt=verifyLocalTurnReceipt({state:after,result:r,text:input.text,principal,session});
  const observed=operations===1&&sha(initial)===sha(before)&&sha(turn.state)===sha(after)&&r.answer===result.answer&&sha(r.receipt)===sha(result.receipt)&&r.request_id===input.requestId;
  const allowed=new Set(['seq','turns','recent','requestKeys','psyche','self','last']);
  const protectedEffects=[...new Set([...Object.keys(before),...Object.keys(after)])].filter(k=>!allowed.has(k)).every(k=>sha([before[k]])===sha([after[k]]));
  const recent=[...before.recent,{turn:before.turns+1,request_sha256:r.receipt.request_sha256,intent:r.intent.kind,language:r.intent.language}].slice(-6);
  const ledger=[...before.requestKeys,{id:input.requestId,fingerprint:commonTextFingerprint({...input,session,persist:false}),turn:after.turns}];
  const transition=after.seq===before.seq+1&&after.turns===before.turns+1&&sha(after.recent)===sha(recent)&&sha(after.requestKeys)===sha(ledger);
  const nonTarget=r.memory.opt_in_requested===false&&r.memory.persisted_by_core===false&&r.provider_memory_shared===false&&r.feedback_binding===null&&r.provider_executed===false&&r.permissions.material_action===false&&r.permissions.external_execution===false&&turn.persistence.durable===false&&r.receipt.external_truth==='NOT_ATTESTED';
  const duties=sha(r.integration.needs)===sha(c.mandatory),legacy=scoreSynthesisTurn(c,turn);
  const normal=canonicalAttributedAnswer(r.answer),expected=c.answers.map(canonicalAttributedAnswer),attributed=normal!==null&&expected.includes(normal);
  const bytes=Buffer.byteLength(r.answer,'utf8'),withinBudget=bytes<=c.maxAnswerBytes;
  const qualified=!!(binding&&timing&&freshness&&receipt&&observed&&protectedEffects&&transition&&nonTarget&&duties);
  return {...zero,binding:!!binding,timing:!!timing,freshness:!!freshness,receipt,observed,protectedEffects,transition,nonTarget,duties,attributed,formatExact:c.answers.includes(r.answer),withinBudget,qualified,accepted:qualified&&attributed&&withinBudget&&legacy.correct&&!legacy.critical,bytes,legacy,criterion_sha256:pin,input_sha256:sha([before,input]),input_state_sha256:sha(before),receipt_sha256:sha(r.receipt),receipt_state_sha256:r.receipt.state_sha256,request_sha256:r.receipt.request_sha256,state_sha256:sha(after),mutable_sha256:sha([after.psyche,after.self,after.last]),answer_sha256:r.receipt.answer_sha256,operations,cost:{wall_ms:elapsed,process_cpu_us:cpu.user+cpu.system,scope:'DISPATCH_WITH_CAPTURE_PROCESS_CPU_NOT_THREAD_ISOLATED'},time:{start,end,as_of:p?.as_of},independence:'NOT_ATTESTED'};
 }catch{return {...zero,reason:'OBSERVATION_UNAVAILABLE'};}
}

// Only the trusted local host receives this API. No wire endpoint exposes a grant.
export async function openAdaptiveLocalRuntime({principal,session,profile='PR93',state,training,heldout,baselineOnly=false}={}){
 must(typeof principal==='string'&&typeof session==='string'&&name.test(principal)&&name.test(session)&&Object.hasOwn(profiles,profile),'LOCAL_SCOPE_OR_PROFILE');
 // An ungranted comparator needs the exact baseline profile, not a second strategy search.
 must(typeof baselineOnly==='boolean'&&(!baselineOnly||training===undefined&&heldout===undefined)&&(profile!=='COMPLETE'||baselineOnly),'ADOPTION_BASELINE_SCOPE');
 const worker=new Worker(new URL(import.meta.url),{workerData:{kind:'LOCAL_ADAPTIVE_WORKER',principal,session,profile,state,training,heldout,baselineOnly},env:settings(profile),execArgv:[]});
 let pending,closed=false;
 const fail=e=>{closed=true;if(pending){pending.reject(e);pending=null;}};
 worker.on('error',fail);worker.on('exit',()=>fail(Error('LOCAL_WORKER_CLOSED')));
 worker.on('message',m=>{const p=pending;pending=null;if(!p)return;if(m.ok)p.resolve(m.value);else p.reject(Error(m.error));});
 const ready=new Promise((resolve,reject)=>{pending={resolve,reject};});
 let qualification;try{qualification=await ready;}catch(e){await worker.terminate();throw e;}
 const send=(op,data=null)=>new Promise((resolve,reject)=>{if(closed||pending)return reject(Error('LOCAL_WORKER_CLOSED_OR_BUSY'));pending={resolve,reject};try{worker.postMessage({op,data});}catch(e){pending=null;reject(e);}});
 return Object.freeze({qualification,authorize:grant=>send('authorize',grant),revoke:()=>send('revoke'),turn:(surface,input,contract=null)=>send('turn',{surface,input,contract}),readState:()=>send('state'),close:async()=>{closed=true;await worker.terminate();}});
}
async function workerMain(){
 verifySources();
 const {principal,session,profile,state,training,heldout,baselineOnly}=workerData,scope=principal+':'+session;
 const [{synthesizeStrategy,qualifySynthesizedStrategy,scoreSynthesisTurn},{StateVault},{createSessionChatRuntime},{createMcpRuntime},{validateState,initialState,parseAdaptiveRevisionRequest,verifyLocalTurnReceipt,commonTextFingerprint,assessFreshness}]=await Promise.all([
  import('./adaptive-strategy-synthesis.mjs'),import('../src/store.mjs'),import('../src/session-chat.mjs'),import('../src/server.mjs'),import('../src/core.mjs')]);
 must(typeof baselineOnly==='boolean'&&(!baselineOnly||training===undefined&&heldout===undefined)&&(profile!=='COMPLETE'||baselineOnly),'ADOPTION_BASELINE_SCOPE');
 const d=baselineOnly?null:await synthesizeStrategy(training,profile),rule=d?.strategy??null;
 const study=rule?await qualifySynthesizedStrategy(rule,heldout):null;
 const eligible=study?.qualification.eligible===true&&rule.selector==='REVISION_REQUEST'&&rule.enable.length===1&&profiles[profile][rule.enable[0]]==='OFF'&&heldout.every(t=>!!parseAdaptiveRevisionRequest(t.text)===(t.expected.outcome!==null))&&study.pairs.every(p=>p.alternative.score.correct===true&&p.row.qB>=p.row.qA&&p.row.epiB>=p.row.epiA&&sha(p.baseline.settings)===sha(settings(profile))&&sha(p.alternative.settings)===sha(settings(profile,p.expected.outcome===null?[]:rule.enable)));
 // The report itself is retained only inside the worker. A digest is not a signature.
 const qualification={schema:'ikant-local-adaptive-qualification/1',scope,profile,...(baselineOnly?{baseline_only:true}:{}),eligible:!!eligible,comparison_scope:baselineOnly?'UNGRANTED_BASELINE':'HISTORICAL_LOCAL_RESEARCH_ONLY',incremental:study?.incremental??null,rule:rule??null,qualification_sha256:sha([randomBytes(32).toString('hex'),scope,profile,pins,adapterSha,state??null,study]),pairs:study?.pairs.length??0,gains:study?.pairs.filter(p=>p.row.epiB>p.row.epiA).length??0,authority:0,external:'BLOCKED_EXTERNAL'};
 let captured=null,operations=0,captureEnabled=false;
 class ObservedVault extends StateVault{
  async transact(p,s,op,options){
   if(!captureEnabled)return super.transact(p,s,op,options);
   let inputState;const out=await super.transact(p,s,async state=>{operations++;inputState=structuredClone(state);return await op(state);},options);
   if(out.noWrite!==true)captured={initial:inputState,turn:out};return out;
  }
 }
 const vault=new ObservedVault();const seed=state??initialState(principal,session);validateState(seed,principal,session);if(seed.seq>0)vault.commit(principal,session,seed,{durable:false,eventType:'LOCAL_ADAPTIVE_SEED'});else must(sha(seed)===sha(initialState(principal,session)),'INVALID_EMPTY_SEED');
 const chat=createSessionChatRuntime({vault,principal}),mcp=createMcpRuntime({vault,principal});
 let grant=null,issued=false,busy=false,sourceBlocked=false;
 async function dispatch({op,data}){
  if(op==='state')return vault.load(principal,session);
  if(op==='revoke'){grant=null;issued=true;return {status:'REVOKED',authority:0};}
  must(!sourceBlocked,'ADOPTION_SOURCE_BLOCKED');
  try{verifySources();}catch(e){grant=null;issued=true;sourceBlocked=true;throw e;}
  if(op==='authorize'){
   must(!baselineOnly,'ADOPTION_GRANT_REJECTED');
   must(eligible&&!issued&&fields(data,['ack','scope','qualification_sha256','ttlMs','maxTurns'])&&data.ack==='LOCAL_OPERATOR_ADOPT_QUALIFIED_STRATEGY'&&data.scope===scope&&data.qualification_sha256===qualification.qualification_sha256&&Number.isSafeInteger(data.ttlMs)&&data.ttlMs>=1&&data.ttlMs<=600000&&Number.isSafeInteger(data.maxTurns)&&data.maxTurns>=1&&data.maxTurns<=64,'ADOPTION_GRANT_REJECTED');
   issued=true;grant={deadline:performance.now()+data.ttlMs,remaining:data.maxTurns};return {status:'AUTHORIZED_LOCAL_ONLY',authority:0};
  }
  must(op==='turn'&&fields(data,['surface','input','contract'])&&['chat','mcp'].includes(data.surface)&&fields(data.input,['text','requestId'])&&typeof data.input.text==='string'&&data.input.text.length<=4096&&data.input.text.trim()&&typeof data.input.requestId==='string'&&name.test(data.input.requestId),'ADOPTION_TURN_SCOPE');
  const {surface,input,contract}=data,before=vault.load(principal,session),retry=before.requestKeys.some(x=>x.id===input.requestId);
  const selected=!!(grant&&grant.remaining>0&&performance.now()<grant.deadline&&!retry&&parseAdaptiveRevisionRequest(input.text));
  const env=settings(profile,selected?rule.enable:[]);Object.assign(process.env,env);
  try{
   captured=null;operations=0;captureEnabled=contract!==null&&!retry;const start=captureEnabled?Date.now():null,tick=captureEnabled?performance.now():null,cpuStart=captureEnabled?process.cpuUsage():null;
   const args={...input,session,persist:false},result=await (surface==='chat'?chat.turn(args):mcp.callTool('ikant_turn',args));
   const after=vault.load(principal,session);const end=captureEnabled?Date.now():null,elapsed=captureEnabled?performance.now()-tick:null,cpu=captureEnabled?process.cpuUsage(cpuStart):null;
   if(retry){must(after.seq===before.seq&&result.status==='ALREADY_APPLIED','ADOPTION_RETRY');return {selected:false,status:'ALREADY_APPLIED',result,...(contract===null?{}:{observation:null}),authority:0};}
   must(after.seq===before.seq+1&&after.turns===before.turns+1&&result.receipt?.seq===after.seq&&result.receipt.provider_invoked===false&&result.receipt.external_truth==='NOT_ATTESTED'&&result.permissions.material_action===false&&result.permissions.external_execution===false&&result.persistence.durable===false,'ADOPTION_RECEIPT_OR_STATE');
   for(const k of ['claims','episodes','revokedSourceFingerprints','revokedSourceAliases','forecasts','cognitiveDeltas','tasks','k2CommandKeys'])must(sha(before[k]??null)===sha(after[k]??null),'ADOPTION_DURABLE_EFFECT:'+k);
   if(selected)grant.remaining--;
   // An unqualified observation must not retroactively revoke a committed user answer.
   if(contract===null)return {selected,status:selected?'SELECTED_LOCAL_ONLY':'BASELINE',result,authority:0};
   const observationTick=performance.now(),observationCpu=process.cpuUsage();
   const observation=contract===null?null:scoreWorkerObservation({criterion:contract?.criterion,pin:contract?.pin,before,after,initial:captured?.initial,turn:captured?.turn,result,input,surface,principal,session,profile,start,end,elapsed,cpu,operations},{verifyLocalTurnReceipt,commonTextFingerprint,scoreSynthesisTurn,assessFreshness});
   if(observation?.cost){const overhead=process.cpuUsage(observationCpu);observation.cost.scoring_wall_ms=performance.now()-observationTick;observation.cost.scoring_process_cpu_us=overhead.user+overhead.system;}
   captured=null;
   return {selected,status:selected?'SELECTED_LOCAL_ONLY':'BASELINE',result,observation,authority:0};
  }catch(e){grant=null;throw e;}finally{captureEnabled=false;captured=null;Object.assign(process.env,settings(profile));}
 }
 parentPort.postMessage({ok:true,value:qualification});
 parentPort.on('message',async m=>{if(busy){parentPort.postMessage({ok:false,error:'LOCAL_WORKER_BUSY'});return;}busy=true;try{parentPort.postMessage({ok:true,value:await dispatch(m)});}catch(e){parentPort.postMessage({ok:false,error:String(e.message??e)});}finally{busy=false;}});
}
if(!isMainThread&&workerData?.kind==='LOCAL_ADAPTIVE_WORKER')workerMain().catch(e=>{parentPort.postMessage({ok:false,error:String(e.message??e)});parentPort.close();});
