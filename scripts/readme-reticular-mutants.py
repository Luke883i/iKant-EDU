#!/usr/bin/env python3
"""Isolated physical mutants of the new README/Atlas/reference contracts.
An expected oracle must pass on the baseline AND fail on the seeded mutation.
A red baseline is a BROKEN_ORACLE, never a killed mutant.
"""
from pathlib import Path
import hashlib,json,shutil,subprocess,tempfile,sys,os,re
ROOT=Path(__file__).resolve().parents[1]
CASES=[
 ('atlas_start_deleted','docs/REFERENCE_GOLD_ATLAS.md','<!-- ATLAS:START -->','','S1 Gold atlas'),
 ('atlas_end_deleted','docs/REFERENCE_GOLD_ATLAS.md','<!-- ATLAS:END -->','','S1 Gold atlas'),
 ('atlas_start_duplicated','docs/REFERENCE_GOLD_ATLAS.md','<!-- ATLAS:START -->','<!-- ATLAS:START --><!-- ATLAS:START -->','S1 Gold atlas'),
 ('atlas_stale_17th','docs/REFERENCE_GOLD_ATLAS.md','| 17 | [`x_value_levels`]','| 17 | [`x_other_gold`]','S1 Gold atlas'),
 ('gold_ontology_removed','ontology.json','"id": "x_value_levels"','"id": "x_missing_gold"','S1 Gold atlas'),
 ('root_atlas_reintroduced','README.md','# iKant-EDU','# iKant-EDU\n<!-- ATLAS:START -->','S2 root owns'),
 ('root_pr_topheading','README.md','## How iKant changes a later choice','## PR999 — latest candidate\n\n## How iKant changes a later choice','S2 root owns'),
 ('root_product_missing','README.md','**Product**','**Artifact**','S2 root owns'),
 ('root_says_neural_clear','README.md','internal representations opaque','internal representations transparent','S2 trust boundary'),
 ('native_hook_promoted','README.md','**not** automatically connected to ChatGPT','**is** automatically connected to ChatGPT','S2 trust boundary'),
 ('node_requirement_erased','README.md','Node.js 22.13+','Node.js required','S2 trust boundary'),
 ('project_source_erased','README.md','Project Source','Project Reference','S2 trust boundary'),
 ('broken_readme_link','README.md','Start with [developer/change guide](docs/MCP_FIRST_DEVELOPER.md)','Start with [developer/change guide](docs/NOT_A_REAL_FILE.md)','S3 navigable'),
 ('broken_anatomy_link','README.md','[`archive/`](archive/)','[`archive/`](NOT_A_REAL_ARCHIVE/)','S3 navigable'),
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
 ('valid_file_invalid_heading','README.md','[REFERENCE GOLD ATLAS](docs/REFERENCE_GOLD_ATLAS.md)','[REFERENCE GOLD ATLAS](docs/REFERENCE_GOLD_ATLAS.md#heading-does-not-exist)','S3 navigable'),
 ('predecessor_pr_spoof','archive/legacy/contracts/mcp-release-roadmap-r10.json','"readme_status": "MERGED_PR22_SOURCE_SCOPED"','"readme_status": "PREPR_NEVER_MERGED"','DOD provenance'),
 ('external_review_spoof','contracts/readme-reticular-dod.json','"independent_review": "NOT_ATTESTED"','"independent_review": "PASS_GLOBAL"','DOD provenance'),
 ('unfair_baseline','README.md','same unwrapped LLM','different stronger LLM','S2 epistemic-semantic'),
 ('mcp_lead_reintroduced','README.md','**Make the governance of generated answers inspectable, contestable and corrigible.**','**MCP R10 release checkpoint**\n\n**Make the governance of generated answers inspectable, contestable and corrigible.**','S2 reader-first value proposition'),
 ('mcp_status_heading_reintroduced','README.md','## Evidence, limitations and further reading','## MCP connection and release status\n\n## Evidence, limitations and further reading','S2 reader-first value proposition'),
 ('neural_weight_visibility_spoof','README.md','iKant does not expose model weights','iKant now exposes model weights','S2 calibrated local advantage'),
 ('exclusive_advantage_spoof','README.md','Another system with equivalent orchestration and enforcement could achieve similar benefits.','No other architecture can ever achieve this advantage.','S2 calibrated local advantage'),
 ('independent_net_gain_spoof','README.md','A net benefit has **not** been measured independently.','A net benefit has **already** been measured independently.','S2 calibrated local advantage'),
 ('governance_cost_erased','README.md','Control incurs latency, compute, audit storage, maintenance and false refusals','Control has no operational cost','S2 calibrated local advantage'),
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

def tracked_fixture(destination):
 # The index supplies names, the worktree supplies bytes. Do not copy ignored
 # state, secrets, .git, or stale hand-maintained directory allowlists.
 raw=subprocess.check_output(['git','ls-files','--stage','-z'],cwd=ROOT)
 seen=set();digest=hashlib.sha256()
 for entry in raw.split(b'\0'):
  if not entry:continue
  meta,name=entry.split(b'\t',1);mode,_,stage=meta.split()
  relative=Path(os.fsdecode(name));source=ROOT/relative
  if stage!=b'0' or mode not in (b'100644',b'100755') or relative.is_absolute() or '..' in relative.parts or relative in seen or source.is_symlink() or not source.is_file() or source.resolve()!=source:
   raise ValueError('UNSUPPORTED_TRACKED_FIXTURE_ENTRY '+str(relative))
  seen.add(relative);target=destination/relative;target.parent.mkdir(parents=True,exist_ok=True)
  shutil.copy2(source,target)
  data=target.read_bytes();digest.update(mode+b' '+name+b'\0'+hashlib.sha256(data).digest())
 return {'scope':'TRACKED_WORKTREE_BYTES','tracked_files':len(seen),'sha256':digest.hexdigest(),'head':subprocess.check_output(['git','rev-parse','HEAD'],cwd=ROOT,text=True).strip()}

def run(folder,pattern):
 try:
  p=subprocess.run(['node','--test','--test-name-pattern',pattern,'test/readme-reticular.test.mjs'],cwd=folder,stdout=subprocess.PIPE,stderr=subprocess.STDOUT,text=True,timeout=20)
 except subprocess.TimeoutExpired:
  return {'code':124,'appeared':False,'failed':False,'unexpected_failure':True,'tail':'ORACLE_TIMEOUT'}
 results=[(m[1],m[2]) for line in p.stdout.splitlines() if (m:=re.match(r'^(ok|not ok) \d+ - (.+)$',line)) and '# SKIP' not in line and '# TODO' not in line]
 matching=[(status,name) for status,name in results if re.search(pattern,name)]
 return {'code':p.returncode,'appeared':bool(matching),'failed':any(status=='not ok' for status,_ in matching),
         'unexpected_failure':any(status=='not ok' and not re.search(pattern,name) for status,name in results),
         'tests':[name for _,name in matching],'tail':p.stdout[-900:]}

def positive(result):
 return result['code']==0 and result['appeared'] and not result['failed'] and not result['unexpected_failure']

def outcome(base,after):
 if not positive(base):return 'BROKEN_BASELINE'
 if not after['appeared'] or after['unexpected_failure'] or set(after['tests'])!=set(base['tests']):return 'BROKEN_MUTATED_ORACLE'
 if after['code']==1 and after['failed']:return 'KILLED'
 if positive(after):return 'SURVIVED'
 return 'BROKEN_MUTATED_ORACLE'

with tempfile.TemporaryDirectory(prefix='ikant-mutants-') as tmp:
 fixture=Path(tmp)/'baseline';fixture.mkdir();identity=tracked_fixture(fixture)
 baseline=run(fixture,'S1 Gold atlas')
 if not positive(baseline):
  raise SystemExit('BROKEN_BASELINE:'+json.dumps(baseline))
 outcomes=[];baselines={'S1 Gold atlas':baseline}
 for mutant,target,needle,replacement,oracle in CASES:
  if oracle not in baselines:baselines[oracle]=run(fixture,oracle)
  base=baselines[oracle]
  if not positive(base):
   outcomes.append({'mutant':mutant,'oracle':oracle,'outcome':'BROKEN_BASELINE','baseline':base});continue
  with tempfile.TemporaryDirectory(prefix='ikant-mut-') as run_dir:
   spot=Path(run_dir);shutil.copytree(fixture,spot,dirs_exist_ok=True)
   try:mutate(spot/target,needle,replacement)
   except Exception as ex:
    outcomes.append({'mutant':mutant,'oracle':oracle,'outcome':'INVALID_MUTATION','reason':str(ex)});continue
   after=run(spot,oracle)
   status=outcome(base,after)
   outcomes.append({'mutant':mutant,'oracle':oracle,'outcome':status,'baseline_exit':base['code'],
                    'mutated_exit':after['code'],'target':target,'matched_tests':after['tests'],
                    'failure_excerpt':after['tail']})
 report={'schema':'ikant-readme-physical-mutants/1','source_head':identity['head'],'fixture':identity,'baseline_oracles':len(baselines),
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
