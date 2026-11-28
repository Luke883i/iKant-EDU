// Explicit, source-scoped operator-governed session path.
// A signed operator policy is not an LLM response, a truth oracle or a customer deployment.
import {createHash,createPublicKey,verify as verifySignature} from 'node:crypto';
import {cognitiveTurn,verifyLocalTurnReceipt} from './core.mjs';
import {StateVault} from './store.mjs';

const sha=b=>createHash('sha256').update(b).digest('hex');
const canonical=x=>JSON.stringify(x,(k,v)=>v&&typeof v==='object'&&!Array.isArray(v)
 ? Object.fromEntries(Object.entries(v).sort(([a],[b])=>a.localeCompare(b))):v);
const ID=/^[a-zA-Z0-9][a-zA-Z0-9_-]{1,79}$/;
const allowedSources=new Set(['user','document','repository','live','inference']);
const normalizeText=s=>String(s).normalize('NFKC').trim().replace(/\s+/g,' ');
const asKeys=x=>Object.keys(x).sort().join('|');
const POLICY_KEYS='allowed_source_types|claim_id|max_answer_chars|policy_id|revision|schema|scope';
function verifyPolicy(envelope,trustedPublicKeyPem,{expectedPolicyId,minimumRevision}={}){
 if(!envelope||asKeys(envelope)!=='policy|signature_base64'||!envelope.policy
  ||typeof trustedPublicKeyPem!=='string')throw Error('GOVERNANCE_AUTHORITY_REQUIRED');
 const p=envelope.policy;
 if(asKeys(p)!==POLICY_KEYS||p.schema!=='ikant-local-admission-policy/1'||
    !ID.test(p.policy_id??'')||!ID.test(p.claim_id??'')||
    !/^[a-zA-Z0-9_-]{2,80}:[a-zA-Z0-9_-]{2,80}$/.test(p.scope??'')||
    !Number.isSafeInteger(p.revision)||p.revision<1||p.revision>1000000||
    !Number.isSafeInteger(p.max_answer_chars)||p.max_answer_chars<1||p.max_answer_chars>10000||
    !Array.isArray(p.allowed_source_types)||p.allowed_source_types.length<1||
    new Set(p.allowed_source_types).size!==p.allowed_source_types.length||
    p.allowed_source_types.some(x=>!allowedSources.has(x)))
   throw Error('GOVERNANCE_POLICY_INVALID');
 if(expectedPolicyId!==p.policy_id||!Number.isSafeInteger(minimumRevision)||
   minimumRevision<1||p.revision<minimumRevision)throw Error('GOVERNANCE_POLICY_PIN_MISMATCH');
 if(typeof envelope.signature_base64!=='string'||!(/^[A-Za-z0-9+/]{86}==?$/.test(envelope.signature_base64)))
   throw Error('GOVERNANCE_SIGNATURE_INVALID');
 let key;
 try{key=createPublicKey(trustedPublicKeyPem);}
 catch{throw Error('GOVERNANCE_TRUSTED_KEY_INVALID');}
 if(key.asymmetricKeyType!=='ed25519'||!verifySignature(null,
   Buffer.from('IKANT_LOCAL_POLICY_V1\0'+canonical(p),'utf8'),key,
   Buffer.from(envelope.signature_base64,'base64')))throw Error('GOVERNANCE_SIGNATURE_INVALID');
 return Object.freeze({policy:structuredClone(p),digest:sha(canonical(p)),
   fingerprint:sha(key.export({type:'spki',format:'der'})),
   signature_hash:sha(Buffer.from(envelope.signature_base64,'base64'))});
}
function observation(state,claimId){
 const claim=state.claims?.[claimId]??null;
 const entries=list=>(list??[]).map(x=>({key:x.key,sourceType:x.sourceType}))
   .sort((a,b)=>a.key.localeCompare(b.key));
 return {claim_id:claimId,status:claim?.status??'MISSING',
   supports:entries(claim?.supports),contradictions:entries(claim?.contradictions)};
}
function verdict(policy,evidence,answer=null){
 if(evidence.status==='MISSING')return ['DENY','MISSING_CLAIM'];
 if(evidence.contradictions.length>0||evidence.status==='CONTESTED')return ['DENY','CONTESTED_CLAIM'];
 if(evidence.supports.filter(x=>policy.allowed_source_types.includes(x.sourceType)).length===0||
   evidence.status!=='SUPPORTED_SOURCE_ATTRIBUTED')return ['DENY','NO_ALLOWED_ATTRIBUTED_SUPPORT'];
 if(answer!==null&&answer.length>policy.max_answer_chars)return ['DENY','ANSWER_LENGTH_EXCEEDED'];
 return ['ADMIT_ATTRIBUTED','SOURCE_ATTRIBUTED_ONLY'];
}

