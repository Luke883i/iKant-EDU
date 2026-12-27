"""PC/1 full local consumer campaign; synthetic typed recipes, real HTML renderer.
No Node, grants, dispatch, network, or native ChatGPT observation.
"""
import argparse, base64, hashlib, html, importlib.util, json, pathlib, random, re, types
ROOT=pathlib.Path(__file__).resolve().parents[1]
REGIONS=('ESITO','A','B','PROVA','EDGE','NEXT')
SUPPORT=REGIONS[2:]
PHASES=('H0_INITIAL','H0_REFRESH','H1_BLOCKED','H2_CONSENT','READY','ADMITTED','HOST_ONLY','NO_NEW_A','UNRESOLVED')
GATES=('handoff_transfer','recover_handoff_metadata','verify_handoff','decide_diary','inspect_evidence','challenge','review_sources','recover_runner','reconcile_same_id')
TITLES=('Acquisisci lo ZIP verificato','Trova il pacchetto verificato','Verifica il pacchetto','Scegli se usare il diario','Esamina le prove disponibili','Metti alla prova la risposta','Consulta il contratto','Verifica il runner originale','Recupera la richiesta originale')
OTHER=('sources','alternatives','apply','perspective','revise','stop')
DIMS=(9,4,4,2,2,4,8,4,17)

def load(p):
 s=importlib.util.spec_from_file_location(p.stem,p);m=importlib.util.module_from_spec(s);s.loader.exec_module(m);return m

def encoded(s):return html.escape(s or '',quote=True).replace('\r','&#13;')
def exact(page,tag,ident,text):return f'id="{ident}">{encoded(text)}</{tag}>' in page

def make_case(index,values,originals):
 ph,status,rights,permission,denied,asset_mode,extra,link_mode,variant=values
 phase=PHASES[ph];fresh=ph==5;gate=GATES[ph];gate_title=TITLES[ph]
 link={'title':'ikant-session-'+'a'*40+'.zip','url':'https://github.com/Luke883i/iKant-EDU/actions/runs/10/artifacts/20'} if ph in (0,1) and link_mode else None
 qualified=link is not None and link_mode in (1,2)
 if ph in (0,1):gate,gate_title=(GATES[0],TITLES[0]) if qualified else (GATES[1],TITLES[1])
 # Alternate status/rights/denial/availability/context combinations across full views.
 selected={r:bool(rights&(1<<i)) and not denied for i,r in enumerate(('logo','voice'))}
 assets={r:(b'corrupt' if asset_mode==2 else None if asset_mode==1 or (asset_mode==3 and r=='voice') else originals[r]) for r in originals}
 actual={r:selected[r] and bool(permission) and assets[r]==originals[r] for r in originals}
 roles=[dict(role=r,placement=anchor,display_px=px,required=True,uri=None,alt=alt,visibility='NOT_ATTESTED',reason='FIXTURE_SELECTED' if selected[r] else 'RIGHTS_NOT_OBSERVED',local_embedded=selected[r]) for r,anchor,px,alt in (('logo','R0_HEADER',34,'OneShell'),('voice','R2_A_IDENTITY',46,'iKant'))]
 limits=['Native ChatGPT e consegna non attestate',f'Limite {index}: < & >']+[f'Limite materiale {i}' for i in range(3) if extra&(1<<i)]
 atoms=[{'id':'HOST.child_alive','value':ph!=7},{'id':'fixture.index','value':index}]
 proposals=[dict(id=i,kind='NECESSARY_PROPOSAL' if i==gate else 'READ_ONLY',dispatch=False,revalidate=True) for i in [gate]+[i for i in OTHER if i!=gate][:5]]
 esito=('NOT_RUN','UNKNOWN','PASS_SCOPED','BLOCKED_EXTERNAL')[status]
 v=dict(order=list(REGIONS),authority=0,new_turn=False,native_visibility='NOT_ATTESTED',phase=phase,ESITO=esito,A=f'Originale {index}: α < & >\n  due spazi\r.' if fresh else '',B=dict(host=f'Host {index} / {variant}: < & >',machine_original=f'B macchina {index}'),PROVA=dict(summaries=[dict(title='Core',value=esito),dict(title='Controllo',value=f'Osservazione {index}')],machine_original=f'PROVA macchina {index}',atoms=atoms,link=link),EDGE=dict(material=limits,machine_original=f'EDGE macchina {index}'),NEXT=dict(gate=gate,proposals=proposals,observed=f'Gate osservato {index}',original=f'NEXT macchina {index}',diary_intents=[dict(label='Diario opt-out')] if ph==3 else [],link_disposition='QUALIFIED_TRANSFER' if qualified else 'EVIDENCE_ONLY_RECONCILE_FIRST' if link else 'NONE',operational_links_max=int(qualified)))
 recipe=dict(view=v,roles=roles,head='a'*40,frame_id=f'pc-{index}',authority=0,new_turn=False,native_visibility='NOT_ATTESTED')
 return recipe,assets,actual,gate_title

