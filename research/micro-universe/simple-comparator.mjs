// Separately implemented simple equal-information typed comparator.
// Defined only for the frozen bounded well-formed development probes.
export function simple(t){
 if(t.kind==='compose'){
  const arcs=t.edges.filter(x=>x.world===t.world&&x.polarity&&!t.revoked.includes(x.source)&&x.relation===t.relation);
  let reached=new Set([t.a]);
  for(let i=0;i<4;i++){
   const next=new Set(arcs.filter(x=>reached.has(x.a)).map(x=>x.b));
   if(next.has(t.b)&&t.a!==t.b)return {status:'DERIVED',value:true};
   reached=next;
  }
  return {status:'UNKNOWN',value:null};
 }
 if(t.kind==='analogy'){
  const signature=e=>JSON.stringify([e.a,e.relation,e.b,e.polarity,e.world]);
  const keys=Object.keys(t.mapping),injective=new Set(Object.values(t.mapping)).size===keys.length;
  const right=new Set(t.right.map(signature));
  const ok=injective&&t.left.length>0&&t.left.every(e=>e.world===t.world&&Object.hasOwn(t.mapping,e.a)&&Object.hasOwn(t.mapping,e.b)&&right.has(signature({...e,a:t.mapping[e.a],b:t.mapping[e.b]})));
  return {status:ok?'DERIVED':'MISMATCH',value:ok};
 }
 if(t.kind==='dialectic'){
  const collect=rel=>[...new Set(t.edges.filter(e=>e.relation===rel&&e.world===t.world&&e.b===t.claim&&e.polarity&&!t.revoked.includes(e.source)).map(e=>e.a))].sort();
  const support=collect('SUPPORTS'),oppose=collect('OPPOSES');
  return {status:support.length&&oppose.length?'CONTESTED':support.length||oppose.length?'ATTRIBUTED':'UNKNOWN',value:{support,oppose}};
 }
 if(t.kind==='intervention'){
  // Synchronous rounds on explicitly supplied finite rules, not recursive evaluation.
  let values=new Map(Object.entries({...t.initial,...t.action}));
  for(let i=0;i<4;i++){
   const next=new Map(values);
   for(const r of t.rules){
    if(Object.hasOwn(t.action,r.target))continue;
    const known=r.inputs.filter(k=>values.has(k)).map(k=>values.get(k));
    if(r.mode==='ALL'&&known.includes(false))next.set(r.target,false);
    else if(r.mode==='ANY'&&known.includes(true))next.set(r.target,true);
    else if(known.length===r.inputs.length)next.set(r.target,r.mode==='ALL');
   }
   values=next;
  }
  return values.has(t.target)?{status:'MODEL_RESULT',value:values.get(t.target)}:{status:'UNKNOWN',value:null};
 }
 throw new TypeError('unsupported probe');
}
