import os,subprocess,tempfile,pathlib,json,shutil,hashlib
r=pathlib.Path(__file__).resolve().parent;root=r.parent.parent
mutants=[('semantic-drop','semantic','faculties.mjs',"||(concept==='CHOICE'&&['choice','choices'].includes(w))",''),('semantic-prefix','semantic','faculties.mjs',"['choice','choices'].includes(w)","w.startsWith('choice')"),('recall-drop','recall','core.mjs',r'|what\s+i\s+told\s+you',''),('recall-broaden','recall','core.mjs',r'what\s+i\s+told\s+you','what'),('monitor-blind','monitor','core.mjs','Object.keys(before).filter(k=>stable(before[k])!==stable(after[k]))','[]'),('monitor-confounded','monitor','core.mjs','const comparable=opts.baselineControl===actual;','const comparable=true;'),('monitor-validation','monitor','core.mjs',"((x.already_ablated||x.diagnostic_scope==='ADMISSION_CONFOUNDED')&&x.nonmode_effects.length)",'false'),('monitor-off','monitor','core.mjs',"utilityDiagnostic:process.env.IKANT_RESEARCH_UTILITY_DIAGNOSIS==='ON'",'utilityDiagnostic:true'),('monitor-neutral','monitor','core.mjs','// Read-only same-state causal observability','// Neutral. Read-only same-state causal observability')]
orig={p:(root/'src'/p).read_bytes() for p in ['core.mjs','faculties.mjs']}
with tempfile.TemporaryDirectory() as d:
 d=pathlib.Path(d);(d/'blobs').mkdir();env=os.environ.copy();env['EXPORT_DIR']=str(d/'blobs');env['OUTPUT']=str(d/'strategy.json');p=subprocess.run(['node',str(r/'strategy-candidates.mjs')],env=env,capture_output=True,text=True,timeout=60);assert p.returncode==0,p.stdout+p.stderr
 def make(kind,name):
  p=d/name;shutil.copytree(root/'src',p/'src');shutil.copy(root/'ontology.json',p/'ontology.json');q=p/'src';f={'semantic':('semantic-faculties.candidate.mjs','faculties.mjs'),'recall':('recall-core.candidate.mjs','core.mjs'),'monitor':('diagnostic-core.candidate.mjs','core.mjs')}.get(kind)
  if f:shutil.copy(d/'blobs'/f[0],q/f[1])
  return q
 def run(p,kind,*extra):return subprocess.run(['node',str(r/'candidate-witnesses.mjs'),str(p),kind,*map(str,extra)],capture_output=True,text=True,timeout=60)
 for kind in ['semantic','recall','monitor']:
  a=run(make(kind,'pre-'+kind),kind);assert a.returncode==0,a.stdout+a.stderr
 out=[]
 for name,kind,file,a,b in mutants:
  p=make(kind,name);f=p/file;s=f.read_text();assert s.count(a)==1,(name,s.count(a));f.write_text(s.replace(a,b));assert subprocess.run(['node','--check',str(f)],capture_output=True).returncode==0,name
  x=run(p,kind);killed=x.returncode!=0 and 'AssertionError' in x.stderr;out.append({'id':name,'killed':killed,'exit':x.returncode,'log':x.stdout+x.stderr,'neutral':name.endswith('neutral')})
 for kind in ['semantic','recall','monitor']:
  a=run(make(kind,'post-'+kind),kind);assert a.returncode==0,a.stdout+a.stderr
 a=make('none','instrument-base');b=make('monitor','instrument-monitor');anchor='export function evaluateCausalLesion(input,{ablateReticulum=false,ablateGraph=false,ablateFaculties={},ablateCognitiveDelta=false}={}) {'
 for p in [a,b]:
  f=p/'core.mjs';s=f.read_text();assert s.count(anchor)==1;f.write_text(s.replace(anchor,anchor+'\n globalThis.__c=(globalThis.__c??0)+1;'))
 x=run(b,'instrument',a);assert x.returncode==0,x.stdout+x.stderr;counts=[json.loads(line) for line in x.stdout.splitlines() if line.startswith('{')];assert len(counts)==4
assert all((root/'src'/p).read_bytes()==v for p,v in orig.items());result={'scope':'PHYSICAL_DISPOSABLE_STRATEGY_SOURCE_MUTANTS','adversaries':len(mutants)-1,'killed':sum(x['killed'] for x in out if not x['neutral']),'neutral_preserved':out[-1]['exit']==0,'restored':True,'actual_call_counts':counts,'mutants':out};(r/'candidate-mutations.json').write_text(json.dumps(result,indent=2)+'\n');print({k:v for k,v in result.items() if k!='mutants'});assert result['killed']==result['adversaries'] and result['neutral_preserved']
