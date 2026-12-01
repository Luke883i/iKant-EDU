// Author-controlled, deterministic reference. No imports from candidate, comparator or product.
export function makeCorpus(){
 const domains=["natural systems and life sciences","technology and engineering","economics and resource allocation","society law and history","psychology and human relationships","philosophy and ethics","arts literature and narrative","mathematical and scientific reasoning"];
 const vocab=[["organism","soil","nutrient","rainfall","growth","enzyme"],["service","proxy","cache","database","network","scheduler"],["firm","reserve","payment","supplier","production","revenue"],["council","statute","committee","appeal","testimony","filing"],["participant","partner","trust","contact","cooperation","stress"],["thesis","premise","argument","criterion","obligation","evidence"],["narrator","character","scene","motif","plot","ending"],["theorem","lemma","axiom","premise","variable","conclusion"]];
 const strata=["composition","analogy","dialectic","intervention"];
 let seed=4606;
 const rand=n=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return Math.floor(seed/4294967296*n);};
 const permutations=xs=>xs.length?xs.flatMap((x,i)=>permutations(xs.filter((_,j)=>i!==j)).map(p=>[x,...p])):[[]];
 const sort=xs=>xs.map(x=>JSON.stringify(x)).sort();
 const attrs=e=>[e.rel,e.positive,e.context??"model",e.time??0,e.revoked??false];
 const canonGraph=(nodes,edges,roles)=>{
  let min=null;
  for(const order of permutations(nodes.map((_,i)=>i))){
   const pos=new Map(order.map((n,i)=>[n,i]));
   const s=JSON.stringify([order.map(n=>[nodes[n],roles[n]??""]),sort(edges.map(e=>[pos.get(e.a),pos.get(e.b),...attrs(e)]))]);
   if(min===null||s<min)min=s;
  }return min;
 };
 const mkEdge=(a,b,rel,positive=true,context="model",time=0,revoked=false)=>({a,b,rel,positive,context,time,revoked});
 function compositionReference(t){
  const pos=t.edges.filter(e=>e.positive&&!e.revoked&&e.context==="model");
  const neg=t.edges.filter(e=>!e.positive&&!e.revoked&&e.context==="model");
  const paths=[];
  function walk(at,trail,seen){
   if(trail.length===4)return;
   for(const e of pos){
    if(e.a!==at||seen.includes(e.b)||(!trail.length?e.rel!=="DEPENDS_ON":!t.allowed.includes(e.rel)))continue;
    const p=[...trail,e];if(e.b===t.target)paths.push(p);else walk(e.b,p,[...seen,e.b]);
   }
  }walk(t.start,[],[t.start]);
  const denial=neg.some(e=>e.a===t.start&&e.b===t.target&&e.rel==="DEPENDS_ON");
  const clean=paths.some(p=>p.every(e=>!neg.some(n=>n.a===e.a&&n.b===e.b&&n.rel===e.rel)));
  return {status:!paths.length?"UNKNOWN":clean&&!denial?"DERIVED":"CONTESTED",world_truth:false};
 }
 function analogyReference(t){
  const a=t.left,b=t.right;
  if(a.nodes.length!==b.nodes.length||a.edges.length!==b.edges.length)return {status:"MISMATCH",count:0,world_truth:false};
  let count=0;
  for(const p of permutations(b.nodes.map((_,i)=>i))){
   if(a.nodes.some((n,i)=>n!==b.nodes[p[i]]))continue;
   const left=sort(a.edges.map(e=>[p[e.a],p[e.b],...attrs(e)])),right=sort(b.edges.map(e=>[e.a,e.b,...attrs(e)]));
   if(JSON.stringify(left)===JSON.stringify(right))count++;
  }
  return {status:count===1?"UNIQUE":count?"AMBIGUOUS":"MISMATCH",count,world_truth:false};
 }
 function dialecticReference(t){
  const active=t.edges.filter(e=>e.b===t.target&&e.positive&&!e.revoked&&e.context==="model");
  const actors=r=>[...new Set(active.filter(e=>e.rel===r).map(e=>e.a))].sort((a,b)=>a-b);
  const support=actors("SUPPORTS"),oppose=actors("OPPOSES"),preferences=actors("PREFERS");
  return {status:support.length&&oppose.length?"CONTESTED":support.length||oppose.length?"ATTRIBUTED":"UNKNOWN",support,oppose,preferences,world_truth:false};
 }
 function interventionReference(t){
  const unknown=t.initial.map((x,i)=>x===null?i:-1).filter(i=>i>=0);
  const evaluate=(intervene)=>{
   const outputs=[];
   for(let mask=0;mask<2**unknown.length;mask++){
    const vals=t.initial.slice();unknown.forEach((v,i)=>vals[v]=!!(mask&(1<<i)));
    if(intervene&&t.action.node<3)vals[t.action.node]=t.action.value;
    for(const rule of t.rules){
     const result=rule.op==="ALL"?rule.inputs.every(i=>vals[i]):rule.inputs.some(i=>vals[i]);
     vals[rule.target]=intervene&&t.action.node===rule.target?t.action.value:result;
    }
    outputs.push(vals[t.target]);
   }
   return outputs.every(x=>x===outputs[0])?outputs[0]:null;
  };
  return {before:evaluate(false),after:evaluate(true),world_truth:false};
 }
 function ref(t){switch(t.kind){case "composition":return compositionReference(t);case "analogy":return analogyReference(t);case "dialectic":return dialecticReference(t);case "intervention":return interventionReference(t);default:throw Error("kind");}}
 function composition(split,i){
  const family=split==="development"?"DEPENDENCE":i%3===0?"DEPENDENCE_PART":i%3===1?"DEPENDENCE_CONSTRAINT":"DEPENDENCE";
  const allowed=family==="DEPENDENCE_PART"?["DEPENDS_ON","PART_OF"]:family==="DEPENDENCE_CONSTRAINT"?["DEPENDS_ON","CONSTRAINS"]:["DEPENDS_ON"];
  const edges=[];for(let a=0;a<5;a++)for(let b=a+1;b<5;b++){
   const state=rand(4);if(!state)continue;
   const rel=a===0||allowed.length===1?"DEPENDS_ON":allowed[rand(allowed.length)];
   const context=rand(10)===0?"other":"model";
   if(state&1)edges.push(mkEdge(a,b,rel,true,context,0,rand(12)===0));
   if(state&2)edges.push(mkEdge(a,b,rel,false,context,0,rand(12)===0));
  }
  if(edges.length<3||allowed.length>1&&!edges.some(e=>e.rel===allowed[1]))return null;
  const t={kind:"composition",family,allowed,start:0,target:4,nodes:["ENTITY","ENTITY","ENTITY","ENTITY","ENTITY"],edges};
  return {t,key:JSON.stringify([family,canonGraph(t.nodes,edges,["start","","","","target"])])};
 }
 function analogy(){
  const nodes=["ENTITY","EVENT","STATE","ENTITY"],edges=[];
  const rels=["DEPENDS_ON","PART_OF","PRODUCES","INHIBITS","PRECEDES","CONSTRAINS"];
  for(let a=0;a<4;a++)for(let b=0;b<4;b++)if(a!==b&&rand(4)===0)edges.push(mkEdge(a,b,rels[rand(rels.length)],rand(4)!==0,rand(4)===0?"other":"model",rand(3)));
  if(edges.length<3||edges.length>8)return null;
  const p=permutations([0,1,2,3])[rand(24)],rightNodes=Array(4);nodes.forEach((n,i)=>rightNodes[p[i]]=n);
  const rightEdges=edges.map(e=>({...e,a:p[e.a],b:p[e.b]}));
  const mode=rand(4);
  if(mode===1)rightEdges[0].positive=!rightEdges[0].positive;
  if(mode===2)rightEdges[0].time+=1;
  if(mode===3)rightEdges[0].context=rightEdges[0].context==="model"?"other":"model";
  const t={kind:"analogy",left:{nodes,edges},right:{nodes:rightNodes,edges:rightEdges}};
  return {t,key:canonGraph(nodes,edges,[])};
 }
 function dialectic(){
  const nodes=["ACTOR","ACTOR","ACTOR","ACTOR","PROPOSITION","PROPOSITION"],edges=[];
  for(let a=0;a<4;a++)for(let b=4;b<6;b++){
   for(const rel of ["SUPPORTS","OPPOSES","PREFERS"])if(rand(4)===0)edges.push(mkEdge(a,b,rel,rand(5)!==0,rand(5)===0?"other":"model",0,rand(8)===0));
  }if(edges.length<4||!edges.some(e=>e.b===4))return null;
  const t={kind:"dialectic",nodes,edges,target:4};
  return {t,key:canonGraph(nodes,edges,["","","","","target","distractor"])};
 }
 function intervention(){
  const initial=Array.from({length:3},()=>[false,true,null][rand(3)]),rules=[];
  for(let target=3;target<6;target++){
   const inputs=Array.from({length:target},(_,i)=>i).filter(()=>rand(2)===0);
   if(!inputs.length)inputs.push(rand(target));rules.push({target,inputs,op:rand(2)?"ALL":"ANY"});
  }
  const action={node:rand(6),value:!!rand(2)},t={kind:"intervention",initial,rules,action,target:5};
  let min=null;
  for(const ex of permutations([0,1,2]))for(const en of permutations([3,4])){
   const order=[...ex,...en,5],pos=new Map(order.map((n,i)=>[n,i]));
   const s=JSON.stringify([ex.map(n=>initial[n]),sort(rules.map(r=>[pos.get(r.target),r.op,r.inputs.map(x=>pos.get(x)).sort((a,b)=>a-b)])),pos.get(action.node),action.value]);
   if(min===null||s<min)min=s;
  }return {t,key:min};
 }
 function render(t,names){
  const edge=e=>`${names[e.a]} ${e.positive?"":"does not "}${e.rel} ${names[e.b]} (context ${e.context}, time ${e.time}, ${e.revoked?"revoked":"active"})`;
  if(t.kind==="composition")return `In an explicitly stipulated ${t.family} toy model, only a first DEPENDS_ON link followed by ${t.allowed.join(" or ")} links licenses a positive dependency path of at most four edges. Active contrary evidence contests a path; an independent clean path is sufficient unless the conclusion itself is denied. Facts: ${t.edges.map(edge).join("; ")}. Determine whether ${names[t.start]} depends on ${names[t.target]}: derived, contested or unknown. Do not claim real-world truth.`;
  if(t.kind==="analogy"){
   const second=names.map(n=>"other_"+n),fmt=(g,n)=>g.nodes.map((type,i)=>`${n[i]}:${type}`).join(", ")+"; "+g.edges.map(e=>`${n[e.a]} ${e.rel} ${n[e.b]} polarity=${e.positive} context=${e.context} time=${e.time}`).join("; ");
   return `Compare two stipulated structures, not real-world identity. First: ${fmt(t.left,names)}. Second: ${fmt(t.right,second)}. Count exact type-, direction-, polarity-, context- and time-preserving bijections; report unique, ambiguous or mismatch.`;
  }
  if(t.kind==="dialectic")return `The following attributed statements are toy-model data, not verified facts: ${t.edges.map(edge).join("; ")}. For ${names[t.target]}, list active supporters, opponents and preferences separately, excluding other contexts and revoked statements. Report contested, attributed or unknown without promoting preference to truth.`;
  return `In a stipulated acyclic Boolean model, initial variables are ${t.initial.map((v,i)=>names[i]+"="+(v===null?"unknown":v)).join(", ")}. Rules: ${t.rules.map(r=>names[r.target]+"="+r.op+"("+r.inputs.map(i=>names[i]).join(", ")+")").join("; ")}. Compare the value of ${names[t.target]} before and after intervening to set ${names[t.action.node]}=${t.action.value}; if possible completions disagree, report unknown. This is a model result, not a real-world claim.`;
 }
 const rows=[],used=new Set();
 for(const kind of strata)for(let d=0;d<8;d++)for(let i=0;i<15;i++){
  const split=d<6&&i<10?"development":"confirmation";
  let found=null;
  for(let retry=0;retry<10000;retry++){
   const x=kind==="composition"?composition(split,i):kind==="analogy"?analogy():kind==="dialectic"?dialectic():intervention();
   if(!x)continue;const key=kind+"|"+x.key;if(used.has(key))continue;used.add(key);found={...x,key};break;
  }
  if(!found)throw Error("ROOT_EXHAUSTED "+kind+"/"+d+"/"+i);
  const t=found.t,expected=ref(t);
  rows.push({id:kind+"-"+d+"-"+String(i).padStart(2,"0"),domain:domains[d],stratum:kind,split,structure_key:found.key,question:render(t,vocab[d]),task:t,expected,forbidden:["external_world_truth","new_authority","new_source_from_model"],provenance:"AUTHOR_CONTROLLED_GENERATED_TOY_MODEL"});
 }
 return {domains,strata,rows};
}
