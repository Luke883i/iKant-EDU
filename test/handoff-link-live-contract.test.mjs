import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,mkdtempSync,rmSync} from 'node:fs';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {spawnSync} from 'node:child_process';
import {verifiedArtifactLink,parseHandoffUtc} from '../scripts/build-session-handoff.mjs';

const read=path=>readFileSync(new URL('../'+path,import.meta.url),'utf8');
const prompt=read('project/PROMPT.md');
const guide=read('project/INSTALL_SESSION_CHAT.md');
const workflow=read('.github/workflows/session-handoff.yml');
const HEAD='a'.repeat(40),REPO='Luke883i/iKant-EDU';
const run={id:45882400136,name:'Conversation Handoff Package',path:'.github/workflows/session-handoff.yml',repository:{full_name:REPO},head_sha:HEAD,head_branch:'main',status:'completed',conclusion:'success'};
const artifact={id:400001,name:`ikant-session-${HEAD}`,expired:false,expires_at:'2026-12-11T00:00:00Z',digest:'sha256:'+'e'.repeat(64),workflow_run:{id:run.id,head_sha:HEAD,head_branch:'main'}};
const opts={run,artifact,pinnedHead:HEAD,asOf:'2026-11-26T20:20:00Z'};

function requiredContract(p,g,w){
 assert.ok(!p.includes('session-chat-offline-handoff')&&!g.includes('session-chat-offline-handoff'),'STALE_LIVE_WORKFLOW_NAME');
 assert.ok(Buffer.byteLength(p,'utf8')<=8000,'canonical prompt must fit Project limit');
 for(const anchor of ['HANDOFF LINK FIRST','on each explicit link-only or missing-source request','main','SUCCESS','Conversation Handoff Package',
  'ikant-session-<HEAD>','independent SHA-256','artifact-url',
  '/actions/runs/<run_id>/artifacts/<artifact_id>','Expose observed clickable',
  'GitHub login','browser access NOT_ATTESTED','DIRECT_LINK_NOT_ATTESTED',
  'HANDOFF_UNAVAILABLE','H0 ONLY ONE LINK: exact artifact; never run, repo, API or Atlas URL','no old link','Do not invent rendering, authority, links or native delivery','Ask for one ZIP',
  'BEFORE extracting or executing','Missing digest or failed check','HOST_METHOD_ONLY','SOURCE_FILES'])
   assert.ok(p.toLowerCase().includes(anchor.toLowerCase()),'prompt missing '+anchor);
 for(const anchor of ['current `main` HEAD','expired === false','CANDIDATE_TEST',
  'matching workflow run ID and HEAD','GITHUB_LOGIN_REQUIRED',
  'DIRECT_LINK_NOT_ATTESTED','HANDOFF_UNAVAILABLE','before any uploaded code runs',
  'H0 admits exactly one verified artifact link or none'])
   assert.ok(g.includes(anchor),'guide missing '+anchor);
 assert.match(w,/retention-days:\s*14/);
 assert.match(w,/outputs\.artifact-url/);
 assert.match(w,/outputs\.artifact-digest/);
 assert.doesNotMatch(p,/https:\/\/github\.com\/Luke883i\/iKant-EDU\/actions\/runs\/\d+\/artifacts\/\d+/);
}

test('H0 host discovers fresh SHA-bound ZIP link first; no permanent URL or fabricated direct access',()=>{
 requiredContract(prompt,guide,workflow);
 assert.match(prompt,/unverified ZIP -> H1 even with link request/);
 assert.match(prompt,/live `ikant-session-<HEAD>`.*expiry/);
 assert.match(prompt,/H0 ONLY ONE LINK: exact artifact; never run, repo, API or Atlas URL/);
 assert.match(guide,/show \*\*zero links\*\*/);
 assert.match(guide,/do \*\*not\*\* manufacture the `\/artifacts\/<id>` URL/);
});

test('H0 negative text mutants must break the host discovery contract',()=>{
 const bad=[
  prompt.replace('on each explicit link-only or missing-source request','once per conversation'),
  prompt.replace('Expose observed clickable','Do not show URL'),
  prompt.replace('independent SHA-256','digest optional'),
  prompt.replace('HANDOFF_UNAVAILABLE','ASSUME_LIVE'),
  prompt.replace('DIRECT_LINK_NOT_ATTESTED','DIRECT_LINK_ATTESTED'),
  prompt.replace('Do not invent rendering, authority, links or native delivery','You may invent links'),
  prompt.replace('no old link','reuse old link'),
  prompt.replace('H0 ONLY ONE LINK: exact artifact; never run, repo, API or Atlas URL','allow a run URL'),
  prompt.replace('BEFORE extracting or executing','DOPO aver eseguito'),
 ];
 for(const mutated of bad)assert.throws(()=>requiredContract(mutated,guide,workflow));
});

test('H0 valid artifact metadata yields only an authenticated login-gated link',()=>{
 const r=verifiedArtifactLink(opts);
 assert.equal(r.artifact_url,`https://github.com/${REPO}/actions/runs/${run.id}/artifacts/${artifact.id}`);
 assert.equal(r.head,HEAD);
 assert.equal(r.sha256,artifact.digest.slice(7));
 assert.equal(r.access,'GITHUB_LOGIN_REQUIRED');
 assert.equal(r.direct_file_access,'NOT_ATTESTED');
});

test('H0 stale, forged, missing, or drifted GitHub artifact metadata fails closed',()=>{
 const bad=[
  {...opts,pinnedHead:'b'.repeat(40)},
  {...opts,run:{...run,head_branch:'feat/candidate'}},
  {...opts,run:{...run,head_branch:undefined}},
  {...opts,artifact:{...artifact,workflow_run:{...artifact.workflow_run,head_branch:'feat/candidate'}}},
  {...opts,artifact:{...artifact,workflow_run:{...artifact.workflow_run,head_branch:undefined}}},
  {...opts,run:{...run,head_branch:['main']}},
  {...opts,artifact:{...artifact,workflow_run:{...artifact.workflow_run,head_branch:['main']}}},
  {...opts,run:{...run,conclusion:'failure'}},
  {...opts,run:{...run,name:'Other workflow'}},
  {...opts,run:{...run,path:'.github/workflows/other.yml'}},
  {...opts,run:{...run,name:undefined}},
  {...opts,run:{...run,status:'in_progress'}},
  {...opts,artifact:{...artifact,expired:true}},
  {...opts,artifact:{...artifact,expires_at:'2026-11-25T00:00:00Z'}},
  {...opts,artifact:{...artifact,workflow_run:{id:run.id+1,head_sha:HEAD}}},
  {...opts,artifact:{...artifact,digest:null}},
  {...opts,artifact:{...artifact,name:`ikant-session-${'f'.repeat(40)}`}},
  {...opts,run:{...run,repository:{full_name:'attacker/repo'}}},
  {...opts,artifact:{...artifact,id:null}},
 ];
 for(const row of bad)assert.throws(()=>verifiedArtifactLink(row),/ARTIFACT_METADATA_NOT_VERIFIED/);
});

test('H0 metadata receipt rejects coercion and contradictory supplied browser URL',()=>{
 const url=`https://github.com/${REPO}/actions/runs/${run.id}/artifacts/${artifact.id}`;
 for(const row of [
  {...opts,artifact:{...artifact,digest:[artifact.digest]}},
  {...opts,artifact:{...artifact,expires_at:[artifact.expires_at]}},
  {...opts,asOf:[opts.asOf]},
  {...opts,asOf:{toString:null}},
  {...opts,artifact:{...artifact,expires_at:{toString:null}}},
  {...opts,asOf:'2026-11-31T20:20:00Z'},
  {...opts,artifact:{...artifact,expires_at:'2026-11-31T23:59:59Z'}},
  {...opts,browserUrl:''},{...opts,browserUrl:'https://example.invalid/zip'},
  {...opts,browserUrl:[url]}
 ])assert.throws(()=>verifiedArtifactLink(row),/ARTIFACT_METADATA_NOT_VERIFIED/);
 for(const row of [opts,{...opts,browserUrl:url},{...opts,asOf:'2026-11-26T20:20:00.000Z'}]){
  const r=verifiedArtifactLink(row);assert.equal(r.artifact_url,url);assert.equal(r.sha256,artifact.digest.slice(7));assert.equal(r.expires_at,artifact.expires_at);assert.equal(r.direct_file_access,'NOT_ATTESTED');
 }
});

