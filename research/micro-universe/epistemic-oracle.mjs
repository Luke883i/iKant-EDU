// Frozen author-controlled finite oracle, no imports from candidate or comparator.
// Four named vertices, six forward arcs, four epistemic states per arc.
// Model semantics only: dependence is explicitly transitive in this toy world.
export const pairs=[['a','b'],['a','c'],['a','d'],['b','c'],['b','d'],['c','d']];
export const paths=[[2],[0,4],[1,5],[0,3,5]];
export function world(n){
 if(!Number.isInteger(n)||n<0||n>=4096)throw Error('WORLD_INDEX');
 const states=pairs.map((_,i)=>(n>>(2*i))&3);
 const edges=pairs.flatMap(([a,b],i)=>[...(states[i]&1?[{a,b,relation:'DEPENDS_ON',source:'p'+i,world:'w',polarity:true}]:[]),...(states[i]&2?[{a,b,relation:'DEPENDS_ON',source:'n'+i,world:'w',polarity:false}]:[])]);
 return {states,task:{kind:'compose',a:'a',b:'d',relation:'DEPENDS_ON',world:'w',revoked:[],edges}};
}
export function expected(states){
 const positive=paths.filter(p=>p.every(i=>(states[i]&1)!==0));
 if(!positive.length)return 'UNKNOWN';
 const clean=positive.some(p=>p.every(i=>states[i]===1));
 return clean&&!(states[2]&2)?'DERIVED':'CONTESTED';
}
export function variant(t,i){
 const x=JSON.parse(JSON.stringify(t));
 if(i===1)x.edges.reverse();
 if(i===2){const m={a:'zeta',b:'omega',c:'eta',d:'beta'};x.a=m[x.a];x.b=m[x.b];for(const e of x.edges){e.a=m[e.a];e.b=m[e.b];}}
 if(i===3)x.edges.push({a:x.a,b:x.b,relation:'DEPENDS_ON',source:'foreign',world:'other',polarity:false});
 return x;
}
const e=(a,b,polarity,source,world='w')=>({a,b,relation:'DEPENDS_ON',source,world,polarity});
const task=(edges,revoked=[])=>({kind:'compose',a:'a',b:'d',relation:'DEPENDS_ON',world:'w',revoked,edges});
const p=[e('a','b',true,'s1'),e('b','d',true,'s2')],n=e('b','d',false,'s3');
export const targeted=[
 ['conflict',task([...p,n]),'CONTESTED'],
 ['revoked_denial',task([...p,n],['s3']),'DERIVED'],
 ['revoked_support',task([...p,n],['s2']),'UNKNOWN'],
 ['alternative',task([...p,n,e('a','c',true,'s4'),e('c','d',true,'s5')]),'DERIVED'],
 ['denied_conclusion',task([...p,e('a','d',false,'s3')]),'CONTESTED'],
 ['other_world',task([...p,e('b','d',false,'s3','other')]),'DERIVED'],
 ['unrelated_conflict',task([...p,e('x','y',true,'s4'),e('x','y',false,'s5')]),'DERIVED'],
 ['same_source_conflict',task([...p,e('b','d',false,'s2')]),'CONTESTED'],
 ['cycle',task([...p,e('b','a',true,'s3')]),'DERIVED'],
 ['cycle_no_path',task([e('a','b',true,'s1'),e('b','a',true,'s2')]),'UNKNOWN'],
 ['duplicate',task([...p,p[1],n,n]),'CONTESTED'],
 ['no_positive',task([e('a','d',false,'s3')]),'UNKNOWN']
];
