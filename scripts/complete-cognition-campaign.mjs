import assert from 'node:assert/strict';
import {compileFaculties} from '../src/openai-responses.mjs';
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
