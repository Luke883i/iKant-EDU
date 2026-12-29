// Opt-in M2 loopback protocol candidate. Never a public bind or OAuth issuer.
// 2026-07-28 stateless JSON-RPC, one ephemeral text capability, trusted verifier.
import {createServer} from 'node:http';
import {readFileSync} from 'node:fs';
import {createHash,randomUUID} from 'node:crypto';
import {StateVault} from './store.mjs';
import {commonTextFingerprint} from './core.mjs';
import {createMcpRuntime} from './server.mjs';
export const M2_PROTOCOL_VERSION='2026-07-28';
// MCP output descriptions are wire shape, not independent evidence or authority.
const string={type:'string'}, integer={type:'integer',minimum:1}, idSchema={type:'string',pattern:'^[A-Za-z0-9_-]{1,90}$'}, hash={type:'string',pattern:'^[a-f0-9]{64}$'};
const exact=(properties,required=Object.keys(properties))=>({type:'object',properties,required,additionalProperties:false});
const receiptSchema=exact({schema:{const:'ikant-edu-local-turn-receipt/1'},evidence_class:{const:'LOCAL_SOFTWARE_SELF_RECEIPT'},scope:string,seq:integer,turn:integer,request_id:idSchema,
 ...Object.fromEntries(['integration','central_coherence','feedback_binding','reflection','response_observation','self_regulation','request','answer','state','constitution','public_projection'].map(k=>[k+'_sha256',hash])),
 media_sha256:{type:'null'},provider_invoked:{const:false},durable_write:{const:'NOT_ATTESTED_BY_CORE'},native_chat_delivery:{const:'NOT_ATTESTED'},external_truth:{const:'NOT_ATTESTED'}});
