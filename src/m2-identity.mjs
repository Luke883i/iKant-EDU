// M2 local verifier: PINNED public EdDSA key; no token issuance or OAuth server.
// A CI fixture is not a customer authorization or production issuer.
import {createPublicKey,createHash,verify} from 'node:crypto';
const tokenError=()=>new Error('M2_TOKEN_INVALID');
function obj(x){return x!==null&&typeof x==='object'&&!Array.isArray(x);}
function decodePart(x){
 if(typeof x!=='string'||!x||!/^[A-Za-z0-9_-]+$/.test(x))throw tokenError();
 const buf=Buffer.from(x,'base64url');
 if(buf.toString('base64url')!==x||buf.length>4096)throw tokenError();
 try{const parsed=JSON.parse(buf.toString('utf8'));if(!obj(parsed))throw tokenError();return parsed;}catch{throw tokenError();}
}
export function createPinnedEdDsaVerifier({issuer,audience,keyId,publicKeyPem,now=()=>Date.now()}={}){
 if(typeof issuer!=='string'||!issuer.startsWith('https://')||
    typeof audience!=='string'||!audience.startsWith('https://')||
    typeof keyId!=='string'||!/^[A-Za-z0-9_-]{1,80}$/.test(keyId)||
    typeof publicKeyPem!=='string'||typeof now!=='function')
    throw new TypeError('M2_PINNED_VERIFIER_CONFIG_REQUIRED');
 const key=createPublicKey(publicKeyPem);
 if(key.asymmetricKeyType!=='ed25519')throw new TypeError('M2_ED25519_ONLY');
 return function verifyAccessToken(token){
  if(typeof token!=='string'||token.length>8192)throw tokenError();
  const parts=token.split('.');
  if(parts.length!==3)throw tokenError();
  const [h,p,signature]=parts;
  const header=decodePart(h),claims=decodePart(p);
  if(header.alg!=='EdDSA'||header.typ!=='at+jwt'||header.kid!==keyId||
     Object.keys(header).sort().join('|')!=='alg|kid|typ')throw tokenError();
  if(!/^[A-Za-z0-9_-]+$/.test(signature)||Buffer.from(signature,'base64url').toString('base64url')!==signature)throw tokenError();
  if(!verify(null,Buffer.from(h+'.'+p),key,Buffer.from(signature,'base64url')))throw tokenError();
  const seconds=Math.floor(now()/1000);
  const aud=typeof claims.aud==='string'?claims.aud:Array.isArray(claims.aud)&&claims.aud.length===1?claims.aud[0]:null;
  if(claims.iss!==issuer||aud!==audience||
     typeof claims.sub!=='string'||!/^[A-Za-z0-9._@:-]{1,160}$/.test(claims.sub)||
     !Number.isSafeInteger(claims.iat)||!Number.isSafeInteger(claims.nbf)||!Number.isSafeInteger(claims.exp)||
     claims.iat>seconds||claims.nbf>seconds||claims.exp<=seconds||
     claims.exp-claims.iat>600||claims.exp<=claims.iat||
     typeof claims.scope!=='string'||claims.scope!=='ikant:turn')throw tokenError();
  const principal='m2_'+createHash('sha256').update(issuer+'\0'+claims.sub).digest('hex').slice(0,56);
  return Object.freeze({principal,subject:claims.sub,issuer,scopes:['ikant:turn']});
 };
}