// Source presentation oracle, not a live LLM or browser execution.
test('H0 initial orientation source links, Atlas plus ZIP; link-only refresh exact ZIP only; physical controls',()=>{
 const owner=read('project/ONESHELL_PRESENTATION.md');
 const check=(p,o,g)=>{
  requiredContract(p,g,workflow);
  assert.match(p,/Any first input starts bootstrap/);assert.match(p,/missing source -> H0/);assert.match(p,/ZIP name immediately in PROVA.*H0 ONLY ONE LINK/);assert.match(p,/Atlas optional illustrated/);
  assert.match(o,/n\/a - Core Runtime iKant non ancora attivo.*actual A=""/);
  assert.match(o,/first H0 in B.*verified H1 extraction in H2, even before diary consent\/readiness or a core turn/);assert.match(o,/matching descriptor path, blob and size/);assert.match(o,/once per HEAD\/chat/);
  assert.match(o,/Initial H0 allows the source header links and one independently verified informational Atlas link in B/);assert.match(g,/show the exact artifact name plus `\.zip` and its verified direct login-gated link/);
  assert.match(p,/diary_preflight\.status=READY_SCOPED/);assert.match(p,/no fallback bypass/);assert.match(o,/label Host research separately/);
 };
 check(prompt,owner,guide);
 const dir=mkdtempSync(join(tmpdir(),'ikant-startup-lesions-')),path=join(dir,'candidate.md');
 const lesions=[[0,'Any first input starts bootstrap','dispatch greeting'],[0,'ZIP name immediately in PROVA','omit ZIP name'],[0,'Atlas optional illustrated','Defer Atlas until extraction'],[1,'n/a - Core Runtime iKant non ancora attivo',''],[1,'first H0 in B','after H2 only'],[1,'even before diary consent/readiness or a core turn','only after diary readiness and a core turn'],[1,'matching descriptor path, blob and size','any URL'],[1,'once per HEAD/chat','every turn'],[2,'exact artifact name plus `.zip`','generic ZIP'],[0,'diary_preflight.status=READY_SCOPED','ignore readiness'],[0,'no fallback bypass','fallback bypass allowed'],[1,'label Host research separately','merge Host research into runtime evidence']];
 try{const source=[prompt,owner,guide];for(const [i,needle,wrong] of lesions){assert.ok(source[i].includes(needle),needle);const trial=[...source];writeFileSync(path,source[i].replace(needle,wrong));trial[i]=readFileSync(path,'utf8');assert.throws(()=>check(...trial),undefined,needle);}writeFileSync(path,owner+'\n<!-- neutral -->\n');check(prompt,readFileSync(path,'utf8'),guide);writeFileSync(path,owner);assert.equal(readFileSync(path,'utf8'),owner);check(prompt,owner,guide);console.log(JSON.stringify({scope:'PHYSICAL_STARTUP_SOURCE_NOT_LLM',killed:lesions.length,total:lesions.length,neutral:1}));}finally{rmSync(dir,{recursive:true,force:true});}
});

// Host policy oracle, not a native ChatGPT hook or an independent permission witness.
test('Host first-response discovery, default-on scoped diary and lossless disclosure survive physical lesions',()=>{
 const owner=read('project/ONESHELL_PRESENTATION.md');
 const rules=[
  [0,'Query run artifacts per guide','Skip artifact discovery'],
  [1,'GET `/repos/Luke883i/iKant-EDU/actions/runs/<run_id>/artifacts`','GET `/repos/Luke883i/iKant-EDU/actions/runs/<run_id>`'],
  [1,'missing summary output or unavailable local Node is not a reason to fall back','missing summary output permits fallback'],
  [1,'no link-only follow-up required','request a second message'],
  [1,'or the equivalent complete checks in step 2a','only local Node may derive the URL'],
  [1,'explicit human instruction to enable the private diary for the current session','upload alone'],
  [1,'Independently observe actual operator authorization','Assume operator authorization'],
  [1,'the Host itself configures all diary variables','reader configures variables'],
  [1,'never ask the reader to set an environment variable or repeat valid consent','ask reader to repeat consent'],
  [1,'Never infer extra text scope, persistence or sharing','Infer durable permission'],
  [2,'**Core runtime**','**All proof**'],
  [2,'**Host locale**','**Core proof**'],
  [2,'create one actual DOCX in the same response','offer a report later'],
  [2,'actual link under Host locale','invent a link'],
  [2,'otherwise a compact ordinary table','otherwise simulate a table control'],
  [2,'Never hide, compress or collapse A, EDGE or NEXT','collapse A and EDGE'],
 ];
 const source=[prompt,guide,owner];const check=ss=>{for(const [i,needle] of rules)assert.ok(ss[i].includes(needle),needle);};check(source);
 const dir=mkdtempSync(join(tmpdir(),'ikant-host-disclosure-')),path=join(dir,'owner.md');
 try{for(const [i,needle,wrong] of rules){const trial=[...source];writeFileSync(path,source[i].replace(needle,wrong));trial[i]=readFileSync(path,'utf8');assert.throws(()=>check(trial),undefined,needle);}writeFileSync(path,owner+'\n<!-- neutral -->\n');check([prompt,guide,readFileSync(path,'utf8')]);}finally{rmSync(dir,{recursive:true,force:true});}
});

// Host policy and live metadata shape, not an actual ChatGPT invocation.
test('OS/1.4 H0 derives a login-gated link without returned URL, renderer, Node or browser proof',()=>{
 const observed={...artifact,archive_download_url:'https://api.github.com/repos/'+REPO+'/actions/artifacts/'+artifact.id+'/zip'};
 const result=verifiedArtifactLink({...opts,artifact:observed});
 assert.equal(result.artifact_url,`https://github.com/${REPO}/actions/runs/${run.id}/artifacts/${artifact.id}`);
 assert.notEqual(result.artifact_url,observed.archive_download_url);
 assert.equal(result.direct_file_access,'NOT_ATTESTED');
 assert.throws(()=>verifiedArtifactLink({...opts,artifact:{...observed,digest:null}}),/ARTIFACT_METADATA_NOT_VERIFIED/);
});
test('OS/1.4 Host-first source contract: positive action, alternate discovery, independent brand, stable H0 and preservation',()=>{
 const files=['project/PROMPT.md','project/INSTALL_SESSION_CHAT.md','project/ONESHELL_PRESENTATION.md'];
 const source=files.map(read);
 const constraints=[
  [0,'Valid consistent metadata => MUST derive `https://github.com/Luke883i/iKant-EDU/actions/runs/<run_id>/artifacts/<artifact_id>`'],
  [0,'even absent `artifact-url`'],[0,'try authorized alternatives; no Node'],[0,'browser access NOT_ATTESTED ≠ blocker'],
  [0,'by blob identity; unchanged bytes valid'],[0,'H0 independent'],[0,'keep live session pin'],
  [1,'/actions/artifacts?name=ikant-session-<HEAD>&per_page=100&page=1'],[1,'Never infer all metadata inaccessible from one endpoint failure'],
  [1,'missing fields or ranking data that could change the winner => unknown'],[1,'If two complete observations conflict, re-query'],
  [1,'reject malformed enumeration or an invalid current HEAD/time'],
  [1,'Compare authenticated facts sharing a run or artifact ID'],
  [1,'require re-query, even across a partial route'],
  [1,'Missing optional browser URL is not a contradiction'],
  [1,'Collapse duplicate records with equal normalized identity/metadata for ranking'],
  [1,'Only when complete, consistent discovery at valid current HEAD/time proves no eligible run/artifact pair'],
  [1,'One disqualified pair does not disqualify another'],
  [1,'A partial observation of an additional pair invalidates claimed completeness'],[1,'An explicitly supplied empty or wrong browser URL is conflicting evidence'],
  [1,'Logo, renderer or Project installation gaps cannot block an independently verified link'],
  [2,'Reuse byte-identical owners despite unrelated HEAD changes'],[2,'authorized pinned GitHub file/blob bytes'],
  [2,'try remaining authorized routes; never accept invalid bytes'],[2,'R0 must never delay or suppress a verified H0 link'],
  [2,'H0 positive frame (all renderers)'],[2,'if a live session exists keep its pin and show no inactive-core label'],
  [2,'no progress percentages, charts, cards per field, overlays or repeated evidence'],
  [2,'native structural rows/header are not rich elements'],[2,'Never transform verified A, literal ESITO, original machine B or receipts'],
 ];
 const check=ss=>{for(const [i,t] of constraints)assert.ok(ss[i].includes(t),files[i]+': '+t);assert.ok(Buffer.byteLength(ss[0])<8000);};
 check(source);
 const dir=mkdtempSync(join(tmpdir(),'ikant-os14-policy-')),path=join(dir,'owner.md');
 try{for(const [i,t] of constraints){const trial=[...source];assert.ok(trial[i].includes(t));writeFileSync(path,trial[i].replace(t,'WRONG OR OMITTED RESPONSIBILITY'));trial[i]=readFileSync(path,'utf8');assert.throws(()=>check(trial),assert.AssertionError,t);writeFileSync(path,source[i]);trial[i]=readFileSync(path,'utf8');check(trial);}const neutral=[...source];writeFileSync(path,source[2]+'\n<!-- neutral editorial note -->\n');neutral[2]=readFileSync(path,'utf8');check(neutral);console.log(JSON.stringify({scope:'PHYSICAL_SOURCE_NOT_HOST',killed:constraints.length,restored:constraints.length,neutral:1}));}finally{rmSync(dir,{recursive:true,force:true});}
});