const originalSchema=exact({status:{const:'PASS_SCOPED'},answer:{type:'string',minLength:1},receipt:receiptSchema,persistence:exact({durable:{const:false},status:{const:'EPHEMERAL_ONLY'},seq:integer}),new_turn:{const:true}});
const viewRefSchema={type:'string',pattern:'^[a-f0-9-]{36}$'};
const turnOutput={type:'object',oneOf:[originalSchema,exact({...originalSchema.properties,view_ref:viewRefSchema}),exact({...originalSchema.properties,view_ref:{type:'null'},view_status:{const:'UNAVAILABLE_RETAIN_TEXT_NO_RETRY'}}),exact({status:{const:'ALREADY_APPLIED'},answer:{type:'null'},new_turn:{const:false}}),exact({status:{const:'ALREADY_APPLIED'},answer:{type:'null'},new_turn:{const:false},request_id:idSchema})]};
const hostSchema=exact(Object.fromEntries(['B','PROVA','EDGE','NEXT'].map(k=>[k,{type:'string',maxLength:512}])),[]);
const renderOutput=exact({status:{const:'PASS_SCOPED'},new_turn:{const:false},render_only:{const:true},view_ref:viewRefSchema,original:originalSchema,host_reported:hostSchema});
export const M2_TOOL=Object.freeze({
 name:'ikant_turn',
 outputSchema:turnOutput,
 description:'One bounded, ephemeral, individually scoped EDU text turn. No durable data or material action.',
 inputSchema:{type:'object',properties:{
  text:{type:'string',description:'Bounded user question'},
  requestId:{type:'string',description:'Mandatory scoped replay key'},
  session:{type:'string',description:'Caller-owned session label, not authority'}
 },required:['text','requestId'],additionalProperties:false}
});
const RENDER_TOOL=Object.freeze({name:'ikant_render',outputSchema:renderOutput,description:'After ikant_turn, render its returned view_ref with attributed Host notes. Repeat identical presentation arguments only within the original short lifetime and until the next admitted turn in this session. No cognitive turn, grant, or state write. If reference unavailable, retain text; never repeat cognition to recover the view.',annotations:{readOnlyHint:true,destructiveHint:false,openWorldHint:false,idempotentHint:true},inputSchema:{type:'object',properties:{viewRef:{type:'string'},requestId:{type:'string'},session:{type:'string'},host:{type:'object',properties:{B:{type:'string'},PROVA:{type:'string'},EDGE:{type:'string'},NEXT:{type:'string'}},additionalProperties:false}},required:['viewRef','requestId','session','host'],additionalProperties:false}});
const UI_MIME='text/html;profile=mcp-app', UI_EXTENSION='io.modelcontextprotocol/ui';
// The view has no effect on a headless client or SEALED startup. Compose from
// the existing canonical assets, not a second copy of their bytes in Git.
let uiCache;
function readUI(){
 if(uiCache!==undefined)return uiCache;
 try{
  let html=readFileSync(new URL('../assets/mcp-oneshell.html',import.meta.url),'utf8');
  for(const [marker,path,pin] of [
   ['__LOGO__','ikant-oneshell.png','8e8942acd7a3673bac453c4bedc50d73564e9c43e43a8995a8f07763bf47c15f'],
   ['__VOICE__','ikant-voice-avatar.png','2b1c46a61709c4a0f16f257563d57311ebeca0feb870ac998281c5541dafc245']]){
   const bytes=readFileSync(new URL('../assets/branding/'+path,import.meta.url));
   if(createHash('sha256').update(bytes).digest('hex')!==pin||html.split(marker).length!==2)throw Error('UI_SOURCE_DRIFT');
   html=html.replace(marker,bytes.toString('base64'));
  }
  const uri='ui://ikant/oneshell-'+createHash('sha256').update(html).digest('hex')+'.html';
  return uiCache=Object.freeze({html,uri,resource:Object.freeze({uri,name:'iKant OneShell',mimeType:UI_MIME})});
 }catch{return uiCache=null;}
}
const hasUI=body=>{const m=body.params._meta['io.modelcontextprotocol/clientCapabilities'].extensions?.[UI_EXTENSION]?.mimeTypes;return Array.isArray(m)&&m.includes(UI_MIME);};
const isObj=x=>x!==null&&typeof x==='object'&&!Array.isArray(x);
const detail={name:'iKant-EDU M2 local candidate',version:'0.1.0-m2-local'};
const metainfo={'io.modelcontextprotocol/serverInfo':detail};
const output=(id,result)=>({jsonrpc:'2.0',id,result:{...result,_meta:{...metainfo,...result._meta}}});
const error=(id,code,message,data)=>({jsonrpc:'2.0',id,error:{code,message,...(data?{data}:{})}});
const rpc=(code,message,httpStatus=400,data=null)=>Object.assign(new Error(message),{rpcCode:code,httpStatus,data});
const SAFE_NAME=/^[A-Za-z0-9_-]{1,90}$/;

// Explicit finite media negotiation. Never use substring matches for HTTP authority.
export function m2JsonContentType(value){
 return typeof value==='string'&&
  /^application\/json(?:\s*;\s*charset\s*=\s*(?:"utf-8"|utf-8))?$/i.test(value.trim());
}
export function m2AcceptsJsonAndEvents(value){
 if(typeof value!=='string'||value.length>512)return false;
 const accepted=new Set();
 for(const part of value.split(',')){
  const pieces=part.trim().split(';').map(x=>x.trim());
  if(pieces.length<1||pieces.length>2)return false;
  const mime=pieces[0].toLowerCase();
  if(!['application/json','text/event-stream'].includes(mime)||accepted.has(mime))return false;
  let quality=1;
  if(pieces.length===2){
   const match=/^q=(0(?:\.\d{0,3})?|1(?:\.0{0,3})?)$/i.exec(pieces[1]);
   if(!match)return false;
   quality=Number(match[1]);
  }
  if(quality<=0)return false;
  accepted.add(mime);
 }
 return accepted.size===2;
}
function readBoundedM2Body(req,bodyReadDeadlineMs){
 return new Promise((resolve,reject)=>{
  let complete=false,size=0;
  const chunks=[];
  const clear=()=>{
   clearTimeout(timer);
   req.off('data',onData);req.off('end',onEnd);
   req.off('aborted',onAbort);req.off('error',onError);
  };
  const fail=e=>{
   if(complete)return;
   complete=true;clear();req.pause();reject(e);
  };
  const onData=chunk=>{
   size+=chunk.length;
   if(size>16384){fail(rpc(-32600,'Request too large',413));return;}
   chunks.push(chunk);
  };
  const onEnd=()=>{
   if(complete)return;
   complete=true;clear();resolve(Buffer.concat(chunks));
  };
  const onAbort=()=>fail(rpc(-32009,'Request body aborted',400));
  const onError=()=>fail(rpc(-32009,'Request body aborted',400));
  const timer=setTimeout(()=>fail(rpc(-32008,'Request body deadline exceeded',408)),bodyReadDeadlineMs);
  req.on('data',onData);req.once('end',onEnd);
  req.once('aborted',onAbort);req.once('error',onError);
 });
}

