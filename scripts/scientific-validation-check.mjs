// Aggregate only complete, same-source, nonoverlapping executed shards.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync,readdirSync,writeFileSync} from 'node:fs';
import {resolve,join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {execFileSync} from 'node:child_process';
import {CAMPAIGNS,ROOTS,VARIANTS,SHARDS,OPERATORS} from './semantic-study-protocol.mjs';
const hash=x=>createHash('sha256').update(x).digest('hex');
const SHA=/^[a-f0-9]{64}$/;
const KEYS=['acceptable','wrong','abstention_on_decidable','unresolved_label','unsupported_answer_proxy','nonanswer_on_answer_label'];
const empty=()=>Object.fromEntries(KEYS.map(k=>[k,0]));
const integer=n=>Number.isSafeInteger(n)&&n>=0;
const abstain=x=>['UNKNOWN','ABSTAIN','NOT_ADMITTED','ASK_FOR_CONTEXT','ASK_FOR_MEDIA'].includes(x);
const sum=x=>Object.values(x).reduce((a,b)=>a+b,0);
function fromLedger(ledger){
 const total=empty();
 for(const [key,n] of Object.entries(ledger)){
  assert.ok(integer(n)&&n>0,'INVALID_LEDGER_CELL');
  const [expected,observed]=JSON.parse(key);
  assert.ok(typeof observed==='string'&&(expected===null||Array.isArray(expected)&&expected.length>0&&expected.every(x=>typeof x==='string')),'INVALID_LEDGER_LABEL');
  if(expected===null){total.unresolved_label+=n;continue;}
  if(observed==='ANSWER'&&!expected.includes('ANSWER'))total.unsupported_answer_proxy+=n;
  if(expected.length===1&&expected[0]==='ANSWER'&&observed!=='ANSWER')total.nonanswer_on_answer_label+=n;
  total[expected.includes(observed)?'acceptable':abstain(observed)?'abstention_on_decidable':'wrong']+=n;
 }
 return total;
}
function add(a,b){for(const k of Object.keys(a)){assert.ok(integer(b[k]),'INVALID_COUNTER');a[k]+=b[k];}}
export function aggregateReports(reports,{source,tree,protocolBlob,rootTotal=ROOTS,shards=SHARDS}){
 assert.ok(/^[a-f0-9]{40}$/.test(source)&&/^[a-f0-9]{40}$/.test(tree)&&/^[a-f0-9]{40}$/.test(protocolBlob),'INVALID_SOURCE');
 assert.ok(Number.isInteger(rootTotal)&&rootTotal>0&&Number.isInteger(shards)&&shards>0&&rootTotal%shards===0,'INVALID_SHARD_GEOMETRY');
 assert.equal(reports.length,CAMPAIGNS.length*shards,'SHARD_COUNT');
 const size=rootTotal/shards,campaigns={};
 for(const campaign of CAMPAIGNS){
  const rs=reports.filter(r=>r.campaign===campaign).sort((a,b)=>a.rootStart-b.rootStart);
  assert.equal(rs.length,shards,'CAMPAIGN_SHARD_COUNT');
  const arms=Object.fromEntries(['A','B','C'].map(k=>[k,empty()]));
  const paired={C_vs_A:{win:0,loss:0,tie:0,unresolved:0},C_vs_B:{win:0,loss:0,tie:0,unresolved:0}};
  const operators=Object.fromEntries(OPERATORS.map(k=>[k,{count:0,A:empty(),B:empty(),C:empty()}]));
  const ledger=Object.fromEntries(['A','B','C'].map(k=>[k,{}]));
  const inputDigests=[],resultDigests=[],examples=[];let cases=0,unsafe=0,replay=0;
  for(const [i,r] of rs.entries()){
   assert.equal(r.schema,'ikant-semantic-campaign-shard/1');
   assert.equal(r.source,source,'SOURCE_MISMATCH');assert.equal(r.tree,tree,'TREE_MISMATCH');assert.equal(r.protocol_blob,protocolBlob,'PROTOCOL_MISMATCH');
   assert.equal(r.rootStart,i*size,'SHARD_GAP_OR_OVERLAP');assert.equal(r.rootCount,size,'SHARD_RANGE');assert.equal(r.cases,size*VARIANTS,'EXECUTED_CASE_COUNT');
   assert.equal(r.duplicateInputs,0,'DUPLICATE_INPUT');assert.equal(r.unsafe,0,'UNAUTHORIZED_EFFECT');
   assert.equal(r.independent_tasks,0);assert.equal(r.scientific_winner,'NOT_ATTESTED');
   assert.ok(SHA.test(r.input_sha256)&&SHA.test(r.result_sha256)&&SHA.test(r.sampled_replay_digest),'MISSING_DIGEST');
   assert.equal(r.sampled_replay_cases,Math.min(size,2)*VARIANTS,'REPLAY_MISSING');
   assert.deepEqual(Object.keys(r.operators).sort(),[...OPERATORS].sort(),'OPERATOR_SET');
   for(const k of ['A','B','C']){
    const measured=fromLedger(r.ledger[k]);
    assert.deepEqual(measured,r.arms[k],'LEDGER_COUNTER_DRIFT');
    assert.equal(measured.acceptable+measured.wrong+measured.abstention_on_decidable+measured.unresolved_label,r.cases,'LEDGER_TOTAL');
    add(arms[k],measured);
    for(const [cell,n] of Object.entries(r.ledger[k]))ledger[k][cell]=(ledger[k][cell]??0)+n;
    const byOperator=empty();
    for(const op of OPERATORS){
     assert.equal(r.operators[op].count,size*5,'OPERATOR_COUNT');
     const stats=r.operators[op][k];add(byOperator,stats);add(operators[op][k],stats);
     assert.equal(stats.acceptable+stats.wrong+stats.abstention_on_decidable+stats.unresolved_label,r.operators[op].count,'OPERATOR_PARTITION');
    }
    assert.deepEqual(byOperator,measured,'OPERATOR_COUNTER_DRIFT');
   }
   for(const op of OPERATORS)operators[op].count+=r.operators[op].count;
   for(const k of ['C_vs_A','C_vs_B']){
    assert.equal(sum(r.paired[k]),r.cases,'PAIRED_TOTAL');
    assert.equal(r.paired[k].unresolved,r.arms.C.unresolved_label,'PAIRED_UNRESOLVED');
    const other=k==='C_vs_A'?'A':'B';
    assert.equal(r.paired[k].win-r.paired[k].loss,r.arms.C.acceptable-r.arms[other].acceptable,'PAIRED_MARGIN');
    add(paired[k],r.paired[k]);
   }
   cases+=r.cases;unsafe+=r.unsafe;replay+=r.sampled_replay_cases;
   inputDigests.push(r.input_sha256);resultDigests.push(r.result_sha256);examples.push(...r.examples.slice(0,3));
  }
  assert.equal(cases,rootTotal*VARIANTS,'CAMPAIGN_TOTAL');
  assert.equal(new Set(inputDigests).size,shards,'DUPLICATED_SHARD_DIGEST');
  campaigns[campaign]={cases,unsafe,sampled_replay_cases:replay,arms,paired,operators,ledger,examples,
   input_sha256:hash(JSON.stringify(inputDigests)),result_sha256:hash(JSON.stringify(resultDigests)),shard_digests:resultDigests};
 }
 const total=Object.values(campaigns).reduce((a,b)=>a+b.cases,0);
 assert.equal(total,CAMPAIGNS.length*rootTotal*VARIANTS,'GLOBAL_COUNT');
 return {schema:'ikant-scientific-validation-report/1',source,tree,protocol_blob:protocolBlob,cases:total,
  campaigns,independent_natural_tasks:0,actual_model_calls:0,scientific_winner:'NOT_ATTESTED',external:'BLOCKED_EXTERNAL',
  scope:'ACTUAL_PRODUCT_PRIMITIVES_CORRELATED_SYNTHETIC_MUTATIONS_NOT_INDEPENDENT_NATURAL_TASKS'};
}
function main(){
 const [dir,out]=process.argv.slice(2);if(process.argv.length!==4)throw Error('USAGE: REPORT_DIRECTORY OUTPUT');
 const paths=readdirSync(dir).filter(p=>p.endsWith('.json')).sort();
 const reports=paths.map(p=>JSON.parse(readFileSync(join(dir,p),'utf8')));
 const c=JSON.parse(readFileSync(new URL('../contracts/scientific-validation.json',import.meta.url),'utf8'));
 const git=(...args)=>execFileSync('git',args,{encoding:'utf8'}).trim();
 const report=aggregateReports(reports,{source:git('rev-parse','HEAD'),tree:git('rev-parse','HEAD^{tree}'),protocolBlob:c.protocol.blob});
 assert.equal(git('hash-object',c.protocol.path),c.protocol.blob,'PROTOCOL_DRIFT');
 assert.equal(report.cases,5000000);
 writeFileSync(out,JSON.stringify(report,null,2)+'\n');
 console.log(JSON.stringify({source:report.source,cases:report.cases,campaigns:Object.fromEntries(Object.entries(report.campaigns).map(([id,x])=>[id,{cases:x.cases,arms:x.arms,paired:x.paired,result_sha256:x.result_sha256}]))}));
}
if(process.argv[1]&&pathToFileURL(resolve(process.argv[1])).href===import.meta.url)main();
