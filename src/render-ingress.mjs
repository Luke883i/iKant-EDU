/**
 * Render-only HTTPS-edge adapter for the existing local M2 gateway.
 * Render terminates TLS; this public process binds $PORT and forwards only an
 * explicitly operator-gated /mcp request to the private M2 loopback listener.
 * No OAuth issuer, deployment authority, persistent state or new tool is made.
 */
import {createServer,request as httpRequest} from 'node:http';
import {createPinnedEdDsaVerifier} from './m2-identity.mjs';
import {createWorkosVerifier} from './m2-workos-identity.mjs';
import {runM2Loopback} from './m2-loopback.mjs';
import {fileURLToPath} from 'node:url';
import {prepareCheckoutFocusSource,configureQualifiedCognition} from './session-bootstrap.mjs';

const SHA=/^[a-f0-9]{40}$/;
const HOST=/^[a-z0-9](?:[a-z0-9.-]{0,251}[a-z0-9])?$/;
const MAX_BODY=16384;
const METADATA_PATH='/.well-known/oauth-protected-resource';
const ERR=code=>new Error('RENDER_INGRESS_'+code);
const noSecrets={'Cache-Control':'no-store','X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer'};
const isHTTPS=x=>typeof x==='string'&&/^https:\/\/[A-Za-z0-9.-]+(?::[0-9]+)?(?:\/[A-Za-z0-9._~/-]*)?$/.test(x);
function pemFromBase64(value){
 if(typeof value!=='string'||value.length>8192||!/^[A-Za-z0-9+/]+={0,2}$/.test(value))throw ERR('PUBLIC_KEY_REQUIRED');
 const bytes=Buffer.from(value,'base64');
 if(bytes.toString('base64')!==value||bytes.length>4096)throw ERR('PUBLIC_KEY_INVALID');
 return bytes.toString('utf8');
}
export function validateRenderIngressConfig(env=process.env){
 const mode=env.IKANT_RENDER_MCP_MODE??'sealed';
 if(!['sealed','gated'].includes(mode))throw ERR('MODE_INVALID');
 const port=Number(env.PORT??10000);
 if(!Number.isInteger(port)||port<0||port>65535)throw ERR('PORT_INVALID');
 if(mode==='sealed')return Object.freeze({mode,port,host:'0.0.0.0',source:'NOT_ATTESTED'});
 if(env.IKANT_RENDER_OPERATOR_ACK!=='EXTERNAL_REVIEW_REQUIRED_AND_ACCEPTED_BY_OPERATOR')
  throw ERR('OPERATOR_ACK_REQUIRED');
 const expectedHead=env.IKANT_RENDER_EXPECTED_HEAD;
 const sourceHead=env.RENDER_GIT_COMMIT;
 if(!SHA.test(expectedHead??'')||!SHA.test(sourceHead??'')||expectedHead!==sourceHead)
  throw ERR('SOURCE_PIN_REQUIRED');
 // Render-provided deployment metadata is a channel check, not signed provenance.
 if(env.RENDER_GIT_REPO_SLUG!=='Luke883i/iKant-EDU'||env.RENDER_GIT_BRANCH!=='main'||env.IS_PULL_REQUEST!=='false')
  throw ERR('SOURCE_CHANNEL_REQUIRED');
 const publicHostname=env.RENDER_EXTERNAL_HOSTNAME;
 if(typeof publicHostname!=='string'||!HOST.test(publicHostname)||publicHostname.includes('..')||publicHostname!==publicHostname.toLowerCase())
  throw ERR('PUBLIC_HOST_REQUIRED');
 const allowedOrigin=env.IKANT_RENDER_ALLOWED_ORIGIN??'';
 if(allowedOrigin&&!isHTTPS(allowedOrigin))throw ERR('ORIGIN_INVALID');
 const issuer=env.IKANT_RENDER_TOKEN_ISSUER;
 const audience=env.IKANT_RENDER_TOKEN_AUDIENCE;
 const authProvider=env.IKANT_RENDER_AUTH_PROVIDER??'pinned-eddsa';
 if(!['pinned-eddsa','workos'].includes(authProvider))throw ERR('AUTH_PROVIDER_INVALID');
 if(!isHTTPS(issuer)||audience!==`https://${publicHostname}/mcp`)throw ERR('ISSUER_OR_AUDIENCE_INVALID');
 let verifier=null,workosClientId=null;
 if(authProvider==='workos'){
  try{
   const url=new URL(issuer);
   if(url.origin!==issuer||url.protocol!=='https:'||url.username||url.password||url.port)
    throw new Error('bad issuer');
  }catch{throw ERR('WORKOS_ISSUER_INVALID');}
  workosClientId=env.IKANT_RENDER_WORKOS_CLIENT_ID;
  if(workosClientId!=='https://chatgpt.com/oauth/client.json')
   throw ERR('WORKOS_PINNED_CHATGPT_CLIENT_REQUIRED');
  if(env.IKANT_RENDER_TOKEN_KEY_ID||env.IKANT_RENDER_TOKEN_PUBLIC_KEY_B64)
   throw ERR('WORKOS_MIXED_VERIFIER_FORBIDDEN');
 }else{
  const keyId=env.IKANT_RENDER_TOKEN_KEY_ID;
  try{verifier=createPinnedEdDsaVerifier({issuer,audience,keyId,
   publicKeyPem:pemFromBase64(env.IKANT_RENDER_TOKEN_PUBLIC_KEY_B64)});}
  catch{throw ERR('PINNED_VERIFIER_INVALID');}
 }
 return Object.freeze({mode,port,host:'0.0.0.0',expectedHead,publicHostname,
  allowedOrigins:allowedOrigin?[allowedOrigin]:[],issuer,audience,verifier,
  authProvider,workosClientId,source:'PINNED_RENDER_COMMIT_NOT_SIGNED_ATTESTATION'});
}

