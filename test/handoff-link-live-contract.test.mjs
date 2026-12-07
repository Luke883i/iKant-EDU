import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,mkdtempSync,rmSync} from 'node:fs';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {verifiedArtifactLink} from '../scripts/build-session-handoff.mjs';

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

// Source presentation oracle, not a live LLM or browser execution.
test('H0 startup-only exact ZIP only; Atlas deferred, actual name and non-answer label; physical controls',()=>{
 const owner=read('project/ONESHELL_PRESENTATION.md');
 const check=(p,o,g)=>{
  requiredContract(p,g,workflow);
  assert.match(p,/initial startup-only \(iniziamo\).*H0/);assert.match(p,/ZIP name immediately in NEXT.*H0 ONLY ONE LINK/);assert.match(p,/Atlas deferred to B after H0/);
  assert.match(o,/n\/a - Core Runtime iKant non ancora attivo.*actual A=""/);
  assert.match(o,/after H0 only.*verified H2 readiness/);assert.match(o,/matching descriptor path, blob and size/);assert.match(o,/once per HEAD\/chat/);
  assert.match(o,/Atlas deferred; H0 ZIP is the only link/);assert.match(g,/show the exact artifact name plus `\.zip` and its verified direct login-gated link/);
  assert.match(p,/diary_preflight\.status=READY_SCOPED/);assert.match(p,/no fallback bypass/);assert.match(o,/label Host research separately/);
 };
 check(prompt,owner,guide);
 const dir=mkdtempSync(join(tmpdir(),'ikant-startup-lesions-')),path=join(dir,'candidate.md');
 const lesions=[[0,'initial startup-only (iniziamo)','dispatch greeting'],[0,'ZIP name immediately in NEXT','omit ZIP name'],[0,'Atlas deferred to B after H0','Show Atlas during H0'],[1,'n/a - Core Runtime iKant non ancora attivo',''],[1,'after H0 only','during H0'],[1,'matching descriptor path, blob and size','any URL'],[1,'once per HEAD/chat','every turn'],[2,'exact artifact name plus `.zip`','generic ZIP'],[0,'diary_preflight.status=READY_SCOPED','ignore readiness'],[0,'no fallback bypass','fallback bypass allowed'],[1,'label Host research separately','merge Host research into runtime evidence']];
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
