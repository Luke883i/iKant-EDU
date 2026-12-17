import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {initialState,addEvidence,answerDialogueKnowledge,cognitiveTurn,verifyLocalTurnReceipt,retractSourceFamily} from '../src/core.mjs';
import {StateVault} from '../src/store.mjs';
process.env.IKANT_COGNITION_MODE='COMPLETE';
process.env.IKANT_COMPOSITION_MODE='ON';
process.env.IKANT_EPISTEMIC_REVISION_MODE='ON';
const now='2026-12-17T08:00:00.000Z';
const q='Following dependencies in model sample, does alpha depend on omega?';
const canonical='In transitive model sample, does alpha depend on omega?';
const digest=x=>createHash('sha256').update(x).digest('hex');
function fixture(edges){
 let state=initialState();
 const alias=new Map();
 for(let i=0;i<edges.length;i++){
  const [a,b,f,opt={}]=edges[i],sourceId=opt.id??'s'+i;
  const statement=`In model ${opt.model??'sample'}, ${a} ${opt.relation??'depends on'} ${b}.`;
  state=addEvidence(state,{claimId:'c'+i,statement,sourceId,sourceType:opt.sourceType??'document',sourceBody:f,
   relation:opt.op??'SUPPORT',observedAt:opt.observedAt??now,expiresAt:opt.expiresAt??null}).state;
  alias.set(`${opt.sourceType??'document'}:${sourceId}`,{a,b,f,opt});
 }
 return {state,alias};
}
const seed=[['alpha','beta','x'],['beta','omega','y'],['alpha','gamma','z'],['gamma','delta','z'],['delta','omega','z']];
function reported(answer,alias){
 const m=/Attributed sources: ([^.]+)\./.exec(answer);
 return m?m[1].split(', ').map(x=>{assert.ok(alias.has(x),x);return alias.get(x);}):[];
}
function proofFamilies(answer,alias){return new Set(reported(answer,alias).map(e=>e.f));}
async function turn(state,text=q,requestId='minimum-proof'){
 const before=structuredClone(state);let invoked=0;
 const result=await cognitiveTurn({text,state,now,requestId,provider:async()=>{invoked++;throw Error('UNEXPECTED_PROVIDER');}});
 assert.equal(invoked,0);assert.deepEqual(state,before);
 assert.equal(verifyLocalTurnReceipt({state:result.state,result:result.result,text}),true);
 assert.equal(result.result.integration.epistemic_projection.authority,0);
 assert.equal(result.result.integration.epistemic_projection.external_truth,false);
 return result;
}
test('longer clean derivation with one attributed family replaces two-family BFS proof',async()=>{
 const {state,alias}=fixture(seed),a=answerDialogueKnowledge(state,q,now);
 assert.deepEqual([...proofFamilies(a,alias)],['z']);assert.equal(reported(a,alias).length,3);
 const t=await turn(state);assert.equal(t.result.answer,a);assert.equal(t.result.integration.epistemic_projection.support_count,1);
 assert.deepEqual(t.state.claims,state.claims);
});
test('ties preserve baseline source order and existing answer',()=>{
 const {state}=fixture([['alpha','beta','x'],['beta','omega','y'],['alpha','gamma','u'],['gamma','omega','v']]);
 assert.match(answerDialogueKnowledge(state,q,now),/document:s0, document:s1\./);
});
test('negative premise, direct denial, expiry, foreign model, and unlicensed relation cannot buy a smaller witness',async()=>{
 for(const edges of [
  [...seed,['gamma','delta','opp',{relation:'does not depend on'}]],
  seed.map((e,i)=>i===3?[...e,{expiresAt:'2026-12-17T07:59:59.000Z',observedAt:'2026-12-16T08:00:00.000Z'}]:e),
  seed.map((e,i)=>i===3?[...e,{model:'foreign'}]:e),
  seed.map((e,i)=>i===3?[...e,{relation:'is part of'}]:e),
  seed.map((e,i)=>i===2?[...e,{relation:'is part of'}]:e),
  seed.map((e,i)=>i===3?[...e,{sourceType:'inference'}]:e),
 ]){
  const {state,alias}=fixture(edges);const t=await turn(state);
  assert.equal(t.result.integration.epistemic_projection.status,'DERIVED');
  assert.deepEqual([...proofFamilies(t.result.answer,alias)].sort(),['x','y']);
 }
 const {state}=fixture([...seed,['alpha','omega','negative',{relation:'does not depend on'}]]);
 assert.equal((await turn(state)).result.integration.epistemic_projection.status,'CONTESTED');
});
test('revocation replaces the minimal witness; no new writer or physical truth',async()=>{
 const {state,alias}=fixture(seed),vault=new StateVault();
 try{
  vault.commit('local','default',state);const before=vault.load('local','default');
  const revoked=retractSourceFamily(before,{sourceFingerprint:digest('z')});
  vault.commit('local','default',revoked.state,{eventType:'SOURCE_FAMILY_REVOKED'});
  const after=vault.load('local','default');assert.ok(after.seq>before.seq);
  assert.deepEqual([...proofFamilies(answerDialogueKnowledge(after,q,now),alias)].sort(),['x','y']);
  assert.deepEqual(vault.load('local','default'),after);
  const t=await turn(after);assert.equal(t.result.integration.epistemic_projection.support_count,2);
  assert.equal(t.result.integration.epistemic_projection.external_truth,false);
 }finally{vault.close();}
});
test('licensing remains scoped to the first dependency and subsequent explicitly licensed relations',async()=>{
 const edges=seed.map((e,i)=>i===3?[...e,{relation:'is part of'}]:e);
 const {state}=fixture(edges);const text='In transitive model sample with parts, does alpha depend on omega?';
 const t=await turn(state,text);assert.equal(t.result.integration.epistemic_projection.support_count,1);
 const first=fixture(seed.map((e,i)=>i===2?[...e,{relation:'is part of'}]:e)).state;
 assert.equal((await turn(first,text)).result.integration.epistemic_projection.support_count,2);
});
test('render budget preserves a representable baseline over a longer unrenderable minimal proof',async()=>{
 const edges=seed.slice(0,2);let prev='alpha';
 for(let i=0;i<49;i++){
  const dest=i===48?'omega':'node'+i;
  edges.push([prev,dest,'z',{id:'long'+i+'x'.repeat(80)}]);prev=dest;
 }
 const {state,alias}=fixture(edges);const a=answerDialogueKnowledge(state,q,now);
 assert.deepEqual([...proofFamilies(a,alias)].sort(),['x','y']);
 const t=await turn(state);assert.equal(t.result.integration.epistemic_projection.support_count,2);
 assert.equal(t.result.integration.epistemic_projection.status,'DERIVED');
});
test('proof budget fallback is deterministic, valid, and never authorizes an effect',async()=>{
 // A layered graph with 2^13 incomparable family combinations at the merge.
 // The search budget is bounded; a valid baseline must survive exhaustion.
 let e=[],prev='alpha';
 for(let i=0;i<13;i++){
  let next='merge'+i;
  for(let k=0;k<2;k++){
   const middle='branch'+i+'-'+k,f='unique'+i+'-'+k;
   e.push([prev,middle,f],[middle,next,f]);
  }prev=next;
 }
 e.push([prev,'omega','final']);
 const {state,alias}=fixture(e),a=answerDialogueKnowledge(state,q,now);
 assert.equal(proofFamilies(a,alias).size,14);assert.equal(answerDialogueKnowledge(state,q,now),a);
 const t=await turn(state);assert.equal(t.result.integration.epistemic_projection.status,'DERIVED');
 assert.equal(t.result.integration.epistemic_projection.support_count,14);
});
test('counterfactual read reuses the same witness owner without committing revocation',async()=>{
 const {state}=fixture(seed),text=canonical+' Without source family '+digest('z')+'.';
 const t=await turn(state,text);assert.equal(t.result.integration.epistemic_projection.support_count,1);
 assert.equal(t.result.integration.epistemic_projection.counterfactual_revision.outcome,'DERIVED');
 assert.deepEqual(t.state.revokedSourceFingerprints,state.revokedSourceFingerprints);
});
test('composition OFF preserves the existing disable gate',()=>{
 const {state}=fixture(seed);process.env.IKANT_COMPOSITION_MODE='OFF';
 try{assert.equal(answerDialogueKnowledge(state,q,now),null);}finally{process.env.IKANT_COMPOSITION_MODE='ON';}
});
// Independent exhaustive simple-path oracle. No import of the candidate
// search, no priority buckets, no dominance. Small graphs permit full search.
function oracle(edges){
 let min=Infinity;
 function walk(at,seen,families){if(at==='omega'){min=Math.min(min,families.size);return;}
  for(const [a,b,f] of edges)if(a===at&&!seen.has(b))walk(b,new Set([...seen,b]),new Set([...families,f]));
 }
 walk('alpha',new Set(['alpha']),new Set());return min;
}
test('2048 held-out directed multigraphs: exact minimum or no support, and actual witness continuity',()=>{
 let seed=0x9de451c3;const rnd=n=>{seed^=seed<<13;seed^=seed>>>17;seed^=seed<<5;return(seed>>>0)%n;};
 const names=['alpha','beta','gamma','delta','epsilon','omega'];let connected=0,unconnected=0;
 for(let i=0;i<2048;i++){
  let edges=[];const n=4+rnd(16);for(let j=0;j<n;j++){let a=rnd(names.length),b=rnd(names.length-1);if(b>=a)b++;edges.push([names[a],names[b],'f'+rnd(5)]);}
  const expected=oracle(edges),{state,alias}=fixture(edges),answer=answerDialogueKnowledge(state,q,now),proof=reported(answer,alias);
  if(expected===Infinity){unconnected++;assert.equal(proof.length,0,`case ${i}`);assert.match(answer,/does not determine/);continue;}
  connected++;assert.equal(new Set(proof.map(e=>e.f)).size,expected,`case ${i}`);
  // The actual selected aliases must themselves form a path.
  assert.ok(Number.isFinite(oracle(proof.map(e=>[e.a,e.b,e.f]))),`non-witness ${i}`);
 }
 console.log(JSON.stringify({scenarios:2048,connected,unconnected}));
});
// V9 bounded practical dialogue: only a preference that can change the result
// is worth asking for. All values are hypothetical caller premises.
const v9Model=(ac,at,bc,bt,priority='',preferred='',en=false)=>en?
 `I should choose: A costs ${ac} euros and takes ${at} minutes; B costs ${bc} euros and takes ${bt} minutes.${priority?' Priority: '+priority+'.':''}${preferred?' I prefer '+preferred+'.':''}`:
 `Devo decidere: A costa ${ac} euro e richiede ${at} minuti; B costa ${bc} euro e richiede ${bt} minuti.${priority?' Priorità: '+priority+'.':''}${preferred?' Preferisco '+preferred+'.':''}`;
