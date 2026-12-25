import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {verifyK4DualContract,verifyK4DualFiles,k4RouteHeading} from '../scripts/k4-dual-surface-check.mjs';
import {verifyK4DualSurfaceOverlay,verifyCanonicalFiles} from '../scripts/canonical-roadmap-check.mjs';
const read=path=>JSON.parse(readFileSync(new URL('../'+path,import.meta.url),'utf8'));
const clone=x=>structuredClone(x);
const c=()=>read('contracts/k4-dual-surface-dod.json');
const roadmap=()=>read('contracts/canonical-roadmap.json');
const refute=(mod)=>{const x=clone(c());mod(x);return verifyK4DualContract(x).join('|');};
test('K4 D01: single canonical roadmap, 3 global AND gates, 7 intermediates, 17 typed leaves',()=>{
 assert.deepEqual(verifyK4DualContract(c()),[]);
 assert.deepEqual(verifyK4DualFiles(),[]);
 assert.deepEqual(verifyK4DualSurfaceOverlay(roadmap()),[]);
 assert.deepEqual(verifyCanonicalFiles(),[]);
 const v=c();
 assert.deepEqual(v.global_gates.map(x=>x.id),['K4.E','K4.M','K4.P']);
 assert.equal(v.intermediates.length,7);
 assert.equal(v.leaves.length,17);
 assert.equal(v.leaves.filter(x=>x.layer==='EXTERNAL').length,8);
 assert.equal(v.leaves.filter(x=>x.status==='BLOCKED_EXTERNAL').length,8);
});
test('K4 D02: EDU does not require Render, but MCP independently requires real OAuth and K3',()=>{
 const [edu,mcp,parity]=c().global_gates;
 assert.equal(edu.requires_k3,false);
 assert.equal(mcp.requires_k3,true);
 assert.equal(parity.requires_k3,false);
 assert.ok(!edu.requires.includes('K3_SIGNED_TLS_STAGING'));
 assert.ok(mcp.requires.includes('K3_SIGNED_TLS_STAGING'));
 assert.match(refute(v=>v.global_gates[0].requires_k3=true),/K4_GATE_COVERAGE_OR_DEPENDENCY/);
 assert.match(refute(v=>v.global_gates[0].requires.push('K3_SIGNED_TLS_STAGING')),/K4_FALSE_EDU_RENDER_DEPENDENCY/);
});
test('K4 D03: a passing local surface cannot self-declare ChatGPT installed',()=>{
 assert.match(refute(v=>v.global_result='PASS'),/K4_GLOBAL_FALSE_PASS/);
 assert.match(refute(v=>v.leaves.find(x=>x.id==='E03').status='PASS_SCOPED'),/K4_LEAF_FALSE_PASS/);
 assert.match(refute(v=>v.leaves.find(x=>x.id==='M03').status='SUCCESS'),/K4_LEAF_FALSE_PASS/);
 assert.match(refute(v=>v.global_gates[1].status='PASS'),/K4_GATE_COVERAGE_OR_DEPENDENCY/);
});
test('K4 D04: full K2 command lane is NOT automatically exposed as an M2 tool',()=>{
 const m1=read('contracts/m1-turn-parity.json').scope;
 assert.ok(m1.outside_common_parity.includes('K2_explicit_command_lane'));
 assert.ok(m1.outside_common_parity.includes('ChatGPT_UI'));
 assert.ok(m1.outside_common_parity.includes('remote_OAuth'));
 assert.match(refute(v=>v.leaves.find(x=>x.id==='P01').positive='M1 proves ALL K2 commands and UI equivalence.'),/K4_RESTART_OR_SCOPE_OVERCLAIM/);
 const m2=readFileSync(new URL('../src/m2-loopback.mjs',import.meta.url),'utf8');
 assert.match(m2,/if\(body.params.name!==['"]ikant_turn['"]\)/);
 assert.doesNotMatch(m2,/k2_command/);
});
test('K4 D05: ephemeral restart is not a durable replay guarantee',()=>{
 assert.match(c().leaves.find(x=>x.id==='M05').negative,/Ephemeral restart/);
 assert.match(refute(v=>v.leaves.find(x=>x.id==='M05').negative='The system always guarantees durable replay.'),/K4_RESTART_OR_SCOPE_OVERCLAIM/);
});
test('K4 D06: all nine audited findings map to live source/target/external gates',()=>{
 const v=c();
 assert.deepEqual(Object.keys(v.finding_coverage),Array.from({length:9},(_,i)=>'F'+String(i+1).padStart(2,'0')));
 assert.match(refute(v=>delete v.finding_coverage.F05),/K4_FINDING_NOT_RECONCILED:F05/);
 assert.match(refute(v=>v.intermediates[2].leaves=[]),/K4_INTERMEDIATE_GRAPH_DRIFT/);
 assert.match(refute(v=>v.leaves=v.leaves.filter(x=>x.id!=='E05')),/K4_LEAF_COVERAGE_DRIFT/);
});
test('K4 D07: exact PR41 merge SHA is recorded but global K3 remains undeployed',()=>{
 const v=roadmap();
 assert.equal(v.k3_release_candidate.merge_pr,41);
 assert.equal(v.k3_release_candidate.merge_commit,'d7630f615ab7a702cfb0b7bfb56b6098581ae8f3');
 assert.equal(v.k3_release_candidate.merge_tree,'094c44368816907fd970eeeabed253068ef4a6d7');
 assert.equal(v.stages.find(x=>x.id==='K3').status,'NOT_DEPLOYED');
 assert.equal(v.stop.first_open_and,'K1:R01_PUBLIC_RECEIPT');
 assert.equal(v.k4_dual_surface.first_next_slice,'K4.EDU_PROJECT_FIELD_ACCEPTANCE');
});
test('K4 D08: prompt, handoff and UI are source rules, not a native ChatGPT hook',()=>{
 const prompt=readFileSync(new URL('../project/PROMPT.md',import.meta.url),'utf8');
 assert.ok(Buffer.byteLength(prompt)<=8000);
 const heading=k4RouteHeading(prompt);
 assert.ok(heading,'two products / four noninterchangeable routes and scoped source markers');
 for(const neutral of ['## Two products, four noninterchangeable routes','## 2 products/4 noninterchangeable routes'])
  assert.equal(k4RouteHeading(prompt.replace(heading,neutral)),neutral);
 for(const lesion of ['## Four interchangeable products','## Routes',heading+'\n'+heading])
  assert.equal(k4RouteHeading(prompt.replace(heading,lesion)),null,lesion);
 for(const marker of ['HOST_METHOD_ONLY','SESSION_CHAT_LOCAL_NODE','HOST_LANGUAGE_RELAY','LOCAL_MCP_SOFTWARE','NO NATIVE CHATGPT HOOK','No observed runner => HOST_METHOD_ONLY'])
  assert.equal(k4RouteHeading(prompt.replaceAll(marker,'REMOVED')),null,marker);
 assert.match(prompt,/NO NATIVE CHATGPT HOOK/);
 const guide=readFileSync(new URL('../docs/EDU_PROJECT_ACCEPTANCE.md',import.meta.url),'utf8');
 assert.match(guide,/K4\.EDU_PROJECT_FIELD_ACCEPTANCE/);
 assert.match(guide,/NOT_ATTESTED/);
 assert.match(guide,/NO_NATIVE_HOOK/);
});
