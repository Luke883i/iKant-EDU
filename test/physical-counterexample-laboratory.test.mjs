import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,mkdirSync,writeFileSync,rmSync} from 'node:fs';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {runNativePhysicalMutants,runGitPhysicalMutants} from '../scripts/physical-counterexample-laboratory.mjs';
import {execFileSync} from 'node:child_process';

const fixture=(fn)=>{
 const dir=mkdtempSync(join(tmpdir(),'ikant-physical-lab-oracle-'));
 mkdirSync(join(dir,'src'));mkdirSync(join(dir,'test'));
 writeFileSync(join(dir,'src/core.mjs'),'export const answer = 1;\n');
 writeFileSync(join(dir,'package.json'),'{"type":"module"}\n');
 writeFileSync(join(dir,'ontology.json'),'{}\n');
 writeFileSync(join(dir,'test/focus.test.mjs'),
  "import test from 'node:test'; import assert from 'node:assert/strict';\n"+
  "import {answer} from '../src/core.mjs';\n"+
  "test('FOCUS: correct behavior',()=>assert.equal(answer,1));\n"+
  "test('FOCUS-UNRELATED',()=>assert.equal(answer,1));\n");
 try{return fn(dir);}finally{rmSync(dir,{recursive:true,force:true});}
};
// K3/M1/M2 runner: require a named test, not a green TAP file or unrelated red test.
function nativeSuite(root,expect='FOCUS',change='answer = 2'){
 return runNativePhysicalMutants({root,mutations:[{id:'case',path:'src/core.mjs',anchor:'answer = 1',change,expect}],
  oracleTest:'test/focus.test.mjs',folders:['src','test'],files:['package.json','ontology.json'],
  tempPrefix:'ikant-shared-native-test-',expectedTests:2,patterned:false,timeoutMs:8000});
}
test('shared native mutation runner preserves named target oracle',()=>fixture(dir=>{
 assert.deepEqual(nativeSuite(dir),[]);
 assert.equal(nativeSuite(dir,'WRONG_ORACLE')[0].status,'SURVIVED_OR_WRONG_ORACLE');
}));
test('shared native runner rejects equivalent source and wrong test failure',()=>fixture(dir=>{
 assert.equal(nativeSuite(dir,'FOCUS','answer = 1')[0].status,'SURVIVED_OR_WRONG_ORACLE');
 writeFileSync(join(dir,'test/focus.test.mjs'),
  "import test from 'node:test'; import assert from 'node:assert/strict';\n"+
  "import {answer} from '../src/core.mjs';\n"+
  "test('FOCUS: stable type',()=>assert.equal(typeof answer,'number'));\n"+
  "test('FOCUS-UNRELATED',()=>assert.equal(answer,1));\n");
 assert.equal(nativeSuite(dir)[0].status,'SURVIVED_OR_WRONG_ORACLE');
}));
test('shared native runner rejects bad syntax and missing anchor',()=>fixture(dir=>{
 assert.equal(nativeSuite(dir,'FOCUS','answer = ;')[0].status,'INVALID_MUTANT_SYNTAX');
 const result=runNativePhysicalMutants({root:dir,mutations:[{id:'case',path:'src/core.mjs',anchor:'NONEXISTENT',change:'2',expect:'FOCUS'}],
  oracleTest:'test/focus.test.mjs',folders:['src','test'],files:['package.json','ontology.json'],
  tempPrefix:'ikant-shared-native-test-',expectedTests:2});
 assert.equal(result[0].status,'INVALID_MUTANT_ANCHOR');
}));

test('shared Git mutation runner requires a real tree change and exact denial',()=>{
 const dir=mkdtempSync(join(tmpdir(),'ikant-shared-git-runner-test-'));
 try{
  mkdirSync(join(dir,'scripts'));
  writeFileSync(join(dir,'subject.json'),'{"value":1}\n');
  writeFileSync(join(dir,'scripts/check.mjs'),
   "import {readFileSync} from 'node:fs';\n"+
   "import {join} from 'node:path';\n"+
   "const d=process.argv.find(x=>x.startsWith('--root='))?.slice(7);\n"+
   "const n=JSON.parse(readFileSync(join(d,'subject.json'),'utf8')).value;\n"+
   "if(n!==1){console.error('SPECIFIC_DENIAL');process.exit(1)}\n"+
   "console.log('PASS_SCOPED_SOURCE_ONLY');\n");
  const git=(...args)=>execFileSync('git',args,{cwd:dir,stdio:'pipe'});
  git('init','-q');git('config','user.email','fixture@invalid.example');
  git('config','user.name','Fixture');git('add','-A');git('commit','-qm','fixture baseline');
  const trial=({replace=['1','2'],expected='SPECIFIC_DENIAL'}={})=>runGitPhysicalMutants({
   root:dir,mutations:[{id:'physical',file:'subject.json',replace,expected}],
   checker:'scripts/check.mjs',tempPrefix:'ikant-shared-git-test-',timeoutMs:8000});
  assert.equal(trial().killed.length,1);
  assert.equal(trial({expected:'OTHER_DENIAL'}).survivors[0].reason,'SURVIVED_OR_WRONG_ORACLE');
  assert.equal(trial({replace:['1','1']}).survivors[0].reason,'NO_PHYSICAL_GIT_CHANGE');
 }finally{rmSync(dir,{recursive:true,force:true});}
});
