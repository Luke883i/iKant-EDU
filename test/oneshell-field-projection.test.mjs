import test from 'node:test';
import assert from 'node:assert/strict';
import {execFileSync,spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {join} from 'node:path';
import {readFileSync} from 'node:fs';
const root=fileURLToPath(new URL('../',import.meta.url));
test('FIELD/1 actual local carrier projection: native controls, physical mutants and restored controls',{timeout:120000},()=>{
 const head=execFileSync('git',['rev-parse','HEAD'],{cwd:root,encoding:'utf8'}).trim();
 const r=spawnSync('python3',[join(root,'test/oneshell-field-projection-test.py'),'--checkout',root,'--head',head],{cwd:root,encoding:'utf8',timeout:110000,maxBuffer:2*1024*1024});
 assert.equal(r.status,0,r.error?.message??r.stderr??r.stdout);const v=JSON.parse(r.stdout.trim().split('\n').at(-1));
 assert.equal(v.controls,50);assert.equal(v.restored,50);assert.deepEqual(v.mutants.map(x=>x.id),[
  'A_EDIT','CARRIER_PIN','CARRIER_DIGEST','SOURCE_PIN','VISUAL_COPY','OWNER_OBSERVED','NATIVE_CLAIM','CARDS','PENDING','JOURNAL','DIARY_ID','DELIVERY','CHILD','EXPIRE','H0_WORKFLOW','H0_URL','CONSENT','READINESS','ASSET','RAW_SECRET','LIST','ESCAPE','SEMANTIC_SCOPE','SEMANTIC_FIELD','SEMANTIC_BOOL','SEMANTIC_TEXT','SEMANTIC_NATIVE','SEMANTIC_DIGEST','SEMANTIC_ACTION','SEMANTIC_LINK','SEMANTIC_EDGE','SEMANTIC_INLINE','SEMANTIC_TITLES','R3_ACTION_RECORD','R3_ASSET_RECORD','R3_ASSET_SIZE','HANDOFF_SCOPE','HANDOFF_VALUE'
 ]);assert.ok(v.mutants.every(x=>x.status==='KILLED'));assert.equal(v.equivalent_preserved,true);assert.equal(v.native_chatgpt,'BLOCKED_EXTERNAL');
});

test('FIELD/2 exhaustive finite semantic policies bind the selected owner profile',{timeout:45000},()=>{
 const raw=readFileSync(join(root,'project/ONESHELL_PRESENTATION.md'),'utf8');
 const matrix=JSON.parse(raw.split('<!-- FIELD_MATRIX_BEGIN -->')[1].split('```json\n')[1].split('```')[0]);
 const r=spawnSync('python3',[join(root,'scripts/oneshell-semantic-search.py')],{cwd:root,encoding:'utf8',timeout:40000,maxBuffer:2*1024*1024});
 assert.equal(r.status,0,r.error?.message??r.stderr);const report=JSON.parse(r.stdout.trim());
 assert.equal(report.configurations,177147);assert.equal(report.admissible+report.rejected,report.configurations);
 assert.deepEqual(report.selected.policy,matrix.semantic_profile.policy);
 assert.equal(report.scope,'FINITE_AUTHORED_SEMANTIC_MODEL_NOT_NATIVE_OR_HUMAN_ACCEPTANCE');
});
