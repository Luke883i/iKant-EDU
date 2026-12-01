import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,rmSync,writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join,resolve,dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
import {execFileSync,spawnSync} from 'node:child_process';

// Historical VSC30 must be replayed against its original CORE bytes.
// It must not be silently rewritten to accept a newly modified R11/R12 core.
const ROOT=resolve(dirname(fileURLToPath(import.meta.url)),'..');
const REFERENCE='347a54d0e0fcd102a6975ff59df4a7163c56ca70';
const CORE_BLOB='e714db3b09798772302f113786b321b7f2ca05cb';
const FACULTIES_BLOB='053ae91ff40a344292fa84f72ff174b7ccf40da6';
const TEST_BLOB='68c113e2eb257df8d92030bdc5b1569f9bff4da0';
const SCRIPT_BLOB='b0b776c5aac2b2f642712bd7d5b2bbb250d8715d';
const git=(...args)=>execFileSync('git',args,{cwd:ROOT,encoding:'utf8',timeout:15000}).trim();

test('VSC30 frozen 30-case review replays its exact source-bound legacy test in an isolated Git worktree',()=>{
 // Fail closed without a REAL Git history; a .zip without .git is not qualified.
 assert.equal(git('rev-parse',`${REFERENCE}^{commit}`),REFERENCE);
 assert.equal(git('rev-parse',`${REFERENCE}:src/core.mjs`),CORE_BLOB);
 assert.equal(git('rev-parse',`${REFERENCE}:src/faculties.mjs`),FACULTIES_BLOB);
 assert.equal(git('hash-object','checks/v5-review-30-frozen.test.mjs'),TEST_BLOB);
 assert.equal(git('hash-object','scripts/v5-review-30.mjs'),SCRIPT_BLOB);
 const initial=mkdtempSync(join(tmpdir(),'ikant-vsc30-history-'));
 const wt=join(initial,'worktree');
 let active=false;
 try{
  execFileSync('git',['worktree','add','--detach',wt,'HEAD'],{cwd:ROOT,stdio:'pipe',timeout:20000});
  active=true;
  // Restore both original cognitive blobs; never reinterpret old review on new faculties.
  const source=execFileSync('git',['cat-file','blob',CORE_BLOB],{cwd:ROOT,timeout:15000});
  writeFileSync(join(wt,'src/core.mjs'),source);
  const faculties=execFileSync('git',['cat-file','blob',FACULTIES_BLOB],{cwd:ROOT,timeout:15000});
  writeFileSync(join(wt,'src/faculties.mjs'),faculties);
  assert.equal(git('-C',wt,'hash-object','src/core.mjs'),CORE_BLOB);
  assert.equal(git('-C',wt,'hash-object','src/faculties.mjs'),FACULTIES_BLOB);
  const old=spawnSync(process.execPath,['--test','checks/v5-review-30-frozen.test.mjs'],{
   cwd:wt,timeout:180000,encoding:'utf8',maxBuffer:10*1024*1024,env:{...process.env}
  });
  assert.equal(old.status,0,
   `Historical frozen VSC30 suite failed: signal=${old.signal} error=${old.error||''}\n${old.stdout?.slice(-6000)}\n${old.stderr?.slice(-3000)}`);
 }finally{
  if(active){execFileSync('git',['worktree','remove','--force',wt],{cwd:ROOT,stdio:'pipe',timeout:20000});}
  rmSync(initial,{recursive:true,force:true});
 }
});
