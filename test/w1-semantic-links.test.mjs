import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync,writeFileSync,copyFileSync,mkdtempSync,mkdirSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join,resolve} from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';

const repo=resolve(fileURLToPath(new URL('..',import.meta.url)));
const names=['core.mjs','faculties.mjs','store.mjs','oneshell.mjs','openai-responses.mjs','cognitive-backlog.mjs'];
const digest=x=>createHash('sha256').update(x).digest('hex');
const blob=b=>createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex');
function evidence(){
 const text='Spiega il metodo';const answer='Risposta provvisoria verificabile.';const head='b267a2821ed525f6ae589abaddf3890f5c021255';
 const r={evidence_class:'LOCAL_SOFTWARE_SELF_RECEIPT',scope:'demo:trial',seq:1,turn:1,request_id:'r1',
  request_sha256:digest(text),answer_sha256:digest(answer),provider_invoked:true,
  durable_write:'NOT_ATTESTED_BY_CORE',native_chat_delivery:'NOT_ATTESTED',external_truth:'NOT_ATTESTED'};
 for(const k of ['integration_sha256','reflection_sha256','central_coherence_sha256','self_regulation_sha256',
 'feedback_binding_sha256','response_observation_sha256','state_sha256'])r[k]=digest(k);
 const slots={ESITO:'PASS_SCOPED | RUNTIME_LOCALE_VERIFICATO',A:answer};
 const document={host_language_request:{event:'host_language_request',status:'AWAITING_HOST',source_head:head,
 requestId:'r1',session:'trial',input:text,contributions:['OBSERVER'],instructions:'OBSERVER: review the answer'},
 owner_output:{schema:'ikant-edu-session-host-ingress/1',status:'PASS_SCOPED',owner_status:'PASS_SCOPED',
 new_turn:true,origin:'SESSION_CHAT_LOCAL_NODE',source_git_head:head,owner_receipt:r,
 oneshell:{origin:'SESSION_CHAT_LOCAL_NODE',receipt_class:'LOCAL_SOFTWARE_SELF_RECEIPT',slots},
 visual:{route:'SESSION_CHAT_LOCAL_NODE',header:{logo_status:'VERIFIED'},slots,original_a_sha256:digest(answer)},
 native_chat_delivery:'NOT_ATTESTED',language_transport:'HOST_CANDIDATE_RELAYED_TO_EXISTING_CORE',mcp_invoked:false}};
 return {evidence:[document],expectedHead:head};
}

function fixture(){
 const top=mkdtempSync(join(tmpdir(),'ikant-w1-links-'));
 mkdirSync(join(top,'src'));for(const f of names)copyFileSync(join(repo,'src',f),join(top,'src',f));
 return {top,core:join(top,'src/core.mjs'),backlog:join(top,'src/cognitive-backlog.mjs')};
}
const invoke=async f=>{
 const {buildCognitiveBacklog}=await import(pathToFileURL(f.backlog).href+'?case='+Math.random());
 return buildCognitiveBacklog(evidence());
};
function scoped(name,fn){test(name,async()=>{const f=fixture();try{await fn(f);}finally{rmSync(f.top,{recursive:true,force:true});}});}

scoped('W1 original 12 code coordinates reconstructed identically',async f=>{
 const b=await invoke(f);const rows=Object.fromEntries(Object.entries(b.turns[0].as_is).map(([k,v])=>[k,v.source_path]));
 assert.match(rows.voce,/src\/core\.mjs:750 cognitiveTurn → src\/core\.mjs:886 verifyLocalTurnReceipt/);
 assert.match(rows.criteri,/src\/core\.mjs:525 evaluateCentralCoherence → src\/core\.mjs:1130 deriveSelfRegulation/);
 assert.match(rows.stato,/src\/store\.mjs:24 StateVault → src\/store\.mjs:81 commit/);
 assert.equal(Object.keys(rows).length,6);
});
scoped('W1 benign line insertion: only one Git pin edit; all 12 coordinates follow symbols',async f=>{
 const src=readFileSync(f.core,'utf8');const orig=readFileSync(f.backlog,'utf8');
 const revised=src.replace('export async function cognitiveTurn(', '// W1 BENIGN CHANGE ONLY\nexport async function cognitiveTurn(');
 assert.notEqual(src,revised);
 writeFileSync(f.core,revised);
 const old=blob(Buffer.from(src)),neu=blob(Buffer.from(revised));
 assert.ok(orig.includes(old));
 writeFileSync(f.backlog,orig.replace(old,neu));
 const b=await invoke(f);
 assert.match(b.turns[0].as_is.voce.source_path,/src\/core\.mjs:751 cognitiveTurn → src\/core\.mjs:887 verifyLocalTurnReceipt/);
 assert.match(b.turns[0].as_is.criteri.source_path,/src\/core\.mjs:525 evaluateCentralCoherence → src\/core\.mjs:1131 deriveSelfRegulation/);
 assert.equal(b.source_identity.paths,5);
});
scoped('W1 unpinned source drift is rejected',async f=>{
 const src=readFileSync(f.core,'utf8');
 writeFileSync(f.core,src.replace('export async function cognitiveTurn(','// drift\nexport async function cognitiveTurn('));
 await assert.rejects(invoke(f),/COGNITIVE_BACKLOG_SOURCE_COORDINATE_DRIFT/);
});
scoped('W1 rewritten anchor symbol with repin is rejected',async f=>{
 const src=readFileSync(f.core,'utf8'),orig=readFileSync(f.backlog,'utf8');
 const changed=src.replace('export async function cognitiveTurn(','export async function renamedTurn(');
 writeFileSync(f.core,changed);writeFileSync(f.backlog,orig.replace(blob(Buffer.from(src)),blob(Buffer.from(changed))));
 await assert.rejects(invoke(f),/COGNITIVE_BACKLOG_SOURCE_ANCHOR_AMBIGUOUS/);
});
scoped('W1 duplicate anchor declaration with repin is rejected',async f=>{
 const src=readFileSync(f.core,'utf8'),orig=readFileSync(f.backlog,'utf8');
 const changed='export async function cognitiveTurn(){return null;}\n'+src;
 writeFileSync(f.core,changed);writeFileSync(f.backlog,orig.replace(blob(Buffer.from(src)),blob(Buffer.from(changed))));
 await assert.rejects(invoke(f),/COGNITIVE_BACKLOG_SOURCE_ANCHOR_AMBIGUOUS/);
});

scoped('W1 warmed cache still verifies pinned bytes on every report',async f=>{
 const {buildCognitiveBacklog}=await import(pathToFileURL(f.backlog).href+'?cache-test');
 const b=buildCognitiveBacklog(evidence());
 assert.equal(b.source_identity.paths,5);
 const core=readFileSync(f.core,'utf8');
 writeFileSync(f.core,core.replace('export async function cognitiveTurn(','// altered after warm-cache\nexport async function cognitiveTurn('));
 assert.throws(()=>buildCognitiveBacklog(evidence()),/COGNITIVE_BACKLOG_SOURCE_COORDINATE_DRIFT/);
});