def oracle(page,recipe,actual,originals,gate_title):
 v=recipe['view'];regions=re.findall(r'<section data-region="([A-Z]+)"',page)
 if regions!=list(REGIONS) or page.count('<article>')!=1 or page.count('<details>')!=4 or page.count('<summary id="h-')!=4 or '<details ' in page or '<script' in page or '<button' in page or 'white-space:nowrap' in page:return False
 if not exact(page,'div','a-original',v['A']) or not exact(page,'div','status-original',v['ESITO']):return False
 regions_html={k:page.split(f'<section data-region="{k}"',1)[1].split('</section>',1)[0] for k in REGIONS}
 if any('<details' in regions_html[k] for k in REGIONS[:2]):return False
 if 'data-anchor="R0_HEADER"' not in page or 'data-anchor="R2_A_IDENTITY"' not in regions_html['A']:return False
 summaries={}
 for k in SUPPORT:
  region=regions_html[k];m=re.search(r'<details><summary id="h-'+k+r'">(.*?)</summary>(.*)</details>$',region,re.S)
  if not m or '<details' in m[2]:return False
  summaries[k]=m[1]
 for r,px in (('logo',34),('voice',46)):
  if actual[r]:
   if page.count(f'<img data-role="{r}"')!=1 or f'width="{px}" height="{px}" src="data:image/png;base64,'+base64.b64encode(originals[r]).decode()+'"' not in page:return False
  elif f'<img data-role="{r}"' in page or f'data-missing-role="{r}"' not in page:return False
 if page.count('id="host-voice-service"')!=int(not v['A']):return False
 if not v['A'] and ('id="host-voice-service"' not in summaries['B'] or '<em>Host — voce iKant non attiva in questo frame:' not in summaries['B']):return False
 if encoded(v['phase']) not in summaries['B']:return False
 if any(encoded(x['title']+': '+x['value']) not in summaries['PROVA'] for x in v['PROVA']['summaries']):return False
 if any(encoded(x) not in summaries['EDGE'] for x in v['EDGE']['material']):return False
 if any(not actual[r] for r in actual) and 'id="local-identity-gaps"' not in summaries['EDGE']:return False
 if encoded(gate_title) not in summaries['NEXT'] or encoded(v['NEXT']['observed']) not in summaries['NEXT']:return False
 link=v['PROVA']['link'];expected=[link['url']] if link and v['NEXT']['link_disposition']=='QUALIFIED_TRANSFER' else []
 if re.findall(r'<a href="([^"]+)"',page)!=expected:return False
 if link and encoded(link['title']) not in summaries['PROVA']:return False
 for k,ident in (('B','b-machine'),('PROVA','prova-machine'),('EDGE','edge-machine')):
  if not exact(page,'div',ident,v[k]['machine_original']):return False
 if not exact(page,'div','b-host',v['B']['host']) or not exact(page,'div','next-machine',v['NEXT']['original']) or not exact(page,'div','next-observed',v['NEXT']['observed']):return False
 for ident,data in (('proof-atoms',v['PROVA']['atoms']),('diary-intents',v['NEXT']['diary_intents']),('recipe-exact',recipe)):
  m=re.search(r'<pre id="'+ident+r'">(.*?)</pre>',page,re.S)
  if not m or m[1]!=encoded(json.dumps(data,ensure_ascii=False,sort_keys=True,indent=2,allow_nan=False)):return False
 if re.findall(r'data-intent="([^"]+)"',page)!=[p['id'] for p in v['NEXT']['proposals']] or page.count('data-dispatch="false"')!=6 or page.count('data-revalidate="true"')!=6:return False
 return True

