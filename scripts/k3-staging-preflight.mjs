#!/usr/bin/env node
/** K3 local staging *preflight*, never an OAuth issuer or deploy controller.
 * Reuse the existing M2 protocol, pinned-token verifier and single StateVault.
 * Every signing key here is a temporary test fixture, never a release secret. */
import {generateKeyPairSync,sign} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {runM2Loopback,M2_PROTOCOL_VERSION} from '../src/m2-loopback.mjs';
import {createPinnedEdDsaVerifier} from '../src/m2-identity.mjs';
import {StateVault} from '../src/store.mjs';

const issuer='https://k3-fixture.invalid';
const audience='https://k3-fixture.invalid/mcp';
const kid='ephemeral-preflight';
const base64=value=>Buffer.from(JSON.stringify(value)).toString('base64url');
const required=(ok,id)=>{if(!ok)throw new Error('K3_PREFLIGHT_'+id);};
function temporaryIdentity(){
 const keys=generateKeyPairSync('ed25519');
 const now=Math.floor(Date.now()/1000);
 const verifyAccessToken=createPinnedEdDsaVerifier({issuer,audience,keyId:kid,
  publicKeyPem:keys.publicKey.export({type:'spki',format:'pem'})});
 const token=subject=>{
  const header=base64({alg:'EdDSA',typ:'at+jwt',kid});
  const payload=base64({iss:issuer,aud:audience,sub:subject,iat:now,nbf:now,exp:now+240,scope:'ikant:turn'});
  return header+'.'+payload+'.'+sign(null,Buffer.from(header+'.'+payload),keys.privateKey).toString('base64url');
 };
 return {verifyAccessToken,token};
}
function request(url,method,params,token){
 const body={jsonrpc:'2.0',id:1,method,params:{...params,_meta:{
  'io.modelcontextprotocol/protocolVersion':M2_PROTOCOL_VERSION,
  'io.modelcontextprotocol/clientCapabilities':{}}}};
 return fetch(url+'/mcp',{method:'POST',headers:{
  'Content-Type':'application/json',Accept:'application/json, text/event-stream',
  'MCP-Protocol-Version':M2_PROTOCOL_VERSION,'Mcp-Method':method,
  ...(method==='tools/call'?{'Mcp-Name':params.name}:{}),
  Authorization:'Bearer '+token},body:JSON.stringify(body)}).then(async response=>{
  const text=await response.text();return {status:response.status,body:text?JSON.parse(text):null};
 });
}
async function withCandidate(identity,fn,{readinessProbe=true}={}){
 const vault=new StateVault();
 const x=runM2Loopback({port:0,host:'127.0.0.1',vault,verifyAccessToken:identity.verifyAccessToken,
  allowedOrigins:[],maxClients:4,maxInFlight:2,readinessProbe});
 try{
  await new Promise((resolve,reject)=>{x.server.once('listening',resolve);x.server.once('error',reject)});
  const url='http://127.0.0.1:'+x.server.address().port;
  return await fn({url,vault});
 }finally{await new Promise(resolve=>x.server.close(resolve));}
}
export async function runK3StagingPreflight(){
 // Two distinct *local* configurations are exercised through real HTTP, not
 // mocked handlers or a public staging service. Rollback resets ephemeral state.
 const previous=temporaryIdentity(),candidate=temporaryIdentity();
 required(previous.token('alice')!==candidate.token('alice'),'KEY_ROTATION');
 let priorHealthy=false,newHealthy=false,rollbackHealthy=false;
 await withCandidate(previous,async({url,vault})=>{
  const health=await fetch(url+'/readyz');
  required(health.status===200,'PREVIOUS_READY');
  required(JSON.stringify(await health.json())==='{"ready":true}','READINESS_DISCLOSURE');
  priorHealthy=true;
  const unknown=await request(url,'tools/call',{name:'ikant_export',arguments:{}},previous.token('alice'));
  required(unknown.status===404,'PRIVATE_TOOL_EXPOSED');
  required(vault.cache.size===0,'UNEXPECTED_VAULT_SCOPE');
 });
 await withCandidate(candidate,async({url,vault})=>{
  const ready=await fetch(url+'/readyz');
  required(ready.status===200,'CANDIDATE_READY');
  const denied=await request(url,'server/discover',{},previous.token('alice'));
  required(denied.status===401,'REVOKED_KEY_ACCEPTED');
  const unauth=await request(url,'server/discover',{},'not-authorized');
  required(unauth.status===401,'ANONYMOUS_MCP_ACCEPTED');
  const listed=await request(url,'tools/list',{},candidate.token('alice'));
  required(listed.status===200&&listed.body.result.tools.length===1&&listed.body.result.tools[0].name==='ikant_turn','TOOL_INVENTORY');
  const call={name:'ikant_turn',arguments:{text:'Distingui prove e ipotesi',requestId:'k3_turn_1',session:'lesson'}};
  const first=await request(url,'tools/call',call,candidate.token('alice'));
  required(first.status===200&&first.body.result.structuredContent.new_turn===true,'FIRST_TURN');
  const retry=await request(url,'tools/call',call,candidate.token('alice'));
  required(retry.status===200&&retry.body.result.structuredContent.status==='ALREADY_APPLIED'&&retry.body.result.structuredContent.answer===null,'REPLAY_WRITE');
  const bob=await request(url,'tools/call',call,candidate.token('bob'));
  required(bob.status===200&&bob.body.result.structuredContent.new_turn===true,'TENANT_ISOLATION');
  const aliceScope=candidate.verifyAccessToken(candidate.token('alice')).principal;
  const bobScope=candidate.verifyAccessToken(candidate.token('bob')).principal;
  required(aliceScope!==bobScope&&vault.load(aliceScope,'lesson').seq===1&&vault.load(bobScope,'lesson').seq===1,'TENANT_STATE');
  const hidden=await request(url,'tools/call',{name:'ikant_memory_view',arguments:{}},candidate.token('alice'));
  required(hidden.status===404,'PRIVATE_MEMORY_EXPOSED');
  newHealthy=true;
 });
 await withCandidate(previous,async({url})=>{
  const ready=await fetch(url+'/readyz');
  required(ready.status===200,'RESTORED_READY');
  const foreign=await request(url,'server/discover',{},candidate.token('alice'));
  required(foreign.status===401,'CANDIDATE_TOKEN_STILL_VALID');
  const restored=await request(url,'server/discover',{},previous.token('alice'));
  required(restored.status===200,'PREVIOUS_POLICY_NOT_RESTORED');
  rollbackHealthy=true;
 });
 // Public binding must fail *before* listen, even with readiness enabled.
 let denied=false;
 try{runM2Loopback({host:'0.0.0.0',verifyAccessToken:candidate.verifyAccessToken,readinessProbe:true});}
 catch(e){denied=e.message==='M2_PUBLIC_BIND_FORBIDDEN';}
 required(denied,'PUBLIC_BIND');
 required(priorHealthy&&newHealthy&&rollbackHealthy,'LOCAL_ROLLBACK_SEQUENCE');
 return Object.freeze({schema:'ikant-k3-staging-preflight/1',status:'PASS_SCOPED',
  proof:'LOCAL_HTTP_WIRE_AND_EPHEMERAL_POLICY_ROLLBACK',
  observed:{readiness:'MINIMAL_OPT_IN_LOOPBACK',tool_names:['ikant_turn'],
   unauthorized:'DENIED',private_tools:'DENIED',tenant_replay:'SCOPED',
   public_bind:'DENIED',local_policy_rollback:'RESTORED'},
  exclusions:{render:'NOT_DEPLOYED',oauth:'BLOCKED_EXTERNAL',human_consent:'NOT_ATTESTED',
   chatgpt:'NOT_CONNECTED',signed_release:'NOT_ATTESTED_BY_THIS_SCRIPT',
   rollback_of_deployed_image:'NOT_RUN',durable_recovery:'NOT_ATTESTED'}});
}
function localGit(){
 const git=(...args)=>execFileSync('git',args,{encoding:'utf8'}).trim();
 const head=git('rev-parse','HEAD'),tree=git('rev-parse','HEAD^{tree}');
 // An uncommitted source mutation cannot inherit the previous source SHA.
 required(!git('status','--porcelain','--untracked-files=no','--','src','scripts','contracts','.github/workflows'),
  'DIRTY_TRACKED_SOURCE');
 required(/^[a-f0-9]{40}$/.test(head)&&/^[a-f0-9]{40}$/.test(tree),'SOURCE_PIN');
 return {head,tree,kind:'LOCAL_GIT_READBACK_NOT_EXTERNAL_RELEASE'};
}
if(process.argv[1]===fileURLToPath(import.meta.url)){
 runK3StagingPreflight().then(result=>console.log(JSON.stringify({...result,source:localGit()})))
 .catch(e=>{console.error(String(e?.message??e));process.exitCode=1});
}
