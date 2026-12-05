import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {verifiedArtifactLink} from '../scripts/build-session-handoff.mjs';

const read=path=>readFileSync(new URL('../'+path,import.meta.url),'utf8');
const prompt=read('project/PROMPT.md');
const guide=read('project/INSTALL_SESSION_CHAT.md');
const workflow=read('.github/workflows/session-handoff.yml');
const HEAD='a'.repeat(40),REPO='Luke883i/iKant-EDU';
const run={id:45882400136,repository:{full_name:REPO},head_sha:HEAD,status:'completed',conclusion:'success'};
const artifact={id:400001,name:`ikant-session-${HEAD}`,expired:false,expires_at:'2026-12-11T00:00:00Z',digest:'sha256:'+'e'.repeat(64),workflow_run:{id:run.id,head_sha:HEAD}};
const opts={run,artifact,pinnedHead:HEAD,asOf:'2026-11-26T20:20:00Z'};

function requiredContract(p,g,w){
 assert.ok(!p.includes('session-chat-offline-handoff')&&!g.includes('session-chat-offline-handoff'),'STALE_LIVE_WORKFLOW_NAME');
 assert.ok(Buffer.byteLength(p,'utf8')<=8000,'canonical prompt must fit Project limit');
 for(const anchor of ['HANDOFF LINK FIRST','on each explicit link-only or missing-source request','main','SUCCESS','Conversation Handoff Package',
  'ikant-session-<HEAD>','independent SHA-256','artifact-url',
  '/actions/runs/<run_id>/artifacts/<artifact_id>','Expose observed clickable',
  'GitHub login','browser access NOT_ATTESTED','DIRECT_LINK_NOT_ATTESTED',
  'HANDOFF_UNAVAILABLE','no old link','Do not invent rendering, authority, links or native delivery','Ask for one ZIP',
  'BEFORE extracting or executing','Missing digest or failed check','HOST_METHOD_ONLY','SOURCE_FILES'])
   assert.ok(p.toLowerCase().includes(anchor.toLowerCase()),'prompt missing '+anchor);
 for(const anchor of ['current `main` HEAD','expired === false','CANDIDATE_TEST',
  'matching workflow run ID and HEAD','GITHUB_LOGIN_REQUIRED',
  'DIRECT_LINK_NOT_ATTESTED','HANDOFF_UNAVAILABLE','before any uploaded code runs',
  'https://github.com/Luke883i/iKant-EDU/actions/runs/<real_run_id>'])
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
 assert.match(prompt,/Otherwise real SUCCESS run link/);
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
