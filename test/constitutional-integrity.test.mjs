import test from 'node:test';
import assert from 'node:assert/strict';
import {fork} from 'node:child_process';
import {mkdtempSync,rmSync} from 'node:fs';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {once} from 'node:events';
import {StateVault} from '../src/store.mjs';
import {recordMemory,cognitiveTurn,verifyLocalTurnReceipt} from '../src/core.mjs';
import {deriveReflectiveFrame} from '../src/faculties.mjs';
import {createSessionChatRuntime} from '../src/session-chat.mjs';
import {createMcpRuntime} from '../src/server.mjs';
const p='constitutional',s='case';
const req=(id)=>({session:s,text:'Compare alternatives for a project with a limited budget.',requestId:id,persist:true});
const seed=(v,id)=>v.transact(p,s,x=>recordMemory(x,{id,text:'Synthetic '+id},p,s),{durable:!!v.db,eventType:'MEMORY_SEED'});
const view=v=>v.load(p,s).episodes.map(x=>x.id).sort();
const del=v=>v.deleteSession(p,s,{approved:true});
if(process.argv[2]==='--worker'){
 const v=new StateVault({dbPath:process.argv[3]});let release;
 const chat=provider=>createSessionChatRuntime({vault:v,principal:p,provider,allowDurable:true});
 const mcp=createMcpRuntime({vault:v,principal:p,allowPersistentWrites:true});
 process.on('message',async ({id,op,arg})=>{try{
  let value;
  if(op==='seed'){await seed(v,arg);value=true;}
  if(op==='delete')value=del(v).status;
  if(op==='memory')value=(await mcp.callTool('ikant_memory_view',{session:s})).episodes.map(x=>x.id).sort();
  if(op==='state'){const a=chat().exportSession({session:s,approved:true});value={seq:a.state.seq,ids:a.state.episodes.map(x=>x.id).sort(),events:a.events.length};}
  if(op==='release'){release();value=true;}
  if(op==='turn'){
   const barrier=new Promise(r=>release=r);
   try{await chat(async()=>{process.send({entered:id});await barrier;return 'Compare costs and verify constraints.';}).turn(req(arg));value='COMMITTED';}
   catch(e){value=e.message;}
  }
  process.send({id,value});
 }catch(e){process.send({id,error:e.message});}});
 process.send({ready:true});
}else{
 async function processes(fn){
  const dir=mkdtempSync(join(tmpdir(),'ikant-constitutional-')),kids=[];
  try{const child=async()=>{
   const c=fork(import.meta.filename,['--worker',join(dir,'state.sqlite')],{execArgv:[],stdio:['ignore','ignore','ignore','ipc']});kids.push(c);
   let next=0;const pending=new Map();const ready=once(c,'message');
   c.on('message',m=>{const q=pending.get(m.entered??m.id);if(!q)return;if(m.entered)q.enter();else{pending.delete(m.id);m.error?q.reject(Error(m.error)):q.resolve(m.value);}});
   await ready;
   function call(op,arg){const id=++next;let enter;const entered=new Promise(r=>enter=r);const result=new Promise((resolve,reject)=>pending.set(id,{resolve,reject,enter}));c.send({id,op,arg});return {result,entered};}
   return {call,get:(op,arg)=>call(op,arg).result};
  };await fn(await child(),await child(),child);}
  finally{await Promise.all(kids.map(c=>{const e=once(c,'exit');c.kill();return e;}));rmSync(dir,{recursive:true,force:true});}
 }
 test('Constitutional integrity: cross-process ABA cannot resurrect a deleted generation', {timeout:15000},async()=>processes(async(a,b,child)=>{
  await a.get('seed','old');assert.deepEqual(await b.get('memory'),['old']);
  const t=a.call('turn','pending');await t.entered;await b.get('delete');
  assert.deepEqual(await b.get('memory'),[]);await b.get('seed','new');
  await a.get('release');assert.equal(await t.result,'SESSION_GENERATION_REVOKED');
  assert.deepEqual(await (await child()).get('state'),{seq:1,ids:['new'],events:1});
  assert.deepEqual(await a.get('memory'),['new']);
 }));
 test('Constitutional integrity: deletion invalidates cached MCP reads, including absent seq0 sessions', {timeout:15000},async()=>processes(async(a,b,child)=>{
  await a.get('seed','old');assert.deepEqual(await b.get('memory'),['old']);await a.get('delete');assert.deepEqual(await b.get('memory'),[]);
  const t=a.call('turn','pending');await t.entered;await b.get('delete');await a.get('release');assert.equal(await t.result,'SESSION_GENERATION_REVOKED');
  assert.deepEqual(await (await child()).get('state'),{seq:0,ids:[],events:0});
 }));
 test('Constitutional integrity: concurrent append and neutral commit remain distinct', {timeout:15000},async()=>processes(async(a,b)=>{
  const t=a.call('turn','neutral');await t.entered;await a.get('release');assert.equal(await t.result,'COMMITTED');
  const q=a.call('turn','pending');await q.entered;await b.get('seed','new');await a.get('release');assert.equal(await q.result,'CONCURRENT_WRITER');
  assert.deepEqual(await a.get('memory'),['new']);
 }));
 test('Constitutional integrity: local deletion invalidates queued and read-only outcomes',async()=>{
  const v=new StateVault();let enter,release;const entered=new Promise(r=>enter=r),barrier=new Promise(r=>release=r);
  try{const t=v.transact(p,s,async state=>{enter();await barrier;return {state,noWrite:true};});await entered;
   const q=seed(v,'queued');const failed=Promise.all([assert.rejects(t,/SESSION_GENERATION_REVOKED/),assert.rejects(q,/SESSION_GENERATION_REVOKED/)]);
   del(v);release();await failed;await seed(v,'fresh');assert.deepEqual(view(v),['fresh']);
  }finally{v.close();}
 });
 test('Constitutional integrity: legacy migration preserves receipts, tombstones contain no episode or scope plaintext',async()=>{
  const dir=mkdtempSync(join(tmpdir(),'ikant-legacy-generation-'));const path=join(dir,'state.sqlite');let v=new StateVault({dbPath:path});
  try{await seed(v,'legacy');const prior=v.audit(p,s);v.db.exec('DROP TABLE session_revocations');v.close();v=new StateVault({dbPath:path});
   assert.deepEqual(view(v),['legacy']);assert.deepEqual(v.audit(p,s),prior);assert.throws(()=>v.deleteSession(p,s),/APPROVAL/);
   del(v);const rows=v.db.prepare('SELECT * FROM session_revocations').all();assert.equal(rows.length,1);assert.match(rows[0].scope_hash,/^[a-f0-9]{64}$/);assert.doesNotMatch(JSON.stringify(rows),/constitutional|legacy|case/);
   assert.equal(v.audit(p,s).events,0);await seed(v,'fresh');assert.deepEqual(view(v),['fresh']);
  }finally{v.close();rmSync(dir,{recursive:true,force:true});}
 });
 test('Constitutional integrity: bounded asserted premises versus modal and embedded clauses',async()=>{
  for(const name of ['Alberto','Beatrice','Claudio','Daria','Elena','Fabio']){
   const a='Tutti i medici sono persone',b=`${name} è un medico`;
   for(const [text,yes] of [[`${a}. ${b}. Quale conclusione segue?`,true],[`${a}; ${b}.`,true],[`${a}. ${b}. Cosa segue necessariamente?`,true],[`${a}. ${b} e un docente. Cosa segue necessariamente?`,true],[`${a}. ${name} è un docente e un medico. Cosa segue necessariamente?`,true],[`${a}. ${b} e forse un docente. Cosa segue necessariamente?`,false],[`${a}. ${b} oppure un docente. Cosa segue necessariamente?`,false],[`${a}. ${name} è un docente e un avvocato. Cosa segue necessariamente?`,false],[`${a}? ${b}.`,false],[`${a}. ${b}?`,false],[`Se ${a}, ${b}.`,false],[`${a}. ${b} oppure un artista.`,false],[`Una voce sostiene che ${a}. ${b}.`,false],[`${a}. Supponiamo che ${b}.`,false],[`${a}. ${b}. Rettifica: la seconda premessa era falsa.`,false],[`${a}. ${b}. Ora spiegami il mare.`,false],[`Non ${a}. ${b}.`,false],[`«${a}». ${b}.`,false],[`${a}. ${name} è un avvocato.`,false],[`${a}. ${b} se abilitato.`,false]]){
    const f=deriveReflectiveFrame(text);assert.equal(f.conclusion!==null,yes,text);assert.equal(f.authority,0);
   }
  }
  const text='Tutti i gatti sono mammiferi. Felix è un gatto. Che cosa puoi dedurre?';const x=await cognitiveTurn({text});assert.match(x.result.answer,/Felix.*mammifero/i);assert.equal(verifyLocalTurnReceipt({...x,text}),true);
 });
}
// A class stem is not a class identity. Preserve actual asserted deduction,
// fail closed on ambiguous gender/number, and keep the original receipt boundary.
test('Constitutional integrity: bounded class identity defeats stem collisions',async()=>{
 const cases=[['Tutti i porti sono persone. Aldo è una porta.',false],['Tutte le porte sono persone. Aldo è un porto.',false],['Tutti i fogli sono persone. Aldo è una foglia.',false],['Tutti i medici sono persone. Aldo è un medico.',true],['Tutti i gatti sono mammiferi. Felix è un gatto.',true],['Tutte le studentesse sono persone. Bea è una studentessa.',true],['Tutti i medici sono persone. Bea è una docente e un medico.',true],['Tutti i medici sono persone. Aldo è un medico oppure un artista.',false],['Tutti i medici sono persone. Aldo è un medico. Anzi no.',false],['Tutte i porti sono persone. Aldo è una porta.',false],['Tutti i computer sono persone. Aldo è un computer.',true],['Tutti i cantanti sono persone. Aldo è un cantante.',true],['Tutte le cantanti sono persone. Bea è una cantante.',true],['Tutte le porte sono persone. Bea è una porta.',true],['Tutti i porti sono persone. Aldo è un porta.',false],['Tutte le porte sono persone. Bea è una porto.',false]];
 for(const [text,expected] of cases){const frame=deriveReflectiveFrame(text);assert.equal(frame.conclusion!==null,expected,text);const out=await cognitiveTurn({text});assert.equal(out.result.reflection.conclusion!==null,expected,text);assert.equal(verifyLocalTurnReceipt({...out,text}),true);assert.equal(out.result.permissions.material_action,false);assert.equal(out.result.permissions.external_execution,false);assert.equal(out.result.receipt.external_truth,'NOT_ATTESTED');}
 // Use the physical pure owner in a temporary directory, not an assertion that
 // a string substitution by itself proves the negative. Neutral control passes.
 const {readFileSync,writeFileSync}=await import('node:fs'),{pathToFileURL}=await import('node:url');const source=readFileSync(new URL('../src/faculties.mjs',import.meta.url),'utf8'),dir=mkdtempSync(join(tmpdir(),'ikant-class-lesion-'));
 try{const variants=[['stem','if((article===\'una\')!==feminine)return false;',"if(p.slice(0,-1)===s.slice(0,-1))return true;",false],['plural','return suffix!==null&&p===s.slice(0,-1)+suffix;',"return p.slice(0,-1)===s.slice(0,-1);",false],['neutral','if(p===s)return true;','if(s===p)return true;',true]];
 for(const [tag,from,to,pass] of variants){assert.equal(source.split(from).length,2,tag);const file=join(dir,tag+'.mjs');writeFileSync(file,source.replace(from,to));const m=await import(pathToFileURL(file).href);const matched=cases.every(([text,expected])=>(m.deriveReflectiveFrame(text).conclusion!==null)===expected);assert.equal(matched,pass,tag);}
 }finally{rmSync(dir,{recursive:true,force:true});}
});