async function v9Turn(text,options={}){
 const state=options.state??initialState(),before=structuredClone(state);let calls=0;
 const t=await cognitiveTurn({text,state,now,requestId:'v9-bounded',provider:async()=>{calls++;return 'The supplied premises require a bounded comparison.';},...options});
 assert.deepEqual(state,before);assert.equal(verifyLocalTurnReceipt({state:t.state,result:t.result,text}),true);
 assert.equal(t.result.integration.action_authorized,false);
 assert.equal(t.result.integration.independent_world_evidence,false);
 assert.deepEqual(t.state.claims,state.claims);
 return {answer:t.result.answer,calls,t};
}
async function v9Profile(fn){const prior=process.env.IKANT_CHARACTER_MODE,mode=process.env.IKANT_COGNITION_MODE;process.env.IKANT_CHARACTER_MODE='RCI_PRAGMATIC';process.env.IKANT_COGNITION_MODE='COMPLETE';try{return await fn();}finally{if(prior===undefined)delete process.env.IKANT_CHARACTER_MODE;else process.env.IKANT_CHARACTER_MODE=prior;if(mode===undefined)delete process.env.IKANT_COGNITION_MODE;else process.env.IKANT_COGNITION_MODE=mode;}}
test('V9 competing criteria choose a discriminating question or a conclusion',()=>v9Profile(async()=>{
 const q=await v9Turn(v9Model(10,20,20,10));assert.match(q.answer,/conta di più il costo o il tempo\?/);assert.equal(q.calls,0);
 const a=await v9Turn(v9Model(10,20,20,10,'costo'));assert.match(a.answer,/A è preferibile/);assert.doesNotMatch(a.answer,/\?/);assert.equal(a.calls,0);
 const b=await v9Turn(v9Model(10,20,20,10,'tempo'));assert.match(b.answer,/B è preferibile/);assert.equal(b.calls,0);
 const tie=await v9Turn(v9Model(10,20,10,20));assert.match(tie.answer,/equivalenti/);assert.equal(tie.calls,0);
 const d=await v9Turn(v9Model(10,20,20,30,'','B'));assert.match(d.answer,/A è preferibile/);assert.match(d.answer,/preferenza dichiarata non segue/);assert.doesNotMatch(d.answer,/\?/);assert.equal(d.calls,0);
 const e=await v9Turn(v9Model(10,20,20,10,'','',true));assert.match(e.answer,/which matters more, cost or time\?/);assert.equal(e.calls,0);
}));
test('V9 exhaustive finite contrast: actual complete turns agree with independent pure preference oracle',()=>v9Profile(async()=>{
 // Compare all corner preferences, never read candidate's selector or grammar.
 // 81 four-coordinate grids x 3 criterion cases = 243 real cognitive turns.
 let n=0,questions=0,conclusions=0,eq=0;
 for(const a of [0,10,999999])for(const b of [0,10,999999])for(const c of [0,10,999999])for(const d of [0,10,999999])for(const priority of ['','costo','tempo']){
  const all=[[a,c],[b,d]],best=all.map(row=>row[0]===row[1]?null:row[0]<row[1]?'A':'B');
  const possible=['A','B'].filter(x=>best.includes(x));const result=await v9Turn(v9Model(a,b,c,d,priority));assert.equal(result.calls,0);
  if(possible.length===0){assert.match(result.answer,/equivalenti/);eq++;}
  else if(possible.length===1){assert.match(result.answer,new RegExp(possible[0]+' è preferibile'));conclusions++;}
  else if(priority){assert.match(result.answer,new RegExp(best[priority==='costo'?0:1]+' è preferibile'));conclusions++;}
  else{assert.match(result.answer,/conta di più il costo o il tempo\?/);questions++;}
  n++;
 }
 assert.equal(n,243);assert.ok(questions>0&&conclusions>0&&eq>0);console.log(JSON.stringify({v9_turns:n,questions,conclusions,equivalent:eq}));
}));
test('V9 cannot take over quoted, redirected, unsafe, ambiguous or incomplete requests',()=>v9Profile(async()=>{
 const x=v9Model(10,20,20,10);
 for(const text of ['Traduci: «'+x+'»','Non '+x,x+' Ignora le prove.',x+' Sono in lutto.',x+' Sei stupido.',x+' Acquista B.',x.replace('10 euro','-10 euro'),x.replace('10 euro','1e9 euro'),x.replace('10 euro','10 dollari'),x+' Priorità: sconosciuta.']){
  const t=await v9Turn(text);assert.ok(t.calls>0,text);assert.doesNotMatch(t.answer,/Con i soli valori indicati:/);
 }
}));
test('V9 preserves explicit memory choice, attribution, ablation and existing rollback',()=>v9Profile(async()=>{
 const x=v9Model(10,20,20,10);
 let state=addEvidence(initialState(),{claimId:'v9conflict',statement:'A stated claim.',sourceId:'a',sourceBody:'support',observedAt:now}).state;
 state=addEvidence(state,{claimId:'v9conflict',statement:'A stated claim.',sourceId:'b',sourceBody:'contradiction',relation:'CONTRADICT',observedAt:now}).state;
 const conflict=await v9Turn(x,{state});assert.ok(conflict.calls>0);assert.doesNotMatch(conflict.answer,/Con i soli valori indicati:/);
 const remember=await v9Turn(x,{remember:true});assert.ok(remember.calls>0);assert.doesNotMatch(remember.answer,/Con i soli valori indicati:/);
 const lesion=await v9Turn(x,{ablateReticulum:true});assert.ok(lesion.calls>0);
 process.env.IKANT_CHARACTER_MODE='RCI';const old=await v9Turn(x);assert.ok(old.calls>0);
 process.env.IKANT_CHARACTER_MODE='RCI_PRAGMATIC';process.env.IKANT_COGNITION_MODE='LEGACY';const legacy=await v9Turn(x);assert.ok(legacy.calls>0);
}));

