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
 const forged=structuredClone(old);forged['contracts/m1-linear-roadmap.json'].roadmap_authority='LIVE';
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
