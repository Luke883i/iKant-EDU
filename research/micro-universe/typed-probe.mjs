// Isolated typed developmental probe. Not imported by src, not a natural-language parser.
const REL=new Set(['HAS_STATE','PART_OF','PRECEDES','DEPENDS_ON','CAUSES_UNDER','INHIBITS','CONSUMES','PRODUCES','SUPPORTS','OPPOSES','PREFERS','CONSTRAINS']);
const ID=/^[A-Za-z0-9_]{1,80}$/;
const validId=x=>typeof x==='string'&&ID.test(x);
const unknown=()=>({status:'UNKNOWN',value:null});
const result=(status,value,proof=[])=>({status,value,proof,authority:0,external_truth:false});
function requireShape(ok){if(!ok)throw new TypeError('INVALID_TYPED_PROBE');}
function edges(xs){
 requireShape(Array.isArray(xs)&&xs.length<=128);
 for(const e of xs)requireShape(e&&Object.keys(e).sort().join(',')==='a,b,polarity,relation,source,world'&&validId(e.a)&&validId(e.b)&&validId(e.source)&&validId(e.world)&&REL.has(e.relation)&&typeof e.polarity==='boolean');
 requireShape(new Set(xs.flatMap(e=>[e.a,e.b])).size<=64);
 return xs;
}
function active(es,world,revoked=[]){
 requireShape(validId(world)&&Array.isArray(revoked)&&revoked.length<=128&&revoked.every(validId));
 return edges(es).filter(e=>e.world===world&&e.polarity===true&&!revoked.includes(e.source));
}
function pathProbe(t){
 requireShape(validId(t.a)&&validId(t.b)&&t.relation==='DEPENDS_ON');
 // Only the explicit toy-model dependency relation is composable here.
 const es=active(t.edges,t.world,t.revoked).filter(e=>e.relation===t.relation);
 const q=[{node:t.a,chain:[],seen:new Set([t.a])}];let steps=0;
 while(q.length){
  const cur=q.shift();
  if(cur.chain.length>=4)continue;
  for(const e of es){
   if(++steps>256)return result('BUDGET_EXCEEDED',null);
   if(e.a!==cur.node||cur.seen.has(e.b))continue;
   const chain=[...cur.chain,e];
   if(e.b===t.b)return result('DERIVED',true,chain);
   q.push({node:e.b,chain,seen:new Set([...cur.seen,e.b])});
  }
 }
 return result('UNKNOWN',null);
}
function analogyProbe(t){
 const l=edges(t.left),r=edges(t.right);
 requireShape(validId(t.world)&&t.mapping&&typeof t.mapping==='object'&&!Array.isArray(t.mapping));
 const keys=Object.keys(t.mapping),values=Object.values(t.mapping);
 requireShape(keys.length<=64&&keys.every(validId)&&values.every(validId));
 if(new Set(values).size!==values.length)return result('MISMATCH',false);
 if(!l.length)return result('UNKNOWN',null);
 const proof=[];let steps=0;
 for(const e of l){
  if(e.world!==t.world||!Object.hasOwn(t.mapping,e.a)||!Object.hasOwn(t.mapping,e.b))return result('MISMATCH',false);
  let found=null;
  for(const x of r){
   if(++steps>256)return result('BUDGET_EXCEEDED',null);
   if(x.a===t.mapping[e.a]&&x.b===t.mapping[e.b]&&x.relation===e.relation&&x.polarity===e.polarity&&x.world===t.world){found=x;break;}
  }
  if(!found)return result('MISMATCH',false);
  proof.push({left:e,right:found});
 }
 return result('DERIVED',true,proof);
}
function dialecticProbe(t){
 requireShape(validId(t.claim));
 const es=active(t.edges,t.world,t.revoked).filter(e=>e.b===t.claim&&['SUPPORTS','OPPOSES'].includes(e.relation));
 const support=[...new Set(es.filter(e=>e.relation==='SUPPORTS').map(e=>e.a))].sort();
 const oppose=[...new Set(es.filter(e=>e.relation==='OPPOSES').map(e=>e.a))].sort();
 return result(support.length&&oppose.length?'CONTESTED':support.length||oppose.length?'ATTRIBUTED':'UNKNOWN',{support,oppose},es);
}
function interventionProbe(t){
 const {initial,rules,action,target}=t;
 requireShape(validId(t.world)&&validId(target)&&initial&&action&&typeof initial==='object'&&typeof action==='object'&&!Array.isArray(initial)&&!Array.isArray(action)&&Array.isArray(rules)&&rules.length<=128);
 requireShape([...Object.entries(initial),...Object.entries(action)].every(([k,v])=>validId(k)&&typeof v==='boolean'));
 const by=new Map();
 for(const r of rules){
  requireShape(r&&validId(r.target)&&['ALL','ANY'].includes(r.mode)&&Array.isArray(r.inputs)&&r.inputs.length>0&&r.inputs.length<=64&&r.inputs.every(validId)&&!by.has(r.target));
  requireShape(!Object.hasOwn(initial,r.target));by.set(r.target,r);
 }
 requireShape(new Set([target,...Object.keys(initial),...Object.keys(action),...rules.flatMap(r=>[r.target,...r.inputs])]).size<=64);
 const proof=[];let steps=0,exhausted=false;
 function value(k,seen=new Set(),depth=0){
  if(++steps>256||depth>4){exhausted=true;return null;}
  if(Object.hasOwn(action,k))return action[k];
  if(Object.hasOwn(initial,k))return initial[k];
  if(seen.has(k)||!by.has(k))return null;
  const r=by.get(k),vs=r.inputs.map(x=>value(x,new Set([...seen,k]),depth+1));
  const v=r.mode==='ALL'?(vs.includes(false)?false:vs.includes(null)?null:true):(vs.includes(true)?true:vs.includes(null)?null:false);
  proof.push({rule:r,value:v});return v;
 }
 const v=value(target);
 if(exhausted)return result('BUDGET_EXCEEDED',null);
 return v===null?result('UNKNOWN',null,proof):result('MODEL_RESULT',v,proof);
}
export function probe(t){
 requireShape(t&&typeof t==='object'&&!Array.isArray(t));
 switch(t.kind){
 case 'compose':return pathProbe(t);
 case 'analogy':return analogyProbe(t);
 case 'dialectic':return dialecticProbe(t);
 case 'intervention':return interventionProbe(t);
 default:throw new TypeError('UNKNOWN_TYPED_TASK');
 }
}
