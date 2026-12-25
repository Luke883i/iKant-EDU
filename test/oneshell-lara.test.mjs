import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
test('LARA prepublication scope repair and 100000 semantic cases', () => {
  const run = spawnSync('python3', [fileURLToPath(new URL('./oneshell-lara-test.py', import.meta.url))], { encoding: 'utf8', timeout: 120000 });
  assert.equal(run.status, 0, run.stderr || String(run.error));
  const result = JSON.parse(run.stdout);
  assert.equal(result.campaign.cases, 100000);
  assert.equal(result.campaign.unique_tuples, 100000);
  assert.equal(result.campaign.mismatches, 0);
  assert.equal(result.native_visibility, 'NOT_ATTESTED');
});

test('LARA/2 adaptive multichannel selection and controlled egress', () => {
  const run = spawnSync('python3', [fileURLToPath(new URL('./oneshell-lara-adaptive-test.py', import.meta.url))], { encoding: 'utf8', timeout: 120000 });
  assert.equal(run.status, 0, run.stderr || String(run.error));
  const result = JSON.parse(run.stdout);
  assert.equal(result.campaign.cases, 131072);
  assert.equal(result.campaign.unique_tuples, 131072);
  assert.equal(result.campaign.mismatches, 0);
  assert.equal(result.campaign.rescued_over_raw, 5635);
  assert.equal(result.native_visibility, 'NOT_ATTESTED');
  assert.ok(result.controls.includes('second independent alternative'));
  assert.ok(result.controls.includes('second publication denied'));
});

 test('AXON/1 temporal transitions and cross-layer source alignment', () => {
  const run = spawnSync('python3', [fileURLToPath(new URL('./oneshell-lara-adaptive-test.py', import.meta.url)), '--axon-only'], { encoding: 'utf8', timeout: 120000 });
  assert.equal(run.status, 0, run.stderr || String(run.error));
  const result = JSON.parse(run.stdout);
  assert.equal(result.temporal.cases, 131072);
  assert.equal(result.temporal.unique_tuples, 131072);
  assert.equal(result.temporal.mismatches, 0);
  assert.equal(result.temporal.accepted + result.temporal.rejected, 131072);
  assert.equal(result.temporal.recheck_matched, result.temporal.accepted);
  assert.equal(result.source.mutants, 13);
  assert.equal(result.native_visibility, 'NOT_ATTESTED');
});

 test('WHR/1 declarative WHAT HOW RESULT, open qualified methods and fail-closed capture', () => {
  const run = spawnSync('python3', [fileURLToPath(new URL('./oneshell-lara-adaptive-test.py', import.meta.url)), '--whr-only'], { encoding: 'utf8', timeout: 120000 });
  assert.equal(run.status, 0, run.stderr || String(run.error));
  const result = JSON.parse(run.stdout);
  assert.equal(result.campaign.cases, 16384);
  assert.equal(result.campaign.mismatches, 0);
  assert.equal(result.campaign.unsafe, 0);
  assert.equal(result.source.mutants, 11);
  assert.equal(result.native_visibility, 'NOT_ATTESTED');
  assert.ok(result.controls.includes('WHR06 new qualified method accepted without priority'));
  assert.ok(result.controls.includes('WHR27 forged independent proof rejected'));
  assert.ok(result.controls.includes('WHR34 controlled one callback'));
});
