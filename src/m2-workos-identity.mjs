/**
 * WorkOS AuthKit Connect access-token verifier for the one-tool ephemeral M2.
 * HTTPS/JWKS trust is pinned to the exact operator-reviewed issuer origin.
 * No OAuth server, token issuance, refresh token, client secret or new writer.
 * Distinct from the existing Ed25519 pinned verifier.
 */
import {createHash,createPublicKey,verify} from 'node:crypto';

const TOKEN_MAX=8192, JWKS_MAX=65536, MAX_KEYS=12, CACHE_MS=300000;
const bad=()=>new Error('WORKOS_TOKEN_REJECTED');
const deny=x=>{throw new Error('WORKOS_VERIFIER_'+x);};
const obj=x=>x!==null&&typeof x==='object'&&!Array.isArray(x);
const safeString=(x,max=160)=>typeof x==='string'&&x.length>0&&x.length<=max;
function originURL(value){
 if(!safeString(value,500))return null;
 try{
  const url=new URL(value);
  if(url.protocol!=='https:'||url.username||url.password||url.search||url.hash||
     url.pathname!=='/'||url.port||url.origin!==value)return null;
  return url;
 }catch{return null;}
}
function parsePart(value){
 if(!safeString(value,8192)||!/^[A-Za-z0-9_-]+$/.test(value))throw bad();
 const buf=Buffer.from(value,'base64url');
 if(buf.toString('base64url')!==value||buf.length>8192)throw bad();
 try{const o=JSON.parse(buf.toString('utf8'));if(!obj(o))throw bad();return o;}
 catch{throw bad();}
}
function checkJwks(body){
 if(!obj(body)||!Array.isArray(body.keys)||body.keys.length<1||body.keys.length>MAX_KEYS)deny('JWKS_INVALID');
 const keys=new Map();
 for(const jwk of body.keys){
  if(!obj(jwk)||jwk.kty!=='RSA'||(jwk.alg!==undefined&&jwk.alg!=='RS256')||(jwk.use!==undefined&&jwk.use!=='sig')||
    !safeString(jwk.kid,80)||!/^[A-Za-z0-9._-]+$/.test(jwk.kid)||
    !safeString(jwk.n,900)||!safeString(jwk.e,8)||jwk.e!=='AQAB'||
    !/^[A-Za-z0-9_-]+$/.test(jwk.n)||keys.has(jwk.kid))deny('JWKS_KEY_REJECTED');
  const modulus=Buffer.from(jwk.n,'base64url');
  if(modulus.toString('base64url')!==jwk.n||modulus.length<256||modulus.length>512)deny('JWKS_MODULUS_REJECTED');
  let key;try{key=createPublicKey({key:{kty:'RSA',n:jwk.n,e:jwk.e},format:'jwk'});}
  catch{deny('JWKS_KEY_INVALID');}
  if(key.asymmetricKeyType!=='rsa')deny('JWKS_KEY_TYPE');
  keys.set(jwk.kid,key);
 }
 return keys;
}
async function readBoundedJSON(response){
 if(!response||response.status!==200||response.redirected===true)deny('JWKS_HTTP_DENIED');
 if(!response.body||typeof response.body.getReader!=='function')deny('JWKS_BODY_MISSING');
 const reader=response.body.getReader(),chunks=[];let bytes=0;
 try{
  while(true){const {value,done}=await reader.read();if(done)break;
   bytes+=value.byteLength;if(bytes>JWKS_MAX)deny('JWKS_BODY_LIMIT');chunks.push(value);
  }
 }finally{reader.releaseLock();}
 let data;try{data=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(
  Buffer.concat(chunks.map(v=>Buffer.from(v)))));}
 catch{deny('JWKS_JSON_INVALID');}
 return data;
}
export async function createWorkosVerifier({
 issuer,audience,clientId,fetcher=fetch,now=()=>Date.now()
}={}){
 const base=originURL(issuer),resource=audiEnce(audience);
 const client=clientId==='https://chatgpt.com/oauth/client.json';
 if(!base||!resource||!client||typeof fetcher!=='function'||typeof now!=='function')
  deny('CONFIG_REQUIRED');
 const jwksURL=base.origin+'/oauth2/jwks';
 let last=0,keys=null,pending=null;
 async function refresh(){
  if(pending)return pending;
  pending=(async()=>{
   let response;
   try{response=await fetcher(jwksURL,{method:'GET',redirect:'error',
    headers:{Accept:'application/json'},signal:AbortSignal.timeout(5000)});}
   catch{deny('JWKS_NETWORK_UNAVAILABLE');}
   const next=checkJwks(await readBoundedJSON(response));
   keys=next;last=now();return keys;
  })();
  try{return await pending;}finally{pending=null;}
 }
 await refresh(); // fail-closed before opening Render's public gated listener
 return async function verifyAccessToken(token){
  if(!safeString(token,TOKEN_MAX))throw bad();
  const parts=token.split('.');
  if(parts.length!==3)throw bad();
  const [encodedHead,encodedPayload,signature]=parts;
  const header=parsePart(encodedHead),claim=parsePart(encodedPayload);
  if(header.alg!=='RS256'||!['JWT','at+jwt'].includes(header.typ)||
     !safeString(header.kid,80)||!/^[A-Za-z0-9._-]+$/.test(header.kid)||
     Object.keys(header).some(k=>!['alg','typ','kid'].includes(k)))throw bad();
  if(!safeString(signature,1024)||!/^[A-Za-z0-9_-]+$/.test(signature))throw bad();
  const signatureBytes=Buffer.from(signature,'base64url');
  if(signatureBytes.toString('base64url')!==signature)throw bad();
  // A refresh failure denies admission. No hidden offline token grace period.
  const age=now()-last;
  // Unknown untrusted kid values must not trigger unbounded issuer JWKS fetches.
  if(age>=CACHE_MS||(!keys.has(header.kid)&&age>=30000))await refresh();
  const key=keys.get(header.kid);if(!key)throw bad();
  if(!verify('RSA-SHA256',Buffer.from(encodedHead+'.'+encodedPayload),key,signatureBytes))throw bad();
  const ts=Math.floor(now()/1000);
  const aud=typeof claim.aud==='string'?claim.aud:
   Array.isArray(claim.aud)&&claim.aud.length===1?claim.aud[0]:null;
  if(claim.iss!==issuer||aud!==audience||
     claim.client_id!==clientId||!safeString(claim.sub,160)||
     !/^user_[A-Za-z0-9]+$/.test(claim.sub)||
     !safeString(claim.sid,160)||!claim.sid.startsWith('app_consent_')||
     !safeString(claim.jti,160)||
     !Number.isSafeInteger(claim.iat)||!Number.isSafeInteger(claim.exp)||
     claim.iat>ts||claim.exp<=ts||claim.exp<=claim.iat||claim.exp-claim.iat>600||
     claim.nbf!==undefined&&(!Number.isSafeInteger(claim.nbf)||claim.nbf>ts)||
     typeof claim.scope!=='string'||claim.scope.length>512||
     !claim.scope.split(' ').includes('openid')||
     claim.sub_profile==='ai_agent'||claim.act!==undefined)
    throw bad();
  if(claim.org_id!==undefined&&(!safeString(claim.org_id,160)||
    !/^org_[A-Za-z0-9]+$/.test(claim.org_id)))throw bad();
  const principal='m2_'+createHash('sha256').update(
   issuer+'\0'+claim.sub+'\0'+(claim.org_id??'')).digest('hex').slice(0,56);
  // Map a validated audience-bound, ChatGPT-CIMD user consent to one strictly
  // local ephemeral capability; never grant any legacy 11-tool scope.
  return Object.freeze({principal,subject:claim.sub,issuer,
   scopes:['ikant:turn']});
 };
}
function audiEnce(value){
 if(!safeString(value,500))return false;
 try{const u=new URL(value);return u.protocol==='https:'&&u.pathname==='/mcp'&&
  !u.search&&!u.hash&&!u.username&&!u.password&&u.port===''&&
  u.href===value;}catch{return false;}
}
