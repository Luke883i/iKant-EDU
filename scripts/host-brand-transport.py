"""R4 candidate: display-only transport selection for two public PNGs.
No network calls, no authority, no diary, no cognitive dispatch.
"""
import base64, hashlib, pathlib, re, struct, os, stat
SPECS={
 'logo':('ikant-oneshell.png','cc6fa4eeb31ae76c4db35d8a571799c355014a1a','8e8942acd7a3673bac453c4bedc50d73564e9c43e43a8995a8f07763bf47c15f',2980,(192,190)),
 'voice':('ikant-voice-avatar.png','bc621e3300ead2a16f1ec11cebb4ccf2fa44d507','2b1c46a61709c4a0f16f257563d57311ebeca0feb870ac998281c5541dafc245',21491,(112,112))}
REPOSITORY='Luke883i/iKant-EDU'
def valid_pin(head, trusted_head):
 return isinstance(head,str) and re.fullmatch(r'[0-9a-f]{40}',head) is not None and head==trusted_head
def checked(role,data):
 name,blob,digest,size,dim=SPECS[role]
 return (len(data)==size and data[:16]==b'\x89PNG\r\n\x1a\n\x00\x00\x00\rIHDR' and struct.unpack('>II',data[16:24])==dim and hashlib.sha256(data).hexdigest()==digest and hashlib.sha1(f'blob {size}\0'.encode()+data).hexdigest()==blob)
def select(role,*,head,trusted_head,admitted_a=False,local_bytes=None,capabilities=(),public_fetch_allowed=False,metadata=None,idle_identity=False):
 if role not in SPECS or not valid_pin(head,trusted_head): raise ValueError('ROLE_OR_PIN_INVALID')
 base=dict(role=role,head=head,display_px=34,authority=0,native_visibility='NOT_ATTESTED',effect='DISPLAY_ONLY')
 if type(idle_identity) is not bool or idle_identity and (role!='voice' or admitted_a is not False): raise ValueError('IDLE_IDENTITY_INVALID')
 if role=='voice' and admitted_a is not True and not idle_identity: return dict(base,method='OMIT',reason='NO_ADMITTED_A')
 # The new idle identity is display-only, restricted to the two public pinned PNGs.
 if idle_identity: capabilities=tuple(c for c in capabilities if c=='pinned_public_url')
 name,blob,digest,size,dim=SPECS[role]
 valid=local_bytes is not None and checked(role,local_bytes)
 # If supplied bytes are corrupt, do not silently substitute another transport.
 if local_bytes is not None and not valid: return dict(base,method='OMIT',reason='ASSET_BYTES_INVALID')
 if valid and 'native_bytes' in capabilities: return dict(base,method='NATIVE_BYTES',assurance='VERIFIED_INPUT_BYTES',sha256=digest)
 if valid and 'local_file' in capabilities: return dict(base,method='LOCAL_FILE',assurance='VERIFIED_INPUT_BYTES',sha256=digest)
 if valid and 'derived_png_34' in capabilities:
  return dict(base,method='DERIVED_PNG_34',assurance='VERIFIED_SOURCE_TRANSFORMED_DISPLAY_BYTES',sha256=digest)
 if valid and 'html_data_uri' in capabilities: return dict(base,method='HTML_DATA_URI',assurance='VERIFIED_INPUT_BYTES',uri='data:image/png;base64,'+base64.b64encode(local_bytes).decode('ascii'))
 # Narrow relaxation: only exact known repository/head/path and observed metadata.
 # No arbitrary URLs, remote private data, cookies/tokens, or claims of rendering.
 if public_fetch_allowed is True and 'pinned_public_url' in capabilities and metadata=={'repository':REPOSITORY,'path':'assets/branding/'+name,'blob':blob,'size':size,'head':head}:
  return dict(base,method='PINNED_PUBLIC_URL',assurance='METADATA_ONLY_RENDERED_BYTES_UNVERIFIED',uri=f'https://raw.githubusercontent.com/Luke883i/iKant-EDU/{head}/assets/branding/{name}',reason='RELAXED_PUBLIC_BRAND_ONLY')
 return dict(base,method='OMIT',reason='NO_ELIGIBLE_RENDERER')
def export_original(role,data,directory):
 if not checked(role,data): raise ValueError('ASSET_BYTES_INVALID')
 directory=pathlib.Path(directory); name=SPECS[role][0]
 if not directory.is_absolute() or directory.resolve()!=directory or not directory.is_dir(): raise ValueError('OUTPUT_DIRECTORY_INVALID')
 fd=os.open(directory/name,os.O_WRONLY|os.O_CREAT|os.O_EXCL|os.O_NOFOLLOW,0o644)
 with os.fdopen(fd,'wb') as f: f.write(data)
 if not checked(role,(directory/name).read_bytes()): raise ValueError('READBACK_INVALID')
 return directory/name

def derived_34(role,data):
 """Optional Host-only raster derivative. Pillow is not a Core dependency."""
 if not checked(role,data): raise ValueError('ASSET_BYTES_INVALID')
 from PIL import Image
 from io import BytesIO
 with Image.open(BytesIO(data)) as original:
  original.load(); image=original.convert('RGBA'); image.thumbnail((34,34),Image.Resampling.LANCZOS)
  canvas=Image.new('RGBA',(34,34));canvas.alpha_composite(image,((34-image.width)//2,(34-image.height)//2))
  result=BytesIO();canvas.save(result,format='PNG');out=result.getvalue()
 return out, {'role':role,'source_sha256':SPECS[role][2],'derived_sha256':hashlib.sha256(out).hexdigest(),'dimensions':[34,34],'assurance':'VERIFIED_SOURCE_TRANSFORMED_DISPLAY_BYTES','native_visibility':'NOT_ATTESTED'}
