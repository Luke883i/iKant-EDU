import { createHash, randomUUID } from 'node:crypto';
import { mkdirSync, openSync, closeSync, chmodSync, lstatSync, realpathSync, constants, writeSync, fsyncSync, fstatSync, readSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { initialState, validateState } from './core.mjs';
import {verifyFenceGenesis,verifyFenceCommit,governanceHash} from './witness-fence.mjs';

const hash=(x)=>createHash('sha256').update(x).digest('hex');
const canon=(v)=>JSON.stringify(v, (k,x) => x && !Array.isArray(x) && typeof x==='object' ? Object.keys(x).sort().reduce((o,y)=>(o[y]=x[y],o),{}) : x);
const copy=(v)=>structuredClone(v);
const sessionKey=(principal,session)=>`${principal}:${session}`;
function assertName(x,name){if(typeof x!=='string'||!/^[\w-]{1,90}$/.test(x))throw new Error(`INVALID_${name.toUpperCase()}`);}
function guardPrivateSQLite(path){
  // Atomically create with 0600; reject an existing symlink/foreign-owned file.
  try {const fd=openSync(path,constants.O_RDWR|constants.O_CREAT|constants.O_EXCL|(constants.O_NOFOLLOW??0),0o600);closeSync(fd);}
  catch(e){if(e.code!=='EEXIST')throw e;}
  const st=lstatSync(path);
  if(!st.isFile()||st.isSymbolicLink()||(typeof process.getuid==='function'&&st.uid!==process.getuid()))throw new Error('UNTRUSTED_SQLITE_FILE');
  chmodSync(path,0o600);
}


// Only this module opens SQLite; this separate security watermark never stores
// cognitive state and exposes no SQL or StateVault handle to its consumer.
export function withFocusRevocationWatermark(folder,fn){
 if(typeof folder!=='string'||!folder.startsWith('/')||realpathSync(folder)!==resolve(folder))throw Error('FOCUS_ROTATION_LEDGER_UNSAFE');
 const dir=lstatSync(folder);if(!dir.isDirectory()||dir.uid!==process.getuid()||(dir.mode&0o077)!==0)throw Error('FOCUS_ROTATION_LEDGER_UNSAFE');
 const path=join(folder,'rotation.sqlite'),marker=join(folder,'rotation.active');
 let created=false;
 try{
  const fd=openSync(marker,constants.O_WRONLY|constants.O_CREAT|constants.O_EXCL|constants.O_NOFOLLOW,0o600);
  try{writeSync(fd,'ROTATION_EPOCH_V1\n');fsyncSync(fd);}finally{closeSync(fd);}
  const df=openSync(folder,constants.O_RDONLY|constants.O_DIRECTORY);try{fsyncSync(df);}finally{closeSync(df);}
  const data=openSync(path,constants.O_RDWR|constants.O_CREAT|constants.O_EXCL|constants.O_NOFOLLOW,0o600);closeSync(data);created=true;
 }catch(e){if(e.code!=='EEXIST')throw e;}
 // An interrupted/lost database is never recreated behind an existing marker.
 const mf=openSync(marker,constants.O_RDONLY|constants.O_NOFOLLOW|constants.O_NONBLOCK);
 try{const ms=fstatSync(mf),bytes=Buffer.alloc(64);if(!ms.isFile()||ms.nlink!==1||ms.uid!==process.getuid()||(ms.mode&0o077)!==0||ms.size!==18||readSync(mf,bytes,0,64,null)!==ms.size||bytes.subarray(0,ms.size).toString('utf8')!=='ROTATION_EPOCH_V1\n')throw Error('FOCUS_ROTATION_LEDGER_UNSAFE');}finally{closeSync(mf);}
 const st=lstatSync(path);if(!st.isFile()||st.isSymbolicLink()||st.nlink!==1||st.uid!==process.getuid()||(st.mode&0o077)!==0)throw Error('FOCUS_ROTATION_LEDGER_UNSAFE');
 const db=new DatabaseSync(path);
 try{
  db.exec('PRAGMA busy_timeout=2000; PRAGMA synchronous=FULL; BEGIN IMMEDIATE;');
  try{
   if(created)db.exec('CREATE TABLE revocation_watermark (id INTEGER PRIMARY KEY CHECK(id=1), trust TEXT NOT NULL, version INTEGER NOT NULL, digest TEXT NOT NULL, revoked TEXT NOT NULL);');
   else if(!db.prepare('SELECT id FROM revocation_watermark WHERE id=1').get())throw Error('FOCUS_ROTATION_LEDGER_EMPTY');
   const value=fn(Object.freeze({read:()=>db.prepare('SELECT trust,version,digest,revoked FROM revocation_watermark WHERE id=1').get(),write:(trust,version,digest,revoked)=>db.prepare('INSERT INTO revocation_watermark(id,trust,version,digest,revoked) VALUES(1,?,?,?,?) ON CONFLICT(id) DO UPDATE SET trust=excluded.trust,version=excluded.version,digest=excluded.digest,revoked=excluded.revoked').run(trust,version,digest,revoked)}));db.exec('COMMIT');return value;
  }catch(e){try{db.exec('ROLLBACK');}catch{}throw e;}
 }finally{db.close();}
}

// A single transactional state writer; revocation metadata carries no private text.
// Raw snapshots may remain in filesystem backups or journaling even after deletion; never claim secure erasure.
export class StateVault {
  #sccFileIdentity=null;
  constructor({dbPath=null}={}) {
    this.dbPath=dbPath;
    this.cache=new Map();
    this.ephemeralBranches=new Set(); // Never promote a privately evolved cache into durable state.
    this.pending=new Map();
    this.generations=new Map(); // Cached generation, or local cancellation while a turn is pending.
    this.db=null;
    if(dbPath){
      if(dbPath!==':memory:'){mkdirSync(dirname(dbPath),{recursive:true,mode:0o700});guardPrivateSQLite(dbPath);}
      this.db=new DatabaseSync(dbPath);
      if(dbPath!==':memory:'){const st=lstatSync(dbPath);this.#sccFileIdentity={dev:st.dev,ino:st.ino};}
      this.db.exec(`PRAGMA foreign_keys=ON; PRAGMA secure_delete=ON; PRAGMA busy_timeout=1000;
        CREATE TABLE IF NOT EXISTS sessions(scope TEXT PRIMARY KEY, seq INTEGER NOT NULL, digest TEXT NOT NULL, state TEXT NOT NULL);
        CREATE TABLE IF NOT EXISTS events(scope TEXT NOT NULL, seq INTEGER NOT NULL, event_type TEXT NOT NULL, state_digest TEXT NOT NULL, prev_hash TEXT NOT NULL, event_hash TEXT NOT NULL, archive_digest TEXT, PRIMARY KEY(scope,seq));
        CREATE TABLE IF NOT EXISTS turn_archive(scope TEXT NOT NULL, seq INTEGER NOT NULL, payload TEXT NOT NULL, digest TEXT NOT NULL, PRIMARY KEY(scope,seq), FOREIGN KEY(scope) REFERENCES sessions(scope) ON DELETE CASCADE);
        CREATE TABLE IF NOT EXISTS session_revocations(scope_hash TEXT PRIMARY KEY, generation TEXT NOT NULL);
        CREATE TABLE IF NOT EXISTS witness_fences(scope TEXT PRIMARY KEY, witness_public_key TEXT NOT NULL, policy_id TEXT NOT NULL, minimum_revision INTEGER NOT NULL, last_index INTEGER NOT NULL, last_checkpoint_sha256 TEXT NOT NULL, last_state_sha256 TEXT NOT NULL);
        CREATE TABLE IF NOT EXISTS scc_retired(scope TEXT PRIMARY KEY, transfer_id TEXT NOT NULL, snapshot_sha256 TEXT NOT NULL);
        CREATE TABLE IF NOT EXISTS scc_arrivals(scope TEXT PRIMARY KEY, transfer_id TEXT NOT NULL, snapshot_sha256 TEXT NOT NULL);
        CREATE TRIGGER IF NOT EXISTS scc_retired_no_insert BEFORE INSERT ON sessions WHEN EXISTS(SELECT 1 FROM scc_retired WHERE scope=NEW.scope) BEGIN SELECT RAISE(ABORT,'SCC_SOURCE_RETIRED'); END;
        CREATE TRIGGER IF NOT EXISTS scc_retired_no_update BEFORE UPDATE ON sessions WHEN EXISTS(SELECT 1 FROM scc_retired WHERE scope=OLD.scope OR scope=NEW.scope) BEGIN SELECT RAISE(ABORT,'SCC_SOURCE_RETIRED'); END;
        CREATE TRIGGER IF NOT EXISTS scc_retired_no_delete BEFORE DELETE ON sessions WHEN EXISTS(SELECT 1 FROM scc_retired WHERE scope=OLD.scope) BEGIN SELECT RAISE(ABORT,'SCC_SOURCE_RETIRED'); END;`);
      // Add an optional metadata digest to older two-table databases without
      // rewriting historical event hashes or treating absent text as recovered.
      if(!this.db.prepare('PRAGMA table_info(events)').all().some(c=>c.name==='archive_digest'))
        this.db.exec('ALTER TABLE events ADD COLUMN archive_digest TEXT');
    }
  }
  #generation(scope){
    return this.db?this.db.prepare('SELECT generation FROM session_revocations WHERE scope_hash=?').get(hash('ikant-revocation:'+scope))?.generation??null:this.generations.get(scope)??null;
  }
  #assertSccActive(scope){
    if(this.db?.prepare('SELECT 1 FROM scc_retired WHERE scope=?').get(scope))throw Error('SCC_SOURCE_RETIRED');
  }
  #assertGeneration(scope,generation){
    this.#assertSccActive(scope);
    if(this.#generation(scope)!==generation)throw new Error('SESSION_GENERATION_REVOKED');
  }
  load(principal='local',session='default'){
    assertName(principal,'principal');assertName(session,'session');
    const scope=sessionKey(principal,session);
    this.#assertSccActive(scope);
    if(this.cache.has(scope)){
      if(!this.db)return copy(this.cache.get(scope));
      if(this.generations.get(scope)!==this.#generation(scope)){
        this.cache.delete(scope);this.ephemeralBranches.delete(scope);this.generations.delete(scope);
      }else if(this.ephemeralBranches.has(scope))return copy(this.cache.get(scope));
    }
    if(!this.cache.has(scope)&&this.cache.size>=256)throw new Error('SESSION_CAPACITY_REQUIRES_OPERATOR_RECOVERY');
    let state,generation=null;
    if(this.db){
      this.db.exec('BEGIN');
      try{
        generation=this.#generation(scope);
        const row=this.db.prepare('SELECT seq,digest,state FROM sessions WHERE scope=?').get(scope);
        if(row){if(hash(row.state)!==row.digest)throw new Error('STATE_INTEGRITY_FAILURE');state=JSON.parse(row.state);if(state.seq!==row.seq)throw new Error('STATE_SEQ_CONFLICT');}
        this.audit(principal,session);
      }finally{this.db.exec('ROLLBACK');}
    }
    state??=initialState(principal,session);
    validateState(state,principal,session);
    this.cache.set(scope,state);
    if(this.db)this.generations.set(scope,generation);
    return copy(state);
  }
  audit(principal='local',session='default'){
    if(!this.db)return {kind:'EPHEMERAL',events:0};
    const scope=sessionKey(principal,session);
    const rows=this.db.prepare('SELECT seq,event_type,state_digest,prev_hash,event_hash,archive_digest FROM events WHERE scope=? ORDER BY seq').all(scope);
    let prev='0'.repeat(64),last=-1;
    for(const e of rows){
      const data={scope,seq:e.seq,type:e.event_type,digest:e.state_digest,prev};
      if(e.archive_digest!==null){
        const archived=this.db.prepare('SELECT payload,digest FROM turn_archive WHERE scope=? AND seq=?').get(scope,e.seq);
        if(!archived||archived.digest!==e.archive_digest||hash(archived.payload)!==e.archive_digest)
          throw new Error('TURN_ARCHIVE_TAMPER_DETECTED');
        // The legacy event hash remains unchanged for safe source rollback.
      }else if(this.db.prepare('SELECT 1 FROM turn_archive WHERE scope=? AND seq=?').get(scope,e.seq))
        throw new Error('ORPHAN_TURN_ARCHIVE');
      if(e.prev_hash!==prev||e.event_hash!==hash(canon(data))||!Number.isInteger(e.seq)||e.seq<=last)throw new Error('AUDIT_TAMPER_DETECTED');
      prev=e.event_hash;last=e.seq;
    }
    const current=this.db.prepare('SELECT seq,digest FROM sessions WHERE scope=?').get(scope);
    if(current && (!rows.length || rows.at(-1).state_digest!==current.digest || rows.at(-1).seq!==current.seq))throw new Error('AUDIT_HEAD_MISMATCH');
    if(!current && rows.length)throw new Error('ORPHAN_AUDIT_EVENTS');
    return {kind:'INTEGRITY_CHECKED_METADATA',events:rows.length,head:prev,source_text_in_events:false};
  }
  // Explicit enrollment of a reviewer-signed genesis after durable source-state seeding.
  // Stored in the SAME SQLite file and enforced even by a freshly reopened StateVault.
  enrollWitnessFence(principal,session,{trustedWitnessPublicKeyPem,genesis}={}){
    assertName(principal,'principal');assertName(session,'session');
    if(!this.db||!this.dbPath||this.dbPath===':memory:')
      throw new Error('WRITER_FENCE_REQUIRES_DURABLE_PRIVATE_DB');
    const scope=sessionKey(principal,session);
    if(this.pending.has(scope))throw new Error('WRITER_FENCE_BUSY');
    const prior=this.load(principal,session);
    const checked=verifyFenceGenesis({trustedPublicKeyPem:trustedWitnessPublicKeyPem,
      genesis,scope,initialState:prior});
    this.db.exec('BEGIN IMMEDIATE');
    try{
      if(this.db.prepare('SELECT 1 FROM witness_fences WHERE scope=?').get(scope))
        throw new Error('WRITER_FENCE_ALREADY_ENROLLED');
      this.#assertGeneration(scope,this.generations.get(scope));
      const row=this.db.prepare('SELECT seq,digest FROM sessions WHERE scope=?').get(scope);
      if(!row||row.seq!==prior.seq||row.digest!==hash(canon(prior)))throw new Error('WRITER_FENCE_SOURCE_NOT_DURABLE');
      this.db.prepare('INSERT INTO witness_fences(scope,witness_public_key,policy_id,minimum_revision,last_index,last_checkpoint_sha256,last_state_sha256) VALUES(?,?,?,?,?,?,?)')
        .run(scope,trustedWitnessPublicKeyPem,checked.policyId,checked.minimumRevision,
          0,checked.checkpointSha256,checked.stateSha256);
      this.db.exec('COMMIT');
    }catch(e){this.db.exec('ROLLBACK');throw e;}
    return {schema:'ikant-writer-fence/1',status:'ENROLLED_IN_DURABLE_SCOPE',
      scope,policy_id:checked.policyId,witness_key_sha256:checked.witnessKeySha256,
      last_index:0,external_owner:'NOT_ATTESTED'};
  }
  witnessFenceInfo(principal,session){
    assertName(principal,'principal');assertName(session,'session');
    if(!this.db)return null;
    const row=this.db.prepare('SELECT scope,policy_id,minimum_revision,last_index,last_checkpoint_sha256,last_state_sha256 FROM witness_fences WHERE scope=?')
      .get(sessionKey(principal,session));
    return row?Object.freeze({...row}):null;
  }
  // Durable requests always check the authoritative SQLite head, not an earlier
  // snapshot held by another long-lived adapter process. Never import an
  // unpersisted local branch into a different writer's persisted history.
  refreshDurableSnapshot(principal,session){
    if(!this.db)return;
    const scope=sessionKey(principal,session);
    const state=this.load(principal,session);
    if(this.ephemeralBranches.has(scope))
      throw new Error('EPHEMERAL_STATE_CANNOT_BECOME_DURABLE_START_NEW_SESSION');
    return state;
  }
  commit(principal,session,newState,{durable=false,eventType='TURN',archiveRecord=null,witnessPermit=null,governanceProof=null,expected=null}={}) {
    assertName(principal,'principal');assertName(session,'session');
    validateState(newState,principal,session);
    const scope=sessionKey(principal,session);
    // A signed fenced recovery can load the exact durable predecessor after restart.
    if(this.db&&durable&&!expected&&!this.cache.has(scope)&&!(eventType==='GOVERNED_TURN'&&witnessPermit&&governanceProof&&this.witnessFenceInfo(principal,session)))throw new Error('CONCURRENT_WRITER');
    const prior=expected?.state??(this.cache.has(scope)?copy(this.cache.get(scope)):this.load(principal,session));
    const generation=expected?expected.generation:(this.db?this.generations.get(scope):this.#generation(scope));
    this.#assertGeneration(scope,generation);
    if(durable && this.ephemeralBranches.has(scope))
      throw new Error('EPHEMERAL_STATE_CANNOT_BECOME_DURABLE_START_NEW_SESSION');
    if(newState.seq<=prior.seq)throw new Error('NON_MONOTONIC_STATE');
    const fence=this.db?this.db.prepare('SELECT * FROM witness_fences WHERE scope=?').get(scope):null;
    let witnessCheck=null;
    if(fence){
      if(!durable||eventType!=='GOVERNED_TURN'||!witnessPermit||!governanceProof)
        throw new Error('WRITER_FENCE_PERMIT_REQUIRED');
      witnessCheck=verifyFenceCommit({fence,permit:witnessPermit,proof:governanceProof,
        prior,next:newState});
    }
    if(!this.db || !durable){if(this.db && !durable)this.ephemeralBranches.add(scope);this.cache.set(scope,copy(newState));return {durable:false,status:'EPHEMERAL_ONLY',seq:newState.seq};}
    // A committed selective forget or new source-family tombstone fences
    // cached and pending branches in other processes. Reuse the existing
    // scope fence; do not rewrite historical archives or imply physical erasure.
    const newFamilyRevocation=(newState.revokedSourceFingerprints??[]).some(x=>!(prior.revokedSourceFingerprints??[]).includes(x));
    const nextGeneration=eventType==='FORGET'||newFamilyRevocation?randomUUID():generation;
    const stateText=canon(newState),digest=hash(stateText);
    let archivePayload=null,archiveDigest=null;
    if(archiveRecord!==null){
      if(eventType!=='TURN'||!archiveRecord||typeof archiveRecord.text!=='string'||typeof archiveRecord.answer!=='string'||
        archiveRecord.receipt?.scope!==scope||archiveRecord.receipt.seq!==newState.seq||
        hash(archiveRecord.text.normalize('NFKC').trim().replace(/\s+/g,' '))!==archiveRecord.receipt.request_sha256||
        hash(archiveRecord.answer)!==archiveRecord.receipt.answer_sha256)
        throw new Error('TURN_ARCHIVE_RECEIPT_MISMATCH');
      archivePayload=canon({schema:'ikant-edu-turn-archive/1',scope,seq:newState.seq,text:archiveRecord.text,
        answer:archiveRecord.answer,receipt:archiveRecord.receipt});
      archiveDigest=hash(archivePayload);
      if(archivePayload.length>30000)throw new Error('TURN_ARCHIVE_TOO_LARGE');
    }
    const snapshot=this.db.prepare('SELECT seq,digest FROM sessions WHERE scope=?').get(scope);
    // Refuse to persist a prior opt-out/ephemeral turn or claim by a later opt-in turn.
    if(prior.seq>(snapshot?.seq??0))throw new Error('EPHEMERAL_STATE_CANNOT_BECOME_DURABLE_START_NEW_SESSION');
    // A prior ephemeral chain is not a durable chain. A new durable event begins at the current snapshot version.
    this.db.exec('BEGIN IMMEDIATE');
    try {
      this.#assertGeneration(scope,generation);
      const dbRow=this.db.prepare('SELECT seq,digest FROM sessions WHERE scope=?').get(scope);
      if((dbRow?.seq??null)!==(snapshot?.seq??null)|| (dbRow?.digest??null)!==(snapshot?.digest??null)||
        (dbRow?dbRow.seq!==prior.seq||dbRow.digest!==hash(canon(prior)):prior.seq!==0))throw new Error('CONCURRENT_WRITER');
      const currentFence=this.db.prepare('SELECT * FROM witness_fences WHERE scope=?').get(scope);
      if(canon(currentFence??null)!==canon(fence??null))throw new Error('WRITER_FENCE_CONCURRENT_OR_ROLLBACK');
      const last=this.db.prepare('SELECT event_hash FROM events WHERE scope=? ORDER BY seq DESC LIMIT 1').get(scope);
      const prev=last?.event_hash??'0'.repeat(64);
      const event={scope,seq:newState.seq,type:eventType,digest,prev};
      // Archive digest is checked independently so an older reader can replay
      // the metadata chain when a code rollback is explicitly authorized.
      this.db.prepare('INSERT INTO sessions(scope,seq,digest,state) VALUES(?,?,?,?) ON CONFLICT(scope) DO UPDATE SET seq=excluded.seq,digest=excluded.digest,state=excluded.state').run(scope,newState.seq,digest,stateText);
      this.db.prepare('INSERT INTO events(scope,seq,event_type,state_digest,prev_hash,event_hash,archive_digest) VALUES(?,?,?,?,?,?,?)').run(scope,newState.seq,eventType,digest,prev,hash(canon(event)),archiveDigest);
      if(fence){
        const update=this.db.prepare('UPDATE witness_fences SET last_index=?,last_checkpoint_sha256=?,last_state_sha256=?,minimum_revision=? WHERE scope=? AND last_index=?')
          .run(witnessCheck.event.index,witnessCheck.newCheckpointSha256,
            witnessCheck.event.after_state_sha256,
            Math.max(fence.minimum_revision,witnessCheck.event.policy_revision),
            scope,fence.last_index);
        if(update.changes!==1)throw new Error('WRITER_FENCE_CONCURRENT_OR_ROLLBACK');
      }
      if(archivePayload!==null)this.db.prepare('INSERT INTO turn_archive(scope,seq,payload,digest) VALUES(?,?,?,?)').run(scope,newState.seq,archivePayload,archiveDigest);
      if(nextGeneration!==generation)this.db.prepare('INSERT INTO session_revocations(scope_hash,generation) VALUES(?,?) ON CONFLICT(scope_hash) DO UPDATE SET generation=excluded.generation').run(hash('ikant-revocation:'+scope),nextGeneration);
      this.db.exec('COMMIT');
    }catch(err){try{this.db.exec('ROLLBACK');}catch{}throw err;}
    const roundtrip=this.db.prepare('SELECT seq,digest,state FROM sessions WHERE scope=?').get(scope);
    if(roundtrip.digest!==digest||roundtrip.state!==stateText||roundtrip.seq!==newState.seq)throw new Error('DURABLE_READBACK_FAILED');
    this.audit(principal,session);
    this.cache.set(scope,copy(newState));
    this.generations.set(scope,nextGeneration);
    return {durable:true,status:'SQLITE_READBACK',seq:newState.seq,digest,audit:'HASH_CHAIN_METADATA_ONLY'};
  }
  async transact(principal,session,operation,{durable=false,eventType='TURN'}={}){
    assertName(principal,'principal');assertName(session,'session');
    const key=sessionKey(principal,session), prior=this.pending.get(key)??Promise.resolve();
    const generation=this.#generation(key);
    let release;const tail=new Promise(resolve=>{release=resolve;});
    this.pending.set(key,tail);
    await prior;
    try{
      this.#assertGeneration(key,generation);
      const state=(durable?this.refreshDurableSnapshot(principal,session):null)??this.load(principal,session);
      this.#assertGeneration(key,generation);
      const expected={state:copy(state),generation};
      const outcome=await operation(state);
      this.#assertGeneration(key,generation);
      if(!outcome || !outcome.state)throw new Error('OPERATION_MISSING_STATE');
      if(outcome.noWrite===true){validateState(outcome.state,principal,session);return {...outcome,persistence:{durable:false,status:'READ_ONLY_RECONCILIATION_NO_WRITE',seq:state.seq}};}
      const persisted=this.commit(principal,session,outcome.state,{durable,eventType,archiveRecord:durable?outcome.archive??null:null,witnessPermit:outcome.witnessPermit??null,governanceProof:outcome.governanceProof??null,expected});
      return {...outcome,persistence:persisted};
    }finally{release();if(this.pending.get(key)===tail){this.pending.delete(key);if(!this.db)this.generations.delete(key);}}
  }
  // Read-only request reconciliation. A missing ledger entry is never proof
  // of non-application: the process, database, or retained history may be gone.
  // This is a local state witness, not a delivery receipt or replay permission.
  reconcileTurn(principal,session,{requestId,fingerprint,persist=false}={}){
    assertName(principal,'principal');assertName(session,'session');assertName(requestId,'requestId');
    if(typeof fingerprint!=='string'||! /^[a-f0-9]{64}$/.test(fingerprint)||typeof persist!=='boolean')
      throw new Error('RECONCILIATION_ARGUMENT_INVALID');
    const scope=sessionKey(principal,session);
    const unknown=reason=>Object.freeze({status:'INDETERMINATE',reason,turn:null,state_seq:null,
      evidence:'NO_COMMIT_WITNESS',delivery:'NOT_ATTESTED',automatic_retry:false});
    const inspect=(state,evidence)=>{
      validateState(state,principal,session);
      const prior=(state.requestKeys??[]).find(row=>row.id===requestId);
      if(!prior)return unknown('REQUEST_NOT_PROVEN');
      if(prior.fingerprint!==fingerprint)return unknown('REQUEST_ID_CONFLICT');
      return Object.freeze({status:'APPLIED',reason:'MATCHED_VALIDATED_REQUEST_LEDGER',
        turn:prior.turn,state_seq:state.seq,evidence,delivery:'NOT_ATTESTED',automatic_retry:false});
    };
    if(this.pending.has(scope))return unknown('REQUEST_SCOPE_BUSY');
    if(!persist){
      // A caller who did not opt into persistence must never inspect a durable cache.
      if(this.db&&!this.ephemeralBranches.has(scope))return unknown('EPHEMERAL_WITNESS_UNAVAILABLE');
      if(!this.cache.has(scope))return unknown('EPHEMERAL_WITNESS_UNAVAILABLE');
      try{if(this.db&&this.generations.get(scope)!==this.#generation(scope))return unknown('SESSION_GENERATION_REVOKED');return inspect(copy(this.cache.get(scope)),'PROCESS_LOCAL_STATE');}
      catch{return unknown('STATE_READBACK_UNVERIFIED');}
    }
    if(!this.db||this.ephemeralBranches.has(scope))return unknown('DURABLE_WITNESS_UNAVAILABLE');
    // Read a consistent SQLite snapshot, never the potentially stale process cache.
    // No INSERT/UPDATE, schema migration, provider invocation, or state transition.
    let reading=false;
    try{
      this.db.exec('BEGIN');reading=true;
      const row=this.db.prepare('SELECT seq,digest,state FROM sessions WHERE scope=?').get(scope);
      this.audit(principal,session);
      if(!row)return unknown('DURABLE_WITNESS_UNAVAILABLE');
      if(hash(row.state)!==row.digest)throw new Error('STATE_INTEGRITY_FAILURE');
      const state=JSON.parse(row.state);
      if(state.seq!==row.seq)throw new Error('STATE_SEQ_CONFLICT');
      return inspect(state,this.dbPath===':memory:'?'SQLITE_PROCESS_LOCAL_READBACK':'SQLITE_VERIFIED_READBACK');
    }catch{return unknown('STATE_READBACK_UNVERIFIED');}
    finally{if(reading)this.db.exec('ROLLBACK');}
  }
  // Read only, explicitly approved by the authenticated transport/operator.
  // Do not invent past messages from a bounded state snapshot.
  exportBacklog(principal,session,{approved=false}={}){
    if(approved!==true)throw new Error('EXPORT_EXPLICIT_APPROVAL_REQUIRED');
    assertName(principal,'principal');assertName(session,'session');
    const scope=sessionKey(principal,session);
    if(!this.db)return {schema:'ikant-edu-backlog-export/1',scope,complete:false,recorded:false,
      gaps:[{reason:'EPHEMERAL_HISTORY_NOT_RECORDED'}],events:[],state:null,receipt:'NOT_DURABLE'};
    this.db.exec('BEGIN');
    try{
      const proof=this.audit(principal,session);
      const rows=this.db.prepare('SELECT seq,event_type,state_digest,event_hash,archive_digest FROM events WHERE scope=? ORDER BY seq').all(scope);
      const events=[],gaps=[];
      for(const e of rows){
        const a=e.archive_digest===null?null:this.db.prepare('SELECT payload FROM turn_archive WHERE scope=? AND seq=?').get(scope,e.seq);
        const record=a?JSON.parse(a.payload):null;
        if(e.event_type==='TURN'&&!record)gaps.push({seq:e.seq,reason:'HISTORICAL_OR_NON_ARCHIVED_TURN_CONTENT_UNAVAILABLE'});
        events.push({seq:e.seq,type:e.event_type,state_digest:e.state_digest,event_hash:e.event_hash,
          archive_digest:e.archive_digest,record});
      }
      const row=this.db.prepare('SELECT seq,digest,state FROM sessions WHERE scope=?').get(scope);
      let state=initialState(principal,session);
      if(row){
        if(hash(row.state)!==row.digest)throw new Error('STATE_INTEGRITY_FAILURE');
        state=JSON.parse(row.state);
        if(state.seq!==row.seq)throw new Error('STATE_SEQ_CONFLICT');
        validateState(state,principal,session);
      }
      return {schema:'ikant-edu-backlog-export/1',scope,complete:gaps.length===0,recorded:true,
        events,state,gaps,proof,retention:'ALL_RECORDED_DURABLE_EVENTS_ONLY',
        secure_backup_erasure:'NOT_ATTESTED',native_chat_delivery:'NOT_ATTESTED'};
    }finally{this.db.exec('ROLLBACK');}
  }
  // SCC: same-host trusted private SQLite files only. No distributed lease,
  // no offline activation, no automatic authorization or cross-version migration.
  #continuityRead(principal,session){
    const scope=sessionKey(principal,session);
    this.#assertSccActive(scope);
    if(this.pending.has(scope)||this.ephemeralBranches.has(scope))throw Error('SCC_SOURCE_BUSY_OR_EPHEMERAL');
    const size=this.db.prepare('SELECT length(CAST(state AS BLOB)) bytes FROM sessions WHERE scope=?').get(scope);
    if(!size||size.bytes>1024*1024)throw Error(size?'SCC_SNAPSHOT_BUDGET':'SCC_SOURCE_NOT_RECORDED');
    const row=this.db.prepare('SELECT * FROM sessions WHERE scope=?').get(scope);
    if(!row||hash(row.state)!==row.digest)throw Error('SCC_SOURCE_NOT_RECORDED');
    const state=JSON.parse(row.state);validateState(state,principal,session);
    if(state.seq!==row.seq)throw Error('SCC_SOURCE_SEQ');
    const budget=this.db.prepare('SELECT count(*) n,coalesce(sum(length(CAST(payload AS BLOB))),0) bytes FROM turn_archive WHERE scope=?').get(scope);
    if(budget.n>4096||budget.bytes>6*1024*1024||this.db.prepare('SELECT count(*) n FROM events WHERE scope=?').get(scope).n>8192)throw Error('SCC_SNAPSHOT_BUDGET');
    const audit=this.audit(principal,session);
    const events=this.db.prepare('SELECT * FROM events WHERE scope=? ORDER BY seq').all(scope).map(x=>({...x}));
    const archives=this.db.prepare('SELECT * FROM turn_archive WHERE scope=? ORDER BY seq').all(scope).map(x=>({...x}));
    const bySeq=new Map(archives.map(a=>[a.seq,a]));
    const gaps=[];let matched=0;
    for(const e of events){
      const a=bySeq.get(e.seq);
      if(e.archive_digest===null){if(a)throw Error('SCC_ORPHAN_ARCHIVE');if(e.event_type==='TURN')gaps.push(e.seq);continue;}
      if(!a||e.event_type!=='TURN'||a.digest!==e.archive_digest||hash(a.payload)!==a.digest)throw Error('SCC_ARCHIVE_INTEGRITY');
      const r=JSON.parse(a.payload);
      if(r.schema!=='ikant-edu-turn-archive/1'||r.scope!==scope||r.seq!==e.seq||r.receipt?.scope!==scope||r.receipt?.seq!==e.seq||hash(r.text.normalize('NFKC').trim().replace(/\s+/g,' '))!==r.receipt.request_sha256||hash(r.answer)!==r.receipt.answer_sha256)throw Error('SCC_ARCHIVE_RECEIPT');
      matched++;
    }
    if(matched!==archives.length)throw Error('SCC_ORPHAN_ARCHIVE');
    const fence=this.db.prepare('SELECT * FROM witness_fences WHERE scope=?').get(scope)??null;
    if(fence&&fence.last_state_sha256!==governanceHash(state))throw Error('SCC_FENCE_STATE_DRIFT');
    return {scope,row:{...row},events,archives,audit,gaps,generation:this.#generation(scope),fence:fence?{...fence}:null};
  }
  captureContinuity(principal,session){
    assertName(principal,'principal');assertName(session,'session');
    if(!this.db||this.dbPath===':memory:')throw Error('SCC_DURABLE_ONLY');
    this.#continuityPrivateFile(this.dbPath);
    this.db.exec('BEGIN');try{return this.#continuityRead(principal,session);}finally{this.db.exec('ROLLBACK');}
  }
  #continuityPrivateFile(path){
    const st=lstatSync(path),parent=lstatSync(dirname(path));
    if(!st.isFile()||st.isSymbolicLink()||st.nlink!==1||(st.mode&0o077)||!parent.isDirectory()||parent.isSymbolicLink()||(parent.mode&0o077)||typeof process.getuid!=='function'||st.uid!==process.getuid()||parent.uid!==process.getuid()||realpathSync(path)!==path)throw Error('SCC_PRIVATE_LOCAL_FILE_REQUIRED');
    if(path===this.dbPath&&(st.dev!==this.#sccFileIdentity?.dev||st.ino!==this.#sccFileIdentity?.ino))throw Error('SCC_SOURCE_REPLACED');
    return st;
  }
  // Read only: exact matching markers on both trusted databases distinguish
  // committed moves from uncertainty. No permission to repeat a turn.
  continuityMoveStatus(principal,session,{destination,transferId,snapshotSha256}={}){
    assertName(principal,'principal');assertName(session,'session');
    if(!this.db||!this.dbPath||this.dbPath===':memory:')throw Error('SCC_LOCAL_FILES_ONLY');
    this.#continuityPrivateFile(this.dbPath);this.#continuityPrivateFile(destination);
    const scope=sessionKey(principal,session),origin=this.db.prepare('SELECT * FROM scc_retired WHERE scope=?').get(scope);
    const target=new DatabaseSync(destination,{readOnly:true});
    try{
      const arrival=target.prepare('SELECT * FROM scc_arrivals WHERE scope=?').get(scope);
      if(!origin&&!arrival)return {status:'NOT_OBSERVED',new_turn:false,authority:'NONE'};
      if(!origin||!arrival||canon(origin)!==canon(arrival)||origin.transfer_id!==transferId||origin.snapshot_sha256!==snapshotSha256)throw Error('SCC_MOVE_STATUS_CONFLICT');
      return {status:'LOCAL_MOVE_COMMITTED',transfer_id:origin.transfer_id,snapshot_sha256:origin.snapshot_sha256,new_turn:false,authority:'NONE',global_exclusivity:'NOT_ATTESTED'};
    }finally{target.close();}
  }
  moveContinuity(principal,session,{snapshot,destination,transferId,destinationIdentity,allowHistoricalGaps=false}={}){
    assertName(principal,'principal');assertName(session,'session');
    const scope=sessionKey(principal,session);
    if(!this.db||this.dbPath===':memory:'||typeof destination!=='string'||typeof transferId!=='string'||!/^[a-f0-9-]{36}$/.test(transferId))throw Error('SCC_LOCAL_FILES_ONLY');
    this.#assertSccActive(scope);
    // Trusted local operator chooses existing private DB; no arbitrary model path.
    const a=this.#continuityPrivateFile(this.dbPath),b=this.#continuityPrivateFile(destination);
    if(!destinationIdentity||destinationIdentity.dev!==b.dev||destinationIdentity.ino!==b.ino)throw Error('SCC_DESTINATION_REPLACED');
    if(!a.isFile()||!b.isFile()||a.isSymbolicLink()||b.isSymbolicLink()||a.dev!==b.dev||a.ino===b.ino||(a.mode&0o077)||(b.mode&0o077)||(typeof process.getuid==='function'&&(a.uid!==process.getuid()||b.uid!==process.getuid())))throw Error('SCC_PRIVATE_DISTINCT_LOCAL_FILES_REQUIRED');
    if(realpathSync(this.dbPath)===realpathSync(destination))throw Error('SCC_SAME_DATABASE');
    this.db.prepare('ATTACH DATABASE ? AS scc_dest').run(destination);
    try{
      // Multi-file atomic commit requires disk-backed rollback journals (no WAL).
      for(const schema of ['main','scc_dest']){
        if(this.db.prepare(`PRAGMA ${schema}.journal_mode`).get().journal_mode!=='delete')throw Error('SCC_ROLLBACK_JOURNAL_REQUIRED');
        this.db.exec(`PRAGMA ${schema}.synchronous=FULL`);
        if(this.db.prepare(`PRAGMA ${schema}.synchronous`).get().synchronous!==2)throw Error('SCC_SYNC_REQUIRED');
      }
      this.db.exec('BEGIN IMMEDIATE');
      try{
        // Deny arbitrary destination schema, triggers and views, even in a
        // private file. The approved destination must be a native store.
        const schemaRows=name=>this.db.prepare(`SELECT type,name,tbl_name,sql FROM ${name}.sqlite_master WHERE name NOT LIKE 'sqlite_%' ORDER BY name`).all();
        const reference=new StateVault({dbPath:':memory:'});
        let expectedSchema;try{expectedSchema=reference.db.prepare("SELECT type,name,tbl_name,sql FROM sqlite_master WHERE name NOT LIKE 'sqlite_%' ORDER BY name").all();}finally{reference.close();}
        if(canon(schemaRows('main'))!==canon(expectedSchema)||canon(schemaRows('scc_dest'))!==canon(expectedSchema))throw Error('SCC_DESTINATION_SCHEMA');
        this.#continuityPrivateFile(this.dbPath);
        const current=this.#continuityPrivateFile(destination);
        if(current.dev!==b.dev||current.ino!==b.ino)throw Error('SCC_DESTINATION_REPLACED');
        const live=this.#continuityRead(principal,session);
        if(canon(live)!==canon(snapshot))throw Error('SCC_FRESHNESS_UNPROVEN');
        if(live.gaps.length&&allowHistoricalGaps!==true)throw Error('SCC_HISTORY_GAP_APPROVAL_REQUIRED');
        const scopeHash=hash('ikant-revocation:'+scope);
        for(const table of ['sessions','events','turn_archive','witness_fences','scc_retired','scc_arrivals'])if(this.db.prepare(`SELECT 1 FROM scc_dest.${table} WHERE scope=?`).get(scope))throw Error('SCC_DESTINATION_NOT_EMPTY');
        if(this.db.prepare('SELECT 1 FROM scc_dest.session_revocations WHERE scope_hash=?').get(scopeHash))throw Error('SCC_DESTINATION_NOT_EMPTY');
        for(const table of ['sessions','events','turn_archive','witness_fences']){
          this.db.prepare(`INSERT INTO scc_dest.${table} SELECT * FROM main.${table} WHERE scope=?`).run(scope);
          const src=this.db.prepare(`SELECT * FROM main.${table} WHERE scope=? ORDER BY ${['events','turn_archive'].includes(table)?'seq':'scope'}`).all(scope);
          const dst=this.db.prepare(`SELECT * FROM scc_dest.${table} WHERE scope=? ORDER BY ${['events','turn_archive'].includes(table)?'seq':'scope'}`).all(scope);
          if(canon(src)!==canon(dst))throw Error('SCC_RESTORE_READBACK');
        }
        if(live.generation!==null)this.db.prepare('INSERT INTO scc_dest.session_revocations(scope_hash,generation) VALUES(?,?)').run(scopeHash,live.generation);
        const gen=this.db.prepare('SELECT generation FROM scc_dest.session_revocations WHERE scope_hash=?').get(scopeHash)?.generation??null;
        if(gen!==live.generation)throw Error('SCC_RESTORE_REVOCATION');
        const id=transferId,digest=hash(canon(live));
        this.db.prepare('INSERT INTO scc_retired(scope,transfer_id,snapshot_sha256) VALUES(?,?,?)').run(scope,id,digest);
        this.db.prepare('INSERT INTO scc_dest.scc_arrivals(scope,transfer_id,snapshot_sha256) VALUES(?,?,?)').run(scope,id,digest);
        this.db.exec('COMMIT');
        this.cache.delete(scope);this.ephemeralBranches.delete(scope);this.generations.delete(scope);
        return {status:'LOCAL_MOVE_COMMITTED',scope,transfer_id:id,snapshot_sha256:digest,seq:live.row.seq,gaps:live.gaps.length,new_turn:false,answer:null,authority:'NO_GRANTS',global_exclusivity:'NOT_ATTESTED'};
      }catch(e){try{this.db.exec('ROLLBACK');}catch{}throw e;}
    }finally{this.db.exec('DETACH DATABASE scc_dest');}
  }
  deleteSession(principal,session,{approved=false}={}){
    if(approved!==true)throw new Error('SESSION_DELETE_REQUIRES_APPROVAL');
    assertName(principal,'principal');assertName(session,'session');
    const scope=sessionKey(principal,session);
    const generation=randomUUID();
    if(this.db){
      this.db.exec('BEGIN IMMEDIATE');
      try{
        this.#assertSccActive(scope);
        if(this.witnessFenceInfo(principal,session))throw new Error('WRITER_FENCE_DELETION_FORBIDDEN');
        this.db.prepare('INSERT INTO session_revocations(scope_hash,generation) VALUES(?,?) ON CONFLICT(scope_hash) DO UPDATE SET generation=excluded.generation').run(hash('ikant-revocation:'+scope),generation);
        this.db.prepare('DELETE FROM sessions WHERE scope=?').run(scope);
        this.db.prepare('DELETE FROM events WHERE scope=?').run(scope);
        this.db.exec('COMMIT');
      }catch(e){this.db.exec('ROLLBACK');throw e;}
      try{this.db.exec('PRAGMA wal_checkpoint(TRUNCATE)');}catch{}
      this.generations.delete(scope);
    }else if(this.pending.has(scope))this.generations.set(scope,generation);
    this.cache.delete(scope);
    this.ephemeralBranches.delete(scope);
    return {status:'LOGICAL_DELETE_CONFIRMED',secure_backup_erasure:'NOT_ATTESTED'};
  }
  close(){this.db?.close();}
}
