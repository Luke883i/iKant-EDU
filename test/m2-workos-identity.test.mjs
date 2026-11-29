import test from 'node:test';
import assert from 'node:assert/strict';
import {generateKeyPairSync,sign} from 'node:crypto';
import {createWorkosVerifier} from '../src/m2-workos-identity.mjs';

const ISSUER='https://ikant.authkit.app',AUDIENCE='https://ikant-edu-mcp-staging.onrender.com/mcp';
const CLIENT='https://chatgpt.com/oauth/client.json',KID='workos-fixture-key';
const rsa=generateKeyPairSync('rsa',{modulusLength:2048});
const pub={...rsa.publicKey.export({format:'jwk'}),alg:'RS256',kid:KID,use:'sig'};
const jwks={keys:[pub]},b64=x=>Buffer.from(JSON.stringify(x)).toString('base64url');
const now=Math.floor(Date.now()/1000);
const claims=()=>({iss:ISSUER,aud:AUDIENCE,client_id:CLIENT,
 sub:'user_12345678',sid:'app_consent_12345678',jti:'test1234567890',
 scope:'openid offline_access',iat:now-10,exp:now+290});
const make=(body=claims(),header={alg:'RS256',typ:'JWT',kid:KID},key=rsa.privateKey)=>{
 const h=b64(header),p=b64(body);
 return h+'.'+p+'.'+sign('RSA-SHA256',Buffer.from(h+'.'+p),key).toString('base64url');
};
const fake=async()=>new Response(JSON.stringify(jwks),{status:200,headers:{'Content-Type':'application/json'}});
async function mk(fetcher=fake){return createWorkosVerifier({
 issuer:ISSUER,audience:AUDIENCE,clientId:CLIENT,fetcher,
 now:()=>now*1000});}
test('WorkOS P01: JWT user consent+scoped exact MCP audience maps to only ikant:turn',async()=>{
 const v=await mk(),x=await v(make());
 assert.match(x.principal,/^m2_[a-f0-9]{56}$/);
 assert.deepEqual(x.scopes,['ikant:turn']);
 assert.equal(x.subject,'user_12345678');
 const other=await v(make({...claims(),sub:'user_87654321'}));
 assert.notEqual(x.principal,other.principal);
});
test('WorkOS P02: forged, expired, long-lived, wrong audience/issuer/client/consent and M2M tokens rejected',async()=>{
 const v=await mk();
 const cases=[
  {aud:'https://evil.example/mcp'},{iss:'https://evil.authkit.app'},
  {client_id:'https://attacker.example/oauth/client.json'},
  {scope:'profile email'},{sid:'session_not_consent'},
  {sub:'client_12345678'},{sub_profile:'ai_agent'},
  {act:{sub:'client_other'}},{exp:now-1},{exp:now+650},
  {iat:now+5},{jti:''},{org_id:'wrong'}
 ];
 for(const patch of cases)await assert.rejects(v(make({...claims(),...patch})),/WORKOS_TOKEN_REJECTED/,JSON.stringify(patch));
 const badKey=generateKeyPairSync('rsa',{modulusLength:2048}).privateKey;
 await assert.rejects(v(make(claims(),undefined,badKey)),/WORKOS_TOKEN_REJECTED/);
 await assert.rejects(v(make(claims(),{alg:'none',typ:'JWT',kid:KID})),/WORKOS_TOKEN_REJECTED/);
 await assert.rejects(v(make(claims(),{alg:'RS256',typ:'JWT',kid:'other'})),/WORKOS_TOKEN_REJECTED/);
 await assert.rejects(v('not_a_jwt'),/WORKOS_TOKEN_REJECTED/);
});
test('WorkOS P03: missing JWKS or trusted issuer is a hard startup stop',async()=>{
 await assert.rejects(mk(async()=>new Response(JSON.stringify({keys:[]}),{status:200})),/WORKOS_VERIFIER_JWKS_INVALID/);
 await assert.rejects(mk(async()=>new Response('server unavailable',{status:503})),/WORKOS_VERIFIER_JWKS_HTTP_DENIED/);
 await assert.rejects(mk(async()=>{throw Error('offline');}),/WORKOS_VERIFIER_JWKS_NETWORK_UNAVAILABLE/);
 await assert.rejects(createWorkosVerifier({issuer:'http://issuer.test',audience:AUDIENCE,
   clientId:CLIENT,fetcher:fake}),/WORKOS_VERIFIER_CONFIG_REQUIRED/);
 await assert.rejects(createWorkosVerifier({issuer:ISSUER,audience:AUDIENCE,
   clientId:'https://attacker.example/client.json',fetcher:fake}),/WORKOS_VERIFIER_CONFIG_REQUIRED/);
});
test('WorkOS P04: JWKS must come from issuer-origin exact published endpoint with no bearer',async()=>{
 const urls=[];
 await createWorkosVerifier({issuer:ISSUER,audience:AUDIENCE,clientId:CLIENT,
   fetcher:async(url,opts)=>{urls.push({url,opts});return fake();},now:()=>now*1000});
 assert.equal(urls.length,1);
 assert.equal(urls[0].url,ISSUER+'/oauth2/jwks');
 assert.equal(urls[0].opts.redirect,'error');
 assert.ok(!('Authorization' in urls[0].opts.headers));
});
test('WorkOS P05: invalid or duplicated RSA key materials rejected',async()=>{
 const duplicate={keys:[pub,pub]};
 await assert.rejects(mk(async()=>new Response(JSON.stringify(duplicate),{status:200})),/WORKOS_VERIFIER_JWKS_KEY_REJECTED/);
 const altered={keys:[{...pub,e:'Aw'}]};
 await assert.rejects(mk(async()=>new Response(JSON.stringify(altered),{status:200})),/WORKOS_VERIFIER_JWKS_KEY_REJECTED/);
});


test('WorkOS P06: repeated unknown kid cannot cause a JWKS-fetch flood',async()=>{
 let calls=0;
 const v=await createWorkosVerifier({issuer:ISSUER,audience:AUDIENCE,clientId:CLIENT,
  fetcher:async()=>{calls++;return fake();},now:()=>now*1000});
 for(let i=0;i<8;i++)await assert.rejects(
  v(make(claims(),{alg:'RS256',typ:'JWT',kid:'random'+i})),/WORKOS_TOKEN_REJECTED/);
 assert.equal(calls,1,'unknown-key retries must not query WorkOS continuously');
});


test('WorkOS P07: issuer JWKS may omit optional alg while token still requires RS256',async()=>{
 const bare={...pub};delete bare.alg;
 const v=await createWorkosVerifier({issuer:ISSUER,audience:AUDIENCE,clientId:CLIENT,
  fetcher:async()=>new Response(JSON.stringify({keys:[bare]}),{status:200}),
  now:()=>now*1000});
 const r=await v(make());
 assert.deepEqual(r.scopes,['ikant:turn']);
});
