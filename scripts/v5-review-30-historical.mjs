/**
 * Reproduce the frozen VSC30 report on its HISTORICAL Git source, not R12.
 * The review remains same-author, non-independent and quality-refuted.
 * A current R12 performance claim requires a separate, new blinded evaluation.
 */
import assert from 'node:assert/strict';
import {mkdtempSync,rmSync,writeFileSync,readFileSync,copyFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join,resolve,dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
import {execFileSync,spawnSync} from 'node:child_process';
const ROOT=resolve(dirname(fileURLToPath(import.meta.url)),'..');
const PIN='347a54d0e0fcd102a6975ff59df4a7163c56ca70';
const CORE='e714db3b09798772302f113786b321b7f2ca05cb';
const FACULTIES='053ae91ff40a344292fa84f72ff174b7ccf40da6';
const SCRIPT='b0b776c5aac2b2f642712bd7d5b2bbb250d8715d';
const git=(...args)=>execFileSync('git',args,{cwd:ROOT,encoding:'utf8',timeout:15000}).trim();
const arg=process.argv.find(x=>x.startsWith('--out='));
if(!arg||arg.length<=6)throw Error('VSC30_HISTORICAL_OUT_REQUIRED');
const destination=resolve(process.cwd(),arg.slice(6));
assert.equal(git('rev-parse',PIN+'^{commit}'),PIN);
assert.equal(git('rev-parse',PIN+':src/core.mjs'),CORE);
assert.equal(git('rev-parse',PIN+':src/faculties.mjs'),FACULTIES);
assert.equal(git('hash-object','scripts/v5-review-30.mjs'),SCRIPT);
const dir=mkdtempSync(join(tmpdir(),'ikant-vsc30-replay-'));
const wt=join(dir,'worktree');
let active=false;
try{
 execFileSync('git',['worktree','add','--detach',wt,'HEAD'],{cwd:ROOT,stdio:'pipe',timeout:20000});
 active=true;
 const bytes=execFileSync('git',['cat-file','blob',CORE],{cwd:ROOT,timeout:15000});
 writeFileSync(join(wt,'src/core.mjs'),bytes);
 const facultiesBytes=execFileSync('git',['cat-file','blob',FACULTIES],{cwd:ROOT,timeout:15000});
 writeFileSync(join(wt,'src/faculties.mjs'),facultiesBytes);
 assert.equal(git('-C',wt,'hash-object','src/core.mjs'),CORE);
 assert.equal(git('-C',wt,'hash-object','src/faculties.mjs'),FACULTIES);
 const originalReport=join(dir,'historical-vsc30.json');
 const r=spawnSync(process.execPath,['scripts/v5-review-30.mjs','--out='+originalReport],{
  cwd:wt,timeout:180000,encoding:'utf8',maxBuffer:10*1024*1024,env:{...process.env}
 });
 assert.equal(r.status,0,'VSC30 historical replay failed: '+(r.stderr||r.stdout||'').slice(-3500));
 const result=JSON.parse(readFileSync(originalReport,'utf8'));
 assert.equal(result.reference_head,PIN);
 assert.equal(result.source_blobs.core,CORE);
 assert.equal(result.source_blobs.faculties,FACULTIES);
 assert.equal(result.receipts_valid,30);
 assert.equal(result.review_status,'ASSISTANT_REASONED_NOT_INDEPENDENT');
 assert.equal(result.semantic_truth,'NOT_ATTESTED');
 assert.equal(result.general_quality,'NOT_ATTESTED');
 copyFileSync(originalReport,destination);
 console.log(JSON.stringify({status:'HISTORICAL_REPLAY_ONLY',source_reference:PIN,core_blob:CORE,receipts:result.receipts_valid,
  independent:'NOT_ATTESTED',quality:result.diagnostic_quality_gate,artifact:destination}));
}finally{
 if(active)execFileSync('git',['worktree','remove','--force',wt],{cwd:ROOT,stdio:'pipe',timeout:20000});
 rmSync(dir,{recursive:true,force:true});
}
