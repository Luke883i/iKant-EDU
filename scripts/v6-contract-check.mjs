import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
const MANDATORY=Object.freeze([
 'V6-S01','V6-S02','V6-S03',
 'V6-R01','V6-R02','V6-R03','V6-R04','V6-R05','V6-R06','V6-R07','V6-R08',
 'V6-E01','V6-E02','V6-E03','V6-E04'
]);
export function auditV6Contract(c){
 if(c?.schema!=='ikant-cora-v6-same-model-dod/1'||
  c.root!=='AND(S01..S03,R01..R08,E01..E04)'||
  c.acceptance!=='NOT_SATISFIED'||
  c.provider?.kind!=='OPENAI_RESPONSES'||
  c.provider?.url!=='https://api.openai.com/v1/responses'||
  c.provider?.memory_sharing_default!==false||
  c.provider?.storage_flag!==false||
  c.modes?.reality!=='NOT_RUN_WITH_REAL_CREDENTIALS'||
  c.modes?.chatgpt_session!=='NOT_DIRECTLY_ADDRESSABLE_FROM_NODE'||
  c.experiment?.same_provider_object!==true||
  c.experiment?.same_base_instructions!==true||
  c.experiment?.minimum_hidden_scenarios<100||
  c.experiment?.accepted_quality_mean_at_least!==3.4||
  c.experiment?.quality_lower_95_at_least!==3.2||
  c.experiment?.improvement_mean_at_least!==0.25||
  c.experiment?.improvement_lower_95_above!==0.1||
  c.experiment?.blind_review!==true||
  c.experiment?.arms?.join('|')!==
   'LLM_ONLY|IKANT_ALL|IKANT_NO_SOCIAL|IKANT_NO_PLANNING|IKANT_NO_BOTH'||
  c.leaves?.length!==15||new Set(c.leaves.map(l=>l.id)).size!==15)
  throw Error('V6_CONTRACT_PROTECTION_FAILED');
 for(let i=0;i<MANDATORY.length;i++){
  const x=c.leaves[i];
  if(x?.id!==MANDATORY[i]||!x.kind||!x.requirement||!x.oracle||x.status!=='UNPROVEN')
   throw Error('V6_DOD_LEAF_MUTATED');
 }
 return {schema:'ikant-cora-v6-gate-readback/1',source_status:'SOURCE_CONTRACT_VALID',
  operational_provider_status:'UNIT_TESTS_ONLY',live_calls:'NOT_RUN',
  paired_quality:'NOT_ATTESTED',same_llm_causal_gain:'NOT_ATTESTED',
  result:'BLOCKED_EXTERNAL',unresolved:c.leaves.filter(x=>x.kind==='EXTERNAL').map(x=>x.id),
  note:'A valid source contract is not a credential, an actual API call, a blinded grade or product acceptance.'};
}
if(process.argv[1]===fileURLToPath(import.meta.url)){
 const c=JSON.parse(readFileSync(new URL('../contracts/v6-same-model-dod.json',import.meta.url),'utf8'));
 console.log(JSON.stringify(auditV6Contract(c),null,2));
}