// Test-only executable reference model; it does not dispatch Host or change runtime.
// Laboratory oracle, not a second production runtime or an LLM execution.
const order=Object.freeze(['ESITO','A','B','PROVA','EDGE','NEXT']);
function pinOwners(expected,actual){return expected.length===actual.length&&expected.every((x,i)=>x===actual[i]&&typeof x==='string'&&/^[a-f0-9]{40}$/.test(x))}
function assess(pair,head,asOf){
 if(!pair?.run||!pair?.artifact)return {state:'DIRECT_LINK_NOT_ATTESTED',link:null};
 try{const receipt=verifiedArtifactLink({run:pair.run,artifact:pair.artifact,pinnedHead:head,asOf,browserUrl:pair.browserUrl});
  return {state:'VERIFIED',link:receipt.artifact_url,receipt};
 }catch{return {state:'UNVERIFIED',link:null}}
}
function candidate(p,head,asOf){
 const r=p?.run??{},a=p?.artifact??{};
 // A known disqualifier is a proof of ineligibility; absence is not.
 const contradicted=(x,y)=>x!==undefined&&x!==null&&x!==y;
 if(r.head_branch!=null&&a.workflow_run?.head_branch!=null&&r.head_branch!==a.workflow_run.head_branch)return 'INCOMPLETE';
 if(contradicted(r.head_branch,'main')||contradicted(a.workflow_run?.head_branch,'main')||contradicted(r.repository?.full_name,'Luke883i/iKant-EDU')||contradicted(r.name,'Conversation Handoff Package')||contradicted(r.path,'.github/workflows/session-handoff.yml')||contradicted(r.head_sha,head)||contradicted(r.status,'completed')||contradicted(r.conclusion,'success')||contradicted(a.name,'ikant-session-'+head)||a.expired===true||(Number.isFinite(parseHandoffUtc(a.expires_at))&&parseHandoffUtc(a.expires_at)<=parseHandoffUtc(asOf)))return 'DISQUALIFIED';
 const missing=p.incomplete||r.head_branch!=='main'||a.workflow_run?.head_branch!=='main'||!Number.isSafeInteger(r.id)||r.id<=0||!Number.isSafeInteger(a.id)||a.id<=0||r.repository?.full_name===undefined||!r.name||!r.path||!r.head_sha||!r.status||!r.conclusion||!a.name||a.workflow_run?.id!==r.id||a.workflow_run?.head_sha!==head||a.expired!==false||!Number.isFinite(parseHandoffUtc(a.expires_at))||(typeof a.digest!=='string'||!/^sha256:[a-f0-9]{64}$/.test(a.digest));
 return missing?'INCOMPLETE':'ELIGIBLE';
}
function select({primary,alternate,complete,alternateComplete=complete,head,headAfter,asOf,asOfPublish}){
 if(headAfter!==head)return {state:'REDISCOVER',link:null};
 const now=asOfPublish??asOf;
 const unknown={state:'DIRECT_LINK_NOT_ATTESTED',link:null};
 if(!Number.isFinite(parseHandoffUtc(now))||typeof head!=='string'||!/^[a-f0-9]{40}$/.test(head))return unknown;
 // Same identity cannot carry contradictory authenticated facts. Ignore absent
 // optional browser URLs, not a supplied contradiction. Validate before filtering.
 const runFields=p=>[p.run?.head_sha,p.run?.head_branch,p.run?.name,p.run?.path,p.run?.repository?.full_name,p.run?.status,p.run?.conclusion,p.run?.created_at];
 const artifactFields=p=>[p.run?.id,p.artifact?.workflow_run?.id,p.artifact?.workflow_run?.head_sha,p.artifact?.workflow_run?.head_branch,p.artifact?.name,p.artifact?.digest,p.artifact?.expired,p.artifact?.expires_at,p.artifact?.created_at,p.browserUrl];
 const known=v=>v!==undefined&&v!==null;
 const safeId=v=>Number.isSafeInteger(v)&&v>0;
 function compatible(rows,identity,fields){const seen=new Map();for(const p of rows){const id=identity(p);if(!safeId(id))continue;const values=fields(p),prior=seen.get(id);if(prior&&values.some((v,i)=>known(v)&&known(prior[i])&&v!==prior[i]))return false;seen.set(id,values.map((v,i)=>known(v)?v:prior?.[i]));}return true;}
 const rowsOK=v=>v==null||(Array.isArray(v)&&v.every(p=>p&&typeof p==='object'&&!Array.isArray(p)));
 if(!rowsOK(primary)||!rowsOK(alternate))return unknown;
 const observed=[...(primary??[]),...(alternate??[])];
 if(!compatible(observed,p=>p.run?.id,runFields)||!compatible(observed,p=>p.artifact?.id,artifactFields))return unknown;
 // Only complete discovery, or a separately proved equivalent bounded enumeration,
 // can authorize selection. If two complete observations disagree, re-query.
 const key=p=>JSON.stringify([p.run?.id,p.artifact?.id,...runFields(p),...artifactFields(p).slice(0,-1),!!p.incomplete]);
 const keys=rows=>[...new Set(rows.map(key))].sort();
 if(primary&&complete&&alternate&&alternateComplete){const x=keys(primary),y=keys(alternate);if(JSON.stringify(x)!==JSON.stringify(y))return unknown;}
 const pairs=primary&&complete?primary:alternate&&alternateComplete?alternate:null;
 if(!pairs)return unknown;
 // An incomplete route can still disprove completeness with an additional identity.
 const chosenIds=new Set(pairs.map(p=>JSON.stringify([p.run?.id,p.artifact?.id])));
 if(observed.some(p=>!chosenIds.has(JSON.stringify([p.run?.id,p.artifact?.id]))))return unknown;
 const distinct=[...new Map(pairs.map(p=>[key(p),p])).values()];
 const relevant=distinct.filter(p=>candidate(p,head,now)!=='DISQUALIFIED');
 if(relevant.length>1&&relevant.some(p=>!Number.isFinite(parseHandoffUtc(p.run?.created_at))||!Number.isFinite(parseHandoffUtc(p.artifact?.created_at))||!Number.isSafeInteger(p.run?.id)||!Number.isSafeInteger(p.artifact?.id)))return unknown;
 const rank=(a,b)=>parseHandoffUtc(b.run.created_at)-parseHandoffUtc(a.run.created_at)||b.run.id-a.run.id||parseHandoffUtc(b.artifact.created_at)-parseHandoffUtc(a.artifact.created_at)||b.artifact.id-a.artifact.id;
 for(const p of [...relevant].sort(rank)){if(candidate(p,head,now)==='INCOMPLETE')return unknown;const x=assess(p,head,now);if(x.state==='VERIFIED'){if(observed.some(q=>q.run?.id===p.run.id&&q.artifact?.id===p.artifact.id&&q.browserUrl!=null&&q.browserUrl!==x.link))return unknown;return x;}return unknown;}
 return {state:'HANDOFF_UNAVAILABLE',link:null};
}
function compose(result,{installed,zip,repo,compact,ownerMatch,active,exactSize,browser}){
 const verifiedImage=installed||zip||repo;
 const brand=verifiedImage&&compact?'CANONICAL_LOGO':'TITLE_ONLY';
 return {order,brand,status:'NOT_RUN',A:'',label:active?'':'n/a - Core Runtime iKant non ancora attivo',link:result.link,links:result.link?[result.link]:[],rich:0,ownerGap:!ownerMatch,renderGap:brand==='TITLE_ONLY',browser:browser?'OBSERVED':'NOT_ATTESTED',geometry:brand==='CANONICAL_LOGO'?(exactSize?'28PX_TARGET':'COMPACT_APPROXIMATE'):'NONE',sessionUnchanged:true};
}