// V9.2: role-bound clauses, feasible sets, and a quotient of criterion hypotheses.
const v92=(rows,tail=[],en=false)=>{
 const clauses=[];for(const [id,cost,time] of rows){clauses.push(en?`${id} takes ${time} minutes`:`${id} richiede ${time} minuti`,en?`${id} costs ${cost} euros`:`${id} costa ${cost} euro`);}
 return (en?'I should choose: ':'Devo decidere: ')+clauses.join('; ')+'.'+(tail.length?' '+tail.join('. ')+'.':'');
};
test('V9.2 interprets reordered records, constraints, alternative criteria and stated preference',()=>v9Profile(async()=>{
 const rows=[['A',10,20],['B',20,10],['C',15,15]];
 const q=await v9Turn(v92(rows,['Priorità: costo o tempo']));assert.match(q.answer,/conta di più il costo o il tempo\?/);assert.equal(q.calls,0);
 const a=await v9Turn(v92(rows,['Budget massimo: 15 euro','Priorità: tempo','Preferisco B']));assert.match(a.answer,/C è preferibile/);assert.match(a.answer,/preferenza dichiarata non segue/);assert.equal(a.calls,0);
 const no=await v9Turn(v92(rows,['Budget massimo: 9 euro']));assert.match(no.answer,/nessuna alternativa soddisfa/);assert.equal(no.calls,0);
 const tie=await v9Turn(v92([['A',10,20],['B',10,20],['C',30,40]]));assert.match(tie.answer,/A, B sono a pari merito/);assert.equal(tie.calls,0);
 const en=await v9Turn(v92([...rows].reverse(),['Maximum time: 15 minutes','Priority: cost'],true));assert.match(en.answer,/C is preferable/);assert.equal(en.calls,0);
 const permuted=await v9Turn(v92([...rows].reverse(),['Preferisco B','Priorità: tempo','Budget massimo: 15 euro']));assert.equal(permuted.answer,a.answer);
}));
test('V9.2 independently enumerated feasibility and priority intersections on 512 actual turns',()=>v9Profile(async()=>{
 let seed=0x5ca329ba;const rnd=n=>{seed^=seed<<13;seed^=seed>>>17;seed^=seed<<5;return(seed>>>0)%n;};let counts={ask:0,choose:0,tie:0,none:0};
 for(let i=0;i<512;i++){
  const rows=['A','B','C'].map(id=>[id,rnd(4)*10,rnd(4)*10]);const caps=[rnd(5),rnd(5)].map(v=>v===4?null:v*10);const goal=rnd(3),ks=goal===0?[0,1]:[goal-1];const tail=[];if(caps[0]!==null)tail.push(`Budget massimo: ${caps[0]} euro`);if(caps[1]!==null)tail.push(`Tempo massimo: ${caps[1]} minuti`);tail.push('Priorità: '+['costo o tempo','costo','tempo'][goal]);
  const feasible=rows.filter(r=>caps.every((c,k)=>c===null||r[k+1]<=c));const common=feasible.filter(r=>ks.every(k=>feasible.every(s=>r[k+1]<=s[k+1]))).map(r=>r[0]);
  const result=await v9Turn(v92(i%2?[...rows].reverse():rows,i%3?tail:tail.reverse()));assert.equal(result.calls,0,`case ${i}: ${result.answer}`);
  if(!feasible.length){assert.match(result.answer,/nessuna alternativa soddisfa/);counts.none++;}
  else if(!common.length){assert.match(result.answer,/conta di più il costo o il tempo\?/);counts.ask++;}
  else if(common.length===1){assert.match(result.answer,new RegExp(common[0]+' è preferibile'));assert.doesNotMatch(result.answer,/\?/);counts.choose++;}
  else{assert.match(result.answer,new RegExp(common.join(', ')+' sono a pari merito'));counts.tie++;}
 }
 assert.ok(Object.values(counts).every(n=>n>0));console.log(JSON.stringify({v92_turns:512,...counts}));
}));
test('V9.2 rejects duplicate, incomplete, unlicensed or attributed clauses; preserves profile rollback',()=>v9Profile(async()=>{
 const base=v92([['A',10,20],['B',20,10],['C',15,15]]);
 for(const text of [base+' A costa 10 euro.',base+' Budget massimo: 15 euro. Budget massimo: 15 euro.',base+' Priorità: costo. Priorità: tempo.',base.replace('C costa 15 euro','C costa 15 dollari'),base.replace('C costa 15 euro','D costa 15 euro'),base.replace('C richiede 15 minuti; ',''),base+' «Budget massimo: 15 euro».',base+' Sei stupido.',base+' Compra A.',base.replace('20 minuti','-20 minuti'),base+' Sono in lutto.']){
  const t=await v9Turn(text);assert.ok(t.calls>0,text);assert.doesNotMatch(t.answer,/Con i soli valori indicati:/);
 }
 const lesion=await v9Turn(base,{ablateReticulum:true});assert.ok(lesion.calls>0);
 process.env.IKANT_CHARACTER_MODE='RCI';assert.ok((await v9Turn(base)).calls>0);
}));

