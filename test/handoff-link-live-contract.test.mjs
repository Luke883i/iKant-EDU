import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,mkdtempSync,rmSync} from 'node:fs';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {verifiedArtifactLink,parseHandoffUtc} from '../scripts/build-session-handoff.mjs';

const read=path=>readFileSync(new URL('../'+path,import.meta.url),'utf8');
const prompt=read('project/PROMPT.md');
const guide=read('project/INSTALL_SESSION_CHAT.md');
const workflow=read('.github/workflows/session-handoff.yml');
const HEAD='a'.repeat(40),REPO='Luke883i/iKant-EDU';
const run={id:45882400136,name:'Conversation Handoff Package',path:'.github/workflows/session-handoff.yml',repository:{full_name:REPO},head_sha:HEAD,status:'completed',conclusion:'success'};
const artifact={id:400001,name:`ikant-session-${HEAD}`,expired:false,expires_at:'2026-12-11T00:00:00Z',digest:'sha256:'+'e'.repeat(64),workflow_run:{id:run.id,head_sha:HEAD}};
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
test('H0 startup-only exact ZIP only; Atlas deferred, actual name and non-answer label; physical controls',()=>{
 const owner=read('project/ONESHELL_PRESENTATION.md');
 const check=(p,o,g)=>{
  requiredContract(p,g,workflow);
  assert.match(p,/initial startup-only \(iniziamo\).*H0/);assert.match(p,/ZIP name immediately in PROVA.*H0 ONLY ONE LINK/);assert.match(p,/Atlas deferred to B after H0/);
  assert.match(o,/n\/a - Core Runtime iKant non ancora attivo.*actual A=""/);
  assert.match(o,/after H0 only.*verified H1 extraction in H2, even before diary consent\/readiness or a core turn/);assert.match(o,/matching descriptor path, blob and size/);assert.match(o,/once per HEAD\/chat/);
  assert.match(o,/Atlas deferred; H0 ZIP is the only link/);assert.match(g,/show the exact artifact name plus `\.zip` and its verified direct login-gated link/);
  assert.match(p,/diary_preflight\.status=READY_SCOPED/);assert.match(p,/no fallback bypass/);assert.match(o,/label Host research separately/);
 };
 check(prompt,owner,guide);
 const dir=mkdtempSync(join(tmpdir(),'ikant-startup-lesions-')),path=join(dir,'candidate.md');
 const lesions=[[0,'initial startup-only (iniziamo)','dispatch greeting'],[0,'ZIP name immediately in PROVA','omit ZIP name'],[0,'Atlas deferred to B after H0','Show Atlas during H0'],[1,'n/a - Core Runtime iKant non ancora attivo',''],[1,'after H0 only','during H0'],[1,'even before diary consent/readiness or a core turn','only after diary readiness and a core turn'],[1,'matching descriptor path, blob and size','any URL'],[1,'once per HEAD/chat','every turn'],[2,'exact artifact name plus `.zip`','generic ZIP'],[0,'diary_preflight.status=READY_SCOPED','ignore readiness'],[0,'no fallback bypass','fallback bypass allowed'],[1,'label Host research separately','merge Host research into runtime evidence']];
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
 if(contradicted(r.repository?.full_name,'Luke883i/iKant-EDU')||contradicted(r.name,'Conversation Handoff Package')||contradicted(r.path,'.github/workflows/session-handoff.yml')||contradicted(r.head_sha,head)||contradicted(r.status,'completed')||contradicted(r.conclusion,'success')||contradicted(a.name,'ikant-session-'+head)||a.expired===true||(Number.isFinite(parseHandoffUtc(a.expires_at))&&parseHandoffUtc(a.expires_at)<=parseHandoffUtc(asOf)))return 'DISQUALIFIED';
 const missing=p.incomplete||!Number.isSafeInteger(r.id)||r.id<=0||!Number.isSafeInteger(a.id)||a.id<=0||r.repository?.full_name===undefined||!r.name||!r.path||!r.head_sha||!r.status||!r.conclusion||!a.name||a.workflow_run?.id!==r.id||a.workflow_run?.head_sha!==head||a.expired!==false||!Number.isFinite(parseHandoffUtc(a.expires_at))||(typeof a.digest!=='string'||!/^sha256:[a-f0-9]{64}$/.test(a.digest));
 return missing?'INCOMPLETE':'ELIGIBLE';
}
function select({primary,alternate,complete,alternateComplete=complete,head,headAfter,asOf,asOfPublish}){
 if(headAfter!==head)return {state:'REDISCOVER',link:null};
 const now=asOfPublish??asOf;
 const unknown={state:'DIRECT_LINK_NOT_ATTESTED',link:null};
 if(!Number.isFinite(parseHandoffUtc(now))||typeof head!=='string'||!/^[a-f0-9]{40}$/.test(head))return unknown;
 // Same identity cannot carry contradictory authenticated facts. Ignore absent
 // optional browser URLs, not a supplied contradiction. Validate before filtering.
 const runFields=p=>[p.run?.head_sha,p.run?.name,p.run?.path,p.run?.repository?.full_name,p.run?.status,p.run?.conclusion,p.run?.created_at];
 const artifactFields=p=>[p.run?.id,p.artifact?.workflow_run?.id,p.artifact?.workflow_run?.head_sha,p.artifact?.name,p.artifact?.digest,p.artifact?.expired,p.artifact?.expires_at,p.artifact?.created_at,p.browserUrl];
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
