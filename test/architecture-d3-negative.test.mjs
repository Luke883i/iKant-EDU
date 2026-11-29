import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,mkdtempSync,rmSync} from 'node:fs';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
const ROOT=fileURLToPath(new URL('..',import.meta.url));
test('D0: mutate real source bytes in a private copy; Git expected blob must differ',()=>{
 const path='src/core.mjs',original=readFileSync(join(ROOT,path));
 const expected=execFileSync('git',['rev-parse','HEAD:'+path],{cwd:ROOT,encoding:'utf8'}).trim();
 const sha=b=>createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex');
 assert.equal(sha(original),expected);
 const dir=mkdtempSync(join(tmpdir(),'ikant-census-mutation-'));
 try{
  const copy=Buffer.from(original);copy[0]^=1;
  writeFileSync(join(dir,'core.mjs'),copy);
  assert.notEqual(sha(readFileSync(join(dir,'core.mjs'))),expected);
 }finally{rmSync(dir,{recursive:true,force:true});}
});
test('D1: a real core delegated export disproves completeness of lexical source inventory',()=>{
 const core=readFileSync(join(ROOT,'src/core.mjs'),'utf8');
 const parts=/export\s*\{([^}]+)\}\s*from\s*['"]\.\/faculties\.mjs['"]/.exec(core);
 assert.ok(parts);
 const delegated=parts[1].split(',').map(x=>x.trim()).filter(Boolean);
 const rx=/(?:\bexport\s+(?:(?:async\s+)?function|const|let|class)\s+|\bdef\s+)([A-Za-z_$][A-Za-z0-9_$]*)/g;
 const lexical=new Set([...core.matchAll(rx)].map(x=>x[1]));
 const missed=delegated.filter(n=>!lexical.has(n));
 assert.ok(missed.includes('semanticSimilarity'));
 assert.ok(missed.length>=14,'legacy audit may have been fixed; update expected counterexample');
});
test('D2: a computed dynamic import is not evidence of a resolved static edge',()=>{
 const sample="export async function load(name){return import('./'+name+'.mjs')}";
 assert.match(sample,/\bimport\s*\(/);
 assert.deepEqual([...sample.matchAll(/\bimport\s*\(\s*['"]([^'"]+)['"]\s*\)/g)],[]);
});