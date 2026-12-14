import {loadSourceManifest,resolveEngineeringPin} from '../scripts/recurrent-integral-completion.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {execFileSync,spawnSync} from 'node:child_process';
import {cpSync,mkdirSync,mkdtempSync,readFileSync,writeFileSync,rmSync} from 'node:fs';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';
const root=fileURLToPath(new URL('../',import.meta.url));
const sha=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex');
const expected='da108e0519a1b5c27d3dcb6efdea719a819e3b1fe59cf384d9705b40d3919104';
test('F05 bounded longitudinal primitive oracle and native feedback witnesses',()=>{
 const dir=mkdtempSync(join(tmpdir(),'ikant-f05-longitudinal-'));
 try{const out=join(dir,'out.json');execFileSync(process.execPath,[join(root,'scripts/f05-longitudinal-lab.mjs'),out,'--quick'],{cwd:root,timeout:60000});const r=JSON.parse(readFileSync(out,'utf8'));assert.equal(r.transitions,1000);assert.equal(r.oracleMismatches,0);assert.equal(r.nativeRows.reduce((n,x)=>n+x.calls,0),84);assert.ok(r.nativeRows.every(x=>JSON.stringify(x.review)==='[true,false,false,false]'));}finally{rmSync(dir,{recursive:true,force:true});}
});
test('F05 frozen scoped graph duties and physical contraction falsifiers',()=>{
 const dir=mkdtempSync(join(tmpdir(),'ikant-f05-frozen-'));
 try{const out=join(dir,'out.json'),script='scripts/f05-contraction-baseline.mjs';execFileSync(process.execPath,[join(root,script),out],{cwd:root,timeout:60000});const r=JSON.parse(readFileSync(out,'utf8'));assert.equal(sha(r),expected);assert.equal(r.calls,160);assert.equal(r.proofLosses,32);assert.equal(r.rows.filter(x=>x.arms.ON.answer===x.arms.OFF.answer).length,48);
  cpSync(join(root,'src'),join(dir,'src'),{recursive:true});for(const name of ['ontology.json','package.json'])cpSync(join(root,name),join(dir,name));mkdirSync(join(dir,'scripts'));cpSync(join(root,script),join(dir,script));
  const path=join(dir,'src/core.mjs'),source=readFileSync(path,'utf8'),proof="witness:process.env.IKANT_COGNITIVE_UTILITY_MODE==='ON'",scope='if(!prefix||prefix[1].toLowerCase()!==model)continue;';
  for(const [id,from,to,pass] of [['proof-off',proof,'witness:false',false],['foreign-scope',scope,'if(!prefix)continue;',false],['neutral',proof,"witness:'ON'===process.env.IKANT_COGNITIVE_UTILITY_MODE",true]]){
   assert.equal(source.split(from).length,2,id);writeFileSync(path,source.replace(from,to));const child=spawnSync(process.execPath,[join(dir,script),out],{cwd:dir,encoding:'utf8',timeout:60000});assert.equal(child.error,undefined,id);assert.equal(child.status,pass?0:1,id+' '+child.stderr);if(pass)assert.equal(sha(JSON.parse(readFileSync(out,'utf8'))),expected);else assert.match(child.stderr,/ERR_ASSERTION/,id);
  }
  assert.equal(readFileSync(join(root,'src/core.mjs'),'utf8'),source);
 }finally{rmSync(dir,{recursive:true,force:true});}
});

