#!/usr/bin/env node
// Voting physical mutations. Green preimage + red named oracle required per mutant.
import {mkdtempSync,mkdirSync,cpSync,copyFileSync,readFileSync,writeFileSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join,dirname,resolve} from 'node:path';
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
const ROOT=resolve(dirname(fileURLToPath(import.meta.url)),'..');
const CASES=[
 ['operator_signature_guard','src/governed-session.mjs',
  "if(key.asymmetricKeyType!=='ed25519'||!verifySignature(null,",
  "if(key.asymmetricKeyType!=='ed25519'&&!verifySignature(null,",'GOV S4'],
 ['operator_revision_rollback','src/governed-session.mjs',
  'p.revision<minimumRevision','p.revision<0','GOV S4'],
 ['unattributed_wrong_source_admitted','src/governed-session.mjs',
  'if(evidence.supports.filter(x=>policy.allowed_source_types.includes(x.sourceType)).length===0||',
  'if(false&&evidence.supports.filter(x=>policy.allowed_source_types.includes(x.sourceType)).length===0||','GOV S2'],
 ['contradicted_claim_wrong_outcome','src/governed-session.mjs',
  "if(evidence.contradictions.length>0||evidence.status==='CONTESTED')",
  "if(false&&evidence.contradictions.length>0||false&&evidence.status==='CONTESTED')",'GOV S2'],
 ['postflight_length_bypass','src/governed-session.mjs',
  'if(answer!==null&&answer.length>policy.max_answer_chars)',
  'if(false&&answer!==null&&answer.length>policy.max_answer_chars)','GOV S3'],
 ['receipt_answer_hash_spoof','src/governed-session.mjs',
  'answer_sha256:answer===null?null:sha(answer),',
  "answer_sha256:answer===null?null:'0'.repeat(64),",'GOV S1'],
 ['user_scope_undisclosed_field','src/governed-session.mjs',
  "asKeys(a)!=='requestId|session|text'",
  "false&&asKeys(a)!=='requestId|session|text'",'GOV S9'],
 ['independent_reviewer_accepts_forged_operator','scripts/verify-governance.mjs',
  "need(verifySignature(null,Buffer.from('IKANT_LOCAL_POLICY_V1\\0'+canon(p)),key,",
  "need(true||verifySignature(null,Buffer.from('IKANT_LOCAL_POLICY_V1\\0'+canon(p)),key,",'GOV S6'],
 ['independent_contest_wrong_digest','scripts/verify-governance.mjs',
  'challenge.decision_sha256===sha(canon(proof))&&',
  'true&&','GOV S7'],
 ['reticulum_cycle','contracts/governance-reticular-dod.json',
  '"AUTHORITY": [\n      "A01"',
  '"AUTHORITY": [\n      "LOCAL_GOVERNANCE_SCOPED",\n      "A01"','GOV R1'],
 ['external_gate_forged','contracts/governance-reticular-dod.json',
  '"overall_acceptance": "SOURCE_AND_TARGET_NATIVE_DURABLE_FENCED_PATH_PASS_SCOPED_ONLY; EXTERNAL_NOT_ATTESTED; PRODUCT_NOT_CLOSED"',
  '"overall_acceptance": "PASS_GLOBAL"','GOV R1'],
 ['all_transports_forged','contracts/governance-reticular-dod.json',
  '"claim_scope": "OPT_IN_DURABLE_FENCED_WITNESSED_SCOPE_ONLY_NOT_RAW_SQL_OR_ALL_TRANSPORTS"',
  '"claim_scope": "ALL_TRANSPORTS_ENFORCED"','GOV R1'],
 ['witness_precommit_bypass','src/governed-session.mjs',
  'if(witnessApprove!==null){','if(false&&witnessApprove!==null){','GOV W1'],
 ['forged_witness_signature_accepted','src/governed-session.mjs',
  '!verifySignature(null,Buffer.from(WITNESS_DOMAIN+canonical(e)),key,',
  'false&&verifySignature(null,Buffer.from(WITNESS_DOMAIN+canonical(e)),key,','GOV W2'],
 ['witness_state_fork_ignored','scripts/governance-witness.mjs',
  'p?.before_state_sha256===ledger.state&&',
  'true&&','GOV W5'],
 ['witness_history_unchecked','scripts/governance-witness.mjs',
  "validSigned(JSON.parse(readFileSync(join(dir,name),'utf8')),pub)",
  "JSON.parse(readFileSync(join(dir,name),'utf8')).event",'GOV W4'],
 ['witness_reticulum_missing','contracts/governance-reticular-dod.json',
  '"WITNESS_PRECOMMIT": [','"WITNESS_PRECOMMIT_REMOVED": [','GOV WR'],
 ['witness_valid_old_revision_early_guard','scripts/governance-witness.mjs',
  'p.policy_revision>=ledger.floor,', 'true,','GOV W7'],
 ['writer_scope_fence_bypass','src/store.mjs',
  "const fence=this.db?this.db.prepare('SELECT * FROM witness_fences WHERE scope=?').get(scope):null;",
  "const fence=null;",'GOV F1'],
 ['writer_persistent_checkpoint_disabled','src/store.mjs',
  'if(fence){\n        const update=','if(false&&fence){\n        const update=','GOV F1'],
 ['writer_protected_delete_allowed','src/store.mjs',
  "if(this.witnessFenceInfo(principal,session))throw new Error('WRITER_FENCE_DELETION_FORBIDDEN');",
  "if(false)throw new Error('WRITER_FENCE_DELETION_FORBIDDEN');",'GOV F1'],
 ['writer_two_grants_bypassed','src/governed-session.mjs',
  'operatorPersistApproved===true&&userPersistApproved===true&&',
  'true&&','GOV F2'],
 ['writer_revision_highwater_discarded','src/store.mjs',
  'Math.max(fence.minimum_revision,witnessCheck.event.policy_revision)',
  'fence.minimum_revision','GOV F4'],
 ['writer_genesis_state_forged','src/witness-fence.mjs',
  'e.genesis_state_sha256===governanceHash(initialState)&&',
  'true&&','GOV F6'],
 ['writer_after_state_binding_bypassed','src/witness-fence.mjs',
  'e.after_state_sha256===governanceHash(next)&&',
  'true&&','GOV F8'],
 ['writer_reticulum_claim_forged','contracts/governance-reticular-dod.json',
  '"WRITER_FENCE": [','"WRITER_FENCE_FAKE": [','GOV FR']
];
function baselineAndMutant(root,oracle){
 const v=spawnSync(process.execPath,['--test','--test-name-pattern='+oracle,'test/governance.test.mjs'],
  {cwd:root,encoding:'utf8',timeout:25000,maxBuffer:3000000});
 const out=(v.stdout??'')+(v.stderr??'');
 const appeared=out.split('\n').some(line=>
   (line.startsWith('ok ')||line.startsWith('not ok '))&&line.includes(oracle));
 const failed=out.split('\n').some(line=>line.startsWith('not ok ')&&line.includes(oracle));
 return {status:v.status,appeared,failed,error:v.error?.message??null,
   excerpt:out.slice(-650)};
}
function stage(root){
 for(const dir of ['src','scripts','test'])mkdirSync(join(root,dir),{recursive:true});
 for(const [src,dst] of [
 ['ontology.json','ontology.json'],['package.json','package.json'],
 ['test/governance.test.mjs','test/governance.test.mjs'],
 ['scripts/verify-governance.mjs','scripts/verify-governance.mjs'],
 ['scripts/governance-witness.mjs','scripts/governance-witness.mjs']]){
  copyFileSync(join(ROOT,src),join(root,dst));
 }
 cpSync(join(ROOT,'src'),join(root,'src'),{recursive:true});
 cpSync(join(ROOT,'contracts'),join(root,'contracts'),{recursive:true});
}
let killed=0;const outcomes=[];
for(const [name,path,needle,replacement,oracle] of CASES){
 const folder=mkdtempSync(join(tmpdir(),'ikant-governance-mutant-'));
 try{
  stage(folder);
  const before=baselineAndMutant(folder,oracle);
  if(before.status!==0||!before.appeared){outcomes.push({name,outcome:'BROKEN_BASELINE',before});continue;}
  const target=join(folder,path),txt=readFileSync(target,'utf8');
  if(txt.split(needle).length!==2){outcomes.push({name,outcome:'INVALID_ANCHOR',count:txt.split(needle).length-1});continue;}
  writeFileSync(target,txt.replace(needle,replacement));
  const after=baselineAndMutant(folder,oracle);
  if(after.status!==0&&after.failed){killed++;outcomes.push({name,outcome:'KILLED'});}
  else outcomes.push({name,outcome:'SURVIVED',after});
 }finally{rmSync(folder,{force:true,recursive:true});}
}
const report={schema:'ikant-governance-physical-mutants/1',
 tested:CASES.length,killed,invalid:outcomes.filter(x=>x.outcome!=='KILLED').length,
 outcomes,conclusion:killed===CASES.length?'PASS_SCOPED':'FAIL'};
console.log('RESULTS_JSON='+JSON.stringify(report));
if(killed!==CASES.length)process.exitCode=1;
