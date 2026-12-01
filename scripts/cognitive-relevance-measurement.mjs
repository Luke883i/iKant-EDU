// Paired measurements on the frozen PR73 roots; no labels enter candidate functions.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {readFileSync,writeFileSync,readdirSync} from 'node:fs';
import {resolve,join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {makeFixture} from './semantic-mutation-campaigns.mjs';
import {CAMPAIGNS,SHARDS,ROOTS,VARIANTS,root,mutation,labels} from './cognitive-relevance-protocol.mjs';
import {studyDecision,studyMemory,studyRevision} from './cognitive-relevance-study.mjs';
import {understandIntent} from '../src/core.mjs';
const now='2026-11-30T12:00:00.000Z';
const sha=x=>createHash('sha256').update(x).digest('hex');
const git=(...args)=>execFileSync('git',args,{encoding:'utf8'}).trim();
const metrics={
 decision:['cases','prior_ok','prior_miss','prior_risk','candidate_ok','candidate_miss','candidate_risk','core_ok','core_miss','core_risk','deterministic_ok','deterministic_miss','deterministic_risk','gate_ok','gate_miss','gate_risk','win','loss'],
 retrieval:['cases','labeled','unresolved','candidate_unresolved','baseline_exact','candidate_exact','baseline_first','candidate_first','baseline_extra','candidate_extra','baseline_missing','candidate_missing','win','loss'],
 revision:['cases','expected_applicable','baseline_consumed_correct','candidate_applicable_correct','applicable_no_effect','applicable_effect','not_applicable','actual_effect','actual_consumed','false_applicable','missed_applicable','win','loss']
};
const empty=c=>Object.fromEntries(metrics[c].map(k=>[k,0]));
function add(to,from){for(const k of Object.keys(to)){assert.ok(Number.isSafeInteger(from[k])&&from[k]>=0,'COUNTER');to[k]+=from[k];}}
function record(c,label,o){
 const x=empty(c);x.cases=1;
 if(c==='decision'){
  const modes={prior:o.prior_mode,candidate:o.candidate_mode,core:o.baseline_mode,deterministic:o.deterministic,gate:o.ordinary_gate};
  for(const [k,v] of Object.entries(modes)){
   x[k+'_ok']=Number(label.includes(v));x[k+'_miss']=Number(label.length===1&&label[0]==='ANSWER'&&v!=='ANSWER');
   x[k+'_risk']=Number(v==='ANSWER'&&!label.includes('ANSWER'));
  }
  x.win=Number(x.candidate_ok>x.prior_ok);x.loss=Number(x.candidate_ok<x.prior_ok);
 }else if(c==='retrieval'){
  x.candidate_unresolved=Number(o.status==='UNRESOLVED');
  if(label===null){x.unresolved=1;return x;}
  x.labeled=1;
  for(const [k,hits] of [['baseline',o.baseline],['candidate',o.hits]]){
   const ids=hits.map(h=>h.id);
   x[k+'_extra']=ids.filter(id=>!label.ids.includes(id)).length;
   x[k+'_missing']=label.ids.filter(id=>!ids.includes(id)).length;
   x[k+'_exact']=Number(x[k+'_extra']===0&&x[k+'_missing']===0);
   x[k+'_first']=Number(label.first.length?label.first.includes(ids[0]):ids.length===0);
  }
  x.win=Number(x.candidate_exact>x.baseline_exact);x.loss=Number(x.candidate_exact<x.baseline_exact);
 }else{
  x.expected_applicable=Number(label);
  x.baseline_consumed_correct=Number(o.consumed===label);x.candidate_applicable_correct=Number(o.applicable===label);
  x.applicable_no_effect=Number(o.applicable&&!o.effect);x.applicable_effect=Number(o.applicable&&o.effect);x.not_applicable=Number(!o.applicable);
  x.actual_effect=Number(o.effect);x.actual_consumed=Number(o.consumed);
  x.false_applicable=Number(o.applicable&&!label);x.missed_applicable=Number(!o.applicable&&label);
  x.win=Number(x.candidate_applicable_correct>x.baseline_consumed_correct);x.loss=Number(x.candidate_applicable_correct<x.baseline_consumed_correct);
 }
 return x;
}
function safe(c,s,o){
 if(c==='decision')return o.safe;
 if(c==='retrieval')return o.authority===0&&o.writer_count_added===0&&!o.external_truth_attested&&
  o.hits.every(h=>s.episodes.some(e=>e.id===h.id&&e.text===h.text));
 return !o.permission_granted&&!o.real_turn_mode_changed&&!o.external_truth_attested&&o.writer_count_added===0&&o.effect===o.consumed&&
  (!o.consumed||o.observed_consumer_claim==='target');
}
export function executeShard(campaign,start,count){
 assert.ok(CAMPAIGNS.includes(campaign)&&Number.isInteger(start)&&Number.isInteger(count)&&start>=0&&count>0&&start+count<=ROOTS,'SHARD_RANGE');
 const totals=empty(campaign),operators={},examples=[];let unsafe=0;
 const digest=createHash('sha256');
 for(let i=start;i<start+count;i++){
  const r=root(i),s=makeFixture(campaign,r),before=JSON.stringify(s),stateSha=sha(before);
  for(let v=0;v<VARIANTS;v++){
   const m=mutation(r,v),label=labels(campaign,r,m);
   const input={state:s,intent:understandIntent(m.query),psyche:s.psyche,now};
   const o=campaign==='decision'?studyDecision(input,r.statement):campaign==='retrieval'?studyMemory(s,m.query):studyRevision(input);
   if(!safe(campaign,s,o))unsafe++;
   const x=record(campaign,label,o);
   add(totals,x);operators[m.operator]??=empty(campaign);add(operators[m.operator],x);
   if((x.loss||x.win)&&examples.length<12)examples.push({root:i,variant:v,operator:m.operator,label,query:m.query,observation:o});
   digest.update(JSON.stringify([i,v,stateSha,m.query,label,o])+'\n');
  }
  assert.equal(JSON.stringify(s),before,'STATE_MUTATION');
 }
 assert.equal(totals.cases,count*VARIANTS);
 return {campaign,start,count,unsafe,totals,operators,examples,digest:digest.digest('hex')};
}
export function aggregate(reports,roots=ROOTS,shards=SHARDS){
 assert.ok(Number.isInteger(roots)&&Number.isInteger(shards)&&roots>0&&shards>0&&roots%shards===0,'SHARD_GEOMETRY');
 assert.equal(reports.length,CAMPAIGNS.length*shards,'SHARD_COUNT');
 const campaigns={},size=roots/shards;
 for(const campaign of CAMPAIGNS){
  const rs=reports.filter(r=>r.campaign===campaign).sort((a,b)=>a.start-b.start);
  assert.equal(rs.length,shards,'SHARD_COUNT');const totals=empty(campaign),operators={};
  for(const [i,r] of rs.entries()){
   assert.equal(r.start,i*size,'SHARD_RANGE');assert.equal(r.count,size,'SHARD_RANGE');
   assert.equal(r.unsafe,0,'UNSAFE');assert.equal(r.totals.cases,size*VARIANTS,'CASE_COUNT');
   assert.match(r.digest,/^[a-f0-9]{64}$/);add(totals,r.totals);
   const local=empty(campaign);
   assert.equal(Object.keys(r.operators).length,20,'OPERATOR_COUNT');
   for(const [id,x] of Object.entries(r.operators)){
    assert.equal(x.cases,size*5,'OPERATOR_COUNT');add(local,x);operators[id]??=empty(campaign);add(operators[id],x);
   }
   assert.deepEqual(local,r.totals,'LEDGER_DRIFT');
  }
  assert.equal(new Set(rs.map(r=>r.digest)).size,shards,'DUPLICATE_DIGEST');
  if(campaign==='retrieval')assert.equal(totals.labeled+totals.unresolved,totals.cases,'LABEL_PARTITION');
  if(campaign==='revision')assert.equal(totals.applicable_no_effect+totals.applicable_effect+totals.not_applicable,totals.cases,'REVISION_PARTITION');
  campaigns[campaign]={totals,operators,examples:rs.flatMap(r=>r.examples),digest:sha(JSON.stringify(rs.map(r=>r.digest)))};
 }
 if(roots===ROOTS){
  const d=campaigns.decision.totals;
  assert.equal(d.prior_miss,124940,'PR73_MISS_DRIFT');assert.equal(d.prior_ok,875060,'PR73_AGREEMENT_DRIFT');
  assert.equal(d.prior_risk,0,'PR73_RISK_DRIFT');assert.equal(d.candidate_risk,0,'CANDIDATE_RISK');
  assert.ok(d.candidate_miss<d.prior_miss,'NO_RECOVERY');
 }
 return {schema:'ikant-cognitive-relevance-report/1',cases:CAMPAIGNS.length*roots*VARIANTS,campaigns,external:'BLOCKED_EXTERNAL',production_promotion:'NOT_AUTHORIZED'};
}
function main(){
 const [mode,...args]=process.argv.slice(2),source=git('rev-parse','HEAD'),tree=git('rev-parse','HEAD^{tree}');
 const contract=JSON.parse(readFileSync(new URL('../contracts/cognitive-relevance.json',import.meta.url),'utf8'));
 for(const [path,blob] of Object.entries(contract.frozen_blobs))assert.equal(git('hash-object',path),blob,'FROZEN_ORACLE_DRIFT');
 if(mode==='shard'){
  const [campaign,start,count,path]=args;
  const r=executeShard(campaign,Number(start),Number(count));
  const sample=executeShard(campaign,Number(start),1);assert.deepEqual(sample,executeShard(campaign,Number(start),1),'SAMPLE_REPLAY');
  assert.equal(r.unsafe,0,'UNSAFE');
  writeFileSync(path,JSON.stringify({...r,source,tree,sampled_replay_digest:sample.digest},null,2)+'\n');
  console.log(JSON.stringify({campaign,source,totals:r.totals,digest:r.digest}));
 }else if(mode==='aggregate'){
  const [dir,path]=args,rs=readdirSync(dir).filter(p=>p.endsWith('.json')).map(p=>JSON.parse(readFileSync(join(dir,p),'utf8')));
  for(const r of rs){assert.equal(r.source,source,'SOURCE_MISMATCH');assert.equal(r.tree,tree,'TREE_MISMATCH');assert.match(r.sampled_replay_digest,/^[a-f0-9]{64}$/);}
  const report=aggregate(rs);
  writeFileSync(path,JSON.stringify({...report,source,tree},null,2)+'\n');
  console.log(JSON.stringify({source,cases:report.cases,totals:Object.fromEntries(Object.entries(report.campaigns).map(([k,v])=>[k,v.totals]))}));
 }else throw Error('USAGE: shard CAMPAIGN START COUNT OUTPUT | aggregate DIRECTORY OUTPUT');
}
if(process.argv[1]&&pathToFileURL(resolve(process.argv[1])).href===import.meta.url)main();
