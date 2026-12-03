// Explicit local operator host, not a network service or production admission.
// A dedicated worker owns one ephemeral StateVault and serial native turns.
import {Worker,isMainThread,parentPort,workerData} from 'node:worker_threads';
import {createHash,randomBytes} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {performance} from 'node:perf_hooks';
const sha=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex');
const pins={
 'assets/branding/ikant-oneshell.png':'cc6fa4eeb31ae76c4db35d8a571799c355014a1a',
 'ontology.json':'d95e07312293bd8c35d6d73274ccc359e93234e5',
 'scripts/adaptive-strategy-synthesis.mjs':'c40cf290aee0750aac62f623c2e82fcf0f575bee',
 'src/cognitive-backlog.mjs':'bacd8d1f81687da1110dc7d0fe86a8224472ddd2',
 'src/core.mjs':'be1961ab4050ec8cc2fe3a7ecfa1979de4f2fb75',
 'src/decision-control-admission.mjs':'74e09913f838a8adf5d627a16e02d6ef4119f719',
 'src/faculties.mjs':'bec837f37a702cab9d3764337defbc48fdd5776c',
 'src/focus-trust-policy.mjs':'613df8beee52d3a7180b938b0ac705721dc29f97',
 'src/governed-session.mjs':'8116a256d0f4c5133df8c4ab112b7e79e415d674',
 'src/k3-release-candidate.mjs':'38595d06e889cd6572dd3396dfb27770d67a9f43',
 'src/m2-identity.mjs':'47a1ccd5504e5f62fb932c5b593c020cd0cef46b',
 'src/m2-loopback.mjs':'0c006208dc3e834be10f044185a14a3d10cdca4a',
 'src/m2-workos-identity.mjs':'002f17b1ef3835d4e4d42b39b4a348544eabac6e',
 'src/oneshell-visual.mjs':'1549a2369793d25166d36e51d002bb20fb9ab213',
 'src/oneshell.mjs':'77fd1d1c629cd8cd6a750603b594d0349f5bff8c',
 'src/openai-responses.mjs':'e95f1e73079c8ee506a82a4635c595d7052f16ab',
 'src/paired-llm.mjs':'3988b9424ec367057731998538de0a6ca4f92ec2',
 'src/render-ingress.mjs':'8ab60fa8011e741186d12cfe222e251a405c98bf',
 'src/server.mjs':'50dfab5d5acbd9fc5ec6dcf029f69eb3edc007ff',
 'src/session-bootstrap.mjs':'782e2dfa65793238c34907db46d56ebd0b64194e',
 'src/session-chat.mjs':'7ff95f6cf4e8c2ee63d62ad3673fc73cd9087391',
 'src/shared-ux-projection.mjs':'8a7144d0c06f324f99683e3a834455e50ee1baba',
 'src/store.mjs':'8f9a2c573f83de1a21935a9b54ac57626e2dcadd',
 'src/witness-fence.mjs':'db7a4f2d441a326a2c67b1c1ce6ac1b0875a1c2b'};