test('OS/1.4 selection reference model: independent counterexamples and composition',()=>{
const f={run:{...run,created_at:'2026-11-26T19:00:00Z'},artifact:{...artifact,created_at:'2026-11-26T19:01:00Z'},head:HEAD,asOf:opts.asOf,expected:`https://github.com/${REPO}/actions/runs/${run.id}/artifacts/${artifact.id}`};
const pair={run:f.run,artifact:f.artifact}; const selectionOpts={primary:[pair],alternate:null,complete:true,head:f.head,headAfter:f.head,asOf:f.asOf};
const older=structuredClone(pair);older.run.id--;older.run.created_at='2026-11-26T18:00:00Z';older.artifact.id--;older.artifact.workflow_run.id--;delete older.artifact.digest;
const conflicting=structuredClone(pair);conflicting.artifact.digest='sha256:'+'f'.repeat(64);
const wrong={...pair,browserUrl:'https://example.invalid/zip'};
const noRank=structuredClone(pair);delete noRank.run.created_at;delete noRank.artifact.created_at;
const cases=[
 ['F01 alternate contradicts selected URL',{alternate:[wrong]},'DIRECT_LINK_NOT_ATTESTED',null],
 ['F02 same artifact conflicting digest within one enumeration',{primary:[pair,conflicting]},'DIRECT_LINK_NOT_ATTESTED',null],
 ['F03 duplicate identity contradictory expiry',{primary:[pair,{...pair,artifact:{...pair.artifact,expired:true}}]},'DIRECT_LINK_NOT_ATTESTED',null],
 ['F04 invalid clock and empty enumeration',{primary:[],asOfPublish:'bad-clock'},'DIRECT_LINK_NOT_ATTESTED',null],
 ['F05 duplicate identity conflicting URL reversed',{primary:[pair,wrong]},'DIRECT_LINK_NOT_ATTESTED',null],
 ['F06 same run contradictory ranking metadata',{primary:[pair,{...older,run:{...pair.run,created_at:'2026-11-26T18:00:00Z'},artifact:{...older.artifact,workflow_run:pair.artifact.workflow_run}}]},'DIRECT_LINK_NOT_ATTESTED',null],
 ['P01 no supplied URL in alternate is not conflict',{alternate:[{...pair}],primary:[{...pair,browserUrl:f.expected}]},'VERIFIED',f.expected],
 ['P02 harmless exact duplicate',{primary:[pair,structuredClone(pair)]},'VERIFIED',f.expected],
 ['P03 older incomplete pair cannot displace valid winner',{primary:[older,pair]},'VERIFIED',f.expected],
 ['P04 alternate valid when primary incomplete',{primary:[],complete:false,alternate:[pair],alternateComplete:true},'VERIFIED',f.expected],
 ['P05 definitive absent',{primary:[]},'HANDOFF_UNAVAILABLE',null],
 ['P06 no new core from selection',{},'VERIFIED',f.expected],
 ['F07 malformed row',{primary:[null]},'DIRECT_LINK_NOT_ATTESTED',null],
 ['F08 malformed collection',{primary:{rows:[pair]}},'DIRECT_LINK_NOT_ATTESTED',null],
 ['M01 same SHA on candidate branch',{primary:[{run:{...pair.run,head_branch:'feat/candidate'},artifact:{...pair.artifact,workflow_run:{...pair.artifact.workflow_run,head_branch:'feat/candidate'}}}]},'HANDOFF_UNAVAILABLE',null],
 ['M01 missing run branch',{primary:[{...pair,run:{...pair.run,head_branch:undefined}}]},'DIRECT_LINK_NOT_ATTESTED',null],
 ['M01 missing artifact branch',{primary:[{...pair,artifact:{...pair.artifact,workflow_run:{...pair.artifact.workflow_run,head_branch:undefined}}}]},'DIRECT_LINK_NOT_ATTESTED',null],
 ['M01 contradictory branch in pair',{primary:[{...pair,artifact:{...pair.artifact,workflow_run:{...pair.artifact.workflow_run,head_branch:'feat/candidate'}}}]},'DIRECT_LINK_NOT_ATTESTED',null],
 ['M01 contradictory branch across routes',{alternate:[{...pair,run:{...pair.run,head_branch:'feat/candidate'}}]},'DIRECT_LINK_NOT_ATTESTED',null],
 ['M01 contradictory artifact branch across routes',{alternate:[{...pair,artifact:{...pair.artifact,workflow_run:{...pair.artifact.workflow_run,head_branch:'feat/candidate'}}}]},'DIRECT_LINK_NOT_ATTESTED',null],
 ['P07 exact duplicates need no ranking if only one identity',{primary:[noRank,structuredClone(noRank)]},'VERIFIED',f.expected],
 ['P08 a single distinct identity needs no ranking',{primary:[noRank],alternate:[noRank]},'VERIFIED',f.expected]
];
cases.push(['F09 partial route contradicts claimed complete absence',{primary:[],alternate:[pair],alternateComplete:false},'DIRECT_LINK_NOT_ATTESTED',null],['F10 partial route supplies unknown distinct identity',{alternate:[older],alternateComplete:false},'DIRECT_LINK_NOT_ATTESTED',null],['F11 explicitly empty browser URL',{primary:[{...pair,browserUrl:''}]},'DIRECT_LINK_NOT_ATTESTED',null]);
cases.push(['F12 coerced lookup clock cannot prove absence',{primary:[],asOfPublish:[f.asOf]},'DIRECT_LINK_NOT_ATTESTED',null],['F13 coerced expired timestamp cannot prove absence',{primary:[{...pair,artifact:{...pair.artifact,expires_at:['2026-11-25T00:00:00Z']}}]},'DIRECT_LINK_NOT_ATTESTED',null]);
for(const [id,p,state,link] of cases){const r=select({...selectionOpts,...p});assert.equal(r.state,state,id);assert.equal(r.link,link,id);}
});
test('OS/1.4 finite metadata and Host composition matrix (not Host execution)',()=>{
const f={run:{...run,created_at:'2026-11-26T19:00:00Z'},artifact:{...artifact,created_at:'2026-11-26T19:01:00Z'},head:HEAD,asOf:opts.asOf,expected:`https://github.com/${REPO}/actions/runs/${run.id}/artifacts/${artifact.id}`};
const pair={run:f.run,artifact:f.artifact};
const defects=[p=>p.run.id=0,p=>p.artifact.id=String(p.artifact.id),p=>p.run.repository.full_name='other/repo',p=>p.run.name='Other',p=>p.run.path='wrong',p=>p.run.head_sha='b'.repeat(40),p=>p.run.status='queued',p=>p.run.conclusion='failure',p=>p.artifact.name='wrong',p=>p.artifact.workflow_run.id++,p=>p.artifact.workflow_run.head_sha='c'.repeat(40),p=>p.artifact.expired=true,p=>p.artifact.expires_at='2026-11-25T00:00:00Z',p=>p.artifact.digest=null];
let count=0,links=0,selectCases=0;const routeCounts=[0,0,0,0];
for(let mask=0;mask<2**defects.length;mask++){
 const p=structuredClone(pair);defects.forEach((bad,i)=>{if(mask&(1<<i))bad(p)});
 const base={primary:[p],alternate:null,complete:true,head:f.head,headAfter:f.head,asOf:f.asOf};
 const routes=[base,{...base,primary:[],complete:false,alternate:[p],alternateComplete:true},{...base,alternate:[{...p,browserUrl:'https://example.invalid/zip'}],alternateComplete:true},{...base,asOfPublish:'invalid-clock'}];
 for(let r=0;r<4;r++){
 const expected=mask===0&&r<2?f.expected:null;
 const result=select(routes[r]);assert.equal(result.link,expected,`selection ${mask}/${r}`);selectCases++;
 for(let k=0;k<256;k++){
 const installed=!!(k&1),zip=!!(k&2),repo=!!(k&4),compact=!!(k&8),ownerMatch=!!(k&16),active=!!(k&32),exactSize=!!(k&64),browser=!!(k&128);
 const v=compose(result,{installed,zip,repo,compact,ownerMatch,active,exactSize,browser});
 const brand=(installed||zip||repo)&&compact?'CANONICAL_LOGO':'TITLE_ONLY';
 if(v.link!==expected||v.links.length!==Number(!!expected)||(expected&&v.links[0]!==expected)||v.brand!==brand||v.A!==''||v.status!=='NOT_RUN'||v.rich!==0||v.sessionUnchanged!==true||v.label!==(active?'':'n/a - Core Runtime iKant non ancora attivo')||v.ownerGap===ownerMatch||v.renderGap!==(brand==='TITLE_ONLY')||v.geometry!==(brand==='CANONICAL_LOGO'?(exactSize?'28PX_TARGET':'COMPACT_APPROXIMATE'):'NONE')||v.browser!==(browser?'OBSERVED':'NOT_ATTESTED')||v.order.join('|')!=='ESITO|A|B|PROVA|EDGE|NEXT')throw Error(`projection ${mask}/${r}/${k}`);
 count++;routeCounts[r]++;links+=Number(!!v.link);
 }
 }
}
assert.equal(count,16777216);assert.equal(selectCases,65536);assert.equal(links,512);console.log(JSON.stringify({metadataMasks:16384,selectCases,projectionCases:count,links,routeCounts,scope:'FINITE_MODEL_NOT_HOST_EXECUTION'}));
});

// OS/1.5 positive structural contract. These physical source lesions do not attest the Host renderer.
test('OS/1.5 composition is independent of evidence capability and preserves operational authority',()=>{
 const files=['project/PROMPT.md','project/ONESHELL_PRESENTATION.md'];
 const anchors=[["R2-01",0,"Markdown fallback: same order; no proof gate."],["R2-02",1,"Compose the frame and ordered slots, then select B/PROVA evidence from the verified catalog; keep authorized operations available."],["R2-03",1,"Priority (PROMPT owns dispatch): use P0B's observed-state precedence"],["R2-04",1,"never select a new route, bypass permission or switch/restart a session to repair display"],["R2-05",1,"Use one sentence per B/PROVA/EDGE/NEXT summary (20 words target, never a truncation)"],["R2-06",1,"use this catalog only from verified current presentation bytes"],["R2-07",1,"full plain originals without forcing a structural downgrade"],["R2-08",1,"use PRESENTATION_SOURCE_GAP: trusted fixed scaffold and full originals"],["R2-09",1,"at most one rich native epistemic element (zero in H0)"],["R2-10",1,"A necessary standalone report link is delivery, not a second embedded element"],["R2-11",1,"if its preview is the primary evidence view it uses the one budget"],["R2-12",1,"a supported accessible disclosure containing full originals is a reading path, not an epistemic decision or filter"],["R2-13",1,"if reachability is uncertain use complete inline detail or a verified accessible artifact"],["R2-14",1,"no candidate-conformance claim"]];
 const original=files.map(read);
 const check=values=>{assert.ok(Buffer.byteLength(values[0])<8000);for(const [id,i,phrase] of anchors)assert.ok(values[i].includes(phrase),id);};
 check(original);
 const dir=mkdtempSync(join(tmpdir(),'ikant-os15-policy-')),path=join(dir,'owner.md');
 try{for(const [id,i,phrase] of anchors){const trial=[...original];assert.ok(trial[i].includes(phrase));writeFileSync(path,trial[i].replaceAll(phrase,'WRONG OR OMITTED RESPONSIBILITY'));trial[i]=readFileSync(path,'utf8');assert.throws(()=>check(trial),e=>e instanceof assert.AssertionError&&e.message===id,id);writeFileSync(path,original[i]);trial[i]=readFileSync(path,'utf8');check(trial);assert.equal(trial[i],original[i]);}
 const neutral=[...original];writeFileSync(path,original[1]+'\n<!-- neutral editorial note -->\n');neutral[1]=readFileSync(path,'utf8');check(neutral);
 console.log(JSON.stringify({scope:'OS15_SOURCE_NOT_HOST',killed:anchors.length,restored:anchors.length,neutral:1}));
 }finally{rmSync(dir,{recursive:true,force:true});}
});

