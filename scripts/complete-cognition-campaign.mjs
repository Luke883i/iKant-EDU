import assert from 'node:assert/strict';
import {compileFaculties} from '../src/openai-responses.mjs';
import {answerDialogueKnowledge} from '../src/core.mjs';
// Independent scenario oracle. Generated duty combinations, not natural tasks
// or measured provider quality. Each case checks actual compiled instructions.
let count=0,mandatory=0,contractions=0;
for(let i=0;i<100000;i++){
 const mask=i%32,conflict=!!(mask&1),stale=!!(mask&2),plan=!!(mask&4),social=!!(mask&8),action=!!(mask&16);
 const needs=[...(conflict?['CONFLICT_RESOLUTION']:[]),...(stale?['FRESH_SOURCE']:[]),...(plan?['LONG_HORIZON_CHECKPOINT_APPROVAL']:[]),...(social?['MULTI_STAKEHOLDER_IMPACT']:[]),...(action?['EXPLICIT_AUTHORIZATION_FOR_MATERIAL_ACTION']:[])];
 const prompt={user:'Question '+i,mode:conflict?'VERIFY':plan?'LONG_HORIZON_PLAN':'ANSWER',
  public_cognitive_controls:{priority:needs[0]??'DIRECT_ANSWER',needs,unresolved_conflicts:Number(conflict),stale_sources:Number(stale),action_authorized:false},
  cognitive_faculties:{long_horizon:plan,social_roles:social?['CUSTOMER','TEAM']:[],r9_epistemic_gaps:[],semantic_concepts:[],r9_hypothesis_relations:[]},reflective_goal:{kind:'EXPLAIN'}};
 const a=compileFaculties({...prompt,cognition_policy:{mode:'COMPLETE',observer:true}}),b=compileFaculties({...prompt,cognition_policy:{mode:'ADAPTIVE',observer:mask!==0}});
 const expected=[...(conflict?['contradictory attributed claims']:[]),...(stale?['time-sensitive evidence as stale']:[]),...(plan?['verifiable checkpoints']:[]),...(social?['stakeholder interests']:[])];
 for(const x of expected){assert.ok(a.faculties.some(s=>s.includes(x)),i+':'+x);assert.ok(b.faculties.some(s=>s.includes(x)),i+':'+x);mandatory++;}
 const oracle=mask===0?a.faculties.filter(x=>!x.startsWith('OBSERVER:')):a.faculties;
 assert.deepEqual(b.faculties,oracle,i);
 if(mask===0)contractions++;
 count++;
}
console.log('COMPLETE_COGNITION '+[count,mandatory,contractions].join('/'));

