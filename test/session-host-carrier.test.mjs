// Native voting consumer: authentic checkout required, no external UI or live data.
import test from 'node:test';
import assert from 'node:assert/strict';
import {execFileSync,spawnSync} from 'node:child_process';
import {mkdtempSync,readFileSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';

const root=fileURLToPath(new URL('../',import.meta.url));
test('guarded ordinary Host carrier: real pinned bridge, physical faults and restored controls',{timeout:240000},()=>{
 const head=execFileSync('git',['rev-parse','HEAD'],{cwd:root,encoding:'utf8'}).trim();
 const temp=mkdtempSync(join(tmpdir(),'ikant-host-carrier-native-'));
 try{
  const report=join(temp,'mutations.json');
  const run=spawnSync('python3',[join(root,'scripts/falsify-session-host-carrier.py'),'--checkout',root,'--head',head,'--report',report,'--workers','1'],{cwd:root,encoding:'utf8',timeout:220000,maxBuffer:2*1024*1024});
  assert.equal(run.status,0,run.error?.message??run.stderr??run.stdout);
  const result=JSON.parse(readFileSync(report,'utf8'));
  assert.equal(result.source_head,head);
  assert.equal(result.positive_exit,0);assert.equal(result.restored_exit,0);
  assert.equal(result.positive_tests,'28');assert.equal(result.restored_tests,'28');
  assert.equal(result.candidate_unchanged,true);
  assert.equal(result.mutants.length,25);
  assert.ok(result.mutants.every(x=>x.status==='KILLED'));
 }finally{rmSync(temp,{recursive:true,force:true});}
});
