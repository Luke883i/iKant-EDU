/**
 * Opt-in, unauthenticated Render S0 probe. It never changes service state,
 * sends credentials or asserts deployed Git provenance.
 * It is intentionally NOT a periodic keep-awake monitor.
 */
import {pathToFileURL} from 'node:url';
const HOST='ikant-edu-mcp-staging.onrender.com';
const S0_PATHS=Object.freeze([
 {path:'/healthz',method:'GET',expected:200},
 {path:'/mcp',method:'GET',expected:503},
 {path:'/mcp',method:'POST',expected:503},
 {path:'/.well-known/oauth-protected-resource',method:'GET',expected:404}
]);
export function validateS0Base(value){
 if(typeof value!=='string')throw new Error('S0_EXPLICIT_URL_REQUIRED');
 let u;try{u=new URL(value);}catch{throw new Error('S0_URL_INVALID');}
 if(u.protocol!=='https:'||u.hostname!==HOST||u.port||u.username||u.password||
    u.pathname!=='/'||u.search||u.hash||u.href!=='https://'+HOST+'/')
   throw new Error('S0_PINNED_HTTPS_HOST_REQUIRED');
 return u.origin;
}
export async function probeSealedRender({url,request=fetch,timeoutMs=90000}={}){
 const origin=validateS0Base(url);
 if(typeof request!=='function'||!Number.isInteger(timeoutMs)||timeoutMs<1000||timeoutMs>120000)
  throw new Error('S0_PROBE_CONFIG_INVALID');
 const checks=[];
 for(const spec of S0_PATHS){
  try{
   const response=await request(origin+spec.path,{
    method:spec.method,redirect:'manual',signal:AbortSignal.timeout(timeoutMs),
    headers:{Accept:'application/json'},
    ...(spec.method==='POST'?{headers:{Accept:'application/json','Content-Type':'application/json'},body:'{}'}:{})
   });
   const raw=await response.text();
   if(raw.length>2048)throw new Error('OVERSIZED_RESPONSE');
   let obj=null;
   try{if(raw)obj=JSON.parse(raw);}catch{throw new Error('NON_JSON_RESPONSE');}
   const expectedBody=spec.path==='/healthz'
    &&obj?.ready===true&&obj?.mode==='SEALED'&&obj?.mcp==='DENIED'
    ||spec.path==='/mcp'&&obj?.error==='MCP_NOT_ADMITTED'
    ||spec.path.startsWith('/.well-known/')&&raw==='';
   const pass=response.status===spec.expected&&expectedBody===true;
   checks.push({path:spec.path,method:spec.method,status:response.status,
    expected:spec.expected,result:pass?'PASS':'REFUTED'});
  }catch(e){
   checks.push({path:spec.path,method:spec.method,expected:spec.expected,
    result:'INCONCLUSIVE',reason:e?.name==='TimeoutError'?'TIMEOUT_OR_COLD_START':'TRANSPORT_OR_INVALID_RESPONSE'});
  }
 }
 const all=checks.every(x=>x.result==='PASS');
 return {schema:'ikant-render-s0-public-probe/1',target:HOST,
  result:all?'PASS_SCOPED':checks.some(x=>x.result==='REFUTED')?'REFUTED':'INCONCLUSIVE',
  proof_limit:'HTTP_STATUSES_ONLY_NOT_RENDER_GIT_SHA_NOT_SIGNED_IMAGE_OR_OAUTH',
  checks};
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 const arg=process.argv.slice(2);
 const expected='--url=https://'+HOST+'/';
 if(arg.length!==1||arg[0]!==expected){
  console.error('USAGE: node scripts/k3-s0-public-probe.mjs '+expected);
  process.exitCode=2;
 }else{
  try{const proof=await probeSealedRender({url:expected.slice(6)});
   console.log(JSON.stringify(proof));if(proof.result!=='PASS_SCOPED')process.exitCode=1;
  }catch(e){console.error(e.message);process.exitCode=2;}
 }
}