const WITNESS_DOMAIN='IKANT_WITNESS_V1\0';
function verifyWitnessPermit(permit,witnessPem,proof){
 if(!permit||typeof permit!=='object'||!permit.event||
    typeof permit.signature_base64!=='string')throw Error('WITNESS_PERMIT_REQUIRED');
 let key;
 try{key=createPublicKey(witnessPem);}catch{throw Error('WITNESS_TRUST_ROOT_INVALID');}
 const e=permit.event;
 if(key.asymmetricKeyType!=='ed25519'||e.schema!=='ikant-governance-witness-checkpoint/1'||
    !Number.isSafeInteger(e.index)||e.index<1||
    !/^[a-f0-9]{64}$/.test(e.decision_sha256??'')||
    e.decision_sha256!==sha(canonical(proof))||
    e.before_state_sha256!==proof.before_state_sha256||
    e.after_state_sha256!==proof.after_state_sha256||
    e.policy_id!==proof.policy_id||e.policy_revision!==proof.policy_revision||
    e.scope!==proof.scope||e.request_id!==proof.request_id||
    e.witness_key_sha256!==sha(key.export({type:'spki',format:'der'}))||
    !verifySignature(null,Buffer.from(WITNESS_DOMAIN+canonical(e)),key,
      Buffer.from(permit.signature_base64,'base64')))
   throw Error('WITNESS_PERMIT_INVALID');
 return Object.freeze(structuredClone(permit));
}

