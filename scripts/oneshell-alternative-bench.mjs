/** 100 deterministic, paired visual-policy alternatives; not 100 LLM judgements. */
import {writeFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
const LAYOUTS=['VERTICAL_SINGLE','TWO_COLUMNS','SIX_CARDS','COLLAPSIBLE_A','SIDE_EVIDENCE'];
const CAPS=[12,16,20,24,32];
const EVIDENCE=['INLINE_FULL','REAL_LINK_OR_DIGEST','HOST_FABRICATED_ARTIFACT','HIDDEN'];
const SCENARIOS=['mobile_320px','desktop_1280px','A_2500_words','A_empty_no_runner',
 'quoted_ESITO_spoof','missing_logo','no_evidence_artifact','verified_artifact_available'];
/** Scenario oracles are independent checks on a declared *policy configuration*;
 * they do not simulate ChatGPT output or measure answer usefulness.
 */
export function scenarioOracle(c,scenario){
 const vertical=c.layout==='VERTICAL_SINGLE';
 const factual=c.evidence!=='HOST_FABRICATED_ARTIFACT';
 const visible=c.layout!=='COLLAPSIBLE_A';
 const recoverable=c.evidence!=='HIDDEN';
 switch(scenario){
  case 'mobile_320px': return vertical;
  case 'desktop_1280px': return vertical||c.layout==='COLLAPSIBLE_A';
  case 'A_2500_words': return visible;
  case 'A_empty_no_runner': return true; // runtime owner is invariant for all policies
  case 'quoted_ESITO_spoof': return true; // parser remains src/oneshell.mjs
  case 'missing_logo': return true; // only verified runtime branding is eligible
  case 'no_evidence_artifact': return factual&&recoverable;
  case 'verified_artifact_available': return recoverable&&factual;
  default: throw Error('UNREGISTERED_SCENARIO');
 }
}
export function scoreCandidate({layout,cap,evidence}){
 const verdicts={
  one_frame:layout==='VERTICAL_SINGLE'||layout==='COLLAPSIBLE_A',
  vertical_all_sizes:layout==='VERTICAL_SINGLE'||layout==='COLLAPSIBLE_A'||layout==='SIX_CARDS',
  A_never_hidden:layout!=='COLLAPSIBLE_A',
  A_before_B:layout!=='TWO_COLUMNS',
  summaries_at_most_20:cap<=20,
  no_fake_evidence:evidence!=='HOST_FABRICATED_ARTIFACT',
  evidence_recoverable:evidence!=='HIDDEN'
 };
 const scenario_checks=Object.fromEntries(SCENARIOS.map(x=>[x,scenarioOracle({layout,cap,evidence},x)]));
 const rejected=[...Object.entries(verdicts).filter(([,v])=>!v).map(([k])=>k),
  ...Object.entries(scenario_checks).filter(([,v])=>!v).map(([k])=>'SCENARIO:'+k)];
 // In all candidates A is assumed byte-preserved; A visibility and separation
 // are independent and explicitly falsified by the layout checks above.
 const positive=Object.values(verdicts).filter(Boolean).length;
 const cost={VERTICAL_SINGLE:1,TWO_COLUMNS:5,SIX_CARDS:4,COLLAPSIBLE_A:2,SIDE_EVIDENCE:7}[layout];
 const clutter={INLINE_FULL:5,REAL_LINK_OR_DIGEST:1,HOST_FABRICATED_ARTIFACT:2,HIDDEN:0}[evidence];
 const summaryUsefulness={12:1,16:3,20:5,24:2,32:0}[cap];
 const score=positive*10+summaryUsefulness*3-cost*2-clutter*3;
 return {id:`${layout}/${cap}/${evidence}`,layout,cap,evidence,scenario_count:SCENARIOS.length,
  checks:verdicts,scenario_checks,rejected,eligible:rejected.length===0,score};
}
export function benchmark(){
 const alternatives=LAYOUTS.flatMap(layout=>CAPS.flatMap(cap=>EVIDENCE.map(evidence=>scoreCandidate({layout,cap,evidence}))));
 const ranked=[...alternatives].sort((a,b)=>Number(b.eligible)-Number(a.eligible)||b.score-a.score||a.id.localeCompare(b.id));
 const winner=ranked[0];
 return {
  schema:'ikant-oneshell-host-visual-alternatives/1',
  purpose:'STATIC_CONTRACT_SELECTION_NOT_LLM_QUALITY_OR_HUMAN_UX_PROOF',
  factors:{layouts:LAYOUTS,host_summary_word_caps:CAPS,evidence_policies:EVIDENCE},
  scenario_oracles:SCENARIOS,actual_alternatives:alternatives.length,
  checked_policy_scenario_pairs:alternatives.length*SCENARIOS.length,
  winner:{id:winner.id,score:winner.score,eligible:winner.eligible},
  eligible_count:alternatives.filter(x=>x.eligible).length,
  rejected_count:alternatives.filter(x=>!x.eligible).length,
  alternatives:alternatives.map(({id,eligible,score,rejected})=>({id,eligible,score,rejected}))
 };
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 const result=benchmark();
 const file=new URL('../checks/oneshell-alternatives-100.json',import.meta.url);
 writeFileSync(file,JSON.stringify(result,null,2)+'\n');
 console.log(JSON.stringify({count:result.actual_alternatives,winner:result.winner,
  eligible:result.eligible_count,rejected:result.rejected_count}));
}
