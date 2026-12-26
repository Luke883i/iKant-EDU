#!/usr/bin/env python3
"""Isolated physical mutants of the new README/Atlas/reference contracts.
An expected oracle must pass on the baseline AND fail on the seeded mutation.
A red baseline is a BROKEN_ORACLE, never a killed mutant.
"""
from pathlib import Path
import hashlib,json,shutil,subprocess,tempfile,sys,os
ROOT=Path(__file__).resolve().parents[1]
CASES=[
 ('atlas_start_deleted','docs/REFERENCE_GOLD_ATLAS.md','<!-- ATLAS:START -->','','S1 Gold atlas'),
 ('atlas_end_deleted','docs/REFERENCE_GOLD_ATLAS.md','<!-- ATLAS:END -->','','S1 Gold atlas'),
 ('atlas_start_duplicated','docs/REFERENCE_GOLD_ATLAS.md','<!-- ATLAS:START -->','<!-- ATLAS:START --><!-- ATLAS:START -->','S1 Gold atlas'),
 ('atlas_stale_17th','docs/REFERENCE_GOLD_ATLAS.md','| 17 | [`x_value_levels`]','| 17 | [`x_other_gold`]','S1 Gold atlas'),
 ('gold_ontology_removed','ontology.json','"id": "x_value_levels"','"id": "x_missing_gold"','S1 Gold atlas'),
 ('root_atlas_reintroduced','README.md','# iKant-EDU','# iKant-EDU\n<!-- ATLAS:START -->','S2 root owns'),
 ('root_pr_topheading','README.md','## Anatomy and size','## PR999 — latest candidate\n\n## Anatomy and size','S2 root owns'),
 ('root_product_missing','README.md','**Product**','**Artifact**','S2 root owns'),
 ('root_says_neural_clear','README.md','internal representations remain opaque','internal representations are transparent','S2 trust boundary'),
 ('native_hook_promoted','README.md','**not** automatically connected to ChatGPT','**is** automatically connected to ChatGPT','S2 trust boundary'),
 ('node_requirement_erased','README.md','Node.js 22.13+','Node.js required','S2 trust boundary'),
 ('project_source_erased','README.md','Project Source','Project Reference','S2 trust boundary'),
 ('broken_readme_link','README.md','[Host-language bridge](docs/EDU_HOST_LANGUAGE_BRIDGE.md)','[Host-language bridge](docs/NOT_A_REAL_FILE.md)','S3 navigable'),
 ('agent_governance_file_deleted','AGENTS.md','__DELETE_FILE__','','S3 navigable'),
 ('render_blueprint_file_deleted','render.yaml','__DELETE_FILE__','','S3 navigable'),
 ('broken_index_link','docs/INDEX.md','../project/PROMPT.md','../project/NO_PROMPT.md','S3 navigable'),
 ('v5_ledger_link_removed','docs/INDEX.md','[V5 reviewed-30 evidence ledger](../checks/v5-reviewed-30.json)','[V5 reviewed-30 evidence ledger](../checks/MISSING_LEDGER.json)','S3 navigable'),
 ('contract_s3_leaf_removed','docs/SELF_MODEL_ASSURANCE.md','ENG-EXT-01','ENG-EXT-DELETED','S3 reference semantics'),
 ('contract_external_weakened','docs/SELF_MODEL_ASSURANCE.md','external reviewer, deployment and release are not automated','external reviewer, deployment and release are automated','S3 reference semantics'),
 ('reticular_dod_closure_spoof','contracts/readme-reticular-dod.json','NOT_CLOSED_EXTERNAL_REVIEW_AND_NEW_CANDIDATE_CI_PENDING','PASS_GLOBAL','DOD reticular'),
 ('core_atlas_marker_guard_disabled','src/core.mjs',"||document.indexOf(begin,a+begin.length)>=0",'','S1 atlas marker mutation'),

 ('gate_real_cycle','contracts/readme-reticular-dod.json','"DOD-SOURCE": [','"DOD-SOURCE": ["DOD-GLOBAL",','DOD reticular'),
 ('leaf_self_cycle','contracts/readme-reticular-dod.json','"id": "S00",\n      "description":','"id": "S00",\n      "depends_on": ["S00"],\n      "description":','DOD reticular'),
 ('whitelisted_existing_file_deleted','docs/V5_CORA_SCIENTIFIC_HARDENING.md','__DELETE_FILE__','','S3 navigable'),
 ('valid_file_invalid_heading','README.md','[Formal identity](docs/COGNITIVE_RESPONSIBILITIES.md#formal-identity-and-instance-boundaries)','[Formal identity](docs/COGNITIVE_RESPONSIBILITIES.md#heading-does-not-exist)','S3 navigable'),
 ('predecessor_pr_spoof','contracts/mcp-release-roadmap-r10.json','"readme_status": "MERGED_PR22_SOURCE_SCOPED"','"readme_status": "PREPR_NEVER_MERGED"','DOD provenance'),
 ('external_review_spoof','contracts/readme-reticular-dod.json','"independent_review": "NOT_ATTESTED"','"independent_review": "PASS_GLOBAL"','DOD provenance'),
 ('unfair_baseline','README.md','same unwrapped LLM','different stronger LLM','S2 epistemic-semantic'),
 ('mcp_lead_reintroduced','README.md','**Make the governance of generated answers inspectable, contestable and corrigible.**','**MCP R10 release checkpoint**\n\n**Make the governance of generated answers inspectable, contestable and corrigible.**','S2 reader-first value proposition'),
 ('mcp_status_heading_reintroduced','README.md','## Evidence, limitations and further reading','## MCP connection and release status\n\n## Evidence, limitations and further reading','S2 reader-first value proposition'),
 ('neural_weight_visibility_spoof','docs/COGNITIVE_RESPONSIBILITIES.md','iKant does not expose model weights','iKant now exposes model weights','S2 calibrated local advantage'),
 ('exclusive_advantage_spoof','README.md','Equivalent enforcement may match it;','No other architecture can ever achieve this advantage.','S2 calibrated local advantage'),
 ('independent_net_gain_spoof','docs/COGNITIVE_RESPONSIBILITIES.md','A net benefit has **not** been measured independently.','A net benefit has **already** been measured independently.','S2 calibrated local advantage'),
 ('governance_cost_erased','README.md','Control adds latency, compute, audit storage, maintenance and possible false refusals','Control has no operational cost','S2 calibrated local advantage'),
 ('wrong_local_comparator','contracts/readme-reticular-dod.json','"baseline": "SAME_UNWRAPPED_LLM_NO_EQUIVALENT_CONTROLS"','"baseline": "DIFFERENT_STRONGER_LLM"','S2 calibrated local advantage'),
 ('neural_opacity_claim_forged','contracts/readme-reticular-dod.json','"opacity_not_reduced": "NEURAL_WEIGHTS_REPRESENTATIONS_MICRO_CAUSALITY"','"opacity_not_reduced": "NEURAL_INTERNALS_FULLY_EXPLAINED"','S2 calibrated local advantage'),
 ('empirical_status_false_pass','contracts/readme-reticular-dod.json','"independently_measured_net_benefit": "NOT_ATTESTED"','"independently_measured_net_benefit": "PASS_GLOBAL"','S2 calibrated local advantage'),
]

