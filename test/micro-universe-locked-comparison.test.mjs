import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {candidateProjection,flatProjection} from '../research/micro-universe/locked-projection-comparison.mjs';
import {variantsFor} from '../research/micro-universe/corpus-variants.mjs';
import {cognitiveTurn,verifyLocalTurnReceipt} from '../src/core.mjs';
const dir='research/micro-universe/',strata=['composition','analogy','dialectic','intervention'];
const rows=strata.flatMap(s=>JSON.parse(readFileSync(dir+'corpus/'+s+'.json','utf8')).rows);
const git=(...args)=>execFileSync('git',args,{encoding:'utf8'}).trim();
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
test('Locked projection provenance and non-promotion',()=>{
 assert.equal(git('hash-object',dir+'locked-projection-comparison.mjs'),'504aa6898f72dd6ec888ad79b3c6e5aada5a387b');
 assert.equal(git('rev-parse','c0b9183758daff1a65a72220d207ebf8a39f6ad5:'+dir+'locked-projection-comparison.mjs'),'504aa6898f72dd6ec888ad79b3c6e5aada5a387b');
 assert.equal(git('diff','--name-only','671c50d1e2923a843f75e9cf8b5b8ccd6eca324c','HEAD','--','src','project','ontology.json','package.json','package-lock.json'),'');
 const gate=JSON.parse(readFileSync('contracts/micro-universe-research-gate.json','utf8'));
 assert.equal(gate.production_integration,'NOT_AUTHORIZED_BY_EVIDENCE');
});
const zero=()=>({n:0,B:0,C:0,wins:0,losses:0,unsupportedB:0,unsupportedC:0,errorsB:0,errorsC:0});
function safe(fn,t){try{return fn(t);}catch(e){return {status:'ERROR',error:e.name};}}
function update(m,x,y,e){
 const b=same(x,e),c=same(y,e);
 m.n++;m.B+=Number(b);m.C+=Number(c);m.wins+=Number(c&&!b);m.losses+=Number(b&&!c);
 m.unsupportedB+=Number(x.status==='NOT_SUPPORTED');m.unsupportedC+=Number(y.status==='NOT_SUPPORTED');
 m.errorsB+=Number(x.status==='ERROR');m.errorsC+=Number(y.status==='ERROR');
}
test('Locked projection paired corpus and derived variants',()=>{
 const groups={},digest=createHash('sha256');
 const score=(r,kind)=>{
  const before=JSON.stringify(r.task),b=safe(flatProjection,r.task),c=safe(candidateProjection,r.task);
  assert.equal(JSON.stringify(r.task),before);
  for(const key of [kind+'/'+r.split,kind+'/'+r.split+'/'+r.stratum]){
   groups[key]??=zero();update(groups[key],b,c,r.expected);
  }
  digest.update(JSON.stringify([r.id,b,c,r.expected])+'\n');
 };
 for(const r of rows){
  score(r,'root');
  for(const v of variantsFor(r))score({...v,stratum:r.stratum},'variant');
 }
 for(const s of ['development','confirmation']){
  assert.equal(groups['root/'+s].n,240);assert.equal(groups['variant/'+s].n,14400);
  for(const k of strata){assert.equal(groups['root/'+s+'/'+k].n,60);assert.equal(groups['variant/'+s+'/'+k].n,3600);}
 }
 const compact=m=>[m.n,m.B,m.C,m.wins,m.losses,m.unsupportedB,m.unsupportedC,m.errorsB,m.errorsC].join('/');
 const root=compact(groups['root/confirmation']),variant=compact(groups['variant/confirmation']);
 console.log('LOCKED_WITNESS '+JSON.stringify({root,variant,devRoot:compact(groups['root/development']),devVariant:compact(groups['variant/development']),strata:strata.map(k=>k+':'+compact(groups['root/confirmation/'+k])).join(' '),digest:digest.digest('hex'),groups,scope:'TYPED_PROJECTION_ONLY_NOT_U12'}));
});
test('Locked predecessor actual confirmation turns, unscored',async()=>{
 let receipts=0;const digest=createHash('sha256'),modes={};
 for(const r of rows.filter(x=>x.split==='confirmation')){
  const a=await cognitiveTurn({text:r.question,principal:'microstudy',session:'corpus',requestId:r.id,now:'2026-11-28T00:00:00.000Z'});
  assert.equal(verifyLocalTurnReceipt({...a,text:r.question,principal:'microstudy',session:'corpus'}),true);
  assert.equal(a.result.permissions.material_action,false);
  const mode=a.result.plan.mode;modes[mode]=(modes[mode]??0)+1;
  digest.update(JSON.stringify([r.id,mode,a.result.receipt.answer_sha256])+'\n');receipts++;
 }
 assert.equal(receipts,240);
 console.log('BASELINE_CORPUS '+JSON.stringify({receipts,modes,digest:digest.digest('hex'),scored:0}));
});
