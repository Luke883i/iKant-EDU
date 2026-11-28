#!/usr/bin/env node
// Distinct read-only reviewer: no imports from src/, provider or StateVault.
// The public key, signed policy and state snapshots MUST be supplied by the reviewer.
import {readFileSync} from 'node:fs';
import {createHash,createPublicKey,verify as verifySignature} from 'node:crypto';

const sha=b=>createHash('sha256').update(b).digest('hex');
const canon=x=>JSON.stringify(x,(k,v)=>v&&typeof v==='object'&&!Array.isArray(v)
 ? Object.fromEntries(Object.entries(v).sort(([a],[b])=>a.localeCompare(b))):v);
const text=s=>String(s).normalize('NFKC').trim().replace(/\s+/g,' ');
const entries=list=>(list??[]).map(x=>({key:x.key,sourceType:x.sourceType}))
 .sort((a,b)=>a.key.localeCompare(b.key));
const need=(condition,code)=>{if(!condition)throw Error(code);};
function review({trustedKeyPem,policyEnvelope,before,after,request,answer,receipt,proof,
 expectedPolicyId,minRevision,challenge=null,rejectedCandidate=null}){
 const key=createPublicKey(trustedKeyPem);
 need(key.asymmetricKeyType==='ed25519','TRUST_ANCHOR_INVALID');
 const p=policyEnvelope?.policy,signature=policyEnvelope?.signature_base64;
 need(p?.schema==='ikant-local-admission-policy/1'&&
   p.policy_id===expectedPolicyId&&Number.isSafeInteger(minRevision)&&
   p.revision>=minRevision&&
   Number.isSafeInteger(p.max_answer_chars)&&p.max_answer_chars>0&&
   p.max_answer_chars<=10000&&Array.isArray(p.allowed_source_types)&&
   p.allowed_source_types.length>0&&
   typeof signature==='string','POLICY_OR_REVISION_INVALID');
 need(verifySignature(null,Buffer.from('IKANT_LOCAL_POLICY_V1\0'+canon(p)),key,
   Buffer.from(signature,'base64')),'OPERATOR_SIGNATURE_INVALID');
 const claim=before?.claims?.[p.claim_id]??null;
 const evidence={claim_id:p.claim_id,status:claim?.status??'MISSING',
   supports:entries(claim?.supports),contradictions:entries(claim?.contradictions)};
 need(proof?.schema==='ikant-governance-decision/1'&&
   proof.policy_id===p.policy_id&&proof.policy_revision===p.revision&&
   proof.policy_sha256===sha(canon(p))&&
   proof.operator_key_sha256===sha(key.export({type:'spki',format:'der'}))&&
   proof.signature_sha256===sha(Buffer.from(signature,'base64'))&&
   proof.scope===p.scope&&before?.scope===p.scope&&after?.scope===p.scope&&
   proof.before_state_sha256===sha(canon(before))&&
   proof.after_state_sha256===sha(canon(after))&&
   proof.request_sha256===sha(text(request))&&
   proof.proof_class==='LOCAL_OPERATOR_POLICY_PLUS_STATE_SELF_RECEIPT_NOT_WORLD_TRUTH'&&
   proof.signed_receipt===false&&
   proof.external_customer_authority==='NOT_ATTESTED'&&
   canon(proof.evidence)===canon(evidence),'PROOF_CONTEXT_MISMATCH');
 let decision='ADMIT_ATTRIBUTED',reason='SOURCE_ATTRIBUTED_ONLY';
 if(!claim){decision='DENY';reason='MISSING_CLAIM';}
 else if(evidence.contradictions.length||evidence.status==='CONTESTED'){
   decision='DENY';reason='CONTESTED_CLAIM';
 }else if(evidence.status!=='SUPPORTED_SOURCE_ATTRIBUTED'||
   !evidence.supports.some(x=>p.allowed_source_types.includes(x.sourceType))){
   decision='DENY';reason='NO_ALLOWED_ATTRIBUTED_SUPPORT';
 }else if(typeof rejectedCandidate==='string'&&rejectedCandidate.length>p.max_answer_chars){
   decision='DENY';reason='ANSWER_LENGTH_EXCEEDED';
 }
 need(proof.decision===decision&&proof.reason===reason,'ADMISSION_POLICY_MISMATCH');
 if(decision==='DENY'){
   need(canon(before)===canon(after)&&proof.answer_sha256===null&&
      proof.core_receipt_sha256===null&&answer===null&&receipt===null,
      'DENIAL_DID_NOT_PRESERVE_STATE');
   if(reason==='ANSWER_LENGTH_EXCEEDED')need(typeof rejectedCandidate==='string'&&
      proof.rejected_candidate_sha256===sha(rejectedCandidate)&&
      proof.rejected_candidate_chars===rejectedCandidate.length,
      'REJECTED_CANDIDATE_INDEPENDENT_EVIDENCE_REQUIRED');
   else need(rejectedCandidate===null&&proof.rejected_candidate_sha256===null&&
      proof.rejected_candidate_chars===null,'UNEXPECTED_REJECTED_CANDIDATE');
 }else{
   need(rejectedCandidate===null&&proof.rejected_candidate_sha256===null&&
    proof.rejected_candidate_chars===null&&
    typeof answer==='string'&&receipt?.schema==='ikant-edu-local-turn-receipt/1'&&
    before.seq+1===after.seq&&before.turns+1===after.turns&&
    receipt.request_id===proof.request_id&&receipt.request_sha256===proof.request_sha256&&
    receipt.answer_sha256===sha(answer)&&proof.answer_sha256===sha(answer)&&
    proof.core_receipt_sha256===sha(canon(receipt))&&
    receipt.scope===p.scope&&receipt.turn===after.turns&&receipt.seq===after.seq,
    'ADMISSION_CONTENT_OR_RECEIPT_MISMATCH');
 }
 let contest='NOT_SUBMITTED';
 if(challenge!==null){
  need(challenge?.schema==='ikant-governance-challenge/1'&&
   challenge.decision_sha256===sha(canon(proof))&&
   typeof challenge.reason==='string'&&challenge.reason.trim().length>3&&
   challenge.reason.length<=1000&&
   challenge.requested_action==='HUMAN_REVIEW_ONLY'&&
   challenge.disposition==='NOT_AUTOMATICALLY_APPROVED',
   'CONTEST_REFERENCE_INVALID');
  contest='MATCHED_FOR_REVIEW_NOT_AUTOMATIC_REVERSAL';
 }
 return Object.freeze({schema:'ikant-independent-governance-review/1',
   status:'VERIFIED_SCOPED',decision,reason,contest,
   provider_called_by_verifier:false,writer_invoked_by_verifier:false,
   world_truth:'NOT_ATTESTED',customer_deployment:'NOT_ATTESTED',
   external_authenticity:'PUBLIC_KEY_TRUST_IS_REVIEWER_SUPPLIED'});
}
export {review as reviewGovernance};
if(process.argv[1]?.endsWith('/verify-governance.mjs')){
 const args={};
 for(let i=2;i<process.argv.length;i+=2)args[process.argv[i]]=process.argv[i+1];
 try{
  const json=flag=>JSON.parse(readFileSync(args[flag],'utf8'));
  const result=review({trustedKeyPem:readFileSync(args['--trusted-key'],'utf8'),
   policyEnvelope:json('--policy'),before:json('--before'),
   after:json('--after'),request:readFileSync(args['--request'],'utf8'),
   answer:args['--answer']?readFileSync(args['--answer'],'utf8'):null,
   receipt:args['--receipt']?json('--receipt'):null,proof:json('--proof'),
   expectedPolicyId:args['--policy-id'],
   minRevision:Number(args['--min-revision']),
   challenge:args['--challenge']?json('--challenge'):null,
   rejectedCandidate:args['--rejected-candidate']?readFileSync(args['--rejected-candidate'],'utf8'):null});
  process.stdout.write(JSON.stringify(result)+'\n');
 }catch(e){process.stderr.write('INDEPENDENT_REVIEW_REJECTED: '+e.message+'\n');process.exitCode=1;}
}
