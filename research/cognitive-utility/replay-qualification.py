#!/usr/bin/env python3
"""Replay frozen research against authentic historical Git, not independent utility."""
import hashlib, io, json, os, pathlib, shutil, subprocess, tarfile, tempfile
r=pathlib.Path(__file__).resolve().parent
root=r.parent.parent
read=lambda p:json.loads(p.read_text())
sha=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
def git(*args):return subprocess.check_output(['git',*args],cwd=root).decode().strip()
m=read(r/'qualification-manifest.json')
base=m['base']
assert base=='614c6e7a415cbefbed3fddb05790ac05bd1265f3'
assert m['authority']==0 and m['external']=='BLOCKED_EXTERNAL'
assert git('rev-parse',base+'^{tree}')==m['base_tree']
assert sha(r/'EXANTE.json')==m['exante_sha256']
assert len(m['pins'])==32
for pin in m['pins']:
 assert git('hash-object',pin['path'])==pin['blob'],pin['path']
 assert git('rev-parse','HEAD:'+pin['path'])==pin['blob'],pin['path']
for pin in read(r/'source-pins.json')['pins']:
 assert git('rev-parse',base+':'+pin['path'])==pin['remote'],pin['path']
if os.environ.get('PR_BASE_SHA')==base:
 assert not git('diff','--name-only',base,'HEAD','--','src','project','assets/branding','package.json','ontology.json','contracts/canonical-roadmap.json')
 seed=read(root/'contracts/cognitive-strategy-revision-seed.json')
 assert seed['activation']=={'default':'OFF','auto_admission':False,'implemented':False} and seed['authority']==0
for p in r.glob('frozen-*.sha256'):
 for line in p.read_text().splitlines():
  h,n=line.split(None,1);assert sha(r/n)==h,n
s=read(r/'evidence-summary.json')
with tempfile.TemporaryDirectory(prefix='ikant-authentic-utility-') as d:
 work=pathlib.Path(d)
 with tarfile.open(fileobj=io.BytesIO(subprocess.check_output(['git','archive','--format=tar',base],cwd=root))) as t:
  t.extractall(work,filter='data')
 lab=work/'research/cognitive-utility'
 shutil.copytree(r,lab)
 def run(*cmd):subprocess.run(cmd,cwd=work,check=True)
 def run_r(name):run('node',str(lab/name))
 run_r('semantic-campaign.mjs');n=read(lab/'semantic-results.json')
 assert n['total']==s['semantic']['total']==1000000 and n['oracle_mismatches']==s['semantic']['oracle_mismatches']==0
 assert [{k:x[k] for k in ('id','distinct','attempts','corpus_sha256','counts')} for x in n['experiments']]==s['semantic']['experiments']
 run_r('native-study.mjs');n=read(lab/'native-results.json')['summary'];skip={'local_cpu','ref_cpu','local_ms','ref_ms'}
 assert {k:v for k,v in n.items() if k not in skip}=={k:v for k,v in s['native'].items() if k not in skip}
 run_r('review-observations.mjs');assert read(lab/'diagnostic-results.json')['summary']==s['diagnostic']
 run_r('strategy-candidates.mjs');n=read(lab/'strategy-results.json')
 assert n['summary']==s['strategies'] and n['source_blobs']==s['strategy_blobs']
 run('node','--test',str(lab/'witnesses.test.mjs'))
 run('python3',str(lab/'falsify-lab.py'));run('python3',str(lab/'falsify-candidates.py'))
 for filename,key in [('lab-mutations.json','research'),('candidate-mutations.json','candidates')]:
  n=read(lab/filename);assert {k:n[k] for k in s['physical'][key]}==s['physical'][key]
 run('python3',str(lab/'falsify-refined.py'));n=read(lab/'refined-mutations.json')
 assert n['adversaries']==n['killed']==4 and n['neutral_preserved'] and n['restored']
 matrix=next(json.loads(line.removeprefix('# ')) for line in n['post'].splitlines() if line.startswith('# {"scope":"REFINED_GATE_FINITE_MATRIX"'))
 assert all(matrix[k]==m['refinement'][k] for k in ['n','eligible','rejectedPrior'])
 out=pathlib.Path(os.environ.get('RUNNER_TEMP',d))/'cognitive-utility-evidence'
 out.mkdir(exist_ok=True)
 for name in ['semantic-results.json','native-results.json','diagnostic-results.json','strategy-results.json','lab-mutations.json','candidate-mutations.json','refined-mutations.json']:
  shutil.copyfile(lab/name,out/name)
 print('PASS_SCOPED U0-U7: exact historical Git, frozen models/native research, refined policy and physical falsifiers. U8 and external admission separate.')