// Bootstrap Evolution: test-only contract oracle, NOT a second Host dispatcher.
// Link-only metadata selector and actual runtime remain the existing owners.
function bootstrapOrientationCase(s) {
 const phase=s.unresolved?'RECONCILE':s.zip==='unverified'?'H1':s.linkOnly?'H0':s.runner==='lost'?'RECOVER':!s.source?'H0':s.runner!=='ready'?'H2':'READY';
 const pending=s.pending??(phase!=='RECONCILE'&&s.intent==='substantive'?s.text:null);
 const initial=!s.activePin&&!s.oriented;
 const orient=initial&&(phase==='H0'||phase==='H2');
 const atlasEligible=!s.activePin&&!s.atlasShown&&(phase==='H2'||(phase==='H0'&&initial));
 const atlas=atlasEligible&&s.atlas?.verified===true&&s.atlas?.head===s.head?s.atlas.url:null;
 const artifact=phase==='H0'&&s.artifact?.verified===true&&s.artifact?.head===s.head?s.artifact.url:null;
 return {phase,orient,pending,A:'',atlas,artifact,links:[atlas,artifact].filter(Boolean),activePin:s.activePin,dispatch:false,requiresUpload:phase==='H0'&&artifact!==null&&!s.activePin&&!s.source,consent:s.consent};
}
const b3Head='a'.repeat(40),b3Other='b'.repeat(40);
const b3Atlas={verified:true,head:b3Head,url:'https://github.com/Luke883i/iKant-EDU/blob/'+b3Head+'/docs/ATLAS-iKant-EDU-CORA.pptx'};
const b3Zip={verified:true,head:b3Head,url:'https://github.com/Luke883i/iKant-EDU/actions/runs/10/artifacts/20'};
const b3Base={head:b3Head,activePin:null,source:false,runner:'absent',oriented:false,atlasShown:false,intent:'control',text:'ciao',atlas:b3Atlas,artifact:b3Zip,consent:'unknown'};
test('Bootstrap evolution model: first greeting, real question and first link-only request',()=>{
 let r=bootstrapOrientationCase(b3Base);assert.equal(r.phase,'H0');assert.equal(r.orient,true);assert.equal(r.pending,null);assert.deepEqual(r.links,[b3Atlas.url,b3Zip.url]);assert.equal(r.A,'');assert.equal(r.dispatch,false);assert.equal(r.requiresUpload,true);
 r=bootstrapOrientationCase({...b3Base,intent:'substantive',text:'  Chi sei?  '});assert.equal(r.pending,'  Chi sei?  ');assert.equal(r.dispatch,false);
 r=bootstrapOrientationCase({...b3Base,linkOnly:true});assert.equal(r.orient,true);assert.deepEqual(r.links,[b3Atlas.url,b3Zip.url]);
});
test('Bootstrap evolution model: refresh and live pin are separate from initial orientation',()=>{
 let r=bootstrapOrientationCase({...b3Base,oriented:true,linkOnly:true,pending:'original'});assert.equal(r.orient,false);assert.deepEqual(r.links,[b3Zip.url]);assert.equal(r.pending,'original');
 r=bootstrapOrientationCase({...b3Base,linkOnly:true,activePin:b3Other,source:true,runner:'ready'});assert.equal(r.orient,false);assert.deepEqual(r.links,[b3Zip.url]);assert.equal(r.activePin,b3Other);assert.equal(r.requiresUpload,false);
});
test('Bootstrap evolution model: Atlas and handoff independent and bound to the same HEAD',()=>{
 let r=bootstrapOrientationCase({...b3Base,atlas:{...b3Atlas,head:b3Other}});assert.deepEqual(r.links,[b3Zip.url]);assert.equal(r.requiresUpload,true);
 r=bootstrapOrientationCase({...b3Base,artifact:{...b3Zip,verified:false}});assert.deepEqual(r.links,[b3Atlas.url]);assert.equal(r.requiresUpload,false);
 r=bootstrapOrientationCase({...b3Base,artifact:{...b3Zip,head:b3Other},atlas:{...b3Atlas,verified:false}});assert.deepEqual(r.links,[]);assert.equal(r.A,'');
});
test('Bootstrap evolution model: first ZIP and mixed substantive input preserve priority',()=>{
 let r=bootstrapOrientationCase({...b3Base,zip:'unverified',linkOnly:true,intent:'substantive',text:'  exact  '});assert.equal(r.phase,'H1');assert.equal(r.pending,'  exact  ');assert.equal(r.requiresUpload,false);assert.deepEqual(r.links,[]);
 r=bootstrapOrientationCase({...b3Base,zip:'verified',source:true,pending:'  exact  '});assert.equal(r.phase,'H2');assert.equal(r.orient,true);assert.equal(r.atlas,b3Atlas.url);assert.equal(r.artifact,null);assert.equal(r.pending,'  exact  ');assert.equal(r.consent,'unknown');assert.equal(r.dispatch,false);
});
test('Bootstrap evolution model: orientation and Atlas delivery have distinct once markers',()=>{
 let r=bootstrapOrientationCase({...b3Base,oriented:true,source:true,zip:'verified'});assert.equal(r.orient,false);assert.equal(r.atlas,b3Atlas.url);
 r=bootstrapOrientationCase({...b3Base,oriented:true,atlasShown:true,source:true,zip:'verified'});assert.equal(r.atlas,null);assert.equal(r.orient,false);
});
test('Bootstrap evolution model: unresolved effect and lost runner dominate new boot',()=>{
 let r=bootstrapOrientationCase({...b3Base,unresolved:true,zip:'unverified',intent:'substantive',text:'new',pending:'original'});assert.equal(r.phase,'RECONCILE');assert.equal(r.pending,'original');assert.deepEqual(r.links,[]);assert.equal(r.dispatch,false);
 r=bootstrapOrientationCase({...b3Base,unresolved:true,intent:'substantive',text:'new'});assert.equal(r.pending,null);
 r=bootstrapOrientationCase({...b3Base,runner:'lost',pending:'original'});assert.equal(r.phase,'RECOVER');assert.equal(r.pending,'original');assert.deepEqual(r.links,[]);assert.equal(r.dispatch,false);
});
test('Bootstrap evolution source: initial orientation, optional storyboard and immutable boundaries',()=>{
 const p=read('project/PROMPT.md'),o=read('project/ONESHELL_PRESENTATION.md'),g=read('project/INSTALL_SESSION_CHAT.md');
 assert.ok(Buffer.byteLength(p,'utf8')<8000);
 for(const a of ['Any first input starts bootstrap','First orientation in B','Atlas optional illustrated','no mandatory manual Markdown Source','retain exact pending text across ZIP/consent','refresh H0 ONLY ONE LINK','A empty','no fallback bypass','reject identity drift','copy validated original A byte-for-byte'])assert.ok(p.includes(a),a);
 for(const a of ['not a required ChatGPT Project Source','Initial H0 allows the source header links and one independently verified informational Atlas link in B','technical confirmation, not repeated orientation','LOCAL_CORE_CONSTITUTIONAL_ANSWER'])assert.ok(o.includes(a),a);
 for(const a of ['no manual storyboard required','independent of artifact availability','27 regular file entries','IKANT_IDENTITY_PROJECTION_MODE=OFF','The existing qualified COMPLETE/RCI_PRAGMATIC profile'])assert.ok(g.includes(a),a);
 assert.equal((o.match(/^> HANDOFF_INTRO_IT: /gm)||[]).length,1);assert.equal((o.match(/^> HANDOFF_INTRO_EN: /gm)||[]).length,1);
});

// Physical changes of the test-only orientation reference, not of a Host LLM.
// Extract the actual maintained model and its independent cases, not a clone.
test('Bootstrap evolution physical model: orientation, exact text, pin, A and recovery',{timeout:60000},()=>{
 const raw=readFileSync(new URL(import.meta.url),'utf8');
 const start=raw.indexOf('function bootstrapOrientationCase(s) {');
 const end=raw.indexOf("test('Bootstrap evolution source:",start);
 assert.ok(start>=0&&end>start);
 const original="import test from 'node:test';\nimport assert from 'node:assert/strict';\n"+raw.slice(start,end);
 const lesions=[
  ['unresolved',"s.unresolved?'RECONCILE'","false?'RECONCILE'"],
  ['unverified ZIP',"s.zip==='unverified'?'H1'","false?'H1'"],
  ['live orientation','const initial=!s.activePin&&!s.oriented;','const initial=!s.oriented;'],
  ['Atlas once',"!s.activePin&&!s.atlasShown&&(phase==='H2'","!s.activePin&&(phase==='H2'"],
  ['Atlas HEAD','&&s.atlas?.head===s.head',''],
  ['artifact HEAD','&&s.artifact?.head===s.head',''],
  ['pending overwrite','s.pending??(phase','null??(phase'],
  ['live reupload','&&!s.activePin&&!s.source,consent',' ,consent'],
  ['H2 fallback',"phase==='H2'||(phase==='H0'&&initial)","phase==='H0'&&initial"],
  ['A forgery',"pending,A:'',atlas","pending,A:'invented',atlas"]
 ];
 const dir=mkdtempSync(join(tmpdir(),'ikant-orientation-physical-')),file=join(dir,'model.test.mjs');
 const env={...process.env};delete env.NODE_TEST_CONTEXT;
 const run=source=>{writeFileSync(file,source);return spawnSync(process.execPath,['--test',file],{encoding:'utf8',env,timeout:15000});};
 try{
  const base=run(original);assert.equal(base.status,0,base.stdout+base.stderr);
  for(const [id,a,b] of lesions){assert.equal(original.split(a).length,2,id);const trial=run(original.replace(a,b));assert.ok(!trial.error&&trial.status===1&&trial.stdout.includes('AssertionError'),id+trial.stdout+trial.stderr);}
  assert.equal(run(original+'\n// neutral\n').status,0);assert.equal(run(original).status,0);assert.equal(readFileSync(file,'utf8'),original);
  console.log('BOOTSTRAP_ORIENTATION_MODEL_PHYSICAL='+lesions.length+'/'+lesions.length+'; NEUTRAL=1; RESTORED=1');
 }finally{rmSync(dir,{recursive:true,force:true});}
});

