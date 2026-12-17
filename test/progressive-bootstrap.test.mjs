// Progressive bootstrap model and native ZIP/JSONL oracle. No Host dispatcher or UI authority.
import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {spawn,spawnSync,execFileSync} from 'node:child_process';
import {readFileSync,writeFileSync,mkdtempSync,rmSync,readdirSync,statSync,existsSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {createInterface} from 'node:readline';
import {once} from 'node:events';
const ROOT=fileURLToPath(new URL('../',import.meta.url)),sha=x=>createHash('sha256').update(x).digest('hex');
const slots=['ESITO','A','B','PROVA','EDGE','NEXT'];
const action=(a,extra={})=>({action:a,...extra});
function plan(s){
 if(s.unresolved)return action('RECONCILE_SAME_ID',{requestId:s.unresolved});
 if(s.upload==='unverified')return action('VERIFY_BEFORE_CODE');
 if(s.upload==='rejected')return action('REPAIR_UPLOAD');
 if(s.intent==='link')return action('DISCOVER_CURRENT_LINK',{retainActivePin:true});
 if(s.runner==='lost')return action('EXPLICIT_NEW_SESSION');
 if(!s.verified)return action('DISCOVER_CURRENT_LINK');
 if(s.runner==='ready'&&s.pinMismatch)return action('EXPLICIT_SOURCE_SWITCH');
 if(!s.node)return action('REPAIR_NODE');
 if(!['optout','revoked'].includes(s.consent)){
  if(!s.grant)return action('REPAIR_OPERATOR_SCOPE');
  if(s.consent==='unknown')return action('ASK_DIARY_CONSENT');
 }
 if(s.runner!=='ready')return action('BOOTSTRAP_PINNED_RELAY');
 if(s.consent==='yes'&&s.preflight!=='ready')return action(s.prebound?'ENABLE_DIARY_CONTROL':'REPAIR_PREFLIGHT');
 if(['optout','revoked'].includes(s.consent)&&s.preflight!=='disabled')return action('REPAIR_PREFLIGHT');
 if(s.pending!==null)return action('DISPATCH_EXACT_ONCE',{text:s.pending.text,requestId:s.pending.id,session:s.pending.session});
 return action('INVITE_FIRST_OR_NEXT_QUESTION');
}
function handoff(a){
 if(!a.runSuccess||!a.headMatch||a.expired||a.deleted)return 'HANDOFF_UNAVAILABLE';
 if([a.idsMatch,a.nameMatch,a.digestMatch,a.liveObserved].includes(false))return 'HANDOFF_UNAVAILABLE';
 if([a.idsMatch,a.nameMatch,a.digestMatch,a.liveObserved].some(x=>x!==true))return 'DIRECT_LINK_NOT_ATTESTED';
 return 'VERIFIED_LOGIN_GATED_LINK';
}
function capture(existing,incoming){
 if(incoming.intent!=='substantive')return existing;
 if(existing)return existing;
 if(typeof incoming.text!=='string'||!incoming.id||!incoming.session)return null;
 return {text:incoming.text,id:incoming.id,session:incoming.session};
}
// Synthetic witness projection only; actual runtime validation is inherited.
function project(e){
 const relay=e.route==='relay',direct=e.route==='direct',o=e.output??{},r=relay?o.owner_receipt:o.receipt;
 const A0=relay?o.oneshell?.slots?.A:o.answer;
 const schema=relay?'ikant-edu-session-host-ingress/1':'ikant-edu-session-chat-turn/1';
 const correlated=e.observed===true&&e.validated===true&&e.sameRequest===true&&e.sameSession===true&&e.sameSource===true&&(relay||direct)&&o.schema===schema;
 const a=correlated&&o.status==='PASS_SCOPED'&&o.new_turn===true&&o.origin==='SESSION_CHAT_LOCAL_NODE'&&o.mcp_invoked===false&&o.native_chat_delivery==='NOT_ATTESTED'&&o.source_git_head===e.head&&r?.evidence_class==='LOCAL_SOFTWARE_SELF_RECEIPT'&&typeof e.text==='string'&&r.request_sha256===sha(e.text.normalize('NFKC').trim().replace(/\s+/g,' '))&&typeof A0==='string'&&A0.trim().length>0&&A0===o.oneshell?.slots?.A&&A0===o.visual?.slots?.A&&sha(A0)===r.answer_sha256&&sha(A0)===o.visual?.original_a_sha256&&o.oneshell.slots.ESITO===o.visual.slots.ESITO&&typeof o.oneshell.slots.ESITO==='string';
 return {slots,A:a?A0:'',esito:a?o.oneshell.slots.ESITO:'NOT_RUN | HOST_ONLY',diaryLink:a&&e.diary==='attached'&&e.fileVerified===true&&e.attachmentObserved===true,replay:false};
}
// MODEL_END
const pending={text:'  Ciao iKant.\nQuali sono i tuoi limiti?  ',id:'r-001',session:'s-001'};
const ready={unresolved:null,upload:'none',intent:'substantive',verified:true,node:true,runner:'ready',consent:'yes',grant:true,preflight:'ready',prebound:true,pinMismatch:false,pending};
const answer='Risposta originale\n\n- A\n- B',head='a'.repeat(40);
const receipt={evidence_class:'LOCAL_SOFTWARE_SELF_RECEIPT',answer_sha256:sha(answer),request_sha256:sha(pending.text.normalize('NFKC').trim().replace(/\s+/g,' '))};
const frame={A:answer,ESITO:'literal machine status'};
const output={schema:'ikant-edu-session-host-ingress/1',status:'PASS_SCOPED',origin:'SESSION_CHAT_LOCAL_NODE',new_turn:true,mcp_invoked:false,native_chat_delivery:'NOT_ATTESTED',source_git_head:head,owner_receipt:receipt,oneshell:{slots:{...frame}},visual:{slots:{...frame},original_a_sha256:sha(answer)}};
const e={route:'relay',output,head,text:pending.text,observed:true,validated:true,sameRequest:true,sameSession:true,sameSource:true,diary:'attached',fileVerified:true,attachmentObserved:true};
const values={unresolved:[null,'r-old'],upload:['none','unverified','rejected'],intent:['startup','link','substantive','consent','upload'],verified:[false,true],node:[false,true],runner:['none','ready','lost'],consent:['unknown','yes','optout','revoked'],grant:[false,true],preflight:['ready','disabled','blocked'],prebound:[false,true],pinMismatch:[false,true],pending:[null,pending]};
function* combinations(entries,i=0,s={}){if(i===entries.length){yield s;return;}const [k,v]=entries[i];for(const x of v)yield* combinations(entries,i+1,{...s,[k]:x});}
test('Bootstrap model: independent ordered constraints over all combinations',()=>{
 let count=0;
 for(const s of combinations(Object.entries(values))){const r=plan(s);count++;
  if(s.unresolved){assert.equal(r.action,'RECONCILE_SAME_ID');assert.equal(r.requestId,s.unresolved);continue;}
  if(s.upload==='unverified'){assert.equal(r.action,'VERIFY_BEFORE_CODE');continue;}
  if(s.upload==='rejected'){assert.equal(r.action,'REPAIR_UPLOAD');continue;}
  if(s.intent==='link'){assert.equal(r.action,'DISCOVER_CURRENT_LINK');assert.equal(r.retainActivePin,true);continue;}
  if(s.runner==='lost'){assert.equal(r.action,'EXPLICIT_NEW_SESSION');continue;}
  if(!s.verified){assert.equal(r.action,'DISCOVER_CURRENT_LINK');continue;}
  if(s.runner==='ready'&&s.pinMismatch){assert.equal(r.action,'EXPLICIT_SOURCE_SWITCH');continue;}
  if(!s.node){assert.equal(r.action,'REPAIR_NODE');continue;}
  if(['yes','unknown'].includes(s.consent)){if(!s.grant){assert.equal(r.action,'REPAIR_OPERATOR_SCOPE');continue;}if(s.consent==='unknown'){assert.equal(r.action,'ASK_DIARY_CONSENT');continue;}}
  if(s.runner!=='ready'){assert.equal(r.action,'BOOTSTRAP_PINNED_RELAY');continue;}
  if(s.consent==='yes'&&s.preflight!=='ready'){assert.equal(r.action,s.prebound?'ENABLE_DIARY_CONTROL':'REPAIR_PREFLIGHT');continue;}
  if(['optout','revoked'].includes(s.consent)&&s.preflight!=='disabled'){assert.equal(r.action,'REPAIR_PREFLIGHT');continue;}
  if(s.pending){assert.deepEqual(r,{action:'DISPATCH_EXACT_ONCE',text:s.pending.text,requestId:s.pending.id,session:s.pending.session});}
  else assert.equal(r.action,'INVITE_FIRST_OR_NEXT_QUESTION');
 }
 assert.equal(count,69120);console.log('MODELED_STATES='+count);
});
test('Bootstrap model: no repeated transfer, consent, synthetic turn or silent source switch',()=>{
 const s={...ready,verified:false,node:false,runner:'none',consent:'unknown',grant:false,preflight:'blocked'};
 assert.equal(plan(s).action,'DISCOVER_CURRENT_LINK');assert.equal(plan({...s,upload:'unverified'}).action,'VERIFY_BEFORE_CODE');
 assert.equal(plan({...s,runner:'lost'}).action,'EXPLICIT_NEW_SESSION');
 const v={...s,verified:true,node:true,grant:true};assert.equal(plan(v).action,'ASK_DIARY_CONSENT');assert.equal(plan({...v,consent:'yes'}).action,'BOOTSTRAP_PINNED_RELAY');
 assert.equal(plan({...ready,intent:'consent'}).text,pending.text);assert.equal(plan({...ready,pending:null,intent:'startup'}).action,'INVITE_FIRST_OR_NEXT_QUESTION');
 assert.deepEqual(capture(null,{...pending,intent:'substantive'}),pending);
 for(const intent of ['startup','link','upload','consent','substantive'])assert.deepEqual(capture(pending,{intent,text:'replacement',id:'r-new',session:'s-001'}),pending);
 assert.equal(capture(null,{...pending,intent:'upload'}),null);
 assert.equal(capture(null,{intent:'substantive',id:'r-new',session:'s-001'}),null);
 const a={runSuccess:true,headMatch:true,expired:false,deleted:false,idsMatch:true,nameMatch:true,digestMatch:true,liveObserved:true};
 assert.equal(handoff(a),'VERIFIED_LOGIN_GATED_LINK');
 for(const k of ['runSuccess','headMatch'])assert.equal(handoff({...a,[k]:false}),'HANDOFF_UNAVAILABLE');
 for(const k of ['expired','deleted'])assert.equal(handoff({...a,[k]:true}),'HANDOFF_UNAVAILABLE');
 for(const k of ['idsMatch','nameMatch','digestMatch','liveObserved']){assert.equal(handoff({...a,[k]:false}),'HANDOFF_UNAVAILABLE');assert.equal(handoff({...a,[k]:null}),'DIRECT_LINK_NOT_ATTESTED');}
});
test('Bootstrap model: original A and literal ESITO, two noninterchangeable envelopes, attachment failure never replays',()=>{
 const r=project(e);assert.deepEqual(r.slots,['ESITO','A','B','PROVA','EDGE','NEXT']);assert.equal(r.A,answer);assert.equal(r.esito,frame.ESITO);assert.equal(r.diaryLink,true);assert.equal(Object.hasOwn(output,'answer'),false);
 for(const k of ['observed','validated','sameRequest','sameSession','sameSource']){const r=project({...e,[k]:false});assert.equal(r.A,'',k);assert.equal(r.diaryLink,false,k);}
 for(const [k,v] of Object.entries({status:'ALREADY_APPLIED',new_turn:false,mcp_invoked:true,source_git_head:'b'.repeat(40),origin:'HOST_METHOD_ONLY',native_chat_delivery:'DELIVERED',schema:'ikant-edu-session-chat-turn/1',oneshell:{slots:{...frame,A:'edited'}},visual:{slots:{...frame,A:'edited'},original_a_sha256:sha(answer)},owner_receipt:{...receipt,answer_sha256:'0'.repeat(64)}}))assert.equal(project({...e,output:{...output,[k]:v}}).A,'',k);
 assert.equal(project({...e,text:'different text'}).A,'');
 assert.equal(project({...e,output:{...output,visual:{...output.visual,slots:{...frame,ESITO:'invented'}}}}).A,'');
 for(const k of ['fileVerified','attachmentObserved']){const r=project({...e,[k]:false});assert.equal(r.A,answer);assert.equal(r.diaryLink,false);assert.equal(r.replay,false);}
 const direct={...output,schema:'ikant-edu-session-chat-turn/1',receipt,answer};delete direct.owner_receipt;
 assert.equal(project({...e,route:'direct',output:direct}).A,answer);assert.equal(project({...e,route:'direct',output:{...direct,answer:'edited'}}).A,'');
});
test('Progressive bootstrap model physical falsifiers, isolated copies and neutral control',{timeout:60000},()=>{
 const original=readFileSync(fileURLToPath(import.meta.url),'utf8'),boundary=original.indexOf('// MODEL_END'),pre=original.slice(0,boundary),tail=original.slice(boundary);
 const lesions=[
 ['ignore unresolved','if(s.unresolved)','if(false&&s.unresolved)'],
 ['skip ZIP',"if(s.upload==='unverified')","if(false&&s.upload==='unverified')"],
 ['switch pin','retainActivePin:true','retainActivePin:false'],
 ['lost process',"if(s.runner==='lost')","if(false&&s.runner==='lost')"],
 ['operator','if(!s.grant)','if(false&&!s.grant)'],
 ['consent',"if(s.consent==='unknown')","if(false&&s.consent==='unknown')"],
 ['preflight',"s.consent==='yes'&&s.preflight!=='ready'","false&&s.consent==='yes'&&s.preflight!=='ready'"],
 ['optout',"&&s.preflight!=='disabled'","&&false&&s.preflight!=='disabled'"],
 ['rewrite','text:s.pending.text','text:s.pending.text.trim()'],
 ['stale','||a.expired||a.deleted',''],
 ['forged receipt','e.observed===true&&',''],
 ['edited A','A0===o.visual?.slots?.A&&',''],
 ['invent attachment','&&e.attachmentObserved===true',''],
 ['replay','replay:false','replay:true'],
 ['extra slot',"'EDGE','NEXT'","'EDGE','NEXT','PROGRESS'"],
 ['switch source',"if(s.runner==='ready'&&s.pinMismatch)","if(false&&s.runner==='ready'&&s.pinMismatch)"],
 ['overwrite pending','if(existing)return existing;',''],
 ['control as EDU',"if(incoming.intent!=='substantive')return existing;",''],
 ['foreign session','e.sameSession===true&&',''],
 ['wrong route','&&o.schema===schema',''],
 ['invent status',"esito:a?o.oneshell.slots.ESITO","esito:a?'PASS_SCOPED'"],
 ['status mismatch','o.oneshell.slots.ESITO===o.visual.slots.ESITO&&','']
 ];
 const dir=mkdtempSync(join(tmpdir(),'ikant-progressive-mutants-')),p=join(dir,'model.test.mjs');
 const launch=s=>{writeFileSync(p,s);const env={...process.env};delete env.NODE_TEST_CONTEXT;return spawnSync(process.execPath,['--test','--test-name-pattern=^Bootstrap model:',p],{encoding:'utf8',timeout:15000,env});};
 try{assert.equal(launch(original).status,0);for(const [id,a,b] of lesions){assert.equal(pre.split(a).length,2,id);const r=launch(pre.replace(a,()=>b)+tail);assert.ok(!r.error&&r.status===1&&r.stdout.includes('AssertionError'),id+' '+r.stdout+r.stderr);}
 assert.equal(launch(pre+'\n// neutral\n'+tail).status,0);assert.equal(readFileSync(fileURLToPath(import.meta.url),'utf8'),original);console.log('BOOTSTRAP_MODEL_MUTANTS='+lesions.length+'/'+lesions.length);
 }finally{rmSync(dir,{recursive:true,force:true});}
});
test('Progressive bootstrap source owner: native chat controls optional, exact relay protocol and no HTML dependency',()=>{
 const p=readFileSync(join(ROOT,'project/PROMPT.md'),'utf8'),g=readFileSync(join(ROOT,'project/INSTALL_SESSION_CHAT.md'),'utf8'),o=readFileSync(join(ROOT,'project/ONESHELL_PRESENTATION.md'),'utf8');
 const rules=[[0,'lost runner -> recover per guide'],[0,'exact pending text across ZIP/consent'],[0,'unverified ZIP -> H1 even with link request'],[0,'consent only with operator grant'],[0,'ready -> pending turn/command, no synthetic greeting'],[1,'An undecided user is not an opt-out'],[1,'Relay A is '+String.fromCharCode(96)+'oneshell.slots.A'+String.fromCharCode(96)+' (not a top-level answer)'],[1,'owner_receipt.answer_sha256'],[1,'A bootstrap receipt alone never fills A'],[1,'Failed diary delivery does not invalidate admitted A or justify replay'],[1,'No HTML frontend is a startup dependency'],[2,'no HTML file, injected JavaScript, DOM access, custom widget runtime or additional installation required'],[2,'A button is neither consent nor a Node call before the user acts'],[2,'normal chat input/upload UI'],[2,'Keep A, material EDGE and NEXT visible'],[2,'oneshell.slots.ESITO']];
 const check=ss=>{assert.ok(Buffer.byteLength(ss[0],'utf8')<8000);assert.ok(ss[1].indexOf('**Quick start (human):**')<ss[1].indexOf('## SESSION_CHAT'));for(const [i,t] of rules)assert.ok(ss[i].includes(t),t);};
 check([p,g,o]);const dir=mkdtempSync(join(tmpdir(),'ikant-progressive-source-')),f=join(dir,'source.md');
 try{for(const [i,t] of rules){const a=[p,g,o];writeFileSync(f,a[i].replace(t,'REMOVED'));a[i]=readFileSync(f,'utf8');assert.throws(()=>check(a),assert.AssertionError,t);}check([p,g,o+'\n<!-- neutral -->\n']);}finally{rmSync(dir,{recursive:true,force:true});}
});
test('Progressive bootstrap native: exact Git ZIP, private offline install, one scoped consent, first original A and continuous relay',{timeout:60000},async()=>{
 const {buildFromGit,stagePayload}=await import('../scripts/build-session-handoff.mjs');
 const dir=mkdtempSync(join(tmpdir(),'ikant-progressive-native-')),stage=join(dir,'stage'),zip=join(dir,'handoff.zip'),dest=join(dir,'installed'),reports=mkdtempSync(join(dir,'reports-'));
 let child;
 try{
  const p=buildFromGit({directory:ROOT});assert.equal(p.payload.size,27);stagePayload(p.payload,stage);
  execFileSync('python3',['scripts/test-handoff-zip.py',stage,zip,'valid'],{cwd:ROOT,timeout:15000});
  const digest=sha(readFileSync(zip)),bad=join(dir,'rejected');
  assert.throws(()=>execFileSync('python3',['scripts/verify-session-handoff.py',zip,p.head,'0'.repeat(64),bad],{cwd:ROOT,timeout:15000,stdio:'pipe'}));assert.equal(existsSync(bad),false);
  const v=JSON.parse(execFileSync('python3',['scripts/verify-session-handoff.py',zip,p.head,digest,dest],{cwd:ROOT,encoding:'utf8',timeout:15000}));
  assert.equal(v.head,p.head);assert.equal(v.archive_sha256,digest);assert.equal(v.files,27);assert.equal(v.network,'NOT_USED');assert.ok(v.handoff_intro);
  const probe=JSON.parse(execFileSync(process.execPath,['src/session-bootstrap.mjs','--probe'],{cwd:dest,encoding:'utf8',timeout:15000}));
  assert.equal(probe.node_compatible,true);assert.equal(probe.private_temp_write,true);assert.equal(probe.source_readable,true);assert.equal(probe.host_chat_delivery,'NOT_ATTESTED');assert.deepEqual(readdirSync(reports),[]);
  // Consent/permission here are explicit synthetic test fixtures, not a ChatGPT user grant.
  const session='progressive-native',env={...process.env,IKANT_RUNNING_SOURCE_HEAD:'',IKANT_SESSION_PROVIDER_ENABLED:'',IKANT_PROVIDER_KIND:'',OPENAI_API_KEY:'',IKANT_SESSION_ALLOW_DURABLE:'',IKANT_SESSION_DB_PATH:'',IKANT_DIARY_AUTO_ENABLED:'1',IKANT_DIARY_OPERATOR_APPROVED:'1',IKANT_DIARY_USER_APPROVED:'1',IKANT_DIARY_APPROVED_SESSION:session,IKANT_DIARY_OUTPUT_DIR:reports};
  child=spawn(process.execPath,['src/session-bootstrap.mjs','--host-language',p.head,join(dest,'source-lock.json')],{cwd:dest,env,stdio:['pipe','pipe','pipe']});
  let stderr='';child.stderr.on('data',b=>stderr+=b);
  const lines=createInterface({input:child.stdout})[Symbol.asyncIterator](),next=async()=>{const r=await lines.next();assert.equal(r.done,false,stderr);return JSON.parse(r.value);},send=x=>child.stdin.write(JSON.stringify(x)+'\n');
  const boot=await next();assert.equal(boot.status,'PASS_SCOPED');assert.equal(boot.expected_head,p.head);assert.equal(boot.diary_preflight.status,'READY_SCOPED');assert.equal(boot.runtime_executed,false);assert.deepEqual(readdirSync(reports),[]);
  const {verifyCognitiveDiaryHostHandoff}=await import(pathToFileURL(join(dest,'src/cognitive-backlog.mjs')).href);
  let prev=null,first=null;
  for(const [i,text] of ['ciao iKant. descrivi te stesso','Pianifica un percorso di ricerca in 12 mesi con checkpoint.'].entries()){
   const q={event:'turn',text,requestId:'progressive-'+(i+1),session};if(i===0)first=q;
   send(q);const h=await next();assert.equal(h.event,'host_language_request');assert.equal(h.input,text);assert.equal(h.requestId,q.requestId);assert.equal(h.session,session);assert.equal(h.source_head,p.head);
   const answer=i===0?'Sono iKant, un sistema software educativo che coordina facoltà cognitive tramite un core Node.':'Organizza il percorso in tre tappe: definizione del perimetro, pilota con evidenze, revisione finale.';
   send({event:'host_completion',requestId:q.requestId,challenge:h.challenge,prompt_sha256:h.prompt_sha256,answer});
   const x=await next(),d=await next();assert.equal(x.schema,'ikant-edu-session-host-ingress/1');assert.equal(x.status,'PASS_SCOPED');assert.equal(x.new_turn,true);assert.equal(x.mcp_invoked,false);assert.equal(x.source_git_head,p.head);assert.equal(x.owner_receipt.turn,i+1);assert.equal(x.owner_receipt.request_id,q.requestId);assert.equal(x.owner_receipt.request_sha256,sha(text));assert.equal(x.owner_receipt.answer_sha256,sha(answer));assert.equal(x.oneshell.slots.A,answer);assert.equal(x.visual.slots.A,answer);assert.deepEqual(x.visual.machine_order,slots);assert.equal(x.oneshell.slots.ESITO,x.visual.slots.ESITO);assert.equal(x.native_chat_delivery,'NOT_ATTESTED');assert.equal(Object.hasOwn(x,'answer'),false);
   const w=verifyCognitiveDiaryHostHandoff({delivery:d,hostLanguageRequest:h,ownerOutput:x,expectedHead:p.head,approvedSession:session,operatorGrantObserved:true,userGrantObserved:true,previousEvidence:prev});
   assert.equal(w.status,'PRIVATE_FILE_READY_FOR_HOST_ATTACHMENT');assert.equal(w.download_url,null);assert.equal(w.chat_attachment,'NOT_ATTESTED');assert.equal(statSync(w.path).mode&0o777,0o600);assert.equal(sha(readFileSync(w.path)),w.sha256);
   prev={host_language_request:h,owner_output:x};
  }
  send(first);const duplicate=await next();assert.equal(duplicate.owner_status,'ALREADY_APPLIED');assert.equal(duplicate.new_turn,false);assert.equal(duplicate.oneshell.slots.A,'');assert.equal(readdirSync(reports).length,2);
  child.stdin.end();if(child.exitCode===null)await once(child,'close');assert.equal(child.exitCode,0,stderr);
 }finally{if(child&&child.exitCode===null){child.kill();await once(child,'close');}rmSync(dir,{recursive:true,force:true});}
});
