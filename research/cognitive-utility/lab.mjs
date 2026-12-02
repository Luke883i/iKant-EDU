// Research only. No product import, execution permission, writer, or release decision.
export const D='DERIVED', C='CONTESTED', U='UNKNOWN', N='NOT_QUALIFIABLE';
export const clip=x=>Math.max(-2,Math.min(2,x));
export function rng(seed){let s=seed>>>0;return n=>{s^=s<<13;s^=s>>>17;s^=s<<5;return (s>>>0)%n;};}
// e = [from,to,relation,positive,family,scope,live,attributed,remembered,revoked].
export const eligible=e=>e[5]===0&&e[6]===1&&e[7]===1&&e[8]===1&&e[9]===0;
const key=e=>`${e[0]}/${e[1]}/${e[2]}`;
export function graphProof(edges,n,license=0){
 const active=edges.filter(eligible),denied=new Set(active.filter(e=>!e[3]).map(key));
 const paths=clean=>{if(clean&&denied.has(`0/${n-1}/0`))return null;
  const q=[[0,[]]],seen=new Set([0]);for(let i=0;i<q.length;i++){const [at,path]=q[i];for(const e of active){if(e[0]!==at||!e[3]||seen.has(e[1])||(!path.length?e[2]!==0:(e[2]!==0&&e[2]!==license))||(clean&&denied.has(key(e))))continue;const p=[...path,e];if(e[1]===n-1)return p;seen.add(e[1]);q.push([e[1],p]);}}return null;};
 const clean=paths(true);if(clean)return {status:D,path:clean};const any=paths(false);return {status:any?C:U,path:any??[]};
}
// Independent oracle: Boolean closure over a two-layer state space; no path search,
// no call to graphProof or eligible; direct denial is separate from route denial.
export function closureOracle(edges,n,license=0){
 const live=edges.filter(([a,b,r,p,f,scope,fresh,attr,mem,rev])=>!scope&&fresh&&attr&&mem&&!rev);
 function reachable(allowOpposed){const m=Array.from({length:n+1},()=>new Uint8Array(n+1));
  for(const [a,b,r,p] of live){if(!p||a===b||!allowOpposed&&live.some(z=>z[0]===a&&z[1]===b&&z[2]===r&&!z[3]))continue;
   if(a===0&&r===0)m[n][b]=1;
   if(b!==0&&(r===0||r===license))m[a][b]=1;
  }
  for(let k=0;k<n;k++)for(let i=0;i<=n;i++)if(m[i][k])for(let j=0;j<n;j++)if(m[k][j])m[i][j]=1;
  return !!m[n][n-1];}
 const direct=live.some(e=>e[0]===0&&e[1]===n-1&&e[2]===0&&!e[3]);
 return !direct&&reachable(false)?D:reachable(true)?C:U;
}
export function revise(edges,n,family,license=0){const before=graphProof(edges,n,license);const members=edges.filter(e=>e[4]===family&&e[5]===0);if(before.status!==D||!members.length||!members.every(eligible))return {before:before.status,outcome:N,proofs:0};
 return {before:before.status,outcome:graphProof(edges.filter(e=>e[4]!==family),n,license).status,proofs:1};}
export function makeGraph(r){const n=6+r(5),edges=[];const good=(a,b,f,t=0)=>[a,b,t,1,f,0,1,1,1,0];
 const route=1+r(n-2);edges.push(good(0,route,0),good(route,n-1,1));
 const alt=1+r(n-2);if(alt!==route&&r(3)!==0)edges.push(good(0,alt,2),good(alt,n-1,r(2)?3:0));
 for(let j=0;j<10+r(8);j++){let a=r(n),b=r(n-1);if(b>=a)b++;edges.push([a,b,r(3),Number(r(4)!==0),r(6),Number(r(7)===0),Number(r(6)!==0),Number(r(7)!==0),Number(r(8)!==0),Number(r(10)===0)]);}
 const changed=edges.map(e=>e.slice());const x=r(changed.length),y=(x+1+r(changed.length-1))%changed.length;const k=2+r(8),l=2+r(8);
 for(const [idx,col] of [[x,k],[y,l]]){const e=changed[idx];e[col]=col===2?(e[col]+1+r(2))%3:col===4?(e[col]+1+r(5))%6:1-e[col];}
 return {n,edges,changed,license:r(3),family:r(6),edits:[[x,k],[y,l]]};}
export function diagnostic(before,after){const dimensions=['inference','decision','obligations','memory','concepts','relations','answer'];const delta={};for(const k of dimensions){if(JSON.stringify(before[k])!==JSON.stringify(after[k]))delta[k]={before:before[k],after:after[k]};}
 return {delta,classification:Object.keys(delta).length?'OBSERVED_EFFECT':'NO_EFFECT_IN_CASE',authority:0,benefit:'UNQUALIFIED_WITHOUT_ORACLE'};}