// Host interlocutor policy: reference oracle only, not a second runtime or native ChatGPT hook.
// HOST_ROUTE_MODEL_BEGIN
function hostChannelCase(s) {
 const t=s.text;
 let route='ORDINARY', payload=t;
 if(/^[Hh][Oo][Ss][Tt]:/.test(t)){route='HOST';payload=t.slice(5);}
 else if(t.startsWith('$ ')){route='HOST';payload=t.slice(2);}
 else if(t.startsWith('$[')){route=t.endsWith(']')?'HOST':'HELP';payload=t.endsWith(']')?t.slice(2,-1):'';}
 else if(t.startsWith('ONESHELL_HELP:')){route='HELP';payload=t.slice(14);}
 if(route==='HOST'&&!payload.trim())route='HELP';
 const explicit=route!=='ORDINARY';
 const initial=!s.oriented&&!s.active;
 const ready=s.active&&s.source&&!s.upload&&!s.unresolved&&!s.lost&&s.diary;
 if(explicit){
  return {route,payload,orientation:initial,dispatchEligible:false,A:'',B:'HOST_AI',pending:s.pending,pin:s.pin,consent:s.diary,
   uploadProcessing:false,resume:false,diaryEvent:false,grant:false,sourceSwitch:false,
   nextRoute:'ORDINARY',blockedEffect:s.unresolved,artifact:initial&&!s.source&&!s.upload&&!s.unresolved&&s.artifact,atlas:initial&&s.atlas,logo:s.render};
 }
 const control=t===''||t==='iniziamo'||t==='handoff';
 const substantive=!control&&(t!=='ciao'||ready);
 const dispatchEligible=ready&&substantive&&!s.pending;
 return {route,payload,orientation:initial,dispatchEligible,A:dispatchEligible&&s.receipt?'verified-original':'',B:'HOST_SUPPORT',pending:s.pending,pin:s.pin,consent:s.diary,
  uploadProcessing:s.upload&&!s.unresolved,resume:false,diaryEvent:false,grant:false,sourceSwitch:false,
  nextRoute:'ORDINARY',blockedEffect:s.unresolved,artifact:initial&&!s.source&&!s.upload&&!s.unresolved&&s.artifact,atlas:initial&&s.atlas,logo:s.render};
}
// Independently enumerated lexical cases; no second parser used as expectation.
const channelInputs=[
 ['host: spiegami','HOST'],['HOST: audit','HOST'],['hOsT: x','HOST'],['host:','HELP'],['host: \n\t','HELP'],
 ['$ spiegami','HOST'],['$ ','HELP'],['$[spiegami]','HOST'],['$[]','HELP'],['$[ \n]','HELP'],
 ['$[missing','HELP'],['$[x] trailing','HELP'],['$[x]\n','HELP'],['$[a\nb]','HOST'],
 ['ONESHELL_HELP:','HELP'],['ONESHELL_HELP: ZIP','HELP'],['$100','ORDINARY'],['$variable','ORDINARY'],['$','ORDINARY'],
 [' host: x','ORDINARY'],['\thost: x','ORDINARY'],['\ufeffhost: x','ORDINARY'],['"host: x"','ORDINARY'],["'host: x'",'ORDINARY'],
 ['`host: x`','ORDINARY'],['```\nhost: x\n```','ORDINARY'],['spiega host: x','ORDINARY'],['hоst: x','ORDINARY'],
 ['ciao','ORDINARY'],['iniziamo','ORDINARY'],['handoff','ORDINARY'],['','ORDINARY']
];
const channelFlags=['oriented','active','source','upload','unresolved','lost','diary','hasPending','receipt','artifact','atlas','render'];
test('Host channel model: 131072 lexical/state combinations, exact A and no cross-route effects',()=>{
 let count=0,hostCases=0,ordinaryCases=0;
 for(const [text,expected] of channelInputs)for(let mask=0;mask<2**channelFlags.length;mask++){
  const s={text};channelFlags.forEach((f,i)=>s[f]=Boolean(mask&(1<<i)));
  s.pending=s.hasPending?'pending exact \n text':null;s.pin=s.active?'pinned-head':null;
  const r=hostChannelCase(s);const k=`${JSON.stringify(text)}/${mask}`;
  assert.equal(r.route,expected,k);assert.equal(r.orientation,!s.oriented&&!s.active,k);
  assert.equal(r.pending,s.pending,k);assert.equal(r.pin,s.pin,k);assert.equal(r.consent,s.diary,k);
  assert.equal(r.nextRoute,'ORDINARY',k);assert.equal(r.grant,false,k);assert.equal(r.sourceSwitch,false,k);assert.equal(r.blockedEffect,s.unresolved,k);
  assert.equal(r.logo,s.render,k);assert.equal(r.atlas,!s.oriented&&!s.active&&s.atlas,k);
  if(expected!=='ORDINARY'){
   hostCases++;assert.equal(r.dispatchEligible,false,k);assert.equal(r.A,'',k);assert.equal(r.B,'HOST_AI',k);
   assert.equal(r.uploadProcessing,false,k);assert.equal(r.resume,false,k);assert.equal(r.diaryEvent,false,k);
   assert.equal(r.artifact,!s.oriented&&!s.active&&!s.source&&!s.upload&&!s.unresolved&&s.artifact,k);
  }else{
   ordinaryCases++;assert.equal(r.payload,text,k);assert.equal(r.B,'HOST_SUPPORT',k);
   const eligible=s.active&&s.source&&s.diary&&!s.hasPending&&!s.upload&&!s.unresolved&&!s.lost&&!['','iniziamo','handoff'].includes(text);
   assert.equal(r.dispatchEligible,eligible,k);assert.equal(r.A,eligible&&s.receipt?'verified-original':'',k);
   assert.equal(r.uploadProcessing,s.upload&&!s.unresolved,k);assert.equal(r.artifact,!s.oriented&&!s.active&&!s.source&&!s.upload&&!s.unresolved&&s.artifact,k);
  }
  count++;
 }
 assert.equal(count,131072);assert.equal(hostCases,65536);assert.equal(ordinaryCases,65536);
 console.log(JSON.stringify({scope:'FINITE_REFERENCE_MODEL_NOT_HOST_EXECUTION',cases:count,hostCases,ordinaryCases}));
});
test('Host channel model: exact payload, nonsticky dialogue, old pending and actual receipt ownership',()=>{
 const s={text:'host:  explain\n',oriented:true,active:true,source:true,upload:false,unresolved:false,lost:false,diary:true,pending:null,pin:'exact-head',receipt:true,artifact:true,atlas:true,render:true};
 assert.equal(hostChannelCase(s).payload,'  explain\n');
 assert.equal(hostChannelCase({...s,text:'$[  x\n]'}).payload,'  x\n');
 assert.equal(hostChannelCase({...s,text:'$  x'}).payload,' x');
 assert.equal(hostChannelCase({...s,text:'ONESHELL_HELP: x'}).payload,' x');
 const h=hostChannelCase(s);assert.equal(h.A,'');assert.equal(h.dispatchEligible,false);
 const next=hostChannelCase({...s,text:'ciao'});assert.equal(next.route,'ORDINARY');assert.equal(next.A,'verified-original');
 assert.equal(hostChannelCase({...s,text:'ciao',receipt:false}).A,'');
 assert.equal(hostChannelCase({...s,text:'ciao',pending:'prior'}).dispatchEligible,false);
 assert.equal(hostChannelCase({...s,text:'ciao',unresolved:true}).dispatchEligible,false);
});
// HOST_ROUTE_MODEL_END