const must=(v,e)=>{if(!v)throw Error(e);};
const adapterSha=createHash('sha256').update(readFileSync(new URL(import.meta.url))).digest('hex');
function verifySources(){must(createHash('sha256').update(readFileSync(new URL(import.meta.url))).digest('hex')===adapterSha,'ADOPTION_ADAPTER_DRIFT');for(const [p,expected] of Object.entries(pins)){const b=readFileSync(new URL('../'+p,import.meta.url));must(createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex')===expected,'SOURCE_DRIFT:'+p);}}
const common={IKANT_COGNITION_MODE:'COMPLETE',IKANT_COMPOSITION_MODE:'ON',IKANT_DIALOGUE_KNOWLEDGE_MODE:'ON',IKANT_FOCUS_MODE:'OFF',IKANT_ADAPTIVE_STRATEGY_MODE:'OFF'};
const controls=['IKANT_EPISTEMIC_REVISION_MODE','IKANT_COGNITIVE_UTILITY_MODE'];
const profiles={PR93:['OFF','ON'],REVISION_ONLY:['ON','OFF']};
const settings=(profile,enable=[])=>({...common,...Object.fromEntries(controls.map((k,i)=>[k,enable.includes(i)?'ON':profiles[profile][i]]))});
const name=/^[A-Za-z0-9_-]{1,90}$/u;
const revision=/^(?:In transitive model [a-z0-9_-]{1,40}, does [a-z0-9_-]{1,40} depend on [a-z0-9_-]{1,40}\? Without source family|Nel modello transitivo [a-z0-9_-]{1,40}, [a-z0-9_-]{1,40} dipende da [a-z0-9_-]{1,40}\? Senza la famiglia fonte) [a-f0-9]{64}\.$/u;
const fields=(x,keys)=>x&&Object.getPrototypeOf(x)===Object.prototype&&Object.keys(x).sort().join('|')===keys.slice().sort().join('|');
// Only the trusted local host receives this API. No wire endpoint exposes a grant.
export async function openAdaptiveLocalRuntime({principal,session,profile='PR93',state,training,heldout,baselineOnly=false}={}){
 must(typeof principal==='string'&&typeof session==='string'&&name.test(principal)&&name.test(session)&&Object.hasOwn(profiles,profile),'LOCAL_SCOPE_OR_PROFILE');
 // An ungranted comparator needs the exact baseline profile, not a second strategy search.
 must(typeof baselineOnly==='boolean'&&(!baselineOnly||training===undefined&&heldout===undefined),'ADOPTION_BASELINE_SCOPE');
 const worker=new Worker(new URL(import.meta.url),{workerData:{kind:'LOCAL_ADAPTIVE_WORKER',principal,session,profile,state,training,heldout,baselineOnly},env:settings(profile),execArgv:[]});
 let pending,closed=false;
 const fail=e=>{closed=true;if(pending){pending.reject(e);pending=null;}};
 worker.on('error',fail);worker.on('exit',()=>fail(Error('LOCAL_WORKER_CLOSED')));
 worker.on('message',m=>{const p=pending;pending=null;if(!p)return;if(m.ok)p.resolve(m.value);else p.reject(Error(m.error));});
 const ready=new Promise((resolve,reject)=>{pending={resolve,reject};});
 let qualification;try{qualification=await ready;}catch(e){await worker.terminate();throw e;}
 const send=(op,data=null)=>new Promise((resolve,reject)=>{if(closed||pending)return reject(Error('LOCAL_WORKER_CLOSED_OR_BUSY'));pending={resolve,reject};try{worker.postMessage({op,data});}catch(e){pending=null;reject(e);}});
 return Object.freeze({qualification,authorize:grant=>send('authorize',grant),revoke:()=>send('revoke'),turn:(surface,input)=>send('turn',{surface,input}),readState:()=>send('state'),close:async()=>{closed=true;await worker.terminate();}});
}
async function workerMain(){
 verifySources();
 const {principal,session,profile,state,training,heldout,baselineOnly}=workerData,scope=principal+':'+session;
 const [{synthesizeStrategy,qualifySynthesizedStrategy},{StateVault},{createSessionChatRuntime},{createMcpRuntime},{validateState,initialState}]=await Promise.all([
  import('./adaptive-strategy-synthesis.mjs'),import('../src/store.mjs'),import('../src/session-chat.mjs'),import('../src/server.mjs'),import('../src/core.mjs')]);
 must(typeof baselineOnly==='boolean'&&(!baselineOnly||training===undefined&&heldout===undefined),'ADOPTION_BASELINE_SCOPE');
 const d=baselineOnly?null:await synthesizeStrategy(training,profile),rule=d?.strategy??null;
 const study=rule?await qualifySynthesizedStrategy(rule,heldout):null;
 const eligible=study?.qualification.eligible===true&&rule.selector==='REVISION_REQUEST'&&rule.enable.length===1&&profiles[profile][rule.enable[0]]==='OFF'&&heldout.every(t=>revision.test(t.text)===(t.expected.outcome!==null))&&study.pairs.every(p=>p.alternative.score.correct===true&&p.row.qB>=p.row.qA&&p.row.epiB>=p.row.epiA&&sha(p.baseline.settings)===sha(settings(profile))&&sha(p.alternative.settings)===sha(settings(profile,p.expected.outcome===null?[]:rule.enable)));
 // The report itself is retained only inside the worker. A digest is not a signature.
 const qualification={schema:'ikant-local-adaptive-qualification/1',scope,profile,...(baselineOnly?{baseline_only:true}:{}),eligible:!!eligible,rule:rule??null,qualification_sha256:sha([randomBytes(32).toString('hex'),scope,profile,pins,adapterSha,state??null,study]),pairs:study?.pairs.length??0,gains:study?.pairs.filter(p=>p.row.epiB>p.row.epiA).length??0,authority:0,external:'BLOCKED_EXTERNAL'};
 const vault=new StateVault();const seed=state??initialState(principal,session);validateState(seed,principal,session);if(seed.seq>0)vault.commit(principal,session,seed,{durable:false,eventType:'LOCAL_ADAPTIVE_SEED'});else must(sha(seed)===sha(initialState(principal,session)),'INVALID_EMPTY_SEED');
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
  must(op==='turn'&&fields(data,['surface','input'])&&['chat','mcp'].includes(data.surface)&&fields(data.input,['text','requestId'])&&typeof data.input.text==='string'&&data.input.text.length<=4096&&data.input.text.trim()&&typeof data.input.requestId==='string'&&name.test(data.input.requestId),'ADOPTION_TURN_SCOPE');
  const {surface,input}=data,before=vault.load(principal,session),retry=before.requestKeys.some(x=>x.id===input.requestId);
  const selected=!!(grant&&grant.remaining>0&&performance.now()<grant.deadline&&!retry&&revision.test(input.text));
  const env=settings(profile,selected?rule.enable:[]);Object.assign(process.env,env);
  try{
   const args={...input,session,persist:false},result=await (surface==='chat'?chat.turn(args):mcp.callTool('ikant_turn',args));
   const after=vault.load(principal,session);
   if(retry){must(after.seq===before.seq&&result.status==='ALREADY_APPLIED','ADOPTION_RETRY');return {selected:false,status:'ALREADY_APPLIED',result,authority:0};}
   must(after.seq===before.seq+1&&after.turns===before.turns+1&&result.receipt?.seq===after.seq&&result.receipt.provider_invoked===false&&result.receipt.external_truth==='NOT_ATTESTED'&&result.permissions.material_action===false&&result.permissions.external_execution===false&&result.persistence.durable===false,'ADOPTION_RECEIPT_OR_STATE');
   for(const k of ['claims','episodes','revokedSourceFingerprints','revokedSourceAliases','forecasts','cognitiveDeltas','tasks','k2CommandKeys'])must(sha(before[k]??null)===sha(after[k]??null),'ADOPTION_DURABLE_EFFECT:'+k);
   if(selected)grant.remaining--;
   return {selected,status:selected?'SELECTED_LOCAL_ONLY':'BASELINE',result,authority:0};
  }catch(e){grant=null;throw e;}finally{Object.assign(process.env,settings(profile));}
 }
 parentPort.postMessage({ok:true,value:qualification});
 parentPort.on('message',async m=>{if(busy){parentPort.postMessage({ok:false,error:'LOCAL_WORKER_BUSY'});return;}busy=true;try{parentPort.postMessage({ok:true,value:await dispatch(m)});}catch(e){parentPort.postMessage({ok:false,error:String(e.message??e)});}finally{busy=false;}});
}
if(!isMainThread&&workerData?.kind==='LOCAL_ADAPTIVE_WORKER')workerMain().catch(e=>{parentPort.postMessage({ok:false,error:String(e.message??e)});parentPort.close();});
