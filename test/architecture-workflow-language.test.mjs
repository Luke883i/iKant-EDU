import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {workflowLanguageReport,validateWorkflowLanguage,parseWorkflow} from '../scripts/architecture-workflow-language.mjs';
const registry=()=>JSON.parse(readFileSync(new URL('../contracts/architecture-workflow-language.json',import.meta.url),'utf8'));
test('Workflow D1: all tracked GitHub workflows and job identifiers are included with human alternatives',()=>{
 const report=workflowLanguageReport();
 assert.deepEqual(report.errors,[]);
 assert.equal(report.workflows.length,5);
 assert.equal(report.workflows.reduce((n,x)=>n+x.jobs.length,0),22);
 assert.ok(report.workflows.reduce((n,x)=>n+x.coded_step_count,0)>=40);
 assert.equal(report.limits.workflow_identity_changes,'NOT_APPLIED');
 assert.ok(report.workflows.find(x=>x.path.endsWith('/ci.yml')).jobs.includes('test'));
});
test('Workflow D2: removing one actual workflow or job from the candidate register is detected',()=>{
 const r=workflowLanguageReport(),b=registry();
 const missing=structuredClone(b);missing.entries.pop();
 assert.ok(validateWorkflowLanguage(missing,r).includes('WORKFLOW_COVERAGE_DRIFT'));
 const jobs=structuredClone(b);delete jobs.entries.find(x=>x.path.endsWith('/ci.yml')).proposed_job_labels.test;
 assert.ok(validateWorkflowLanguage(jobs,r).some(x=>x.startsWith('JOB_COVERAGE_DRIFT')));
});
test('Workflow D3: a stage-coded label, duplicate target, or forged external approval must fail',()=>{
 const r=workflowLanguageReport(),b=registry();
 const phase=structuredClone(b);phase.entries[0].proposed_display='K5 experimental phase gate';
 assert.ok(validateWorkflowLanguage(phase,r).some(x=>x.startsWith('PHASE_CODE_IN_HUMAN_NAME')));
 const duplicate=structuredClone(b);duplicate.entries[1].proposed_path=duplicate.entries[0].proposed_path;
 assert.ok(validateWorkflowLanguage(duplicate,r).some(x=>x.startsWith('BAD_CANDIDATE_PATH')));
 const forged=structuredClone(b);forged.entries[0].external_consumer_closure='PASS_GLOBAL';
 assert.ok(validateWorkflowLanguage(forged,r).some(x=>x.startsWith('FORGED_RENAME_ACCEPTANCE')));
});
test('Workflow parser: events and jobs must not be confused',()=>{
 const p=parseWorkflow('.github/workflows/example.yml','name: Example\non:\n  push:\n  schedule:\n    - cron: x\njobs:\n  build:\n    runs-on: ubuntu-latest\n');
 assert.deepEqual(p.events,['push','schedule']);
 assert.deepEqual(p.jobs,['build']);
});

test('Workflow language catches compound historical codes and proposes non-phase step titles',()=>{
 const sample=[
  'name: Source checks','on: [push]','jobs:','  assess:','    runs-on: ubuntu-latest',
  '    steps:','      - name: K2H complete session source contract',
  '      - name: V5H historical verification',
  '      - name: H4.2 staging fixture mutation',
  '      - name: M2 physical adversarial falsifiers'].join('\n');
 const r=parseWorkflow('.github/workflows/synthetic.yml',sample);
 assert.equal(r.steps.length,4);
 for(const s of r.steps){
  assert.ok(s.phase_tokens.length>0,'COMPOUND_PHASE_CODE_MISSED:'+s.name);
  assert.equal(s.decision,'PROPOSED_UNAPPLIED');
  assert.ok(s.proposed_display.length>5);
  assert.doesNotMatch(s.proposed_display,/^(?:K\d|V\d|H\d|M\d)/i);
 }
 const actual=workflowLanguageReport();
 assert.ok(actual.workflows.every(w=>w.steps.every(s=>s.proposed_display&&s.decision==='PROPOSED_UNAPPLIED')));
});

test('Workflow language distinguishes development-stage codes from SDK and SLSA protocol versions',()=>{
 const sample=[
  'name: Stable standards','on: [push]','jobs:','  verify:','    steps:',
  '      - name: Generate trusted Sigstore-backed SLSA v1 provenance',
  '      - name: M2 official SDK v2 client interoperability',
  '      - name: K3 exact K1 artifact startup',
  '      - name: Upload reproducible V5 reports',
  '      - name: H4.2 self-contained Stage0 and helper negatives'].join('\n');
 const r=parseWorkflow('.github/workflows/synthetic.yml',sample);
 assert.deepEqual(r.steps[0].phase_tokens,[]);
 assert.deepEqual(r.steps[1].phase_tokens,['m2']);
 assert.deepEqual(r.steps[2].phase_tokens,['k1','k3']);
 assert.deepEqual(r.steps[3].phase_tokens,['v5']);
 assert.deepEqual(r.steps[4].phase_tokens,['h4.2','stage0']);
 assert.ok(r.steps[1].proposed_display.includes('SDK v2'));
 assert.ok(r.steps[0].proposed_display.includes('SLSA v1'));
 assert.doesNotMatch(r.steps[2].proposed_display,/\bK1\b|\bK3\b/);
 assert.doesNotMatch(r.steps[4].proposed_display,/\bStage0\b|\bH4\.2\b/);
});
