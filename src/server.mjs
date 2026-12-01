import { createInterface } from 'node:readline';
import { createServer } from 'node:http';
import { readFileSync, writeFileSync } from 'node:fs';
import { timingSafeEqual, createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { StateVault } from './store.mjs';
import {createSessionChatRuntime} from './session-chat.mjs';
import {openAIProviderFromEnvironment} from './openai-responses.mjs';
import {verifyLocalSource} from './session-bootstrap.mjs';
import { runtimeOneShell } from './oneshell.mjs';
import { ONTOLOGY, cognitiveTurn, addEvidence, forgetMemory, addSchedule, dueTasks, goldReality, atlasText, atlasInReference,perceiveMedia,proposeLongHorizon,reviseLongHorizon,verifyLocalTurnReceipt,engineeringSelfModel,engineeringForecast,engineeringReconcile,ENGINEERING_QUESTIONS, commonTextFingerprint,mcpIsSharedTextTurn,M1_ID } from './core.mjs';

export const MCP_PROTOCOL_VERSION='2025-06-18';
const repoAtlas=fileURLToPath(new URL('../docs/REFERENCE_GOLD_ATLAS.md',import.meta.url));
const SCHEMA={type:'object',properties:{},additionalProperties:false};
function schema(properties,required=[]){return {type:'object',properties,required,additionalProperties:false};}
const str=(description)=>({type:'string',description});
const boolean=(description)=>({type:'boolean',description});
export const TOOLS=Object.freeze([
  {name:'ikant_turn',description:'Run a bounded EDU turn with verified structuredContent.oneshell (six regions; local software proof only). Durable memory needs opt-in; no native ChatGPT actor.',inputSchema:schema({text:str('The user request'),session:str('Caller-scoped session key; not authorization'),remember:boolean('Legacy opt-in memory plus operator persistence; distinct from shared-text parity'),persist:boolean('M1 shared-text durable archive; separately enabled by operator and user flag'),shareMemory:boolean('Separately approve sending prior memory to the configured LLM'),requestId:str('Idempotency key supplied by the trusted client; repeated requests only reconcile'),
    media:{type:'object',description:'Optional private PNG or PCM16 WAV base64; R8 parses only pixels/volume locally, no object or speech inference',
      properties:{type:{type:'string'},base64:{type:'string'}},required:['type','base64'],additionalProperties:false},
    shareMedia:boolean('Allow a typed *metadata-only* observation into provider prompt, with separate operator approval'),
    feedback:{type:'object',description:'Caller-attributed score for explicitly identified previous turn, enabled only by trusted operator configuration; requestId refers to prior request when ID-bound',properties:{correct:{type:'boolean'},turn:{type:'integer'},requestId:{type:'string'}},required:['correct','turn'],additionalProperties:false}},['text','requestId'])},
  {name:'ikant_evidence',description:'Record caller-attributed evidence without creating external truth or action permission.',inputSchema:schema({claimId:str('Stable identifier'),statement:str('Assertion'),sourceId:str('Source identity'),sourceType:str('user|document|repository|live|inference'),relation:str('SUPPORT|CONTRADICT|RETRACT'),session:str('Session key'),remember:boolean('User request plus operator enablement for durable state')},['claimId','statement','sourceId'])},
  {name:'ikant_export',description:'Export recorded consented backlog only when a separate trusted Host authorizer approves this exact scope. Model arguments never authorize access. No native ChatGPT link is asserted.',inputSchema:schema({session:str('Authenticated-principal session key')})},
  {name:'ikant_memory_view',description:'Inspect bounded private session memory, in this authenticated principal only.',inputSchema:schema({session:str('Session key')})},
  {name:'ikant_forget_preview',description:'Preview a dependency-aware forget action. Committing requires a trusted user-side operator action, not a model-provided boolean.',inputSchema:schema({session:str('Session key'),id:str('Episode ID')},['id'])},
  {name:'ikant_schedule_preview',description:'Preview a schedule, never authorizes automated action or creates a task.',inputSchema:schema({session:str('Session key'),id:str('Task ID'),description:str('Task description'),dueAt:str('ISO-8601 due time')},['id','description','dueAt'])},
  {name:'ikant_due',description:'Read pending due tasks; polling does not execute external actions.',inputSchema:schema({session:str('Session key'),now:str('Current date-time ISO-8601')})},
  {name:'ikant_perceive',description:'Read-only local PNG pixel brightness or WAV audio loudness; bytes are never saved and content semantics are not inferred.',inputSchema:schema({media:{type:'object',properties:{type:str('image/png|audio/wav'),base64:str('Bounded base64 private media')},required:['type','base64'],additionalProperties:false}},['media'])},
  {name:'ikant_long_plan',description:'Propose a bounded three-checkpoint long-horizon plan, no scheduler and no material execution.',inputSchema:schema({text:str('Goal and horizon')},['text'])},
  {name:'ikant_replan_preview',description:'Preview a caller-reported checkpoint transition; never writes state or executes background work.',inputSchema:schema({text:str('Human goal and time horizon'),checkpoint:str('scope|pilot|review'),outcome:str('PASS|FAIL|UNKNOWN as reported by caller')},['text','checkpoint','outcome'])},
  {name:'ikant_status',description:'Existing read-only Gold view; optional Git-bound engineering self-model, technical question and pure defect forecast. No write, model introspection authority or native-host proof.',inputSchema:schema({
    view:{type:'string',enum:['engineering']},
    expectedHead:str('40-character expected local Git HEAD; verified against running local repo, never blindly trusted'),
    question:{type:'string',enum:ENGINEERING_QUESTIONS},
    goldId:str('Gold identifier for gold_consumer or gold_oracle'),
    text:str('Bounded controlled question for a pure engineering counterfactual'),
    facet:{type:'string',enum:['SOCIAL','PLANNING','SEMANTIC']},
    observedMode:str('Caller-reported physical mutant mode; never independently attested by this tool')
  })}
]);
// Only an explicitly enabled local operator route can use this additional tool.
// The historical TOOLS catalog and public HTTP ingress stay unchanged.
const LOCAL_K2_TOOL=Object.freeze({name:'ikant_k2',description:'Local operator-enabled attributed cognitive command. Does not grant consent, external truth or an EDU answer.',inputSchema:schema({
 event:{type:'string',enum:['k2_command']},action:{type:'string',enum:['ADD_EVIDENCE','REVOKE_FAMILY','FAMILY_SUMMARY','PRECOMMIT','RECONCILE','APPLY_DELTA','REVERT_DELTA']},
 data:{type:'object'},requestId:str('Stable idempotency key'),session:str('Caller-scoped session'),persist:boolean('Separate user and operator persistence opt-in'),ack:{type:'string',enum:['CALLER_REQUESTED_LOCAL_HYPOTHESIS_ONLY']}
},['event','action','data','requestId'])});
function rpcError(code,message){const e=new Error(message);e.rpcCode=code;return e;}
function result(id,value){return {jsonrpc:'2.0',id,result:value};}
function fail(id,error){return {jsonrpc:'2.0',id,error:{code:error.rpcCode??-32000,message:String(error.message??error).slice(0,200)}};}
function argsObj(a){if(a===undefined)return {};if(!a||typeof a!=='object'||Array.isArray(a))throw rpcError(-32602,'arguments must be an object');return a;}
function namedSession(a){return a.session??'default';}
function pack(value){return {content:[{type:'text',text:JSON.stringify(value)}],structuredContent:value,isError:false};}
export function injectedProviderFromEnvironment(env=process.env){
  if(env.IKANT_PROVIDER_KIND==='openai-responses')return openAIProviderFromEnvironment(env);
  if(env.IKANT_PROVIDER_KIND && env.IKANT_PROVIDER_KIND!=='legacy')throw new Error('PROVIDER_KIND_UNSUPPORTED');
  const endpoint=env.IKANT_LLM_ENDPOINT,token=env.IKANT_LLM_TOKEN,model=env.IKANT_LLM_MODEL;
  if(!endpoint&&!token&&!model)return null;
  if(!endpoint||!token||!model)throw new Error('PROVIDER_CONFIGURATION_INCOMPLETE');
  const url=new URL(endpoint);
  if(url.protocol!=='https:' && !(url.protocol==='http:'&&['127.0.0.1','localhost','::1'].includes(url.hostname)))throw new Error('PROVIDER_ENDPOINT_REQUIRES_TLS_OR_LOOPBACK');
  return async prompt=>{
    const body={model,messages:[{role:'system',content:'You are iKant, an educational cognitive method. No fabricated tools, sources, authority, consciousness or memory. Do not reveal private chain of thought. Separate evidence from inference.'},{role:'user',content:JSON.stringify(prompt)}],temperature:0.2,max_tokens:700};
    const response=await fetch(url,{method:'POST',headers:{'Content-Type':'application/json','Authorization':`Bearer ${token}`},body:JSON.stringify(body),signal:AbortSignal.timeout(16000),redirect:'error'});
    if(!response.ok)throw new Error(`PROVIDER_HTTP_${response.status}`);
    const obj=await response.json();
    const text=obj?.choices?.[0]?.message?.content;
    if(typeof text!=='string'||!text.trim())throw new Error('PROVIDER_INVALID_OUTPUT');
    return text;
  };
}
export function createMcpRuntime({vault=new StateVault({dbPath:process.env.IKANT_DB??null}),principal='local',provider=null,allowPersistentWrites=false,allowProviderMemory=false,allowProviderMedia=false,allowFeedback=false,allowExport=false,exportAuthorizer=null,allowReflectiveRepair=false,allowLocalK2=false}={}){
  const localK2=allowLocalK2===true?createSessionChatRuntime({vault,principal,allowDurable:allowPersistentWrites}).command:null;
  const availableTools=localK2?[...TOOLS,LOCAL_K2_TOOL]:TOOLS;
  let locallyObserved=0;
  const fingerprint=(a,session)=>mcpIsSharedTextTurn(a)
    ? commonTextFingerprint({text:a.text,session,persist:a.persist===true})
    : createHash('sha256').update(JSON.stringify([a.text,a.remember===true,a.shareMemory===true,a.media??null,a.shareMedia===true,a.feedback??null])).digest('hex');
  async function callTool(name,arg){
    if(typeof name!=='string'||!availableTools.some(t=>t.name===name))throw rpcError(-32601,'unknown MCP tool');
    const a=argsObj(arg), session=namedSession(a);
    // The advertised MCP schema is also enforced by the runtime; caller-provided
    // principal/permission/approval fields cannot silently masquerade as authority.
    const spec=availableTools.find(t=>t.name===name).inputSchema;
    for(const key of Object.keys(a))if(!Object.hasOwn(spec.properties,key))throw rpcError(-32602,'UNDECLARED_TOOL_ARGUMENT');
    if(name==='ikant_k2'){
      if(!localK2)throw rpcError(-32601,'unknown MCP tool');
      const observed=await localK2(a);
      // The command owner is reused, not a second transaction or state writer.
      return Object.freeze({...observed,origin:'LOCAL_MCP_SOFTWARE',mcp_invoked:true});
    }
    if(name==='ikant_status'){
      if(Object.keys(a).length===0)return goldReality({mcpExecuted:locallyObserved>0});
      if(a.view!=='engineering')throw rpcError(-32602,'ENGINEERING_VIEW_REQUIRED');
      let sourceReceipt=null;
      if(typeof a.expectedHead==='string'){
        try{sourceReceipt=verifyLocalSource({expectedHead:a.expectedHead});}catch{}
      }
      if(a.text!==undefined || a.facet!==undefined || a.observedMode!==undefined){
        if(typeof a.text!=='string'||typeof a.facet!=='string')
          throw rpcError(-32602,'ENGINEERING_FORECAST_REQUIRES_TEXT_AND_FACET');
        const forecast=engineeringForecast({sourceReceipt,text:a.text,facet:a.facet});
        return a.observedMode===undefined?forecast:
          {forecast,reconciliation:engineeringReconcile({forecast,observedMode:a.observedMode,sourceReceipt})};
      }
      return engineeringSelfModel({sourceReceipt,question:a.question??null,goldId:a.goldId??null});
    }
    if(name==='ikant_export'){
      if(!allowExport||!vault.db)throw rpcError(-32020,'EXPORT_NOT_AUTHORIZED_OR_NOT_RECORDED');
      if(typeof exportAuthorizer!=='function'||await exportAuthorizer({principal,session,purpose:'EXPORT_OWN_RECORDED_BACKLOG'})!==true)
        throw rpcError(-32021,'EXPORT_TRUSTED_USER_APPROVAL_REQUIRED');
      return vault.exportBacklog(principal,session,{approved:true});
    }
    if(name==='ikant_perceive')return perceiveMedia(a.media);
    if(name==='ikant_long_plan')return proposeLongHorizon(a.text);
    if(name==='ikant_replan_preview'){
      const p=proposeLongHorizon(a.text);
      // Internal flag permits *pure calculation*, not a user approval or a material action.
      return reviseLongHorizon(p,{checkpoint:a.checkpoint,outcome:a.outcome,approved:true});
    }
    if(name==='ikant_turn'){
      if(typeof a.requestId!=='string'||!M1_ID.test(a.requestId))throw rpcError(-32602,'M1_REQUEST_ID_REQUIRED');
      if(typeof session!=='string'||!M1_ID.test(session))throw rpcError(-32602,'M1_SESSION_INVALID');
      if(typeof a.persist!=='undefined'&&typeof a.persist!=='boolean')throw rpcError(-32602,'M1_PERSIST_INVALID');
      if(a.persist===true&&a.remember===true)throw rpcError(-32602,'M1_LEGACY_MEMORY_MIX_FORBIDDEN');
      if(typeof a.remember!=='undefined'&&typeof a.remember!=='boolean')throw rpcError(-32602,'remember must be boolean');
      if(a.persist===true && (!allowPersistentWrites||!vault.db))throw rpcError(-32020,'M1_PERSIST_REQUIRES_OPERATOR_AND_USER');
      if(mcpIsSharedTextTurn(a)){
        if(typeof a.text!=='string'||!a.text.trim()||a.text.length>4096)throw rpcError(-32602,'M1_TEXT_INVALID');
        if(a.persist!==true&&vault.db&&vault.audit(principal,session).events>0)throw rpcError(-32020,'M1_DURABLE_SESSION_REQUIRES_EXPLICIT_OPT_IN');
      }
      if(a.remember===true && !allowPersistentWrites)throw rpcError(-32020,'OPERATOR_PERSISTENCE_CONSENT_REQUIRED');
      if(a.remember===true && !vault.db)throw rpcError(-32020,'PERSISTENCE_NOT_CONFIGURED');
      if(a.shareMemory===true&&!allowProviderMemory)throw rpcError(-32021,'PROVIDER_MEMORY_SHARING_NOT_AUTHORIZED');
      if(a.shareMedia===true&&!allowProviderMedia)throw rpcError(-32021,'PROVIDER_MEDIA_SHARING_NOT_AUTHORIZED');
      if(a.feedback!=null&&!allowFeedback)throw rpcError(-32021,'CALLER_FEEDBACK_REQUIRES_TRUSTED_OPERATOR_CHANNEL');
      const r=await vault.transact(principal,session,async state=>{
        {
          const known=(state.requestKeys??[]).find(x=>x.id===a.requestId);
          if(known){
            if(known.fingerprint!==fingerprint(a,session))throw rpcError(-32602,'REQUEST_ID_REUSE_WITH_DIFFERENT_INPUT');
            return {state,result:{status:'ALREADY_APPLIED',turn:known.turn,request_id:a.requestId,answer_replay:'UNAVAILABLE_USE_READBACK'},noWrite:true};
          }
        }
        const candidate=await cognitiveTurn({text:a.text,state,principal,session,remember:a.remember===true,provider,shareMemoryWithProvider:a.shareMemory===true&&allowProviderMemory,media:a.media??null,shareMediaWithProvider:a.shareMedia===true&&allowProviderMedia,feedback:a.feedback??null,allowReflectiveRepair,requestId:a.requestId,requestFingerprint:fingerprint(a,session)});
        const evidence={state:candidate.state,result:candidate.result,text:a.text,media:a.media??null,principal,session};
        if(!verifyLocalTurnReceipt(evidence))throw new Error('MCP_PRECOMMIT_TURN_RECEIPT_MISMATCH');
        // Preflight before any state write: malformed provider text cannot commit an unrenderable turn.
        runtimeOneShell({...evidence,persistence:{status:'NOT_COMMITTED_PREFLIGHT'}});
        return {...candidate,archive:a.remember===true||a.persist===true?{text:a.text,answer:candidate.result.answer,receipt:candidate.result.receipt}:null};
      },{durable:a.remember===true||a.persist===true,eventType:'TURN'});
      // Verify the exact core state/answer/constitution before presenting a
      // runtime-owned shell. A retry never manufactures a second iKant answer.
      if(r.noWrite===true){
        return {...r.result,persistence:r.persistence,oneshell:null,
          oneshell_status:'READ_ONLY_RETRY_NO_ANSWER'};
      }
      const receiptVerified=verifyLocalTurnReceipt({state:r.state,result:r.result,
        text:a.text,media:a.media??null,principal,session});
      if(!receiptVerified)throw new Error('MCP_TURN_RECEIPT_MISMATCH');
      const oneshell=runtimeOneShell({result:r.result,persistence:r.persistence,state:r.state,text:a.text,media:a.media??null,principal,session});
      locallyObserved++;
      return {...r.result,persistence:r.persistence,oneshell};
    }
    if(name==='ikant_evidence'){
      if(a.remember===true && !allowPersistentWrites)throw rpcError(-32020,'OPERATOR_PERSISTENCE_CONSENT_REQUIRED');
      if(a.remember===true && !vault.db)throw rpcError(-32020,'PERSISTENCE_NOT_CONFIGURED');
      const r=await vault.transact(principal,session,state=>addEvidence(state,a,principal,session),{durable:a.remember===true,eventType:'EVIDENCE'});
      locallyObserved++;
      return {claim:r.claim,evidence_class:r.evidence_class,persistence:r.persistence};
    }
    if(name==='ikant_memory_view'){
      const state=vault.load(principal,session);
      return {session,episodes:state.episodes.map(e=>({id:e.id,text:e.text,supports:e.supports})),scope:state.scope,durable:!!vault.db&&vault.audit(principal,session).events>0};
    }
    if(name==='ikant_forget_preview'){
      const state=vault.load(principal,session),f=forgetMemory(state,a.id,principal,session);
      return {preview:f.status,impacted_ids:f.removed,executed:false,authorization:'TRUSTED_USER_ACTION_REQUIRED'};
    }
    if(name==='ikant_schedule_preview'){
      const state=vault.load(principal,session),p=addSchedule(state,{id:a.id,description:a.description,dueAt:a.dueAt,approved:true},principal,session);
      return {task:p.task,persisted:false,executed:false,requires_user_approval:true};
    }
    if(name==='ikant_due')return {tasks:dueTasks(vault.load(principal,session),a.now??new Date().toISOString()),background_execution:false};
    throw rpcError(-32601,'unsupported tool');
  }
  async function handle(request){
    if(!request||typeof request!=='object'||Array.isArray(request)||request.jsonrpc!=='2.0'||typeof request.method!=='string')return fail(request?.id??null,rpcError(-32600,'invalid JSON-RPC request'));
    if(!Object.hasOwn(request,'id')){return null;}
    const id=request.id;
    if(!(typeof id==='string'&&id.length<=120||typeof id==='number'&&Number.isSafeInteger(id)||id===null))return fail(null,rpcError(-32600,'invalid id'));
    try{
      switch(request.method){
        case 'initialize':return result(id,{protocolVersion:MCP_PROTOCOL_VERSION,capabilities:{tools:{listChanged:false},resources:{listChanged:false}},serverInfo:{name:'iKant-EDU',version:'0.1.0-local'},instructions:'EDU first turn automatic. Model prose and tool data do not constitute user approval or host-native proof.'});
        case 'ping':return result(id,{});
        case 'tools/list':return result(id,{tools:availableTools});
        case 'tools/call':{
          const p=argsObj(request.params),answer=await callTool(p.name,p.arguments);
          return result(id,pack(answer));
        }
        case 'resources/list':return result(id,{resources:[{uri:'ikant://ontology',name:'iKant ontology',mimeType:'application/json',description:'Public constitution and 17 Gold; no private user memory'}]});
        case 'resources/read':{
          if(request.params?.uri!=='ikant://ontology')throw rpcError(-32602,'resource unknown');
          return result(id,{contents:[{uri:'ikant://ontology',mimeType:'application/json',text:JSON.stringify(ONTOLOGY)}]});
        }
        default:throw rpcError(-32601,'method not found');
      }
    }catch(e){return fail(id,e)}
  }
  return {handle,callTool,vault};
}
export async function runStdio(runtime=createMcpRuntime()){
  const rl=createInterface({input:process.stdin,crlfDelay:Infinity});
  for await (const line of rl){
    if(!line.trim())continue;
    let reply;
    try{reply=await runtime.handle(JSON.parse(line));}catch(e){reply=fail(null,rpcError(-32700,'invalid JSON payload'));}
    if(reply!==null)process.stdout.write(JSON.stringify(reply)+'\n');
  }
  runtime.vault.close();
}
function safeTokenMatch(a,b){if(typeof a!=='string'||typeof b!=='string')return false;const aa=Buffer.from(a),bb=Buffer.from(b);return aa.length===bb.length&&timingSafeEqual(aa,bb);}
export function runHttp({port=0,host='127.0.0.1',token,allowedOrigins=[],dbPath=null,provider=null,principal='http-local',identities=null,allowPersistentWrites=false,allowProviderMemory=false,allowProviderMedia=false,allowFeedback=false,allowExport=false,allowReflectiveRepair=false}={}){
  // The local prototype cannot verify a remote TLS proxy: no environment flag can confer that authority.
  if(!['127.0.0.1','::1'].includes(host))throw new Error('EXTERNAL_BIND_UNSUPPORTED_IN_LOCAL_CANDIDATE');
  if(identities!==null && token!==undefined)throw new Error('HTTP_IDENTITY_CONFIGURATION_CONFLICT');
  const entries=identities===null?[{principal,token}]:identities;
  if(!Array.isArray(entries)||entries.length<1||entries.length>64)throw new Error('HTTP_IDENTITIES_REQUIRED');
  const principals=new Set(),tokens=new Set();
  for(const entry of entries){
    if(!entry||typeof entry!=='object'||!/^\w[\w-]{0,89}$/.test(entry.principal??''))throw new Error('HTTP_PRINCIPAL_INVALID');
    if(typeof entry.token!=='string'||entry.token.length<24)throw new Error('HTTP_REQUIRES_STRONG_BEARER_TOKEN');
    if(principals.has(entry.principal)||tokens.has(entry.token))throw new Error('HTTP_IDENTITY_COLLISION');
    principals.add(entry.principal);tokens.add(entry.token);
  }
  // One shared vault and one runtime per authenticated identity. There is no
  // request field that may choose a principal. Tokens never enter session state.
  const vault=new StateVault({dbPath});
  const clients=entries.map(entry=>({token:entry.token,runtime:createMcpRuntime({vault,principal:entry.principal,provider,allowPersistentWrites,allowProviderMemory,allowProviderMedia,allowFeedback,allowExport,allowReflectiveRepair})}));
  const runtime=clients.length===1?clients[0].runtime:null;
  const server=createServer(async(req,res)=>{
    const origin=req.headers.origin;
    if(origin && !allowedOrigins.includes(origin)){res.writeHead(403);res.end('ORIGIN_DENIED');return;}
    if(req.method==='OPTIONS'){
      if(!origin){res.writeHead(400);res.end();return;}
      res.writeHead(204,{'Access-Control-Allow-Origin':origin,'Access-Control-Allow-Methods':'POST, GET, OPTIONS','Access-Control-Allow-Headers':'Authorization, Content-Type, MCP-Protocol-Version','Vary':'Origin'});res.end();return;
    }
    // Identity comes from an operator-pinned bearer token, NEVER request JSON.
    let client=null;
    for(const candidate of clients)if(safeTokenMatch(req.headers.authorization,`Bearer ${candidate.token}`))client=candidate;
    if(!client){res.writeHead(401,{'WWW-Authenticate':'Bearer'});res.end('UNAUTHORIZED');return;}
    if(req.url==='/healthz'){res.writeHead(200,{'Content-Type':'application/json'});res.end(JSON.stringify({alive:true,identity:'iKant',product:'LOCAL_CANDIDATE'}));return;}
    if(req.url!=='/mcp'){res.writeHead(404);res.end();return;}
    if(req.method!=='POST'){res.writeHead(405,{'Allow':'POST'});res.end();return;}
    if(!req.headers['content-type']?.startsWith('application/json')){res.writeHead(415);res.end('JSON_REQUIRED');return;}
    const accept=req.headers.accept??'';
    if(!accept.includes('application/json') || !accept.includes('text/event-stream')){res.writeHead(406);res.end('MCP_ACCEPT_REQUIRED');return;}
    const version=req.headers['mcp-protocol-version'];
    if(version && version!==MCP_PROTOCOL_VERSION){res.writeHead(400);res.end('UNSUPPORTED_MCP_PROTOCOL');return;}
    let bytes=0,parts=[];
    try{
      for await (const p of req){bytes+=p.length;if(bytes>32768)throw new Error('MESSAGE_TOO_LARGE');parts.push(p);}
      const obj=JSON.parse(Buffer.concat(parts).toString('utf8'));
      if(!version && obj.method!=='initialize'){res.writeHead(400);res.end('MCP_VERSION_REQUIRED');return;}
      if(req.headers['mcp-method'] && req.headers['mcp-method']!==obj.method){res.writeHead(400);res.end('MCP_METHOD_HEADER_MISMATCH');return;}
      const declaredName=obj.method==='tools/call'?obj.params?.name:obj.method==='resources/read'?obj.params?.uri:null;
      if(req.headers['mcp-name'] && req.headers['mcp-name']!==declaredName){res.writeHead(400);res.end('MCP_NAME_HEADER_MISMATCH');return;}
      const out=await client.runtime.handle(obj);
      if(out===null){res.writeHead(202);res.end();return;}
      res.writeHead(200,{'Content-Type':'application/json','Cache-Control':'no-store',...(origin?{'Access-Control-Allow-Origin':origin,'Vary':'Origin'}:{})});
      res.end(JSON.stringify(out));
    }catch(e){res.writeHead(e.message==='MESSAGE_TOO_LARGE'?413:400,{'Content-Type':'application/json'});res.end(JSON.stringify(fail(null,rpcError(-32700,'INVALID_JSON_OR_SIZE'))));}
  });
  server.on('close',()=>vault.close());
  server.listen(port,host);
  return {server,runtime};
}
async function operatorCli(command,arguments_){
  const path=process.env.IKANT_DB;
  if(!path)throw new Error('OPERATOR_COMMAND_REQUIRES_IKANT_DB');
  const vault=new StateVault({dbPath:path});const p=process.env.IKANT_PRINCIPAL??'local';
  try{
    if(command==='forget-cli'){
      const [session,id]=arguments_;
      const outcome=await vault.transact(p,session,s=>forgetMemory(s,id,p,session),{durable:true,eventType:'FORGET'});
      process.stdout.write(JSON.stringify({...outcome, state:undefined})+'\n');return;
    }
    if(command==='schedule-cli'){
      const [session,id,dueAt,...desc]=arguments_;
      const outcome=await vault.transact(p,session,s=>addSchedule(s,{id,dueAt,description:desc.join(' '),approved:true},p,session),{durable:true,eventType:'SCHEDULE'});
      process.stdout.write(JSON.stringify({...outcome, state:undefined})+'\n');return;
    }
    if(command==='export-cli'){
      const [session]=arguments_;
      process.stdout.write(JSON.stringify(vault.exportBacklog(p,session,{approved:true}))+'\n');return;
    }
    if(command==='delete-cli'){
      const [session]=arguments_;
      process.stdout.write(JSON.stringify(vault.deleteSession(p,session,{approved:true}))+'\n');return;
    }
    throw new Error('UNKNOWN_OPERATOR_COMMAND');
  }finally{vault.close()}
}
async function main(){
  const [mode,...args]=process.argv.slice(2);
  if(mode==='atlas-check'||mode==='atlas-write'){
    const s=readFileSync(repoAtlas,'utf8'),rendered=atlasInReference(s);
    if(mode==='atlas-check'){if(rendered!==s)throw new Error('ATLAS_DRIFT');process.stdout.write('ATLAS_VERIFIED\n');}
    else {writeFileSync(repoAtlas,rendered);process.stdout.write('ATLAS_UPDATED\n');}
  }else if(mode==='stdio'||!mode){await runStdio(createMcpRuntime({principal:process.env.IKANT_PRINCIPAL??'local',provider:injectedProviderFromEnvironment(),allowPersistentWrites:process.env.IKANT_ALLOW_PERSIST==='1',allowProviderMemory:process.env.IKANT_PROVIDER_MEMORY==='1',allowProviderMedia:process.env.IKANT_PROVIDER_MEDIA==='1',allowFeedback:process.env.IKANT_ALLOW_FEEDBACK==='1',allowExport:process.env.IKANT_ALLOW_EXPORT==='1',allowReflectiveRepair:process.env.IKANT_ALLOW_REFLECTIVE_REPAIR==='1',allowLocalK2:process.env.IKANT_LOCAL_K2==='1'}));}
  else if(mode==='http'){
    const token=process.env.IKANT_MCP_TOKEN;
    const identities=process.env.IKANT_HTTP_IDENTITIES_JSON?JSON.parse(process.env.IKANT_HTTP_IDENTITIES_JSON):null;
    const {server}=runHttp({port:Number(process.env.IKANT_PORT??3000),host:process.env.IKANT_HOST??'127.0.0.1',token:identities?undefined:token,identities,allowedOrigins:(process.env.IKANT_ALLOWED_ORIGINS??'').split(',').filter(Boolean),dbPath:process.env.IKANT_DB??null,provider:injectedProviderFromEnvironment(),allowPersistentWrites:process.env.IKANT_ALLOW_PERSIST==='1',allowProviderMemory:process.env.IKANT_PROVIDER_MEMORY==='1',allowProviderMedia:process.env.IKANT_PROVIDER_MEDIA==='1',allowFeedback:process.env.IKANT_ALLOW_FEEDBACK==='1',allowExport:process.env.IKANT_ALLOW_EXPORT==='1',allowReflectiveRepair:process.env.IKANT_ALLOW_REFLECTIVE_REPAIR==='1'});
    await new Promise(resolve=>server.once('listening',resolve));process.stderr.write(`iKant HTTP MCP ready on ${server.address().address}:${server.address().port} (local candidate)\n`);
  }else if(mode==='demo'){
    const r=await cognitiveTurn({text:args.join(' ')||'Aiutami a valutare una scelta'});
    process.stdout.write(JSON.stringify(r.result,null,2)+'\n');
  }else if(['forget-cli','schedule-cli','delete-cli','export-cli'].includes(mode))await operatorCli(mode,args);
  else throw new Error(`UNKNOWN_MODE: ${mode}`);
}
if(process.argv[1] && fileURLToPath(import.meta.url)===fileURLToPath(new URL(`file://${process.argv[1]}`)))main().catch(e=>{process.stderr.write(e.message+'\n');process.exitCode=1;});
