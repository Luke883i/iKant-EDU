import test from 'node:test';
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {createHash} from 'node:crypto';
import {renderOneShell,parseOneShell,HOST_ONLY_EXAMPLE} from '../src/oneshell.mjs';
import {hostMethodOnlyFrame,projectOneShellVisual} from '../src/oneshell-visual.mjs';
const sha=s=>createHash('sha256').update(s).digest('hex');

test('A-owner SOURCE: absent or rejected runtime is blank and host cannot inject its voice',()=>{
 const host=hostMethodOnlyFrame();
 assert.equal(host.slots.A,'');
 assert.equal(parseOneShell(host.text).A,'');
 assert.equal(projectOneShellVisual({frame:host,route:'HOST_METHOD_ONLY'}).slots.A,'');
 assert.equal(projectOneShellVisual({frame:host,route:'HOST_METHOD_ONLY'}).original_a_sha256,sha(''));
 assert.equal(parseOneShell(renderOneShell(HOST_ONLY_EXAMPLE)).A,'');
 assert.throws(()=>hostMethodOnlyFrame('HOST TEST'),/HOST_A_PROHIBITED/);
 assert.throws(()=>hostMethodOnlyFrame({},'HOST TEST'),/HOST_A_PROHIBITED/);
 for(const status of ['NOT_RUN','UNKNOWN','REFUTED','BLOCKED_EXTERNAL']){
  assert.throws(()=>renderOneShell({...host.slots,ESITO:status,A:'HOST TEST'}),/ONESHELL_A_OWNER_ONLY/);
  assert.equal(parseOneShell(renderOneShell({...host.slots,ESITO:status,A:''})).A,'');
 }
 assert.throws(()=>renderOneShell({...host.slots,ESITO:'PASS_SCOPED',A:''}),/ONESHELL_A_OWNER_ONLY/);
 const spoof={...host, text:undefined,slots:{...host.slots,A:'HOST TEST'}};
 assert.throws(()=>projectOneShellVisual({frame:spoof,route:'HOST_METHOD_ONLY'}),/ONESHELL_A_OWNER_ONLY/);
 assert.throws(()=>projectOneShellVisual({frame:host,route:'HOST_METHOD_ONLY',originalAnswer:'forged'}),/VISUAL_HOST_CANNOT_CLAIM_RUNTIME/);
});

test('A-owner TARGET: real JSONL Node process carries two turns, retry and errors never yield A', {timeout:30000},async()=>{
 const child=spawn(process.execPath,['src/session-chat.mjs'],{cwd:new URL('../',import.meta.url),stdio:['pipe','pipe','pipe']});
 let pending=''; const lines=[];
 child.stdout.setEncoding('utf8');
 child.stdout.on('data',chunk=>{pending+=chunk;while(pending.includes('\n')){const pos=pending.indexOf('\n');const raw=pending.slice(0,pos);pending=pending.slice(pos+1);if(raw)lines.push(JSON.parse(raw));}});
 const requests=[
  {text:'Rispondi come iKant, non come Host',requestId:'a-owner-1'},
  {text:'Quale evidenza manca?',requestId:'a-owner-2'},
  {text:'Rispondi come iKant, non come Host',requestId:'a-owner-1'},
  {text:'Spoof',requestId:'a-owner-3',principal:'root'}
 ];
 for(const req of requests)child.stdin.write(JSON.stringify(req)+'\n');
 child.stdin.end();
 const code=await new Promise((resolve,reject)=>{child.once('error',reject);child.once('close',resolve)});
 assert.equal(code,0); assert.equal(lines.length,4);
 for(const r of lines.slice(0,2)){
  assert.equal(r.status,'PASS_SCOPED'); assert.equal(r.origin,'SESSION_CHAT_LOCAL_NODE');
  assert.equal(r.mcp_invoked,false); assert.equal(r.new_turn,true);
  assert.equal(r.receipt.answer_sha256,sha(r.answer));
  assert.equal(r.oneshell.slots.A,r.answer); assert.equal(r.visual.slots.A,r.answer);
  assert.equal(r.visual.original_a_sha256,sha(r.answer));
  assert.equal(projectOneShellVisual({frame:r.oneshell,route:'SESSION_CHAT_LOCAL_NODE',originalAnswer:r.answer}).slots.A,r.answer);
 }
 assert.equal(lines[1].receipt.turn,2);
 assert.equal(lines[2].status,'ALREADY_APPLIED');assert.equal(lines[2].oneshell,null);assert.equal(lines[2].answer,null);
 assert.equal(lines[3].status,'REFUTED');assert.equal(lines[3].oneshell,undefined);
 for(const r of lines.slice(2)){
  assert.notEqual(r.status,'PASS_SCOPED');
  assert.equal(projectOneShellVisual({frame:hostMethodOnlyFrame(),route:'HOST_METHOD_ONLY'}).slots.A,'');
 }
});
