import { createHash } from 'node:crypto';
import { mkdirSync, openSync, closeSync, chmodSync, lstatSync, constants } from 'node:fs';
import { dirname } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { initialState, validateState } from './core.mjs';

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


// A single transactional state writer; two SQLite tables, no private text in audit events.
// Raw snapshots may remain in filesystem backups or journaling even after deletion; never claim secure erasure.
export class StateVault {
  constructor({dbPath=null}={}) {
    this.dbPath=dbPath;
    this.cache=new Map();
    this.pending=new Map();
    this.db=null;
    if(dbPath){
      if(dbPath!==':memory:'){mkdirSync(dirname(dbPath),{recursive:true,mode:0o700});guardPrivateSQLite(dbPath);}
      this.db=new DatabaseSync(dbPath);
      this.db.exec(`PRAGMA foreign_keys=ON; PRAGMA secure_delete=ON; PRAGMA busy_timeout=1000;
        CREATE TABLE IF NOT EXISTS sessions(scope TEXT PRIMARY KEY, seq INTEGER NOT NULL, digest TEXT NOT NULL, state TEXT NOT NULL);
        CREATE TABLE IF NOT EXISTS events(scope TEXT NOT NULL, seq INTEGER NOT NULL, event_type TEXT NOT NULL, state_digest TEXT NOT NULL, prev_hash TEXT NOT NULL, event_hash TEXT NOT NULL, PRIMARY KEY(scope,seq));`);
    }
  }
  load(principal='local',session='default'){
    assertName(principal,'principal');assertName(session,'session');
    const scope=sessionKey(principal,session);
    if(this.cache.has(scope))return copy(this.cache.get(scope));
    if(this.cache.size>=256)throw new Error('SESSION_CAPACITY_REQUIRES_OPERATOR_RECOVERY');
    let state;
    if(this.db){const row=this.db.prepare('SELECT seq,digest,state FROM sessions WHERE scope=?').get(scope);
      if(row){if(hash(row.state)!==row.digest)throw new Error('STATE_INTEGRITY_FAILURE');state=JSON.parse(row.state);if(state.seq!==row.seq)throw new Error('STATE_SEQ_CONFLICT');
        this.audit(principal,session); // reject journal tampering before returning a durable state
      }
    }
    state??=initialState(principal,session);
    validateState(state,principal,session);
    this.cache.set(scope,state);
    return copy(state);
  }
  audit(principal='local',session='default'){
    if(!this.db)return {kind:'EPHEMERAL',events:0};
    const scope=sessionKey(principal,session);
    const rows=this.db.prepare('SELECT seq,event_type,state_digest,prev_hash,event_hash FROM events WHERE scope=? ORDER BY seq').all(scope);
    let prev='0'.repeat(64),last=-1;
    for(const e of rows){
      const data={scope,seq:e.seq,type:e.event_type,digest:e.state_digest,prev};
      if(e.prev_hash!==prev||e.event_hash!==hash(canon(data))||!Number.isInteger(e.seq)||e.seq<=last)throw new Error('AUDIT_TAMPER_DETECTED');
      prev=e.event_hash;last=e.seq;
    }
    const current=this.db.prepare('SELECT seq,digest FROM sessions WHERE scope=?').get(scope);
    if(current && (!rows.length || rows.at(-1).state_digest!==current.digest || rows.at(-1).seq!==current.seq))throw new Error('AUDIT_HEAD_MISMATCH');
    if(!current && rows.length)throw new Error('ORPHAN_AUDIT_EVENTS');
    return {kind:'INTEGRITY_CHECKED_METADATA',events:rows.length,head:prev,source_text_in_events:false};
  }
  commit(principal,session,newState,{durable=false,eventType='TURN'}={}) {
    assertName(principal,'principal');assertName(session,'session');
    validateState(newState,principal,session);
    const scope=sessionKey(principal,session),prior=this.load(principal,session);
    if(newState.seq<=prior.seq)throw new Error('NON_MONOTONIC_STATE');
    if(!this.db || !durable){this.cache.set(scope,copy(newState));return {durable:false,status:'EPHEMERAL_ONLY',seq:newState.seq};}
    const stateText=canon(newState),digest=hash(stateText);
    const snapshot=this.db.prepare('SELECT seq FROM sessions WHERE scope=?').get(scope);
    // Refuse to persist a prior opt-out/ephemeral turn or claim by a later opt-in turn.
    if(prior.seq>(snapshot?.seq??0))throw new Error('EPHEMERAL_STATE_CANNOT_BECOME_DURABLE_START_NEW_SESSION');
    // A prior ephemeral chain is not a durable chain. A new durable event begins at the current snapshot version.
    this.db.exec('BEGIN IMMEDIATE');
    try {
      const dbRow=this.db.prepare('SELECT seq FROM sessions WHERE scope=?').get(scope);
      if((dbRow?.seq??null)!==(snapshot?.seq??null) || (dbRow && dbRow.seq>prior.seq) || (dbRow && newState.seq<=dbRow.seq))throw new Error('CONCURRENT_WRITER');
      const last=this.db.prepare('SELECT event_hash FROM events WHERE scope=? ORDER BY seq DESC LIMIT 1').get(scope);
      const prev=last?.event_hash??'0'.repeat(64);
      const event={scope,seq:newState.seq,type:eventType,digest,prev};
      this.db.prepare('INSERT INTO events(scope,seq,event_type,state_digest,prev_hash,event_hash) VALUES(?,?,?,?,?,?)').run(scope,newState.seq,eventType,digest,prev,hash(canon(event)));
      this.db.prepare('INSERT INTO sessions(scope,seq,digest,state) VALUES(?,?,?,?) ON CONFLICT(scope) DO UPDATE SET seq=excluded.seq,digest=excluded.digest,state=excluded.state').run(scope,newState.seq,digest,stateText);
      this.db.exec('COMMIT');
    }catch(err){try{this.db.exec('ROLLBACK');}catch{}throw err;}
    const roundtrip=this.db.prepare('SELECT seq,digest,state FROM sessions WHERE scope=?').get(scope);
    if(roundtrip.digest!==digest||roundtrip.state!==stateText||roundtrip.seq!==newState.seq)throw new Error('DURABLE_READBACK_FAILED');
    this.audit(principal,session);
    this.cache.set(scope,copy(newState));
    return {durable:true,status:'SQLITE_READBACK',seq:newState.seq,digest,audit:'HASH_CHAIN_METADATA_ONLY'};
  }
  async transact(principal,session,operation,{durable=false,eventType='TURN'}={}){
    assertName(principal,'principal');assertName(session,'session');
    const key=sessionKey(principal,session), prior=this.pending.get(key)??Promise.resolve();
    let release;const tail=new Promise(resolve=>{release=resolve;});
    this.pending.set(key,tail);
    await prior;
    try{
      const state=this.load(principal,session);
      const outcome=await operation(state);
      if(!outcome || !outcome.state)throw new Error('OPERATION_MISSING_STATE');
      if(outcome.noWrite===true){validateState(outcome.state,principal,session);return {...outcome,persistence:{durable:false,status:'READ_ONLY_RECONCILIATION_NO_WRITE',seq:state.seq}};}
      const persisted=this.commit(principal,session,outcome.state,{durable,eventType});
      return {...outcome,persistence:persisted};
    }finally{release();if(this.pending.get(key)===tail)this.pending.delete(key);}
  }
  deleteSession(principal,session,{approved=false}={}){
    if(approved!==true)throw new Error('SESSION_DELETE_REQUIRES_APPROVAL');
    const scope=sessionKey(principal,session);
    this.cache.delete(scope);
    if(this.db){this.db.exec('BEGIN IMMEDIATE');try{this.db.prepare('DELETE FROM sessions WHERE scope=?').run(scope);this.db.prepare('DELETE FROM events WHERE scope=?').run(scope);this.db.exec('COMMIT');}catch(e){this.db.exec('ROLLBACK');throw e;}
      try{this.db.exec('PRAGMA wal_checkpoint(TRUNCATE)');}catch{} }
    return {status:'LOGICAL_DELETE_CONFIRMED',secure_backup_erasure:'NOT_ATTESTED'};
  }
  close(){this.db?.close();}
}
