import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const path=new URL('../contracts/session-response-assurance.json',import.meta.url);
const read=()=>JSON.parse(readFileSync(path,'utf8'));
const ids=a=>a.map(x=>typeof x==='string'?x:x.id);
const EXPECTED_FINDINGS=[["F01","response_boundary"],["F02","typed_diagnostics"],["F03","commit_aware_reconciliation"],["F04","commit_aware_reconciliation"],["F05","typed_diagnostics"],["F06","structured_voice"],["F07","commit_aware_reconciliation"],["F08","typed_diagnostics"],["F09","evidence_provenance"],["F10","structured_voice"],["F11","response_boundary"],["F12","evidence_provenance"],["F13","typed_diagnostics"],["F14","structured_voice"],["F15","full_consumer_acceptance"]];
const EXPECTED_HISTORICAL_GROUPS=[
 "T01-valid",
 "T02-newline",
 "T03-format-matrix",
 "T04-length",
 "T05-identity",
 "T06-challenge",
 "T07-digest-id-schema",
 "T08-timeout",
 "T09-channel-close",
 "T10-precommit",
 "T11-postcommit",
 "T12-delivery-fault",
 "T13-two-turns",
 "T14-restart-ephemeral",
 "T15-restart-durable",
 "T16-sqlite-rollback",
 "T17-sqlite-postcommit",
 "T18-safe-error",
 "T19-receipt",
 "T20-oneshell",
 "T21-selflens",
 "T22-selflens-failure",
 "T23-commit-integrity",
 "T24-error-prefix",
 "T25-postcommit-receipt",
 "T26-renderer-multiline",
 "T27-wire-size"
];
const EXPECTED_MUTANTS=["M01","M02","M03","M04","M05","M06","M07","M08","M09","M10"];
const EXPECTED_WORKSTREAMS=[["evidence_provenance","CURRENT_PR"],["response_boundary","CURRENT_PR"],["typed_diagnostics","CURRENT_PR"],["commit_aware_reconciliation","PREPARED_NOT_IMPLEMENTED"],["full_consumer_acceptance","PREPARED_NOT_IMPLEMENTED"],["structured_voice","PREPARED_NOT_IMPLEMENTED"]];

