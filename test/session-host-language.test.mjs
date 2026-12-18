import test from 'node:test';
import assert from 'node:assert/strict';
import {spawn,execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {readFileSync,writeFileSync,mkdtempSync,rmSync,statSync,readdirSync} from 'node:fs';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {fileURLToPath} from 'node:url';
import {verifyLocalSource} from '../src/session-bootstrap.mjs';
import {fixtureLock} from './fixtures/session-source-lock.mjs';
import {runHostLanguageLines} from '../src/session-chat.mjs';
import {PassThrough} from 'node:stream';
import {createInterface} from 'node:readline';
import {once} from 'node:events';
import {cognitiveTurn} from '../src/core.mjs';
import {buildResponseRequest} from '../src/openai-responses.mjs';

const gitHead=()=>{try{return execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8',stdio:['ignore','pipe','ignore']}).trim()}catch{return 'a'.repeat(40)}};
const ROOT=fileURLToPath(new URL('../',import.meta.url));
const realGit=()=>{try{return !!execFileSync('git',['rev-parse','--git-dir'],{stdio:['ignore','pipe','ignore']})}catch{return false}};
const sha=t=>createHash('sha256').update(t).digest('hex');
function openBridge(args=null,{diaryEnv={}}={}){
 let temporary=null;
 if(args===null){
  args=['--host-language',gitHead()];
  if(!realGit()){
   temporary=mkdtempSync(join(tmpdir(),'ikant-edu-host-source-lock-'));
   const lock=fixtureLock(ROOT,gitHead());
   const name=join(temporary,'source-lock.json');writeFileSync(name,JSON.stringify(lock));args.push(name);
  }
 }
 const child=spawn(process.execPath,['src/session-bootstrap.mjs',...args],{
  cwd:new URL('../',import.meta.url),stdio:['pipe','pipe','pipe'],
  env:{...process.env,IKANT_SESSION_PROVIDER_ENABLED:'',IKANT_PROVIDER_KIND:'',OPENAI_API_KEY:'',IKANT_SESSION_ALLOW_DURABLE:'',IKANT_SESSION_DB_PATH:'',IKANT_DIARY_AUTO_ENABLED:'0',...diaryEnv}
 });
 const queue=[],readers=[],errors=[],events=[];
 createInterface({input:child.stdout}).on('line',line=>{
  try{const row=JSON.parse(line);events.push(row);if(readers.length)readers.shift()(row);else queue.push(row);}
  catch(e){errors.push(e.message);}
 });
 let stderr='';child.stderr.on('data',b=>stderr+=b.toString());
 const receive=async()=>{
  if(queue.length)return queue.shift();
  return await new Promise((resolve,reject)=>{
   const timer=setTimeout(()=>reject(new Error('HOST_BRIDGE_TEST_TIMEOUT '+stderr)),Number(process.env.IKANT_DIARY_TEST_TIMEOUT_MS??8000));
   readers.push(row=>{clearTimeout(timer);resolve(row)});
  });
 };
 const send=x=>child.stdin.write(JSON.stringify(x)+'\n');
 const close=async()=>{child.stdin.end();if(child.exitCode===null)await once(child,'close');
  if(temporary)rmSync(temporary,{recursive:true,force:true});return {exit:child.exitCode,stderr,errors};};
 return {receive,send,close,child,events};
}
function assertBlank(row,reason){
 assert.equal(row.schema,'ikant-edu-session-host-ingress/1');
 assert.equal(row.status,'NO_VERIFIED_OWNER_ANSWER');
 assert.equal(row.oneshell.slots.A,'');
 assert.equal(row.visual.slots.A,'');
 if(reason)assert.equal(row.owner_status,reason);
}
function assertOwner(row,answer,turn){
 assert.equal(row.status,'PASS_SCOPED');
 assert.equal(row.origin,'SESSION_CHAT_LOCAL_NODE');
 assert.equal(row.oneshell.slots.A,answer);
 assert.equal(row.visual.slots.A,answer);
 assert.equal(row.owner_receipt.answer_sha256,sha(answer));
 assert.equal(row.owner_receipt.turn,turn);
 assert.equal(row.owner_receipt.provider_invoked,true);
 assert.equal(row.native_chat_delivery,'NOT_ATTESTED');
 assert.equal(row.host_identity,'NOT_ATTESTED_BY_NODE');
 assert.ok(row.oneshell.slots.B.length<110,'Host B should be compact');
 assert.ok(row.oneshell.slots.PROVA.length<240,'Host summary should be compact');
 assert.equal(row.oneshell.slots.PROVA.includes('request_sha256='),false);
 assert.equal(typeof row.owner_receipt.request_sha256,'string');
}
function assertDisabledDiary(record,requestId,turn){
 assert.equal(record.schema,'ikant-cognitive-diary-delivery/1');
 assert.equal(record.status,'DOCUMENT_NOT_CREATED');
 assert.equal(record.reason,'AUTO_DIARY_NOT_ENABLED');
 assert.equal(record.request_id,requestId);
 assert.equal(record.turn,turn);
 assert.equal(record.artifact,null);
 assert.equal(record.chat_attachment,'NOT_ATTESTED');
 assert.equal(record.download_url,null);
}
test('EDU P0: source-verified Host linguistic relay, first answer and two-turn continuity in ONE Node process',{timeout:25000},async()=>{
 const port=openBridge();
 try{
  const source=await port.receive();
  assert.equal(source.schema,'ikant-session-bootstrap-receipt/1');
  assert.equal(source.expected_head,gitHead());
  const request={event:'turn',text:'ciao iKant. descrivi te stesso',requestId:'edu-bridge-1',session:'edu-a'};
  port.send(request);
  const prepared=await port.receive();
  assert.equal(prepared.event,'host_language_request');
  assert.equal(prepared.schema,'ikant-edu-host-language-request/1');
  assert.equal(prepared.input,request.text);
  assert.match(prepared.instructions,/Answer the user request directly/);
  assert.ok(prepared.contributions.includes('IDENTITY'),'Real self-identity facet not consumed');
  assert.equal(prepared.host_model,'NOT_ATTESTED');
  assert.equal(prepared.native_chat_hook,'NOT_INSTALLED');
  const answer='Sono iKant, un sistema software educativo che coordina facoltà cognitive tramite un core Node. Non posso attestare coscienza o memoria esterna.';
  port.send({event:'host_completion',requestId:request.requestId,challenge:prepared.challenge,prompt_sha256:prepared.prompt_sha256,answer});
  const firstOwner=await port.receive();assertOwner(firstOwner,answer,1);
  assert.match(firstOwner.identity_projection.projection_sha256,/^[a-f0-9]{64}$/);
  assert.equal(firstOwner.identity_projection.delivery,'PACKET_OFFERED_TO_PROVIDER_NOT_SEMANTICALLY_ATTESTED');
  assert.equal(firstOwner.identity_projection.authority,0);assert.equal(firstOwner.identity_projection.phenomenology,'UNKNOWN');
  assertDisabledDiary(await port.receive(),request.requestId,1);
  const next={event:'turn',text:'Pianifica un percorso di ricerca in 12 mesi con checkpoint.',requestId:'edu-bridge-2',session:'edu-a'};
  port.send(next);
  const second=await port.receive();
  assert.equal(second.event,'host_language_request');
  assert.equal(second.session,next.session);
  assert.ok(second.contributions.includes('PLANNING'),'Actual core planning did not reach Host');
  assert.match(second.instructions,/PLANNING: give executable milestones/);
  assert.ok(second.challenge!==prepared.challenge);
  const answer2='Organizza il percorso in tre tappe: definizione del perimetro, pilota con evidenze, revisione finale; chiedi approvazione ai checkpoint.';
  port.send({event:'host_completion',requestId:next.requestId,challenge:second.challenge,prompt_sha256:second.prompt_sha256,answer:answer2});
  const secondOwner=await port.receive();assertOwner(secondOwner,answer2,2);
  assert.deepEqual(secondOwner.identity_projection,firstOwner.identity_projection);
  assertDisabledDiary(await port.receive(),next.requestId,2);
  assert.equal(port.events.filter(x=>x.schema==='ikant-session-bootstrap-receipt/1').length,1,'Source verification must not restart on the next turn');
  // The Host can persist exactly the observed JSONL; Node does not invent any download link.
  const folder=mkdtempSync(join(tmpdir(),'ikant-edu-host-telemetry-'));
  try{const path=join(folder,'transcript.jsonl');writeFileSync(path,port.events.map(x=>JSON.stringify(x)).join('\n')+'\n');
   const saved=readFileSync(path,'utf8').trim().split('\n').map(x=>JSON.parse(x));
   assert.equal(saved.filter(x=>x.status==='PASS_SCOPED'&&x.owner_receipt).length,2);
   assert.equal(saved.find(x=>x.owner_receipt?.turn===2).owner_receipt.answer_sha256,sha(answer2));
  }finally{rmSync(folder,{recursive:true,force:true});}
 }finally{const close=await port.close();assert.equal(close.exit,0,close.stderr);}
});

test('EDU P0 negative: forged completion and concurrent turn do not alter A or steal the pending request',{timeout:25000},async()=>{
 const port=openBridge();
 try{
  await port.receive();
  const event={event:'turn',text:'Descrivi i tuoi limiti.',requestId:'edu-neg-1',session:'edu-neg'};
  port.send(event);
  const need=await port.receive();
  assert.equal(need.event,'host_language_request');
  port.send({event:'host_completion',requestId:event.requestId,challenge:'f'.repeat(32),prompt_sha256:need.prompt_sha256,answer:'FORGED'});
  assertBlank(await port.receive(),'HOST_BRIDGE_COMPLETION_MISMATCH');
  port.send({...event,requestId:'edu-neg-2'});
  assertBlank(await port.receive(),'HOST_BRIDGE_BUSY');
  port.send({event:'host_completion',requestId:event.requestId,challenge:need.challenge,prompt_sha256:need.prompt_sha256,
    answer:'HOST_INJECT',oneshell:{slots:{A:'HOST_INJECT'}}});
  assertBlank(await port.receive(),'HOST_BRIDGE_COMPLETION_MISMATCH');
  // P05/P14: a self-consistent caller packet with an unobserved/wrong binding is not admission.
  for(const forged of [
   {event:'host_completion',requestId:'other-id',challenge:need.challenge,prompt_sha256:need.prompt_sha256,answer:'WRONG ID'},
   {event:'host_completion',requestId:event.requestId,challenge:need.challenge,prompt_sha256:'0'.repeat(64),answer:'WRONG DIGEST'},
   {event:'host_completion',requestId:event.requestId,challenge:need.challenge,answer:'MISSING DIGEST'}]){
   port.send(forged);const rejected=await port.receive();assertBlank(rejected,'HOST_BRIDGE_COMPLETION_MISMATCH');assert.equal(rejected.new_turn,false);
  }
  const good='Non sono un umano: la mia risposta è generata attraverso un provider mediato da un runtime Node.';
  port.send({event:'host_completion',requestId:event.requestId,challenge:need.challenge,prompt_sha256:need.prompt_sha256,answer:good});
  assertOwner(await port.receive(),good,1);
  assertDisabledDiary(await port.receive(),event.requestId,1);
  port.send(event);
  assertBlank(await port.receive(),'ALREADY_APPLIED');
 }finally{const close=await port.close();assert.equal(close.exit,0,close.stderr);}
});

test('EDU P0 negative: missing Host answer closes with blank A and no fabricated owner success',{timeout:25000},async()=>{
 const port=openBridge();
 await port.receive();
 port.send({event:'turn',text:'Descrivi te stesso.',requestId:'host-eof-1',session:'eof'});
 const pending=await port.receive();
 assert.equal(pending.event,'host_language_request');
 const closePromise=port.close();
 const blank=await port.receive();
 assertBlank(blank,'HOST_BRIDGE_CHANNEL_CLOSED');
 const closed=await closePromise;assert.equal(closed.exit,0,closed.stderr);
});

test('EDU P0 negative: unverified HEAD never starts Host language model ingress',{timeout:25000},async()=>{
 const port=openBridge(['--host-language','f'.repeat(40)]);
 const closed=await port.close();
 assert.notEqual(closed.exit,0);
 assert.match(closed.stderr,/BOOTSTRAP_BLOCKED:/);
});

test('EDU P0: actual core schema propagates planning; ablation suppresses planning instructions',async()=>{
 const prompts=[];
 const provider=async x=>{prompts.push(x);return 'Piano di verifica: perimetro, pilota, revisione. Nessuna azione automatica.';};
 const text='Pianifica un percorso in 12 mesi con checkpoint di verifica.';
 await cognitiveTurn({text,principal:'bridge-schema',session:'full',provider});
 await cognitiveTurn({text,principal:'bridge-schema',session:'ablated',provider,ablateFaculties:{planning:true}});
 assert.equal(prompts.length,2);
 assert.equal(prompts[0].cognitive_faculties.long_horizon,true);
 assert.equal(prompts[0].mode,'LONG_HORIZON_PLAN');
 assert.equal(prompts[1].cognitive_faculties.long_horizon,false);
 assert.notEqual(prompts[1].mode,'LONG_HORIZON_PLAN');
 const full=buildResponseRequest(prompts[0]);
 const ablated=buildResponseRequest(prompts[1]);
 assert.ok(full.contributions.includes('PLANNING'));
 assert.ok(!ablated.contributions.includes('PLANNING'));
 assert.match(full.modelInstructions,/PLANNING: give executable milestones/);
 assert.doesNotMatch(ablated.modelInstructions,/PLANNING: give executable milestones/);
 assert.equal(full.input,ablated.input);
});

test('EDU P0 negative: caller-pasted bootstrap receipt cannot authorize Host linguistic route',async()=>{
 const forged={schema:'ikant-session-bootstrap-receipt/1',status:'PASS_SCOPED',expected_head:'a'.repeat(40),source_kind:'LOCAL_GIT_TREE_AND_BLOBS_REOPENED'};
 await assert.rejects(runHostLanguageLines(new PassThrough(),new PassThrough(),{sourceReceipt:forged}),/HOST_PORT_SOURCE_RECEIPT_REQUIRED/);
});

test('EDU P0: real core identity enters Host directives without impersonating the Host',async()=>{
 let prompt=null;
 const text='ciao iKant. descrivi te stesso';
 const answer='Sono iKant: software educativo con un core Node e una voce linguistica esterna.';
 const result=await cognitiveTurn({text,principal:'host-identity',session:'identity',provider:async x=>(prompt=x,answer)});
 assert.equal(result.result.answer,answer);
 assert.equal(prompt.subject_scope,'SOFTWARE');
 const compiled=buildResponseRequest(prompt);
 assert.equal(compiled.input,text);
 assert.ok(compiled.contributions.includes('IDENTITY'));
 assert.match(compiled.modelInstructions,/IDENTITY: explain iKant as bounded educational software/);
 assert.match(compiled.modelInstructions,/Host supplies language, not a new cognitive owner/);
 assert.equal(result.result.receipt.provider_invoked,true);
 assert.notEqual(result.result.receipt.answer_sha256,sha(text));
});

test('EDU P0: real core single-stakeholder social review has ablation-sensitive Host advice',async()=>{
 const text='Valuta impatto sui clienti e gli utenti';
 const prompts=[];
 const provider=async x=>(prompts.push(x),'Valuta conseguenze documentate senza attribuire intenzioni a persone.');
 await cognitiveTurn({text,principal:'social-review',session:'full',provider});
 await cognitiveTurn({text,principal:'social-review',session:'ablated',provider,ablateFaculties:{social:true}});
 assert.deepEqual(prompts[0].cognitive_faculties.social_roles,['CUSTOMER']);
 assert.deepEqual(prompts[0].cognitive_faculties.r9_social_review,['CUSTOMER']);
 assert.deepEqual(prompts[1].cognitive_faculties.social_roles,[]);
 const full=buildResponseRequest(prompts[0]),ablated=buildResponseRequest(prompts[1]);
 assert.equal(full.input,ablated.input);
 assert.ok(full.contributions.includes('SOCIAL'));
 assert.ok(!ablated.contributions.includes('SOCIAL'));
 assert.match(full.modelInstructions,/SOCIAL: review the identified stakeholder impact/);
 assert.doesNotMatch(ablated.modelInstructions,/SOCIAL: review the identified stakeholder impact/);
});

test('EDU P0 negative: Host timeout and late completion yield blank A, no fabricated commit',{timeout:10000},async()=>{
 // Fresh, actual source verifier receipt (not caller-pasted JSON).
 const receipt=verifyLocalSource({expectedHead:gitHead()});
 const input=new PassThrough(),output=new PassThrough(),queue=[],waiters=[];
 createInterface({input:output}).on('line',line=>{
  const row=JSON.parse(line);
  if(waiters.length)waiters.shift()(row);else queue.push(row);
 });
 const next=()=>queue.length?Promise.resolve(queue.shift()):new Promise((resolve,reject)=>{
  const timer=setTimeout(()=>reject(new Error('TEST_NO_EVENT')),1500);
  waiters.push(x=>{clearTimeout(timer);resolve(x)});
 });
 const task=runHostLanguageLines(input,output,{sourceReceipt:receipt,replyTimeoutMs:45});
 input.write(JSON.stringify({event:'turn',text:'Pianifica 12 mesi',requestId:'late-1',session:'late'})+'\n');
 const pending=await next();assert.equal(pending.event,'host_language_request');
 const timeout=await next();assertBlank(timeout,'HOST_BRIDGE_TIMEOUT');
 assert.equal(timeout.state_effect,'UNKNOWN_AFTER_RUNTIME_ATTEMPT');
 input.write(JSON.stringify({event:'host_completion',requestId:'late-1',challenge:pending.challenge,
   prompt_sha256:pending.prompt_sha256,answer:'TARDIVE_FORGED_COMPLETION'})+'\n');
 const late=await next();assertBlank(late,'HOST_BRIDGE_COMPLETION_MISMATCH');
 input.end();await task;
});


test('AUTO V4 two original Host-language answers automatically create private, SHA-checked diary events after telemetry',{timeout:30000},async()=>{
 const folder=mkdtempSync(join(tmpdir(),'ikant-auto-diary-'));
 const env={IKANT_DIARY_AUTO_ENABLED:'1',IKANT_DIARY_OPERATOR_APPROVED:'1',
  IKANT_DIARY_USER_APPROVED:'1',IKANT_DIARY_APPROVED_SESSION:'diary',IKANT_DIARY_OUTPUT_DIR:folder};
 const port=openBridge(null,{diaryEnv:env});
 try{
  await port.receive();
  for(const i of [1,2]){
   const request={event:'turn',text:i===1?'Descrivi il controllo delle idee.':'Come valuti un limite epistemico?',
    requestId:'auto-v4-'+i,session:'diary'};
   port.send(request);const prepared=await port.receive();assert.equal(prepared.event,'host_language_request');
   const answer='Sono iKant, sistema software educativo con un nucleo Node; le mie ricevute non provano coscienza.';
   port.send({event:'host_completion',requestId:request.requestId,
    challenge:prepared.challenge,prompt_sha256:prepared.prompt_sha256,answer});
   const owner=await port.receive();assertOwner(owner,answer,i);
   const report=await port.receive();
   assert.equal(report.schema,'ikant-cognitive-diary-delivery/1');
   assert.equal(report.status,'CREATED_SCOPED');
   assert.equal(report.request_id,request.requestId);
   assert.equal(report.artifact.turns,i);
   assert.equal(report.artifact.source_head,gitHead());
   assert.equal(report.artifact.privacy,'ANSWERS_REDACTED');
   assert.equal(report.chat_attachment,'NOT_ATTESTED');
   assert.equal(report.download_url,null,'Node must not manufacture a chat URL');
   assert.equal(report.ui_position,'AFTER_TRADITIONAL_TELEMETRY_IN_PROVA');
   assert.equal(sha(readFileSync(report.artifact.path)),report.artifact.sha256);
   assert.equal(statSync(report.artifact.path).mode&0o777,0o600);
   assert.doesNotMatch(readFileSync(report.artifact.path,'utf8'),/Sono iKant, sistema software educativo con un nucleo Node/);
  }
  port.send({event:'turn',text:'Come valuti un limite epistemico?',requestId:'auto-v4-2',session:'diary'});
  assertBlank(await port.receive(),'ALREADY_APPLIED');
  assert.equal(readdirSync(folder).length,2,'Duplicate turn cannot create another report');
  assert.equal(port.events.filter(x=>x.schema==='ikant-cognitive-diary-delivery/1').length,2);
 }finally{const closed=await port.close();assert.equal(closed.exit,0,closed.stderr);rmSync(folder,{recursive:true,force:true});}
});

test('AUTO V4 missing scoped consent or private output must never fabricate an attachment',{timeout:35000},async()=>{
 const folder=mkdtempSync(join(tmpdir(),'ikant-diary-denied-'));
 const scenarios=[
  [{IKANT_DIARY_OPERATOR_APPROVED:'',IKANT_DIARY_USER_APPROVED:'1',IKANT_DIARY_APPROVED_SESSION:'diary',IKANT_DIARY_OUTPUT_DIR:folder},'OPERATOR_PERMISSION_REQUIRED'],
  [{IKANT_DIARY_OPERATOR_APPROVED:'1',IKANT_DIARY_USER_APPROVED:'',IKANT_DIARY_APPROVED_SESSION:'diary',IKANT_DIARY_OUTPUT_DIR:folder},'EXPLICIT_USER_APPROVAL_REQUIRED'],
  [{IKANT_DIARY_OPERATOR_APPROVED:'1',IKANT_DIARY_USER_APPROVED:'1',IKANT_DIARY_APPROVED_SESSION:'someone-else',IKANT_DIARY_OUTPUT_DIR:folder},'CONSENT_SESSION_SCOPE_MISMATCH'],
  [{IKANT_DIARY_OPERATOR_APPROVED:'1',IKANT_DIARY_USER_APPROVED:'1',IKANT_DIARY_APPROVED_SESSION:'diary',IKANT_DIARY_OUTPUT_DIR:join(folder,'missing')},'PRIVATE_OUTPUT_DIRECTORY_UNAVAILABLE']
 ];
 try{
  for(let i=0;i<scenarios.length;i++){
   const [scenario,reason]=scenarios[i];
   const port=openBridge(null,{diaryEnv:{IKANT_DIARY_AUTO_ENABLED:'1',...scenario}});
   try{
    await port.receive();const id='diary-denied-'+i;
    port.send({event:'turn',text:'Descrivi una tua funzione.',session:'diary',requestId:id});
    const request=await port.receive();assert.equal(request.event,'host_language_request');
    port.send({event:'host_completion',requestId:id,challenge:request.challenge,
     prompt_sha256:request.prompt_sha256,answer:'Sono iKant, un sistema software educativo che controlla il proprio output.'});
    assert.equal((await port.receive()).status,'PASS_SCOPED');
    const report=await port.receive();assert.equal(report.status,'DOCUMENT_NOT_CREATED');
    assert.equal(report.reason,reason);assert.equal(report.artifact,null);assert.equal(report.download_url,null);
   }finally{const closed=await port.close();assert.equal(closed.exit,0,closed.stderr);}
  }
  assert.deepEqual(readdirSync(folder),[]);
 }finally{rmSync(folder,{recursive:true,force:true});}
});

test('AUTO V4 owner and DoD contract preserve true external delivery boundary',()=>{
 const owner=readFileSync(new URL('../project/COGNITIVE_BACKLOG_PRESENTATION.md',import.meta.url),'utf8');
 const contract=JSON.parse(readFileSync(new URL('../contracts/cognitive-backlog-v3-dod.json',import.meta.url),'utf8'));
 for(const token of ['ikant-cognitive-diary-delivery/1','AFTER_TRADITIONAL_TELEMETRY_IN_PROVA',
  'DOCUMENT_NOT_CREATED','EXPLICIT_USER_APPROVAL_REQUIRED','NOT_ATTESTED','EXTERNAL'])
  assert.ok(owner.includes(token),'Host owner must retain '+token);
 assert.deepEqual(contract.post_turn_delivery.global_and,['SOURCE','TARGET_RUNTIME','EXTERNAL']);
 assert.equal(contract.post_turn_delivery.metrics.fake_chat_links_accepted,0);
 assert.equal(contract.post_turn_delivery.metrics.unauthorized_files_created,0);
});

// AOSP Field R2: observed failure shape, synthetic text, genuine Node relay.
// This qualifies the Node boundary, not the actual ChatGPT carrier or its journal.
test('AOSP FIELD-R2: four admitted turns, mismatched completion, timeout and exact-ID recovery',{timeout:30000},async()=>{
 const receipt=verifyLocalSource({expectedHead:gitHead()});
 const input=new PassThrough(),output=new PassThrough(),queue=[],waiters=[];
 const reader=createInterface({input:output});
 reader.on('line',line=>{const row=JSON.parse(line);if(waiters.length)waiters.shift()(row);else queue.push(row);});
 const next=()=>queue.length?Promise.resolve(queue.shift()):new Promise((resolve,reject)=>{
  const timer=setTimeout(()=>reject(new Error('FIELD_NO_EVENT')),5000);
  waiters.push(x=>{clearTimeout(timer);resolve(x);});
 });
 const send=row=>input.write(JSON.stringify(row)+'\n');
 const task=runHostLanguageLines(input,output,{sourceReceipt:receipt,replyTimeoutMs:1200});
 const request=n=>({event:'turn',text:'Pianifica un percorso in 12 mesi con checkpoint di verifica. Fase '+n,requestId:'field-r2-'+n,session:'field-r2',persist:false});
 const complete=(need,answer)=>({event:'host_completion',requestId:need.requestId,challenge:need.challenge,prompt_sha256:need.prompt_sha256,answer});
 const reconcile=async turn=>{send({...turn,event:'reconcile_turn',ack:'CALLER_REQUESTED_LOCAL_RECONCILIATION'});return await next();};
 const answer='Piano di verifica: perimetro, pilota e revisione. Nessuna azione automatica.';
 let last;
 try{
  for(let n=1;n<=4;n++){
   const turn=request(n);send(turn);const need=await next();assert.equal(need.event,'host_language_request');assert.equal(need.requestId,turn.requestId);
   if(n===4){
    // Distinct wrong fields; never accept stale correlation or extra keys.
    for(const bad of [{requestId:'wrong-id'},{challenge:'f'.repeat(32)},{prompt_sha256:'0'.repeat(64)},{session:turn.session}]){
     send({...complete(need,answer),...bad});const rejected=await next();assertBlank(rejected,'HOST_BRIDGE_COMPLETION_MISMATCH');assert.equal(rejected.new_turn,false);
    }
   }
   send(complete(need,answer));assertOwner(await next(),answer,n);assertDisabledDiary(await next(),turn.requestId,n);last=need;
  }
  const turn=request(5);send(turn);const pending=await next();assert.equal(pending.event,'host_language_request');
  send(complete(last,answer));assertBlank(await next(),'HOST_BRIDGE_COMPLETION_MISMATCH');
  const timed=await next();assertBlank(timed,'HOST_BRIDGE_TIMEOUT');assert.equal(timed.state_effect,'UNKNOWN_AFTER_RUNTIME_ATTEMPT');
  send(complete(pending,answer));assertBlank(await next(),'HOST_BRIDGE_COMPLETION_MISMATCH');
  const uncertain=await reconcile(turn);assert.equal(uncertain.status,'INDETERMINATE');assert.equal(uncertain.reason,'REQUEST_NOT_PROVEN');assert.equal(uncertain.evidence,'NO_COMMIT_WITNESS');assert.equal(uncertain.answer,null);assert.equal(uncertain.new_turn,false);assert.equal(uncertain.automatic_retry,false);
  const applied=await reconcile(request(4));assert.equal(applied.status,'APPLIED');assert.equal(applied.turn,4);assert.equal(applied.state_seq,4);assert.equal(applied.new_turn,false);assert.equal(applied.answer,null);
 }finally{input.end();await task;reader.close();}
});
