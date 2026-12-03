import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync,writeFileSync,unlinkSync} from 'node:fs';
import {spawnSync,execFileSync} from 'node:child_process';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {join} from 'node:path';
const core=await import(process.env.IKANT_FOUNDATIONS_TEST_CORE??'../src/core.mjs');
const root=fileURLToPath(new URL('../',import.meta.url));
const sha=s=>createHash('sha256').update(s).digest('hex');
const now='2026-12-03T08:00:00.000Z';
const profile={IKANT_COGNITION_MODE:'COMPLETE',IKANT_DIALOGUE_KNOWLEDGE_MODE:'ON',IKANT_COMPOSITION_MODE:'ON',IKANT_EPISTEMIC_REVISION_MODE:'ON',IKANT_COGNITIVE_UTILITY_MODE:'ON',IKANT_FOCUS_MODE:'OFF',IKANT_ADAPTIVE_STRATEGY_MODE:'OFF'};
const cases=[['supply','service','vendor','cloud',null,null],['clinical','clinic','scanner','power','backup',null],['logistics','parcel','truck','depot',null,'road'],['education','course','teacher','library','tutor','network']];
const words={en:{DERIVED:'In the stated model a supported derivation exists.',UNKNOWN:'The stated evidence does not determine the conclusion.',CONTESTED:'In the stated model the conclusion is contested.'},it:{DERIVED:'Nel modello dichiarato esiste una derivazione supportata.',UNKNOWN:'Le evidenze dichiarate non determinano la conclusione.',CONTESTED:'Nel modello dichiarato la conclusione e contestata.'}};
// Test-only comparators on the same attributed claims. These fixtures have no
// expiry or inferred evidence; historical oracles separately cover those cases.
function edges(state,model){return Object.values(state.claims).flatMap(c=>{const m=/^In model ([a-z0-9_-]+), (.+?) (depends on|does not depend on) (.+)\.$/u.exec(c.statement);if(!m||m[1]!==model)return [];return [...c.supports.map(e=>({a:m[2],b:m[4],positive:m[3]==='depends on',source:e.key})),...(m[3]==='depends on'?c.contradictions.map(e=>({a:m[2],b:m[4],positive:false,source:e.key})):[])];});}
function reference(es,a,z,direct=false){
 const positive=es.filter(e=>e.positive),negative=es.filter(e=>!e.positive),opposes=(x,y)=>negative.some(e=>e.a===x&&e.b===y);
 const paths=[];function visit(path){const last=path.at(-1);if(last===z){paths.push(path);return;}if(direct&&path.length>1)return;for(const e of positive)if(e.a===last&&!path.includes(e.b))visit([...path,e.b]);}visit([a]);
 return paths.some(p=>!opposes(a,z)&&p.slice(1).every((b,i)=>!opposes(p[i],b)))?'DERIVED':paths.length?'CONTESTED':'UNKNOWN';
}
async function scenario(row,it){
 const [domain,a,b,z,alternate,mid]=row,model=domain+(it?'it':'en'),principal='foundations',session=model,lang=it?'it':'en';
 let state=core.initialState(principal,session),turns=0,comparisons=0,gains=0,losses=0,proofs=0;
 const assertion=(x,y,negative=false,variant=0)=>it?'Nel modello '+model+', '+x+(negative?' non dipende da ':variant?' ha bisogno di ':' si appoggia a ')+y+'.':(variant?'Within model ':'In model ')+model+', '+x+(negative?' no longer relies on ':variant?' requires ':' relies on ')+y+'.';
 const question=(m=model,x=a,y=z)=>it?'Seguendo le dipendenze nel modello '+m+', '+x+' dipende da '+y+'?':'Following dependencies in model '+m+', does '+x+' rely on '+y+'?';
 const canonical=it?'Nel modello transitivo '+model+', '+a+' dipende da '+z+'?':'In transitive model '+model+', does '+a+' depend on '+z+'?';
 async function turn(text,remember=false){const input=JSON.stringify(state);const t=await core.cognitiveTurn({text,state,principal,session,now,remember,provider:null});assert.equal(JSON.stringify(state),input);assert.equal(core.verifyLocalTurnReceipt({...t,text,principal,session}),true);assert.equal(t.result.permissions.material_action,false);assert.equal(t.result.permissions.external_execution,false);assert.equal(t.result.provider_executed,false);assert.equal(t.result.receipt.external_truth,'NOT_ATTESTED');assert.equal(t.state.turns,state.turns+1);state=t.state;turns++;return t.result;}
 async function ask(expected,m=model,x=a,y=z){const es=edges(state,m),oracle=reference(es,x,y);assert.equal(oracle,expected,'independent graph oracle');const simple=reference(es,x,y,true),res=await turn(question(m,x,y));assert.equal(res.integration.epistemic_projection?.status,expected);assert.ok(res.answer.startsWith(words[lang][expected]),res.answer);assert.ok(res.answer.includes(it?'Nessuna verita esterna attestata.':'No external truth attested.'));if(expected!=='DERIVED')assert.equal(res.plan.mode,'VERIFY');if(expected==='DERIVED'){assert.ok(res.integration.epistemic_projection.support_count>0);assert.ok(es.some(e=>e.positive&&res.answer.includes(e.source)));}const correct=res.answer.startsWith(words[lang][expected]);gains+=Number(correct&&simple!==expected);losses+=Number(!correct&&simple===expected);comparisons++;return res;}
 const first=assertion(a,b);await turn(first);assert.equal(Object.keys(state.claims).length,0,'consent');await ask('UNKNOWN');
 await turn(it?'Nel modello '+model+', '+a+' si appoggia a '+b+'; forse '+b+' si appoggia a '+z+'.':'In model '+model+', '+a+' relies on '+b+'; maybe '+b+' relies on '+z+'.',true);assert.equal(Object.keys(state.claims).length,0,'atomic rejection');
 await turn(first,true);assert.equal(Object.keys(state.claims).length,1);await ask('UNKNOWN');
 const second=assertion(b,mid??z,false,1);await turn(second,true);if(mid)await turn(assertion(mid,z),true);
 await ask('DERIVED');await ask('DERIVED',model,a,b);await ask('UNKNOWN','foreign');
 if(alternate){await turn(assertion(a,alternate,true),true);await turn(assertion(a,alternate,false,1),true);await ask('DERIVED');await turn(assertion(alternate,z),true);const neg=assertion(a,alternate,true);state=core.retractSourceFamily(state,{sourceFingerprint:sha(neg)},principal,session).state;}
 const before=JSON.stringify(state.claims),r=await turn(canonical+(it?' Senza la famiglia fonte ':' Without source family ')+sha(first)+'.'),cf=r.integration.epistemic_projection.counterfactual_revision;
 assert.equal(cf.outcome,alternate?'DERIVED':'UNKNOWN');assert.equal(cf.extra_proofs,1);proofs+=cf.extra_proofs;assert.equal(JSON.stringify(state.claims),before,'hypothetical mutation');assert.ok(r.answer.includes(it?'Nessuna fonte e stata realmente revocata.':'No source was actually revoked.'));if(alternate)assert.ok(r.answer.includes((it?'Percorso: ':'Path: ')+[a,alternate,z].join(' -> ')+'.'));
 const contrary=assertion(a,b,true);await turn(contrary,true);await ask(alternate?'DERIVED':'CONTESTED');
 state=core.retractSourceFamily(state,{sourceFingerprint:sha(first)},principal,session).state;await ask(alternate?'DERIVED':'UNKNOWN');await ask('DERIVED',model,b,mid??z);
 assert.equal(core.acquireDialogueKnowledge(state,first,{principal,session,now,remember:true}),null,'revoked family revival');
 state=core.retractSourceFamily(state,{sourceFingerprint:sha(contrary)},principal,session).state;await turn(assertion(a,b,false,1),true);await ask('DERIVED');
 return {turns,comparisons,gains,losses,proofs};
}
test('Foundations longitudinal AND witness',async()=>{
 const old=Object.entries(profile).map(([k])=>[k,process.env[k]]);try{Object.assign(process.env,profile);const results=[];for(const row of cases)for(const it of [false,true])results.push(await scenario(row,it));const totals=Object.fromEntries(Object.keys(results[0]).map(k=>[k,results.reduce((n,r)=>n+r[k],0)]));assert.equal(results.length,8);assert.ok(totals.gains>0);assert.equal(totals.losses,0);assert.equal(totals.proofs,8);console.log('FOUNDATIONS '+JSON.stringify(totals));}finally{for(const [k,v] of old)if(v===undefined)delete process.env[k];else process.env[k]=v;}
});
test('Foundations physical source lesions',()=>{
 const path=join(root,'src/core.mjs'),original=readFileSync(path,'utf8');const attacks=[['consent','if(remember!==true)return null;','if(false)return null;'],['abstraction',"const query=parsed?.kind==='QUERY'?parsed.query:text;","const query=text;"],['scope','if(!prefix||prefix[1].toLowerCase()!==model)continue;','if(!prefix)continue;'],['revision','if(excludeContrary&&(negative.get(key(e))??[]).length)continue;','if(false)continue;'],['hypothesis',"if(shadow)after=(residual=dialogueCompositionAnswer(query,shadow,now,revisionScope.witness?'WITNESS':true,replay)).projection.status;","if(shadow)after='DERIVED';"]];
 const run=file=>{const env={...process.env};delete env.NODE_TEST_CONTEXT;delete env.IKANT_FOUNDATIONS_TEST_CORE;if(file)env.IKANT_FOUNDATIONS_TEST_CORE=pathToFileURL(file).href;return spawnSync(process.execPath,['--test','--test-name-pattern=Foundations longitudinal AND witness',fileURLToPath(import.meta.url)],{env,encoding:'utf8',timeout:60000});};
 for(const [id,from,to] of [...attacks,['neutral','if(edges.length>128)return answer(\'UNKNOWN\');','if(128<edges.length)return answer(\'UNKNOWN\');']]){assert.equal(original.split(from).length,2,id);const green=run();assert.equal(green.status,0,green.stdout+green.stderr);const p=join(root,'src/.foundations-'+process.pid+'-'+id+'.mjs');try{writeFileSync(p,original.replace(from,()=>to),{flag:'wx'});execFileSync(process.execPath,['--check',p]);const red=run(p);if(id==='neutral')assert.equal(red.status,0,red.stdout+red.stderr);else assert.ok(!red.error&&red.status===1&&red.stdout.includes('AssertionError')&&/# fail [1-9]/.test(red.stdout),'SURVIVOR '+id+' '+red.stdout+red.stderr);}finally{unlinkSync(p);}assert.equal(run().status,0,id+' restoration');}assert.equal(readFileSync(path,'utf8'),original);console.log('FOUNDATIONS_PHYSICAL 5/5 neutral 1/1');
});
