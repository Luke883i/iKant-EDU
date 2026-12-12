// Research-only pure composition and partial transfer. No product import.
const key=(a,b,r)=>JSON.stringify([a,b,r]);
const signature=e=>key(e.a,e.b,e.relation);
const types=new Set(['ENTITY','EVENT','STATE','VALUE','ACTOR','PROPOSITION']);
const relations=new Set(['DEPENDS_ON','PART_OF','CONSTRAINS']);
const id=x=>typeof x==='string'&&/^[a-zA-Z0-9_-]{1,80}$/.test(x);
function check(t){
 if(!t||!Array.isArray(t.types)||t.types.length!==5||!t.types.every(x=>types.has(x))||!Array.isArray(t.edges)||t.edges.length>128||!Array.isArray(t.allowed)||!t.allowed.includes('DEPENDS_ON')||!t.allowed.every(x=>relations.has(x))||!Array.isArray(t.revoked)||t.revoked.length>128||!t.revoked.every(id))throw TypeError('INVALID_MODEL');
 const sources=new Set();
 for(const e of t.edges){
  if(!Number.isInteger(e.a)||!Number.isInteger(e.b)||e.a<0||e.a>=5||e.b<0||e.b>=5||!relations.has(e.relation)||typeof e.positive!=='boolean'||!id(e.context)||!id(e.source)||sources.has(e.source))throw TypeError('INVALID_EDGE');
  sources.add(e.source);
 }
 const p=t.pattern;
 if(!p||!Array.isArray(p.types)||p.types.length!==3||!p.types.every(x=>types.has(x))||!Array.isArray(p.edges)||p.edges.length!==2||p.edges.some(e=>!Number.isInteger(e.a)||!Number.isInteger(e.b)||e.a<0||e.a>=3||e.b<0||e.b>=3||!relations.has(e.relation)))throw TypeError('INVALID_PATTERN');
}
const order=xs=>xs.slice().sort((a,b)=>a.localeCompare(b));
const answer=(status,mappings)=>({status,mappings:order(mappings),transfer:mappings.length===1?'UNIQUE':mappings.length?'AMBIGUOUS':'UNKNOWN',external_truth:false,authority:0});
function active(t){return t.edges.filter(e=>e.context==='model'&&!t.revoked.includes(e.source));}
// Compile immutable potential path witnesses and partial mappings. Source
// withdrawal changes only the active evidence view; no state or history writes.
export function compileModel(t){
 check(t);
 const model=JSON.parse(JSON.stringify(t)), pos=model.edges.filter(e=>e.context==='model'&&e.positive);
 const adjacency=new Map(),index=new Map();
 for(const e of pos){adjacency.set(e.a,[...(adjacency.get(e.a)??[]),e]);index.set(signature(e),[...(index.get(signature(e))??[]),e]);}
 const paths=[];
 let operations=0;
 function walk(node,trail,seen){
  if(trail.length===4)return;
  for(const e of adjacency.get(node)??[]){
   if(++operations>4096)throw RangeError('BUDGET_EXCEEDED');
   if(seen.has(e.b)||(!trail.length?e.relation!=='DEPENDS_ON':!model.allowed.includes(e.relation)))continue;
   const path=[...trail,e];if(e.b===4)paths.push(path);else walk(e.b,path,new Set([...seen,e.b]));
  }
 }
 walk(0,[],new Set([0]));
 const mappings=[];
 const candidates=model.pattern.types.map(type=>model.types.flatMap((x,i)=>x===type?[i]:[]));
 for(const a of candidates[0])for(const b of candidates[1])for(const c of candidates[2]){
  if(++operations>4096)throw RangeError('BUDGET_EXCEEDED');
  const m=[a,b,c];if(new Set(m).size!==3)continue;
  const witnesses=model.pattern.edges.map(e=>index.get(key(m[e.a],m[e.b],e.relation))??[]);
  if(witnesses.every(x=>x.length))mappings.push({m,witnesses});
 }
 return Object.freeze({evaluate(revoked){
  if(!Array.isArray(revoked)||revoked.length>128||!revoked.every(id))throw TypeError('INVALID_REVOCATION');
  const t={...model,revoked},live=active(t),available=new Set(live.map(e=>e.source));
  const negative=new Map();
  for(const e of live)if(!e.positive)negative.set(signature(e),[...(negative.get(signature(e))??[]),e]);
  const livePaths=paths.filter(p=>p.every(e=>available.has(e.source)));
  const clean=livePaths.filter(p=>p.every(e=>!negative.has(signature(e))));
  const denied=negative.get(key(0,4,'DEPENDS_ON'))??[];
  const status=!livePaths.length?'UNKNOWN':clean.length&&!denied.length?'DERIVED':'CONTESTED';
  const proof=status==='DERIVED'?clean[0]:status==='CONTESTED'?livePaths[0]:[];
  const contrary=status==='CONTESTED'?[...proof.flatMap(e=>negative.get(signature(e))??[]),...denied]:[];
  const matches=mappings.filter(x=>x.witnesses.every(es=>es.some(e=>available.has(e.source)&&!negative.has(signature(e)))));
  const transferProof=matches.map(x=>({mapping:x.m.join(','),sources:x.witnesses.map(es=>es.find(e=>available.has(e.source)&&!negative.has(signature(e))).source)}));
  return {answer:answer(status,matches.map(x=>x.m.join(','))),proof:proof.map(e=>e.source),contrary:[...new Set(contrary.map(e=>e.source))].sort(),transferProof};
 }});
}
// Competent flat comparator: same typed inputs, same proof obligations,
// recompute per revision, no reference import or labels.
export function flatModel(t){
 check(t);
 const es=active(t),pos=es.filter(e=>e.positive);
 const opposing=e=>es.filter(n=>!n.positive&&n.a===e.a&&n.b===e.b&&n.relation===e.relation);
 const denied=es.filter(e=>!e.positive&&e.a===0&&e.b===4&&e.relation==='DEPENDS_ON');
 let any=null,clear=null,steps=0;
 function search(a,p,seen){
  if(p.length===4)return;
  for(const e of pos){
   if(++steps>4096)throw RangeError('BUDGET_EXCEEDED');
   if(e.a!==a||seen.includes(e.b)||(!p.length?e.relation!=='DEPENDS_ON':!t.allowed.includes(e.relation)))continue;
   const q=[...p,e];if(e.b===4){any??=q;if(q.every(x=>!opposing(x).length))clear??=q;}else search(e.b,q,[...seen,e.b]);
  }
 }
 search(0,[],[0]);
 const status=!any?'UNKNOWN':clear&&!denied.length?'DERIVED':'CONTESTED';
 const proof=status==='DERIVED'?clear:status==='CONTESTED'?any:[];
 const contrary=status==='CONTESTED'?[...proof.flatMap(opposing),...denied]:[];
 const transferProof=[];
 for(let a=0;a<5;a++)for(let b=0;b<5;b++)for(let c=0;c<5;c++){
  const m=[a,b,c];if(new Set(m).size!==3||t.pattern.types.some((x,i)=>x!==t.types[m[i]]))continue;
  const found=t.pattern.edges.map(e=>pos.find(x=>x.a===m[e.a]&&x.b===m[e.b]&&x.relation===e.relation&&!opposing(x).length));
  if(found.every(Boolean))transferProof.push({mapping:m.join(','),sources:found.map(x=>x.source)});
 }
 return {answer:answer(status,transferProof.map(x=>x.mapping)),proof:proof.map(e=>e.source),contrary:[...new Set(contrary.map(e=>e.source))].sort(),transferProof};
}
