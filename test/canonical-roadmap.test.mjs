import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {verifyCanonicalRoadmap,verifyCanonicalFiles,renderCanonicalRoadmap} from '../scripts/canonical-roadmap-check.mjs';
const load=()=>JSON.parse(readFileSync(new URL('../contracts/canonical-roadmap.json',import.meta.url),'utf8'));
const files=()=>Object.fromEntries(load().archived_roadmaps.map(p=>[p,JSON.parse(readFileSync(new URL('../'+p,import.meta.url),'utf8'))]));
test('R29 canonical one-source six-stage roadmap and archived predecessors are valid',()=>{
 const c=load();const graphErrors=verifyCanonicalRoadmap(c,{legacySources:files()});
 if(graphErrors.length)throw new Error('R29_GRAPH_FAILURES:'+graphErrors.join(','));
 const fileErrors=verifyCanonicalFiles();
 if(fileErrors.length)throw new Error('R29_FILE_FAILURES:'+fileErrors.join(','));
 assert.equal(renderCanonicalRoadmap(c),readFileSync(new URL('../docs/ROADMAP.md',import.meta.url),'utf8'));
});
test('R29 false external PASS, cycle, missing leaf, duplicated owner mapping and fake baseline are rejected',()=>{
 const c=load(),old=files();const mutate=(fn)=>{const v=structuredClone(c);fn(v);return verifyCanonicalRoadmap(v,{legacySources:old}).join(',');};
 assert.match(mutate(v=>v.stages[2].status='PASS_SCOPED'),/UNATTESTED_PASS|PREMATURE_STATUS_PROMOTION/);
 assert.match(mutate(v=>v.stages[3].needs=['K3']),/NOT_LINEAR/);
 assert.match(mutate(v=>v.stages.pop()),/STAGE_COUNT_DRIFT/);
 assert.match(mutate(v=>v.stages[4].covers=v.stages[4].covers.filter(x=>x!=='M2_GLOBAL')),/MISSING_CROSSWALK|M2_GLOBAL_BEFORE_STAGING/);
 assert.match(mutate(v=>v.stages[3].covers.push('M2_GLOBAL')),/DUPLICATE_CROSSWALK|M2_GLOBAL_BEFORE_STAGING/);
 assert.match(mutate(v=>v.stages[5].scientific_note='W5 requires Render'),/W5_FALSE_RENDER_DEPENDENCY/);
 assert.match(mutate(v=>v.baseline.main_head='0'.repeat(40)),/UNPINNED_SOURCE|SOURCE_CI_EVIDENCE_DRIFT/);
 assert.match(mutate(v=>v.stop.release='AUTHORIZED'),/FALSE_EXTERNAL_AUTHORITY/);
 assert.match(mutate(v=>v.stages[4].scope=''),/INVALID_SCOPE/);
 const forged=structuredClone(old);forged['archive/legacy/contracts/m1-linear-roadmap.json'].roadmap_authority='LIVE';
 assert.match(verifyCanonicalRoadmap(c,{legacySources:forged}).join(','),/COMPETING_ACTIVE_ROADMAP/);
});

test('R29 CI makes canonical-source and physical mutation gates mandatory',()=>{
 const ci=readFileSync(new URL('../.github/workflows/ci.yml',import.meta.url),'utf8');
 assert.ok(ci.includes('node scripts/canonical-roadmap-check.mjs --check'));
 assert.ok(ci.includes('node scripts/canonical-roadmap-mutants.mjs'));
 assert.ok(ci.includes('npm test'));
 assert.ok(ci.includes('node scripts/m1-parity-mutants.mjs'));
 assert.ok(ci.includes('node scripts/m2-mutants.mjs'));
 assert.doesNotMatch(ci,/continue-on-error:\\s*true/);
});


test('COGNITIVE_ROADMAP RED: one canonical, backward-AND cognition/proof/MCP contract must exist',()=>{
 const c=load(),r=c.refactor_hypothesis;
 assert.equal(r?.schema,'ikant-cora-cognitive-roadmap/1','MISSING_BACKWARD_AND_GLOBAL_CONTRACT');
 assert.equal(r?.authority,'SUBORDINATE_TO_CANONICAL_K0_K5');
 assert.equal(r?.status,'PROPOSED_NOT_RUN');
 assert.deepEqual(r.sequence.map(s=>s.id),[
  'K1.REVIEW','K2.LINEAGE','K2.PRECOMMIT','K2.DELTA',
  'K2.CONSUMER','K3.STAGING','K4.CHATGPT','K5.VALUE']);
 assert.equal(r.global_acceptance,'AND_NOT_WEIGHTED');
 assert.equal(r.current_first_open,'K1.REVIEW');
 assert.equal(r.next_engineering_slice,'K2.LINEAGE');
 assert.ok(r.abstract_dod.length>100);
 assert.ok(r.global_engineering_dod.length>100);
 assert.ok(r.sequence.every(s=>s.gates?.length>=2),'SOURCE_RUNTIME_EXTERNAL_LEAVES_MISSING');
});

