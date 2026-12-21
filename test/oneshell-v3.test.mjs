import test from 'node:test';
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
const script=fileURLToPath(new URL('./oneshell-v3-test.py',import.meta.url));
test('OS/3 source authoring: original roles, one-call adoption, no authority or native claim',()=>{
 const r=spawnSync('python3',['-I','-B',script],{encoding:'utf8',timeout:60000});
 assert.equal(r.status,0,r.stderr||r.stdout);console.log(r.stdout.trim());
});