function respond(res,status,body=null,headers={}){
 if(res.headersSent||res.writableEnded||res.destroyed)return;
 res.writeHead(status,{...noSecrets,...headers,...(body===null?{}:{'Content-Type':'application/json'})});
 res.end(body===null?'':JSON.stringify(body));
}
async function readInput(req){
 const len=req.headers['content-length'];
 if(len!==undefined&&(!/^\d+$/.test(len)||Number(len)>MAX_BODY))throw ERR('BODY_LIMIT');
 const chunks=[];let size=0;
 for await(const chunk of req){size+=chunk.length;if(size>MAX_BODY)throw ERR('BODY_LIMIT');chunks.push(chunk);}
 return Buffer.concat(chunks);
}
async function forwardToLocal(req,res,port,allowedOrigins,challenge){
 const allowed=new Set(['authorization','content-type','accept','mcp-method','mcp-name','mcp-protocol-version']);
 const headers={'Host':`127.0.0.1:${port}`};
 for(const [key,value] of Object.entries(req.headers))if(allowed.has(key)&&typeof value==='string')headers[key]=value;
 if(req.headers.origin&&allowedOrigins.includes(req.headers.origin))headers.Origin=req.headers.origin;
 let body;
 try{body=await readInput(req);}catch{respond(res,413);return;}
 headers['Content-Length']=String(body.length);
 await new Promise(resolve=>{
  const proxy=httpRequest({hostname:'127.0.0.1',port,path:'/mcp',method:req.method,
   headers,timeout:5500},upstream=>{
   const chunks=[];let size=0,overflow=false;
   upstream.on('data',c=>{size+=c.length;if(size>131072){overflow=true;upstream.destroy();return;}chunks.push(c);});
   upstream.on('end',()=>{
    if(overflow){respond(res,502);resolve();return;}
    const result=Buffer.concat(chunks);
    const passthrough={};
    for(const key of ['content-type','www-authenticate','allow','access-control-allow-origin','access-control-allow-methods','access-control-allow-headers','vary']){
     if(typeof upstream.headers[key]==='string')passthrough[key]=upstream.headers[key];
    }
    if(upstream.statusCode===401)passthrough['www-authenticate']=challenge;
    if(!res.headersSent&&!res.destroyed){res.writeHead(upstream.statusCode??502,{...noSecrets,...passthrough});res.end(result);}
    resolve();
   });
   upstream.on('error',()=>{respond(res,502);resolve();});
  });
  proxy.on('timeout',()=>proxy.destroy());
  proxy.on('error',()=>{respond(res,503);resolve();});
  proxy.end(body);
 });
}

/** Starts a sealed web service by default. Public MCP is not unlocked by the
 * mere presence of a Render URL: explicit policy plus pinned issuer required. */
