import test from 'node:test';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {snapshot} from '../scripts/architecture-census.mjs';

test('D1 independent ESM public namespaces are all represented by the canonical source catalog',{timeout:130000},()=>{
 const raw=execFileSync(process.execPath,['--no-warnings','--experimental-vm-modules',
  'scripts/architecture-d0d2-observe.mjs'],{cwd:new URL('../',import.meta.url),
   encoding:'utf8',timeout:120000,maxBuffer:64*1024*1024});
 const witness=JSON.parse(raw),legacy=snapshot().census;
 assert.equal(witness.pass_scope.D1,true,JSON.stringify(witness.issues));
 const names=new Set(legacy.symbols.map(s=>JSON.stringify([s.owner,s.name])));
 const missing=witness.exports.filter(x=>!names.has(JSON.stringify([x.owner,x.name])));
 assert.deepEqual(missing,[],'D1_MISSING_ESM_EXPORTS:'+JSON.stringify(missing));
});
