// One actual execution gate; named successful tests are required, not just declarations.
import {spawnSync,execFileSync} from 'node:child_process';
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
const contract=JSON.parse(readFileSync(new URL('../contracts/cognitive-qualification.json',import.meta.url),'utf8'));
const run=args=>{
 const p=spawnSync(process.execPath,args,{encoding:'utf8',timeout:300000,maxBuffer:16*1024*1024});
 if(p.error||p.status!==0){
  console.error(p.stdout,p.stderr);
  const diagnostic=[p.error?.code??'NONE',p.status??'NONE',p.signal??'NONE'].join('/');
  console.error('QUALIFICATION_NATIVE_FAILURE:'+diagnostic+':'+args.join(' '));
  throw Error('QUALIFICATION_NATIVE_FAILURE:'+diagnostic+':'+args.join(' '));
 }
 return p.stdout;
};
const gold=run(['--test','--test-reporter=tap','--test-name-pattern=^GOLD ','test/e2e.test.mjs']);
const names=gold.split('\n').filter(l=>/^ok \d+ - GOLD /.test(l)&&!/# (?:SKIP|TODO)/i.test(l));
for(const {id} of contract.responsibilities){
 assert.ok(names.some(l=>l.includes('GOLD '+id+':')),'MISSING_EXECUTED_POSITIVE:'+id);
 assert.ok(names.some(l=>l.includes('GOLD '+id+' negative:')),'MISSING_EXECUTED_NEGATIVE:'+id);
}
const paths=['test/structured-cognitive-voice.test.mjs','test/semantic-generalization.test.mjs','test/cognitive-coordination.test.mjs','test/cognitive-qualification.test.mjs','test/session-transaction-recovery.test.mjs','test/repository-simplification-contract.test.mjs','test/decision-control-contract.test.mjs','test/w2-bounded-fallback.test.mjs'];
// The genealogy-heavy source contract runs in its own bounded subprocess.
// Do not drop any original file or treat a timeout as a successful test.
const history='test/repository-simplification-contract.test.mjs';
const groups=[paths.filter(path=>path!==history),[history]];
assert.deepEqual(groups.flat().sort(),[...paths].sort());
let passed=0;
for(const group of groups){
 const native=run(['--test','--test-reporter=tap',...group]);
 const count=Number(/^# pass (\d+)$/m.exec(native)?.[1]);
 assert.ok(count>=group.length);assert.match(native,/^# fail 0$/m);
 assert.match(native,/^# cancelled 0$/m);
 passed+=count;
}
const source=execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim();
console.log(JSON.stringify({schema:'ikant-operational-qualification-run/1',source,gold_responsibilities:contract.responsibilities.length,gold_named_tests:names.length,native_tests:passed,operational_native_groups:paths.length,external:'BLOCKED_EXTERNAL',scientific_benefit:'NOT_MEASURED'}));