// Development completion is a scoped delivery disposition, not a way to
// convert negative scientific evidence, a pending CI or missing history to PASS.
// The two native tests above independently exercise the measured baseline.
function verifyScopedDevelopmentStop(s,c,pins){
 const v=c.roadmap_alignment.convergence;
 assert.equal(s.schema,'ikant-f05-development-stop/1');
 assert.equal(s.scope,'SCOPED_DEVELOPMENT_DELIVERY_ONLY');
 assert.equal(s.status,'STOP_CANDIDATE');assert.equal(s.canonical_f05,'OPEN');assert.equal(s.canonical_next,'F05');assert.equal(v.active_route.phases.find(p=>p.id==='F05').status,'OPEN');
 assert.equal(s.permitted_next,'F06_READ_ONLY_PREPARATION');assert.equal(s.authority,0);assert.equal(s.external,'BLOCKED_EXTERNAL');
 for(const k of ['release','adaptive_admission','deletion'])assert.equal(s[k],'NOT_AUTHORIZED',k);
 assert.equal(s.merge,'OWNER_REVIEW_REQUIRED');assert.equal(s.ci,'EXACT_FINAL_HEAD_ALL_REQUIRED_WORKFLOWS_SUCCESS_NOT_SELF_ATTESTED');
 assert.equal(s.source_base,'e3ccecaeaff898038b86e8e1bad54494a9c4cc21');assert.deepEqual(s.pins,pins);
 assert.deepEqual(s.baseline,{pairs:80,turns:160,exact_answers:48,required_proofs_lost_if_disabled:32,state_matches:80,digest:expected,negative_lesions:2,neutral_controls:1});
 assert.deepEqual(s.criteria.map(x=>x.id),['D1','D2','D3','D4','D5','D6','D7']);assert.ok(s.criteria.every(x=>typeof x.criterion==='string'&&x.criterion.length>=30));
 const h=s.historical_campaign;assert.equal(h.scope,'NATIVE_TRANSITIONS_SIMULATED_LOSS_NOT_INDEPENDENT_UTILITY');assert.equal(h.transitions,10000000);assert.equal(h.holdout,1000000);assert.equal(h.mirror_mismatches,0);assert.equal(h.native_turns,168);assert.equal(h.disposition,'NO_ADAPTIVE_PROMOTION');
 for(const k of ['bundle_sha256','holdout_sha256','baseline_sha256'])assert.match(h[k],/^[a-f0-9]{64}$/);
 const leaves=[...v.integration_qualification.leaves,...v.integration_qualification.semantic_audit.leaves,...v.interdomain_qualification.leaves,...v.economy_qualification.leaves,...v.settlement_qualification.leaves];
 assert.deepEqual(s.residuals.map(x=>x.id),v.operational_exit.residual);
 for(const x of s.residuals){const a=leaves.find(r=>r.id===x.id);assert.ok(a);assert.equal(x.status,a.status);assert.equal(x.owner,a.owner??'contracts/canonical-roadmap.json');assert.ok(typeof x.reopen==='string'&&x.reopen.length>=50);}
 return true;
}
test('F05 scoped delivery stop retains scientific AND and refuses false authority',()=>{
 const read=p=>JSON.parse(readFileSync(join(root,p),'utf8')),c=read('contracts/canonical-roadmap.json'),packet=read('contracts/roadmap-reconciliation.json'),s=packet.f05_development_stop;
 const historical=JSON.parse(execFileSync('git',['show','1ece6d3147c53e83e62b5e3df3d4cb603597f0b6:contracts/roadmap-reconciliation.json'],{cwd:root,encoding:'utf8'}));
 assert.deepEqual(s,historical.f05_development_stop);
 const paths=['contracts/canonical-roadmap.json','src/core.mjs','src/faculties.mjs','scripts/adaptive-recurrent-learning.mjs','scripts/f05-longitudinal-lab.mjs','scripts/f05-contraction-baseline.mjs'];
 // Keep the historical scientific witness frozen while independently checking live successors.
 const pins=Object.fromEntries(paths.map(p=>{const frozen=p==='contracts/canonical-roadmap.json'||p==='src/core.mjs'||p==='src/faculties.mjs'||p==='scripts/adaptive-recurrent-learning.mjs';const b=frozen?execFileSync('git',['show','1ece6d3147c53e83e62b5e3df3d4cb603597f0b6:'+p],{cwd:root}):readFileSync(join(root,p));const pin=createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex');if(p==='src/core.mjs'||p==='src/faculties.mjs'||p==='scripts/adaptive-recurrent-learning.mjs'){const active=execFileSync('git',['hash-object',p],{cwd:root,encoding:'utf8'}).trim();assert.equal(active,resolveEngineeringPin(loadSourceManifest(root),p,pin,root),p==='src/core.mjs'?'F05_ACTIVE_CORE_DRIFT':p==='src/faculties.mjs'?'F05_ACTIVE_FACULTIES_DRIFT':'F05_ACTIVE_CONTROLLER_DRIFT');}return [p,pin];}));
 assert.equal(verifyScopedDevelopmentStop(s,c,pins),true);
 const edits=[x=>x.status='PASS',x=>x.canonical_f05='MERGED_PASS_SCOPED',x=>x.permitted_next='F06_DELETE',x=>x.ci='ALL_GREEN',x=>x.authority=1,x=>x.deletion='AUTHORIZED',x=>x.adaptive_admission='AUTHORIZED',x=>x.residuals.pop(),x=>x.residuals[0].status='PASS',x=>x.residuals[0].reopen='',x=>x.baseline.required_proofs_lost_if_disabled=0,x=>x.pins['src/core.mjs']='0'.repeat(40),x=>x.pins['src/faculties.mjs']='0'.repeat(40),x=>x.historical_campaign.disposition='PROMOTED',x=>x.external='ACCEPTED',x=>x.criteria.pop()];
 for(const edit of edits){const bad=structuredClone(s);edit(bad);assert.throws(()=>verifyScopedDevelopmentStop(bad,c,pins));}
 assert.equal(verifyScopedDevelopmentStop(structuredClone(s),c,pins),true);
});
