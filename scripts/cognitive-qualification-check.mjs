// One actual execution gate; named successful tests are required, not just declarations.
import {spawnSync,execFileSync} from 'node:child_process';
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
const run=(args,timeout=300000)=>{
 const p=spawnSync(process.execPath,args,{encoding:'utf8',timeout,maxBuffer:16*1024*1024});
 if(p.error||p.status!==0){
  console.error(p.stdout,p.stderr);
  const diagnostic=[p.error?.code??'NONE',p.status??'NONE',p.signal??'NONE'].join('/');
  console.error('QUALIFICATION_NATIVE_FAILURE:'+diagnostic+':'+args.join(' '));
  throw Error('QUALIFICATION_NATIVE_FAILURE:'+diagnostic+':'+args.join(' '));
 }
 return p.stdout;
};
export const operationalPaths=Object.freeze(['test/structured-cognitive-voice.test.mjs','test/semantic-generalization.test.mjs','test/cognitive-coordination.test.mjs','test/cognitive-qualification.test.mjs','test/session-transaction-recovery.test.mjs','test/repository-simplification-contract.test.mjs','test/decision-control-contract.test.mjs','test/w2-bounded-fallback.test.mjs']);
export function runOperationalGroups(execute=run){
 let passed=0;
 for(const path of operationalPaths){
  // The historical source/ancestry oracle ran in a native step exceeding five
  // minutes. Give it its own bounded budget, not the shared deadline.
  const budget=path==='test/repository-simplification-contract.test.mjs'?480000:300000;
  const native=execute(['--test','--test-reporter=tap',path],budget);
  const count=Number(/^# pass (\d+)$/m.exec(native)?.[1]);
  assert.ok(Number.isSafeInteger(count)&&count>0,'QUALIFICATION_EMPTY_GROUP:'+path);
  assert.match(native,/^# fail 0$/m,'QUALIFICATION_FAILED_GROUP:'+path);
  assert.match(native,/^# cancelled 0$/m,'QUALIFICATION_CANCELLED_GROUP:'+path);
  passed+=count;
 }
 assert.ok(passed>=operationalPaths.length);
 return passed;
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 const contract=JSON.parse(readFileSync(new URL('../contracts/cognitive-qualification.json',import.meta.url),'utf8'));
 const gold=run(['--test','--test-reporter=tap','--test-name-pattern=^GOLD ','test/e2e.test.mjs']);
 const names=gold.split('\n').filter(l=>/^ok \d+ - GOLD /.test(l)&&!/# (?:SKIP|TODO)/i.test(l));
 for(const {id} of contract.responsibilities){
  assert.ok(names.some(l=>l.includes('GOLD '+id+':')),'MISSING_EXECUTED_POSITIVE:'+id);
  assert.ok(names.some(l=>l.includes('GOLD '+id+' negative:')),'MISSING_EXECUTED_NEGATIVE:'+id);
 }
 const passed=runOperationalGroups();
 const source=execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim();
 console.log(JSON.stringify({schema:'ikant-operational-qualification-run/1',source,gold_responsibilities:contract.responsibilities.length,gold_named_tests:names.length,native_tests:passed,operational_native_groups:operationalPaths.length,external:'BLOCKED_EXTERNAL',scientific_benefit:'NOT_MEASURED'}));
}