function validate(c){
 const problems=[];
 const unique=(list,n,code)=>{if(!Array.isArray(list)||list.length!==n||new Set(ids(list)).size!==n)problems.push(code);};
 if(c.schema!=='ikant-session-response-assurance/1'||c.base!=='4f81199e40f3dd727e1c204ece6f44cc648e33a4'||c.base_tree!=='22e2f997ce976d786cde7ecd91c361ef41fb68ef')problems.push('HISTORICAL_GIT_DRIFT');
 unique(c.findings,15,'FINDINGS_LOSS');unique(c.evidence?.native_groups?.names,27,'TESTS_LOSS');unique(c.evidence?.source_mutants?.names,10,'MUTANTS_LOSS');
 if(!c.findings.every(x=>/^F\d\d$/.test(x.id)&&x.owner&&x.priority))problems.push('FINDING_OWNERS');
 const exact=(actual,expected,code)=>{if(JSON.stringify(actual)!==JSON.stringify(expected))problems.push(code);};
 exact(c.findings.map(x=>[x.id,x.owner]),EXPECTED_FINDINGS,'FINDINGS_IDENTITY_CHANGED');
 exact(c.evidence?.native_groups?.names,EXPECTED_HISTORICAL_GROUPS,'TESTS_IDENTITY_CHANGED');
 exact(c.evidence?.source_mutants?.names,EXPECTED_MUTANTS,'MUTANTS_IDENTITY_CHANGED');
 exact(c.semantic_dod?.map(x=>[x.id,x.scope]),EXPECTED_WORKSTREAMS,'WORKSTREAM_IDENTITY_CHANGED');
 if(c.evidence?.native_groups?.historical_pass_scoped!==27||
    c.evidence?.source_mutants?.historical_killed!==10||
    c.evidence?.source_mutants?.historical_executed!==10||
    c.evidence?.native_groups?.native_on_current_candidate!=='NOT_RUN')
   problems.push('HISTORICAL_RUN_CLAIMS_CHANGED');

 if(c.evidence?.historical_completion?.actual_received_bytes!=='UNKNOWN'||c.evidence?.historical_completion?.utf16!==5637||
    c.evidence?.historical_completion?.source!=='HOST_PREPARED_FILE_NOT_NODE_ORIGINAL_READBACK'||
    c.external?.historical_state_commit!=='UNKNOWN')problems.push('HISTORICAL_CAUSALITY_FORGED');
 if(c.evidence?.session_continuity?.same_session!==false||c.evidence?.session_continuity?.first===c.evidence?.session_continuity?.second)problems.push('SESSION_SCOPE_FORGED');
 const s=c.semantic_dod??[];unique(s,6,'WORKSTREAM_LOSS');
 if(s.filter(x=>x.scope==='CURRENT_PR').length!==3||s.filter(x=>x.scope==='PREPARED_NOT_IMPLEMENTED').length!==3||
   (c.checklist??[]).some(x=>x.scope==='PREPARED_NOT_IMPLEMENTED'&&x.status!=='NOT_RUN'))problems.push('DEFERRED_MISTREATED_AS_DONE');
 if(c.a0?.oracle!=='SOURCE_AND_RUNTIME_AND_EXTERNAL; staged current-pr gate includes provenance, response boundary, typed diagnostics. Deferred work is not accepted.'||
   c.external?.production_canary!=='NOT_AUTHORIZED')problems.push('EXTERNAL_AUTHORITY_FORGED');
 const metrics=c.metrics??[],bound=metrics.find(x=>x.id==='max_ikant_answer_utf16');
 if(bound?.target!==4096||!metrics.some(x=>x.id==='untrusted_error_prefix_pass_through'&&x.target===0)||
    !metrics.some(x=>x.id==='precommit_reject_state_writes'&&x.target===0))problems.push('SAFETY_METRICS_REPLACED');
 if(!/^([a-f0-9]{64})$/.test(c.evidence?.forensic_result_input?.sha256??'')||
    c.evidence?.forensic_result_input?.sha256!=='9717090cbfd84fb016fcc0f0c9289b7b70a20a535a6e614cff1ba7764402fa11')problems.push('EVIDENCE_HASH_DRIFT');
 return problems;
}
test('Forensic baseline and staged acceptance preserve all original evidence and gaps',()=>assert.deepEqual(validate(read()),[]));
test('Twelve independent contract lesions cannot silently promote incomplete assurance',()=>{
 const attacks=[
 [x=>x.findings.pop(),'FINDINGS_LOSS'],[x=>x.evidence.native_groups.names.pop(),'TESTS_LOSS'],
 [x=>x.evidence.source_mutants.names.pop(),'MUTANTS_LOSS'],
 [x=>x.findings[0].owner=null,'FINDING_OWNERS'],
 [x=>x.evidence.historical_completion.actual_received_bytes='ATTESTED','HISTORICAL_CAUSALITY_FORGED'],
 [x=>x.external.historical_state_commit='PASS_SCOPED','HISTORICAL_CAUSALITY_FORGED'],
 [x=>x.evidence.session_continuity.same_session=true,'SESSION_SCOPE_FORGED'],
 [x=>x.semantic_dod.pop(),'WORKSTREAM_LOSS'],
 [x=>x.checklist.find(i=>i.scope==='PREPARED_NOT_IMPLEMENTED').status='PASS','DEFERRED_MISTREATED_AS_DONE'],
 [x=>x.external.production_canary='ALLOWED','EXTERNAL_AUTHORITY_FORGED'],
 [x=>x.metrics.find(i=>i.id==='max_ikant_answer_utf16').target=20000,'SAFETY_METRICS_REPLACED'],
 [x=>x.evidence.forensic_result_input.sha256='f'.repeat(64),'EVIDENCE_HASH_DRIFT'],
 [x=>x.findings[0].id='F99','FINDINGS_IDENTITY_CHANGED'],
 [x=>x.findings[0].owner='structured_voice','FINDINGS_IDENTITY_CHANGED'],
 [x=>x.evidence.native_groups.names[0]='T99-fake','TESTS_IDENTITY_CHANGED'],
 [x=>x.evidence.source_mutants.names[0]='M99','MUTANTS_IDENTITY_CHANGED'],
 [x=>x.semantic_dod[0].scope='CURRENT_PR_RELEASED','WORKSTREAM_IDENTITY_CHANGED'],
 [x=>x.evidence.source_mutants.historical_killed=0,'HISTORICAL_RUN_CLAIMS_CHANGED']
 ];
 for(const [mutate,expect] of attacks){const x=read();mutate(x);assert.ok(validate(x).includes(expect),'CONTRACT_MUTANT_SURVIVED:'+expect);}
 assert.equal(attacks.length,18);
});
