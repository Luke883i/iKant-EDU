import test from 'node:test';
import assert from 'node:assert/strict';
import {probeSealedRender,validateS0Base} from '../scripts/k3-s0-public-probe.mjs';

const endpoint='https://ikant-edu-mcp-staging.onrender.com/';
const response=(status,data)=>new Response(data===null?'':JSON.stringify(data),{status});
function fake({badStatus=false,badBody=false,failTransport=false}={}){
 const calls=[];
 const request=async(url,options)=>{
  calls.push({url,method:options.method,redirect:options.redirect,auth:options.headers?.Authorization});
  if(failTransport)throw new Error('NETWORK_UNAVAILABLE');
  if(url.endsWith('/healthz'))return response(badStatus?404:200,
   badBody?{ready:true,mode:'GATED',mcp:'PINNED_TOKEN_REQUIRED'}:
   {ready:true,mode:'SEALED',mcp:'DENIED'});
  if(url.endsWith('/mcp'))return response(503,{error:'MCP_NOT_ADMITTED'});
  if(url.endsWith('/.well-known/oauth-protected-resource'))return response(404,null);
  throw new Error('UNEXPECTED_PROBE_PATH');
 };
 return {calls,request};
}
test('S0 P01 exact four public checks, no tokens, redirect or periodic keepalive',async()=>{
 const m=fake(),p=await probeSealedRender({url:endpoint,request:m.request,timeoutMs:1500});
 assert.equal(p.result,'PASS_SCOPED');
 assert.equal(p.checks.length,4);
 assert.deepEqual(m.calls.map(x=>x.method),['GET','GET','POST','GET']);
 assert.ok(m.calls.every(x=>x.redirect==='manual'&&x.auth===undefined));
 assert.ok(m.calls.every(x=>x.url.startsWith(endpoint)));
 assert.match(p.proof_limit,/NOT_RENDER_GIT_SHA/);
});
test('S0 P02 wrong host, scheme, URL credentials, query and path fail closed',()=>{
 for(const bad of [
  'http://ikant-edu-mcp-staging.onrender.com/',
  'https://untrusted.example/mcp',
  'https://ikant-edu-mcp-staging.onrender.com/mcp',
  'https://ikant-edu-mcp-staging.onrender.com/?q=1',
  'https://user:secret@ikant-edu-mcp-staging.onrender.com/',
  'https://ikant-edu-mcp-staging.onrender.com/#x'])
  assert.throws(()=>validateS0Base(bad),/S0_PINNED_HTTPS_HOST_REQUIRED/);
});
test('S0 P03 forged healthy response or wrong HTTP status never become PASS',async()=>{
 const a=await probeSealedRender({url:endpoint,request:fake({badBody:true}).request});
 const b=await probeSealedRender({url:endpoint,request:fake({badStatus:true}).request});
 assert.equal(a.result,'REFUTED');
 assert.equal(b.result,'REFUTED');
 assert.ok(a.checks.some(x=>x.result==='REFUTED'));
});
test('S0 P04 cold start, network loss or timeout must be INCONCLUSIVE, not offline or PASS',async()=>{
 const p=await probeSealedRender({url:endpoint,request:fake({failTransport:true}).request});
 assert.equal(p.result,'INCONCLUSIVE');
 assert.ok(p.checks.every(x=>x.result==='INCONCLUSIVE'));
});
test('S0 P05 probe rejects missing explicit user selection and invalid timeouts',async()=>{
 await assert.rejects(probeSealedRender({url:endpoint,timeoutMs:999}),/S0_PROBE_CONFIG_INVALID/);
 assert.throws(()=>validateS0Base(undefined),/S0_EXPLICIT_URL_REQUIRED/);
});
