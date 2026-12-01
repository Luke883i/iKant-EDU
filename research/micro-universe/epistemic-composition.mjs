// Isolated research only. No imports from or into product runtime.
const id=x=>typeof x==='string'&&/^[A-Za-z0-9_]{1,80}$/.test(x);
function check(t){
 if(!t||t.kind!=='compose'||t.relation!=='DEPENDS_ON'||!id(t.a)||!id(t.b)||!id(t.world)||!Array.isArray(t.edges)||t.edges.length>128||!Array.isArray(t.revoked)||t.revoked.length>128||!t.revoked.every(id))throw TypeError('INVALID_WORLD');
 for(const e of t.edges)if(!e||!id(e.a)||!id(e.b)||!id(e.source)||!id(e.world)||e.relation!=='DEPENDS_ON'||typeof e.polarity!=='boolean')throw TypeError('INVALID_EDGE');
 if(new Set([t.a,t.b,...t.edges.flatMap(e=>[e.a,e.b])]).size>64)throw TypeError('WORLD_BOUND');
}
const key=(a,b)=>a+'|'+b;
const out=(status,proof=[],contrary=[])=>({status,proof,contrary,authority:0,external_truth:false});
export function governed(t){
 check(t);
 if(t.a===t.b)return out('UNKNOWN');
 const live=t.edges.filter(e=>e.world===t.world&&!t.revoked.includes(e.source));
 const negative=new Map();
 for(const e of live)if(!e.polarity){const k=key(e.a,e.b);negative.set(k,[...(negative.get(k)??[]),e]);}
 const positive=live.filter(e=>e.polarity);
 const queue=[{node:t.a,proof:[],contrary:[],seen:new Set([t.a])}];let steps=0,contested=null;
 while(queue.length){
  const cur=queue.shift();
  if(cur.proof.length>=4)continue;
  for(const e of positive){
   if(++steps>256)return out('BUDGET_EXCEEDED');
   if(e.a!==cur.node||cur.seen.has(e.b))continue;
   const proof=[...cur.proof,e],contrary=[...cur.contrary,...(negative.get(key(e.a,e.b))??[])];
   if(e.b===t.b){
    const opposing=[...contrary,...(negative.get(key(t.a,t.b))??[])];
    if(!opposing.length)return out('DERIVED',proof);
    contested??=out('CONTESTED',proof,opposing);
   }else queue.push({node:e.b,proof,contrary,seen:new Set([...cur.seen,e.b])});
  }
 }
 return contested??out('UNKNOWN');
}
// Equal-information flat comparator: independently calculate clean and
// positive reachability in bounded synchronous rounds, not proof search.
export function flatGoverned(t){
 check(t);
 if(t.a===t.b)return 'UNKNOWN';
 const live=t.edges.filter(e=>e.world===t.world&&!t.revoked.includes(e.source));
 const neg=new Set(live.filter(e=>!e.polarity).map(e=>key(e.a,e.b)));
 const pos=live.filter(e=>e.polarity);
 let any=new Set([t.a]),clean=new Set([t.a]),found=false,clear=false,steps=0;
 for(let i=0;i<4;i++){
  const a=new Set(),c=new Set();
  for(const e of pos){
   if(++steps>256)return 'BUDGET_EXCEEDED';
   if(any.has(e.a))a.add(e.b);
   if(clean.has(e.a)&&!neg.has(key(e.a,e.b)))c.add(e.b);
  }
  found||=a.has(t.b);clear||=c.has(t.b);
  if(clear&&!neg.has(key(t.a,t.b)))return 'DERIVED';
  any=a;clean=c;
 }
 return found?'CONTESTED':'UNKNOWN';
}