export function createGovernedSessionRuntime({
 vault=new StateVault(),principal='governance-local',provider=null,
 policyEnvelope,trustedPublicKeyPem,expectedPolicyId,minimumRevision,
 witnessApprove=null,trustedWitnessPublicKeyPem=null,
 persist=false,operatorPersistApproved=false,userPersistApproved=false
}={}){
 if(!ID.test(principal))throw Error('GOVERNANCE_PRINCIPAL_INVALID');
 if(provider!==null&&typeof provider!=='function')throw Error('GOVERNANCE_PROVIDER_INVALID');
 if((witnessApprove!==null||trustedWitnessPublicKeyPem!==null)&&
   (typeof witnessApprove!=='function'||typeof trustedWitnessPublicKeyPem!=='string'))
  throw Error('WITNESS_REQUIRED_CONFIG_INCOMPLETE');
 if(persist!==false&&persist!==true)throw Error('GOVERNANCE_PERSIST_INVALID');
 if(persist&&!(operatorPersistApproved===true&&userPersistApproved===true&&
   vault instanceof StateVault&&vault.dbPath&&vault.dbPath!==':memory:'))
  throw Error('GOVERNANCE_DURABILITY_REQUIRES_TWO_GRANTS_AND_PRIVATE_SQLITE');
 const authority=verifyPolicy(policyEnvelope,trustedPublicKeyPem,{expectedPolicyId,minimumRevision});
 const policy=authority.policy;
 const [policyPrincipal,policySession]=policy.scope.split(':');
 if(policyPrincipal!==principal)throw Error('GOVERNANCE_SCOPE_MISMATCH');
 const record=(a,prior,evidence,decision,reason,answer=null,proposed=null,rejectedCandidate=null)=>Object.freeze({
   schema:'ikant-governance-decision/1',policy_id:policy.policy_id,
   policy_revision:policy.revision,policy_sha256:authority.digest,
   operator_key_sha256:authority.fingerprint,signature_sha256:authority.signature_hash,
   scope:policy.scope,request_id:a.requestId,
   request_sha256:sha(normalizeText(a.text)),
   before_state_sha256:sha(canonical(prior)),after_state_sha256:sha(canonical(proposed?.state??prior)),
   evidence,decision,reason,answer_sha256:answer===null?null:sha(answer),
   core_receipt_sha256:proposed===null?null:sha(canonical(proposed.result.receipt)),
   rejected_candidate_sha256:rejectedCandidate===null?null:sha(rejectedCandidate),
   rejected_candidate_chars:rejectedCandidate===null?null:rejectedCandidate.length,
   proof_class:'LOCAL_OPERATOR_POLICY_PLUS_STATE_SELF_RECEIPT_NOT_WORLD_TRUTH',
   signed_receipt:false,external_customer_authority:'NOT_ATTESTED'
 });
 async function turn(a){
  if(!a||asKeys(a)!=='requestId|session|text'||!ID.test(a.requestId??'')||
     a.session!==policySession||typeof a.text!=='string'||!a.text.trim()||
     a.text.length>16384)throw Error('GOVERNANCE_INPUT_OR_SCOPE_INVALID');
  const output=await vault.transact(principal,a.session,async state=>{
   const evidence=observation(state,policy.claim_id);
   const [decision,reason]=verdict(policy,evidence);
   if(decision==='DENY')return {state,noWrite:true,result:{
     status:'GOVERNANCE_DENIED',proof:record(a,state,evidence,decision,reason)}};
   const proposed=await cognitiveTurn({text:a.text,state,principal,session:a.session,
     requestId:a.requestId,provider,remember:false,shareMemoryWithProvider:false,
     shareMediaWithProvider:false,allowReflectiveRepair:false});
   const coreEvidence={state:proposed.state,result:proposed.result,
     text:a.text,principal,session:a.session};
   if(!verifyLocalTurnReceipt(coreEvidence))throw Error('GOVERNANCE_CORE_RECEIPT_INVALID');
   const [final,why]=verdict(policy,evidence,proposed.result.answer);
   if(final==='DENY')return {state,noWrite:true,result:{
     status:'GOVERNANCE_DENIED',proof:record(a,state,evidence,final,why,
      null,null,proposed.result.answer)}};
   const governanceProof=record(a,state,evidence,final,why,proposed.result.answer,proposed);
   let witnessPermit=null;
   if(witnessApprove!==null){
    const packet={policyEnvelope:structuredClone(policyEnvelope),before:structuredClone(state),
      after:structuredClone(proposed.state),request:a.text,
      answer:proposed.result.answer,receipt:structuredClone(proposed.result.receipt),
      proof:structuredClone(governanceProof)};
    witnessPermit=verifyWitnessPermit(await witnessApprove(packet),
      trustedWitnessPublicKeyPem,governanceProof);
   }
   // A required witness signs the proposal BEFORE StateVault commits. A crash after
   // witness approval can leave a witness checkpoint ahead: fail closed until reconciled.
   return {...proposed,governanceProof,witnessPermit};
  },{durable:persist,eventType:'GOVERNED_TURN'});
  if(output.noWrite===true)return Object.freeze({
    schema:'ikant-governed-turn/1',status:'GOVERNANCE_DENIED',
    new_turn:false,answer:null,proof:output.result.proof,
    persistence:output.persistence});
  if(!verifyLocalTurnReceipt({state:output.state,result:output.result,
    text:a.text,principal,session:a.session}))throw Error('GOVERNANCE_POSTCOMMIT_INVALID');
  return Object.freeze({schema:'ikant-governed-turn/1',status:'PASS_SCOPED',
   new_turn:true,answer:output.result.answer,core_receipt:output.result.receipt,
   proof:output.governanceProof,witness_permit:output.witnessPermit,
   persistence:output.persistence,
   external_customer_authority:'NOT_ATTESTED'});
 }
 return Object.freeze({turn,vault,policy_id:policy.policy_id,policy_revision:policy.revision,
  close(){vault.close();}});
}

export function createWitnessedSessionRuntime(options={}){
 if(!options||typeof options.witnessApprove!=='function'||
    typeof options.trustedWitnessPublicKeyPem!=='string')
   throw Error('WITNESSED_PATH_REQUIRES_INDEPENDENT_APPROVAL');
 return createGovernedSessionRuntime(options);
}

export function createFencedWitnessedSessionRuntime(options={}){
 if(!options||!(options.vault instanceof StateVault)||
    options.persist!==true||
    options.operatorPersistApproved!==true||
    options.userPersistApproved!==true||
    typeof options.witnessApprove!=='function'||
    typeof options.trustedWitnessPublicKeyPem!=='string')
   throw Error('FENCED_RUNTIME_REQUIRES_EXPLICIT_DURABLE_WITNESS_CONFIGURATION');
 const policy=options.policyEnvelope?.policy;
 const fence=options.vault.witnessFenceInfo(options.principal,policy?.scope?.split(':')[1]);
 if(!fence||fence.scope!==policy?.scope||
   fence.policy_id!==options.expectedPolicyId||
   fence.minimum_revision>policy.revision)
   throw Error('FENCED_RUNTIME_SCOPE_OR_REVISION_NOT_ENROLLED');
 return createWitnessedSessionRuntime(options);
}
