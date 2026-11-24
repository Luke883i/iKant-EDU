import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,rmSync,statSync} from 'node:fs';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {spawn} from 'node:child_process';
import {createSessionChatRuntime} from '../src/session-chat.mjs';
import {StateVault} from '../src/store.mjs';
const cwd=new URL('../',import.meta.url);
const invoke=async(line,env)=>{
 const child=spawn(process.execPath,['src/session-chat.mjs'],{cwd,env:{...process.env,...env},stdio:['pipe','pipe','pipe']});
 let stdout='',stderr='';child.stdout.on('data',b=>stdout+=b);child.stderr.on('data',b=>stderr+=b);
 child.stdin.end(JSON.stringify(line)+'\n');
 const exit=await new Promise((r,j)=>{child.on('error',j);child.on('close',r)});
 return {exit,stderr,rows:stdout.trim().split('\n').filter(Boolean).map(JSON.parse)};
};
test('PR3 CONTINUITY negative: no durable write without operator and per-turn opt-in',async()=>{
 const rt=createSessionChatRuntime();
 try{
  await assert.rejects(rt.turn({text:'Privacy first',requestId:'private-1',persist:true}),/OPERATOR_AND_USER/);
  const a=await rt.turn({text:'Prima domanda',requestId:'private-2'});
  assert.equal(a.persistence.status,'EPHEMERAL_ONLY');
  assert.equal(a.source_git_head,'NOT_ATTESTED');
  assert.equal(rt.vault.load('session-chat-local','default').turns,1);
 }finally{rt.close()}
});
test('PR3 CONTINUITY: two separate Node processes with explicit private SQLite and two opt-ins',{timeout:30000},async()=>{
 const dir=mkdtempSync(join(tmpdir(),'ikant-pr3-durable-'));
 const path=join(dir,'session.sqlite');
 const env={IKANT_SESSION_ALLOW_DURABLE:'1',IKANT_SESSION_DB_PATH:path};
 try{
  const a=await invoke({text:'Primo turno',requestId:'durable-a',persist:true},env);
  assert.equal(a.exit,0,a.stderr);
  assert.equal(a.rows[0].status,'PASS_SCOPED');
  assert.equal(a.rows[0].persistence.status,'SQLITE_READBACK');
  assert.equal(a.rows[0].receipt.turn,1);
  const b=await invoke({text:'Secondo turno',requestId:'durable-b',persist:true},env);
  assert.equal(b.rows[0].status,'PASS_SCOPED');
  assert.equal(b.rows[0].receipt.turn,2);
  const same=await invoke({text:'Secondo turno',requestId:'durable-b',persist:true},env);
  assert.equal(same.rows[0].status,'ALREADY_APPLIED');
  assert.equal(same.rows[0].answer,null);
  const noOpt=await invoke({text:'Terzo',requestId:'durable-c'},env);
  assert.equal(noOpt.rows[0].status,'REFUTED');
  assert.equal(noOpt.rows[0].error_code,'LOCAL_DURABLE_SESSION_REQUIRES_EXPLICIT_OPT_IN');
  const changed=await invoke({text:'different',requestId:'durable-b',persist:true},env);
  assert.equal(changed.rows[0].status,'REFUTED');
  assert.equal(changed.rows[0].error_code,'LOCAL_REQUEST_ID_REUSED_WITH_DIFFERENT_INPUT');
  const st=statSync(path);assert.equal(st.mode&0o077,0);
  const vault=new StateVault({dbPath:path});
  try{assert.equal(vault.load('session-chat-local','default').turns,2);assert.equal(vault.audit('session-chat-local','default').events,2)}
  finally{vault.close()}
 }finally{rmSync(dir,{recursive:true,force:true})}
});
test('PR3 CONTINUITY negative: invalid operator environment never silently grants durable state',{timeout:15000},async()=>{
 const result=await invoke({text:'private',requestId:'no-grant',persist:true},{IKANT_SESSION_ALLOW_DURABLE:'1',IKANT_SESSION_DB_PATH:''});
 assert.notEqual(result.exit,0);
 assert.equal(result.rows.length,0);
});

test('PR3 CONTINUITY negative: JSON-shaped source receipts cannot mint source execution claims',async()=>{
 const forged={schema:'ikant-session-bootstrap-receipt/1',status:'PASS_SCOPED',
   expected_head:'f'.repeat(40),source_kind:'LOCAL_GIT_TREE_AND_BLOBS_REOPENED'};
 const rt=createSessionChatRuntime({sourceReceipt:forged});
 try{
  const r=await rt.turn({text:'Chi sei?',requestId:'forged-source-1'});
  assert.equal(r.source_git_head,'NOT_ATTESTED');
  assert.equal(r.source_image_kind,'NOT_ATTESTED');
  assert.match(r.oneshell.slots.PROVA,/source_head_local=NOT_ATTESTED/);
 }finally{rt.close()}
});
