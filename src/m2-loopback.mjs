// Opt-in M2 loopback protocol candidate. Never a public bind or OAuth issuer.
// 2026-07-28 stateless JSON-RPC, one ephemeral text capability, trusted verifier.
import {createServer} from 'node:http';
import {StateVault} from './store.mjs';
import {createMcpRuntime} from './server.mjs';
export const M2_PROTOCOL_VERSION='2026-07-28';
export const M2_TOOL=Object.freeze({
 name:'ikant_turn',
 description:'One bounded, ephemeral, individually scoped EDU text turn. No durable data or material action.',
 inputSchema:{type:'object',properties:{
  text:{type:'string',description:'Bounded user question'},
  requestId:{type:'string',description:'Mandatory scoped replay key'},
  session:{type:'string',description:'Caller-owned session label, not authority'}
 },required:['text','requestId'],additionalProperties:false}
});
const isObj=x=>x!==null&&typeof x==='object'&&!Array.isArray(x);
const detail={name:'iKant-EDU M2 local candidate',version:'0.1.0-m2-local'};
const metainfo={'io.modelcontextprotocol/serverInfo':detail};
const output=(id,result)=>({jsonrpc:'2.0',id,result:{...result,_meta:metainfo}});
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
  // Reserve capacity before the async verifier. All early exits release it.
  active++;
  try{
  const auth=req.headers.authorization;
  if(typeof auth!=='string'||!auth.startsWith('Bearer ')||auth.length>8220){send(401,null,{'WWW-Authenticate':'Bearer'});return;}
  let claims;
  try{claims=await verifyAccessToken(auth.slice(7));}catch{send(401,null,{'WWW-Authenticate':'Bearer'});return;}
  if(!isObj(claims)||typeof claims.principal!=='string'||!SAFE_NAME.test(claims.principal)||
     !Array.isArray(claims.scopes)||!claims.scopes.includes('ikant:turn')){send(401);return;}
  let id=null;
  try{
   const bytes=await readBoundedM2Body(req,bodyReadDeadlineMs);
   let body;
   try{body=JSON.parse(bytes.toString('utf8'));}catch{throw rpc(-32700,'Parse error');}
   if(isObj(body)&&Object.hasOwn(body,'id'))id=body.id;
   validateMetadata(req,body);
   if(!runtimes.has(claims.principal)){
    if(runtimes.size>=maxClients)throw rpc(-32000,'Identity capacity reached',429);
    runtimes.set(claims.principal,createMcpRuntime({vault,principal:claims.principal,provider:null,
     allowPersistentWrites:false,allowProviderMemory:false,allowProviderMedia:false,
     allowFeedback:false,allowExport:false,allowReflectiveRepair:false}));
   }
   let result;
   if(body.method==='server/discover'){
    result={resultType:'complete',supportedVersions:[M2_PROTOCOL_VERSION],capabilities:{tools:{}},
     instructions:'Local ephemeral text-only candidate. No OAuth or public service attested.',ttlMs:0,cacheScope:'private'};
   }else if(body.method==='tools/list'){
    if(Object.keys(body.params).some(k=>k!=='_meta'))throw rpc(-32602,'List cursor unsupported');
    result={resultType:'complete',tools:[M2_TOOL],ttlMs:0,cacheScope:'private'};
   }else if(body.method==='tools/call'){
    if(body.params.name!=='ikant_turn')throw rpc(-32601,'Method not found',404);
    if(Object.keys(body.params).some(k=>!['_meta','name','arguments'].includes(k)))throw rpc(-32602,'Undeclared tool parameter');
    const a=body.params.arguments;
    if(!isObj(a)||Object.keys(a).some(k=>!Object.hasOwn(M2_TOOL.inputSchema.properties,k))||
       typeof a.text!=='string'||!a.text.trim()||a.text.length>4096||
       typeof a.requestId!=='string'||!SAFE_NAME.test(a.requestId)||
       (a.session!==undefined&&(typeof a.session!=='string'||!SAFE_NAME.test(a.session))))
       throw rpc(-32602,'Invalid tool arguments');
    let turn;
    try{turn=await runtimes.get(claims.principal).callTool('ikant_turn',a);}
    catch{throw rpc(-32000,'Turn rejected');}
    const structuredContent=turn.status==='ALREADY_APPLIED'
     ?{status:'ALREADY_APPLIED',answer:null,new_turn:false}
     :{status:'PASS_SCOPED',answer:turn.answer,receipt:turn.receipt,persistence:turn.persistence,new_turn:true};
    result={resultType:'complete',content:[{type:'text',text:JSON.stringify(structuredContent)}],
      structuredContent,isError:false};
   }else throw rpc(-32601,'Method not found',404);
   send(200,output(body.id,result));
  }catch(e){
   if(e.httpStatus===408)res.shouldKeepAlive=false;
   send(e.httpStatus??400,error(id,e.rpcCode??-32000,e.rpcCode?e.message:'Request rejected',e.data),e.httpStatus===408?{'Connection':'close'}:{});
  }
  }finally{active--;}
 });
 server.on('close',()=>vault.close());
 server.listen(port,host);
 return {server,protocolVersion:M2_PROTOCOL_VERSION,exposedTools:[M2_TOOL.name]};
}
