import test from 'node:test';
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
test('Native manifestation: independent capture content, no false delivery or retry',()=>{
 const script=fileURLToPath(new URL('./oneshell-native-manifestation-test.py',import.meta.url));
 const r=spawnSync('python3',['-I','-B',script],{encoding:'utf8',timeout:60000});
 assert.equal(r.status,0,r.stderr||r.stdout);console.log(r.stdout.trim());
});