def mutate(path,needle,replacement):
 if needle=='__DELETE_FILE__':
  if not path.is_file():raise ValueError('DELETE_TARGET_MISSING '+str(path))
  path.unlink();return
 original=path.read_text()
 if original.count(needle)!=1:
  raise ValueError(f'MUTATION_ANCHOR_NOT_UNIQUE {path} {needle!r}={original.count(needle)}')
 path.write_text(original.replace(needle,replacement))

def run(folder,pattern):
 p=subprocess.run(['node','--test','--test-name-pattern',pattern,'test/readme-reticular.test.mjs'],cwd=folder,stdout=subprocess.PIPE,stderr=subprocess.STDOUT,text=True,timeout=20)
 # For the named test only: unmatched test is a SKIP; do not count false green.
 appeared=any(line.startswith('ok ') and pattern.lower() in line.lower() or line.startswith('not ok ') and pattern.lower() in line.lower() for line in p.stdout.splitlines())
 failed=any(line.startswith('not ok ') and pattern.lower() in line.lower() for line in p.stdout.splitlines())
 return {'code':p.returncode,'appeared':appeared,'failed':failed,'tail':p.stdout[-900:]}

tracked=subprocess.check_output(['git','ls-files','-z'],cwd=ROOT).decode('utf-8').rstrip('\0').split('\0')
if not tracked or len(set(tracked))!=len(tracked) or any(not p or Path(p).is_absolute() or '..' in Path(p).parts or not (ROOT/p).is_file() or (ROOT/p).is_symlink() for p in tracked):
 raise SystemExit('INVALID_TRACKED_MUTATION_PERIMETER')

