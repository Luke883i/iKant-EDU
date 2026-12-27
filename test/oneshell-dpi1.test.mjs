import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

test('DPI/1 public identity on an unresolved Core request, with empty-A Host service note', () => {
  const run = spawnSync('python3', [fileURLToPath(new URL('./oneshell-dpi1-test.py', import.meta.url))], { encoding: 'utf8', timeout: 120000 });
  assert.equal(run.status, 0, run.stderr || String(run.error));
  const result = JSON.parse(run.stdout);
  assert.equal(result.mode, 'CANDIDATE');
  assert.ok(result.checks >= 91);
  assert.equal(result.node_children, 0);
  assert.equal(result.native_visibility, 'NOT_ATTESTED');
});
