// Frozen reference functions copied byte-for-byte from corpus-reference.mjs
// blob 7be819c7cd7f4ca85d779da5560469498fd87196, independent of candidates.
const permutations=xs=>xs.length?xs.flatMap((x,i)=>permutations(xs.filter((_,j)=>i!==j)).map(p=>[x,...p])):[[]];
const sort=xs=>xs.map(x=>JSON.stringify(x)).sort();
const attrs=e=>[e.rel,e.positive,e.context??"model",e.time??0,e.revoked??false];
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

export {ref as evaluateReference};
