// Synthetic keys live only in this test process; no production grant or user data.
import {generateKeyPairSync,sign} from 'node:crypto';
import {mkdtempSync,writeFileSync,rmSync,readdirSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {canonical,sha256} from '../src/focus-trust-policy.mjs';
import {initialState,addEvidence,deriveSelfLens,cognitiveTurn,verifyLocalTurnReceipt} from '../src/core.mjs';
import assert from 'node:assert/strict';
export const P='rci-lab',S='isolated',NOW='2026-01-01T00:00:00.000Z',HEAD='a'.repeat(40),CLAIM='Case Beta has an ordinary independent attestation',TEXT='Explain '+CLAIM;
export function stateFor({conflict=true,relevant=false,duplicate=false,stale=false,unsupported=false,claim=CLAIM}={}){
 let state=initialState(P,S);const add=(claimId,statement,sourceId,relation,extra={})=>state=addEvidence(state,{claimId,statement,sourceId,sourceType:'document',relation,...extra},P,S).state;
 add('beta',claim,'beta-source',unsupported?'CONTRADICT':'SUPPORT');if(conflict)add('alpha','Case Alpha shows a disputed operational record','alpha-source','CONTRADICT');if(relevant)add('beta',claim,'beta-conflict','CONTRADICT');if(duplicate)add('other',claim,'other-source','SUPPORT');if(stale)add('old','Case Old has a dated record','old-source','SUPPORT',{sourceType:'live',observedAt:'2025-01-01T00:00:00Z'});return state;
}
export function configure(mode='SHADOW'){
 for(const k of Object.keys(process.env))if(k.startsWith('IKANT_'))delete process.env[k];
 Object.assign(process.env,{IKANT_COGNITION_MODE:'COMPLETE',IKANT_CHARACTER_MODE:'RCI',IKANT_NECESSITY_MODE:'ADAPTIVE',IKANT_FOCUS_MODE:mode,IKANT_DOCUMENTATION_MODE:'OFF',IKANT_EPISTEMIC_REVISION_MODE:'ON',IKANT_COGNITIVE_UTILITY_MODE:'ON',IKANT_ADAPTIVE_STRATEGY_MODE:'SHADOW'});
}
export function fixture(){
 const dir=mkdtempSync(join(tmpdir(),'rci03-synthetic-'));const keys=Object.fromEntries(['ticket','consent','release','revocation'].map(k=>[k,generateKeyPairSync('ed25519')]));const pub=k=>Buffer.from(keys[k].publicKey.export({type:'spki',format:'pem'})).toString('base64');
 const signed=(k,payload)=>({payload,signature:sign(null,Buffer.from(canonical(payload)),keys[k].privateKey).toString('hex')});
 const save=(file,obj)=>{const bytes=Buffer.from(JSON.stringify(obj));writeFileSync(file,bytes,{mode:0o600});return sha256(bytes);};
 const contextFile=join(dir,'context.json'),revocationFile=join(dir,'revocations.json'),nonceDir=join(dir,'nonces');
 function install(state,text=TEXT,opts={}){
  configure('CANARY');const principal=opts.principal??P,session=opts.session??S,head=opts.head??HEAD,now=opts.now??NOW,expiry=new Date(Date.parse(now)+60000).toISOString();const lens=deriveSelfLens(state,{principal,session,now,focusClaimId:'beta',query:text});const common={subject:'synthetic-subject',principal,session,claim_id:'beta',audience:'synthetic-audience',issued_at:now,expires_at:expiry};
  const ticket={schema:'ikant-focus-authorization/1',issuer:'synthetic-ticket',...common,state_sha256:lens.state_sha256,state_seq:state.seq,request_sha256:sha256(text),nonce:opts.nonce??'nonce-one',purpose:'decision:focus',...opts.ticket};
  const consent={schema:'ikant-focus-consent/1',issuer:'synthetic-consent',...common,...opts.consent};
  const release={schema:'ikant-focus-release/1',issuer:'synthetic-release',scope:'focus:decision',revision:'CANARY_APPROVED_BY_EXTERNAL_OWNER',source_head:head,benefit_evidence_sha256:sha256('SYNTHETIC_FIXTURE_NOT_REAL_BENEFIT'),issued_at:now,expires_at:common.expires_at,...opts.release};
  const context={claimId:'beta',principal,session,subject:common.subject,audience:common.audience,ticket:signed('ticket',ticket),consent:signed('consent',consent),release:signed('release',release)};
  if(opts.badSignature)context[opts.badSignature].signature='0'.repeat(128);
  const rev={schema:'ikant-focus-revocations/1',issuer:'synthetic-revocation',version:1,authoritative_through:new Date(Date.parse(now)+120000).toISOString(),revoked_nonces:opts.revoked?[sha256(canonical({issuer:ticket.issuer,nonce:ticket.nonce}))]:[],...opts.revocation};
  const revWrapper=signed('revocation',rev);if(opts.badRevSignature)revWrapper.signature='0'.repeat(128);
  Object.assign(process.env,{IKANT_RUNNING_SOURCE_HEAD:head,IKANT_FOCUS_CANARY_ENABLED:'1',IKANT_FOCUS_CANARY_OPERATOR_ACK:'REVIEWED_RELEASE_APPROVED',IKANT_FOCUS_ISSUER_PUBLIC_KEY_B64:pub('ticket'),IKANT_FOCUS_CONSENT_PUBLIC_KEY_B64:pub('consent'),IKANT_FOCUS_RELEASE_PUBLIC_KEY_B64:pub('release'),IKANT_FOCUS_REVOCATION_PUBLIC_KEY_B64:pub('revocation'),IKANT_FOCUS_TRUSTED_ISSUER:ticket.issuer,IKANT_FOCUS_CONSENT_ISSUER:'synthetic-consent',IKANT_FOCUS_RELEASE_ISSUER:'synthetic-release',IKANT_FOCUS_REVOCATION_ISSUER:'synthetic-revocation',IKANT_FOCUS_AUDIENCE:common.audience,IKANT_FOCUS_CONTEXT_FILE:contextFile,IKANT_FOCUS_CONTEXT_SHA256:save(contextFile,context),IKANT_FOCUS_REVOCATION_FILE:revocationFile,IKANT_FOCUS_REVOCATION_SHA256:save(revocationFile,revWrapper),IKANT_FOCUS_NONCE_DIR:nonceDir,...opts.env});
  return context;
 }
 return {install,dir,nonceDir,count:()=>{try{return readdirSync(nonceDir).length}catch{return 0}},close:()=>{configure();rmSync(dir,{recursive:true,force:true})}};
}
export async function turn(state,text=TEXT,extra={}){
 const before=structuredClone(state);const x=await cognitiveTurn({text,state,principal:P,session:S,now:NOW,requestId:'trial',...extra});assert(verifyLocalTurnReceipt({...x,text,principal:P,session:S,media:extra.media??null}));assert.deepEqual(state,before);assert.deepEqual(x.result.permissions,{material_action:false,external_execution:false});assert.equal(x.state.self.phenomenology,'UNKNOWN');return x;
}