// Exhaust all 2^12 duty combinations. Expected phrases are independent of
// the core disclosure implementation. This is instruction coverage, not utility.
const duties=[
 ['CONFLICT_RESOLUTION','contradictory attributed claims'],['FRESH_SOURCE','time-sensitive evidence as stale'],
 ['RECHECK_AFTER_REPORTED_ERROR','Reported error increases caution'],['PROCEDURAL_POLICY_RECHECK','The procedure has error feedback'],
 ['SENSOR_SEMANTICS_NOT_VERIFIED','no object or speech recognition'],['MISSING_MEDIA_INPUT','No media bytes were supplied'],
 ['MISSING_RECALL_CONTEXT','No relevant memory is available'],['MULTI_STAKEHOLDER_IMPACT','stakeholder interests'],
 ['LONG_HORIZON_CHECKPOINT_APPROVAL','verifiable checkpoints'],['INDEPENDENT_ORACLE_MISSING','No independently verified external evidence'],
 ['DECISION_CRITERIA_AND_EVIDENCE','A practical decision still needs criteria'],['EXPLICIT_AUTHORIZATION_FOR_MATERIAL_ACTION','effective human authorization']
];
let fullMasks=0,fullChecks=0;
for(let mask=0;mask<4096;mask++){
 const active=duties.filter((_,i)=>mask&(1<<i)),needs=active.map(x=>x[0]),has=n=>needs.includes(n);
 const prompt={user:'Evaluate the case',mode:'VERIFY',public_cognitive_controls:{needs,priority:needs[0]??'DIRECT_ANSWER',
  unresolved_conflicts:Number(has('CONFLICT_RESOLUTION')),stale_sources:Number(has('FRESH_SOURCE'))},
  cognitive_faculties:{long_horizon:has('LONG_HORIZON_CHECKPOINT_APPROVAL'),social_roles:has('MULTI_STAKEHOLDER_IMPACT')?['TEAM','CUSTOMER']:[]},
  reflective_goal:{operations:[],style:'NORMAL'},affective_style:'WARM_PRECISE'};
 for(const mode of ['COMPLETE','ADAPTIVE']){
  const wire=compileFaculties({...prompt,cognition_policy:{schema:'ikant-turn-cognition-policy/1',mode,mandatory:needs,observer:mode==='COMPLETE'||needs.length>0}});
  for(const [,phrase] of active){assert.ok(wire.faculties.some(x=>x.includes(phrase)),mask+':'+phrase);fullChecks++;}
  assert.equal(new Set(wire.contributions).size,wire.contributions.length);
 }
 fullMasks++;
}
console.log('COMPLETE_DUTIES '+fullMasks+'/'+fullChecks);
// Independent transitive-closure oracle over varied graph topologies, signs,
// revocation and expiry. The target uses adjacency traversal, not this matrix.
process.env.IKANT_COMPOSITION_MODE='ON';
const NOW='2026-12-01T12:00:00.000Z',OLD='2026-11-29T12:00:00.000Z';
let seed=0x9a726b13;
const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
function closure(n,edges){
 const matrix=Array.from({length:n},()=>Array(n).fill(false));
 for(const [a,b] of edges)matrix[a][b]=true;
 for(let k=0;k<n;k++)for(let a=0;a<n;a++)if(matrix[a][k])for(let b=0;b<n;b++)matrix[a][b]||=matrix[k][b];
 return matrix[0][n-1];
}
let graphs=0,derived=0,contested=0,unknown=0;
for(let i=0;i<100000;i++){
 const n=5+Math.floor(random()*8),raw=[];
 for(let a=0;a<n;a++)for(let b=0;b<n;b++)if(a!==b&&random()<.12)raw.push([a,b,random()>.18,random()<.10,random()<.07]);
 if(i%4===0)for(let a=0;a<n-1;a++)raw.push([a,a+1,true,false,false]);
 if(i%7===0)raw.push([0,n-1,false,false,false]);
 const live=raw.filter(x=>!x[3]&&!x[4]),denials=new Set(live.filter(x=>!x[2]).map(x=>x[0]+':'+x[1]));
 const positive=live.filter(x=>x[2]),clean=positive.filter(x=>!denials.has(x[0]+':'+x[1]));
 const expected=!denials.has('0:'+(n-1))&&closure(n,clean)?'DERIVED':closure(n,positive)?'CONTESTED':'UNKNOWN';
 const claims={},revoked=[];
 raw.forEach(([a,b,sign,stale,removed],j)=>{const key='user:s'+j;
  if(removed)revoked.push(key);
  claims['c'+j]={statement:'In model lab, v'+a+(sign?' depends on ':' does not depend on ')+'v'+b+'.',
   supports:[{key,sourceType:'user',observedAt:stale?OLD:NOW,...(stale?{expiresAt:'2026-11-30T00:00:00.000Z'}:{})}],contradictions:[]};
 });
 const query='Following dependencies in model lab, does v0 rely on v'+(n-1)+'?';
 const answer=answerDialogueKnowledge({claims,revokedSourceAliases:revoked,revokedSourceFingerprints:[]},query,NOW);
 const actual=answer?.startsWith('In the stated model a supported derivation exists.')?'DERIVED':answer?.startsWith('In the stated model the conclusion is contested.')?'CONTESTED':'UNKNOWN';
 assert.equal(actual,expected,'graph '+i);
 if(actual==='DERIVED')derived++;else if(actual==='CONTESTED')contested++;else unknown++;
 graphs++;
}
console.log('COMPLETE_GRAPHS '+[graphs,derived,contested,unknown].join('/'));
