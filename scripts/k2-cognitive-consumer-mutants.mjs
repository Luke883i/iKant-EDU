#!/usr/bin/env node
// Physical lesions to the live source with separately green native preimages and red counterexamples.
import {readFileSync,writeFileSync,mkdtempSync,cpSync,mkdirSync,rmSync} from 'node:fs';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {fileURLToPath} from 'node:url';
import {spawnSync} from 'node:child_process';
const root=fileURLToPath(new URL('..',import.meta.url));
const mutations=[
 ['active_delta_disabled',"if(ablateCognitiveDelta||!Array.isArray(state.cognitiveDeltas)||","if(true||!Array.isArray(state.cognitiveDeltas)||",'K24 02'],
 ['unrelated_claim_contamination',"return c&&mention.includes(norm(c.statement).toLowerCase());","return c&&true;",'K24 06'],
 ['action_authority_gate_disabled',"if(frame.action_requested||frame.stale_sources||\n    frame.needs.some(x=>['EXPLICIT_AUTHORIZATION_FOR_MATERIAL_ACTION','MISSING_MEDIA_INPUT',\n      'SENSOR_SEMANTICS_NOT_VERIFIED','FRESH_SOURCE'].includes(x)))return null;","if(false)return null;",'K24 10'],
 ['tampered_source_admitted',"validateState(state,scope[0],scope[1]);","if(false)validateState(state,scope[0],scope[1]);",'K24 12'],
 ['abstention_dropped',"if(delta.next==='AWAIT_BETTER_EVIDENCE')return 'ABSTAIN';","if(delta.next==='AWAIT_BETTER_EVIDENCE')return 'VERIFY';",'K24 03'],
 ['explicit_revision_dropped',"?'REVISE':'VERIFY';","?'VERIFY':'VERIFY';",'K24 04'],
 ['alignment_truth_promoted',"if(delta.next==='REPORTED_ALIGNMENT_NOT_TRUTH')return 'VERIFY';","if(delta.next==='REPORTED_ALIGNMENT_NOT_TRUTH')return 'ANSWER';",'K24 05'],
 ['policy_effect_masked',"if(proposedMode!==null && proposedMode!==mode){","if(false){",'K24 02'],
 ['policy_writer_ignored',"control.mode=proposedMode;","control.mode=mode;",'K24 02'],
 ['broken_same_state_lesion',"const lesion=evaluateCausalLesion(input,{ablateCognitiveDelta:true});","const lesion=evaluateCausalLesion(input,{ablateCognitiveDelta:false});",'K24 07'],
 ['turn_does_not_consume',"const baselineControl=evaluateCausalLesion(input,{ablateReticulum,ablateFaculties,ablateCognitiveDelta});","const baselineControl=evaluateCausalLesion(input,{ablateReticulum,ablateFaculties,ablateCognitiveDelta:true});",'K24 02'],
 ['abstention_text_missing',"plan.mode==='ABSTAIN'?","plan.mode==='ANSWER'?",'K24 03'],
 ['revision_text_missing',"plan.mode==='REVISE'?","plan.mode==='ANSWER'?",'K24 04'],
 ['provider_mode_masked',"mode:plan.mode,steps:plan.decomposition","mode:'ANSWER',steps:plan.decomposition",'K24 11'],
 ['false_delta_issuer',"external_truth:false,material_action_authorized:false,mode_before:mode","external_truth:true,material_action_authorized:false,mode_before:mode",'K24 16']
];
const run=(dir,oracle)=>spawnSync(process.execPath,['--test','--test-name-pattern',oracle,'test/k2-cognitive-consumer.test.mjs'],
 {cwd:dir,encoding:'utf8',timeout:25000,maxBuffer:2000000});
const syntax=dir=>spawnSync(process.execPath,['--check','src/core.mjs'],{cwd:dir,encoding:'utf8',timeout:8000});
const tmp=mkdtempSync(join(tmpdir(),'ikant-k24-physical-')),results=[];
try{
 for(const [id,before,after,oracle] of mutations){
  const dir=join(tmp,id);mkdirSync(dir,{recursive:true});
  for(const folder of ['src','test'])cpSync(join(root,folder),join(dir,folder),{recursive:true});
  for(const file of ['ontology.json','package.json'])cpSync(join(root,file),join(dir,file));
  const path=join(dir,'src/core.mjs'),source=readFileSync(path,'utf8');
  if(source.split(before).length!==2){results.push({id,status:'INVALID_MUTATION_ANCHOR'});continue;}
  const green=run(dir,oracle);
  if(green.error||green.status!==0||!/# pass [1-9]/.test(green.stdout)){
   results.push({id,status:'INVALID_POSITIVE_PREIMAGE',exit:green.status,stderr:green.stderr?.slice(0,300)});continue;
  }
  writeFileSync(path,source.replace(before,after));
  if(syntax(dir).status!==0){results.push({id,status:'INVALID_MUTANT_SYNTAX'});continue;}
  const red=run(dir,oracle);
  results.push({id,status:red.status!==0&&/# fail [1-9]/.test(red.stdout)?'KILLED':'SURVIVED',
   oracle,exit:red.status});
 }
}finally{rmSync(tmp,{force:true,recursive:true});}
const killed=results.filter(x=>x.status==='KILLED').length;
console.log('K24_PHYSICAL_RESULTS='+JSON.stringify({schema:'ikant-k24-physical/1',
 total:mutations.length,killed,results}));
if(killed!==mutations.length)process.exitCode=1;
