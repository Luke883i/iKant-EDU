import test from 'node:test';
import assert from 'node:assert/strict';
import {execFileSync,spawnSync} from 'node:child_process';
import {cpSync,mkdirSync,mkdtempSync,readFileSync,writeFileSync,rmSync} from 'node:fs';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';
const root=fileURLToPath(new URL('../',import.meta.url));
const sha=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex');
const expected='da108e0519a1b5c27d3dcb6efdea719a819e3b1fe59cf384d9705b40d3919104';
test('F05 bounded longitudinal primitive oracle and native feedback witnesses',()=>{
 const dir=mkdtempSync(join(tmpdir(),'ikant-f05-longitudinal-'));
 try{const out=join(dir,'out.json');execFileSync(process.execPath,[join(root,'scripts/f05-longitudinal-lab.mjs'),out,'--quick'],{cwd:root,timeout:60000});const r=JSON.parse(readFileSync(out,'utf8'));assert.equal(r.transitions,1000);assert.equal(r.oracleMismatches,0);assert.equal(r.nativeRows.reduce((n,x)=>n+x.calls,0),84);assert.ok(r.nativeRows.every(x=>JSON.stringify(x.review)==='[true,false,false,false]'));}finally{rmSync(dir,{recursive:true,force:true});}
});
test('F05 frozen scoped graph duties and physical contraction falsifiers',()=>{
 const dir=mkdtempSync(join(tmpdir(),'ikant-f05-frozen-'));
 try{const out=join(dir,'out.json'),script='scripts/f05-contraction-baseline.mjs';execFileSync(process.execPath,[join(root,script),out],{cwd:root,timeout:60000});const r=JSON.parse(readFileSync(out,'utf8'));assert.equal(sha(r),expected);assert.equal(r.calls,160);assert.equal(r.proofLosses,32);assert.equal(r.rows.filter(x=>x.arms.ON.answer===x.arms.OFF.answer).length,48);
  cpSync(join(root,'src'),join(dir,'src'),{recursive:true});for(const name of ['ontology.json','package.json'])cpSync(join(root,name),join(dir,name));mkdirSync(join(dir,'scripts'));cpSync(join(root,script),join(dir,script));
  const path=join(dir,'src/core.mjs'),source=readFileSync(path,'utf8'),proof="witness:process.env.IKANT_COGNITIVE_UTILITY_MODE==='ON'",scope='if(!prefix||prefix[1].toLowerCase()!==model)continue;';
  for(const [id,from,to,pass] of [['proof-off',proof,'witness:false',false],['foreign-scope',scope,'if(!prefix)continue;',false],['neutral',proof,"witness:'ON'===process.env.IKANT_COGNITIVE_UTILITY_MODE",true]]){
   assert.equal(source.split(from).length,2,id);writeFileSync(path,source.replace(from,to));const child=spawnSync(process.execPath,[join(dir,script),out],{cwd:dir,encoding:'utf8',timeout:60000});assert.equal(child.error,undefined,id);assert.equal(child.status,pass?0:1,id+' '+child.stderr);if(pass)assert.equal(sha(JSON.parse(readFileSync(out,'utf8'))),expected);else assert.match(child.stderr,/ERR_ASSERTION/,id);
  }
  assert.equal(readFileSync(join(root,'src/core.mjs'),'utf8'),source);
 }finally{rmSync(dir,{recursive:true,force:true});}
});
