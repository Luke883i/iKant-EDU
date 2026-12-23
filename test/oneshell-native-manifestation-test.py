"""Synthetic capture adversaries, never actual ChatGPT client evidence."""
import copy, importlib.util, pathlib
path=pathlib.Path(__file__).resolve().parents[1]/'scripts/host-brand-plan.py'
spec=importlib.util.spec_from_file_location('brand_plan',path)
p=importlib.util.module_from_spec(spec);spec.loader.exec_module(p)
head='4859e49c589a462f41bd8dec7d2c306f011d0fe7'
recipe=dict(head=head,frame_id='fixture',surface='native-test-fixture',configuration='v31',roles=[])
images=[]
for role,anchor,px in [('logo','R0_HEADER',34),('voice','R2_A_IDENTITY',46)]:
    name,blob,digest,size,dim=p.brand.SPECS[role]
    uri=f'https://raw.githubusercontent.com/{p.brand.REPOSITORY}/{head}/assets/branding/{name}'
    recipe['roles'].append(dict(role=role,placement=anchor,display_px=px,uri=uri))
    images.append(dict(role=role,anchor=anchor,uri=uri,sha256=digest,natural=list(dim),geometry=[px,px],loaded=True,visible=True,alt_fallback=False,first=True,inside=True))
capture=dict(binding={k:recipe[k] for k in ('head','frame_id','surface','configuration')},channel='NATIVE_CLIENT_CAPTURE',frame_count=1,order=list(p._RAW_SLOTS),images=images,overflow=False)
capture['binding']['recipe_sha256']=p._bridge_hash(recipe)
count=0
def check(c,expected,r=recipe):
    global count
    out=p.audit_native_manifestation(r,c)
    assert out==dict(status=expected,native_visibility='NOT_ATTESTED',authority=0,new_turn=False,effect='NONE',recovery='NO_RETRY'),out
    count+=1
check(None,'NATIVE_CAPTURE_NOT_OBSERVED')
check(capture,'NATIVE_CAPTURE_CONTENT_MATCHED_OBSERVER_UNATTESTED')
for key,value,expected in [('channel','LOCAL_REFERENCE_BROWSER','NATIVE_CAPTURE_SCOPE_MISMATCH'),('frame_count',True,'NATIVE_FRAME_MISMATCH'),('frame_count',2,'NATIVE_FRAME_MISMATCH'),('overflow',True,'NATIVE_FRAME_MISMATCH'),('order',list(reversed(p._RAW_SLOTS)),'NATIVE_FRAME_MISMATCH'),('images',[],'NATIVE_ROLE_COUNT_MISMATCH'),('images',images[:1],'NATIVE_ROLE_COUNT_MISMATCH'),('images',images+[images[0]],'NATIVE_ROLE_COUNT_MISMATCH'),('images',list(reversed(images)),'NATIVE_ROLE_OR_TRANSPORT_MISMATCH')]:
    c=copy.deepcopy(capture);c[key]=value;check(c,expected)
for key in capture['binding']:
    c=copy.deepcopy(capture);c['binding'][key]='wrong';check(c,'NATIVE_CAPTURE_SCOPE_MISMATCH')
for i in range(2):
    for key,value,expected in [('role','wrong','NATIVE_ROLE_OR_TRANSPORT_MISMATCH'),('anchor','wrong','NATIVE_ROLE_OR_TRANSPORT_MISMATCH'),('uri','sandbox:/mnt/data/original.png','NATIVE_ROLE_OR_TRANSPORT_MISMATCH'),('uri','https://raw.githubusercontent.com/Luke883i/iKant-EDU/main/assets/branding/'+p.brand.SPECS[recipe['roles'][i]['role']][0],'NATIVE_ROLE_OR_TRANSPORT_MISMATCH'),('sha256','0'*64,'NATIVE_IMAGE_BYTES_MISMATCH'),('natural',[0,0],'NATIVE_IMAGE_BYTES_MISMATCH'),('geometry',[34,100],'NATIVE_PLACEMENT_MISMATCH'),('loaded',False,'NATIVE_IMAGE_NOT_VISIBLE'),('visible',False,'NATIVE_IMAGE_NOT_VISIBLE'),('alt_fallback',True,'NATIVE_IMAGE_NOT_VISIBLE'),('first',False,'NATIVE_PLACEMENT_MISMATCH'),('inside',False,'NATIVE_PLACEMENT_MISMATCH')]:
        c=copy.deepcopy(capture);c['images'][i][key]=value;check(c,expected)
# No selected transport cannot be compensated by a matching author recipe.
r=copy.deepcopy(recipe);r['roles'][1]['uri']=None;c=copy.deepcopy(capture);c['binding']['recipe_sha256']=p._bridge_hash(r);check(c,'NATIVE_TRANSPORT_NOT_QUALIFIED',r)
check(capture,'NATIVE_CAPTURE_CONTENT_MATCHED_OBSERVER_UNATTESTED')
print(f'{count} synthetic capture assertions; native visibility NOT_ATTESTED')
