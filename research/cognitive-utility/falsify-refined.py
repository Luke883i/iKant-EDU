import json, os, pathlib, subprocess, tempfile
root=pathlib.Path(__file__).resolve().parent
file=root/'qualification-gate.mjs'; original=file.read_bytes(); src=original.decode()
mutants=[('net','net<0n','net<=0n'),('quality','&&preserved',''),('epistemic','epistemicGain||(net<0n&&preserved)','false||(net<0n&&preserved)'),('bypass','if(!prior.eligible)return prior;','if(false)return prior;'),('neutral','// A local eligibility policy','// Neutral. A local eligibility policy')]
def run(p=None):
 env=os.environ.copy();env.pop('REFINED_GATE_OVERRIDE',None)
 if p:env['REFINED_GATE_OVERRIDE']=str(p)
 return subprocess.run(['node','--test',str(root/'qualification-gate.test.mjs')],env=env,capture_output=True,text=True,timeout=60)
pre=run();assert pre.returncode==0,pre.stdout+pre.stderr
out=[]
for name,a,b in mutants:
 assert src.count(a)==1,name
 fd,p=tempfile.mkstemp(prefix='.refinement-',suffix='.mjs',dir=root);os.close(fd);p=pathlib.Path(p)
 try:
  p.write_text(src.replace(a,b));subprocess.run(['node','--check',str(p)],check=True)
  r=run(p);killed=r.returncode!=0 and 'AssertionError' in r.stdout and 'not ok' in r.stdout
  print(name, r.returncode, killed, flush=True)
  assert (r.returncode==0 if name=='neutral' else killed),r.stdout+r.stderr
  out.append({'id':name,'killed':killed,'exit':r.returncode,'log':r.stdout+r.stderr})
 finally:p.unlink()
post=run();assert post.returncode==0 and file.read_bytes()==original
result={'scope':'PHYSICAL_LOCAL_UTILITY_POLICY','adversaries':4,'killed':sum(x['killed'] for x in out),'neutral_preserved':out[-1]['exit']==0,'restored':True,'pre':pre.stdout,'post':post.stdout,'mutants':out}
(root/'refined-mutations.json').write_text(json.dumps(result,indent=2)+'\n');print({k:v for k,v in result.items() if k not in ('pre','post','mutants')})
