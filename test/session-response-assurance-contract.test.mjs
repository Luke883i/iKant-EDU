import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const path=new URL('../contracts/session-response-assurance.json',import.meta.url);
const read=()=>JSON.parse(readFileSync(path,'utf8'));
const ids=a=>a.map(x=>typeof x==='string'?x:x.id);
function validate(c){
 const problems=[];
 const unique=(list,n,code)=>{if(!Array.isArray(list)||list.length!==n||new Set(ids(list)).size!==n)problems.push(code);};
 if(c.schema!=='ikant-session-response-assurance/1'||c.base!=='4f81199e40f3dd727e1c204ece6f44cc648e33a4'||c.base_tree!=='22e2f997ce976d786cde7ecd91c361ef41fb68ef')problems.push('HISTORICAL_GIT_DRIFT');
 unique(c.findings,15,'FINDINGS_LOSS');unique(c.evidence?.native_groups?.names,27,'TESTS_LOSS');unique(c.evidence?.source_mutants?.names,10,'MUTANTS_LOSS');
 if(!c.findings.every(x=>/^F\d\d$/.test(x.id)&&x.owner&&x.priority))problems.push('FINDING_OWNERS');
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
 [x=>x.evidence.forensic_result_input.sha256='f'.repeat(64),'EVIDENCE_HASH_DRIFT']
 ];
 for(const [mutate,expect] of attacks){const x=read();mutate(x);assert.ok(validate(x).includes(expect),'CONTRACT_MUTANT_SURVIVED:'+expect);}
 assert.equal(attacks.length,12);
});