test('COGNITIVE_ROADMAP G01: backwards AND, 24 typed leaves, source ownership and bounded evidence',()=>{
 const c=load(),r=c.refactor_hypothesis;
 assert.equal(r.sequence.length,8);
 assert.equal(r.global_leaf_ids.length,24);
 assert.equal(r.sequence.at(-1).id,'K5.VALUE');
 assert.equal(r.sequence.filter(s=>s.stage==='K2').length,4);
 assert.equal(r.sequence.every(s=>s.gates.map(g=>g.layer).join('|')==='SOURCE|TARGET_RUNTIME|EXTERNAL'),true);
 assert.equal(r.sequence.filter(s=>s.early_prototype_for.length).length,2);
 assert.deepEqual(r.sequence.find(s=>s.id==='K2.DELTA').early_prototype_for,['R11']);
 assert.deepEqual(r.sequence.find(s=>s.id==='K2.CONSUMER').early_prototype_for,['R12','R13']);
 assert.deepEqual(r.sequence.find(s=>s.id==='K5.VALUE').audit4_owner_ids.slice(0,3),['R11','R12','R13']);
 assert.equal(r.invariants.single_writer,true);
 assert.equal(r.minimality.claim,'CONDITIONAL_FINITE_MINIMUM_NOT_UNIVERSAL_OPTIMUM');
 assert.equal(r.sequence.some(s=>s.status==='PASS_SCOPED'),false);
});
test('COGNITIVE_ROADMAP G02: adversarial source-contract cases fail their independent named oracles',()=>{
 const c=load(),old=files();
 const falsify=(mutate)=>{const z=structuredClone(c);mutate(z.refactor_hypothesis);return verifyCanonicalRoadmap(z,{legacySources:old}).join('|');};
 assert.match(falsify(r=>{r.sequence=r.sequence.filter(s=>s.id!=='K2.CONSUMER')}),/COGNITIVE_CONSUMER_MISSING/);
 assert.match(falsify(r=>{r.status='PASS_SCOPED'}),/REFACTOR_PREMATURE_PASS/);
 assert.match(falsify(r=>{r.sequence[2].requires=[]}),/REFACTOR_CHAIN_BROKEN/);
 assert.match(falsify(r=>{r.sequence[6].stage='K2'}),/REFACTOR_CHAIN_BROKEN/);
 assert.match(falsify(r=>{r.invariants.single_writer=false}),/REFACTOR_OWNER_DRIFT/);
 assert.match(falsify(r=>{r.sequence[1].gates[2].status='PASS_SCOPED'}),/REFACTOR_EXTERNAL_TRUST_FORGED/);
 assert.match(falsify(r=>{r.sequence[4].gates[1].negative_oracle=''}),/REFACTOR_ORACLE_MISSING/);
 assert.match(falsify(r=>{r.sequence[3].audit4_owner_ids=['R11'];r.sequence[3].early_prototype_for=[]}),/REFACTOR_AUDIT_OWNER_DRIFT/);
 assert.match(falsify(r=>{r.minimality.claim='UNIVERSAL_OPTIMUM_PROVEN'}),/REFACTOR_MINIMALITY_OVERCLAIM/);
 assert.match(falsify(r=>{r.invariants.cognitive_benefit_requires_independent_same_llm=false}),/REFACTOR_SELF_REVIEW/);
 assert.match(falsify(r=>{r.global_leaf_ids.pop()}),/REFACTOR_GLOBAL_LEAF_DRIFT/);
 assert.match(falsify(r=>{r.early_study_rule='K2 already proves cognition'}),/REFACTOR_EARLY_RESEARCH_PROMOTION/);
});

test('CORA ITERATION RED: every slice re-falsifies all AND leaves and follows next unresolved',()=>{
 const c=load(),r=c.refactor_hypothesis;
 assert.equal(r?.continuation?.schema,'ikant-cora-post-slice-replan/1','MISSING_POST_SLICE_REVALIDATION_CONTRACT');
 assert.equal(r.continuation?.gate,'AFTER_EVERY_SLICE_AND_HEAD_CHANGE');
 assert.equal(r.continuation?.coverage,'ALL_24_TYPED_AND_42_AUDIT4_AND_39_FINDINGS');
 assert.equal(r.continuation?.next_selection,'FIRST_LIVE_UNRESOLVED_DEPENDENCY');
 assert.equal(r.continuation?.fixed_pr_count,false);
 assert.equal(r.continuation?.no_progress,'BLOCK_AND_REPLAN');
});

test('F04 keeps the inherited global AND and one generated active roadmap',()=>{
 const c=load();assert.equal(c.refactor_hypothesis.global_leaf_ids.length,24);assert.equal(c.roadmap_alignment.convergence.active_route.phases.length,9);assert.match(renderCanonicalRoadmap(c),/Fase operativa corrente:.*F05/);assert.match(renderCanonicalRoadmap(c),/Gate globale indipendente:.*K1.REVIEW/);
});
