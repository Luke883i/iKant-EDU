import {loadSourceManifest,resolveEngineeringPin} from '../scripts/recurrent-integral-completion.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,mkdtempSync,rmSync} from 'node:fs';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
const file=new URL('../contracts/counterfactual-epistemic-revision.json',import.meta.url);
const read=p=>JSON.parse(readFileSync(p,'utf8'));
const blob=p=>{const b=readFileSync(new URL(p,import.meta.url));return createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex');};
const ROOT=fileURLToPath(new URL('../',import.meta.url));
const historical=(head,path)=>execFileSync('git',['rev-parse',head+':'+path],{cwd:ROOT,encoding:'utf8'}).trim();
const reflectionPath='test/recurrent-reflection.test.mjs';
function validateReflectionSuccessor(c,transition,exact=exactTransition()){
 assert.equal(transition.source_base_sha,'a56d9d41ede240543447bb9792e5c7af6c23f253');assert.equal(transition.external_release,'BLOCKED_EXTERNAL');
 const rows=transition.files.filter(r=>r.path===reflectionPath);assert.equal(rows.length,1);
 assert.equal(rows[0].previous_active_blob_sha,c.predecessor.native_reflection_test_blob);
 assert.equal(rows[0].allowed_blob_sha,historical('6a5020cf7e8f25a67c856be89d8d6ee9e7ac0d7a',reflectionPath));
 assert.equal(exact.schema,'ikant-oneshell-exact-handoff-source-transitions/1');assert.equal(exact.source_base_sha,'6a5020cf7e8f25a67c856be89d8d6ee9e7ac0d7a');assert.equal(exact.external_release,'BLOCKED_EXTERNAL');
 const active=exact.files.filter(r=>r.path===reflectionPath);assert.equal(active.length,1);
 assert.equal(active[0].previous_active_blob_sha,rows[0].allowed_blob_sha);assert.equal(active[0].previous_active_blob_sha,historical(exact.source_base_sha,reflectionPath));
 assert.equal(active[0].allowed_blob_sha,historical('ab65929a5e55113ba5f3988501797da2c56f5ee1',reflectionPath));
 assert.equal(resolveEngineeringPin(loadSourceManifest(),reflectionPath,active[0].allowed_blob_sha,ROOT),blob('./recurrent-reflection.test.mjs'));
}
const transitions=()=>loadSourceManifest();
const transition=()=>transitions().integrated_activation_source_transitions;
const exactTransition=()=>transitions().oneshell_exact_handoff_source_transitions;
function validate(c){
 assert.equal(c.schema,'ikant-counterfactual-epistemic-revision/1');
 assert.equal(c.status,'DEFERRED_SEED_NOT_IMPLEMENTED');assert.equal(c.logic,'AND');assert.equal(c.authority,0);assert.equal(c.global_acceptance,false);
 assert.deepEqual(c.activation,{implemented:false,enabled:false,future_default:'OFF',auto_admission:false,future_pr_created:false});
 assert.deepEqual(c.budget,{new_runtime_modules:0,new_executives:0,new_writers:0,new_providers:0,new_persisted_fields:0,extra_full_turns:0,extra_provider_calls:0,extra_scoped_proofs_max:1});
 assert.equal(c.predecessor.pr,88);assert.equal(c.predecessor.base,'c0c7f80a9629aeed9ce9cf989550029b22b6798b');
 assert.equal(c.predecessor.core_blob,execFileSync('git',['rev-parse','220763f0860d4e75422291bb6ad2563639e6079e:src/core.mjs'],{cwd:fileURLToPath(new URL('../',import.meta.url)),encoding:'utf8'}).trim());assert.equal(c.predecessor.native_reflection_test_blob,historical('220763f0860d4e75422291bb6ad2563639e6079e',reflectionPath));assert.equal(c.predecessor.native_reflection_test_blob,historical(transition().source_base_sha,reflectionPath));validateReflectionSuccessor(c,transition());
 assert.equal(c.owners.turn,'src/core.mjs::cognitiveTurn');assert.equal(c.owners.writer,'src/store.mjs::StateVault');assert.match(c.owners.proof,/scopedDialogueDecision \/ dialogueCompositionAnswer/);assert.match(c.owners.hypothesis,/isolated hypothetical state/);
 assert.deepEqual(Object.keys(c.outcomes).sort(),['CONTESTED','DERIVED','NOT_QUALIFIABLE','UNKNOWN']);assert.match(c.outcomes.UNKNOWN,/not falsity/);
 assert.deepEqual(c.leaves.map(x=>x.id),['S','K','V','R','T','C','X','N_E_D_O_A']);
 for(const x of c.leaves){assert.equal(x.status,x.kind==='EXTERNAL'?'BLOCKED_EXTERNAL':'NOT_RUN');assert.ok(x.oracle.length>30&&x.falsifier.length>20);}
 assert.deepEqual(c.inheritance,{cri_full:['S','K','T','R','C','V','X','N','O','A','E','D'],canonical_first_open:'K1.REVIEW',canonical_roadmap_changed:false});
 assert.match(c.next_action,/no successor PR now/);assert.match(c.rollback,/no state migration/);
}
test('Counterfactual epistemic revision seed: deferred, exact owners and no admission',()=>validate(read(file)));
test('Counterfactual epistemic revision seed: physical contract mutations rejected and neutral preserved',()=>{
 const dir=mkdtempSync(join(tmpdir(),'ikant-seed-')),p=join(dir,'seed.json'),before=readFileSync(file);
 const changes=[c=>c.authority=1,c=>c.activation.enabled=true,c=>c.activation.future_pr_created=true,c=>c.budget.extra_full_turns=1,c=>c.budget.new_writers=1,c=>c.budget.extra_scoped_proofs_max=2,c=>c.outcomes.UNKNOWN='False',c=>c.leaves.splice(2,1),c=>c.leaves[0].status='PASS_SCOPED',c=>c.predecessor.core_blob='0'.repeat(40),c=>c.predecessor.native_reflection_test_blob='0'.repeat(40),c=>c.inheritance.canonical_first_open='CLOSED'];
 try{for(const change of changes){const c=read(file);change(c);writeFileSync(p,JSON.stringify(c));assert.throws(()=>validate(read(p)),assert.AssertionError);}
 writeFileSync(p,JSON.stringify(read(file),null,4));validate(read(p));assert.deepEqual(readFileSync(file),before);
 }finally{rmSync(dir,{recursive:true,force:true});}
});

test('Reflection successor: current bytes and historical predecessor are independent obligations',()=>{
 const c=read(file),t=transition();validateReflectionSuccessor(c,t);
 for(const edit of [x=>x.external_release='AUTHORIZED',x=>x.source_base_sha='0'.repeat(40),x=>x.files.find(r=>r.path===reflectionPath).previous_active_blob_sha='0'.repeat(40),x=>x.files.find(r=>r.path===reflectionPath).allowed_blob_sha='0'.repeat(40),x=>x.files.push(x.files.find(r=>r.path===reflectionPath))]){const bad=structuredClone(t);edit(bad);assert.throws(()=>validateReflectionSuccessor(c,bad),assert.AssertionError);}
 const exact=exactTransition();
 for(const edit of [x=>x.external_release='AUTHORIZED',x=>x.source_base_sha='0'.repeat(40),x=>x.files.find(r=>r.path===reflectionPath).previous_active_blob_sha='0'.repeat(40),x=>x.files.find(r=>r.path===reflectionPath).allowed_blob_sha='0'.repeat(40),x=>x.files.push(x.files.find(r=>r.path===reflectionPath)),x=>x.files=x.files.filter(r=>r.path!==reflectionPath)]){const bad=structuredClone(exact);edit(bad);assert.throws(()=>validateReflectionSuccessor(c,t,bad),assert.AssertionError);}
});
