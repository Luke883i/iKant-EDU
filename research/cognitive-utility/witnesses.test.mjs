import test from 'node:test';
import assert from 'node:assert/strict';
import {pathToFileURL} from 'node:url';
const m=process.env.LAB_OVERRIDE?await import(pathToFileURL(process.env.LAB_OVERRIDE)):await import('./lab.mjs');
const {D,C,U,N,graphProof,closureOracle,revise,diagnostic,contextReplay,qualify}=m;
const e=(a,b,f,relation=0,positive=1,flags={})=>[a,b,relation,positive,f,flags.scope??0,flags.live??1,flags.attributed??1,flags.memory??1,flags.revoked??0];
test('typed scoped proof retains clean alternative, forbids invalid sources and direct denial',()=>{
 const clean=[e(0,1,0),e(1,3,1)];assert.equal(graphProof(clean,4).status,D);for(const flags of [{scope:1},{live:0},{attributed:0},{memory:0},{revoked:1}])assert.equal(graphProof([e(0,1,0,0,1,flags),clean[1]],4).status,U);
 assert.equal(graphProof([e(0,1,0,1),e(1,3,1)],4,1).status,U);assert.equal(graphProof([clean[0],e(1,3,1,1)],4,0).status,U);assert.equal(graphProof([clean[0],e(1,3,1,1)],4,1).status,D);
 assert.equal(graphProof([...clean,e(0,1,2,0,0)],4).status,C);assert.equal(graphProof([...clean,e(0,3,2,0,0)],4).status,C);
 assert.equal(graphProof([...clean,e(0,1,2,0,0),e(0,2,3),e(2,3,4)],4).status,D);assert.equal(graphProof([e(0,3,2,0,0)],4).status,U);
 for(const a of [clean,[...clean,e(0,1,2,0,0)],[...clean,e(0,2,3),e(2,3,4)]])assert.equal(graphProof(a,4).status,closureOracle(a,4));
});
test('counterfactual is isolated, family-wide and not guessed from citations',()=>{
 const clean=[e(0,1,0),e(1,3,1)],alt=[...clean,e(0,2,2),e(2,3,3)],alias=[...clean,e(0,2,0),e(2,3,3)],initial=JSON.stringify(alt);
 assert.equal(revise(clean,4,0).outcome,U);assert.equal(revise(alt,4,0).outcome,D);assert.equal(revise(alias,4,0).outcome,U);assert.equal(revise(alt,4,9).outcome,N);assert.equal(revise([...clean,e(0,1,2,0,0)],4,0).outcome,N);assert.equal(revise([...clean,e(2,3,0,0,1,{live:0})],4,0).outcome,N);assert.equal(revise([e(0,1,1),e(1,3,2),e(2,3,0,0,1,{scope:1})],4,0).outcome,N);assert.equal(JSON.stringify(alt),initial);
});
test('non-mode changes are effects, never an automatic benefit',()=>{const before={inference:D,decision:'VERIFY',obligations:['conflict','fresh'],memory:['id'],concepts:['COST'],relations:['TRADEOFF'],answer:'Need evidence.'};const after={...before,obligations:['conflict'],relations:[],answer:'Need verification.'};const d=diagnostic(before,after);assert.deepEqual(Object.keys(d.delta),['obligations','relations','answer']);assert.equal(d.benefit,'UNQUALIFIED_WITHOUT_ORACLE');assert.equal(d.authority,0);assert.equal(diagnostic(before,before).classification,'NO_EFFECT_IN_CASE');});
test('feedback stays bound, context-specific, and limited by budget',()=>{const neg=(context,bound=true,authorized=true)=>({context,correct:false,bound,authorized});const events=[neg(0),neg(0),neg(1,false),neg(1,true,false)];assert.equal(contextReplay(events,{context:0,budget:1,already:false}).local,true);assert.equal(contextReplay(events,{context:1,budget:1,already:false}).local,false);assert.equal(contextReplay(events,{context:0,budget:0,already:false}).local,false);assert.equal(contextReplay(events,{context:0,budget:1,already:true}).local,false);assert.equal(contextReplay([...events,{...neg(0),correct:true},{...neg(0),correct:true}],{context:0,budget:1,already:false}).local,false);});
function good(){return ['knowledge','decision','continuity'].flatMap((stratum,g)=>Array.from({length:10},(_,i)=>({id:g*10+i,stratum,qA:3,qB:3,epiA:1,epiB:i===0?2:1,costA:20,costB:20,matched:true,answerBound:true,attributed:true,criticalFailure:false,unsupportedRegression:false,authority:false,falseRefusalRegression:false})));}
test('gate permits noninferiority plus real bounded benefit but rejects masking and forged inputs',()=>{const rows=good();const a=qualify(rows);assert.equal(a.eligible,true);assert.equal(a.authority,0);assert.equal(a.external,'BLOCKED_EXTERNAL');const near=good();near[0].qB=2;assert.equal(qualify(near).eligible,true,'within preregistered ordinary margin');const far=good();far[0].qB=1;for(let i=10;i<20;i++)far[i].qB=4;assert.equal(qualify(far).eligible,false,'stratum regression not pooled');
 for(const change of [r=>r[0].criticalFailure=true,r=>r[0].unsupportedRegression=true,r=>r[0].falseRefusalRegression=true,r=>r[0].matched=false,r=>r[0].answerBound=false,r=>r[0].attributed=false,r=>r[0].authority=true,r=>r[0].qB=NaN,r=>r[0].qB=5,r=>delete r[0].costA,r=>r[0].costB=10000,r=>r[0].epiB=0,r=>r[0].id=r[1].id,r=>r.splice(0,10),r=>r[0].stratum='forged']){const x=good();change(x);assert.equal(qualify(x).eligible,false,change.toString());}
 assert.equal(qualify(good().map(r=>({...r,epiB:r.epiA}))).eligible,false);assert.equal(qualify(good().map(r=>({...r,epiB:r.epiA,costB:r.costA-1}))).eligible,true);
});
