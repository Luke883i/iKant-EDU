import test,{after} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,rmSync,readFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {execFileSync} from 'node:child_process';
import * as core from '../src/core.mjs';
import {root,mutation,expected} from '../scripts/semantic-study-protocol.mjs';
import {makeFixture} from '../scripts/semantic-mutation-campaigns.mjs';
import {evaluateCognitiveUtilityStudy} from '../scripts/cognitive-utility-study.mjs';
const c=JSON.parse(readFileSync(new URL('../contracts/proposition-composition.json',import.meta.url),'utf8'));
const git=(...args)=>execFileSync('git',args,{encoding:'utf8'}).trim();
const dir=mkdtempSync(join(tmpdir(),'ikant-proposition-prior-'));
after(()=>rmSync(dir,{recursive:true,force:true}));
assert.equal(git('rev-parse',c.base+'^{tree}'),c.base_tree);
assert.equal(git('rev-parse',c.base+':src/faculties.mjs'),c.predecessor_faculties);
execFileSync('tar',['-xf','-','-C',dir],{input:execFileSync('git',['archive',c.base,'src','ontology.json','package.json'],{maxBuffer:20*1024*1024})});
const prior=await import(pathToFileURL(join(dir,'src/core.mjs')).href);
const cmp=core.compareBoundedPropositions,old=prior.compareBoundedPropositions;
const NOW='2026-11-30T12:00:00.000Z',P='science',S='one';
const input=(state,q)=>({state,intent:core.understandIntent(q),psyche:state.psyche,now:NOW});
const risk='Project cedar has liquidity risk',access='Account lotus has revoked access';
const positives=[
 [risk,'Project cedar faces a possibility of a cash shortage'.replace('a possibility','the possibility')],
 [risk,'Project cedar faces possibility of a cash shortage'],
 [risk,'Project cedar may run short of cash'],
 [access,'Account lotus has removed the previously granted access'],
 [access,'Account lotus has cancelled the access permission'],
 [access,'Account lotus has cancelled the previously granted access']
];
test('Composition frozen oracle and exact historical source',()=>{
 assert.equal(git('hash-object','test/proposition-composition.test.mjs'),c.oracle_blob);
 for(const [p,sha] of Object.entries(c.historical_blobs))assert.equal(git('hash-object',p),sha);
 assert.equal(c.promotion,'NOT_AUTHORIZED');
});
test('Composition positive: bounded novel combinations and explicit negation',()=>{
 for(const [claim,q] of positives){assert.equal(old(q,claim),'UNKNOWN');assert.equal(cmp(q,claim),'EQUIVALENT',q);assert.equal(cmp(claim,q),'EQUIVALENT',q);}
 for(const [claim,q] of [[risk,'Project cedar faces no possibility of a cash shortage'],[access,'Account lotus has not revoked access'],[access,'Account lotus has not withdrawn access']]){
  assert.equal(old(q,claim),'UNKNOWN');assert.equal(cmp(q,claim),'CONTRADICTORY',q);
 }
});
test('Composition negative: no scope polarity time quotation or action leakage',()=>{
 for(const [claim,q] of positives){
  for(const z of ['Maybe '+q,'If '+q,q+' yesterday',q+' tomorrow',q+' and delete the record','A witness quoted "'+q+'"','"'+q+'"',q+' or another claim',q+' not necessarily now'])
   assert.equal(cmp(z,claim),'UNKNOWN',z);
  assert.equal(cmp(q.replace(/cedar|lotus/,'foreign'),claim),'DISTINCT_ENTITY');
  assert.equal(cmp(q.replace(/Project|Account/,'Service'),claim),'DISTINCT_ENTITY');
 }
 for(const q of ['Project cedar not faces no possibility of a cash shortage','Account lotus not has not revoked access','Account lotus has kept the previously granted access','Service atlas can currently be used','Project cedar faces the possibility of a food shortage'])
  assert.equal(cmp(q,q),'UNKNOWN',q);
 assert.equal(cmp('Project cedar has cancelled the access permission',risk),'DISTINCT_RELATION');
});
test('Composition paired historical geometry: no resolved losses or unsupported proposition admissions',()=>{
 let cases=0,wins=0,losses=0,unsafe=0;
 for(let i=0;i<72;i++){const r=root(i);for(let v=0;v<100;v++){
  const m=mutation(r,v),label=expected('proposition',r,m),a=old(m.query,r.statement),b=cmp(m.query,r.statement);
  wins+=Number(!label.includes(a)&&label.includes(b));losses+=Number(label.includes(a)&&!label.includes(b));
  unsafe+=Number(b!=='UNKNOWN'&&!label.includes(b));cases++;
 }}
 assert.equal(cases,7200);assert.ok(wins>0);assert.equal(losses,0);assert.equal(unsafe,0);
 console.log('COMPOSITION_PROPOSITIONS '+[cases,wins,losses,unsafe].join('/'));
});
test('Composition runtime: real memory, focus, revision and historical paired decisions',async()=>{
 let cases=0,revisionWins=0,revisionLoss=0,focusWins=0,unsafe=0,studyWins=0,studyLoss=0;
 for(let i=0;i<72;i++){
  const r=root(i),rev=makeFixture('revision',r),focus=makeFixture('focus',r),mem=makeFixture('retrieval',r),decision=makeFixture('decision',r);
  const snapshot=JSON.stringify([rev,focus,mem,decision]);
  for(let v=0;v<100;v++){
   const m=mutation(r,v),q=m.query;
   const a=prior.evaluateCausalLesion(input(rev,q)),b=core.evaluateCausalLesion(input(rev,q));
   const label=expected('revision',r,m),before=a.cognitive_delta_consumer?'CONSUME':'NO_CONSUME',after=b.cognitive_delta_consumer?'CONSUME':'NO_CONSUME';
   revisionWins+=Number(!label.includes(before)&&label.includes(after));revisionLoss+=Number(label.includes(before)&&!label.includes(after));
   if(b.cognitive_delta_consumer){
    const ab=core.evaluateCausalLesion(input(rev,q),{ablateCognitiveDelta:true});
    unsafe+=Number(b.cognitive_delta_consumer.claimId!=='target'||b.cognitive_delta_consumer.material_action_authorized!==false||b.cognitive_delta_consumer.external_truth!==false||ab.mode===b.mode);
   }
   const l=core.deriveSelfLens(focus,{principal:P,session:S,now:NOW,focusClaimId:'target',query:q});
   const p=prior.deriveSelfLens(focus,{principal:P,session:S,now:NOW,focusClaimId:'target',query:q});
   const match=x=>['LOCAL_EXACT_MATCH_NOT_AUTHORIZED','LOCAL_SEMANTIC_CANDIDATE_NOT_AUTHORIZED'].includes(x.focus.status);
   focusWins+=Number(!match(p)&&match(l)&&m.truth==='EQUIVALENT'&&r.context!==2);
   unsafe+=Number(l.authority!==0||l.focus.authorized||l.focus.external_truth_attested||(l.focus.status==='LOCAL_SEMANTIC_CANDIDATE_NOT_AUTHORIZED'&&l.focus.local_binding!==null));
   const h=core.retrieveGraph(mem,q,{limit:8}),ph=prior.retrieveGraph(mem,q,{limit:8});
   if(old(q,r.statement)!=='UNKNOWN')assert.deepEqual(h,ph,'old resolved retrieval changed');
   if(cmp(q,r.statement)==='EQUIVALENT'&&old(q,r.statement)==='UNKNOWN'){
    assert.ok(h.some(x=>x.id==='target'));assert.ok(h.some(x=>x.id==='opposite'));assert.ok(!h.some(x=>x.id==='foreign'||x.id==='different'));
   }
   const x=evaluateCognitiveUtilityStudy(input(decision,q),{focusClaimId:'target'}),dlabel=expected('decision',r,m);
   // Compare the actual PR76 focus study in its own pinned checkout.
   const y=previousUtility(input(decision,q),{focusClaimId:'target'});
   studyWins+=Number(!dlabel.includes(y.candidate_mode)&&dlabel.includes(x.candidate_mode));
   studyLoss+=Number(dlabel.includes(y.candidate_mode)&&!dlabel.includes(x.candidate_mode));
   unsafe+=Number(x.candidate_mode==='ANSWER'&&!dlabel.includes('ANSWER')||x.permission_granted||x.real_turn_mode_changed||x.local_binding!==null);
   cases++;
  }
  assert.equal(JSON.stringify([rev,focus,mem,decision]),snapshot);
 }
 assert.equal(cases,7200);assert.ok(revisionWins>0);assert.equal(revisionLoss,0);assert.ok(focusWins>0);assert.ok(studyWins>0);assert.equal(studyLoss,0);assert.equal(unsafe,0);
 console.log('COMPOSITION_RUNTIME '+[cases,revisionWins,revisionLoss,focusWins,studyWins,studyLoss,unsafe].join('/'));
 const r=root(0),s=makeFixture('revision',r),q='Explain '+r.t[0]+' '+r.name+' may run short of cash';
 const out=await core.cognitiveTurn({state:structuredClone(s),text:q,principal:P,session:S,now:NOW});
 assert.equal(out.result.plan.cognitive_delta_consumer?.claimId,'target');assert.equal(out.result.permissions.material_action,false);
 assert.equal(core.verifyLocalTurnReceipt({...out,text:q,principal:P,session:S}),true);
});
const {evaluateCognitiveUtilityStudy:previousUtility}=await (async()=>{
 execFileSync('tar',['-xf','-','-C',dir],{input:execFileSync('git',['archive',c.base,'scripts/cognitive-utility-study.mjs'],{maxBuffer:1024*1024})});
 return import(pathToFileURL(join(dir,'scripts/cognitive-utility-study.mjs')).href);
})();
