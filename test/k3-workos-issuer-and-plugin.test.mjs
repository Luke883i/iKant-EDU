import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,rmSync,readFileSync,existsSync} from 'node:fs';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {inspectOauthIssuer} from '../scripts/k3-oauth-issuer-preflight.mjs';
import {prepareIkantPlugin} from '../scripts/prepare-ikant-plugin.mjs';

const issuer='https://ikant.authkit.app',endpoint='https://ikant-edu-mcp-staging.onrender.com/mcp';
const meta=()=>({issuer,authorization_endpoint:issuer+'/oauth2/authorize',
 token_endpoint:issuer+'/oauth2/token',jwks_uri:issuer+'/oauth2/jwks',
 response_types_supported:['code'],code_challenge_methods_supported:['S256'],
 scopes_supported:['openid','profile','offline_access','email'],
 token_endpoint_auth_methods_supported:['none','client_secret_basic'],
 client_id_metadata_document_supported:true});
const evaluate=(m=meta())=>inspectOauthIssuer(m,{expectedIssuer:issuer,registration:'cimd',provider:'workos'});
test('WorkOS O1: CIMD/PKCE issuer metadata supports only source-profile proof, not live consent',()=>{
 const o=evaluate();
 assert.equal(o.status,'SOURCE_METADATA_ONLY');assert.deepEqual(o.errors,[]);
 assert.equal(o.localVerifier.alg,'RS256');assert.equal(o.localVerifier.scope,'openid');
 assert.equal(o.localVerifier.internalCapability,'ikant:turn');
 assert.equal(o.localVerifier.clientId,'https://chatgpt.com/oauth/client.json');
 assert.match(o.external,/REAL_CHATGPT_CLIENT_NOT_ATTESTED/);
});
test('WorkOS O2: altered metadata blocks public issuer migration',()=>{
 const mutations=[
  [x=>x.issuer='https://evil.example','ISSUER_MISMATCH'],
  [x=>x.token_endpoint='https://evil.example/token','TOKEN_ENDPOINT_UNTRUSTED'],
  [x=>x.code_challenge_methods_supported=['plain'],'PKCE_S256_MISSING'],
  [x=>x.scopes_supported=['profile'],'MCP_SCOPE_NOT_ADVERTISED'],
  [x=>x.client_id_metadata_document_supported=false,'CIMD_NOT_ADVERTISED'],
  [x=>x.jwks_uri='https://evil.example/jwks','WORKOS_JWKS_ORIGIN_MISMATCH']
 ];
 for(const [mutate,expected] of mutations){
  const m=meta();mutate(m);
  assert.ok(evaluate(m).errors.includes(expected),expected);
 }
});
test('WorkOS O3: generate a private ChatGPT-compatible CIMD package with no secrets or fake results',()=>{
 const root=mkdtempSync(join(tmpdir(),'ikant-workos-candidate-'));
 try{
  const out=join(root,'candidate');
  const result=prepareIkantPlugin({endpoint,outputDirectory:out,oauthMode:'cimd',provider:'workos'});
  assert.equal(result.status,'CANDIDATE_ONLY');
  assert.equal(result.auth_provider,'workos');
  assert.equal(result.chatgpt_connected,'NOT_ATTESTED');
  const wire=JSON.parse(readFileSync(join(out,'mcp.json'),'utf8'));
  const mcp=wire.mcpServers['ikant-edu'];
  assert.equal(mcp.url,endpoint);
  const auth=mcp.extensions['com.openai'].auth;
  assert.equal(auth.type,'oauth');assert.equal(auth.client.mode,'cimd');
  assert.deepEqual(auth.baseScopes,['openid','offline_access']);
  assert.deepEqual(auth.defaultScopes,['openid','offline_access']);
  assert.equal(existsSync(join(out,'skills','ikant-cognitive-gateway','SKILL.md')),true);
  assert.ok(!JSON.stringify(wire).includes('clientSecret'));
  assert.throws(()=>prepareIkantPlugin({endpoint,outputDirectory:out,
   oauthMode:'cimd',provider:'workos'}),/OUTPUT_MUST_BE_NEW/);
 }finally{rmSync(root,{recursive:true,force:true});}
});
test('WorkOS O4: no WorkOS package without specific real endpoint and CIMD registration',()=>{
 const root=mkdtempSync(join(tmpdir(),'ikant-workos-negative-'));
 try{
  const cases=[
   {endpoint:'https://evil.example/mcp',oauthMode:'cimd',provider:'workos'},
   {endpoint,oauthMode:'dcr',provider:'workos'},
   {endpoint,oauthMode:'provided',clientId:'public',provider:'workos'},
   {endpoint,oauthMode:'cimd',provider:'invented'}
  ];
  for(let i=0;i<cases.length;i++){
   const out=join(root,'reject'+i);
   assert.throws(()=>prepareIkantPlugin({...cases[i],outputDirectory:out}),/PLUGIN_CANDIDATE_/);
   assert.equal(existsSync(out),false);
  }
 }finally{rmSync(root,{recursive:true,force:true});}
});