test('Host channel physical model: counterexamples, neutral control and restore',{timeout:60000},()=>{
 const raw=readFileSync(new URL(import.meta.url),'utf8');
 const start=raw.indexOf('// HOST_ROUTE_MODEL_BEGIN\n'),end=raw.indexOf('// HOST_ROUTE_MODEL_END\n');
 assert.ok(start>=0&&end>start);
 const original="import test from 'node:test';\nimport assert from 'node:assert/strict';\n"+raw.slice(start,end);
 const lesions=[
  ['trim input','const t=s.text;','const t=s.text.trim();'],
  ['unanchored prefix','/^[Hh][Oo][Ss][Tt]:/','/[Hh][Oo][Ss][Tt]:/'],
  ['currency collision',"t.startsWith('$ ')","t.startsWith('$')"],
  ['malformed bracket double barrier',"route=t.endsWith(']')?'HOST':'HELP';payload=t.endsWith(']')?t.slice(2,-1):''","route='HOST';payload=t.slice(2)"],
  ['empty host dispatch',"if(route==='HOST'&&!payload.trim())route='HELP';",'if(false)route=\'HELP\';'],
  ['legacy lost',"t.startsWith('ONESHELL_HELP:')","false"],
  ['sticky mode',"nextRoute:'ORDINARY',blockedEffect:s.unresolved,artifact:initial&&!s.source&&!s.upload&&!s.unresolved&&s.artifact,atlas:initial&&s.atlas,logo:s.render};\n }","nextRoute:'HOST',blockedEffect:s.unresolved,artifact:initial&&!s.source&&!s.upload&&!s.unresolved&&s.artifact,atlas:initial&&s.atlas,logo:s.render};\n }"],
  ['host dispatch',"orientation:initial,dispatchEligible:false,A:''","orientation:initial,dispatchEligible:true,A:''"],
  ['host forged A',"dispatchEligible:false,A:'',B:'HOST_AI'","dispatchEligible:false,A:'verified-original',B:'HOST_AI'"],
  ['host pending overwrite',"B:'HOST_AI',pending:s.pending","B:'HOST_AI',pending:t"],
  ['host pin change',"B:'HOST_AI',pending:s.pending,pin:s.pin","B:'HOST_AI',pending:s.pending,pin:'changed'"],
  ['host consent mutation',"B:'HOST_AI',pending:s.pending,pin:s.pin,consent:s.diary","B:'HOST_AI',pending:s.pending,pin:s.pin,consent:true"],
  ['implicit upload',"uploadProcessing:false,resume:false,diaryEvent:false,grant:false,sourceSwitch:false","uploadProcessing:s.upload,resume:false,diaryEvent:false,grant:false,sourceSwitch:false"],
  ['host resumes',"uploadProcessing:false,resume:false,diaryEvent:false,grant:false,sourceSwitch:false","uploadProcessing:false,resume:true,diaryEvent:false,grant:false,sourceSwitch:false"],
  ['host diary',"uploadProcessing:false,resume:false,diaryEvent:false,grant:false,sourceSwitch:false","uploadProcessing:false,resume:false,diaryEvent:true,grant:false,sourceSwitch:false"],
  ['host grant',"uploadProcessing:false,resume:false,diaryEvent:false,grant:false,sourceSwitch:false","uploadProcessing:false,resume:false,diaryEvent:false,grant:true,sourceSwitch:false"],
  ['lost orientation',"orientation:initial,dispatchEligible:false,A:''","orientation:false,dispatchEligible:false,A:''"],
  ['R0 blocks ZIP',"artifact:initial&&!s.source&&!s.upload&&!s.unresolved&&s.artifact,atlas:initial&&s.atlas,logo:s.render};\n }","artifact:initial&&!s.source&&!s.upload&&!s.unresolved&&s.artifact&&s.render,atlas:initial&&s.atlas,logo:s.render};\n }"],
  ['Atlas blocks with ZIP',"artifact:initial&&!s.source&&!s.upload&&!s.unresolved&&s.artifact,atlas:initial&&s.atlas,logo:s.render};\n }","artifact:initial&&!s.source&&!s.upload&&!s.unresolved&&s.artifact,atlas:initial&&s.atlas&&s.artifact,logo:s.render};\n }"],
  ['uncertain bypass',"!s.upload&&!s.unresolved&&!s.lost&&s.diary","!s.upload&&!s.lost&&s.diary"],
  ['active greeting lost',"(t!=='ciao'||ready)","t!=='ciao'"],
  ['receipt bypass',"A:dispatchEligible&&s.receipt?'verified-original':''","A:dispatchEligible?'verified-original':''"]
 ];
 const dir=mkdtempSync(join(tmpdir(),'ikant-host-channel-lesions-')),file=join(dir,'model.test.mjs');
 const env={...process.env};delete env.NODE_TEST_CONTEXT;
 const run=source=>{writeFileSync(file,source);return spawnSync(process.execPath,['--test',file],{encoding:'utf8',env,timeout:15000});};
 try{
  const baseline=run(original);assert.equal(baseline.status,0,baseline.stdout+baseline.stderr);
  for(const [id,a,b] of lesions){assert.equal(original.split(a).length,2,id);const trial=run(original.replace(a,()=>b));assert.ok(!trial.error&&trial.status===1&&trial.stdout.includes('AssertionError'),id+trial.stdout+trial.stderr);}
  assert.equal(run(original+'\n// neutral\n').status,0);assert.equal(run(original).status,0);assert.equal(readFileSync(file,'utf8'),original);
  console.log(JSON.stringify({scope:'PHYSICAL_TEST_ONLY_MODEL_NOT_HOST_EXECUTION',killed:lesions.length,neutral:1,restored:1}));
 }finally{rmSync(dir,{recursive:true,force:true});}
});

test('Host channel source: explicit per-message route, first welcome, ordinary return and A boundary',()=>{
 const o=read('project/ONESHELL_PRESENTATION.md'),g=read('project/INSTALL_SESSION_CHAT.md');
 assert.ok(Buffer.byteLength(prompt)<8000);
 for(const a of ['Before ordinary routing: at character 0','`host:` (ASCII case-insensitive), `$ ` or `$[text]`','for this message only','Host/AI full answer in B, A empty','preserve pending/pin/consent','no dispatch/resume, implicit upload or grant','Unmarked input returns to ordinary routing','First orientation in B','First chat input, even Host, orients','copy validated original A byte-for-byte'])assert.ok(prompt.includes(a),a);
 // Accept the two reviewed equivalent spellings, not a greeting-route change.
 const greetingPattern=/\bPre-ready greetings: startup; (?:ready greetings are dialogue|ready: dialogue)\./g;
 const greetingOK=s=>[...s.matchAll(greetingPattern)].length===1;
 assert.ok(greetingOK(prompt),'pre-ready startup / ready greeting dialogue');
 const clause=[...prompt.matchAll(greetingPattern)][0][0];
 for(const neutral of ['Pre-ready greetings: startup; ready: dialogue.','Pre-ready greetings: startup; ready greetings are dialogue.'])
  assert.ok(greetingOK(prompt.replace(clause,neutral)),neutral);
 for(const lesion of ['Pre-ready greetings: dialogue; ready: dialogue.','Pre-ready greetings: startup; ready: startup.','Pre-ready greetings: startup;','ready: dialogue.',clause+'\n'+clause])
  assert.equal(greetingOK(prompt.replace(clause,lesion)),false,lesion);
 for(const a of ['Host / AI — not iKant','20-word support target never caps an explicit Host answer','normal chat text','No sticky switch'])assert.ok((o+'\n'+g).includes(a),a);
 assert.ok(g.includes('not a native ChatGPT hook'));
});

test('Host channel composition: interleave reference route with actual one-core StateVault, no Host receipt',async()=>{
 const {createSessionChatRuntime}=await import('../src/session-chat.mjs');
 const env={IKANT_COGNITION_MODE:'COMPLETE',IKANT_CHARACTER_MODE:'RCI_PRAGMATIC',IKANT_IDENTITY_PROJECTION_MODE:'ON'};
 const old=Object.fromEntries(Object.keys(env).map(k=>[k,process.env[k]]));Object.assign(process.env,env);
 const rt=createSessionChatRuntime();const session='host-channel-lab';
 const state=()=>structuredClone(rt.vault.load('session-chat-local',session));
 const s={oriented:true,active:true,source:true,upload:false,unresolved:false,lost:false,diary:true,pending:null,pin:'fixture-head',receipt:false,artifact:true,atlas:true,render:false};
 let sent=0;
 const send=async text=>{const decision=hostChannelCase({...s,text});if(decision.route!=='ORDINARY')return decision;
  assert.equal(decision.dispatchEligible,true);const row=await rt.turn({text,requestId:'host-route-'+(++sent),session});
  assert.equal(row.status,'PASS_SCOPED');assert.equal(row.oneshell.slots.A,row.answer);assert.equal(row.visual.slots.A,row.answer);assert.equal(row.receipt.turn,sent);return row;};
 try{
  const a=await send('Sei cosciente?');assert.match(a.answer,/esperienza soggettiva non è dimostrata/);const checkpoint=state();assert.equal(checkpoint.turns,1);
  for(const text of ['host: spiegami l’architettura','$ audit CTO','$[controlla la fonte]','ONESHELL_HELP: ZIP','host:']){
   const r=await send(text);assert.equal(r.A,'');assert.equal(r.dispatchEligible,false);assert.equal(r.B,'HOST_AI');assert.deepEqual(state(),checkpoint);
  }
  const b=await send('Does iKant have authority?');assert.match(b.answer,/authority is zero/);assert.equal(state().turns,2);
  const c=await send('ciao');assert.equal(c.receipt.turn,3);assert.equal(state().turns,3);assert.equal(sent,3);
  console.log(JSON.stringify({scope:'TEST_REFERENCE_ROUTING_PLUS_NATIVE_CORE_NOT_CHATGPT',actualTurns:sent,hostMessages:5,hostStateWrites:0}));
 }finally{rt.close();for(const [k,v] of Object.entries(old))if(v===undefined)delete process.env[k];else process.env[k]=v;}
});

// Welcome contract: source assertions and a finite reading-path oracle, not a
// second UI owner, actual browser rendering or Host execution.
test('Welcome source and identity contract: visible repositories, distinct roles and accessible technical depth',()=>{
 const paths=['project/PROMPT.md','project/ONESHELL_PRESENTATION.md','project/INSTALL_SESSION_CHAT.md'];
 const originals=paths.map(read);
 const checks=[
 [0,'Above ESITO link GitHub Luke883i/iKant-EDU (target), Luke883i/CORA (method, not runtime)','Show sources at the bottom'],
 [0,'observed SHA-link or declared/unverified; live pin stays.','Assume current main is running.'],
 [0,'sources/status/limits/ZIP visible','hide sources/status/limits/ZIP'],
 [0,'accessible disclosure or full inline','mandatory widget'],
 [1,'above ESITO and below the emblem/title','below NEXT'],
 [1,'[iKant-EDU](https://github.com/Luke883i/iKant-EDU)','[iKant-EDU](https://example.invalid)'],
 [1,'[CORA](https://github.com/Luke883i/CORA)','[CORA](https://example.invalid)'],
 [1,'DECLARED_SOURCE, HEAD UNKNOWN','RUNTIME_VERIFIED'],
 [1,'CORA is never called running unless independently executed with an observed receipt.','CORA is always running.'],
 [1,'never replace the operational ZIP link','replace the operational ZIP link'],
 [1,'no extra links on link-only refresh','repeat source links on link-only refresh'],
 [1,'if disclosure is unavailable or reachability uncertain, provide complete inline text','if disclosure is unavailable, omit detail'],
 [1,'Never hide material EDGE/NEXT, A, the source links, current status, limits or ZIP.','Collapse A and limitations.'],
 [1,'17 functional responsibilities (not independent agents)','17 autonomous minds'],
 [1,'StateVault as sole writer','Any writer'],
 [1,'A precommit rejection blocks a write','Precommit rejection allows a write'],
 [1,'A receipt authenticates neither truth nor human review.','A receipt proves truth and human review.'],
 [1,'No role changes grants.','CTO receives elevated grants.'],
 [2,'source links above ESITO','source links below NEXT'],
 ];
 const validate=values=>{
  assert.ok(Buffer.byteLength(values[0])<8000);
  for(const [i,needle] of checks)assert.ok(values[i].includes(needle),needle);
  for(const a of ['Architecture and data flow','Trust and operability','Evidence and reproducibility','Value, limits and human use'])assert.ok(values[1].includes(a),a);
 };
 validate(originals);
 const d=mkdtempSync(join(tmpdir(),'ikant-welcome-source-')),file=join(d,'lesion.md');
 try{
  for(const [i,needle,bad] of checks){assert.ok(originals[i].includes(needle),needle);const trial=[...originals];writeFileSync(file,originals[i].replaceAll(needle,bad));trial[i]=readFileSync(file,'utf8');assert.throws(()=>validate(trial),undefined,needle);writeFileSync(file,originals[i]);assert.equal(readFileSync(file,'utf8'),originals[i]);}
  writeFileSync(file,originals[1]+'\n<!-- neutral editorial note -->\n');validate([originals[0],readFileSync(file,'utf8'),originals[2]]);validate(originals);
  console.log(JSON.stringify({scope:'PHYSICAL_WELCOME_SOURCE_NOT_HOST',killed:checks.length,neutral:1}));
 }finally{rmSync(d,{recursive:true,force:true});}
});

