// Author-controlled finite reference, no imports from candidate or comparator.
const types=['ENTITY','EVENT','EVENT','STATE','VALUE'];
const arcs=[[0,1],[0,2],[0,3],[1,2],[1,3],[2,3],[1,4],[2,4],[3,4]];
const routes=[[0,4],[0,1,4],[0,2,4],[0,3,4],[0,1,2,4],[0,1,3,4],[0,2,3,4],[0,1,2,3,4]];
const families=['DEPENDENCE','DEPENDENCE_PART','DEPENDENCE_CONSTRAINT'];
const relation=(family,i)=>i<3||family===families[0]?'DEPENDS_ON':family===families[1]?'PART_OF':'CONSTRAINS';
export function reference(t){
 const live=t.edges.filter(e=>e.context==='model'&&!t.revoked.includes(e.source));
 const positives=live.filter(e=>e.positive);
 const neg=(a,b,r)=>live.filter(e=>!e.positive&&e.a===a&&e.b===b&&e.relation===r);
 const paths=[];
 for(const route of routes){
  let chains=[[]];
  for(let i=1;i<route.length;i++){
   const choices=positives.filter(e=>e.a===route[i-1]&&e.b===route[i]&&(i===1?e.relation==='DEPENDS_ON':t.allowed.includes(e.relation)));
   chains=chains.flatMap(p=>choices.map(e=>[...p,e]));
  }
  paths.push(...chains);
 }
 const clean=paths.filter(p=>p.every(e=>!neg(e.a,e.b,e.relation).length));
 const status=!paths.length?'UNKNOWN':clean.length&&!neg(0,4,'DEPENDS_ON').length?'DERIVED':'CONTESTED';
 const p=t.pattern, mappings=[];
 for(let a=0;a<5;a++)for(let b=0;b<5;b++)for(let c=0;c<5;c++){
  const m=[a,b,c];
  if(new Set(m).size!==3||p.types.some((x,i)=>x!==t.types[m[i]]))continue;
  if(p.edges.every(e=>positives.some(x=>x.a===m[e.a]&&x.b===m[e.b]&&x.relation===e.relation&&!neg(x.a,x.b,x.relation).length)))mappings.push(m.join(','));
 }
 return {status,mappings:mappings.sort(),transfer:mappings.length===1?'UNIQUE':mappings.length?'AMBIGUOUS':'UNKNOWN',external_truth:false,authority:0};
}
export function roots(){
 const out=[],seen=new Set();let seed=8106;
 const rand=n=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return Math.floor(seed/4294967296*n);};
 for(let i=0;i<480;i++){
  const split=i<240?'development':'confirmation',family=split==='development'?families[0]:families[1+(i%2)];
  let states,key;
  // Canonicalize over the only equal-typed internal vertices; preserve role,
  // relation, sign and source-world semantics. Distinct in this finite design.
  do{
   states=arcs.map(()=>rand(4));
   const signature=map=>arcs.flatMap(([a,b],j)=>[...(states[j]&1?[[map[a],map[b],relation(family,j),true]]:[]),...(states[j]&2?[[map[a],map[b],relation(family,j),false]]:[])]).map(x=>JSON.stringify(x)).sort().join(';');
   key=family+'|'+[signature([0,1,2,3,4]),signature([0,2,1,3,4])].sort()[0];
  }while(seen.has(key)||states.filter(x=>x&1).length<3);
  seen.add(key);
  const edges=arcs.flatMap(([a,b],j)=>[...(states[j]&1?[{a,b,relation:relation(family,j),positive:true,context:'model',source:'p'+j}]:[]),...(states[j]&2?[{a,b,relation:relation(family,j),positive:false,context:'model',source:'n'+j}]:[])]);
  // Explicit foreign context distractor cannot serve as a premise.
  edges.push({a:0,b:4,relation:'DEPENDS_ON',positive:true,context:'foreign',source:'foreign'});
  const allowed=family===families[0]?['DEPENDS_ON']:['DEPENDS_ON',family===families[1]?'PART_OF':'CONSTRAINS'];
  const pattern={types:['ENTITY','EVENT','VALUE'],edges:[{a:0,b:1,relation:'DEPENDS_ON'},{a:1,b:2,relation:allowed.at(-1)}]};
  const initial={types:[...types],edges,allowed,revoked:[],pattern};
  const source=edges.filter(e=>e.context==='model')[rand(edges.length-1)].source;
  const revised={...initial,revoked:[source]};
  const restored={...initial,revoked:[]};
  const stages=[initial,revised,restored].map(task=>({task,expected:reference(task)}));
  const question='In a stipulated model, edges are '+edges.map(e=>e.source+': node'+e.a+' '+(e.positive?'':'NOT ')+e.relation+' node'+e.b+' ('+e.context+')').join('; ')+'. Only DEPENDS_ON first and '+allowed.join(' or ')+' later license a path of at most four edges. Classify node0 to node4, derive all valid partial typed mappings, revise after withdrawal of '+source+', then restore. Do not treat model results as external truth.';
  out.push({id:'trajectory-'+i,split,family,key,question,stages});
 }
 return out;
}
