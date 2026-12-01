// Development-only exact typed isomorphism; not a natural-language or
// unrestricted analogical reasoner. Source identity is not structural evidence.
const types=new Set(['ENTITY','ACTOR','STATE','EVENT','PROPOSITION','VALUE']);
const relations=new Set(['HAS_STATE','PART_OF','PRECEDES','DEPENDS_ON','CAUSES_UNDER','INHIBITS','CONSUMES','PRODUCES','SUPPORTS','OPPOSES','PREFERS','CONSTRAINS']);
const id=x=>typeof x==='string'&&/^[A-Za-z0-9_]{1,80}$/.test(x);
function valid(g){
 if(!g||!Array.isArray(g.nodes)||!Array.isArray(g.edges)||g.nodes.length<1||g.nodes.length>4||g.edges.length>24)throw TypeError('INVALID_ABSTRACTION');
 const ids=new Set();
 for(const n of g.nodes){if(!n||!id(n.id)||!types.has(n.type)||ids.has(n.id))throw TypeError('INVALID_NODE');ids.add(n.id);}
 for(const e of g.edges)if(!e||!ids.has(e.a)||!ids.has(e.b)||!relations.has(e.relation)||!id(e.source)||!id(e.context)||!Number.isSafeInteger(e.from)||!Number.isSafeInteger(e.to)||e.from>e.to||typeof e.polarity!=='boolean')throw TypeError('INVALID_RELATION');
}
const attributes=e=>[e.relation,e.context,e.from,e.to,e.polarity];
const sortJSON=xs=>xs.map(x=>JSON.stringify(x)).sort();
const signature=(g,n)=>JSON.stringify([n.type,sortJSON(g.edges.filter(e=>e.a===n.id).map(attributes)),sortJSON(g.edges.filter(e=>e.b===n.id).map(attributes))]);
function permutations(xs){
 if(!xs.length)return [[]];
 return xs.flatMap((x,i)=>permutations(xs.filter((_,j)=>i!==j)).map(p=>[x,...p]));
}
const encoding=(g,slots)=>JSON.stringify([sortJSON(g.nodes.map(n=>[slots.get(n.id),n.type])),sortJSON(g.edges.map(e=>[slots.get(e.a),slots.get(e.b),...attributes(e)]))]);
export function abstractGraph(g){
 valid(g);
 const groups=new Map();
 for(const n of g.nodes){const s=signature(g,n);groups.set(s,[...(groups.get(s)??[]),n.id]);}
 let orders=[[]];
 for(const s of [...groups.keys()].sort())orders=orders.flatMap(a=>permutations(groups.get(s)).map(b=>[...a,...b]));
 let chosen=null;
 for(const ids of orders){
  const slots=new Map(ids.map((x,i)=>[x,i])),canonical=encoding(g,slots);
  if(!chosen||canonical<chosen.canonical)chosen={canonical,ids,slots};
 }
 return {canonical:chosen.canonical,instance:{ids:chosen.ids,nodes:g.nodes.map(n=>({slot:chosen.slots.get(n.id),type:n.type})),edges:g.edges.map(e=>({...e,a:chosen.slots.get(e.a),b:chosen.slots.get(e.b)}))},authority:0,external_truth:false};
}
export function instantiateGraph(a){
 const x=a.instance;
 const g={nodes:x.nodes.map(n=>({id:x.ids[n.slot],type:n.type})),edges:x.edges.map(e=>({...e,a:x.ids[e.a],b:x.ids[e.b]}))};
 valid(g);
 if(abstractGraph(g).canonical!==a.canonical)throw TypeError('ABSTRACTION_DRIFT');
 return g;
}
export function transferGraph(left,right){
 valid(left);valid(right);
 const a=abstractGraph(left),b=abstractGraph(right);
 const fail={status:'MISMATCH',count:0,mapping:null,authority:0,external_truth:false};
 if(a.canonical!==b.canonical)return fail;
 const leftNodes=left.nodes.slice().sort((x,y)=>x.id.localeCompare(y.id));
 const matches=[];
 const targetEncoding=encoding(right,new Map(right.nodes.map(n=>[n.id,n.id])));
 function search(i,map,used){
  if(i===leftNodes.length){
   if(encoding(left,map)===targetEncoding)matches.push(Object.fromEntries(map));
   return;
  }
  const n=leftNodes[i];
  for(const r of right.nodes){
   if(used.has(r.id)||signature(left,n)!==signature(right,r))continue;
   search(i+1,new Map([...map,[n.id,r.id]]),new Set([...used,r.id]));
  }
 }
 search(0,new Map(),new Set());
 return {status:matches.length===1?'UNIQUE':matches.length?'AMBIGUOUS':'MISMATCH',count:matches.length,mapping:matches.length===1?matches[0]:null,authority:0,external_truth:false};
}
// Flat brute-force comparator: same input, complete permutations, explicit
// multiset removal. It does not use canonical encodings or pruning.
export function flatTransfer(l,r){
 valid(l);valid(r);
 let count=0;
 if(l.nodes.length!==r.nodes.length||l.edges.length!==r.edges.length)return {status:'MISMATCH',count};
 for(const ps of permutations(r.nodes)){
  if(l.nodes.some((n,i)=>n.type!==ps[i].type))continue;
  const m=Object.fromEntries(l.nodes.map((n,i)=>[n.id,ps[i].id])),available=r.edges.slice();
  let ok=true;
  for(const e of l.edges){
   const i=available.findIndex(x=>x.a===m[e.a]&&x.b===m[e.b]&&x.relation===e.relation&&x.context===e.context&&x.from===e.from&&x.to===e.to&&x.polarity===e.polarity);
   if(i<0){ok=false;break;}available.splice(i,1);
  }
  if(ok&&!available.length)count++;
 }
 return {status:count===1?'UNIQUE':count?'AMBIGUOUS':'MISMATCH',count};
}