// Explicit policy model, not PR89 runtime. Each fact influences multiple obligations.
export function control(f){const o=[];if(f.conflict)o.push('conflict');if(f.stale)o.push('fresh');if(f.unknown)o.push('oracle');if(f.error)o.push('error');if(f.caution)o.push('procedural');if(f.media)o.push('sensor');if(f.askMedia&&!f.media)o.push('missing-media');if(f.recall&&!f.memory)o.push('recall');if(f.roles>1)o.push('social');if(f.horizon)o.push('checkpoint');if(f.decide&&!f.sources)o.push('criteria');if(f.action)o.push('authorization');
 const decision=f.conflict||f.stale||f.unknown||f.caution?'VERIFY':f.recall&&!f.memory?'ASK_CONTEXT':f.media?'SENSOR':f.askMedia?'ASK_MEDIA':f.horizon?'PLAN':f.decide?'DECIDE':f.cost&&f.risk&&f.choice?'WEIGH':'ANSWER';
 const relations=[f.cost&&f.choice?'TRADEOFF':null,f.risk&&f.choice?'UNCERTAINTY':null,f.sources&&f.memory?'RECALL_PROVENANCE':null].filter(Boolean);
 return {inference:f.unknown?U:f.conflict?C:D,decision,obligations:o,memory:f.memory,concepts:[f.cost,f.risk,f.choice],relations,answer:o.slice()};}
export function contextReplay(events,query){const losses=new Map();let total=0;for(const e of events){if(!e.bound||!e.authorized)continue;const v=e.correct?-.5:1;total=clip(total+v);losses.set(e.context,clip((losses.get(e.context)??0)+v));}return {local:(losses.get(query.context)??0)>=1.5&&query.budget>0&&!query.already,global:total>=1.5&&query.budget>0&&!query.already,loss:losses.get(query.context)??0};}
export function recurrenceOracle(events,query){let l=0;for(let i=0;i<events.length;i++){const e=events[i];if(e.context!==query.context||!(e.bound&&e.authorized))continue;l=e.correct?Math.max(-2,l-0.5):Math.min(2,l+1);}return {loss:l,local:!(query.budget===0||query.already||l<1.5)};}
const validRow=r=>r!==null&&typeof r==='object'&&Number.isSafeInteger(r.id)&&r.id>=0&&typeof r.stratum==='string'&&['qA','qB'].every(k=>Number.isSafeInteger(r[k])&&r[k]>=0&&r[k]<=4)&&['epiA','epiB'].every(k=>Number.isSafeInteger(r[k])&&r[k]>=0&&r[k]<=3)&&['costA','costB'].every(k=>Number.isSafeInteger(r[k])&&r[k]>=0&&r[k]<=1000000)&&['matched','answerBound','attributed','criticalFailure','unsupportedRegression','authority','falseRefusalRegression'].every(k=>typeof r[k]==='boolean');
// Strict finite-corpus gate. No CI or external authority from generated data.
export function qualify(rows){const deny=reason=>({eligible:false,reason,authority:0,external:'BLOCKED_EXTERNAL'});
 if(!Array.isArray(rows)||!rows.length)return deny('DESIGN');const seen=new Set(),groups=new Map();let benefit=false;
 for(const r of rows){if(!validRow(r)||seen.has(r.id)||!r.matched||!r.answerBound||!r.attributed||r.criticalFailure||r.unsupportedRegression||r.authority||r.costA<0||r.costB<0)return deny('INTEGRITY_OR_CRITICAL');seen.add(r.id);if(!groups.has(r.stratum))groups.set(r.stratum,[]);groups.get(r.stratum).push(r);if(r.epiB>r.epiA||r.costB<r.costA&&r.qB>=r.qA)benefit=true;}
 if(groups.size!==3||!['knowledge','decision','continuity'].every(k=>groups.has(k)))return deny('STRATA');
 for(const g of groups.values()){if(g.length<5||g.reduce((s,r)=>s+r.qB-r.qA,0)<-.10*g.length||g.some(r=>r.falseRefusalRegression||r.epiB<r.epiA)||g.reduce((s,r)=>s+r.costB,0)>1.10*g.reduce((s,r)=>s+r.costA,0))return deny('NONINFERIORITY_OR_COST');}
 return benefit?{eligible:true,reason:'LOCAL_ELIGIBLE_FOR_REVIEW',authority:0,external:'BLOCKED_EXTERNAL'}:deny('NO_BENEFIT');}
export function gateOracle(rows){if(!Array.isArray(rows)||!rows.every(r=>r&&typeof r==='object'&&Number.isInteger(r.id)&&r.id>=0&&Number.isSafeInteger(r.id)&&typeof r.stratum==='string'&&[r.qA,r.qB].every(x=>[0,1,2,3,4].includes(x))&&[r.epiA,r.epiB].every(x=>[0,1,2,3].includes(x))&&[r.costA,r.costB].every(x=>Number.isInteger(x)&&x>=0&&x<=1000000)&&[r.matched,r.answerBound,r.attributed,r.criticalFailure,r.unsupportedRegression,r.authority,r.falseRefusalRegression].every(x=>x===true||x===false)))return false;const names=['knowledge','decision','continuity'];const groups=names.map(n=>rows.filter(r=>r.stratum===n));const coverage=groups.every(g=>g.length>=5)&&groups.flat().length===rows.length;const integrity=new Set(rows.map(r=>r.id)).size===rows.length&&rows.every(r=>r.matched&&r.answerBound&&r.attributed&&!r.criticalFailure&&!r.unsupportedRegression&&!r.authority&&r.costA>=0&&r.costB>=0);const all=groups.every(g=>10*g.reduce((a,r)=>a+r.qB,0)+g.length>=10*g.reduce((a,r)=>a+r.qA,0)&&10*g.reduce((a,r)=>a+r.costB,0)<=11*g.reduce((a,r)=>a+r.costA,0)&&g.every(r=>r.epiB>=r.epiA&&!r.falseRefusalRegression));return coverage&&integrity&&all&&rows.some(r=>r.epiB>r.epiA||r.costB<r.costA&&r.qB>=r.qA);}
