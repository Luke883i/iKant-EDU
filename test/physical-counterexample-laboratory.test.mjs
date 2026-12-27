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
function nativeSuite(root,expect='FOCUS',change='answer = 2',observe=null){
 return runNativePhysicalMutants({root,mutations:[{id:'case',path:'src/core.mjs',anchor:'answer = 1',change,expect}],
  oracleTest:'test/focus.test.mjs',folders:['src','test'],files:['package.json','ontology.json'],
  tempPrefix:'ikant-shared-native-test-',expectedTests:2,patterned:false,timeoutMs:8000,observe});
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

// K3 parallel orchestration cannot substitute a missing or foreign worker result.
import {mergeK3Shards} from '../scripts/k3-release-mutants.mjs';
test('K3 shard aggregation requires complete exact identities and propagates survivors',()=>{
 const all=['A','B','C'],groups=[['A','B'],['C']],report=ids=>({ids,survivors:[],observations:ids.map(id=>({id,status:'KILLED'}))}),good=groups.map(report);
 assert.deepEqual(mergeK3Shards(groups,good,all),[]);
 const red=structuredClone(good);red[1].survivors=[{id:'C',status:'BASELINE_NOT_GREEN'}];red[1].observations=structuredClone(red[1].survivors);
 assert.deepEqual(mergeK3Shards(groups,red,all),red[1].survivors);
 assert.throws(()=>mergeK3Shards(groups,good.slice(0,1),all),/K3_SHARD_CARDINALITY/);
 for(const ids of [['A'],['B','A'],['A','A'],['A','X']]){
  const bad=structuredClone(good);bad[0].ids=ids;
  assert.throws(()=>mergeK3Shards(groups,bad,all),/K3_SHARD_IDENTITY/);
 }
 const foreign=structuredClone(good);foreign[0].survivors=[{id:'C',status:'SURVIVED'}];
 assert.throws(()=>mergeK3Shards(groups,foreign,all),/K3_SHARD_FAILURE_IDENTITY/);
 const duplicate=structuredClone(good);duplicate[0].survivors=[{id:'A',status:'SURVIVED'},{id:'A',status:'SURVIVED'}];
 assert.throws(()=>mergeK3Shards(groups,duplicate,all),/K3_SHARD_FAILURE_IDENTITY/);
 for(const edit of [r=>r[0].observations=[],r=>r[0].observations.pop(),r=>r[0].observations.reverse(),r=>r[0].observations[0].status='BASELINE_NOT_GREEN',r=>delete r[0].observations]){
  const bad=structuredClone(good);edit(bad);
  assert.throws(()=>mergeK3Shards(groups,bad,all),/K3_SHARD_NATIVE_OBSERVATION/);
 }
 assert.throws(()=>mergeK3Shards([['A','B']],[good[0]],all),/K3_SHARD_COVERAGE/);
 assert.throws(()=>mergeK3Shards([['A'],['A']],[{ids:['A'],survivors:[]},{ids:['A'],survivors:[]}],['A','B']),/K3_SHARD_COVERAGE/);
});

test('shared runner emits actual native outcomes, not selected IDs',()=>fixture(dir=>{
 const observed=[];assert.deepEqual(nativeSuite(dir,'FOCUS','answer = 2',x=>observed.push(x)),[]);
 assert.deepEqual(observed,[{id:'case',status:'KILLED'}]);
 observed.length=0;assert.equal(nativeSuite(dir,'FOCUS','answer = 1',x=>observed.push(x))[0].status,'SURVIVED_OR_WRONG_ORACLE');
 assert.deepEqual(observed,[{id:'case',status:'SURVIVED_OR_WRONG_ORACLE'}]);
 writeFileSync(join(dir,'src/core.mjs'),'export const answer = 3;\n');
 observed.length=0;assert.equal(nativeSuite(dir,'FOCUS','answer = 2',x=>observed.push(x))[0].status,'BASELINE_NOT_GREEN');
 assert.deepEqual(observed,[{id:'case',status:'BASELINE_NOT_GREEN'}]);
}));