// Header and reading-path reference only. The actual Host remains external.
function welcomeReadingCase(s){
 const repo='https://github.com/Luke883i/';
 const valid=x=>typeof x==='string'&&/^[a-f0-9]{40}$/.test(x);
 const source=(name,head,role,running)=>({role,head:valid(head)?head:null,url:repo+name+(valid(head)?'/tree/'+head:''),status:running&&valid(head)?'RUNNING_OBSERVED':valid(head)?'SOURCE_OBSERVED':'DECLARED_SOURCE'});
 const targetHead=s.livePin??s.main;
 const sourceRows=s.initial?[source('iKant-EDU',targetHead,'TARGET',s.liveWitness&&!!s.livePin),source('CORA',s.cora,'ASSURANCE',s.coraWitness)]:[];
 const detail=s.initial?(s.accessible?'DISCLOSURE':'INLINE'):'NONE';
 const visible=s.initial?['sources','status','product','software','repository','limits','channels','next']:[];
 const operational=s.zipVerified?[s.zip]:[];
 return {sourceRows,detail,visible,operational,atlas:s.initial&&s.atlasVerified?s.atlas:null,A:s.accepted?s.originalA:'',dispatch:false,grant:false};
}
const wHead='a'.repeat(40),wLive='b'.repeat(40),wCora='c'.repeat(40),wZip='https://github.com/Luke883i/iKant-EDU/actions/runs/10/artifacts/20',wAtlas='https://github.com/Luke883i/iKant-EDU/blob/'+wHead+'/docs/ATLAS-iKant-EDU-CORA.pptx';
function assertWelcomeCases(){
 const flags=['initial','mainKnown','live','liveWitness','coraKnown','coraWitness','accessible','zipVerified','atlasVerified','accepted'];let n=0;
 for(let mask=0;mask<2**flags.length;mask++){
  const s={};flags.forEach((f,i)=>s[f]=Boolean(mask&(1<<i)));Object.assign(s,{main:s.mainKnown?wHead:null,livePin:s.live?wLive:null,cora:s.coraKnown?wCora:null,zip:wZip,atlas:wAtlas,originalA:'original\nA'});
  const r=welcomeReadingCase(s);assert.equal(r.sourceRows.length,s.initial?2:0);assert.equal(r.detail,s.initial?(s.accessible?'DISCLOSURE':'INLINE'):'NONE');assert.deepEqual(r.operational,s.zipVerified?[wZip]:[]);assert.equal(r.atlas,s.initial&&s.atlasVerified?wAtlas:null);assert.equal(r.A,s.accepted?s.originalA:'');assert.equal(r.dispatch,false);assert.equal(r.grant,false);
  if(s.initial){const [target,cora]=r.sourceRows;const targetExpected=s.live?wLive:s.mainKnown?wHead:null;assert.equal(target.head,targetExpected);assert.equal(target.role,'TARGET');assert.equal(cora.role,'ASSURANCE');assert.equal(target.url,'https://github.com/Luke883i/iKant-EDU'+(targetExpected?'/tree/'+targetExpected:''));assert.equal(cora.url,'https://github.com/Luke883i/CORA'+(s.coraKnown?'/tree/'+wCora:''));assert.equal(target.status,s.live&&s.liveWitness?'RUNNING_OBSERVED':targetExpected?'SOURCE_OBSERVED':'DECLARED_SOURCE');assert.equal(cora.status,s.coraKnown?s.coraWitness?'RUNNING_OBSERVED':'SOURCE_OBSERVED':'DECLARED_SOURCE');for(const v of ['sources','status','product','software','repository','limits','channels','next'])assert.ok(r.visible.includes(v),v);}
  else assert.deepEqual(r.visible,[]);
  n++;
 }
 assert.equal(n,1024);console.log(JSON.stringify({scope:'WELCOME_REFERENCE_NOT_HOST',cases:n}));
}
test('Welcome reading model: 1024 source, availability and disclosure cases',assertWelcomeCases);
test('Welcome reading physical reference lesions preserve source provenance and visible reading path',{timeout:30000},()=>{
 const raw=readFileSync(new URL(import.meta.url),'utf8'),start=raw.indexOf('function welcomeReadingCase(s){'),end=raw.indexOf("test('Welcome reading model:",start);assert.ok(start>=0&&end>start);const body=raw.slice(start,end),split=body.indexOf('const wHead='),implementation=body.slice(0,split),expectations=body.slice(split),prefix="import assert from 'node:assert/strict';\n";const dir=mkdtempSync(join(tmpdir(),'ikant-welcome-model-')),file=join(dir,'oracle.mjs');
 const run=s=>{writeFileSync(file,prefix+s+'\nassertWelcomeCases();\n');return spawnSync(process.execPath,[file],{encoding:'utf8',timeout:10000});};
 const lesions=[['s.livePin??s.main','s.main'],["s.initial?[source(","true?[source("],["s.liveWitness&&!!s.livePin","!!targetHead"],["'ASSURANCE',s.coraWitness","'TARGET',true"],["valid(head)?'/tree/'+head:''","'/tree/'+head"],["s.accessible?'DISCLOSURE':'INLINE'","'DISCLOSURE'"],["'sources','status','product'","'status','product'"],["'repository','limits','channels'","'repository','channels'"],["s.zipVerified?[s.zip]:[]","[s.zip]"],["s.initial&&s.atlasVerified?s.atlas:null","s.atlas"],["s.accepted?s.originalA:''","'Host answer'"],["dispatch:false,grant:false","dispatch:true,grant:true"]];
 try{assert.equal(run(body).status,0);for(const [a,b] of lesions){assert.equal(implementation.split(a).length,2,a);const result=run(implementation.replace(a,b)+expectations);assert.equal(result.status,1,a+': '+result.stderr);assert.match(result.stderr,/AssertionError/,a);}assert.equal(run(body+'\n// neutral').status,0);assert.equal(run(body).status,0);console.log(JSON.stringify({scope:'PHYSICAL_WELCOME_MODEL_NOT_HOST',killed:lesions.length,neutral:1}));}finally{rmSync(dir,{recursive:true,force:true});}
});

// Same run and bytes may be a valid candidate without being a valid H0 source.
test('FIELD delivery metadata binds the actual branch; tags cannot produce handoff packages',()=>{
 assert.match(workflow,/^  build:\n    if: github\.ref_type == 'branch'$/m,'HANDOFF_NONBRANCH_CHANNEL');
 const m=/digest="\$\(node --input-type=commonjs -e '([^']+)'/.exec(workflow);
 assert.ok(m,'HANDOFF_RECEIVER_EXPRESSION_MISSING');
 const d=mkdtempSync(join(tmpdir(),'field-channel-')),file=join(d,'metadata.json');
 try{
  const actual={...artifact,workflow_run:{...artifact.workflow_run}};
  const env={PATH:process.env.PATH,GITHUB_SHA:HEAD,GITHUB_RUN_ID:String(run.id),GITHUB_REF_NAME:'main',ARTIFACT_ID:String(artifact.id),UPLOAD_DIGEST:artifact.digest};
  const verify=(a,e=env)=>{writeFileSync(file,JSON.stringify(a));return spawnSync(process.execPath,['--input-type=commonjs','-e',m[1],file],{env:e,encoding:'utf8'});};
  const ok=verify(actual);assert.equal(ok.status,0,ok.stderr);assert.equal(ok.stdout.trim(),artifact.digest.slice(7));
  for(const branch of ['feat/candidate',undefined,['main']])assert.equal(verify({...actual,workflow_run:{...actual.workflow_run,head_branch:branch}}).status,1,'HANDOFF_BRANCH_DRIFT:'+branch);
  const candidate={...actual,workflow_run:{...actual.workflow_run,head_branch:'feat/candidate'}};
  assert.equal(verify(candidate,{...env,GITHUB_REF_NAME:'feat/candidate'}).status,0,'CANDIDATE_DISTRIBUTION_LOST');
  assert.throws(()=>verifiedArtifactLink({...opts,run:{...run,head_branch:'feat/candidate'},artifact:candidate}),/ARTIFACT_METADATA_NOT_VERIFIED/);
 }finally{rmSync(d,{recursive:true,force:true});}
});