function validateMetadata(req,body){
 if(!isObj(body)||body.jsonrpc!=='2.0'||typeof body.method!=='string'||!Object.hasOwn(body,'id'))
  throw rpc(-32600,'Invalid Request');
 if(!(typeof body.id==='string'||typeof body.id==='number'||body.id===null)||
    typeof body.id==='number'&&!Number.isSafeInteger(body.id))throw rpc(-32600,'Invalid Request');
 if(!isObj(body.params)||!isObj(body.params._meta))throw rpc(-32602,'Missing client metadata');
 const meta=body.params._meta;
 if(!isObj(meta['io.modelcontextprotocol/clientCapabilities']))throw rpc(-32602,'Client capabilities required');
 const provided=meta['io.modelcontextprotocol/protocolVersion'];
 const version=req.headers['mcp-protocol-version'];
 if(!version||typeof version!=='string'||provided!==version)throw rpc(-32020,'HeaderMismatch');
 if(version!==M2_PROTOCOL_VERSION)throw rpc(-32022,'Unsupported protocol version',400,{supported:[M2_PROTOCOL_VERSION],requested:version});
 if(!req.headers['mcp-method']||req.headers['mcp-method']!==body.method)throw rpc(-32020,'HeaderMismatch');
 if(body.method==='tools/call'){
  if(!req.headers['mcp-name']||req.headers['mcp-name']!==body.params.name)throw rpc(-32020,'HeaderMismatch');
 }else if(body.method==='resources/read'){
  if(!req.headers['mcp-name']||req.headers['mcp-name']!==body.params.uri)throw rpc(-32020,'HeaderMismatch');
 }else if(req.headers['mcp-name'])throw rpc(-32020,'HeaderMismatch');
 return body;
}
export function runM2Loopback({port=0,host='127.0.0.1',allowedOrigins=[],verifyAccessToken,vault=new StateVault(),maxClients=128,maxInFlight=8,bodyReadDeadlineMs=5000,readinessProbe=false,readinessCheck=null}={}){
 if(host!=='127.0.0.1')throw new TypeError('M2_PUBLIC_BIND_FORBIDDEN');
 if(typeof verifyAccessToken!=='function')throw new TypeError('M2_TRUSTED_VERIFIER_REQUIRED');
 if(typeof readinessProbe!=='boolean')throw new TypeError('M2_READINESS_PROBE_INVALID');
 if(readinessCheck!==null&&typeof readinessCheck!=='function')throw new TypeError('M2_READINESS_CHECK_INVALID');
 if(!Array.isArray(allowedOrigins)||allowedOrigins.some(x=>typeof x!=='string'||!/^https:\/\/[A-Za-z0-9.-]+(?::[0-9]+)?$/.test(x)))
  throw new TypeError('M2_ALLOWED_ORIGINS_INVALID');
 if(!Number.isSafeInteger(maxClients)||maxClients<1||maxClients>256)throw new TypeError('M2_CLIENT_LIMIT_INVALID');
 if(!Number.isSafeInteger(maxInFlight)||maxInFlight<1||maxInFlight>8)throw new TypeError('M2_INFLIGHT_LIMIT_INVALID');
 if(!Number.isSafeInteger(bodyReadDeadlineMs)||bodyReadDeadlineMs<100||bodyReadDeadlineMs>15000)throw new TypeError('M2_READ_DEADLINE_INVALID');
 const runtimes=new Map();
 // MCP presentation retention only (never StateVault).
 const views=new Map(), limit=32, ttl=60000, perPrincipal=4, maxViewBytes=32768;
 const drop=key=>{const v=views.get(key);if(v){clearTimeout(v.timer);views.delete(key);}};
 // One recoverable original per principal/session, not an archive of turns.
 // Only the current admitted sequence may replace its predecessor. The vault is read, never written here.
 const currentView=(principal,session,original,fingerprint)=>{
  try {const s=vault.reconcileTurn(principal,session,{requestId:original.receipt.request_id,fingerprint});return s.status==='APPLIED'&&s.state_seq===original.receipt.seq&&s.turn===original.receipt.turn;}catch{return false;}
 };
 const advanceView=(principal,a,original,support)=>{
  const session=a.session??'default';
  const fingerprint=commonTextFingerprint({text:a.text,session});
  if(!currentView(principal,session,original,fingerprint))return null;
  for(const [key,v] of views)if(v.expires<=Date.now()||(v.principal===principal&&v.session===session))drop(key);
  if(!support||views.size>=limit||[...views.values()].filter(v=>v.principal===principal).length>=perPrincipal||Buffer.byteLength(JSON.stringify({original,support,fingerprint}))>maxViewBytes)return null;
  const ref=randomUUID();const timer=setTimeout(()=>drop(ref),ttl);timer.unref();
  views.set(ref,{principal,session,requestId:a.requestId,original,support,fingerprint,expires:Date.now()+ttl,timer});return ref;
 };
 let active=0;
 const server=createServer(async(req,res)=>{
  const origin=req.headers.origin;
  const cors=origin&&allowedOrigins.includes(origin)?{'Access-Control-Allow-Origin':origin,Vary:'Origin'}:{};
  const send=(status,body=null,headers={})=>{
   if(res.writableEnded||res.destroyed)return;
   res.writeHead(status,{'Cache-Control':'no-store',...cors,...headers,...(body===null?{}:{'Content-Type':'application/json'})});
   res.end(body===null?'':JSON.stringify(body));
  };
  // Trust boundary precedes parsing and token verification.
  if(origin&&!allowedOrigins.includes(origin)){send(403);return;}
  let hostName;
  try{hostName=new URL('http://'+req.headers.host).hostname;}catch{send(400);return;}
  if(hostName!=='127.0.0.1'){send(403);return;}
  // K3 opt-in local readiness: no principal, token, tool list or source identity.
  // Public bind and external deployment remain forbidden by the parent guard.
  if(req.url==='/readyz'){
   if(!readinessProbe||req.method!=='GET'){send(404);return;}
   // Only local, read-only signals: audit a non-user scope without creating state,
   // or use a trusted operator-injected dependency predicate. No secrets leave
   // this route; rejection is deliberate, not an implicit release attestation.
   let healthy=false;
   try{
    const audit=readinessCheck===null?vault.audit('k3_probe','readiness'):null;
    healthy=readinessCheck===null?
     ['EPHEMERAL','INTEGRITY_CHECKED_METADATA'].includes(audit?.kind):readinessCheck()===true;
   }catch{healthy=false;}
   if(!healthy||active>=maxInFlight){send(503,{ready:false});return;}
   send(200,{ready:true});return;
  }
  if(req.url!=='/mcp'){send(404);return;}
  if(req.method==='OPTIONS'){
   if(!origin){send(400);return;}
   send(204,null,{'Access-Control-Allow-Methods':'POST, OPTIONS','Access-Control-Allow-Headers':'Authorization, Content-Type, Accept, Mcp-Method, Mcp-Name, MCP-Protocol-Version'});return;
  }
  if(req.method!=='POST'){send(405,null,{Allow:'POST'});return;}
  if(!m2JsonContentType(req.headers['content-type'])){send(415);return;}
  if(!m2AcceptsJsonAndEvents(req.headers.accept)){send(406);return;}
  if(active>=maxInFlight){send(429);return;}
  const auth=req.headers.authorization;
  if(typeof auth!=='string'||!auth.startsWith('Bearer ')||auth.length>8220){send(401,null,{'WWW-Authenticate':'Bearer'});return;}
  // Reserve before asynchronous authentication: verification and admitted work share the bound.
  active++;
  let id=null;
  try{
   let claims;
   try{claims=await verifyAccessToken(auth.slice(7));}catch{send(401,null,{'WWW-Authenticate':'Bearer'});return;}
   if(!isObj(claims)||typeof claims.principal!=='string'||!SAFE_NAME.test(claims.principal)||
      !Array.isArray(claims.scopes)||!claims.scopes.includes('ikant:turn')){send(401);return;}
   const bytes=await readBoundedM2Body(req,bodyReadDeadlineMs);
   let body;
   try{body=JSON.parse(bytes.toString('utf8'));}catch{throw rpc(-32700,'Parse error');}
   if(isObj(body)&&Object.hasOwn(body,'id'))id=body.id;
   validateMetadata(req,body);
   const ui=hasUI(body)?readUI():null;
   let result;
   if(body.method==='server/discover'){
    result={resultType:'complete',supportedVersions:[M2_PROTOCOL_VERSION],capabilities:{tools:{},...(ui?{resources:{},extensions:{[UI_EXTENSION]:{}}}:{})},
     instructions:'Ephemeral text candidate; optional OneShell UI. No external acceptance attested.',ttlMs:0,cacheScope:'private'};
   }else if(body.method==='tools/list'){
    if(Object.keys(body.params).some(k=>k!=='_meta'))throw rpc(-32602,'List cursor unsupported');
    result={resultType:'complete',tools:ui?[{...M2_TOOL,_meta:{ui:{visibility:['model']}}},{...RENDER_TOOL,_meta:{ui:{resourceUri:ui.uri,visibility:['model']}}}]:[M2_TOOL],ttlMs:0,cacheScope:'private'};
   }else if(body.method==='resources/list'&&ui){
    if(Object.keys(body.params).some(k=>k!=='_meta'))throw rpc(-32602,'List cursor unsupported');
    result={resultType:'complete',resources:[ui.resource],ttlMs:0,cacheScope:'private'};
   }else if(body.method==='resources/read'&&ui){
    if(Object.keys(body.params).some(k=>!['_meta','uri'].includes(k)))throw rpc(-32602,'Undeclared resource parameter');
    if(body.params.uri!==ui.uri)throw rpc(-32002,'Resource not found',404);
    result={resultType:'complete',contents:[{uri:ui.uri,mimeType:UI_MIME,text:ui.html,_meta:{ui:{prefersBorder:true,csp:{connectDomains:[],resourceDomains:[],frameDomains:[],baseUriDomains:[]}}}}],ttlMs:0,cacheScope:'private'};
   }else if(body.method==='tools/call'&&body.params.name==='ikant_render'&&ui){
    const a=body.params.arguments;
    if(Object.keys(body.params).some(k=>!['_meta','name','arguments'].includes(k))||!isObj(a)||Object.keys(a).sort().join('|')!=='host|requestId|session|viewRef'||typeof a.viewRef!=='string'||typeof a.requestId!=='string'||!SAFE_NAME.test(a.requestId)||typeof a.session!=='string'||!SAFE_NAME.test(a.session)||!isObj(a.host)||Object.keys(a.host).some(k=>!['B','PROVA','EDGE','NEXT'].includes(k)||typeof a.host[k]!=='string'||a.host[k].length>512||/[\u0000-\u0008\u000b-\u001f\u007f\u2028-\u202e\u2066-\u2069]/u.test(a.host[k])))throw rpc(-32602,'Invalid render arguments');
    const v=views.get(a.viewRef);
    if(!v||v.principal!==claims.principal||v.session!==a.session||v.requestId!==a.requestId||v.expires<=Date.now())throw rpc(-32002,'Presentation unavailable',404);
    if(!currentView(v.principal,v.session,v.original,v.fingerprint))throw rpc(-32002,'Presentation unavailable',404);
    // Pure projection from the original bounded record; no consumption, TTL refresh, or CORE call.
    const structuredContent={status:'PASS_SCOPED',new_turn:false,render_only:true,view_ref:a.viewRef,original:v.original,host_reported:a.host};
    result={resultType:'complete',content:[{type:'text',text:'Presentation of already admitted original; no new cognitive turn.'}],structuredContent,isError:false,_meta:{'ikant/oneshell':v.support}};
   }else if(body.method==='tools/call'){
    if(body.params.name!=='ikant_turn')throw rpc(-32601,'Method not found',404);
    if(Object.keys(body.params).some(k=>!['_meta','name','arguments'].includes(k)))throw rpc(-32602,'Undeclared tool parameter');
    const a=body.params.arguments;
    if(!isObj(a)||Object.keys(a).some(k=>!Object.hasOwn(M2_TOOL.inputSchema.properties,k))||
       typeof a.text!=='string'||!a.text.trim()||a.text.length>4096||
       typeof a.requestId!=='string'||!SAFE_NAME.test(a.requestId)||
       (a.session!==undefined&&(typeof a.session!=='string'||!SAFE_NAME.test(a.session))))
       throw rpc(-32602,'Invalid tool arguments');
   if(!runtimes.has(claims.principal)){
    if(runtimes.size>=maxClients)throw rpc(-32000,'Identity capacity reached',429);
    runtimes.set(claims.principal,createMcpRuntime({vault,principal:claims.principal,provider:null,
     allowPersistentWrites:false,allowProviderMemory:false,allowProviderMedia:false,
     allowFeedback:false,allowExport:false,allowReflectiveRepair:false}));
   }
    let turn;
    try{turn=await runtimes.get(claims.principal).callTool('ikant_turn',a);}
    catch{throw rpc(-32000,'Turn rejected');}
    const structuredContent=turn.status==='ALREADY_APPLIED'
     ?{status:'ALREADY_APPLIED',answer:null,new_turn:false,...(ui?{request_id:turn.request_id}:{})}
     :{status:'PASS_SCOPED',answer:turn.answer,receipt:turn.receipt,persistence:turn.persistence,new_turn:true};
    result={resultType:'complete',content:[{type:'text',text:JSON.stringify(structuredContent)}],
      structuredContent,isError:false};
    // Existing runtime owner has already checked original A and receipt.
    // UI-only support text is not another receipt, grant or cognitive operation.
    if(turn.status!=='ALREADY_APPLIED'&&turn.oneshell?.slots){
     const {ESITO,B,PROVA,EDGE,NEXT}=turn.oneshell.slots;
     const support={request_id:turn.receipt.request_id,answer_sha256:turn.receipt.answer_sha256,ESITO,B,PROVA,EDGE,NEXT};
     const ref=advanceView(claims.principal,a,structuredClone(structuredContent),ui?support:null);
     if(ui){result.structuredContent={...structuredContent,view_ref:ref,...(ref===null?{view_status:'UNAVAILABLE_RETAIN_TEXT_NO_RETRY'}:{})};
      result.content=[{type:'text',text:JSON.stringify(result.structuredContent)}];}
    }
   }else throw rpc(-32601,'Method not found',404);
   send(200,output(body.id,result));
  }catch(e){
   if(e.httpStatus===408)res.shouldKeepAlive=false;
   send(e.httpStatus??400,error(id,e.rpcCode??-32000,e.rpcCode?e.message:'Request rejected',e.data),e.httpStatus===408?{'Connection':'close'}:{});
  }
  finally{active--;}
 });
 server.on('close',()=>{for(const key of views.keys())drop(key);vault.close();});
 server.listen(port,host);
 return {server,protocolVersion:M2_PROTOCOL_VERSION,exposedTools:[M2_TOOL.name,RENDER_TOOL.name]};
}
