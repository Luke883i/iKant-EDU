import test from 'node:test';
import assert from 'node:assert/strict';
import {generateKeyPairSync,sign} from 'node:crypto';
import {mkdirSync,mkdtempSync,writeFileSync,readFileSync,renameSync,readdirSync,rmSync,chmodSync,symlinkSync,cpSync,copyFileSync} from 'node:fs';
import {join,dirname} from 'node:path';
import {tmpdir} from 'node:os';
import {spawn,execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {once} from 'node:events';
import {createInterface} from 'node:readline';
import {SOURCE_FILES} from '../src/session-bootstrap.mjs';
import {canonical,sha256,focusContextAddress,readOperatorFocusContext,readOperatorTrustWitnesses} from '../src/focus-trust-policy.mjs';
import {initialState,addEvidence,deriveSelfLens,cognitiveTurn,verifyLocalTurnReceipt} from '../src/core.mjs';
import {createSessionChatRuntime} from '../src/session-chat.mjs';
import {createMcpRuntime,runHttp,MCP_PROTOCOL_VERSION} from '../src/server.mjs';
import {runM2Loopback,M2_PROTOCOL_VERSION} from '../src/m2-loopback.mjs';
import {startRenderIngress} from '../src/render-ingress.mjs';
import {request as httpRequest} from 'node:http';
import {StateVault} from '../src/store.mjs';
import {configure,P,S,HEAD,CLAIM,TEXT} from './rci-canary-fixture.mjs';
const NOW='2026-01-01T00:00:00.000Z';
const until=(now,ms=60000)=>new Date(Date.parse(now)+ms).toISOString();
const revNonce=nonce=>sha256(canonical({issuer:'rotation-ticket',nonce}));
function stateFor(principal=P,session=S){let s=initialState(principal,session);for(const row of [{claimId:'beta',statement:CLAIM,sourceId:'beta-source',relation:'SUPPORT'},{claimId:'alpha',statement:'Case Alpha shows a disputed operational record',sourceId:'alpha-source',relation:'CONTRADICT'}])s=addEvidence(s,{...row,sourceType:'document'},principal,session).state;return s;}
function lab(now=NOW,head=HEAD){
 const dir=mkdtempSync(join(tmpdir(),'canary-rotation-')),inbox=join(dir,'inbox'),nonceDir=join(dir,'nonces');mkdirSync(inbox,{mode:0o700});mkdirSync(nonceDir,{mode:0o700});
 const keys=Object.fromEntries(['ticket','consent','release','revocation'].map(k=>[k,generateKeyPairSync('ed25519')]));
 const publicKey=k=>Buffer.from(keys[k].publicKey.export({type:'spki',format:'pem'})).toString('base64');
 const signed=(k,payload)=>({payload,signature:sign(null,Buffer.from(canonical(payload)),keys[k].privateKey).toString('hex')});
 let counter=0;
 function put(path,o){const tmp=join(dir,'publish-'+(++counter));const bytes=Buffer.isBuffer(o)?o:Buffer.from(JSON.stringify(o));writeFileSync(tmp,bytes,{mode:0o600});renameSync(tmp,path);return sha256(bytes);}
 const revPath=join(inbox,'revocations.json');
 function publishRev(version=1,revoked=[],opts={}){const p={schema:'ikant-focus-revocations/1',issuer:'rotation-revocation',version,authoritative_through:until(now,120000),revoked_nonces:revoked,...opts};return put(revPath,signed('revocation',p));}
 const genesis=publishRev();configure('CANARY');
 Object.assign(process.env,{IKANT_RUNNING_SOURCE_HEAD:head,IKANT_FOCUS_CANARY_ENABLED:'1',IKANT_FOCUS_CANARY_OPERATOR_ACK:'REVIEWED_RELEASE_APPROVED',IKANT_FOCUS_ISSUER_PUBLIC_KEY_B64:publicKey('ticket'),IKANT_FOCUS_CONSENT_PUBLIC_KEY_B64:publicKey('consent'),IKANT_FOCUS_RELEASE_PUBLIC_KEY_B64:publicKey('release'),IKANT_FOCUS_REVOCATION_PUBLIC_KEY_B64:publicKey('revocation'),IKANT_FOCUS_TRUSTED_ISSUER:'rotation-ticket',IKANT_FOCUS_CONSENT_ISSUER:'rotation-consent',IKANT_FOCUS_RELEASE_ISSUER:'rotation-release',IKANT_FOCUS_REVOCATION_ISSUER:'rotation-revocation',IKANT_FOCUS_AUDIENCE:'rotation-audience',IKANT_FOCUS_ROTATION_DIR:inbox,IKANT_FOCUS_ROTATION_GENESIS_SHA256:genesis,IKANT_FOCUS_NONCE_DIR:nonceDir});
 const initialEnv={...process.env};
 function bind(state,text=TEXT,opts={}){const principal=opts.principal??P,session=opts.session??S,at=opts.now??now;const l=deriveSelfLens(state,{principal,session,now:at,focusClaimId:'beta',query:text});return {principal,session,claimId:'beta',stateSha256:l.state_sha256,stateSeq:l.seq,requestSha256:sha256(text),now:at};}
 function publish(state,nonce,text=TEXT,opts={}){
  const b=opts.binding??bind(state,text,opts),address=focusContextAddress(b),common={subject:'rotation-subject',principal:b.principal,session:b.session,claim_id:'beta',audience:'rotation-audience',issued_at:b.now,expires_at:until(b.now)};
  const c={claimId:'beta',principal:b.principal,session:b.session,subject:common.subject,audience:common.audience,
   ticket:signed('ticket',{schema:'ikant-focus-authorization/1',issuer:'rotation-ticket',...common,state_sha256:b.stateSha256,state_seq:b.stateSeq,request_sha256:b.requestSha256,nonce,purpose:'decision:focus',...opts.ticket}),
   consent:signed('consent',{schema:'ikant-focus-consent/1',issuer:'rotation-consent',...common,...opts.consent}),
   release:signed('release',{schema:'ikant-focus-release/1',issuer:'rotation-release',scope:'focus:decision',revision:'CANARY_APPROVED_BY_EXTERNAL_OWNER',source_head:head,benefit_evidence_sha256:sha256('SYNTHETIC_LAB_NOT_BENEFIT'),issued_at:b.now,expires_at:until(b.now),...opts.release})};
  if(opts.badInner)c[opts.badInner].signature='0'.repeat(128);
  const delivery=signed('ticket',{schema:'ikant-focus-delivery/1',issuer:'rotation-ticket',source_head:head,address,context_sha256:sha256(canonical(c)),revocation_sha256:sha256(readFileSync(revPath)),issued_at:b.now,expires_at:until(b.now),...opts.delivery});
  if(opts.badOuter)delivery.signature='0'.repeat(128);
  const envelope={delivery,context:c},path=join(inbox,address+'.json');put(path,envelope);return {path,envelope,b};
 }
 return {dir,inbox,nonceDir,revPath,genesis,initialEnv,bind,publish,publishRev,put,signed,count:()=>readdirSync(nonceDir).filter(x=>x.endsWith('.reservation')).length,close:()=>{configure();rmSync(dir,{recursive:true,force:true});}};
}
const withLab=fn=>async()=>{const f=lab();try{await fn(f)}finally{f.close()}};
async function run(s,requestId='one',opts={}){const principal=opts.principal??P,session=opts.session??S,text=opts.text??TEXT;const x=await cognitiveTurn({text,state:s,principal,session,requestId,now:opts.now??NOW,...opts});assert(verifyLocalTurnReceipt({...x,text,principal,session}));assert.deepEqual(x.result.permissions,{material_action:false,external_execution:false});return x;}
const admitted=x=>{assert.equal(x.result.plan.mode,'ANSWER');assert.match(x.result.answer,/Attributed evidence conflicts: verify before concluding/);};
const denied=x=>assert.equal(x.result.plan.mode,'VERIFY');
test('ROTATION same process consecutive states, same text, new signed tickets, no environment change',withLab(async f=>{
 const s=stateFor();f.publish(s,'first');const a=await run(s);admitted(a);assert.equal(f.count(),1);
 denied(await run(a.state,'second'));assert.equal(f.count(),1);
 f.publish(a.state,'second');const b=await run(a.state,'second');admitted(b);assert.equal(b.state.seq,a.state.seq+1);assert.equal(f.count(),2);assert.equal(sha256(canonical({...process.env})),sha256(canonical(f.initialEnv)));
 denied(await run(s,'again'));assert.equal(f.count(),2);
}));
test('ROTATION actual Session Chat and MCP share rotating trust, request IDs and original A',async()=>{
 const f=lab(new Date().toISOString()),s=stateFor(),v=new StateVault(),rt=createSessionChatRuntime({vault:v,principal:P}),mcp=createMcpRuntime({vault:v,principal:P});
 try{v.commit(P,S,s);f.publish(s,'carrier1');const a=await rt.turn({text:TEXT,session:S,requestId:'carrier1',persist:false});assert.equal(a.status,'PASS_SCOPED');assert.equal(a.answer,a.oneshell.slots.A);assert.equal(a.answer,a.visual.slots.A);assert.equal(v.load(P,S).last.mode,'ANSWER');
 f.publish(v.load(P,S),'carrier2');const b=await mcp.callTool('ikant_turn',{text:TEXT,session:S,requestId:'carrier2'});assert.equal(b.plan.mode,'ANSWER');assert.equal(b.answer,b.oneshell.slots.A);assert.equal((await mcp.callTool('ikant_turn',{text:TEXT,session:S,requestId:'carrier2'})).status,'ALREADY_APPLIED');assert.equal(f.count(),2);assert.equal(sha256(canonical({...process.env})),sha256(canonical(f.initialEnv)));
 }finally{rt.close();f.close()}
});
test('ROTATION scoped address, other principal/session, forged envelope, exact context hash and signatures',withLab(async f=>{
 const s=stateFor();const a=f.publish(s,'one');denied(await run(stateFor('other',S),'other',{principal:'other'}));denied(await run(stateFor(P,'other'),'other',{session:'other'}));assert.equal(f.count(),0);
 const other=stateFor('other',S),b=f.bind(other,TEXT,{principal:'other'});f.put(join(f.inbox,focusContextAddress(b)+'.json'),a.envelope);denied(await run(other,'copied',{principal:'other'}));
 for(const opts of [{badOuter:true},{badInner:'ticket'},{badInner:'consent'},{badInner:'release'},{delivery:{context_sha256:'0'.repeat(64)}},{delivery:{address:'0'.repeat(64)}},{delivery:{source_head:'b'.repeat(40)}},{delivery:{revocation_sha256:'0'.repeat(64)}},{delivery:{expires_at:NOW}},{ticket:{state_seq:s.seq+1}},{ticket:{request_sha256:'0'.repeat(64)}},{consent:{session:'other'}},{release:{source_head:'b'.repeat(40)}}]){f.publish(s,'one',TEXT,opts);denied(await run(s));assert.equal(f.count(),0);}
 f.publish(s,'one');admitted(await run(s));assert.equal(f.count(),1);
}));
test('ROTATION revocation changes invalidate stale delivery; no rollback, equivocation or unrevocation',withLab(async f=>{
 const s=stateFor();const a=f.publish(s,'old');const old=readFileSync(f.revPath);const pre=readOperatorFocusContext(a.b);const witness=readOperatorTrustWitnesses(pre);assert(witness);assert.equal(witness.revocations.check({issuer:'rotation-ticket',nonce:'old'}),false);
 f.publishRev(2,[revNonce('old')]);assert.notEqual(witness.reservation.reserve('rotation-ticket','old'),'RESERVED');assert.equal(f.count(),0);
 denied(await run(s));f.publish(s,'old');denied(await run(s));assert.equal(f.count(),0);
 const latest=readFileSync(f.revPath);f.publishRev(1,[revNonce('old')]);f.publish(s,'fresh');denied(await run(s));f.put(f.revPath,old);f.publish(s,'fresh');denied(await run(s));
 f.publishRev(2,[revNonce('old'),revNonce('other')]);f.publish(s,'fresh');denied(await run(s));
 f.publishRev(3,[]);f.publish(s,'fresh');denied(await run(s));
 f.put(f.revPath,latest);f.publish(s,'fresh');admitted(await run(s));assert.equal(f.count(),1);
}));
test('ROTATION independent genesis, corrupt or missing snapshot, permissions, symlink, mixed config fail closed',withLab(async f=>{
 const s=stateFor(),old=readFileSync(f.revPath);f.publishRev(2,[]);f.publish(s,'one');denied(await run(s));assert.equal(f.count(),0);f.put(f.revPath,old);
 const a=f.publish(s,'one');chmodSync(a.path,0o644);denied(await run(s));chmodSync(a.path,0o600);rmSync(a.path);symlinkSync(f.revPath,a.path);denied(await run(s));rmSync(a.path);f.publish(s,'one');
 process.env.IKANT_FOCUS_CONTEXT_FILE='/not-authorized';denied(await run(s));delete process.env.IKANT_FOCUS_CONTEXT_FILE;
 f.put(f.revPath,{payload:{},signature:'0'.repeat(128)});denied(await run(s));f.put(f.revPath,old);f.publish(s,'one');admitted(await run(s));assert.equal(f.count(),1);
}));
test('ROTATION durable marker prevents downgrade, missing database recovery and changed genesis',withLab(async f=>{
 const s=stateFor();f.publish(s,'first');admitted(await run(s));
 f.publish(s,'next');process.env.IKANT_FOCUS_ROTATION_GENESIS_SHA256='1'.repeat(64);denied(await run(s));process.env.IKANT_FOCUS_ROTATION_GENESIS_SHA256=f.genesis;
 const {envelope}=f.publish(s,'next');const ctx=join(f.dir,'legacy.json');process.env.IKANT_FOCUS_CONTEXT_FILE=ctx;process.env.IKANT_FOCUS_CONTEXT_SHA256=f.put(ctx,envelope.context);process.env.IKANT_FOCUS_REVOCATION_FILE=f.revPath;process.env.IKANT_FOCUS_REVOCATION_SHA256=sha256(readFileSync(f.revPath));delete process.env.IKANT_FOCUS_ROTATION_DIR;delete process.env.IKANT_FOCUS_ROTATION_GENESIS_SHA256;denied(await run(s));
 for(const k of ['IKANT_FOCUS_CONTEXT_FILE','IKANT_FOCUS_CONTEXT_SHA256','IKANT_FOCUS_REVOCATION_FILE','IKANT_FOCUS_REVOCATION_SHA256'])delete process.env[k];process.env.IKANT_FOCUS_ROTATION_DIR=f.inbox;process.env.IKANT_FOCUS_ROTATION_GENESIS_SHA256=f.genesis;
 rmSync(join(f.nonceDir,'rotation.sqlite'));denied(await run(s));assert.equal(f.count(),1);assert(!readdirSync(f.nonceDir).includes('rotation.sqlite'));
}));
function child(s){const core=new URL('../src/core.mjs',import.meta.url).href;const code=`import {cognitiveTurn} from ${JSON.stringify(core)}; const x=await cognitiveTurn({text:${JSON.stringify(TEXT)},state:JSON.parse(process.argv[1]),principal:${JSON.stringify(P)},session:${JSON.stringify(S)},now:${JSON.stringify(NOW)},requestId:'one'});console.log(x.result.plan.mode)`;
 return new Promise((resolve,reject)=>{const c=spawn(process.execPath,['--input-type=module','-e',code,JSON.stringify(s)],{env:{...process.env}});let out='',err='';c.stdout.on('data',x=>out+=x);c.stderr.on('data',x=>err+=x);c.on('error',reject);c.on('exit',code=>code===0?resolve(out.trim()):reject(Error(err)));});}
test('ROTATION concurrent processes and restart share revocation watermark and replay reservation',withLab(async f=>{
 const s=stateFor();f.publish(s,'concurrent');const out=await Promise.all(Array.from({length:6},()=>child(s)));assert.equal(out.filter(x=>x==='ANSWER').length,1);assert.equal(out.filter(x=>x==='VERIFY').length,5);assert.equal(await child(s),'VERIFY');assert.equal(f.count(),1);
 const old=readFileSync(f.revPath);f.publishRev(2,[revNonce('revoked')]);f.publish(s,'revoked');assert.equal(await child(s),'VERIFY');f.put(f.revPath,old);f.publish(s,'new');assert.equal(await child(s),'VERIFY');assert.equal(f.count(),1);
}));
// Real ingress processes use the actual checkout identity; the signer is a
// separate laboratory owner. Only verified receipt digests/sequence are needed
// to prepare a subsequent context: no request grants, state export or restart.
const ROOT=fileURLToPath(new URL('../',import.meta.url));
function checkout(){const dir=mkdtempSync(join(tmpdir(),'canary-rotation-source-'));const git=(...args)=>execFileSync('git',args,{cwd:dir,encoding:'utf8',stdio:['ignore','pipe','pipe']}).trim();try{cpSync(join(ROOT,'src'),join(dir,'src'),{recursive:true});for(const path of SOURCE_FILES.filter(p=>!p.startsWith('src/'))){mkdirSync(dirname(join(dir,path)),{recursive:true});copyFileSync(join(ROOT,path),join(dir,path));}git('init','-q');git('add','--force','.');git('-c','user.name=Synthetic Lab','-c','user.email=synthetic@example.invalid','-c','commit.gpgsign=false','commit','-qm','Synthetic source identity, not a release');return {dir,head:git('rev-parse','HEAD'),close:()=>rmSync(dir,{recursive:true,force:true})};}catch(e){rmSync(dir,{recursive:true,force:true});throw e;}}
const rows=[{claimId:'beta',statement:CLAIM,sourceId:'beta-source',sourceType:'document',relation:'SUPPORT'},{claimId:'alpha',statement:'Case Alpha shows a disputed operational record',sourceId:'alpha-source',sourceType:'document',relation:'CONTRADICT'}];
const k2=rows.map((data,i)=>({event:'k2_command',action:'ADD_EVIDENCE',data,session:S,requestId:'seed-'+i,ack:'CALLER_REQUESTED_LOCAL_HYPOTHESIS_ONLY'}));
async function k2State(){configure();const rt=createSessionChatRuntime();try{for(const r of k2)assert.equal((await rt.command(r)).status,'PASS_SCOPED');return rt.vault.load('session-chat-local',S);}finally{rt.close();}}
const nextBinding=(r,principal,now)=>({principal,session:S,claimId:'beta',requestSha256:sha256(TEXT),stateSha256:r.state_sha256,stateSeq:r.seq,now});
function live(r,argv,env=process.env){const c=spawn(process.execPath,argv,{cwd:r.dir,env:{...env},stdio:['pipe','pipe','pipe']});const done=once(c,'close');let err='';c.stderr.on('data',x=>err+=x);const rd=createInterface({input:c.stdout})[Symbol.asyncIterator]();return {c,send:x=>c.stdin.write(JSON.stringify(x)+'\n'),next:async()=>{const v=await rd.next();assert(!v.done,err);return JSON.parse(v.value);},end:async()=>{c.stdin.end();assert.equal((await done)[0],0,err);},stop:()=>{if(c.exitCode===null)c.kill();}};}
for(const mode of ['--run','--host-ingress','--host-language'])test('ROTATION actual persistent Node '+mode+' receives two live operator deliveries', {timeout:20000},async()=>{
 const s=await k2State(),r=checkout(),now=new Date().toISOString(),f=lab(now,r.head),principal='session-chat-local';let proc;
 try{f.publish(s,'first',TEXT,{principal});process.env.IKANT_DIARY_AUTO_ENABLED='0';proc=live(r,['src/session-bootstrap.mjs',mode,r.head]);const start=await proc.next();assert.equal(start.status,'PASS_SCOPED');assert.equal(start.expected_head,r.head);
 if(mode==='--host-language'){proc.send({event:'diary_opt_out',session:S,ack:'CALLER_REQUESTED_NO_DIARY'});assert.equal((await proc.next()).status,'OPTED_OUT');}
 for(const a of k2){proc.send(a);assert.equal((await proc.next()).status,'PASS_SCOPED');}
 for(let i=0;i<2;i++){
  const requestId='live'+i;proc.send({...(mode==='--host-language'?{event:'turn'}:{}),text:TEXT,session:S,requestId,persist:false});let a=await proc.next();
  if(mode==='--host-language'){assert.equal(a.event,'host_language_request');assert.equal(a.source_head,r.head);assert.equal(f.count(),i+1);proc.send({event:'host_completion',requestId,challenge:a.challenge,prompt_sha256:a.prompt_sha256,answer:'Attributed evidence conflicts: verify before concluding. The claim is not independently verified.'});a=await proc.next();}
  assert.equal(a.status,'PASS_SCOPED');const receipt=a.owner_receipt??a.receipt;assert.equal(receipt.request_id,requestId);assert.equal(receipt.answer_sha256,sha256(a.oneshell.slots.A));assert.equal(a.oneshell.slots.A,a.visual.slots.A);assert.equal(f.count(),i+1);
  if(mode==='--host-language')assert.equal((await proc.next()).status,'DOCUMENT_NOT_CREATED');
  if(i===0)f.publish(null,'second',TEXT,{binding:nextBinding(receipt,principal,now)});
 }
 await proc.end();
 }finally{proc?.stop();f.close();r.close();}
});
test('ROTATION actual persistent MCP STDIO process, second ticket from receipt', {timeout:20000},async()=>{
 const r=checkout(),now=new Date().toISOString(),f=lab(now,r.head),s=stateFor();let proc;
 try{f.publish(s,'first');process.env.IKANT_PRINCIPAL=P;proc=live(r,['src/server.mjs','stdio']);const rpc=(name,args,id)=>({jsonrpc:'2.0',id,method:'tools/call',params:{name,arguments:args}});
 for(const [i,row] of rows.entries()){proc.send(rpc('ikant_evidence',{...row,session:S},i+1));assert((await proc.next()).result);}
 for(let i=0;i<2;i++){proc.send(rpc('ikant_turn',{text:TEXT,session:S,requestId:'stdio'+i},i+3));const x=(await proc.next()).result.structuredContent;assert.equal(x.plan.mode,'ANSWER');assert.equal(x.answer,x.oneshell.slots.A);assert.equal(f.count(),i+1);if(i===0)f.publish(null,'second',TEXT,{binding:nextBinding(x.receipt,P,now)});}
 await proc.end();
 }finally{proc?.stop();f.close();r.close();}
});
for(const mode of ['http','m2'])test('ROTATION native authenticated '+mode+' two turns, cross-subject rejection and receipt binding', {timeout:20000},async()=>{
 const now=new Date().toISOString(),f=lab(now),s=stateFor(),token='synthetic-rotation-token-'+sha256(now),v=mode==='m2'?new StateVault():null;let h;
 try{f.publish(s,'first');if(mode==='m2'){v.commit(P,S,s);h=runM2Loopback({vault:v,verifyAccessToken:t=>t===token?{principal:P,scopes:['ikant:turn']}:null});}else{h=runHttp({principal:P,token});h.runtime.vault.commit(P,S,s);}await once(h.server,'listening');
 const url='http://127.0.0.1:'+h.server.address().port+'/mcp',meta={'io.modelcontextprotocol/protocolVersion':M2_PROTOCOL_VERSION,'io.modelcontextprotocol/clientCapabilities':{},'io.modelcontextprotocol/clientInfo':{name:'synthetic-lab',version:'1'}};
 async function send(i,auth=token){const body={jsonrpc:'2.0',id:i+1,method:'tools/call',params:{name:'ikant_turn',arguments:{text:TEXT,session:S,requestId:'net'+i},...(mode==='m2'?{_meta:meta}:{})}};return fetch(url,{method:'POST',headers:{Authorization:'Bearer '+auth,'Content-Type':'application/json',Accept:'application/json, text/event-stream','MCP-Protocol-Version':mode==='m2'?M2_PROTOCOL_VERSION:MCP_PROTOCOL_VERSION,...(mode==='m2'?{'Mcp-Method':'tools/call','Mcp-Name':'ikant_turn'}:{})},body:JSON.stringify(body)});}
 assert.equal((await send(0,'wrong')).status,401);assert.equal(f.count(),0);
 for(let i=0;i<2;i++){const res=await send(i);assert.equal(res.status,200);const x=(await res.json()).result.structuredContent;if(mode==='m2')assert.equal(x.status,'PASS_SCOPED');else assert.equal(x.plan.mode,'ANSWER');assert.match(x.answer,/Attributed evidence conflicts: verify before concluding/);assert.equal((v??h.runtime.vault).load(P,S).last.mode,'ANSWER');assert.equal(f.count(),i+1);if(i===0)f.publish(null,'second',TEXT,{binding:nextBinding(x.receipt,P,now)});}
 const replay=await send(1);assert.equal((await replay.json()).result.structuredContent.status,'ALREADY_APPLIED');assert.equal(f.count(),2);
 }finally{if(h)await new Promise(r=>h.server.close(r));else v?.close();f.close();}
});
test('ROTATION expiry at reservation, corrupt signed revocation, absent grant and rollback do not admit',withLab(async f=>{
 const s=stateFor();const q=f.publish(s,'expiry',TEXT,{delivery:{expires_at:until(NOW,300)}});const w=readOperatorTrustWitnesses(readOperatorFocusContext(q.b));assert(w);await new Promise(r=>setTimeout(r,350));assert.notEqual(w.reservation.reserve('rotation-ticket','expiry'),'RESERVED');assert.equal(f.count(),0);
 const current=readFileSync(f.revPath);f.publishRev(2,[]);const forged=JSON.parse(readFileSync(f.revPath));forged.signature='0'.repeat(128);f.put(f.revPath,forged);f.publish(s,'fresh');denied(await run(s));assert.equal(f.count(),0);
 f.put(f.revPath,current);f.publish(s,'fresh');process.env.IKANT_FOCUS_CANARY_ENABLED='0';denied(await run(s));process.env.IKANT_FOCUS_CANARY_ENABLED='1';process.env.IKANT_FOCUS_CANARY_OPERATOR_ACK='NO';denied(await run(s));process.env.IKANT_FOCUS_CANARY_OPERATOR_ACK='REVIEWED_RELEASE_APPROVED';
 for(const mode of ['OFF','SHADOW']){process.env.IKANT_FOCUS_MODE=mode;denied(await run(s));assert.equal(f.count(),0);}process.env.IKANT_FOCUS_MODE='CANARY';admitted(await run(s));assert.equal(f.count(),1);
}));
test('ROTATION Render actual local edge preserves sealed and text-only boundary; no hidden evidence seed',async()=>{
 const now=new Date().toISOString(),f=lab(now),issuer='https://rotation-issuer.example.test',host='ikant-rotation.example.test',audience='https://'+host+'/mcp',subject='synthetic-field',principal='m2_'+sha256(issuer+'\0'+subject).slice(0,56),keys=generateKeyPairSync('ed25519'),keyId='rotation-key';let app;
 try{
  const s=stateFor(principal,S);f.publish(s,'remote-seeded-ticket',TEXT,{principal});
  const cfg={PORT:'0',RENDER_EXTERNAL_HOSTNAME:host,RENDER_GIT_REPO_SLUG:'Luke883i/iKant-EDU',RENDER_GIT_BRANCH:'main',IS_PULL_REQUEST:'false',RENDER_GIT_COMMIT:HEAD,IKANT_RENDER_EXPECTED_HEAD:HEAD,IKANT_RENDER_MCP_MODE:'gated',IKANT_RENDER_OPERATOR_ACK:'EXTERNAL_REVIEW_REQUIRED_AND_ACCEPTED_BY_OPERATOR',IKANT_RENDER_TOKEN_ISSUER:issuer,IKANT_RENDER_TOKEN_AUDIENCE:audience,IKANT_RENDER_TOKEN_KEY_ID:keyId,IKANT_RENDER_TOKEN_PUBLIC_KEY_B64:Buffer.from(keys.publicKey.export({type:'spki',format:'pem'})).toString('base64')};
  const b64=x=>Buffer.from(JSON.stringify(x)).toString('base64url'),seconds=Math.floor(Date.now()/1000),h=b64({alg:'EdDSA',typ:'at+jwt',kid:keyId}),p=b64({iss:issuer,aud:audience,sub:subject,iat:seconds-2,nbf:seconds-2,exp:seconds+240,scope:'ikant:turn'}),token=h+'.'+p+'.'+sign(null,Buffer.from(h+'.'+p),keys.privateKey).toString('base64url');
  const send=(method,params={},bearer=token)=>new Promise((resolve,reject)=>{const body=JSON.stringify({jsonrpc:'2.0',id:1,method,params:{...params,_meta:{'io.modelcontextprotocol/protocolVersion':M2_PROTOCOL_VERSION,'io.modelcontextprotocol/clientCapabilities':{}}}});const req=httpRequest({hostname:'127.0.0.1',port:app.server.address().port,path:'/mcp',method:'POST',headers:{Host:host,Authorization:'Bearer '+bearer,'Content-Type':'application/json',Accept:'application/json, text/event-stream','Mcp-Protocol-Version':M2_PROTOCOL_VERSION,'Mcp-Method':method,...(method==='tools/call'?{'Mcp-Name':params.name}:{})}},res=>{const out=[];res.on('data',x=>out.push(x));res.on('end',()=>{const text=Buffer.concat(out).toString('utf8');resolve({status:res.statusCode,body:text?JSON.parse(text):null});});});req.on('error',reject);req.end(body);});
  app=await startRenderIngress({env:{PORT:'0'}});assert.equal((await send('tools/list')).status,503);await app.close();app=null;
  app=await startRenderIngress({env:cfg});assert.equal((await send('tools/list',{},'bad')).status,401);const tools=(await send('tools/list')).body.result.tools;assert.deepEqual(tools.map(x=>x.name),['ikant_turn']);assert.equal((await send('tools/call',{name:'ikant_evidence',arguments:{...rows[0],session:S}})).status,404);
  assert.notEqual((await send('tools/call',{name:'ikant_turn',arguments:{text:'In model lab, service depends on supplier.',requestId:'bad',session:S,remember:true}})).status,200);
  const actual=await send('tools/call',{name:'ikant_turn',arguments:{text:TEXT,requestId:'render',session:S}});assert.equal(actual.status,200);assert.equal(actual.body.result.structuredContent.status,'PASS_SCOPED');assert.equal(f.count(),0);
 }finally{if(app)await app.close();f.close()}
});
