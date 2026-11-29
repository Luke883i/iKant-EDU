/**
 * OAuth metadata shape preflight only. No credentials, network calls,
 * token issuance, dynamic registration, secret printing or Render changes.
 * External real issuer, PKCE, token format, revocation and client consent
 * cannot be attested by this source/document check.
 */
import {readFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';

const methods=new Set(['none','private_key_jwt']);
function httpsURL(value){
 if(typeof value!=='string')return null;
 try{
  const url=new URL(value);
  if(url.protocol!=='https:'||url.username||url.password||url.search||url.hash)return null;
  return url;
 }catch{return null;}
}
function nonemptyArray(a){return Array.isArray(a)&&a.length>0&&a.every(x=>typeof x==='string');}
export function inspectOauthIssuer(metadata,{expectedIssuer,registration='cimd'}={}){
 const errors=[];
 const issuer=httpsURL(expectedIssuer);
 if(!issuer)errors.push('ISSUER_PIN_REQUIRED');
 if(!metadata||typeof metadata!=='object'||Array.isArray(metadata))
  return {schema:'ikant-oauth-issuer-preflight/1',status:'BLOCKED',errors:['INVALID_METADATA',...errors],
   external:'NOT_ATTESTED'};
 if(metadata.issuer!==expectedIssuer)errors.push('ISSUER_MISMATCH');
 for(const field of ['authorization_endpoint','token_endpoint']){
  const x=httpsURL(metadata[field]);
  if(!x||issuer&&x.origin!==issuer.origin)errors.push(field.toUpperCase()+'_UNTRUSTED');
 }
 if(!nonemptyArray(metadata.response_types_supported)||!metadata.response_types_supported.includes('code'))
  errors.push('AUTH_CODE_MISSING');
 if(!nonemptyArray(metadata.code_challenge_methods_supported)||
     !metadata.code_challenge_methods_supported.includes('S256'))
  errors.push('PKCE_S256_MISSING');
 if(!nonemptyArray(metadata.token_endpoint_auth_methods_supported)||
    !metadata.token_endpoint_auth_methods_supported.some(x=>methods.has(x)))
  errors.push('PUBLIC_CLIENT_TOKEN_METHOD_MISSING');
 if(!nonemptyArray(metadata.scopes_supported)||
    !metadata.scopes_supported.includes('ikant:turn'))
  errors.push('MCP_SCOPE_NOT_ADVERTISED');
 if(!['cimd','dcr','provided'].includes(registration))
  errors.push('REGISTRATION_MODE_INVALID');
 else if(registration==='cimd'&&metadata.client_id_metadata_document_supported!==true)
  errors.push('CIMD_NOT_ADVERTISED');
 else if(registration==='dcr'){
  const x=httpsURL(metadata.registration_endpoint);
  if(!x||issuer&&x.origin!==issuer.origin)errors.push('DCR_ENDPOINT_MISSING');
 }
 return {
  schema:'ikant-oauth-issuer-preflight/1',
  status:errors.length?'BLOCKED':'SOURCE_METADATA_ONLY',
  errors,
  registration,
  external:'AUTHORIZATION_CODE_PKCE_CONSENT_REFRESH_REVOCATION_TOKEN_SIGNATURE_AUDIENCE_AND_REAL_CHATGPT_CLIENT_NOT_ATTESTED',
  localVerifier:{
   alg:'EdDSA',keyType:'Ed25519',typ:'at+jwt',scope:'ikant:turn',
   audience:'https://ikant-edu-mcp-staging.onrender.com/mcp',maxTokenSeconds:600,
   keyId:'OPERATOR_PINNED_NOT_FROM_GENERIC_METADATA'
  }
 };
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 const args=process.argv.slice(2);
 const get=key=>args.find(x=>x.startsWith(key+'='))?.slice(key.length+1);
 if(args.length!==3||!get('--file')||!get('--issuer')||!get('--mode')){
  console.error('USAGE: node scripts/k3-oauth-issuer-preflight.mjs --file=issuer-metadata.json --issuer=https://REAL_ISSUER --mode=cimd|dcr|provided');
  process.exitCode=2;
 }else{
  try{
   const metadata=JSON.parse(readFileSync(get('--file'),'utf8'));
   const report=inspectOauthIssuer(metadata,{expectedIssuer:get('--issuer'),registration:get('--mode')});
   console.log(JSON.stringify(report));if(report.status!=='SOURCE_METADATA_ONLY')process.exitCode=1;
  }catch{console.error('ISSUER_METADATA_READ_OR_PARSE_FAILED');process.exitCode=2;}
 }
}
