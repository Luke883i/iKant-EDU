"""OneShell 1.0.133 N3: read-only evidence boundary for local/target delivery.
No network, author callback, grant, runtime access or native visibility authority.
Caller observations are not signatures. A matching source is not pixel evidence.
The local audit is only meaningful with a separately instrumented local browser.
"""
import base64, hashlib, importlib.util, io, json, pathlib
from html.parser import HTMLParser
from copy import deepcopy

HERE=pathlib.Path(__file__).parent
ROLES=('logo','voice')
STAGES=('acquisition','integrity','rights','selection','emission','capture','receipt','contrast','visibility')

def load(name):
 p=HERE/(name+'.py');s=importlib.util.spec_from_file_location(name,p);m=importlib.util.module_from_spec(s);s.loader.exec_module(m);return m

def sha(b):return hashlib.sha256(b).hexdigest()
def canon(x):return sha(json.dumps(x,ensure_ascii=False,sort_keys=True,separators=(',',':'),allow_nan=False).encode())

def prepare(field, *, local_preview_authorized=False, editorial=None, target_scope=None, **scope):
 """Compile via the N2 consumer; two surface ledgers, no attempt side effect."""
 c=load('oneshell-consumer');p=load('host-brand-plan');out=c.render_field(field,local_preview_authorized=local_preview_authorized,editorial=editorial,**scope)
 recipe=out['recipe'];binding={k:recipe[k] for k in ('head','frame_id','surface','configuration')};binding.update(recipe_sha256=canon(recipe),html_sha256=out['html_sha256'])
 target=None
 if target_scope is not None:
  if type(target_scope) is not dict or target_scope.get('local_reference_only') or target_scope.get('surface')==recipe['surface'] or target_scope.get('head')!=recipe['head'] or target_scope.get('expected_plan_sha256')!=scope['expected_plan_sha256']:raise ValueError('TARGET_SCOPE_INVALID')
  # The target must preserve the same machine view, not reinterpret the phase.
  target=p.prepare_v31_frame(field,**target_scope)
  if target['view']!=recipe['view']:raise ValueError('TARGET_VIEW_MISMATCH')
 rows=[]
 for row in recipe['roles']:
  role=row['role'];data=scope['assets'].get(role);name,blob,digest,size,dim=p.brand.SPECS[role]
  verified=type(data) is bytes and p.brand.checked(role,data)
  exact=scope['metadata'].get(role)=={'repository':p.brand.REPOSITORY,'path':'assets/branding/'+name,'blob':blob,'size':size,'head':recipe['head']}
  local=c.local_image_reason(row,data,local_preview_authorized,p.brand)
  # Acquisition and integrity are deliberately independent of metadata qualification.
  common={'acquisition':'BYTES_OBSERVED' if data is not None else 'BYTES_NOT_OBSERVED','integrity':'CANONICAL_BYTES_VERIFIED' if verified else 'BYTES_INVALID' if data is not None else 'NOT_OBSERVED','rights':'CALLER_RIGHT_OBSERVED' if scope['rights'].get(role) is True else 'RIGHT_NOT_OBSERVED'}
  target_row=next((x for x in target['roles'] if x['role']==role),None) if target else None
  native={'acquisition':'TARGET_BYTES_NOT_OBSERVED','integrity':'TARGET_BYTES_NOT_OBSERVED','rights':'CALLER_TARGET_RIGHT_OBSERVED' if target and target_scope['rights'].get(role) is True else 'TARGET_RIGHT_NOT_OBSERVED','selection':target_row['reason'] if target_row else 'TARGET_SCOPE_NOT_OBSERVED','emission':'NOT_OBSERVED','capture':'NOT_OBSERVED','receipt':'NOT_OBSERVED','contrast':'NOT_OBSERVED','visibility':'NOT_ATTESTED'}
  loc={**common,'selection':local,'emission':'SOURCE_PREPARED_ONLY' if local=='LOCAL_IMAGE_SELECTED' else 'OMITTED','capture':'NOT_OBSERVED','receipt':'NOT_OBSERVED','contrast':'NOT_OBSERVED','visibility':'NOT_OBSERVED'}
  rows.append({'role':role,'asset_sha256':digest,'asset_blob':blob,'size':size,'metadata_exact':exact,'placement':row['placement'],'display_px':row['display_px'],'uri_candidate':target_row['uri'] if target_row else None,'local':loc,'native':native})
 packet={'schema':'ikant-oneshell-last-mile/1','binding':binding,'consumer':out,'target_recipe':target,'target_recipe_sha256':canon(target) if target else None,'roles':rows,'native_visibility':'NOT_ATTESTED','authority':0,'new_turn':False,'native_adapter':'NOT_OBSERVED','effect':'NONE'}
 packet['manifestation']=manifestation(packet)
 validate_packet(packet)
 return packet

