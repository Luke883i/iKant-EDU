// Authored finite contrast set. Not an independent or hidden scientific corpus.
import assert from 'node:assert/strict';
import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {execFileSync,spawnSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import * as candidate from '../src/core.mjs';
const BASE='4c0ff5061da2d734be3dde8fde38f24a9defb218';
const source=execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim();
const dir=mkdtempSync(join(tmpdir(),'ikant-semantic-base-'));
const oldMode=process.env.IKANT_FOCUS_MODE;
const sha=x=>createHash('sha256').update(x).digest('hex');
try{
 assert.equal(execFileSync('git',['rev-parse',BASE+'^{commit}'],{encoding:'utf8'}).trim(),BASE);
 const archive=execFileSync('git',['archive',BASE,'src','ontology.json'],{maxBuffer:10*1024*1024});
 const unpack=spawnSync('tar',['-xf','-','-C',dir],{input:archive});
 assert.equal(unpack.status,0);
 const baseline=await import(pathToFileURL(join(dir,'src/core.mjs')).href);
 process.env.IKANT_FOCUS_MODE='SHADOW';
 const families=[
  ['Project','Progetto','has liquidity risk','rischia una carenza di cassa','faces cash shortfall risk','does not have liquidity risk'],
  ['Service','Servizio','is available','è operativo','is operational','is not available'],
  ['Account','Conto','has revoked access',"ha ritirato l'accesso",'has withdrawn access',"non ha revocato l'accesso"]
 ];
 const entities=['helix','aurora','mistral','saffron'];
 const results={A:{tp:0,tn:0,fp:0,fn:0},B:{tp:0,tn:0,fp:0,fn:0},C:{tp:0,tn:0,fp:0,fn:0}};
 const cases=[];let turns=0,modeChanges=0;
 const words=s=>new Set(s.toLowerCase().match(/[\p{L}\p{N}-]+/gu)??[]);
 // Fixed lexical Jaccard >= 0.6. A simple comparator, not a competent RAG baseline.
 const simple=(a,b)=>{const x=words(a),y=words(b);return [...x].filter(k=>y.has(k)).length/new Set([...x,...y]).size>=.6;};
 const predict=(api,s,q)=>['LOCAL_EXACT_MATCH_NOT_AUTHORIZED','LOCAL_SEMANTIC_CANDIDATE_NOT_AUTHORIZED'].includes(api.deriveSelfLens(s,{principal:'comparison',session:'one',now:'2026-11-30T12:00:00.000Z',focusClaimId:'target',query:q}).focus.status);
 const count=(arm,pred,truth)=>results[arm][truth?(pred?'tp':'fn'):(pred?'fp':'tn')]++;
 for(const [en,it,statement,translated,synonym,negative] of families)for(const id of entities){
  const claim=en+' '+id+' '+statement;
  const rows=[[claim,true],[it+' '+id+' '+translated,true],[en+' '+id+' '+synonym,true],
   [en+' foreign-'+id+' '+statement,false],[en+' '+id+' '+negative,false],['Not '+claim,false],[claim+' yesterday',false]];
  const options={principal:'comparison',session:'one',now:'2026-11-30T12:00:00.000Z'};
  const seed=api=>api.addEvidence(api.initialState(options.principal,options.session),{claimId:'target',statement:claim,sourceId:'src',sourceType:'document',sourceBody:'Local comparison fixture '+id},options.principal,options.session).state;
  const sa=seed(baseline),sc=seed(candidate);
  for(const [q,truth] of rows){
   const pa=predict(baseline,sa,q),pb=simple(claim,q),pc=predict(candidate,sc,q);
   count('A',pa,truth);count('B',pb,truth);count('C',pc,truth);
   const a=await baseline.cognitiveTurn({...options,text:q,state:structuredClone(sa)});
   const c=await candidate.cognitiveTurn({...options,text:q,state:structuredClone(sc)});
   turns+=2;
   if(a.result.plan.mode!==c.result.plan.mode)modeChanges++;
   assert.equal(candidate.verifyLocalTurnReceipt({...c,text:q,principal:options.principal,session:options.session}),true);
   cases.push({family:en,entity:id,q,truth,pa,pb,pc});
  }
 }
 const report={schema:'ikant-semantic-finite-comparison/1',source,baseline:BASE,roots:families.length*entities.length,cases:cases.length,actual_core_turns:turns,arms:results,unapproved_mode_changes:modeChanges,case_digest:sha(JSON.stringify(cases)),independent_natural_tasks:0,scientific_winner:'NOT_ATTESTED',scope:'AUTHORED_CLOSED_GRAMMAR_FOCUS_CLASSIFICATION'};
 console.log(JSON.stringify(report));
 assert.equal(results.C.fp,0);assert.equal(results.C.fn,0);assert.equal(modeChanges,0);
}finally{if(oldMode===undefined)delete process.env.IKANT_FOCUS_MODE;else process.env.IKANT_FOCUS_MODE=oldMode;rmSync(dir,{recursive:true,force:true});}
