#!/usr/bin/env node
// Reviewer-owned, fail-closed, monotonic local witness. No core or StateVault imports.
// This is a distinct audit ledger, NOT a second cognitive state writer.
import {createHash,createPrivateKey,createPublicKey,sign,verify} from 'node:crypto';
import {readFileSync,writeFileSync,existsSync,readdirSync,statSync,
 openSync,writeSync,fsyncSync,closeSync,unlinkSync} from 'node:fs';
import {join,resolve} from 'node:path';
import {reviewGovernance} from './verify-governance.mjs';

const hash=x=>createHash('sha256').update(x).digest('hex');
const canon=x=>JSON.stringify(x,(k,v)=>v&&typeof v==='object'&&!Array.isArray(v)
 ? Object.fromEntries(Object.entries(v).sort(([a],[b])=>a.localeCompare(b))):v);
const requireTrue=(test,code)=>{if(!test)throw Error(code);};
const DOMAIN='IKANT_WITNESS_V1\0';
const KEYID=key=>hash(key.export({format:'der',type:'spki'}));
const eventDigest=event=>hash(canon(event));
function guardedDirectory(folder){
 requireTrue(typeof folder==='string'&&folder.length>0,'WITNESS_DIR_REQUIRED');
 const dir=resolve(folder),st=statSync(dir);
 requireTrue(st.isDirectory()&&(st.mode&0o077)===0,'WITNESS_DIR_NOT_PRIVATE');
 return dir;
}
function lock(dir,work){
 const path=join(dir,'.lock');let fd;
 try{fd=openSync(path,'wx',0o600);}
 catch{throw Error('WITNESS_BUSY_OR_ABANDONED_LOCK');}
 try{return work();}
 finally{closeSync(fd);unlinkSync(path);}
}
function atomicNew(path,obj){
 const data=JSON.stringify(obj)+'\n';
 let fd;
 try{
  fd=openSync(path,'wx',0o600);writeSync(fd,data);fsyncSync(fd);
 }finally{if(fd!==undefined)closeSync(fd);}
}
function signed(payload,privateKey){
 const signature_base64=sign(null,Buffer.from(DOMAIN+canon(payload)),privateKey).toString('base64');
 return {event:payload,signature_base64};
}
function validSigned(entry,pub){
 requireTrue(entry&&entry.event&&typeof entry.signature_base64==='string'&&
  verify(null,Buffer.from(DOMAIN+canon(entry.event)),pub,
    Buffer.from(entry.signature_base64,'base64')),'WITNESS_SIGNATURE_INVALID');
 return entry.event;
}
function loadLedger(dir,pub){
 const files=readdirSync(dir).filter(x=>x!=='.lock');
 requireTrue(files.includes('genesis.json'),'WITNESS_NOT_INITIALIZED');
 const genesis=validSigned(JSON.parse(readFileSync(join(dir,'genesis.json'),'utf8')),pub);
 requireTrue(genesis.schema==='ikant-witness-genesis/1'&&genesis.witness_key_sha256===KEYID(pub),
  'WITNESS_GENESIS_MISMATCH');
 const numbered=files.filter(x=>x!=='genesis.json').sort();
 requireTrue(numbered.every(x=>/^\d{8}\.json$/.test(x)),'WITNESS_UNKNOWN_LEDGER_FILE');
 let prev='GENESIS:'+eventDigest(genesis),state=genesis.genesis_state_sha256;
 let floor=genesis.minimum_revision,sequence=0;const seen=new Set();
 for(const name of numbered){
  sequence++;
  requireTrue(name===String(sequence).padStart(8,'0')+'.json','WITNESS_LEDGER_GAP');
  const e=validSigned(JSON.parse(readFileSync(join(dir,name),'utf8')),pub);
  requireTrue(e.schema==='ikant-governance-witness-checkpoint/1'&&
    e.index===sequence&&e.previous_checkpoint_sha256===prev&&
    e.before_state_sha256===state&&e.policy_id===genesis.policy_id&&
    e.scope===genesis.scope&&e.witness_key_sha256===genesis.witness_key_sha256&&
    Number.isSafeInteger(e.policy_revision)&&e.policy_revision>=floor&&
    typeof e.request_id==='string'&&!seen.has(e.request_id),'WITNESS_CHAIN_OR_ROLLBACK');
  seen.add(e.request_id);prev=eventDigest(e);
  state=e.after_state_sha256;floor=e.policy_revision;
 }
 return {genesis,sequence,prev,state,floor,seen};
}
export function initializeWitness({ledgerDir,witnessPrivateKeyPem,trustedWitnessPublicKeyPem,
 genesisStateSha256,scope,policyId,minimumRevision}={}){
 const dir=guardedDirectory(ledgerDir);
 const privateKey=createPrivateKey(witnessPrivateKeyPem);
 const publicKey=createPublicKey(trustedWitnessPublicKeyPem);
 requireTrue(privateKey.asymmetricKeyType==='ed25519'&&
  publicKey.asymmetricKeyType==='ed25519'&&
  KEYID(createPublicKey(privateKey))===KEYID(publicKey),'WITNESS_KEY_MISMATCH');
 requireTrue(/^[a-f0-9]{64}$/.test(genesisStateSha256??'')&&
  /^[\w-]{2,80}:[\w-]{2,80}$/.test(scope??'')&&
  /^[\w-]{2,80}$/.test(policyId??'')&&
  Number.isSafeInteger(minimumRevision)&&minimumRevision>=1,'WITNESS_GENESIS_INVALID');
 return lock(dir,()=>{
  requireTrue(readdirSync(dir).filter(x=>x!=='.lock').length===0,'WITNESS_ALREADY_INITIALIZED');
  const event={schema:'ikant-witness-genesis/1',genesis_state_sha256:genesisStateSha256,
   witness_key_sha256:KEYID(publicKey),scope,policy_id:policyId,
   minimum_revision:minimumRevision};
  atomicNew(join(dir,'genesis.json'),signed(event,privateKey));
  return {schema:'ikant-witness-initialized/1',status:'TRUST_PINNED_LOCAL',
   genesis_sha256:eventDigest(event),minimum_revision:minimumRevision};
 });
}
export function approveWitness({ledgerDir,witnessPrivateKeyPem,trustedWitnessPublicKeyPem,
 trustedOperatorPublicKeyPem,packet,expectedPolicyId,minimumRevision}={}){
 const dir=guardedDirectory(ledgerDir);
 const privateKey=createPrivateKey(witnessPrivateKeyPem);
 const publicKey=createPublicKey(trustedWitnessPublicKeyPem);
 requireTrue(privateKey.asymmetricKeyType==='ed25519'&&
  KEYID(createPublicKey(privateKey))===KEYID(publicKey),'WITNESS_KEY_MISMATCH');
 return lock(dir,()=>{
  const ledger=loadLedger(dir,publicKey),p=packet?.proof;
  requireTrue(ledger.genesis.policy_id===expectedPolicyId&&
    packet.policyEnvelope?.policy?.scope===ledger.genesis.scope&&
    minimumRevision>=ledger.genesis.minimum_revision,'WITNESS_OPERATOR_PIN_MISMATCH');
  requireTrue(p?.before_state_sha256===ledger.state&&
    !ledger.seen.has(p.request_id)&&p.policy_revision>=ledger.floor,
    'WITNESS_STATE_FORK_REPLAY_OR_DOWNGRADE');
  const verdict=reviewGovernance({trustedKeyPem:trustedOperatorPublicKeyPem,
    policyEnvelope:packet.policyEnvelope,before:packet.before,after:packet.after,
    request:packet.request,answer:packet.answer,receipt:packet.receipt,proof:p,
    expectedPolicyId,minRevision:Math.max(minimumRevision,ledger.floor)});
  requireTrue(verdict.status==='VERIFIED_SCOPED'&&verdict.decision==='ADMIT_ATTRIBUTED',
    'WITNESS_ADMISSION_NOT_VERIFIED');
  const event={schema:'ikant-governance-witness-checkpoint/1',index:ledger.sequence+1,
   previous_checkpoint_sha256:ledger.prev,before_state_sha256:p.before_state_sha256,
   after_state_sha256:p.after_state_sha256,decision_sha256:eventDigest(p),
   scope:p.scope,policy_id:p.policy_id,policy_revision:p.policy_revision,
   request_id:p.request_id,witness_key_sha256:KEYID(publicKey)};
  const approval=signed(event,privateKey);
  atomicNew(join(dir,String(event.index).padStart(8,'0')+'.json'),approval);
  return approval;
 });
}
if(process.argv[1]?.endsWith('/governance-witness.mjs')){
 const args={};for(let i=2;i<process.argv.length;i+=2)args[process.argv[i]]=process.argv[i+1];
 const file=x=>readFileSync(args[x],'utf8');
 try{
  if(args['--mode']==='init'){
   const result=initializeWitness({ledgerDir:args['--ledger'],
    witnessPrivateKeyPem:file('--private-key'),trustedWitnessPublicKeyPem:file('--public-key'),
    genesisStateSha256:args['--genesis-sha256'],scope:args['--scope'],
    policyId:args['--policy-id'],minimumRevision:Number(args['--min-revision'])});
   process.stdout.write(JSON.stringify(result)+'\n');
  }else if(args['--mode']==='approve'){
   const result=approveWitness({ledgerDir:args['--ledger'],
    witnessPrivateKeyPem:file('--private-key'),trustedWitnessPublicKeyPem:file('--public-key'),
    trustedOperatorPublicKeyPem:file('--operator-key'),
    packet:JSON.parse(file('--packet')),
    expectedPolicyId:args['--policy-id'],minimumRevision:Number(args['--min-revision'])});
   process.stdout.write(JSON.stringify(result)+'\n');
  }else throw Error('WITNESS_MODE_INVALID');
 }catch(e){process.stderr.write('WITNESS_REJECTED: '+String(e.message)+'\n');process.exitCode=1;}
}