export async function startRenderIngress({env=process.env,workosFetcher=fetch}={}){
 const policy=validateRenderIngressConfig(env);
 let gateway=null;
 if(policy.mode==='gated'){
  const verifier=policy.authProvider==='workos'
   ?await createWorkosVerifier({issuer:policy.issuer,audience:policy.audience,
     clientId:policy.workosClientId,fetcher:workosFetcher})
   :policy.verifier;
  gateway=runM2Loopback({host:'127.0.0.1',port:0,allowedOrigins:policy.allowedOrigins,
   verifyAccessToken:verifier,readinessProbe:true,maxClients:64,maxInFlight:4});
  if(!gateway.server.listening)await new Promise((resolve,reject)=>{
   gateway.server.once('listening',resolve);gateway.server.once('error',reject);
  });
 }
 let draining=false;
 const server=createServer(async(req,res)=>{
  if(req.url==='/healthz'&&req.method==='GET'){
   respond(res,draining?503:200,{ready:!draining,mode:policy.mode==='sealed'?'SEALED':'GATED',
    mcp:policy.mode==='sealed'?'DENIED':'PINNED_TOKEN_REQUIRED'});
   return;
  }
  const resourceDiscovery=req.url===METADATA_PATH||req.url===METADATA_PATH+'/mcp';
  if(req.url!=='/mcp'&&!resourceDiscovery){respond(res,404);return;}
  if(draining){respond(res,503);return;}
  if(resourceDiscovery&&policy.mode==='sealed'){respond(res,404);return;}
  if(policy.mode==='sealed'){respond(res,503,{error:'MCP_NOT_ADMITTED'});return;}
  if(req.headers.host?.toLowerCase()!==policy.publicHostname){respond(res,403);return;}
  if(req.headers.origin&&!policy.allowedOrigins.includes(req.headers.origin)){respond(res,403);return;}
  if(resourceDiscovery){
   if(req.method!=='GET'){respond(res,405);return;}
   respond(res,200,{resource:policy.audience,authorization_servers:[policy.issuer],
    scopes_supported:[policy.authProvider==='workos'?'openid':'ikant:turn'],
    bearer_methods_supported:['header']});return;
  }
  if(!['POST','OPTIONS'].includes(req.method)){respond(res,405);return;}
  const scope=policy.authProvider==='workos'?'openid':'ikant:turn';
  const challenge=`Bearer resource_metadata="https://${policy.publicHostname}${METADATA_PATH}", scope="${scope}"`;
  try{await forwardToLocal(req,res,gateway.server.address().port,policy.allowedOrigins,challenge);}
  catch{respond(res,503);}
 });
 server.requestTimeout=7000;
 server.headersTimeout=8000;
 server.keepAliveTimeout=2000;
 try{await new Promise((resolve,reject)=>{
  server.once('error',reject);server.listen(policy.port,'0.0.0.0',()=>{server.off('error',reject);resolve();});
 });}catch(e){if(gateway)gateway.server.close();throw e;}
 let closed=false;
 const close=async()=>{
  if(closed)return;closed=true;draining=true;
  await new Promise(resolve=>server.close(()=>resolve()));
  if(gateway)await new Promise(resolve=>gateway.server.close(()=>resolve()));
 };
 return Object.freeze({server,mode:policy.mode,close,source:policy.source,
  mcpTools:gateway?gateway.exposedTools:[]});
}

async function main(){
 prepareCheckoutFocusSource({expectedHead:process.env.IKANT_RENDER_EXPECTED_HEAD??null,diagnostic:process.stderr});
 configureQualifiedCognition();
 const runtime=await startRenderIngress();
 process.stdout.write(JSON.stringify({schema:'ikant-render-deployment-entrypoint/1',
  mode:runtime.mode,port:runtime.server.address().port,
  mcp:'REQUIRES_EXTERNAL_OAUTH_AND_DEPLOYMENT_ACCEPTANCE',
  source_attestation:'NOT_ATTESTED_BY_ENTRYPOINT'})+'\n');
 let ending=false;
 const shutdown=()=>{if(ending)return;ending=true;runtime.close().catch(()=>{process.exitCode=1;});};
 process.on('SIGTERM',shutdown);process.on('SIGINT',shutdown);
}
if(process.argv[1]===fileURLToPath(import.meta.url))main().catch(()=>{
 console.error('RENDER_INGRESS_STARTUP_DENIED');process.exitCode=1;
});
