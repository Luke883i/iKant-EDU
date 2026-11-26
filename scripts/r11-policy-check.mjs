// Independent oracle: contract-driven exhaustive set cover; not a live quality test.
import {readFileSync} from 'node:fs';
import {initialState,addEvidence,deriveSelfRegulation} from '../src/core.mjs';
const contract=JSON.parse(readFileSync(new URL('../contracts/r11-minimal-self-regulation-dod.json',import.meta.url)));
if(contract.schema!=='ikant-edu-r11-minimal-self-regulation-dod/1'||contract.acceptance!=='CANDIDATE_NOT_DONE')throw Error('BAD_R11_CONTRACT');
const controls=contract.policy.controls;
if(controls.length!==7||contract.policy.combinations!==2**controls.length)throw Error('INCORRECT_CONTROLS');
const known=contract.policy.obligations;
if(new Set(known).size!==known.length)throw Error('DUP_OBLIGATIONS');
const principal='r11';const session='oracle';
const state0=initialState(principal,session);
const stateC=addEvidence(state0,{claimId:'x',statement:'test',sourceId:'s',relation:'CONTRADICT'},principal,session).state;
const intended=({needs=[],conflicts=0,identity=false})=>({state:conflicts?stateC:state0,
 integration:{schema:'ikant-edu-cognitive-integration/1',needs,conflicts,
   faculties:{semantic:{concepts:identity?['IDENTITY']:[]}}},
 intent:{kind:'EXPLAIN',subject_scope:identity?'SOFTWARE':'GENERAL'}});
const independentOptimal=obligations=>{
 let best=Infinity;
 for(let subset=0;subset<128;subset++){
  const selected=controls.filter((_,i)=>(subset>>i)&1);
  const covered=new Set(selected.flatMap(x=>x.covers));
  if(obligations.some(x=>!covered.has(x)))continue;
  best=Math.min(best,selected.reduce((sum,x)=>sum+x.cost,0));
 }
 return best;
};
// Entire power set of 11 non-conflict needs, with/without a recorded conflict,
// and with/without explicit software identity. 8192 distinct obligation cases.
const other=known.filter(x=>x!=='CONFLICT_RESOLUTION'&&x!=='IDENTITY_SCOPE');
if(other.length!==11)throw Error('UNEXPECTED_CONTRACT_NEEDS');
let checked=0;
for(let mask=0;mask<(1<<other.length);mask++){
 const needs=other.filter((_,i)=>(mask>>i)&1);
 for(const conflict of [false,true])for(const identity of [false,true]){
  const obligations=[...needs,...(conflict?['CONFLICT_RESOLUTION']:[]),...(identity?['IDENTITY_SCOPE']:[])];
  const input=intended({needs:[...needs,...(conflict?['CONFLICT_RESOLUTION']:[])],conflicts:Number(conflict),identity});
  const result=deriveSelfRegulation(input);
  const independent=independentOptimal(obligations);
  if(result.complexity.policy_cost!==independent||!result.complexity.individually_necessary)
    throw Error('POLICY_NOT_MINIMAL: '+JSON.stringify({obligations,result,independent}));
  checked++;
 }
}
console.log(JSON.stringify({status:'PASS_SCOPED',oracles:checked,policy_candidates_per_oracle:128,
 total_reference_subsets:checked*128,independent_world_oracle:false},null,2));
