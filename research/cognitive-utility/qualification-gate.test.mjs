import test from 'node:test';
import assert from 'node:assert/strict';
import {pathToFileURL} from 'node:url';
import {qualify} from './lab.mjs';
const {qualifyRefined,refinedOracle}=await import(process.env.REFINED_GATE_OVERRIDE?pathToFileURL(process.env.REFINED_GATE_OVERRIDE):'./qualification-gate.mjs');
function rows(){return ['knowledge','decision','continuity'].flatMap((stratum,g)=>Array.from({length:10},(_,i)=>({id:g*10+i,stratum,qA:3,qB:3,epiA:1,epiB:1,costA:20,costB:20,matched:true,answerBound:true,attributed:true,criticalFailure:false,unsupportedRegression:false,authority:false,falseRefusalRegression:false})));}
test('isolated savings cannot qualify a net cost increase or unchanged total',()=>{for(const increase of [1,10]){const r=rows();r[0].costB--;r[1].costB+=increase;assert.equal(qualify(r).eligible,true);assert.equal(qualifyRefined(r).eligible,false);assert.equal(refinedOracle(r),false);}});
test('net economy qualifies only when paired quality is preserved; epistemic gain is a distinct route',()=>{const r=rows();r[0].costB--;assert.equal(qualifyRefined(r).eligible,true);r[1].qB--;assert.equal(qualifyRefined(r).eligible,false);r[2].epiB++;assert.equal(qualifyRefined(r).eligible,true);r[0].criticalFailure=true;assert.equal(qualifyRefined(r).eligible,false);});
test('refined gate agrees with independent oracle for full finite perturbation matrix',()=>{let n=0,eligible=0,rejectedPrior=0;for(let saving=0;saving<=5;saving++)for(let increase=0;increase<=12;increase++)for(let quality=0;quality<=2;quality++)for(let epistemic=0;epistemic<=1;epistemic++)for(let critical=0;critical<=1;critical++)for(let stratum=0;stratum<3;stratum++){
 const r=rows(),i=stratum*10;r[i].costB-=saving;r[i+1].costB+=increase;r[i+2].qB-=quality;r[i+3].epiB+=epistemic;r[i+4].criticalFailure=Boolean(critical);
 const a=qualifyRefined(r);assert.equal(a.eligible,refinedOracle(r));assert.equal(a.authority,0);assert.equal(a.external,'BLOCKED_EXTERNAL');n++;eligible+=Number(a.eligible);rejectedPrior+=Number(qualify(r).eligible&&!a.eligible);
 }assert.equal(n,2808);assert.ok(eligible>0&&rejectedPrior>0);console.log(JSON.stringify({scope:'REFINED_GATE_FINITE_MATRIX',n,eligible,rejectedPrior}));});
test('malformed and rejected inputs fail closed without evaluation of an invalid row set',()=>{for(const r of [null,undefined,{},[],[null]]){let actual;assert.doesNotThrow(()=>{actual=qualifyRefined(r)});assert.deepEqual(actual,qualify(r));}const r=rows();r[0].criticalFailure=true;assert.deepEqual(qualifyRefined(r),qualify(r));});
