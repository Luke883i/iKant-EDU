import test from 'node:test';
import assert from 'node:assert/strict';
import {generateKeyPairSync,sign,createHash} from 'node:crypto';
import {mkdtempSync,mkdirSync,writeFileSync,rmSync,readFileSync,readdirSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {spawnSync} from 'node:child_process';
import {StateVault} from '../src/store.mjs';
import {verifyFenceCommit} from '../src/witness-fence.mjs';
import {addEvidence} from '../src/core.mjs';
import {createGovernedSessionRuntime,createWitnessedSessionRuntime,createFencedWitnessedSessionRuntime} from '../src/governed-session.mjs';
import {reviewGovernance} from '../scripts/verify-governance.mjs';

const sha=x=>createHash('sha256').update(x).digest('hex');
const canon=x=>JSON.stringify(x,(k,v)=>v&&typeof v==='object'&&!Array.isArray(v)
 ? Object.fromEntries(Object.entries(v).sort(([a],[b])=>a.localeCompare(b))):v);
const trust=()=>generateKeyPairSync('ed25519');
const policy=(extra={})=>({
 schema:'ikant-local-admission-policy/1',policy_id:'operator_policy',
 revision:2,scope:'governance-local:edu',claim_id:'source_claim',
 allowed_source_types:['document'],max_answer_chars:1000,...extra
});
const envelope=(p,privateKey)=>({policy:p,signature_base64:sign(null,
 Buffer.from('IKANT_LOCAL_POLICY_V1\0'+canon(p)),privateKey).toString('base64')});
const keyPem=key=>key.export({format:'pem',type:'spki'});
async function fixture({relation='SUPPORT',sourceType='document',p=policy(),provider=async()=> 'The source is attributed, not independently verified.'}={}){
 const keys=trust(),pub=keyPem(keys.publicKey),signed=envelope(p,keys.privateKey);
 const vault=new StateVault();
 if(relation){
  await vault.transact('governance-local','edu',s=>addEvidence(s,{
    claimId:'source_claim',statement:'Observed reference',sourceId:'sourceA',
    sourceType,relation
  },'governance-local','edu'));
 }
 const runtime=createGovernedSessionRuntime({vault,principal:'governance-local',
  provider,policyEnvelope:signed,trustedPublicKeyPem:pub,
  expectedPolicyId:'operator_policy',minimumRevision:2});
 return {keys,pub,signed,vault,runtime,p};
}
function independentlyReview(f,before,after,input,result,{challenge=null,rejectedCandidate=null}={}){
 return reviewGovernance({trustedKeyPem:f.pub,policyEnvelope:f.signed,before,after,
   request:input.text,answer:result.answer??null,
   receipt:result.core_receipt??null,proof:result.proof,
   expectedPolicyId:'operator_policy',minRevision:2,challenge,rejectedCandidate});
}
const request=(requestId='req_new')=>({text:'State what the attributed evidence supports.',requestId,session:'edu'});

test('GOV S1: signed operator policy gates a real core turn before the only StateVault commit',async()=>{
 let calls=0;const f=await fixture({provider:async()=>{calls++;return 'Bounded attributed answer.';}});
 const before=f.vault.load('governance-local','edu'),input=request();
 const got=await f.runtime.turn(input),after=f.vault.load('governance-local','edu');
 assert.equal(calls,1);assert.equal(got.status,'PASS_SCOPED');
 assert.equal(got.proof.decision,'ADMIT_ATTRIBUTED');
 assert.equal(got.proof.policy_revision,2);
 assert.equal(after.seq,before.seq+1);
 assert.equal(after.turns,before.turns+1);
 assert.equal(got.persistence.status,'EPHEMERAL_ONLY');
 const reviewed=independentlyReview(f,before,after,input,got);
 assert.equal(reviewed.status,'VERIFIED_SCOPED');
 assert.equal(reviewed.writer_invoked_by_verifier,false);
 assert.equal(reviewed.world_truth,'NOT_ATTESTED');
 f.runtime.close();
});
test('GOV S2: contested or unsupported claim denies before provider, with no state write',async()=>{
 for(const mode of ['contested','missing','wrong_type']){
  let called=0;
  const f=await fixture({relation:mode==='missing'?null:'SUPPORT',
   sourceType:mode==='wrong_type'?'user':'document',
   provider:async()=>{called++;return 'Will not run for preflight denial.';}});
  if(mode==='contested')await f.vault.transact('governance-local','edu',s=>
    addEvidence(s,{claimId:'source_claim',statement:'Observed reference',
      sourceId:'sourceB',sourceType:'repository',relation:'CONTRADICT'},
    'governance-local','edu'));
  const before=f.vault.load('governance-local','edu'),input=request('denied_'+mode);
  const got=await f.runtime.turn(input),after=f.vault.load('governance-local','edu');
  assert.equal(got.status,'GOVERNANCE_DENIED');
  assert.equal(got.new_turn,false);assert.equal(got.answer,null);
  assert.equal(called,0);
  assert.deepEqual(after,before);
  assert.equal(independentlyReview(f,before,after,input,got).decision,'DENY');
  f.runtime.close();
 }
});
test('GOV S3: overlong provider output is rejected before state commit',async()=>{
 const f=await fixture({p:policy({max_answer_chars:15}),
  provider:async()=> 'A completely overlong provider statement.'});
 const before=f.vault.load('governance-local','edu'),input=request('oversize');
 const got=await f.runtime.turn(input),after=f.vault.load('governance-local','edu');
 assert.equal(got.proof.reason,'ANSWER_LENGTH_EXCEEDED');
 assert.equal(got.answer,null);
 assert.deepEqual(after,before);
 // Independent reviewer can verify the original denial and unchanged state, not a hidden rejected candidate.
 assert.equal(independentlyReview(f,before,after,input,got,
   {rejectedCandidate:'A completely overlong provider statement.'}).decision,'DENY');
 assert.throws(()=>independentlyReview(f,before,after,input,got),
   /ADMISSION_POLICY_MISMATCH/);
 f.runtime.close();
});
test('GOV S4: unsigned, spoofed, wrong-key or downgraded policy cannot confer authority',async()=>{
 const f=await fixture();const args={vault:new StateVault(),principal:'governance-local',
  provider:async()=> 'safe',expectedPolicyId:'operator_policy',minimumRevision:2,
  trustedPublicKeyPem:f.pub};
 const forged={...f.signed,policy:{...f.p,claim_id:'other_claim'}};
 assert.throws(()=>createGovernedSessionRuntime({...args,policyEnvelope:forged}),/SIGNATURE/);
 assert.throws(()=>createGovernedSessionRuntime({...args,policyEnvelope:
  {policy:f.p,signature_base64:''}}),/SIGNATURE/);
 const foreign=trust();
 assert.throws(()=>createGovernedSessionRuntime({...args,policyEnvelope:f.signed,
  trustedPublicKeyPem:keyPem(foreign.publicKey)}),/SIGNATURE/);
 assert.throws(()=>createGovernedSessionRuntime({...args,policyEnvelope:f.signed,
  minimumRevision:3}),/PIN_MISMATCH/);
 assert.throws(()=>createGovernedSessionRuntime({...args,policyEnvelope:f.signed,
  expectedPolicyId:'another_operator'}),/PIN_MISMATCH/);
 f.runtime.close();
});
test('GOV S5: provider substitution does not change the independently pinned admission rule',async()=>{
 const a=await fixture({provider:async()=> 'Provider A.'});
 const b=await fixture({provider:async()=> 'Provider B, different wording.'});
 for(const f of [a,b]){
  const before=f.vault.load('governance-local','edu'),input=request('swap');
  const got=await f.runtime.turn(input),after=f.vault.load('governance-local','edu');
  assert.equal(got.proof.decision,'ADMIT_ATTRIBUTED');
  assert.equal(independentlyReview(f,before,after,input,got).status,'VERIFIED_SCOPED');
  f.runtime.close();
 }
 // This checks two injected mocks only, not vendor or model parity in real deployment.
});
test('GOV S6: independent verifier rejects mutated proof, answer and evidence snapshot',async()=>{
 const f=await fixture(),input=request('tamper');
 const before=f.vault.load('governance-local','edu'),got=await f.runtime.turn(input);
 const after=f.vault.load('governance-local','edu');
 const args={trustedKeyPem:f.pub,policyEnvelope:f.signed,before,after,
  request:input.text,answer:got.answer,receipt:got.core_receipt,
  proof:got.proof,expectedPolicyId:'operator_policy',minRevision:2};
 assert.equal(reviewGovernance(args).status,'VERIFIED_SCOPED');
 assert.throws(()=>reviewGovernance({...args,answer:'Altered output.'}),/MISMATCH/);
 assert.throws(()=>reviewGovernance({...args,proof:{...got.proof,decision:'DENY'}}),/MISMATCH/);
 const altered=structuredClone(before);
 altered.claims.source_claim.supports=[];
 assert.throws(()=>reviewGovernance({...args,before:altered}),/MISMATCH/);
 const changed=structuredClone(got.core_receipt);changed.answer_sha256=sha('wrong');
 assert.throws(()=>reviewGovernance({...args,receipt:changed}),/MISMATCH/);
 const fakeSigned={policy:{...f.p,revision:3},signature_base64:f.signed.signature_base64};
 assert.throws(()=>reviewGovernance({...args,policyEnvelope:fakeSigned}),/OPERATOR_SIGNATURE_INVALID/);
 f.runtime.close();
});
test('GOV S7: independent review accepts a linked contest without self-authorizing reversal',async()=>{
 const f=await fixture(),input=request('contest');
 const before=f.vault.load('governance-local','edu'),got=await f.runtime.turn(input);
 const after=f.vault.load('governance-local','edu');
 const challenge={schema:'ikant-governance-challenge/1',
  decision_sha256:sha(canon(got.proof)),
  reason:'Reviewer challenges the source attribution and requests a separate human decision.',
  requested_action:'HUMAN_REVIEW_ONLY',disposition:'NOT_AUTOMATICALLY_APPROVED'};
 assert.equal(independentlyReview(f,before,after,input,got,{challenge}).contest,
  'MATCHED_FOR_REVIEW_NOT_AUTOMATIC_REVERSAL');
 assert.throws(()=>independentlyReview(f,before,after,input,got,
  {challenge:{...challenge,decision_sha256:'0'.repeat(64)}}),/CONTEST_REFERENCE_INVALID/);
 assert.equal(after.seq,before.seq+1);
 f.runtime.close();
});
test('GOV S8: second OS process independently reviews operator public key, state and response',async()=>{
 const f=await fixture(),input=request('separate_process');
 const before=f.vault.load('governance-local','edu'),got=await f.runtime.turn(input);
 const after=f.vault.load('governance-local','edu');
 const dir=mkdtempSync(join(tmpdir(),'ikant-gov-'));
 try{
  const files={};
  for(const [key,value] of Object.entries({policy:f.signed,before,after,
   proof:got.proof,receipt:got.core_receipt})){
   files[key]=join(dir,key+'.json');writeFileSync(files[key],JSON.stringify(value));
  }
  files.key=join(dir,'trusted-pub.pem');writeFileSync(files.key,f.pub);
  files.request=join(dir,'request.txt');writeFileSync(files.request,input.text);
  files.answer=join(dir,'answer.txt');writeFileSync(files.answer,got.answer);
  const cmd=['scripts/verify-governance.mjs','--trusted-key',files.key,
    '--policy',files.policy,'--before',files.before,'--after',files.after,
    '--request',files.request,'--answer',files.answer,'--receipt',files.receipt,
    '--proof',files.proof,'--policy-id','operator_policy','--min-revision','2'];
  const ok=spawnSync(process.execPath,cmd,{cwd:new URL('..',import.meta.url),
   encoding:'utf8',timeout:12000});
  assert.equal(ok.status,0,ok.stderr);assert.match(ok.stdout,/VERIFIED_SCOPED/);
  writeFileSync(files.answer,'A substituted answer');
  const wrong=spawnSync(process.execPath,cmd,{cwd:new URL('..',import.meta.url),
   encoding:'utf8',timeout:12000});
  assert.notEqual(wrong.status,0);assert.match(wrong.stderr,/INDEPENDENT_REVIEW_REJECTED/);
 }finally{rmSync(dir,{recursive:true,force:true});f.runtime.close();}
});
test('GOV S9: caller input cannot change operator claim, scope, policy or state',async()=>{
 const f=await fixture();
 const before=f.vault.load('governance-local','edu');
 await assert.rejects(()=>f.runtime.turn({...request('caller'),claim_id:'other'}),
   /GOVERNANCE_INPUT_OR_SCOPE_INVALID/);
 await assert.rejects(()=>f.runtime.turn({...request('caller_scope'),session:'other'}),
   /GOVERNANCE_INPUT_OR_SCOPE_INVALID/);
 assert.deepEqual(f.vault.load('governance-local','edu'),before);
 f.runtime.close();
});
test('GOV S10: repeated request identifier cannot create a second local turn',async()=>{
 const f=await fixture(),input=request('once');
 await f.runtime.turn(input);
 const before=f.vault.load('governance-local','edu');
 await assert.rejects(()=>f.runtime.turn(input),/REQUEST_ID_ALREADY_USED/);
 assert.deepEqual(f.vault.load('governance-local','edu'),before);
 f.runtime.close();
});

test('GOV R1: reticular AND gates close only in source/native scope, external remains blocked',()=>{
 const d=JSON.parse(readFileSync(new URL('../contracts/governance-reticular-dod.json',import.meta.url),'utf8'));
 assert.equal(d.schema,'ikant-edu-customer-governance-reticulum/1');
 assert.equal(d.claim_scope,'OPT_IN_DURABLE_FENCED_WITNESSED_SCOPE_ONLY_NOT_RAW_SQL_OR_ALL_TRANSPORTS');
 assert.match(d.overall_acceptance,/EXTERNAL_NOT_ATTESTED/);
 assert.deepEqual(d.gates[d.and_root],
  ['AUTHORITY','ENFORCEMENT','STATE','CONTESTABILITY','REVIEWER','EXTERNAL']);
 const graph=new Map(),all=[...Object.keys(d.gates),...d.leaves.map(x=>x.id)];
 assert.equal(new Set(all).size,all.length);
 for(const [k,v] of Object.entries(d.gates))graph.set(k,v);
 for(const x of d.leaves)graph.set(x.id,[]);
 const gray=new Set(),black=new Set();
 function visit(k){
  assert.ok(graph.has(k),'unknown obligation: '+k);
  assert.ok(!gray.has(k),'reticular cycle: '+k);
  if(black.has(k))return;
  gray.add(k);for(const next of graph.get(k))visit(next);
  gray.delete(k);black.add(k);
 }
 visit(d.and_root);
 assert.equal(black.size,all.length,'unreachable obligations');
 assert.equal(d.leaves.length,21);
 for(const leaf of d.leaves){
  assert.ok(leaf.owner&&leaf.positive&&leaf.negative&&leaf.surface);
  if(leaf.id.startsWith('X'))assert.equal(leaf.status,'BLOCKED_EXTERNAL');
  else assert.equal(leaf.status,'TARGET_NATIVE_TEST');
 }
 assert.equal(d.source_owner_rules.no_second_core,true);
 assert.equal(d.source_owner_rules.no_second_writer,true);
});

function witnessFixture(f,genesis){
 const parent=mkdtempSync(join(tmpdir(),'ikant-review-owned-'));
 const ledger=join(parent,'ledger');mkdirSync(ledger,{mode:0o700});
 const keys=trust(),publicPem=keyPem(keys.publicKey);
 const paths={private:join(parent,'witness-private.pem'),public:join(parent,'witness-public.pem'),
   operator:join(parent,'operator-public.pem'),packet:join(parent,'packet.json')};
 writeFileSync(paths.private,keys.privateKey.export({format:'pem',type:'pkcs8'}),{mode:0o600});
 writeFileSync(paths.public,publicPem,{mode:0o600});
 writeFileSync(paths.operator,f.pub,{mode:0o600});
 const run=(mode,extra=[])=>spawnSync(process.execPath,['scripts/governance-witness.mjs',
  '--mode',mode,'--ledger',ledger,'--private-key',paths.private,
  '--public-key',paths.public,'--operator-key',paths.operator,
  '--policy-id','operator_policy','--min-revision','2',...extra],
  {cwd:new URL('..',import.meta.url),encoding:'utf8',timeout:14000});
 const initialized=run('init',['--genesis-sha256',sha(canon(genesis)),
  '--scope','governance-local:edu']);
 assert.equal(initialized.status,0,initialized.stderr);
 const approve=async packet=>{
  writeFileSync(paths.packet,JSON.stringify(packet),{mode:0o600});
  const r=run('approve',['--packet',paths.packet]);
  if(r.status!==0)throw Error('INDEPENDENT_WITNESS_REFUSED '+r.stderr.trim());
  return JSON.parse(r.stdout);
 };
 return {parent,ledger,keys,publicPem,paths,approve,run,
   close:()=>rmSync(parent,{recursive:true,force:true})};
}
test('GOV W1: reviewer-owned signed checkpoint is mandatory before the only cognitive state commit',async()=>{
 const f=await fixture(),before=f.vault.load('governance-local','edu'),w=witnessFixture(f,before);
 try{
  const runtime=createWitnessedSessionRuntime({vault:f.vault,principal:'governance-local',
   provider:async()=> 'Operator-attributed output, not world truth.',
   policyEnvelope:f.signed,trustedPublicKeyPem:f.pub,
   expectedPolicyId:'operator_policy',minimumRevision:2,
   witnessApprove:w.approve,trustedWitnessPublicKeyPem:w.publicPem});
  const input=request('witness_a');
  const got=await runtime.turn(input),after=f.vault.load('governance-local','edu');
  assert.equal(got.status,'PASS_SCOPED');
  assert.equal(got.witness_permit.event.decision_sha256,sha(canon(got.proof)));
  assert.equal(got.witness_permit.event.before_state_sha256,sha(canon(before)));
  assert.equal(got.witness_permit.event.after_state_sha256,sha(canon(after)));
  assert.deepEqual(readdirSync(w.ledger).sort(),['00000001.json','genesis.json']);
  const second=await runtime.turn(request('witness_b'));
  assert.equal(second.status,'PASS_SCOPED');
  assert.deepEqual(readdirSync(w.ledger).sort(),
   ['00000001.json','00000002.json','genesis.json']);
  assert.equal(f.vault.load('governance-local','edu').turns,before.turns+2);
 }finally{w.close();f.runtime.close();}
});
test('GOV W2: forged witness approval or unavailable reviewer rejects before StateVault commit',async()=>{
 const f=await fixture(),before=f.vault.load('governance-local','edu'),w=witnessFixture(f,before);
 try{
  const common={vault:f.vault,principal:'governance-local',
   provider:async()=> 'Valid attributed source.',policyEnvelope:f.signed,
   trustedPublicKeyPem:f.pub,expectedPolicyId:'operator_policy',minimumRevision:2,
   trustedWitnessPublicKeyPem:w.publicPem};
  assert.throws(()=>createWitnessedSessionRuntime({...common}),
   /WITNESSED_PATH_REQUIRES_INDEPENDENT_APPROVAL/);
  const down=createWitnessedSessionRuntime({...common,
   witnessApprove:async()=>{throw Error('REVIEWER_OFFLINE');}});
  await assert.rejects(()=>down.turn(request('reviewer_offline')),/REVIEWER_OFFLINE/);
  assert.deepEqual(f.vault.load('governance-local','edu'),before);
  const forged=createWitnessedSessionRuntime({...common,
   witnessApprove:async packet=>({event:{schema:'ikant-governance-witness-checkpoint/1',
     index:1,request_id:packet.proof.request_id,
     decision_sha256:sha(canon(packet.proof)),
     before_state_sha256:packet.proof.before_state_sha256,
     after_state_sha256:packet.proof.after_state_sha256,
     policy_id:packet.proof.policy_id,policy_revision:packet.proof.policy_revision,
     scope:packet.proof.scope,
     witness_key_sha256:sha(w.keys.publicKey.export({format:'der',type:'spki'}))},
     signature_base64:'AAAA'})});
  await assert.rejects(()=>forged.turn(request('forged_witness')),/WITNESS_PERMIT_INVALID/);
  assert.deepEqual(f.vault.load('governance-local','edu'),before);
 }finally{w.close();f.runtime.close();}
});
test('GOV W3: reviewer denies state fork, replay and policy revision rollback after restart',async()=>{
 const f=await fixture(),before=f.vault.load('governance-local','edu'),w=witnessFixture(f,before);
 try{
  const rt=createWitnessedSessionRuntime({vault:f.vault,principal:'governance-local',
   provider:async()=> 'Bounded attribution.',policyEnvelope:f.signed,
   trustedPublicKeyPem:f.pub,expectedPolicyId:'operator_policy',minimumRevision:2,
   witnessApprove:w.approve,trustedWitnessPublicKeyPem:w.publicPem});
  await rt.turn(request('accepted_once'));
  // Replaying a saved producer packet in a new witness OS process cannot fork history.
  const stale=JSON.parse(readFileSync(w.paths.packet,'utf8'));
  let check=w.run('approve',['--packet',w.paths.packet]);
  assert.notEqual(check.status,0);
  assert.match(check.stderr,/WITNESS_STATE_FORK_REPLAY_OR_DOWNGRADE/);
  // A policy revision lowered below the independent high-water mark cannot pass.
  const policyDown={...stale,proof:{...stale.proof,request_id:'different_id',
     policy_revision:1,before_state_sha256:stale.proof.after_state_sha256}};
  writeFileSync(w.paths.packet,JSON.stringify(policyDown));
  check=w.run('approve',['--packet',w.paths.packet]);
  assert.notEqual(check.status,0);
  assert.match(check.stderr,/WITNESS_STATE_FORK_REPLAY_OR_DOWNGRADE/);
  assert.equal(f.vault.load('governance-local','edu').turns,before.turns+1);
 }finally{w.close();f.runtime.close();}
});
test('GOV W4: tampering with reviewer ledger blocks subsequent admissions fail-closed',async()=>{
 const f=await fixture(),before=f.vault.load('governance-local','edu'),w=witnessFixture(f,before);
 try{
  const rt=createWitnessedSessionRuntime({vault:f.vault,principal:'governance-local',
   provider:async()=> 'Attributed.',policyEnvelope:f.signed,
   trustedPublicKeyPem:f.pub,expectedPolicyId:'operator_policy',minimumRevision:2,
   witnessApprove:w.approve,trustedWitnessPublicKeyPem:w.publicPem});
  await rt.turn(request('first_valid'));
  const state=f.vault.load('governance-local','edu'),path=join(w.ledger,'00000001.json');
  const event=JSON.parse(readFileSync(path,'utf8'));
  event.event.request_id='changed_without_witness_signature';
  writeFileSync(path,JSON.stringify(event));
  await assert.rejects(()=>rt.turn(request('second_blocked')),/WITNESS_SIGNATURE_INVALID/);
  assert.deepEqual(f.vault.load('governance-local','edu'),state);
 }finally{w.close();f.runtime.close();}
});
test('GOV W5: witness signed intent ahead of a failed commit causes safe availability stop',async()=>{
 const f=await fixture(),before=f.vault.load('governance-local','edu'),w=witnessFixture(f,before);
 try{
  const config={vault:f.vault,principal:'governance-local',
   provider:async()=> 'Bounded.',policyEnvelope:f.signed,
   trustedPublicKeyPem:f.pub,expectedPolicyId:'operator_policy',minimumRevision:2,
   trustedWitnessPublicKeyPem:w.publicPem};
  const fail=createWitnessedSessionRuntime({...config,witnessApprove:async packet=>{
   const valid=await w.approve(packet);
   return {...valid,event:{...valid.event,request_id:'tampered_after_signing'}};
  }});
  await assert.rejects(()=>fail.turn(request('orphaned_witness_intent')),/WITNESS_PERMIT_INVALID/);
  assert.deepEqual(f.vault.load('governance-local','edu'),before);
  const retry=createWitnessedSessionRuntime({...config,witnessApprove:w.approve});
  await assert.rejects(()=>retry.turn(request('other_attempt')),
   /WITNESS_STATE_FORK_REPLAY_OR_DOWNGRADE/);
  assert.deepEqual(f.vault.load('governance-local','edu'),before);
 }finally{w.close();f.runtime.close();}
});

test('GOV W6: a mismatched witness signer cannot initialize a reviewer-controlled journal',async()=>{
 const f=await fixture(),before=f.vault.load('governance-local','edu');
 const w=witnessFixture(f,before);
 try{
  const alien=trust();
  writeFileSync(w.paths.private,alien.privateKey.export({format:'pem',type:'pkcs8'}),{mode:0o600});
  const bad=w.run('approve',['--packet',w.paths.packet]);
  assert.notEqual(bad.status,0);
  assert.match(bad.stderr,/WITNESS_REJECTED/);
  const attempt=w.run('init',['--genesis-sha256',sha(canon(before)),
   '--scope','governance-local:edu']);
  assert.notEqual(attempt.status,0);
  assert.match(attempt.stderr,/WITNESS_KEY_MISMATCH/);
 }finally{w.close();f.runtime.close();}
});

test('GOV WR: the witness route is conjunctive, distinct from legacy transports and never self-closes EXTERNAL',()=>{
 const d=JSON.parse(readFileSync(new URL('../contracts/governance-reticular-dod.json',import.meta.url),'utf8'));
 assert.ok(d.gates.REVIEWER.includes('WITNESS_PRECOMMIT'));
 assert.deepEqual(d.gates.WITNESS_PRECOMMIT,['W01','W02','W03','W04']);
 assert.ok(d.leaves.filter(x=>x.id.startsWith('W')).every(x=>x.status==='TARGET_NATIVE_TEST'));
 assert.ok(d.leaves.filter(x=>x.id.startsWith('X')).every(x=>x.status==='BLOCKED_EXTERNAL'));
 assert.equal(d.source_owner_rules.no_second_writer,true);
 assert.match(d.source_owner_rules.witness,/not a second cognitive state writer/);
 assert.match(d.overall_acceptance,/EXTERNAL_NOT_ATTESTED/);
});

test('GOV W7: an authentically signed older operator policy cannot roll back witness high-water mark',async()=>{
 const f=await fixture(),before=f.vault.load('governance-local','edu'),w=witnessFixture(f,before);
 try{
  const common={vault:f.vault,principal:'governance-local',
   provider:async()=> 'Attributed and bounded.',trustedPublicKeyPem:f.pub,
   expectedPolicyId:'operator_policy',minimumRevision:2,
   witnessApprove:w.approve,trustedWitnessPublicKeyPem:w.publicPem};
  const rev2=createWitnessedSessionRuntime({...common,policyEnvelope:f.signed});
  await rev2.turn(request('before_policy_upgrade'));
  const valid3=envelope(policy({revision:3}),f.keys.privateKey);
  const rev3=createWitnessedSessionRuntime({...common,policyEnvelope:valid3});
  const upgraded=await rev3.turn(request('after_policy_upgrade'));
  assert.equal(upgraded.proof.policy_revision,3);
  assert.equal(upgraded.witness_permit.event.policy_revision,3);
  const afterUpgrade=f.vault.load('governance-local','edu');
  // The old operator signature is still cryptographically valid; the witness
  // must nevertheless refuse a downgrade from the independent high-water mark.
  const rollback=createWitnessedSessionRuntime({...common,policyEnvelope:f.signed});
  await assert.rejects(()=>rollback.turn(request('old_signed_policy_replayed')),
   /WITNESS_STATE_FORK_REPLAY_OR_DOWNGRADE/);
  assert.deepEqual(f.vault.load('governance-local','edu'),afterUpgrade);
  assert.deepEqual(readdirSync(w.ledger).sort(),
   ['00000001.json','00000002.json','genesis.json']);
 }finally{w.close();f.runtime.close();}
});

async function fencedFixture(){
 const f=await fixture();
 const root=mkdtempSync(join(tmpdir(),'ikant-sqlite-witness-'));
 const dbPath=join(root,'protected.db');
 const vault=new StateVault({dbPath});
 await vault.transact('governance-local','edu',state=>addEvidence(state,{
   claimId:'source_claim',statement:'Operator attributed evidence',
   sourceId:'sourceA',sourceType:'document',relation:'SUPPORT'
 },'governance-local','edu'),{durable:true,eventType:'SEED_EVIDENCE'});
 const initial=vault.load('governance-local','edu');
 const w=witnessFixture(f,initial);
 const genesis=JSON.parse(readFileSync(join(w.ledger,'genesis.json'),'utf8'));
 const enrollment=vault.enrollWitnessFence('governance-local','edu',
   {trustedWitnessPublicKeyPem:w.publicPem,genesis});
 const config={vault,principal:'governance-local',provider:async()=> 'Attributed by reviewer, not external truth.',
   policyEnvelope:f.signed,trustedPublicKeyPem:f.pub,
   expectedPolicyId:'operator_policy',minimumRevision:2,
   trustedWitnessPublicKeyPem:w.publicPem,witnessApprove:w.approve,
   persist:true,operatorPersistApproved:true,userPersistApproved:true};
 return {f,vault,dbPath,root,w,enrollment,config,
   close(){try{vault.close();}catch{}w.close();f.runtime.close();
     rmSync(root,{recursive:true,force:true});}};
}
test('GOV F1: SQLite writer itself rejects legacy and direct writes for a fenced scope after restart',async()=>{
 const x=await fencedFixture();
 try{
  assert.equal(x.enrollment.status,'ENROLLED_IN_DURABLE_SCOPE');
  const start=x.vault.load('governance-local','edu');
  const rt=createFencedWitnessedSessionRuntime(x.config);
  const admitted=await rt.turn(request('fenced_accepted_1'));
  assert.equal(admitted.status,'PASS_SCOPED');
  assert.equal(admitted.persistence.status,'SQLITE_READBACK');
  assert.equal(x.vault.witnessFenceInfo('governance-local','edu').last_index,1);
  const after=x.vault.load('governance-local','edu');
  assert.equal(after.seq,start.seq+1);
  // Direct legacy StateVault ingress lacks the reviewer permit.
  await assert.rejects(()=>x.vault.transact('governance-local','edu',
     s=>addEvidence(s,{claimId:'source_claim',statement:'Operator attributed evidence',
       sourceId:'rogue',sourceType:'document',relation:'SUPPORT'},
       'governance-local','edu'),{durable:true,eventType:'SEED_EVIDENCE'}),
    /WRITER_FENCE_PERMIT_REQUIRED/);
  assert.throws(()=>x.vault.deleteSession('governance-local','edu',{approved:true}),
    /WRITER_FENCE_DELETION_FORBIDDEN/);
  x.vault.close();
  const reopened=new StateVault({dbPath:x.dbPath});
  try{
   assert.equal(reopened.witnessFenceInfo('governance-local','edu').last_index,1);
   const exact=reopened.load('governance-local','edu');
   assert.deepEqual(exact,after);
   await assert.rejects(()=>reopened.transact('governance-local','edu',
      s=>addEvidence(s,{claimId:'source_claim',statement:'Operator attributed evidence',
      sourceId:'rogue2',sourceType:'document',relation:'SUPPORT'},
      'governance-local','edu'),{durable:true}),/WRITER_FENCE_PERMIT_REQUIRED/);
   assert.deepEqual(reopened.load('governance-local','edu'),after);
  }finally{reopened.close();}
 }finally{x.close();}
});
test('GOV F2: two persistence grants and enrolled witness fence are mandatory',async()=>{
 const x=await fencedFixture();
 try{
  for(const candidate of [
    {...x.config,userPersistApproved:false},
    {...x.config,operatorPersistApproved:false},
    {...x.config,persist:false}
  ])assert.throws(()=>createFencedWitnessedSessionRuntime(candidate),
    /FENCED_RUNTIME_REQUIRES_EXPLICIT_DURABLE_WITNESS_CONFIGURATION/);
  assert.throws(()=>createGovernedSessionRuntime({...x.config,userPersistApproved:false}),
    /GOVERNANCE_DURABILITY_REQUIRES_TWO_GRANTS_AND_PRIVATE_SQLITE/);
  const start=x.vault.load('governance-local','edu');
  const legacy=createGovernedSessionRuntime({...x.config,persist:false});
  await assert.rejects(()=>legacy.turn(request('legacy_scoped_denial')),
    /WRITER_FENCE_PERMIT_REQUIRED/);
  assert.deepEqual(x.vault.load('governance-local','edu'),start);
  assert.equal(x.vault.witnessFenceInfo('governance-local','edu').last_index,0);
 }finally{x.close();}
});
test('GOV F3: forged signer and unavailable reviewer cannot advance protected SQLite state',async()=>{
 const x=await fencedFixture();
 try{
  const initial=x.vault.load('governance-local','edu');
  const noReviewer=createFencedWitnessedSessionRuntime({
    ...x.config,witnessApprove:async()=>{throw Error('REVIEWER_OFFLINE');}});
  await assert.rejects(()=>noReviewer.turn(request('fence_offline')),
    /REVIEWER_OFFLINE/);
  const tampered=createFencedWitnessedSessionRuntime({...x.config,
    witnessApprove:async packet=>{
      const permit=await x.w.approve(packet);
      return {...permit,event:{...permit.event,request_id:'wrong_after_signing'}};
    }});
  await assert.rejects(()=>tampered.turn(request('fence_tampered')),
    /WITNESS_PERMIT_INVALID/);
  assert.deepEqual(x.vault.load('governance-local','edu'),initial);
  assert.equal(x.vault.witnessFenceInfo('governance-local','edu').last_index,0);
 }finally{x.close();}
});
test('GOV F4: another signed operator revision is pinned in both reviewer and durable writer',async()=>{
 const x=await fencedFixture();
 try{
  const first=createFencedWitnessedSessionRuntime(x.config);
  await first.turn(request('fence_rev2'));
  const signed3=envelope(policy({revision:3}),x.f.keys.privateKey);
  const upgraded=createFencedWitnessedSessionRuntime({...x.config,policyEnvelope:signed3});
  await upgraded.turn(request('fence_rev3'));
  const latest=x.vault.load('governance-local','edu');
  assert.equal(x.vault.witnessFenceInfo('governance-local','edu').minimum_revision,3);
  assert.throws(()=>createFencedWitnessedSessionRuntime(x.config),
    /FENCED_RUNTIME_SCOPE_OR_REVISION_NOT_ENROLLED/);
  assert.deepEqual(x.vault.load('governance-local','edu'),latest);
 }finally{x.close();}
});
test('GOV F5: initial state trust and enrollment must be explicit and non-repeatable',async()=>{
 const x=await fencedFixture();
 try{
  const genesis=JSON.parse(readFileSync(join(x.w.ledger,'genesis.json'),'utf8'));
  assert.throws(()=>x.vault.enrollWitnessFence('governance-local','edu',
     {trustedWitnessPublicKeyPem:x.w.publicPem,genesis}),/WRITER_FENCE_ALREADY_ENROLLED/);
  const rival=trust();
  assert.throws(()=>x.vault.enrollWitnessFence('governance-local','edu',
     {trustedWitnessPublicKeyPem:keyPem(rival.publicKey),genesis}),
     /WRITER_FENCE_SIGNATURE_INVALID/);
  const info=x.vault.witnessFenceInfo('governance-local','edu');
  assert.equal(info.last_index,0);
  assert.equal(info.minimum_revision,2);
 }finally{x.close();}
});

test('GOV F6: independently re-signed false genesis state cannot enroll an unprotected durable scope',async()=>{
 const x=await fencedFixture();
 try{
  const genesis=JSON.parse(readFileSync(join(x.w.ledger,'genesis.json'),'utf8'));
  await x.vault.transact('other-principal','edu',
   state=>addEvidence(state,{claimId:'another_claim',statement:'A seeded second scope',
     sourceId:'sourceB',sourceType:'document',relation:'SUPPORT'},
    'other-principal','edu'),{durable:true,eventType:'SEED_EVIDENCE'});
  const badEvent={...genesis.event,scope:'other-principal:edu',
    genesis_state_sha256:'0'.repeat(64)};
  const signedBad={event:badEvent,
   signature_base64:sign(null,Buffer.from('IKANT_WITNESS_V1\0'+canon(badEvent)),
     x.w.keys.privateKey).toString('base64')};
  assert.throws(()=>x.vault.enrollWitnessFence('other-principal','edu',
    {trustedWitnessPublicKeyPem:x.w.publicPem,genesis:signedBad}),
    /WRITER_FENCE_GENESIS_MISMATCH/);
  assert.equal(x.vault.witnessFenceInfo('other-principal','edu'),null);
 }finally{x.close();}
});
test('GOV F7: writer fence is scope-local; unrelated durable sessions retain legacy behavior',async()=>{
 const x=await fencedFixture();
 try{
  const prior=x.vault.load('other-principal','free');
  const accepted=await x.vault.transact('other-principal','free',
    s=>addEvidence(s,{claimId:'other_claim',statement:'An unrelated source',
      sourceId:'unrelated',sourceType:'document',relation:'SUPPORT'},
      'other-principal','free'),{durable:true,eventType:'SEED_EVIDENCE'});
  assert.equal(accepted.persistence.status,'SQLITE_READBACK');
  assert.equal(x.vault.witnessFenceInfo('other-principal','free'),null);
  assert.equal(x.vault.load('other-principal','free').seq,prior.seq+1);
  assert.equal(x.vault.witnessFenceInfo('governance-local','edu').last_index,0);
 }finally{x.close();}
});

test('GOV F8: a signed permit cannot authorize a different proposed state at the writer boundary',async()=>{
 const x=await fencedFixture();
 try{
  const prior=x.vault.load('governance-local','edu');
  let captured=null;
  const rt=createFencedWitnessedSessionRuntime({...x.config,witnessApprove:async packet=>{
    const permit=await x.w.approve(packet);
    captured={packet,permit};
    throw Error('HALTED_BETWEEN_WITNESS_AND_WRITER');
  }});
  await assert.rejects(()=>rt.turn(request('writer_state_binding')),
    /HALTED_BETWEEN_WITNESS_AND_WRITER/);
  assert.ok(captured);
  const fence={...x.vault.witnessFenceInfo('governance-local','edu'),
    witness_public_key:x.w.publicPem};
  const {packet,permit}=captured;
  assert.equal(verifyFenceCommit({fence,permit,proof:packet.proof,
    prior:packet.before,next:packet.after}).event.index,1);
  const alternate={...packet.after,seq:packet.after.seq+1};
  assert.throws(()=>verifyFenceCommit({fence,permit,proof:packet.proof,
    prior:packet.before,next:alternate}),/WRITER_FENCE_TRANSITION_INVALID/);
  assert.deepEqual(x.vault.load('governance-local','edu'),prior);
  assert.equal(x.vault.witnessFenceInfo('governance-local','edu').last_index,0);
 }finally{x.close();}
});

test('GOV FR: writer-fence AND gate is source-scoped and external customer sovereignty stays open',()=>{
 const d=JSON.parse(readFileSync(new URL('../contracts/governance-reticular-dod.json',import.meta.url),'utf8'));
 assert.ok(d.gates.STATE.includes('WRITER_FENCE'));
 assert.deepEqual(d.gates.WRITER_FENCE,['F01','F02','F03','F04']);
 assert.equal(d.leaves.length,21);
 assert.ok(d.leaves.filter(x=>x.id.startsWith('F')).every(x=>x.status==='TARGET_NATIVE_TEST'));
 assert.ok(d.leaves.filter(x=>x.id.startsWith('X')).every(x=>x.status==='BLOCKED_EXTERNAL'));
 assert.equal(d.source_owner_rules.no_second_writer,true);
 assert.match(d.source_owner_rules.writer_fence,/existing one writer/);
 assert.match(d.claim_scope,/NOT_RAW_SQL_OR_ALL_TRANSPORTS/);
 assert.match(d.overall_acceptance,/EXTERNAL_NOT_ATTESTED/);
});