def lesion(page,recipe,actual,gate_title,k):
 v=recipe['view'];ed=encoded(v['EDGE']['material'][0]);phase=encoded(v['phase'])
 replacements=(('<details>','<details open>'),('data-region="PROVA"','data-region="B"'),('id="a-original">','id="a-original">forged '),('id="a-original">','id="a-original"><details>'),('data-role="logo"' if actual['logo'] else 'data-missing-role="logo"','data-role="forged"'),('data-role="voice"' if actual['voice'] else 'data-missing-role="voice"','data-role="forged"'),('data-anchor="R2_A_IDENTITY"','data-anchor="wrong"'),('id="proof-atoms"','id="lost-atoms"'),('id="b-machine">','id="b-machine">forged '),(phase+' · ','FALSE_STATUS · '),(ed,'HIDDEN_LIMIT'),(encoded(gate_title),'HIDDEN_GATE'),('id="h-PROVA">','id="h-PROVA"><a href="https://example.invalid/forged">forged</a>'),('id="host-voice-service"' if not v['A'] else 'id="h-B">','id="missing-service"' if not v['A'] else 'id="h-B"><span id="host-voice-service">fake</span>'),('id="next-machine"','id="lost-next"'),('data-dispatch="false"','data-dispatch="true"'),('</details>','<details><summary>nested</summary></details></details>'),('white-space:normal','white-space:nowrap'),('</article>','<script>0</script></article>'),('id="recipe-exact">','id="lost-recipe">'))
 old,new=replacements[k];assert old in page,(k,old);return page.replace(old,new,1)

def run(root,n=100000,shards=1,shard=0):
 assert 0<=shard<shards
 c=load(root/'scripts/oneshell-consumer.py');brand=load(root/'scripts/host-brand-transport.py');originals={r:(root/'assets/branding'/brand.SPECS[r][0]).read_bytes() for r in ('logo','voice')};assert all(brand.checked(r,b) for r,b in originals.items())
 recipe=None;c.load=lambda _:types.SimpleNamespace(prepare_v31_frame=lambda *a,**kw:recipe,brand=brand)
 total=1
 for d in DIMS:total*=d
 rng=random.Random(193194);killed=[0]*20;neutral=0;digest=hashlib.sha256()
 for i,x in enumerate(rng.sample(range(total),n)):
  if i%shards!=shard:continue
  vals=[]
  for d in DIMS:vals.append(x%d);x//=d
  recipe,assets,actual,title=make_case(i,vals,originals)
  result=c.render_field(None,local_preview_authorized=bool(vals[3]),assets=assets);page=result['html']
  assert result['recipe']==recipe and result['native_visibility']=='NOT_ATTESTED' and result['authority']==0 and result['new_turn'] is False
  assert oracle(page,recipe,actual,originals,title),('candidate',i,vals)
  k=i%len(killed);assert not oracle(lesion(page,recipe,actual,title,k),recipe,actual,originals,title),('survivor',i,k);killed[k]+=1
  if i%100==0:assert oracle(page.replace('</article>','<!-- neutral --></article>',1),recipe,actual,originals,title);neutral+=1
  digest.update(result['html_sha256'].encode())
 return dict(cases=sum(killed),shards=shards,shard=shard,mutants=sum(killed),families=killed,neutral=neutral,survivors=0,source_sha256=hashlib.sha256((root/'scripts/oneshell-consumer.py').read_bytes()).hexdigest(),campaign_sha256=digest.hexdigest(),scope='REAL_HTML_CONSUMER_SYNTHETIC_TYPED_INPUTS',native_visibility='NOT_ATTESTED')

if __name__=='__main__':
 ap=argparse.ArgumentParser();ap.add_argument('--root',type=pathlib.Path,default=ROOT);ap.add_argument('--cases',type=int,default=100000);ap.add_argument('--shards',type=int,default=1);ap.add_argument('--shard',type=int,default=0);a=ap.parse_args();print(json.dumps(run(a.root,a.cases,a.shards,a.shard),sort_keys=True))
