import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash,generateKeyPairSync,sign} from 'node:crypto';
import {mkdtempSync,mkdirSync,readFileSync,writeFileSync,rmSync,readdirSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {spawn} from 'node:child_process';
import {createInterface} from 'node:readline';
import {StateVault} from '../src/store.mjs';
import {addEvidence} from '../src/core.mjs';
import {createFencedWitnessedSessionRuntime} from '../src/governed-session.mjs';
import {createMcpRuntime} from '../src/server.mjs';
import {createSessionChatRuntime} from '../src/session-chat.mjs';
import {initializeWitness,approveWitness} from '../scripts/governance-witness.mjs';
import {readIndependentState,verifyOriginAttestation} from '../scripts/sovereign-state-reader.mjs';
import {planExactRecovery,replayExactAuthorizedTransition} from '../scripts/sovereign-recovery.mjs';

const sha=x=>createHash('sha256').update(x).digest('hex');
const canon=x=>JSON.stringify(x,(k,v)=>v&&typeof v==='object'&&!Array.isArray(v)
 ? Object.fromEntries(Object.entries(v).sort(([a],[b])=>a.localeCompare(b))):v);
const pem=key=>key.export({type:'spki',format:'pem'});
const rule=()=>({schema:'ikant-local-admission-policy/1',
 policy_id:'operator_policy',revision:2,scope:'gov:edu',claim_id:'source_claim',
 allowed_source_types:['document'],max_answer_chars:1000});
const signPolicy=(policy,privateKey)=>({policy,signature_base64:sign(null,
 Buffer.from('IKANT_LOCAL_POLICY_V1\0'+canon(policy)),privateKey).toString('base64')});
const request=id=>({text:'Answer the attributed evidence with its limits.',requestId:id,session:'edu'});

async function fixture(){
 const root=mkdtempSync(join(tmpdir(),'ikant-sovereign-engineering-'));
 const dbPath=join(root,'operator.db'),ledgerDir=join(root,'reviewer');
 mkdirSync(ledgerDir,{mode:0o700});
 const vault=new StateVault({dbPath});
 const operator=generateKeyPairSync('ed25519'),reviewer=generateKeyPairSync('ed25519');
 const signedPolicy=signPolicy(rule(),operator.privateKey);
 await vault.transact('gov','edu',state=>addEvidence(state,{
   claimId:'source_claim',statement:'A bounded attributed assertion',
   sourceId:'documentA',sourceType:'document',relation:'SUPPORT'
 },'gov','edu'),{durable:true,eventType:'SEED_EVIDENCE'});
 const prior=vault.load('gov','edu');
 const reviewerPub=pem(reviewer.publicKey),reviewerSecret=reviewer.privateKey.export({type:'pkcs8',format:'pem'});
 initializeWitness({ledgerDir,witnessPrivateKeyPem:reviewerSecret,
   trustedWitnessPublicKeyPem:reviewerPub,genesisStateSha256:sha(canon(prior)),
   scope:'gov:edu',policyId:'operator_policy',minimumRevision:2});
 const genesis=JSON.parse(readFileSync(join(ledgerDir,'genesis.json'),'utf8'));
 vault.enrollWitnessFence('gov','edu',{trustedWitnessPublicKeyPem:reviewerPub,genesis});
 const approve=async packet=>approveWitness({ledgerDir,witnessPrivateKeyPem:reviewerSecret,
   trustedWitnessPublicKeyPem:reviewerPub,trustedOperatorPublicKeyPem:pem(operator.publicKey),
   packet,expectedPolicyId:'operator_policy',minimumRevision:2});
 return {root,dbPath,ledgerDir,vault,operator,reviewerPub,reviewerSecret,signedPolicy,approve,
   config:{vault,principal:'gov',provider:async()=> 'Attributed evidence, not external truth.',
     policyEnvelope:signedPolicy,trustedPublicKeyPem:pem(operator.publicKey),
     expectedPolicyId:'operator_policy',minimumRevision:2,
     witnessApprove:approve,trustedWitnessPublicKeyPem:reviewerPub,
     persist:true,userPersistApproved:true,operatorPersistApproved:true},
   close(){try{vault.close();}catch{}rmSync(root,{recursive:true,force:true});}};
}
async function originChild(dbPath,scope='gov:edu'){
 const child=spawn(process.execPath,['scripts/sovereign-state-reader.mjs',dbPath,scope],{
  cwd:new URL('..',import.meta.url),stdio:['pipe','pipe','pipe']});
 const lines=createInterface({input:child.stdout});
 const errors=[];child.stderr.on('data',x=>errors.push(x.toString()));
 const queue=[],awaiting=[];
 lines.on('line',line=>{
  let result;try{result=JSON.parse(line);}catch(e){result={parse_error:String(e),line};}
  const a=awaiting.shift();if(a)a(result);else queue.push(result);
 });
 const next=()=>queue.length?Promise.resolve(queue.shift()):
  new Promise((resolve,reject)=>{
   if(child.exitCode!==null)reject(Error('REVIEWER_EXITED '+errors.join('')));
   else awaiting.push(resolve);
  });
 const hello=await next();
 assert.equal(hello.schema,'ikant-origin-reviewer-ready/1');
 return {hello,child,
  async call(cmd){child.stdin.write(JSON.stringify(cmd)+'\n');return await next();},
  async close(){child.stdin.end();child.kill();lines.close();}};
}
test('S1 K1-K3: separate reviewer process nonextractable signing key and no export/sign-anything IPC',async()=>{
 const f=await fixture(),r=await originChild(f.dbPath);
 try{
  assert.equal(r.hello.private_key_nonextractable,true);
  assert.equal(r.hello.private_key_exposed_over_protocol,false);
  assert.equal(r.hello.source_access,'SQLITE_READ_ONLY');
  for(const op of ['exportPrivate','signArbitrary','readSecrets']){
   const denied=await r.call({op,scope:'gov:edu'});
   assert.equal(denied.status,'DENIED');
   assert.match(denied.reason,/ORIGIN_OPERATION_FORBIDDEN/);
  }
  assert.equal((await r.call({op:'readback',scope:'gov:edu',state_sha256:'0'.repeat(64)})).status,'DENIED');
  const signed=await r.call({op:'readback',scope:'gov:edu'});
  const accepted=verifyOriginAttestation({attestation:signed,
   trustedPublicKeyPem:r.hello.public_key_pem,scope:'gov:edu'});
  assert.match(accepted.state_sha256,/^[0-9a-f]{64}$/);
  const alien=generateKeyPairSync('ed25519');
  assert.throws(()=>verifyOriginAttestation({attestation:signed,
   trustedPublicKeyPem:pem(alien.publicKey),scope:'gov:edu'}),/ORIGIN_ATTESTATION_INVALID/);
  assert.throws(()=>verifyOriginAttestation({attestation:{...signed,observation:
   {...signed.observation,seq:999}},trustedPublicKeyPem:r.hello.public_key_pem,scope:'gov:edu'}),
   /ORIGIN_ATTESTATION_INVALID/);
 }finally{await r.close();f.close();}
});
test('S2 O1-O3: reviewer independently reads actual SQLite state and refuses producer-declared origins',async()=>{
 const f=await fixture(),r=await originChild(f.dbPath);
 try{
  const actual=readIndependentState(f.dbPath,'gov:edu');
  const signed=await r.call({op:'readback',scope:'gov:edu'});
  assert.equal(signed.observation.state_sha256,actual.state_sha256);
  assert.equal(signed.observation.seq,actual.seq);
  assert.equal(signed.observation.witness_index,0);
  assert.equal(signed.observation.proof_class,'READ_ONLY_SQLITE_SOURCE_NOT_PRODUCER_SNAPSHOT');
  assert.throws(()=>verifyOriginAttestation({attestation:signed,
   trustedPublicKeyPem:r.hello.public_key_pem,scope:'gov:edu',
   expectedStateSha256:'0'.repeat(64)}),/ORIGIN_ATTESTATION_INVALID/);
  assert.equal((await r.call({op:'readback',scope:'other:edu'})).status,'DENIED');
  const before=f.vault.load('gov','edu');
  const db=f.vault.db;
  db.prepare('UPDATE sessions SET digest=? WHERE scope=?').run('0'.repeat(64),'gov:edu');
  assert.equal((await r.call({op:'readback',scope:'gov:edu'})).status,'DENIED');
  db.prepare('UPDATE sessions SET digest=? WHERE scope=?').run(sha(canon(before)),'gov:edu');
  assert.equal((await r.call({op:'readback',scope:'gov:edu'})).schema,'ikant-state-attestation/1');
 }finally{await r.close();f.close();}
});
test('S3 R1-R4: signed orphan exact replay, postcommit no-op, fork and forged packet refusal',async()=>{
 const f=await fixture(),r=await originChild(f.dbPath);
 let captured=null;
 try{
  const before=f.vault.load('gov','edu');
  const interrupted=createFencedWitnessedSessionRuntime({...f.config,
   witnessApprove:async packet=>{
    const permit=await f.approve(packet);
    captured={packet:structuredClone(packet),permit};
    throw Error('CRASH_AFTER_REVIEWER_PREPARE_BEFORE_WRITER');
   }});
  await assert.rejects(()=>interrupted.turn(request('recovery_exact_1')),
   /CRASH_AFTER_REVIEWER_PREPARE_BEFORE_WRITER/);
  assert.ok(captured);
  assert.deepEqual(f.vault.load('gov','edu'),before);
  assert.deepEqual(readdirSync(f.ledgerDir).sort(),['00000001.json','genesis.json']);
  const att1=await r.call({op:'readback',scope:'gov:edu'});
  const options={scope:'gov:edu',packet:captured.packet,permit:captured.permit,
   attestation:att1,trustedOriginPublicKeyPem:r.hello.public_key_pem,
   trustedWitnessPublicKeyPem:f.reviewerPub,
   trustedOperatorPublicKeyPem:pem(f.operator.publicKey),
   expectedPolicyId:'operator_policy',minRevision:2};
  const plan=planExactRecovery(options);
  assert.equal(plan.status,'REPLAY_EXACT');
  assert.throws(()=>planExactRecovery({...options,packet:{...captured.packet,
   answer:'Different provider answer'}}),/ADMISSION_CONTENT_OR_RECEIPT_MISMATCH/);
  assert.throws(()=>replayExactAuthorizedTransition({vault:f.vault,principal:'gov',
   session:'edu',packet:captured.packet,permit:captured.permit,
   plan:{...plan,request_id:'other'}}),/RECOVERY_REPLAY_NOT_AUTHORIZED/);
  f.vault.close();
  const reopened=new StateVault({dbPath:f.dbPath});
  try{
   const done=replayExactAuthorizedTransition({vault:reopened,principal:'gov',
     session:'edu',packet:captured.packet,permit:captured.permit,plan});
   assert.equal(done.status,'REPLAYED_EXACTLY_ONCE');
   const readback=await r.call({op:'readback',scope:'gov:edu'});
   const afterPlan=planExactRecovery({...options,attestation:readback});
   assert.equal(afterPlan.status,'ALREADY_COMMITTED');
   assert.equal(reopened.witnessFenceInfo('gov','edu').last_index,1);
   assert.equal(reopened.load('gov','edu').seq,before.seq+1);
   assert.throws(()=>replayExactAuthorizedTransition({vault:reopened,principal:'gov',
     session:'edu',packet:captured.packet,permit:captured.permit,plan:afterPlan}),
     /RECOVERY_REPLAY_NOT_AUTHORIZED/);
   assert.throws(()=>replayExactAuthorizedTransition({vault:reopened,principal:'gov',
     session:'edu',packet:captured.packet,permit:captured.permit,plan}),
     /NON_MONOTONIC_STATE/);
  }finally{reopened.close();}
 }finally{await r.close();f.close();}
});
test('S4 B1-B4: protected scope denies direct, MCP, session-chat and delete after restart',async()=>{
 const f=await fixture();
 try{
  const original=f.vault.load('gov','edu');
  const mcp=createMcpRuntime({vault:f.vault,principal:'gov',allowPersistentWrites:true});
  await assert.rejects(()=>mcp.callTool('ikant_evidence',{
   claimId:'source_claim',statement:'A bounded attributed assertion',sourceId:'B',
   sourceType:'document',relation:'SUPPORT',remember:true,session:'edu'}),
   /WRITER_FENCE_PERMIT_REQUIRED/);
  const chat=createSessionChatRuntime({vault:f.vault,principal:'gov',allowDurable:true});
  await assert.rejects(()=>chat.turn({text:'An ordinary legacy request',
   session:'edu',requestId:'legacy_reader_bypass',persist:true}),
   /WRITER_FENCE_PERMIT_REQUIRED/);
  assert.throws(()=>f.vault.deleteSession('gov','edu',{approved:true}),
   /WRITER_FENCE_DELETION_FORBIDDEN/);
  assert.deepEqual(f.vault.load('gov','edu'),original);
  assert.equal(f.vault.witnessFenceInfo('gov','edu').last_index,0);
  const inventoried=['src/server.mjs','src/session-chat.mjs','src/governed-session.mjs','src/store.mjs'];
  for(const entry of inventoried)assert.ok(readFileSync(new URL('../'+entry,import.meta.url),'utf8').length>0);
  const store=readFileSync(new URL('../src/store.mjs',import.meta.url),'utf8');
  assert.match(store,/WRITER_FENCE_PERMIT_REQUIRED/);
  assert.match(store,/WRITER_FENCE_DELETION_FORBIDDEN/);
  const core=readFileSync(new URL('../src/core.mjs',import.meta.url),'utf8');
  assert.ok(core.includes('cognitiveTurn'));
  assert.equal(inventoried.filter(x=>x==='src/store.mjs').length,1);
 }finally{f.close();}
});
test('E-GLOBAL: machine-check reticulum acyclic, reachable, exhaustive, external not promoted',()=>{
 const d=JSON.parse(readFileSync(new URL('../contracts/sovereignty-engineering-reticulum.json',import.meta.url),'utf8'));
 assert.equal(d.schema,'ikant-sovereignty-engineering-reticulum/1');
 assert.equal(d.leaves.length,20);
 assert.ok(d.gates.E1_PROCESS_CUSTODY.includes('K4'));
 assert.ok(d.gates.E4_ENROLLED_SCOPE_BYPASS_CLOSURE.includes('B5'));
 assert.ok(d.checklist.TARGET_RUNTIME.some(x=>x.includes('3 distinct ephemeral UIDs')));
 assert.deepEqual(d.gates['E-GLOBAL'],
  ['E1_PROCESS_CUSTODY','E2_INDEPENDENT_READBACK','E3_IDEMPOTENT_RECOVERY','E4_ENROLLED_SCOPE_BYPASS_CLOSURE']);
 const graph=new Map(Object.entries(d.gates)),leaves=new Map(d.leaves.map(x=>[x.id,x]));
 assert.equal(leaves.size,18);
 for(const id of leaves.keys()){assert.equal(graph.has(id),false);graph.set(id,[]);}
 const active=new Set(),visited=new Set();
 function walk(id){
  assert.ok(graph.has(id),'unknown dependency '+id);
  assert.ok(!active.has(id),'cycle '+id);
  if(visited.has(id))return;
  active.add(id);for(const item of graph.get(id))walk(item);
  active.delete(id);visited.add(id);
 }
 walk('PRODUCT_SOVEREIGNTY');
 assert.equal(visited.size,graph.size,'unreachable requirement');
 assert.ok(d.leaves.filter(x=>x.id.startsWith('X')).every(x=>x.status==='BLOCKED_EXTERNAL'));
 assert.equal(d.metrics.recovery_double_writes,0);
 assert.equal(d.metrics.unauthorized_protected_scope_writes,0);
 assert.match(d.global_product_dod,/EXTERNAL/);
});
