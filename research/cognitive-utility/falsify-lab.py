import os,subprocess,tempfile,pathlib,json
root=pathlib.Path(__file__).resolve().parent
s=(root/'lab.mjs').read_text(); original=(root/'lab.mjs').read_bytes()
mutants=[
 ('scope','e[5]===0&&e[6]===1','e[6]===1'),
 ('freshness','e[6]===1&&e[7]===1','e[7]===1'),
 ('licensed-first',"(!path.length?e[2]!==0:(e[2]!==0&&e[2]!==license))","(e[2]!==0&&e[2]!==license)"),
 ('contrary','if(clean&&denied.has(`0/${n-1}/0`))return null;','if(false)return null;'),
 ('family','graphProof(edges.filter(e=>e[4]!==family),n,license)','graphProof(edges,n,license)'),
 ('admission','before.status!==D||!members.length||!members.every(eligible)','!members.length||!members.every(eligible)'),
 ('diagnostic-blind',"const dimensions=['inference','decision','obligations','memory','concepts','relations','answer'];","const dimensions=['decision'];"),
 ('unearned-benefit',"benefit:'UNQUALIFIED_WITHOUT_ORACLE'","benefit:'VERIFIED'"),
 ('recurrence-context','(losses.get(query.context)??0)>=1.5','total>=1.5'),
 ('feedback-binding','if(!e.bound||!e.authorized)continue;','if(false)continue;'),
 ('reflection-budget','>=1.5&&query.budget>0&&!query.already,global:', '>=1.5&&!query.already,global:'),
 ('critical-gate','||r.criticalFailure||r.unsupportedRegression','||r.unsupportedRegression'),
 ('noninferiority-margin','<-.10*g.length','<-10*g.length'),
 ('cost','>1.10*g.reduce((s,r)=>s+r.costA,0)','>10000*g.reduce((s,r)=>s+r.costA,0)'),
 ('type-validation','!validRow(r)||seen.has(r.id)','seen.has(r.id)'),
 ('no-benefit','return benefit?{eligible:true','return true?{eligible:true'),
 ('authority',"reason:'LOCAL_ELIGIBLE_FOR_REVIEW',authority:0","reason:'LOCAL_ELIGIBLE_FOR_REVIEW',authority:1"),
 ('neutral','// Research only.','// Research only. Neutral comment.')]
def run(path=None):
 env=os.environ.copy();env.pop('LAB_OVERRIDE',None)
 if path:env['LAB_OVERRIDE']=str(path)
 return subprocess.run(['node','--test',str(root/'witnesses.test.mjs')],env=env,capture_output=True,text=True,timeout=60)
pre=run();assert pre.returncode==0,pre.stdout+pre.stderr
out=[]
with tempfile.TemporaryDirectory() as d:
 for name,a,b in mutants:
  assert s.count(a)==1,(name,s.count(a));p=pathlib.Path(d)/(name+'.mjs');p.write_text(s.replace(a,b));check=subprocess.run(['node','--check',str(p)],capture_output=True);assert check.returncode==0,name
  r=run(p);killed=r.returncode!=0 and 'AssertionError' in r.stdout and 'not ok' in r.stdout
  out.append({'id':name,'killed':killed,'exit':r.returncode,'expected_neutral':name=='neutral','log':r.stdout+r.stderr});
post=run();assert post.returncode==0 and (root/'lab.mjs').read_bytes()==original
result={'scope':'PHYSICAL_RESEARCH_SOURCE_MUTANTS_NOT_SEMANTIC_INPUT_COUNT','adversaries':len(mutants)-1,'killed':sum(x['killed'] for x in out if not x['expected_neutral']),'neutral_preserved':out[-1]['exit']==0,'restored':True,'pre':pre.stdout,'post':post.stdout,'mutants':out};(root/'lab-mutations.json').write_text(json.dumps(result,indent=2)+'\n');print({k:v for k,v in result.items() if k not in ('pre','post','mutants')});assert result['killed']==result['adversaries'] and result['neutral_preserved']
