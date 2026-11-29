import test from 'node:test';
import assert from 'node:assert/strict';
import {inspectOauthIssuer} from '../scripts/k3-oauth-issuer-preflight.mjs';

const ISSUER='https://issuer.example.test';
const good=()=>({
 issuer:ISSUER,authorization_endpoint:ISSUER+'/authorize',
 token_endpoint:ISSUER+'/token',
 response_types_supported:['code'],
 code_challenge_methods_supported:['S256'],
 token_endpoint_auth_methods_supported:['none','private_key_jwt'],
 scopes_supported:['openid','offline_access','ikant:turn'],
 client_id_metadata_document_supported:true,
 registration_endpoint:ISSUER+'/register'
});
const scan=(metadata,registration='cimd')=>inspectOauthIssuer(metadata,{expectedIssuer:ISSUER,registration});
test('K3 S1 source-only issuer metadata matches HTTPS issuer, PKCE S256, CIMD and public client',()=>{
 const m=scan(good());
 assert.equal(m.status,'SOURCE_METADATA_ONLY');
 assert.deepEqual(m.errors,[]);
 assert.match(m.external,/NOT_ATTESTED/);
 assert.deepEqual(m.localVerifier,{alg:'EdDSA',keyType:'Ed25519',
  typ:'at+jwt',scope:'ikant:turn',
  audience:'https://ikant-edu-mcp-staging.onrender.com/mcp',maxTokenSeconds:600,
  keyId:'OPERATOR_PINNED_NOT_FROM_GENERIC_METADATA'});
});
test('K3 S1 physical metadata mutants falsify issuer substitution, PKCE downgrade and scope smuggling',()=>{
 const cases=[
  [x=>x.issuer='https://evil.example','ISSUER_MISMATCH'],
  [x=>x.authorization_endpoint='http://issuer.example.test/authorize','AUTHORIZATION_ENDPOINT_UNTRUSTED'],
  [x=>x.token_endpoint='https://attacker.example/token','TOKEN_ENDPOINT_UNTRUSTED'],
  [x=>x.response_types_supported=['token'],'AUTH_CODE_MISSING'],
  [x=>x.code_challenge_methods_supported=['plain'],'PKCE_S256_MISSING'],
  [x=>x.token_endpoint_auth_methods_supported=['client_secret_post'],'PUBLIC_CLIENT_TOKEN_METHOD_MISSING'],
  [x=>x.scopes_supported=['openid'],'MCP_SCOPE_NOT_ADVERTISED'],
  [x=>delete x.client_id_metadata_document_supported,'CIMD_NOT_ADVERTISED']
 ];
 for(const [mutate,code] of cases){
  const o=good();mutate(o);
  const d=scan(o);
  assert.equal(d.status,'BLOCKED',code);
  assert.ok(d.errors.includes(code),code);
 }
});
test('K3 S1 DCR requires a pinned HTTPS registration endpoint; provided is not consent',()=>{
 assert.deepEqual(scan(good(),'dcr').errors,[]);
 const broken=good();delete broken.registration_endpoint;
 assert.ok(scan(broken,'dcr').errors.includes('DCR_ENDPOINT_MISSING'));
 const provided=good();delete provided.client_id_metadata_document_supported;
 assert.equal(scan(provided,'provided').status,'SOURCE_METADATA_ONLY');
 assert.match(scan(provided,'provided').external,/REAL_CHATGPT_CLIENT_NOT_ATTESTED/);
});
test('K3 S1 wrong issuer, invalid mode, null metadata cannot be promoted',()=>{
 assert.equal(inspectOauthIssuer(null,{expectedIssuer:ISSUER}).status,'BLOCKED');
 assert.ok(scan(good(),'unknown').errors.includes('REGISTRATION_MODE_INVALID'));
 assert.ok(inspectOauthIssuer(good(),{expectedIssuer:'http://issuer.example.test'}).errors.includes('ISSUER_PIN_REQUIRED'));
});
