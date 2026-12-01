import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {auditV6Contract} from '../scripts/v6-contract-check.mjs';
import {authorizeLiveEvaluation} from '../scripts/v6-live-compare.mjs';
const contract=JSON.parse(readFileSync(new URL('../contracts/v6-same-model-dod.json',import.meta.url)));
const clone=()=>structuredClone(contract);
test('V6 contract: 3.4 absolute quality AND demonstrable uplift are independent gates',()=>{
 const a=auditV6Contract(contract);
 assert.equal(a.result,'BLOCKED_EXTERNAL');
 assert.equal(a.source_status,'SOURCE_CONTRACT_VALID');
 assert.equal(a.paired_quality,'NOT_ATTESTED');
 assert.equal(a.same_llm_causal_gain,'NOT_ATTESTED');
 assert.deepEqual(a.unresolved,['V6-E01','V6-E02','V6-E03','V6-E04']);
});
test('V6 contract: reject weak thresholds, fake approvals, second LLM, missing leaves and absent privacy',()=>{
 const changes=[
  c=>{c.acceptance='PASS';},
  c=>{c.experiment.accepted_quality_mean_at_least=2.5;},
  c=>{c.experiment.improvement_mean_at_least=0;},
  c=>{c.experiment.improvement_lower_95_above=0;},
  c=>{c.experiment.minimum_hidden_scenarios=30;},
  c=>{c.experiment.blind_review=false;},
  c=>{c.experiment.same_provider_object=false;},
  c=>{c.provider.storage_flag=true;},
  c=>{c.provider.url='http://evil.example/response';},
  c=>{c.modes.reality='FULL_LIVE_PASS';},
  c=>{c.leaves.pop();},
  c=>{c.leaves[2].status='PASS';},
  c=>{c.experiment.arms.pop();}
 ];
 for(const change of changes){const c=clone();change(c);assert.throws(()=>auditV6Contract(c),/V6_CONTRACT|V6_DOD/);}
 const neutral=clone();neutral.display_note='Editorial note';assert.equal(auditV6Contract(neutral).result,'BLOCKED_EXTERNAL');
});
test('V6 live usage requires explicit operator gate, configured model and bounded public calls',()=>{
 const env={IKANT_EVAL_REMOTE_APPROVED:'1',IKANT_PROVIDER_KIND:'openai-responses',
  OPENAI_API_KEY:'test-only',IKANT_OPENAI_MODEL:'gpt-6-test'};
 assert.equal(authorizeLiveEvaluation(env,{limit:2}).max_requests,10);
 assert.throws(()=>authorizeLiveEvaluation({...env,IKANT_EVAL_REMOTE_APPROVED:'0'},{limit:2}),/EXPLICIT_OPERATOR_APPROVAL/);
 assert.throws(()=>authorizeLiveEvaluation({...env,IKANT_PROVIDER_KIND:'legacy'},{limit:2}),/REQUIRES_OPENAI_RESPONSES/);
 assert.throws(()=>authorizeLiveEvaluation({...env,OPENAI_API_KEY:undefined},{limit:2}),/CREDENTIALS/);
 assert.throws(()=>authorizeLiveEvaluation(env,{limit:11}),/LIMIT_1_TO_10/);
});

test('V6 source mutation runner has one active selector and all declared V6 physical falsifiers',()=>{
 const source=readFileSync(new URL('../test/falsify.mjs',import.meta.url),'utf8');
 assert.equal((source.match(/const selectedTest=/g)??[]).length,1);
 for(const id of ['v6_faculty_social','v6_provider_storage','v6_provider_identity',
  'v6_provider_output_guard','v6_provider_output_cap','v6_causal_overclaim']){
  assert.equal(source.split("['"+id+"'").length-1,1,'Missing physical mutant '+id);
 }
});
