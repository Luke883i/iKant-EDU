import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {verifyM2Graph,verifyM2Roadmap} from '../scripts/m2-contract-check.mjs';
const read=p=>JSON.parse(readFileSync(new URL('../'+p,import.meta.url),'utf8'));
test('M2 G01: 19-leaf AND graph and linear roadmap are reachable and refuse external promotion',()=>{
 const c=read('contracts/m2-security-protocol.json'),r=read('archive/legacy/contracts/m2-linear-roadmap.json');
 assert.deepEqual(verifyM2Graph(c),[]);
 assert.deepEqual(verifyM2Roadmap(r,c),[]);
});
test('M2 G02: source lesions cycle, missing leaf, false external acceptance and roadmap fork are detected',()=>{
 const c=read('contracts/m2-security-protocol.json'),r=read('archive/legacy/contracts/m2-linear-roadmap.json');
 const cycle=structuredClone(c);cycle.gates.PROVENANCE.push('M2_GLOBAL');assert.match(verifyM2Graph(cycle).join(','),/CYCLE:/);
 const missing=structuredClone(c);missing.leaves=missing.leaves.filter(x=>x.id!=='P01');assert.match(verifyM2Graph(missing).join(','),/MISSING_ID:/);
 const fake=structuredClone(c);fake.leaves.find(x=>x.id==='X02').status='PASS_GLOBAL';assert.match(verifyM2Graph(fake).join(','),/EXTERNAL_PROMOTED:/);
 const fork=structuredClone(r);fork.slices[3].depends_on=['L1'];assert.match(verifyM2Roadmap(fork,c).join(','),/NOT_LINEAR:/);
});
test('M2 G03: native CI keeps M2 negative votes mandatory, without skipping historic M1',()=>{
 const ci=readFileSync(new URL('../.github/workflows/ci.yml',import.meta.url),'utf8');
 for(const s of ['npm test','node scripts/m1-parity-mutants.mjs','node scripts/m2-contract-check.mjs --check','node scripts/m2-mutants.mjs','node --test checks/m2-sdk-client.test.mjs'])
  assert.ok(ci.includes(s),'MISSING_MANDATORY_CI_'+s);
 assert.doesNotMatch(ci,/continue-on-error:\s*true/);
});
