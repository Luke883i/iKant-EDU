import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,mkdtempSync,rmSync} from 'node:fs';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {buildArchitectureCensus} from '../scripts/architecture-census.mjs';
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
test('D1: a real core delegated export is now independently included in source inventory',()=>{
 const core=readFileSync(join(ROOT,'src/core.mjs'),'utf8');
 const parts=/export\s*\{([^}]+)\}\s*from\s*['"]\.\/faculties\.mjs['"]/.exec(core);
 assert.ok(parts);
 const delegated=parts[1].split(',').map(x=>x.trim()).filter(Boolean);
 const rx=/(?:\bexport\s+(?:(?:async\s+)?function|const|let|class)\s+|\bdef\s+)([A-Za-z_$][A-Za-z0-9_$]*)/g;
 const lexical=new Set([...core.matchAll(rx)].map(x=>x[1]));
 const missed=delegated.filter(n=>!lexical.has(n));
 const census=buildArchitectureCensus({paths:['src/core.mjs','src/faculties.mjs'],
  read:p=>readFileSync(join(ROOT,p))});
 const current=new Set(census.symbols.filter(x=>x.owner==='src/core.mjs').map(x=>x.name));
 for(const name of delegated)assert.ok(current.has(name),'UNCENSUSED_DELEGATED_EXPORT:'+name);
 // A physical removal on a private source copy must change the catalog.
 const mutant=core.replace('export {semanticConcepts,semanticSimilarity,','export {semanticConcepts,');
 assert.notEqual(mutant,core,'EXPECTED_EXPORT_SOURCE_TOKEN_MISSING');
 const broken=buildArchitectureCensus({paths:['src/core.mjs','src/faculties.mjs'],
  read:p=>Buffer.from(p==='src/core.mjs'?mutant:readFileSync(join(ROOT,p)))});
 assert.ok(!broken.symbols.some(x=>x.owner==='src/core.mjs'&&x.name==='semanticSimilarity'));
 assert.ok(missed.includes('semanticSimilarity'),'LEXICAL_OBSERVER_UNEXPECTEDLY_CHANGED');
});
test('D2: a computed dynamic import is not evidence of a resolved static edge',()=>{
 const sample="export async function load(name){return import('./'+name+'.mjs')}";
 assert.match(sample,/\bimport\s*\(/);
 assert.deepEqual([...sample.matchAll(/\bimport\s*\(\s*['"]([^'"]+)['"]\s*\)/g)],[]);
});