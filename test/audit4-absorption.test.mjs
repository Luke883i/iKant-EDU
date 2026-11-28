import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {verifyAudit4Absorption,verifyAudit4Files,renderAudit4Annex} from '../scripts/audit4-absorption-check.mjs';
const load=p=>JSON.parse(readFileSync(new URL('../'+p,import.meta.url),'utf8'));
const get=()=>({c:load('contracts/canonical-roadmap.json'),s:load('contracts/audit4-reflection2-source.json'),i:load('contracts/audit4-evidence-index.json')});
test('AUDIT4 G01: all 42 DoD, 39 findings, 55 edges, 55 sources and owner-stage mappings are absorbed without false PASS',()=>{
 const {c,s,i}=get();
 assert.equal(c.audit4.schema,'ikant-audit4-subordinate-reticulum/1');
 assert.equal(c.audit4.authority,'SUBORDINATE_EVIDENCE_NOT_SECOND_ROADMAP');
 assert.equal(c.audit4.first_safe_slice,'K1a');
 assert.equal(c.audit4.independent_k1_slice,'K1b');
 assert.equal(c.stop.first_open_and,'K1:R01_PUBLIC_RECEIPT');
 assert.equal(s.dod.length,42);assert.equal(s.findings.length,39);
 assert.equal(s.dod.reduce((a,x)=>a+x.dependencies.length,0),55);
 assert.equal(i.source_files.length,55);assert.equal(i.gold_current.length,17);
 assert.equal(i.historical_capability_classes.length,17);assert.equal(i.proposed_negative_tests.length,16);
 const semantic=verifyAudit4Absorption(c,s,i);
 if(semantic.length)throw new Error('AUDIT4_SEMANTIC_FAILURES:'+semantic.join(','));
 const sourceFiles=verifyAudit4Files();
 if(sourceFiles.length)throw new Error('AUDIT4_SOURCE_FAILURES:'+sourceFiles.join(','));
 assert.equal(renderAudit4Annex(c,s,i),readFileSync(new URL('../docs/AUDIT4_ABSORPTION.md',import.meta.url),'utf8'));
});
test('AUDIT4 G02: nine prior semantic survivor classes are now refuted by a separate expected oracle',()=>{
 const apply=fn=>{const x=get();fn(x);return verifyAudit4Absorption(x.c,x.s,x.i).join('|');};
 assert.match(apply(x=>x.s.dod.find(d=>d.id==='R01').dependencies.push('R07')),/DOD_CYCLE:R01|DOD_CYCLE:R07/);
 assert.match(apply(x=>x.s.findings=x.s.findings.filter(f=>f.id!=='FND39')),/FINDING_COVERAGE_INCOMPLETE/);
 assert.match(apply(x=>x.c.stages[2].status='PASS_SCOPED'),/FALSE_STAGE_PASS/);
 assert.match(apply(x=>x.s.dod.find(d=>d.id==='R01').negative_oracle=''),/MISSING_DOD_ORACLE:R01:negative_oracle/);
 assert.match(apply(x=>x.s.dod.find(d=>d.id==='R07').canonical_primary_stage='K1'),/STAGE_ASSIGNMENT_DRIFT:R07/);
 assert.match(apply(x=>x.s.findings.find(f=>f.id==='FND08').primary_dod='R14'),/FINDING_OWNER_STAGE_MISMATCH:FND08/);
 assert.match(apply(x=>x.c.stages[5].positive='Five arms only, unsupported'),/W5_SIX_ARM_PROTOCOL_DRIFT/);
 assert.match(apply(x=>x.c.stages[4].positive='Two-turn smoke only'),/K4_STRESS_DISTINCTION_MISSING/);
 assert.match(apply(x=>x.c.audit4.status='PASS_SCOPED'),/AUDIT4_FALSE_GLOBAL_PASS/);
});
test('AUDIT4 G03: original FAIL_OBSERVED never becomes source-local PASS; synthetic volume never becomes LLM proof',()=>{
 const {c,s,i}=get();
 assert.deepEqual(s.dod.filter(x=>x.original_state==='FAIL_OBSERVED').map(x=>x.id),['R01','R07','R12','R16']);
 assert.equal(i.verified_summary.million_semantic_case_count,1000000);
 assert.equal(i.verified_summary.selected_mutant_cases,13);
 assert.equal(i.verified_summary.direct_mutants_detected,11);
 assert.equal(i.verified_summary.global_dod_attained,false);
 assert.notEqual(c.audit4.status,'PASS_SCOPED');assert.equal(c.audit4.exec_status,'NOT_RUN');
});
test('AUDIT4 G04: mandatory CI votes include inherited and 18 physical new-source falsifiers',()=>{
 const ci=readFileSync(new URL('../.github/workflows/ci.yml',import.meta.url),'utf8');
 for(const cmd of ['npm test','node scripts/canonical-roadmap-check.mjs --check','node scripts/canonical-roadmap-mutants.mjs','node scripts/m1-parity-mutants.mjs','node scripts/m2-mutants.mjs','node scripts/audit4-absorption-check.mjs --check','node scripts/audit4-absorption-mutants.mjs'])assert.ok(ci.includes(cmd),'MISSING_CI_'+cmd);
 assert.doesNotMatch(ci,/continue-on-error:\s*true/);
});