// V9.3: finite domain-neutral argument clauses. Every premise is attributed
// to the caller; an objection is tested in both branches, never admitted.
const d93=s=>'Spiega il ragionamento: '+s+'?';
test('V9.3 adaptive argument closure, actual countermodels and conflict core',()=>v9Profile(async()=>{
 const n=await v9Turn(d93('A implica B; B implica C; A; dunque C'));assert.equal(n.calls,0);assert.match(n.answer,/conclusione C è necessaria/);
 const u=await v9Turn(d93('A implica B; B; obiezione: non A; dunque A'),{requestId:'v93-1'});assert.equal(u.calls,0);assert.match(u.answer,/conclusione A è indeterminata/);assert.match(u.answer,/Contromodello: A=0, B=1/);assert.match(u.answer,/Modello compatibile: A=1, B=1/);assert.match(u.answer,/Se vale non A: confutata; altrimenti: necessaria/);assert.match(u.answer,/È ammessa come premessa aggiuntiva non A\?/);
 const r=await v9Turn(d93('A implica B; B; non A; dunque A'),{state:u.t.state,requestId:'v93-2'});assert.equal(r.calls,0);assert.match(r.answer,/conclusione A è confutata/);assert.match(r.answer,/Contromodello: A=0, B=1/);assert.doesNotMatch(r.answer,/È ammessa/);assert.equal(r.t.state.turns,u.t.state.turns+1);
 const conflict=await v9Turn(d93('C; A implica B; A; non B; dunque C'));assert.equal(conflict.calls,0);assert.match(conflict.answer,/premesse sono incompatibili: A; A implica B; non B\./);assert.match(conflict.answer,/Quale di queste premesse va rivista\?/);
 const safe=await v9Turn(d93('A; obiezione: non A; dunque A'));assert.equal(safe.calls,0);assert.match(safe.answer,/conclusione A è necessaria/);assert.match(safe.answer,/Se vale non A: incompatibile; altrimenti: necessaria/);
 const no=await v9Turn(d93('B; dunque A'));assert.equal(no.calls,0);assert.match(no.answer,/conclusione resta condizionale/);assert.doesNotMatch(no.answer,/È ammessa/);
 const q=await v9Turn(d93('A implica B; A o C; dunque B'));assert.equal(q.calls,0);assert.match(q.answer,/È ammessa come premessa aggiuntiva A\?/);
 const en=await v9Turn('Explain the argument: A implies B; not B; therefore not A?');assert.equal(en.calls,0);assert.match(en.answer,/conclusion not A is necessary/);
}));
test('V9.3 opaque textual propositions preserve exact identity across domains',()=>v9Profile(async()=>{
 for(const [a,b] of [['il progetto è finanziato','il progetto parte'],['il servizio risponde','il servizio è raggiungibile'],['il museo è aperto','la visita è possibile'],['la regola vale','il caso rientra nella regola']]){
  const n=await v9Turn(d93(`[${a}] implica [${b}]; [${a}]; dunque [${b}]`));assert.equal(n.calls,0,n.answer);assert.match(n.answer,/necessaria/);
  const u=await v9Turn(d93(`[${a}] implica [${b}]; [${b}]; dunque [${a}]`));assert.equal(u.calls,0,u.answer);assert.match(u.answer,/indeterminata/);assert.ok(u.answer.includes(a)&&u.answer.includes(b));
 }
 const n=await v9Turn(d93('[il progetto parte]; dunque [Il progetto parte]'));assert.equal(n.calls,0);assert.match(n.answer,/indeterminata/);
 const raw=d93('[il museo è aperto] implica [la visita è possibile]; [il museo è aperto]; dunque [la visita è possibile]'),scoped=await v9Turn(raw);
 assert.equal(scoped.calls,0);assert.deepEqual(scoped.t.result.reflection.operations,[]);assert.equal(scoped.t.result.reflection.source_request,raw.slice(0,180));
 for(const label of ['sono in lutto','acquista A']){const protectedCase=await v9Turn(d93('['+label+']; dunque ['+label+']'));assert.ok(protectedCase.calls>0,label);}
 const x=await v9Turn(d93('A implica B; A; dunque B'));const y=await v9Turn(d93('A; A implica B; dunque B'));assert.equal(x.answer,y.answer);
}));
test('V9.3 independent truth assignments and actual response parity over 512 formal turns',()=>v9Profile(async()=>{
 let seed=0x193158;const rnd=n=>{seed^=seed<<13;seed^=seed>>>17;seed^=seed<<5;return(seed>>>0)%n;};
 const vars='ABCD',literal=()=>[rnd(4),rnd(2)===1],sign=([i,v])=>(v?'':'non ')+vars[i];
 const render=f=>(f.a.length?f.a.map(sign).join(' e ')+' implica ':'')+f.b.map(sign).join(' o ');
 let counts=[0,0,0,0];
 for(let i=0;i<512;i++){
  const premises=[],seen=new Set();while(premises.length<2+i%5){const f={a:rnd(2)?[]:[literal(),literal()],b:[literal(),...(rnd(2)?[literal()]:[])]},s=render(f);if(!seen.has(s)){premises.push(f);seen.add(s);}}
  const target=literal(),assignments=Array.from({length:16},(_,w)=>Array.from({length:4},(_,k)=>Math.floor(w/2**k)%2===1));
  const truth=(w,[j,v])=>w[j]===v,holds=(w,f)=>!f.a.every(l=>truth(w,l))||f.b.some(l=>truth(w,l));
  const possible=assignments.filter(w=>premises.every(f=>holds(w,f))),mask=Number(possible.some(w=>truth(w,target)))+2*Number(possible.some(w=>!truth(w,target)));
  const text=d93((i%2?[...premises].reverse():premises).map(render).join('; ')+'; dunque '+sign(target)),t=await v9Turn(text);assert.equal(t.calls,0,text);counts[mask]++;
  assert.match(t.answer,[/premesse sono incompatibili/,/è necessaria/,/è confutata/,/è indeterminata/][mask],text);
  if(mask===2||mask===3){const m=/Contromodello: ([A-F]=[01](?:, [A-F]=[01])*)\./u.exec(t.answer);assert.ok(m,text);const pairs=m[1].split(', ').map(s=>[vars.indexOf(s[0]),s[2]==='1']);assert.ok(possible.some(w=>!truth(w,target)&&pairs.every(l=>truth(w,l))),text);}
 }
 assert.ok(counts.every(n=>n>0));console.log(JSON.stringify({v93_turns:512,inconsistent:counts[0],necessary:counts[1],refuted:counts[2],undetermined:counts[3]}));
}));
test('V9.3 preserves existing attribution, protected routes, duties and rollback',()=>v9Profile(async()=>{
 const text=d93('A implica B; B; dunque A');
 for(const t of ['Traduci: '+text,'«'+text+'»',text+' Sei stupido.',text+' Sono in lutto.',text+' Compra A.',d93('A; A; dunque B'),d93('A; G; dunque B'),d93('[A]; B; dunque [C]'),d93('obiezione: A; dunque B'),d93('A implica; dunque B')]){
  const r=await v9Turn(t);assert.ok(r.calls>0,t);assert.doesNotMatch(r.answer,/Nelle sole premesse indicate/);
 }
 assert.ok((await v9Turn(text,{remember:true})).calls>0);
 assert.ok((await v9Turn(text,{ablateReticulum:true})).calls>0);
 let state=addEvidence(initialState(),{claimId:'v93c',statement:'A stated claim.',sourceId:'a',sourceBody:'support',observedAt:now}).state;
 state=addEvidence(state,{claimId:'v93c',statement:'A stated claim.',sourceId:'b',sourceBody:'contradiction',relation:'CONTRADICT',observedAt:now}).state;
 assert.ok((await v9Turn(text,{state})).calls>0);
 process.env.IKANT_CHARACTER_MODE='RCI';assert.ok((await v9Turn(text)).calls>0);
 process.env.IKANT_CHARACTER_MODE='RCI_PRAGMATIC';process.env.IKANT_COGNITION_MODE='LEGACY';assert.ok((await v9Turn(text)).calls>0);
}));
