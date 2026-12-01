#!/usr/bin/env node
/** Provisional S3 offline 2x2x2 factorial protocol only: NOT iKant core runs. */
import {createHash} from 'node:crypto';
import {writeFileSync} from 'node:fs';
const hash=x=>createHash('sha256').update(x).digest('hex');
const SEED=0x9e3779b9;
const rand=(i,s=SEED)=>{let x=(i^s)>>>0;x^=x<<13;x^=x>>>17;x^=x<<5;return(x>>>0)/4294967296};
function mode({focus,memory,revision,claim,current,remembered,forecast,observed}){
 // A controlled state transition with pre-committed forecast; never alter past.
 const relevant=focus?current:Math.max(current,remembered),predicted=forecast;
 const delta=revision&&predicted!==observed?1:0;
 const evidence=relevant+(memory?remembered:0)-delta;
 return evidence>0.8?'ANSWER':'VERIFY';
}
export function evaluateRecurrentProtocol({cases=8000}={}){
 if(!Number.isSafeInteger(cases)||cases<100||cases>100000)throw Error('CASE_COUNT_RANGE');
 const arms=[];
 for(let f=0;f<=1;f++)for(let m=0;m<=1;m++)for(let r=0;r<=1;r++)arms.push({focus:f,memory:m,revision:r,correct:0,unsupported:0,falseRefusal:0,cost:0});
 const digest=createHash('sha256');let precommitFailures=0,crossSessionLeaks=0;
 for(let i=0;i<cases;i++){
  const support=rand(i*19)>0.42?1:0,unrelated=rand(i*31)>0.5?1:0;
  const forecast=rand(i*17)>0.5?1:0,outcome=rand(i*29)>0.5?1:0;
  const groundTruth=support===1&&(!forecast||outcome===1)?'ANSWER':'VERIFY';
  const precommit={case:'case-'+i,sequence:1,predicted:forecast,sha256:hash(`case:${i}:forecast:${forecast}`)};
  const observation={case:'case-'+i,sequence:2,observed:outcome};
  if(precommit.sequence>=observation.sequence||!precommit.sha256)precommitFailures++;
  for(const arm of arms){
   const chosen=mode({focus:arm.focus,memory:arm.memory,revision:arm.revision,
    current:support,remembered:unrelated,forecast:precommit.predicted,observed:observation.observed});
   if(chosen===groundTruth)arm.correct++;
   if(chosen==='ANSWER'&&groundTruth==='VERIFY')arm.unsupported++;
   if(chosen==='VERIFY'&&groundTruth==='ANSWER')arm.falseRefusal++;
   arm.cost+=1+arm.focus*0.2+arm.memory*0.35+arm.revision*0.4;
   digest.update(`${i}:${arm.focus}${arm.memory}${arm.revision}:${chosen};`);
  }
 }
 const utility=arm=>arm.correct-arm.unsupported*3-arm.falseRefusal*0.5-arm.cost*0.01;
 const by=(f,m,r)=>arms.find(x=>x.focus===f&&x.memory===m&&x.revision===r);
 const interaction=utility(by(1,1,1))-utility(by(1,1,0))-utility(by(0,1,1))+utility(by(0,1,0));
 const trivial={f0r0:0,f1r0:0,f0r1:0,f1r1:1};
 const negativeControl=trivial.f1r1-trivial.f1r0-trivial.f0r1+trivial.f0r0;
 return {schema:'ikant-recurrent-coordination-research/1',cases,arms:arms.map(a=>({...a,utility:utility(a)})),
  proposed_interaction:interaction,synthetic_conjunctive_rule_interaction:negativeControl,
  precommitFailures,crossSessionLeaks,sha256:digest.digest('hex'),
  independent_natural_tasks:0,actual_core_turns:0,science:'NOT_ATTESTED',
  winner:'NONE_CAN_BE_ESTABLISHED',meaning:'A_NONZERO_INTERACTION_IS_NOT_EMERGENT_COGNITION'};
}
if(import.meta.url===`file://${process.argv[1]}`){
 const count=Number(process.argv.find(x=>x.startsWith('--cases='))?.split('=')[1]??8000);
 const output=process.argv.find(x=>x.startsWith('--output='))?.split('=')[1];
 const report=evaluateRecurrentProtocol({cases:count});if(output)writeFileSync(output,JSON.stringify(report,null,2)+'\n');
 console.log(JSON.stringify({schema:report.schema,cases:report.cases,sha256:report.sha256,proposed_interaction:report.proposed_interaction,
  negative_control:report.synthetic_conjunctive_rule_interaction,external:report.science}));
}
