import test from 'node:test';
import assert from 'node:assert/strict';
import {spawnSync,execFileSync} from 'node:child_process';
import {readFileSync,writeFileSync,mkdtempSync,rmSync,mkdirSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join,resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {buildConsumerEvidence} from '../scripts/architecture-consumer-evidence.mjs';
const ROOT=resolve(fileURLToPath(new URL('..',import.meta.url)));
test('D2 native import trace records the actual host-bootstrap dynamic edge, not inferred external execution',{timeout:35000},()=>{
 const scratch=mkdtempSync(join(tmpdir(),'ikant-architecture-native-trace-'));
 const traceFile=join(scratch,'trace.jsonl');
 try{
  const head=execFileSync('git',['rev-parse','HEAD'],{cwd:ROOT,encoding:'utf8'}).trim();
  const proc=spawnSync(process.execPath,
   ['--no-warnings','--experimental-loader','./scripts/architecture-import-trace-loader.mjs',
    'src/session-bootstrap.mjs','--host-ingress',head],
   {cwd:ROOT,encoding:'utf8',timeout:25000,
    env:{...process.env,IKANT_ARCH_TRACE_PATH:traceFile,
     IKANT_SESSION_ALLOW_DURABLE:'',IKANT_SESSION_DB_PATH:'',IKANT_SESSION_PROVIDER_ENABLED:'0'},
    input:JSON.stringify({text:'Distingui una fonte da una deduzione.',requestId:'architecture-trace-1',session:'architecture'})+'\n'});
  assert.equal(proc.status,0,proc.stderr);
  const rows=readFileSync(traceFile,'utf8').split('\n').filter(Boolean).map(JSON.parse);
  assert.ok(rows.every(x=>x.schema==='ikant-architecture-import-edge/1'));
  assert.ok(rows.some(x=>x.consumer==='src/session-bootstrap.mjs'&&
    x.provider==='src/session-chat.mjs'&&x.specifier==='./session-chat.mjs'),
    'LIVE_DYNAMIC_BOOTSTRAP_IMPORT_NOT_SEEN');
  const receipt=proc.stdout.trim().split('\n').map(JSON.parse)[0];
  assert.equal(receipt.status,'PASS_SCOPED');
  const actual=buildConsumerEvidence({trace:rows});
  assert.ok(actual.counts.traced_edges>=1);
  assert.equal(actual.acceptance.all_consumers,'NOT_ATTESTED');
  const keep=process.env.IKANT_ARCH_TRACE_SAVE_DIR;
  if(keep){mkdirSync(keep,{recursive:true});writeFileSync(join(keep,'trace.jsonl'),
    rows.map(x=>JSON.stringify(x)).join('\n')+'\n');}
 }finally{rmSync(scratch,{recursive:true,force:true});}
});