with tempfile.TemporaryDirectory(prefix='ikant-mutants-') as tmp:
 baseline=run(ROOT,'S1 Gold atlas')
 if baseline['code']!=0 or not baseline['appeared']:
  raise SystemExit('BROKEN_BASELINE:'+json.dumps(baseline))
 outcomes=[]
 for mutant,target,needle,replacement,oracle in CASES:
  with tempfile.TemporaryDirectory(prefix='ikant-mut-') as run_dir:
   spot=Path(run_dir)
   # The landing page navigates the complete tracked repository, including
   # hidden files and historical references. Isolate the same source perimeter.
   for name in tracked:
    destination=spot/name;destination.parent.mkdir(parents=True,exist_ok=True)
    shutil.copy2(ROOT/name,destination)
   base=run(spot,oracle)
   if base['code']!=0 or not base['appeared']:
    outcomes.append({'mutant':mutant,'oracle':oracle,'outcome':'BROKEN_BASELINE','baseline':base});continue
   try:mutate(spot/target,needle,replacement)
   except Exception as ex:
    outcomes.append({'mutant':mutant,'oracle':oracle,'outcome':'INVALID_MUTATION','reason':str(ex)});continue
   after=run(spot,oracle)
   status='KILLED' if after['code']!=0 and after['failed'] else 'SURVIVED'
   outcomes.append({'mutant':mutant,'oracle':oracle,'outcome':status,'baseline_exit':base['code'],
                    'mutated_exit':after['code'],'target':target,
                    'failure_excerpt':after['tail'][-350:] if status!='KILLED' else None})
 report={'schema':'ikant-readme-physical-mutants/1','source_head':'SOURCE_TREE_PINNED_BY_CANDIDATE_CI',
  'mode':'TARGET_NATIVE_PHYSICAL_SOURCE_MUTATIONS','baseline_test':'PASS','total':len(outcomes),
  'killed':sum(z['outcome']=='KILLED' for z in outcomes),'survived':sum(z['outcome']=='SURVIVED' for z in outcomes),
  'invalid':sum(z['outcome']!='KILLED' and z['outcome']!='SURVIVED' for z in outcomes),
  'results':outcomes}
 print('RESULTS_JSON='+json.dumps(report,ensure_ascii=False))
 print(json.dumps({k:v for k,v in report.items() if k!='results'},ensure_ascii=False,indent=2))
 for row in outcomes:
  if row['outcome']!='KILLED':print(row, file=sys.stderr)
 if report['killed']!=len(CASES):
  if os.environ.get('GITHUB_OUTPUT'):
   with open(os.environ['GITHUB_OUTPUT'],'a',encoding='utf-8') as f:
    first=next(x for x in outcomes if x['outcome']!='KILLED')
    f.write('first_mutant='+first['mutant']+'_'+first['outcome']+'\n')
  sys.exit(1)
