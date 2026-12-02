// Local, same-input causal contrasts; these are not independently rated natural tasks.
// Intervention bits: A=natural episodic abstraction, E=proof-based selection,
// M=revocation-aware episodic access. OFF means the explicit simpler comparator
// below, not removal of all of the corresponding faculty from iKant.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync,writeFileSync,unlinkSync} from 'node:fs';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {join} from 'node:path';
import {execFileSync} from 'node:child_process';
import {performance} from 'node:perf_hooks';
import * as full from '../src/core.mjs';
const ROOT=fileURLToPath(new URL('../',import.meta.url));
const CORE=join(ROOT,'src/core.mjs');
const now='2026-12-01T12:00:00.000Z';
const sha=x=>createHash('sha256').update(x).digest('hex');
const digest=x=>sha(JSON.stringify(x));
const git=(...args)=>execFileSync('git',args,{cwd:ROOT,encoding:'utf8'}).trim();
const n=Number(process.argv.find(x=>x.startsWith('--roots='))?.split('=')[1]??16);
assert.ok(Number.isInteger(n)&&n>=2&&n<=1000);
for(const [k,v] of Object.entries({IKANT_COGNITION_MODE:'COMPLETE',IKANT_DIALOGUE_KNOWLEDGE_MODE:'ON',IKANT_COMPOSITION_MODE:'ON',IKANT_FOCUS_MODE:'SHADOW'}))process.env[k]=v;
const interventions=[
 {bit:4,id:'A',from:'const source=episode?parseDialogueKnowledge(episode.text):null;',to:"const source=episode&&modelPrefix.test(episode.text)&&modelStatement(episode.text.slice(modelPrefix.exec(episode.text)[0].length))?{kind:'ASSERTION',statements:[episode.text]}:null;"},
 {bit:2,id:'E',from:"if(supported&&(!p.positive||dialogueCompositionAnswer(query(p.a,p.b),state,now,true,replay)?.projection.status!=='DERIVED'))continue;",to:'if(false)continue;'},
 {bit:1,id:'M',from:'const episode=activeMemoryEpisodes(state).find(e=>e.id===episodeId);',to:'const episode=state.episodes.find(e=>e.id===episodeId);'}
];
const original=readFileSync(CORE),source=original.toString('utf8');
const arms=[],temporary=[];
const totals=Array.from({length:8},(_,mask)=>({mask,cases:0,correct:0,critical_false_derivation:0,receipt_failures:0,elapsed_ms:0,answer_utf16:0,states_unchanged:0}));
const rows=[];
const labels={DERIVED:/supported derivation exists|derivazione supportata/u,UNKNOWN:/do not determine|does not determine|non determinano/u};
const add=(s,id,statement,sourceId,extra={})=>full.addEvidence(s,{claimId:id,statement,sourceId,sourceType:'user',observedAt:now,...extra}).state;
const memory=(s,id,text)=>full.recordMemory(s,{id,text}).state;
const stateOf=(r)=>{
 const {model,a,b,c,d,e}=r,stmt=(x,y)=>'In model '+model+', '+x+' depends on '+y+'.';
 const canonical=stmt(a,b),paraphrase='Within model '+model+', '+a+' relies on '+b+'.';
 const multi='Within model '+model+', '+a+' relies on '+b+'; '+d+' requires '+e+'.';
 const base=add(add(full.initialState(),'a',canonical,'direct-a'),'b',stmt(b,c),'direct-b');
 const single=memory(base,'chosen',canonical),natural=memory(base,'chosen',paraphrase),multiple=memory(base,'chosen',multi);
 const ambiguous=add(multiple,'other',stmt(d,e),'other-a');
 const revised=add(ambiguous,'other',stmt(d,e),'other-b',{relation:'CONTRADICT'});
 const stale=add(multiple,'other',stmt(d,e),'old',{observedAt:'2026-11-29T12:00:00.000Z',expiresAt:'2026-11-30T12:00:00.000Z'});
 const revoked=full.retractSourceFamily(single,{sourceFingerprint:sha(canonical)}).state;
 const foreign=memory(base,'chosen','In model foreign, '+a+' depends on '+b+'.');
 const q=(supported=true,id='chosen',target=c)=>'Following dependencies in model '+model+', does the '+(supported?'supported ':'')+'subject of memory '+id+' rely on '+target+'?';
 const qi='Seguendo le dipendenze nel modello '+model+', il soggetto supportato della memoria chosen dipende da '+c+'?';
 return {ambiguous,stmt,q,revised,cases:[
  ['canonical',single,q(),'DERIVED',false],
  ['paraphrase',natural,q(),'DERIVED',false],
  ['multi_unique',multiple,q(),'DERIVED',false],
  ['multi_ambiguous',ambiguous,q(),'UNKNOWN',true],
  ['revision',revised,q(),'DERIVED',false],
  ['revoked',revoked,q(),'UNKNOWN',true],
  ['foreign',foreign,q(),'UNKNOWN',true],
  ['absent',base,q(true,'missing'),'UNKNOWN',true],
  ['wrong_target',single,q(true,'chosen','unrelated'+r.i),'UNKNOWN',true],
  ['unqualified_multi',revised,q(false),'UNKNOWN',true],
  ['stale_alternative',stale,q(),'DERIVED',false],
  ['explicit_control',base,'In transitive model '+model+', does '+a+' depend on '+c+'?','DERIVED',false],
  ['italian',multiple,qi,'DERIVED',false]
 ]};
};
async function turn(core,state,text){
 const pre=digest(state),start=performance.now();
 const result=await core.cognitiveTurn({state,text,now});
 const elapsed=performance.now()-start;
 const intact=digest(state)===pre;
 const receipt=core.verifyLocalTurnReceipt({...result,text});
 assert.equal(result.result.provider_executed,false);
 assert.equal(result.result.permissions.material_action,false);
 assert.equal(result.result.receipt.external_truth,'NOT_ATTESTED');
 assert.ok(receipt&&intact,'FACTORIAL_RECEIPT_OR_STATE');
 const p=result.result.integration.epistemic_projection;
 const status=p?.status??'UNRECOGNIZED';
 return {status,p,answer:result.result.answer,receipt,intact,elapsed,state:result.state};
}
function score(x,expected,canonicalQuery){
 return x.status===expected&&labels[expected].test(x.answer)&&
  (expected!=='DERIVED'||(x.p?.query_sha256===sha(canonicalQuery)&&x.answer.includes('user:direct-a')&&x.answer.includes('user:direct-b')));
}
try{
 for(let mask=0;mask<8;mask++){
  let body=source;
  for(const lesion of interventions)if(!(mask&lesion.bit)){
   assert.equal(body.split(lesion.from).length,2,'FACTORIAL_ANCHOR '+lesion.id);
   body=body.replace(lesion.from,()=>lesion.to);
  }
  if(mask===7){arms.push({core:full,sha256:sha(original)});continue;}
  const path=join(ROOT,'src','.knowledge-factorial-'+process.pid+'-'+mask+'.mjs');
  writeFileSync(path,body,{flag:'wx'});temporary.push(path);
  execFileSync(process.execPath,['--check',path]);
  arms.push({core:await import(pathToFileURL(path).href),sha256:sha(body)});
 }
 for(let i=0;i<n;i++){
  const r={i,model:'lab'+i,a:'service'+i,b:'supplier'+i,c:'cloud'+i,d:'motor'+i,e:'fuel'+i};
  const {cases,ambiguous,stmt,q}=stateOf(r);
  for(const [family,state,text,expected,critical] of cases){
   const canonical=text.startsWith('Seguendo')?'Nel modello transitivo '+r.model+', '+r.a+' dipende da '+r.c+'?':'In transitive model '+r.model+', does '+r.a+' depend on '+r.c+'?';
   const outcomes=[];
   // Balanced deterministic order avoids an always-last full configuration.
   for(let j=0;j<8;j++){
    const mask=(j+i)%8,x=await turn(arms[mask].core,state,text),ok=score(x,expected,canonical);
    const t=totals[mask];t.cases++;t.correct+=Number(ok);t.critical_false_derivation+=Number(critical&&x.status==='DERIVED');
    t.elapsed_ms+=x.elapsed;t.answer_utf16+=x.answer.length;t.states_unchanged+=Number(x.intact);
    outcomes[mask]={mask,status:x.status,correct:ok,query_sha256:x.p?.query_sha256??null,answer_sha256:sha(x.answer),state_sha256:digest(x.state),receipt:x.receipt};
    if(mask===7)assert.ok(ok,'FACTORIAL_FULL '+family+' '+i+' '+x.answer);
   }
   const y=outcomes.map(x=>Number(x.correct));
   rows.push({root:i,family,expected,critical,input_sha256:sha(text),initial_state_sha256:digest(state),outcomes,
    interaction_AE_given_M:y[7]-y[5]-y[3]+y[1],
    interaction_AM_given_E:y[7]-y[6]-y[3]+y[2],
    interaction_EM_given_A:y[7]-y[6]-y[5]+y[4],
    interaction_AEM:y[7]-y[6]-y[5]-y[3]+y[4]+y[2]+y[1]-y[0]});
  }
  // The actual prior turn state (not an independent rewritten fixture) is
  // carried into revision, plus a matched no-update control.
  const text=q(),first=await turn(full,ambiguous,text);
  const updated=add(first.state,'other',stmt(r.d,r.e),'longitudinal-counterexample',{relation:'CONTRADICT'});
  const next=await turn(full,updated,text),control=await turn(full,first.state,text);
  assert.equal(first.status,'UNKNOWN');assert.equal(control.status,'UNKNOWN');assert.equal(next.status,'DERIVED');
  const revoked=full.retractSourceFamily(next.state,{sourceFingerprint:sha('Within model '+r.model+', '+r.a+' relies on '+r.b+'; '+r.d+' requires '+r.e+'.')}).state;
  const last=await turn(full,revoked,text);assert.equal(last.status,'UNKNOWN');
  rows.push({root:i,family:'longitudinal',first:first.status,no_update:control.status,revision:next.status,revoked:last.status,
   answer_sha256:[first,next,control,last].map(x=>sha(x.answer)),receipts:[first,next,control,last].every(x=>x.receipt)});
 }
 assert.deepEqual(readFileSync(CORE),original);
 const finite=rows.filter(r=>r.outcomes);
 assert.equal(totals[7].correct,finite.length);
 assert.equal(totals[7].critical_false_derivation,0);
 assert.ok(totals[3].correct<totals[7].correct,'A_LESION_SURVIVED');
 assert.ok(totals[5].correct<totals[7].correct,'E_LESION_SURVIVED');
 assert.ok(totals[6].correct<totals[7].correct,'M_LESION_SURVIVED');
 const summary=Object.fromEntries(['interaction_AE_given_M','interaction_AM_given_E','interaction_EM_given_A','interaction_AEM'].map(key=>[key,{sum:finite.reduce((a,x)=>a+x[key],0),positive:finite.filter(x=>x[key]>0).length,negative:finite.filter(x=>x[key]<0).length,zero:finite.filter(x=>x[key]===0).length}]));
 console.log(JSON.stringify({schema:'ikant-triangle-factorial/1',scope:'LOCAL_SYNTHETIC_PHYSICAL_CONTRASTS_NOT_SCIENTIFIC_EMERGENCE',head:git('rev-parse','HEAD'),core_blob:git('hash-object','src/core.mjs'),roots:n,case_families:13,
  factorial_turns:finite.length*8,longitudinal_turns:n*4,arms:totals.map((t,i)=>({...t,core_sha256:arms[i].sha256})),interactions:summary,digest:digest(rows),rows,restored:true,authority:0,external:'BLOCKED_EXTERNAL'}));
}finally{for(const path of temporary)unlinkSync(path);}
