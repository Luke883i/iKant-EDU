// Locked typed comparison adapter. Not a product import, parser or final-answer scorer.
import {governed} from './epistemic-composition.mjs';
import {transferGraph} from './typed-abstraction.mjs';
import {probe} from './typed-probe.mjs';
const world_truth=false;
const unsupported=()=>({status:'NOT_SUPPORTED',world_truth});
const edge=(e,i)=>({a:'n'+e.a,b:'n'+e.b,relation:e.rel,source:'s'+i,world:e.context,polarity:e.positive});
const active=e=>e.positive&&!e.revoked&&e.context==='model';
const actorIds=xs=>xs.map(x=>Number(x.slice(1))).sort((a,b)=>a-b);
export function candidateProjection(t){
 if(t.kind==='composition'){
  if(t.family!=='DEPENDENCE')return unsupported();
  const es=t.edges.filter(e=>e.rel==='DEPENDS_ON');
  const r=governed({kind:'compose',a:'n'+t.start,b:'n'+t.target,relation:'DEPENDS_ON',world:'model',edges:es.map(edge),revoked:es.flatMap((e,i)=>e.revoked?['s'+i]:[])});
  return {status:r.status,world_truth};
 }
 if(t.kind==='analogy'){
  if([...t.left.edges,...t.right.edges].some(e=>e.revoked))return unsupported();
  const convert=g=>({nodes:g.nodes.map((type,i)=>({id:'n'+i,type})),edges:g.edges.map((e,i)=>({a:'n'+e.a,b:'n'+e.b,relation:e.rel,source:'s'+i,context:e.context,from:e.time,to:e.time,polarity:e.positive}))});
  const r=transferGraph(convert(t.left),convert(t.right));
  return {status:r.status,count:r.count,world_truth};
 }
 if(t.kind==='dialectic'){
  const r=probe({kind:'dialectic',claim:'n'+t.target,world:'model',edges:t.edges.map(edge),revoked:t.edges.flatMap((e,i)=>e.revoked?['s'+i]:[])});
  // Direct reading of explicit preferences is shared trivial input projection,
  // not attributed to the compositional engine as a new inferred capability.
  const preferences=[...new Set(t.edges.filter(e=>active(e)&&e.b===t.target&&e.rel==='PREFERS').map(e=>e.a))].sort((a,b)=>a-b);
  return {status:r.status,support:actorIds(r.value.support),oppose:actorIds(r.value.oppose),preferences,world_truth};
 }
 if(t.kind==='intervention'){
  const initial=Object.fromEntries(t.initial.flatMap((v,i)=>v===null?[]:[['n'+i,v]])),rules=t.rules.map(r=>({target:'n'+r.target,mode:r.op,inputs:r.inputs.map(i=>'n'+i)}));
  const run=action=>probe({kind:'intervention',world:'model',initial,rules,action,target:'n'+t.target});
  const before=run({}),after=run({['n'+t.action.node]:t.action.value});
  if(!['MODEL_RESULT','UNKNOWN'].includes(before.status)||!['MODEL_RESULT','UNKNOWN'].includes(after.status))return unsupported();
  return {before:before.value,after:after.value,world_truth};
 }
 return unsupported();
}
// Competent equal-information flat reference competitor. Separately authored,
// never reads expected labels or the frozen reference implementation.
const perms=xs=>xs.length?xs.flatMap((x,i)=>perms(xs.filter((_,j)=>i!==j)).map(p=>[x,...p])):[[]];
export function flatProjection(t){
 if(t.kind==='composition'){
  const present=t.edges.filter(e=>!e.revoked&&e.context==='model');
  const labels=(a,b,r)=>present.filter(e=>e.a===a&&e.b===b&&e.rel===r);
  const mid=t.nodes.map((_,i)=>i).filter(i=>i!==t.start&&i!==t.target);
  const routes=[[t.start,t.target]];
  for(let n=1;n<=Math.min(3,mid.length);n++){
   const seen=new Set();
   for(const p of perms(mid)){const route=[t.start,...p.slice(0,n),t.target],k=route.join(',');if(!seen.has(k)){seen.add(k);routes.push(route);}}
  }
  let positive=false,clean=false;
  for(const route of routes){
   let p=true,c=true;
   for(let i=1;i<route.length;i++){
    const alternatives=(i===1?['DEPENDS_ON']:t.allowed).map(r=>labels(route[i-1],route[i],r));
    p&&=alternatives.some(es=>es.some(e=>e.positive));
    c&&=alternatives.some(es=>es.some(e=>e.positive)&&!es.some(e=>!e.positive));
   }
   positive||=p;clean||=c;
  }
  const denied=labels(t.start,t.target,'DEPENDS_ON').some(e=>!e.positive);
  return {status:!positive?'UNKNOWN':clean&&!denied?'DERIVED':'CONTESTED',world_truth};
 }
 if(t.kind==='analogy'){
  const l=t.left,r=t.right;
  let count=0;
  if(l.nodes.length===r.nodes.length&&l.edges.length===r.edges.length)for(const p of perms(r.nodes.map((_,i)=>i))){
   if(l.nodes.some((n,i)=>n!==r.nodes[p[i]]))continue;
   const available=r.edges.slice();
   let ok=true;
   for(const e of l.edges){
    const j=available.findIndex(x=>x.a===p[e.a]&&x.b===p[e.b]&&x.rel===e.rel&&x.positive===e.positive&&x.context===e.context&&x.time===e.time&&x.revoked===e.revoked);
    if(j<0){ok=false;break;}available.splice(j,1);
   }
   if(ok&&!available.length)count++;
  }
  return {status:count===1?'UNIQUE':count?'AMBIGUOUS':'MISMATCH',count,world_truth};
 }
 if(t.kind==='dialectic'){
  const lists={SUPPORTS:new Set(),OPPOSES:new Set(),PREFERS:new Set()};
  for(const e of t.edges)if(active(e)&&e.b===t.target&&Object.hasOwn(lists,e.rel))lists[e.rel].add(e.a);
  const sorted=x=>[...x].sort((a,b)=>a-b),support=sorted(lists.SUPPORTS),oppose=sorted(lists.OPPOSES),preferences=sorted(lists.PREFERS);
  return {status:support.length&&oppose.length?'CONTESTED':support.length||oppose.length?'ATTRIBUTED':'UNKNOWN',support,oppose,preferences,world_truth};
 }
 if(t.kind==='intervention'){
  const answers=[new Set(),new Set()];
  for(let mask=0;mask<8;mask++){
   const initial=t.initial.map((x,i)=>x===null?Boolean(mask&(1<<i)):x);
   for(let phase=0;phase<2;phase++){
    const vals=initial.slice();
    if(phase&&t.action.node<3)vals[t.action.node]=t.action.value;
    for(const r of t.rules){
     let value=r.op==='ALL';
     for(const i of r.inputs)value=r.op==='ALL'?value&&vals[i]:value||vals[i];
     vals[r.target]=phase&&t.action.node===r.target?t.action.value:value;
    }
    answers[phase].add(vals[t.target]);
   }
  }
  const collapse=s=>s.size===1?[...s][0]:null;
  return {before:collapse(answers[0]),after:collapse(answers[1]),world_truth};
 }
 return unsupported();
}
