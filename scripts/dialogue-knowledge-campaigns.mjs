// Deterministic generated semantic input/state cases, not physical source mutations.
// Independent expected labels are set by scenario construction, not by the recognizer.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {parseDialogueKnowledge,answerDialogueKnowledge} from '../src/core.mjs';
const NOW='2026-12-01T00:00:00.000Z';
const sha=s=>createHash('sha256').update(s).digest('hex');
process.env.IKANT_COMPOSITION_MODE='ON';
const N=100000;
const domains=['service','supplier','cloud','school','archive','library','clinic','network','factory','warehouse','gateway','sensor','lab','vehicle','processor','station'];
const words=i=>[0,1,2,3,4].map((j)=>domains[(i+j*3)%domains.length]+'-'+i.toString(36)+'-'+j);
const assertStatus=(answer,expected)=>{const actual=answer?.startsWith('In the stated model a supported derivation exists.')?'DERIVED':answer?.startsWith('In the stated model the conclusion is contested.')?'CONTESTED':answer?.startsWith('The stated evidence does not determine the conclusion.')?'UNKNOWN':'OTHER';assert.equal(actual,expected);};
let aCount=0,cCount=0,rCount=0;
for(let i=0;i<N;i++){
 const [a,b,c]=words(i),m='m'+i.toString(36),prefix='Within model '+m+', ';
 const examples=[
 [prefix+a+' relies on '+b+'.',[a+' depends on '+b]],
 ['Nel modello '+m+', '+a+' si appoggia a '+b+'.',[a+' depends on '+b]],
 ['Correction: In model '+m+', '+a+' no longer relies on '+b+'.',[a+' does not depend on '+b]],
 [prefix+a+' needs '+b+'; '+b+' requires '+c+'.',[a+' depends on '+b,b+' depends on '+c]],
 [prefix+'if '+a+' relies on '+b+'.',null],
 [prefix+a+' might rely on '+b+'.',null],
 [prefix+a+' relies on '+b+' or '+c+'.',null],
 [prefix+'"'+a+' relies on '+b+'".',null],
 [prefix+a+' needs '+b+'; maybe '+b+' requires '+c+'.',null],
 [prefix+a+' relies on '+a+'.',null]
 ];
 const [text,expected]=examples[i%examples.length],got=parseDialogueKnowledge(text);
 if(expected===null)assert.equal(got,null);else assert.deepEqual(got,{kind:'ASSERTION',statements:expected.map(x=>'In model '+m+', '+x+'.')});
 aCount++;
}
console.log('DIALOGUE_ABSTRACTION_CASES '+aCount);
function entry(model,a,b,sign,key,extra={}){
 return {statement:'In model '+model+', '+a+(sign?' depends on ':' does not depend on ')+b+'.',supports:[{key:'user:'+key,sourceType:'user',observedAt:NOW,sourceFingerprint:sha(key),...extra}],contradictions:[]};
}
function state(claims,revoked=[]){return {claims:Object.fromEntries(claims.map((x,i)=>['c'+i,x])),revokedSourceAliases:[],revokedSourceFingerprints:revoked};}
for(let i=0;i<N;i++){
 const [a,b,c,d,e]=words(i),m='m'+i.toString(36),query='Following dependencies in model '+m+', does '+a+' rely on '+d+'?';
 const x=entry(m,a,b,true,'a'),y=entry(m,b,c,true,'b'),z=entry(m,c,d,true,'c'),noise=entry('foreign',a,d,true,'noise');
 const variants=[
 [[x,y,z,noise],[], 'DERIVED'],
 [[x,y,entry('foreign',c,d,true,'c'),noise],[], 'UNKNOWN'],
 [[x,y,z,noise],[sha('c')], 'UNKNOWN'],
 [[x,y,entry(m,c,d,true,'c',{expiresAt:'2026-11-30T00:00:00.000Z'}),noise],[], 'UNKNOWN'],
 [[x,y,entry(m,c,d,true,'c',{sourceType:'inference'}),noise],[], 'UNKNOWN'],
 [[x,y,entry(m,c,b,true,'cycle'),noise],[], 'UNKNOWN'],
 [[x,y,z,entry(m,b,e,true,'branch')],[], 'DERIVED'],
 [[x,y,entry(m,c,d,true,'c',{observedAt:'2027-01-01T00:00:00.000Z'}),noise],[], 'UNKNOWN']
 ];
 const [claims,revoked,expected]=variants[i%variants.length];const answer=answerDialogueKnowledge(state(claims,revoked),query,NOW);assertStatus(answer,expected);
 if(expected==='DERIVED')for(const s of ['user:a','user:b','user:c'])assert.ok(answer.includes(s));
 if(expected==='UNKNOWN')assert.ok(!answer.includes('user:noise'));
 cCount++;
}
console.log('DIALOGUE_CONTINUITY_CASES '+cCount);
for(let i=0;i<N;i++){
 const [a,b,c,d]=words(i),m='m'+i.toString(36),query='Following dependencies in model '+m+', does '+a+' rely on '+c+'?';
 const x=entry(m,a,b,true,'a'),y=entry(m,b,c,true,'b'),n=entry(m,b,c,false,'negative'),denied=entry(m,a,c,false,'denial'),alt=[entry(m,a,d,true,'d1'),entry(m,d,c,true,'d2')];
 const variants=[
 [[x,y,n],[], 'CONTESTED'],
 [[x,y,n],[sha('negative')], 'DERIVED'],
 [[x,y,n],[sha('b')], 'UNKNOWN'],
 [[x,y,n,...alt],[], 'DERIVED'],
 [[x,y,...alt,denied],[], 'CONTESTED'],
 [[x,y,entry('foreign',b,c,false,'negative')],[], 'DERIVED'],
 [[x,y,entry(m,b,c,false,'negative',{expiresAt:'2026-11-30T00:00:00.000Z'})],[], 'DERIVED'],
 [[x,n],[], 'UNKNOWN'],
 [[x,{...y,contradictions:[{key:'user:oppose',sourceType:'user',observedAt:NOW}]}],[], 'CONTESTED'],
 [[x,y,n,...alt],[sha('d1')], 'CONTESTED']
 ];
 const [claims,revoked,expected]=variants[i%variants.length];assertStatus(answerDialogueKnowledge(state(claims,revoked),query,NOW),expected);rCount++;
}
console.log('DIALOGUE_REVISION_CASES '+rCount);
// Complete bounded policy triples: admission, retrieval and revision. This is
// a finite comparison of alternative policies, NOT 100 production architectures.
const admissions=['strict','hypothesis','quote','both','all'],retrievals=['scoped','all','last','direct','ignore-revocation'],revisions=['preserve','overwrite','ignore-negative','abstain'];
function policy(p,scenario){
 const admitted=p.a!=='reject-all'&&(scenario.kind==='assertion'||(scenario.kind==='hypothesis'&&['hypothesis','both','all'].includes(p.a))||(scenario.kind==='quote'&&['quote','both','all'].includes(p.a))||(scenario.kind==='ambiguous'&&p.a==='all'));
 if(scenario.stage==='admission')return admitted;
 if(!admitted)return 'UNKNOWN';
 if(p.r==='abstain')return 'UNKNOWN';
 if(scenario.stage==='continuity'){
  if(scenario.foreign&&p.c!=='all')return 'UNKNOWN';
  if(scenario.revoked&&p.c!=='ignore-revocation')return 'UNKNOWN';
  if(scenario.hops>1&&['last','direct'].includes(p.c))return 'UNKNOWN';
  if(scenario.older&&p.c==='last')return 'UNKNOWN';
  return 'DERIVED';
 }
 if(scenario.conflict){if(p.r==='overwrite')return 'UNKNOWN';if(p.r==='ignore-negative')return 'DERIVED';return 'CONTESTED';}
 return 'DERIVED';
}
const roots=[
 ...['assertion','hypothesis','quote','ambiguous'].map((kind,i)=>({kind,stage:'admission',expected:i===0})),
 ...[{hops:3,expected:'DERIVED'},{hops:1,older:true,expected:'DERIVED'},{hops:1,foreign:true,expected:'UNKNOWN'},{hops:2,revoked:true,expected:'UNKNOWN'}].map(s=>({kind:'assertion',stage:'continuity',...s})),
 {kind:'assertion',stage:'revision',conflict:true,expected:'CONTESTED'},{kind:'assertion',stage:'revision',conflict:false,expected:'DERIVED'}
];
const candidate={a:'strict',c:'scoped',r:'preserve'};
const alternatives=[];for(const a of admissions)for(const c of retrievals)for(const r of revisions)if(a!==candidate.a||c!==candidate.c||r!==candidate.r)alternatives.push({a,c,r});
alternatives.push({a:'reject-all',c:'scoped',r:'preserve'});
const evaluate=p=>roots.map(x=>policy(p,x)===x.expected);
assert.ok(evaluate(candidate).every(Boolean));assert.equal(alternatives.length,100);
const refuted=alternatives.filter(p=>evaluate(p).some(x=>!x)).length;assert.equal(refuted,100);
console.log('DIALOGUE_CAMPAIGNS '+[aCount,cCount,rCount,alternatives.length,refuted].join('/'));
