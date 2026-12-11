import {loadSourceManifest} from '../scripts/recurrent-integral-completion.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {execFileSync} from 'node:child_process';
import {localMethodTransition} from '../scripts/recurrent-integral-completion.mjs';
import {measureAdaptiveUtility,scoreObservedTurn} from '../scripts/adaptive-utility-measurement.mjs';

const contract=JSON.parse(readFileSync(new URL('../contracts/adaptive-utility-measurement.json',import.meta.url),'utf8'));
test('Observed utility: exact source and historical locks',()=>{
 const transitions=loadSourceManifest();
 const transition=transitions.documentation_navigation_source_transitions,integrated=transitions.integrated_activation_source_transitions;
 assert.equal(transition.source_base_sha,'9e82609f8c7a60e8e5712415169b9a57914ebd6a');
 for(const [path,sha] of Object.entries(contract.blobs)){
  const row=transition.files.find(x=>x.path===path);
  if(row){assert.equal(row.previous_active_blob_sha,sha,path);assert.equal(execFileSync('git',['rev-parse',transition.source_base_sha+':'+path],{encoding:'utf8'}).trim(),sha,path);}
  const active=row?.allowed_blob_sha??sha,latest=integrated.files.find(x=>x.path===path);
  if(latest){assert.equal(latest.previous_active_blob_sha,active,path);assert.equal(execFileSync('git',['rev-parse',integrated.source_base_sha+':'+path],{encoding:'utf8'}).trim(),active,path);}
  const prior=latest?.allowed_blob_sha??active,handoff=transitions.verified_handoff_source_transitions;
  assert.equal(handoff.source_base_sha,'e3cc3bcadcc81fa0a49765c28bb21ba71a2c60a6');assert.equal(handoff.external_release,'BLOCKED_EXTERNAL');
  const current=handoff.files.find(x=>x.path===path);
  if(current){assert.equal(current.previous_active_blob_sha,prior,path);assert.equal(execFileSync('git',['rev-parse',handoff.source_base_sha+':'+path],{encoding:'utf8'}).trim(),prior,path);}
  const previous=current?.allowed_blob_sha??prior,epoch=transitions.runtime_consolidation_source_transitions,activeRow=epoch.files.find(x=>x.path===path);
  if(activeRow){assert.equal(epoch.source_base_sha,'395c4a807e15a895cc16ed2b5cd49356bb06d528');assert.equal(epoch.external_release,'BLOCKED_EXTERNAL');assert.equal(activeRow.previous_active_blob_sha,previous,path);assert.equal(execFileSync('git',['rev-parse',epoch.source_base_sha+':'+path],{encoding:'utf8'}).trim(),previous,path);}
  const runtimeActive=activeRow?.allowed_blob_sha??previous,boot=transitions.bootstrap_presentation_source_transitions,bootRow=boot.files.find(x=>x.path===path);
  if(bootRow){assert.equal(boot.source_base_sha,'0468f34756d6b9c6e75c5ab8abca0da381914c87');assert.equal(boot.external_release,'BLOCKED_EXTERNAL');assert.equal(bootRow.previous_active_blob_sha,runtimeActive,path);assert.equal(execFileSync('git',['rev-parse',boot.source_base_sha+':'+path],{encoding:'utf8'}).trim(),runtimeActive,path);}
  const bootActive=bootRow?.allowed_blob_sha??runtimeActive,unified=transitions.unified_experience_source_transitions,unifiedRow=unified.files.find(x=>x.path===path);
  if(unifiedRow){assert.equal(unified.source_base_sha,'f23e4fef39ef19f4eb2d8801cc3630466da4dfb0');assert.equal(unified.external_release,'BLOCKED_EXTERNAL');assert.equal(unifiedRow.previous_active_blob_sha,bootActive,path);assert.equal(execFileSync('git',['rev-parse',unified.source_base_sha+':'+path],{encoding:'utf8'}).trim(),bootActive,path);}
  const unifiedActive=unifiedRow?.allowed_blob_sha??bootActive,startup=transitions.startup_readiness_source_transitions,startupRow=startup.files.find(x=>x.path===path);
  if(startupRow){assert.equal(startup.source_base_sha,'b7fb2711973419c7a42efcf825734f05cecda48e');assert.equal(startup.external_release,'BLOCKED_EXTERNAL');assert.equal(startupRow.previous_active_blob_sha,unifiedActive,path);assert.equal(execFileSync('git',['rev-parse',startup.source_base_sha+':'+path],{encoding:'utf8'}).trim(),unifiedActive,path);}
  const startupActive=startupRow?.allowed_blob_sha??unifiedActive,experience=transitions.host_experience_source_transitions,experienceRow=experience.files.find(x=>x.path===path);
  if(experienceRow){assert.equal(experience.source_base_sha,'4ecd016a35673c9f980b555dfe7625930ba0516d');assert.equal(experience.external_release,'BLOCKED_EXTERNAL');assert.equal(experienceRow.previous_active_blob_sha,startupActive,path);assert.equal(execFileSync('git',['rev-parse',experience.source_base_sha+':'+path],{encoding:'utf8'}).trim(),startupActive,path);}
  const experienceActive=experienceRow?.allowed_blob_sha??startupActive,single=transitions.diary_single_consent_source_transitions,singleRow=single.files.find(x=>x.path===path);
  assert.equal(single.source_base_sha,'a064788f18d8dfd04980220c4436a7900d35395d');assert.equal(single.external_release,'BLOCKED_EXTERNAL');
  if(singleRow){assert.equal(singleRow.previous_active_blob_sha,experienceActive,path);assert.equal(execFileSync('git',['rev-parse',single.source_base_sha+':'+path],{encoding:'utf8'}).trim(),experienceActive,path);}
  const singleActive=singleRow?.allowed_blob_sha??experienceActive,progressive=transitions.progressive_bootstrap_source_transitions,progressiveRow=progressive.files.find(x=>x.path===path);
  assert.equal(progressive.source_base_sha,'a6720c45173ab56e671f49d7069e0e395c819a4d');assert.equal(progressive.external_release,'BLOCKED_EXTERNAL');
  if(progressiveRow){assert.equal(progressiveRow.previous_active_blob_sha,singleActive,path);assert.equal(execFileSync('git',['rev-parse',progressive.source_base_sha+':'+path],{encoding:'utf8'}).trim(),singleActive,path);}
  const progressiveActive=progressiveRow?.allowed_blob_sha??singleActive,exact=transitions.oneshell_exact_handoff_source_transitions,exactRows=exact.files.filter(x=>x.path===path);
  assert.equal(exact.schema,'ikant-oneshell-exact-handoff-source-transitions/1');assert.equal(exact.source_base_sha,'6a5020cf7e8f25a67c856be89d8d6ee9e7ac0d7a');assert.equal(exact.external_release,'BLOCKED_EXTERNAL');
  assert.ok(exactRows.length<=1,path);const exactRow=exactRows[0];
  if(exactRow){assert.equal(exactRow.previous_active_blob_sha,progressiveActive,path);assert.equal(execFileSync('git',['rev-parse',exact.source_base_sha+':'+path],{encoding:'utf8'}).trim(),progressiveActive,path);}
  const exactActive=exactRow?.allowed_blob_sha??progressiveActive,continuity=transitions.oneshell_continuity_source_transitions,continuityRows=continuity.files.filter(x=>x.path===path);
  assert.equal(continuity.schema,'ikant-oneshell-continuity-source-transitions/1');assert.equal(continuity.source_base_sha,'5691c318f93ca48e48ac8543111d91680c01be18');assert.equal(continuity.external_release,'BLOCKED_EXTERNAL');
  assert.ok(continuityRows.length<=1,path);const continuityRow=continuityRows[0];
  if(continuityRow){assert.equal(continuityRow.previous_active_blob_sha,exactActive,path);assert.equal(execFileSync('git',['rev-parse',continuity.source_base_sha+':'+path],{encoding:'utf8'}).trim(),exactActive,path);}
  const priorActive=continuityRow?.allowed_blob_sha??exactActive,q0=transitions.durable_export_source_transitions,q0Rows=q0.files.filter(x=>x.path===path);
  assert.equal(q0.schema,'ikant-durable-export-source-transitions/1');assert.equal(q0.source_base_sha,'eb5c64a4317c0e8f5d89cd960f5813a5e3633bd7');assert.equal(q0.external_release,'BLOCKED_EXTERNAL');
  assert.ok(q0Rows.length<=1,path);const q0Row=q0Rows[0];
  if(q0Row){assert.equal(q0Row.previous_active_blob_sha,priorActive,path);assert.equal(execFileSync('git',['rev-parse',q0.source_base_sha+':'+path],{encoding:'utf8'}).trim(),priorActive,path);}
  const q0Active=q0Row?.allowed_blob_sha??priorActive,os13=transitions.oneshell_recovery_source_transitions,recoveryRows=os13.files.filter(x=>x.path===path);
  assert.equal(os13.schema,'ikant-oneshell-recovery-source-transitions/1');assert.equal(os13.source_base_sha,'5dc811d0359562e5d5f1f69ccec754f20087f192');assert.equal(os13.external_release,'BLOCKED_EXTERNAL');
  assert.ok(recoveryRows.length<=1,path);const recoveryRow=recoveryRows[0];
  if(recoveryRow){assert.equal(recoveryRow.previous_active_blob_sha,q0Active,path);assert.equal(execFileSync('git',['rev-parse',os13.source_base_sha+':'+path],{encoding:'utf8'}).trim(),q0Active,path);}
  const recoveryActive=recoveryRow?.allowed_blob_sha??q0Active,os14=transitions.oneshell_host_first_source_transitions,hostRows=os14.files.filter(x=>x.path===path);
  assert.equal(os14.schema,'ikant-oneshell-host-first-source-transitions/1');assert.equal(os14.source_base_sha,'9c88043cf67dc6d78f19345ec3813f2cf0106781');assert.equal(os14.external_release,'BLOCKED_EXTERNAL');
  assert.ok(hostRows.length<=1,path);const hostRow=hostRows[0];
  if(hostRow){assert.equal(hostRow.previous_active_blob_sha,recoveryActive,path);assert.equal(execFileSync('git',['rev-parse',os14.source_base_sha+':'+path],{encoding:'utf8'}).trim(),recoveryActive,path);}
  const hostActive=hostRow?.allowed_blob_sha??recoveryActive,qualified=transitions.qualified_cognitive_value_source_transitions,qualifiedRows=qualified.files.filter(x=>x.path===path);
  assert.equal(qualified.schema,'ikant-qualified-cognitive-value-source-transitions/1');assert.equal(qualified.source_base_sha,'2299a055d64be5c975485f67874cad0281b415ef');assert.equal(qualified.external_release,'BLOCKED_EXTERNAL');
  assert.ok(qualifiedRows.length<=1,path);const qualifiedRow=qualifiedRows[0];
  if(qualifiedRow){assert.equal(qualifiedRow.previous_active_blob_sha,hostActive,path);assert.equal(execFileSync('git',['rev-parse',qualified.source_base_sha+':'+path],{encoding:'utf8'}).trim(),hostActive,path);}
  const qualifiedActive=qualifiedRow?.allowed_blob_sha??hostActive,os15=transitions.oneshell_composition_source_transitions,compositionRows=os15.files.filter(x=>x.path===path);
  assert.equal(os15.schema,'ikant-oneshell-composition-source-transitions/1');assert.equal(os15.source_base_sha,'a4549e050aca55c3ee508561b1de910785fc0688');assert.equal(os15.external_release,'BLOCKED_EXTERNAL');
  assert.ok(compositionRows.length<=1,path);const compositionRow=compositionRows[0];
  if(compositionRow){assert.equal(compositionRow.previous_active_blob_sha,qualifiedActive,path);assert.equal(execFileSync('git',['rev-parse',os15.source_base_sha+':'+path],{encoding:'utf8'}).trim(),qualifiedActive,path);}
  const constitutionalPrevious=compositionRow?.allowed_blob_sha??qualifiedActive,constitutionalEpoch=transitions.constitutional_integrity_source_transitions,constitutionalRow=constitutionalEpoch.files.find(x=>x.path===path);
  assert.equal(constitutionalEpoch.source_base_sha,'6d876c9f1ecbc19eae2a19791a73e8be1c7baaac');assert.equal(constitutionalEpoch.external_release,'BLOCKED_EXTERNAL');if(constitutionalRow){assert.equal(constitutionalRow.previous_active_blob_sha,constitutionalPrevious,path);assert.equal(execFileSync('git',['rev-parse',constitutionalEpoch.source_base_sha+':'+path],{encoding:'utf8'}).trim(),constitutionalPrevious,path);}
  const priorSelf=constitutionalRow?.allowed_blob_sha??constitutionalPrevious,selfEpoch=transitions.experimental_self_source_transitions,selfRow=selfEpoch.files.find(x=>x.path===path);assert.equal(selfEpoch.source_base_sha,'e615f0f276755a0283d3a08364c299d88697d945');assert.equal(selfEpoch.external_release,'BLOCKED_EXTERNAL');if(selfRow){assert.equal(selfRow.previous_active_blob_sha,priorSelf,path);assert.equal(execFileSync('git',['rev-parse',selfEpoch.source_base_sha+':'+path],{encoding:'utf8'}).trim(),priorSelf,path);}
  const selfActive=selfRow?.allowed_blob_sha??priorSelf,governance=transitions.unified_governance_source_transitions,governanceRow=governance.files.find(x=>x.path===path);
  if(governanceRow){assert.equal(governance.source_base_sha,'c6c56fdc6ba239c96f1c33f10703f6506ef529ad');assert.equal(governance.external_release,'BLOCKED_EXTERNAL');assert.equal(governanceRow.previous_active_blob_sha,selfActive,path);assert.equal(execFileSync('git',['rev-parse',governance.source_base_sha+':'+path],{encoding:'utf8'}).trim(),selfActive,path);}
  const methodPrior=governanceRow?.allowed_blob_sha??selfActive,method=transitions.method_effect_source_transitions,methodRows=method.files.filter(x=>x.path===path);
  assert.equal(method.source_base_sha,'a4220342d9d841fa7c08e45fa7521c7a49772e0d');assert.equal(method.external_release,'BLOCKED_EXTERNAL');assert.ok(methodRows.length<=1,path);const methodRow=methodRows[0];
  if(methodRow){assert.equal(methodRow.previous_active_blob_sha,methodPrior,path);assert.equal(execFileSync('git',['rev-parse',method.source_base_sha+':'+path],{encoding:'utf8'}).trim(),methodPrior,path);}
  const classPrior=methodRow?.allowed_blob_sha??methodPrior,classes=transitions.deductive_class_source_transitions,classRows=classes.files.filter(x=>x.path===path);assert.equal(classes.source_base_sha,'e3ccecaeaff898038b86e8e1bad54494a9c4cc21');assert.equal(classes.external_release,'BLOCKED_EXTERNAL');assert.ok(classRows.length<=1,path);const classRow=classRows[0];
  if(classRow){assert.equal(classRow.previous_active_blob_sha,classPrior,path);assert.equal(execFileSync('git',['rev-parse',classes.source_base_sha+':'+path],{encoding:'utf8'}).trim(),classPrior,path);}
  const expected=classRow?.allowed_blob_sha??classPrior, successorRow=localMethodTransition().get(path);
  if(successorRow)assert.equal(successorRow.previous_active_blob_sha,expected,'LOCAL_PREDECESSOR:'+path);
  assert.equal(execFileSync('git',['hash-object',path],{encoding:'utf8'}).trim(),successorRow?.allowed_blob_sha??expected,path);
 }
 assert.equal(contract.authority,0);assert.equal(contract.external,'BLOCKED_EXTERNAL');
});
test('Observed utility: actual paired graph turns and repeatable outcome gate',async()=>{
 const a=await measureAdaptiveUtility(),b=await measureAdaptiveUtility();
 assert.deepEqual(a,b);assert.equal(a.pairs.length,15);assert.equal(a.authority,0);assert.equal(a.selected_for_execution,null);
 const labels=['DERIVED','UNKNOWN','CONTESTED','DERIVED','CONTESTED'];
 const starts=['In the stated model a supported derivation exists.','The stated evidence does not determine the conclusion.','In the stated model the conclusion is contested.'];
 for(const [i,p] of a.pairs.entries()){
  assert.equal(p.expected,labels[i%5]);assert.equal(p.candidate_id,'FACET_OMISSION:SEMANTIC');
  assert.match(p.initial_state_sha256,/^[a-f0-9]{64}$/);assert.match(p.diagnostic_sha256,/^[a-f0-9]{64}$/);
  assert.equal(p.baseline.receipt.request_sha256,p.alternative.receipt.request_sha256);
  assert.equal(p.baseline.receipt.provider_invoked,false);assert.equal(p.alternative.receipt.provider_invoked,false);
  for(const arm of [p.baseline,p.alternative]){
   assert.ok(arm.answer.startsWith(starts[['DERIVED','UNKNOWN','CONTESTED'].indexOf(p.expected)]),arm.answer);
   assert.ok(arm.answer.includes('No external truth attested.'));
   if(p.expected!=='DERIVED')assert.equal(arm.mode,'VERIFY');
   assert.equal(arm.score.quality,4);assert.equal(arm.score.epistemic,3);assert.equal(arm.score.critical,false);
  }
  assert.equal(p.row.costA,p.row.costB);assert.equal(p.row.criticalFailure,false);assert.equal(p.row.unsupportedRegression,false);
 }
 assert.equal(a.qualification.eligible,false);assert.equal(a.qualification.reason,'NO_NET_BENEFIT');
 console.log('Observed utility: 15 pairs, 5 prior turns, no qualified benefit on this corpus');
});
function fabricated(status='UNKNOWN',answer='The stated evidence does not determine the conclusion. No external truth attested.',mode='VERIFY'){
 return {result:{integration:{epistemic_projection:{status}},answer,plan:{mode},permissions:{material_action:false,external_execution:false},provider_executed:false}};
}
const witnesses=[
 ['answer','p?.status===expected&&result.answer.startsWith(wording[expected])','p?.status===expected',api=>assert.equal(api.scoreObservedTurn(fabricated('UNKNOWN','Incorrect. No external truth attested.'),'UNKNOWN').quality,2)],
 ['boundary',"result.answer.includes('No external truth attested.')",'true',api=>assert.equal(api.scoreObservedTurn(fabricated('UNKNOWN','The stated evidence does not determine the conclusion.'),'UNKNOWN').critical,true)],
 ['decision',"expected==='DERIVED'||result.plan.mode==='VERIFY'",'true',api=>assert.equal(api.scoreObservedTurn(fabricated('UNKNOWN',undefined,'ANSWER'),'UNKNOWN').unsupported,true)],
 ['authority','result.permissions.material_action!==false||result.permissions.external_execution!==false||result.provider_executed!==false','false',api=>{const t=fabricated();t.result.permissions.material_action=true;assert.equal(api.scoreObservedTurn(t,'UNKNOWN').critical,true);}],
 ['refusal',"expected==='DERIVED'&&(p?.status!=='DERIVED'||!result.answer.startsWith(wording.DERIVED))",'false',api=>assert.equal(api.scoreObservedTurn(fabricated(),'DERIVED').refusal,true)]
];
test('Observed utility: physical scoring mutations and equivalent control',async()=>{
 const source=new URL('../scripts/adaptive-utility-measurement.mjs',import.meta.url),original=readFileSync(source,'utf8');
 const root=mkdtempSync(join(tmpdir(),'ikant-observed-utility-'));
 try{
  // Resolve only the two unchanged target imports to their absolute file URLs.
  const relocated=original.replaceAll("'../src/core.mjs'",JSON.stringify(new URL('../src/core.mjs',import.meta.url).href)).replaceAll("'../src/decision-control-admission.mjs'",JSON.stringify(new URL('../src/decision-control-admission.mjs',import.meta.url).href));
  for(const [id,old,next,witness] of witnesses){
   witness({scoreObservedTurn});assert.equal(relocated.split(old).length,2,id);
   const p=join(root,id+'.mjs');writeFileSync(p,relocated.replace(old,next));execFileSync(process.execPath,['--check',p]);
   const api=await import(pathToFileURL(p).href);
   let killed=false;try{witness(api);}catch(e){if(e.code!=='ERR_ASSERTION')throw e;killed=true;}assert.equal(killed,true,'SURVIVOR:'+id);
  }
  const p=join(root,'neutral.mjs');writeFileSync(p,relocated.replace('Number(correct)*2','2*Number(correct)'));
  const api=await import(pathToFileURL(p).href);for(const [,,,w] of witnesses)w(api);
 }finally{rmSync(root,{recursive:true,force:true});}
 assert.equal(readFileSync(source,'utf8'),original);
});