class Images(HTMLParser):
 def __init__(self):super().__init__(convert_charrefs=True);self.images=[]
 def handle_starttag(self,tag,attrs):
  if tag=='img':self.images.append(dict(attrs))

def capture_binding(packet,theme,width):
 return {**packet['binding'],'channel':'LOCAL_REFERENCE_BROWSER','theme':theme,'viewport_width':width}

def png_bytes(value):
 if type(value) is not str or not value.startswith('data:image/png;base64,'):raise ValueError('IMAGE_SOURCE_INVALID')
 try:return base64.b64decode(value.split(',',1)[1],validate=True)
 except Exception as e:raise ValueError('IMAGE_SOURCE_INVALID') from e

def pixel_readback(png,px,canonical):
 """Measure canonical dark-ink shape inside the circular backing.
 The browser crop can include one extra device pixel due to CSS subpixels.
 The exact CSS geometry is checked independently. This is a local visual
 discriminator, not a proof of arbitrary screenshot origin or WCAG compliance.
 """
 from PIL import Image
 with Image.open(io.BytesIO(png)) as im:
  if im.format!='PNG' or any(n not in (px,px+1) for n in im.size):raise ValueError('SCREENSHOT_GEOMETRY_INVALID')
  actual=im.convert('RGB');geometry=list(im.size)
 with Image.open(io.BytesIO(canonical)) as original:
  src=original.convert('RGBA');src.thumbnail((px,px),Image.Resampling.LANCZOS)
  bg=Image.new('RGBA',(px,px),'white');bg.alpha_composite(src,((px-src.width)//2,(px-src.height)//2))
 mask={(x,y) for y in range(px) for x in range(px) if (x-(px-1)/2)**2+(y-(px-1)/2)**2<(px/2-2)**2}
 expected={(x,y) for x,y in mask if max(bg.getpixel((x,y))[:3])<=100}
 observed={(x,y) for y in range(actual.height) for x in range(actual.width) if max(actual.getpixel((x,y)))<=100}
 scores=[]
 for dx in (-1,0,1):
  for dy in (-1,0,1):
   z={(x+dx,y+dy) for x,y in observed}&mask
   scores.append(2*len(expected&z)/(len(expected)+len(z)) if expected or z else 0)
 return {'sha256':sha(png),'geometry':geometry,'dark_pixels':len(observed),'total_pixels':actual.width*actual.height,'canonical_ink_similarity':max(scores)}

def _validate_base_packet(packet):
 """Reject contradictory nested attestations before the local observer runs.
 A packet is still a caller observation, not an authenticated external receipt.
 """
 if packet['schema']!='ikant-oneshell-last-mile/1' or type(packet['authority']) is not int or packet['authority']!=0 or packet['native_visibility']!='NOT_ATTESTED' or packet['new_turn'] is not False or packet['effect']!='NONE' or packet['native_adapter']!='NOT_OBSERVED':raise ValueError('PACKET_INVALID')
 recipe=packet['consumer']['recipe'];binding=packet['binding'];target=packet['target_recipe'];p=load('host-brand-plan')
 if canon(recipe)!=binding['recipe_sha256']:raise ValueError('RECIPE_MISMATCH')
 if sha(packet['consumer']['html'].encode())!=binding['html_sha256']:raise ValueError('HTML_MISMATCH')
 if any(binding[k]!=recipe[k] for k in ('head','frame_id','surface','configuration')) or packet['consumer']['html_sha256']!=binding['html_sha256']:raise ValueError('PACKET_BINDING_INVALID')
 if target is not None:
  if canon(target)!=packet['target_recipe_sha256'] or target['surface']==recipe['surface'] or target['view']!=recipe['view'] or target['head']!=recipe['head']:raise ValueError('TARGET_RECIPE_MISMATCH')
 elif packet['target_recipe_sha256'] is not None:raise ValueError('TARGET_RECIPE_MISMATCH')
 if [r['role'] for r in packet['roles']]!=list(ROLES) or [r['role'] for r in recipe['roles']]!=list(ROLES):raise ValueError('PACKET_ROLES_INVALID')
 for row,r in zip(packet['roles'],recipe['roles']):
  role=row['role'];name,blob,digest,size,dim=p.brand.SPECS[role]
  if (row['asset_sha256'],row['asset_blob'],row['size'],row['display_px'],row['placement'])!=(digest,blob,size,r['display_px'],r['placement']):raise ValueError('PACKET_ROLE_BINDING_INVALID')
  native=row['native'];local=row['local'];tr=next((x for x in target['roles'] if x['role']==role),None) if target else None
  if set(native)!=set(STAGES) or set(local)!=set(STAGES):raise ValueError('STAGE_SCHEMA_INVALID')
  if native['visibility']!='NOT_ATTESTED' or any(native[k]!='NOT_OBSERVED' for k in ('emission','capture','receipt','contrast')):raise ValueError('FALSE_TARGET_ATTESTATION')
  if native['acquisition']!='TARGET_BYTES_NOT_OBSERVED' or native['integrity']!='TARGET_BYTES_NOT_OBSERVED' or native['rights'] not in ('TARGET_RIGHT_NOT_OBSERVED','CALLER_TARGET_RIGHT_OBSERVED') or (not target and native['rights']!='TARGET_RIGHT_NOT_OBSERVED'):raise ValueError('TARGET_SCOPE_INVALID')
  if row['uri_candidate']!=(tr['uri'] if tr else None) or native['selection']!=(tr['reason'] if tr else 'TARGET_SCOPE_NOT_OBSERVED'):raise ValueError('TARGET_SELECTION_MISMATCH')
  if any(local[k]!='NOT_OBSERVED' for k in ('capture','receipt','contrast','visibility')) or local['emission']!=('SOURCE_PREPARED_ONLY' if local['selection']=='LOCAL_IMAGE_SELECTED' else 'OMITTED'):raise ValueError('FALSE_LOCAL_ATTESTATION')
  embedded=r.get('local_embedded') is True
  if embedded and (recipe['surface']!='verified-local-reference' or r['uri'] is not None or r['reason']!='LOCAL_CANONICAL_REFERENCE_CANDIDATE' or not row['metadata_exact']):raise ValueError('LOCAL_REFERENCE_SCOPE_INVALID')
  if local['selection']=='LOCAL_IMAGE_SELECTED' and (not (r['uri'] or embedded) or local['integrity']!='CANONICAL_BYTES_VERIFIED' or local['rights']!='CALLER_RIGHT_OBSERVED'):raise ValueError('LOCAL_SELECTION_MISMATCH')

def validate_packet(packet):
 """The carrier accepts only a complete, internally consistent manifestation."""
 if packet.get('manifestation')!=manifestation(packet):raise ValueError('OLMK_MANIFEST_MISMATCH')


def audit_local(packet, *, source, observation, theme, width):
 """Compare actual source and separate DOM/pixel observations. Local scope only.
 The caller must own the independent browser instrumentation; this function
 validates correlation/content, not the identity of an arbitrary observer.
 """
 validate_packet(packet)
 if type(source) is not str or sha(source.encode())!=packet['binding']['html_sha256'] or source!=packet['consumer']['html']:raise ValueError('SOURCE_MISMATCH')
 if theme not in ('light','dark') or type(width) is not int or width<1:raise ValueError('OBSERVATION_SCOPE_INVALID')
 if type(observation) is not dict or set(observation)!={'binding','images'} or observation['binding']!=capture_binding(packet,theme,width) or type(observation['images']) is not list:raise ValueError('OBSERVATION_BINDING_INVALID')
 parser=Images();parser.feed(source);p=load('host-brand-plan');rows=deepcopy(packet['roles']);selected=[r for r in rows if r['local']['selection']=='LOCAL_IMAGE_SELECTED'];expected=[r['role'] for r in selected]
 if [r.get('data-role') for r in parser.images]!=expected or [r.get('role') for r in observation['images']]!=expected:raise ValueError('IMAGE_ROLE_ORDER_MISMATCH')
 for row,src,obs in zip(selected,parser.images,observation['images']):
  role=row['role'];px=row['display_px'];data=png_bytes(src.get('src'));received=png_bytes(obs.get('src'))
  if not p.brand.checked(role,data) or received!=data:raise ValueError('IMAGE_BYTES_MISMATCH')
  if (src.get('width'),src.get('height'))!=(str(px),str(px)) or obs.get('geometry')!=[px,px] or obs.get('placement')!=row['placement'] or obs.get('complete') is not True or obs.get('natural')!=list(p.brand.SPECS[role][4]):raise ValueError('IMAGE_GEOMETRY_OR_LOAD_MISMATCH')
  if obs.get('visible') is not True or obs.get('backing')!='rgb(255, 255, 255)' or obs.get('opacity')!=1:raise ValueError('IMAGE_NOT_VISIBLE_OR_BACKING_INVALID')
  pix=pixel_readback(obs['png'],px,data)
  if pix['dark_pixels']<5 or pix['canonical_ink_similarity']<0.8:raise ValueError('IMAGE_INK_NOT_OBSERVED')
  row['local'].update(emission='LOCAL_SOURCE_SUBMITTED',capture='MATCHED_SOURCE_AND_DOM',receipt='CANONICAL_DATA_URI_AND_DECODE_OBSERVED',contrast='LOCAL_DARK_INK_ON_WHITE_OBSERVED',visibility='LOCAL_BROWSER_PIXELS_OBSERVED');row['local_pixels']=pix
 # Native never inherits local success; omitted roles never acquire a visibility result.
 return {'schema':'ikant-oneshell-last-mile-audit/1','binding':deepcopy(observation['binding']),'roles':rows,'local_status':'LOCAL_BROWSER_PASS_SCOPED' if len(selected)==2 else 'LOCAL_EXPECTED_OMISSIONS_PASS_SCOPED','native_visibility':'NOT_ATTESTED','authority':0,'new_turn':False,'effect':'NONE'}


# OLMK / 1.0.134 candidate: same consumer, no new cognitive or state owner.
PLACEMENTS={'logo':('R0_HEADER',34),'voice':('R2_A_IDENTITY',46)}

def manifestation(packet):
 """Derived immutable instruction envelope. Not a grant or native adapter."""
 _validate_base_packet(packet)
 recipe=packet['consumer']['recipe']; view=recipe['view']
 if tuple(view['order'])!=('ESITO','A','B','PROVA','EDGE','NEXT'):raise ValueError('OLMK_ORDER')
 roles=[]
 for r in packet['roles']:
  anchor,px=PLACEMENTS[r['role']]
  if (r['placement'],r['display_px'])!=(anchor,px):raise ValueError('OLMK_PLACEMENT')
  roles.append({'role':r['role'],'anchor':anchor,'px':px,'blob':r['asset_blob'],'sha256':r['asset_sha256'],'local_selected':r['local']['selection']=='LOCAL_IMAGE_SELECTED','target_uri':r['uri_candidate']})
 body={'schema':'ikant-olmk-manifest/1','version':'1.0.134','binding':deepcopy(packet['binding']),'roles':roles,'order':list(view['order']),'a_sha256':sha(view['A'].encode()),'next_ids':[p['id'] for p in view['NEXT']['proposals']],'gate':view['NEXT']['gate'],'native_visibility':'NOT_ATTESTED','authority':0,'effect':'NONE'}
 return {'manifest':body,'sha256':canon(body)}

def audit_placement(packet, observation):
 """Check independent DOM geometry/content. Does not attest observer identity.
 Existing audit_local remains responsible for byte/pixel correlation.
 """
 envelope=manifestation(packet)
 if packet.get('manifestation')!=envelope:raise ValueError('OLMK_MANIFEST_MISMATCH')
 m=envelope['manifest']; view=packet['consumer']['recipe']['view']
 if observation['manifest_sha256']!=manifestation(packet)['sha256']:raise ValueError('OLMK_OBSERVATION_BINDING')
 if not observation['anchor_structure'] or observation['articles']!=1 or observation['order']!=m['order'] or observation['a']!=view['A'] or observation['next_ids']!=m['next_ids'] or observation['gate']!=m['gate']:raise ValueError('OLMK_FRAME')
 if observation['status']!=view['ESITO'] or observation['host']!=view['B']['host'] or observation['next_observed']!=(view['NEXT']['observed'] or ''):raise ValueError('OLMK_SUMMARY')
 if observation['originals']!={k:(view[k]['machine_original'] or '') for k in ('B','PROVA','EDGE')} or observation['next_original']!=(view['NEXT']['original'] or ''):raise ValueError('OLMK_ORIGINALS')
 if observation['proof_atoms']!=view['PROVA']['atoms'] or observation['material_edge']!=view['EDGE']['material']:raise ValueError('OLMK_EVIDENCE')
 if not observation['next_safe'] or observation['overflow'] or observation['duplicate_anchors'] or observation['operational_links']!=([view['PROVA']['link']['url']] if view['PROVA']['link'] and view['NEXT']['link_disposition']=='QUALIFIED_TRANSFER' and view['NEXT']['operational_links_max']==1 else []):raise ValueError('OLMK_SUPPORT')
 expected=[r for r in m['roles'] if r['local_selected']]
 if [r['role'] for r in observation['images']]!=[r['role'] for r in expected]:raise ValueError('OLMK_ROLES')
 if observation['missing']!=[r['role'] for r in m['roles'] if not r['local_selected']]:raise ValueError('OLMK_MISSING')
 for r,o in zip(expected,observation['images']):
  if o['anchor']!=r['anchor'] or not o['direct'] or not o['first'] or not o['visible'] or not o['before_label'] or not o['aligned'] or not o['inside'] or o['geometry']!=[r['px'],r['px']]:raise ValueError('OLMK_POSITION')
  if sha(png_bytes(o['src']))!=r['sha256']:raise ValueError('OLMK_BYTES')
 return {'status':'LOCAL_PLACEMENT_PASS_SCOPED','manifest_sha256':manifestation(packet)['sha256'],'native_visibility':'NOT_ATTESTED','authority':0,'effect':'NONE'}
