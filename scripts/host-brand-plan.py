"""Ordered, read-only presentation alternatives. No auto retry after a deny.
Capabilities are Host observations; no inference from the existence of files.
"""
import importlib.util,pathlib
_spec=importlib.util.spec_from_file_location('brand',pathlib.Path(__file__).with_name('host-brand-transport.py')); brand=importlib.util.module_from_spec(_spec); _spec.loader.exec_module(brand)
ORDER=('native_bytes','local_file','derived_png_34','inline_geometry_34','pinned_public_url','html_data_uri')
METHODS=dict(zip(ORDER,('NATIVE_BYTES','LOCAL_FILE','DERIVED_PNG_34','INLINE_GEOMETRY_34','PINNED_PUBLIC_URL','HTML_DATA_URI')))

def plan(role,*,head,trusted_head,admitted_a=False,local_bytes=None,capabilities=(),denied=(),public_fetch_allowed=False,metadata=None,surface=None,configuration=None,adapters=None,observations=(),allow_preview=False,allow_geometry=False):
    if type(capabilities) not in (list,tuple,set,frozenset) or type(denied) not in (list,tuple,set,frozenset): raise ValueError('CAPABILITY_INVALID')
    if role not in brand.SPECS or not brand.valid_pin(head,trusted_head): raise ValueError('ROLE_OR_PIN_INVALID')
    scoped=any(x is not None for x in (surface,configuration,adapters)) or bool(observations)
    def token(x): return type(x) is str and bool(x.strip()) and len(x)<=256
    if scoped and (not token(surface) or not token(configuration) or type(adapters) is not dict or any(c not in ORDER or not token(a) for c,a in adapters.items()) or type(observations) not in (list,tuple)):
        raise ValueError('SURFACE_CONTEXT_INVALID')
    digest=brand.SPECS[role][2]
    blocked=set()
    global_denial='all' in denied
    if scoped:
        blocked.update(adapters[c] for c in denied if c in adapters)
        # An observation is supplied by the Host, not authenticated by this helper.
        # Scope by actual adapter, not by file source, transformation or frame count.
        for o in observations:
            if type(o) is not dict or set(o)!={'role','head','sha256','surface','configuration','adapter','frame','outcome'} or not all(token(v) for v in o.values()) or o['role'] not in brand.SPECS or o['outcome'] not in ('MISSING','DENIED','DENIED_ALL','UNKNOWN','VISIBLE'):
                raise ValueError('RENDER_OBSERVATION_INVALID')
            same_surface=(o['head'],o['surface'],o['configuration'])==(head,surface,configuration)
            if same_surface and o['outcome']=='DENIED_ALL': global_denial=True
            if same_surface and (o['role'],o['sha256'])==(role,digest) and o['outcome'] in ('MISSING','DENIED'):
                blocked.add(o['adapter'])
    def annotate(result,cap=None):
        if not scoped: return dict(result,plan_scope='UNSCOPED_PLAN_ONLY')
        return dict(result,plan_scope='SURFACE_SCOPED_PLAN_ONLY',surface=surface,configuration=configuration,adapter=adapters.get(cap),presentation=('SEPARATE_PREVIEW' if cap=='html_data_uri' else 'INLINE_CANDIDATE' if cap else 'NONE'),attempted=False,native_visibility='NOT_ATTESTED',refuted_adapters=sorted(blocked))
    if global_denial:
        return annotate({'role':role,'method':'OMIT','reason':'PLATFORM_DENIED','authority':0,'native_visibility':'NOT_ATTESTED'})
    # Validate role and supplied bytes before any capability choice, including preview.
    initial=brand.select(role,head=head,trusted_head=trusted_head,admitted_a=admitted_a,local_bytes=local_bytes)
    if initial['reason'] in ('NO_ADMITTED_A','ASSET_BYTES_INVALID'): return annotate(initial)
    for cap in ORDER:
        if cap not in capabilities or cap in denied: continue
        if scoped and (cap not in adapters or adapters[cap] in blocked or (cap=='html_data_uri' and allow_preview is not True)): continue
        if cap=='inline_geometry_34':
            if not scoped or allow_geometry is not True or type(local_bytes) is not bytes: continue
            return annotate(prepare_geometry(role,head=head,trusted_head=trusted_head,admitted_a=admitted_a,local_bytes=local_bytes),cap)
        result=brand.select(role,head=head,trusted_head=trusted_head,admitted_a=admitted_a,local_bytes=local_bytes,capabilities=[cap],public_fetch_allowed=public_fetch_allowed,metadata=metadata)
        if result['method']!='OMIT': return annotate(result,cap)
    return annotate(initial)


# This is a separate, explicitly requested diagnostic, never an inline route.
# No UI capability or human witness can be inferred from this pure preparation.
def prepare_diagnostic(*,head,trusted_head,assets,explicit=False,adapter_available=False,denied=False):
    if not brand.valid_pin(head,trusted_head): raise ValueError('ROLE_OR_PIN_INVALID')
    if explicit is not True or adapter_available is not True or denied is not False:
        raise ValueError('DIAGNOSTIC_NOT_AUTHORIZED_OR_AVAILABLE')
    if type(assets) is not dict or set(assets)!=set(brand.SPECS):
        raise ValueError('DIAGNOSTIC_ASSET_SET_INVALID')
    if any(type(assets[role]) is not bytes or not brand.checked(role,assets[role]) for role in brand.SPECS):
        raise ValueError('ASSET_BYTES_INVALID')
    items=tuple((role, 'image/png', brand.SPECS[role][2], assets[role]) for role in ('logo','voice'))
    return dict(head=head,authority=0,adapter='USER_VISIBLE_PYTHON_IMAGE_OUTPUT',
                presentation='SEPARATE_DIAGNOSTIC',attempted=False,
                native_visibility='NOT_ATTESTED',items=items)


def emit_diagnostic(*,head,trusted_head,assets,emit,explicit=False,adapter_available=False,denied=False):
    """Host callback boundary. A return is not a display witness. No retry on uncertainty."""
    if not callable(emit): raise ValueError('DIAGNOSTIC_EMITTER_INVALID')
    prepared=prepare_diagnostic(head=head,trusted_head=trusted_head,assets=assets,explicit=explicit,adapter_available=adapter_available,denied=denied)
    results=[]
    uncertain=False
    for role,mime,digest,raw in prepared['items']:
        if uncertain:
            outcome='NOT_ATTEMPTED'
        else:
            try:
                acknowledged=emit(role,mime,digest,raw)
                outcome='CALL_RETURNED' if acknowledged is True else 'CALL_UNCERTAIN'
            except Exception:
                outcome='CALL_UNCERTAIN'
            uncertain=outcome=='CALL_UNCERTAIN'
        results.append((role,mime,digest,outcome))
    return dict(head=head,authority=0,adapter=prepared['adapter'],presentation=prepared['presentation'],
                native_visibility='NOT_ATTESTED',user_visibility='NOT_ATTESTED',
                disposition='RECONCILE' if uncertain else 'CALLS_RETURNED',results=tuple(results))


# Compact, source-derived geometry, never a native display receipt. Generated from
# canonical PNGs: LANCZOS aspect-fit 34, composite on white, grayscale round to 17.
# No new runtime dependency: the pinned geometry is data, not executable markup.
GEOMETRY_ENCODING="GRAY16_WHITE_34/1"
_GEOMETRY_ROWS={
    'logo':(
        'fffffffffffd9531111359dfffffffffff',
        'fffffffffb51135788753115cfffffffff',
        'fffffffd5138dffffffffd8215dfffffff',
        'ffffffa12affffffffffffff922bffffff',
        'fffff816effffffffffffffffe519fffff',
        'ffff918fffddfffffffffffffff719ffff',
        'fffb17ffe6115effffffffe7349f71cfff',
        'ffe25fff711117ffffffff611118f42eff',
        'ff62efff411113fffffffd111212fd17ff',
        'fd19ffff512214fffffffc111112ef81df',
        'f72fffffc2112bffffffff312215ffe28f',
        'e27ffffffc761bfffffff912113dfff62f',
        'b1cfffffffff62efffff918ea28ffffb1c',
        '82efffffffffe25ffff918fff54ffffe18',
        '44fffffffffffc188b918ffffa2effff35',
        '35ffffffffffff611118fffffd1cffff54',
        '26fffffffffffe31221cffffff38ffff63',
        '26fffffffffffd111219ffffff64ffff63',
        '35ffffffffffc411111dffffffb1efff53',
        '44fffffffff81592119fffffff8128ff35',
        '72fffd659c419ff91cfffffffc1111cf28',
        'b1cfd211115dfff83ffffffffa1221ac1c',
        'e27f912212effff55ffffffffd1111e72f',
        'f72f912112effff37fffffffffb44bf28f',
        'fd19e21116fffff29fffffffffffff81df',
        'ff62ec547effffc1cffffffffffffd17ff',
        'ffe25fffffffe6117ffffffffffff43eff',
        'fffb18ffffffa1111cffffffffff71cfff',
        'ffff918fffff81221bfffffffff71affff',
        'fffff816efffc2113efffffffe519fffff',
        'ffffffa13bfffc67dfffffffa21affffff',
        'fffffffd414aeffffffffea415dfffffff',
        'fffffffffb412479aa974114bfffffffff',
        'fffffffffffc7411111148cfffffffffff',
    ),
    'voice':(
        'fffffffffffffc976679cfffffffffffff',
        'ffffffffffd7558abb97548effffffffff',
        'ffffffffe749efda99befd738fffffffff',
        'fffffffa48ffa78bcca76dfd54dfffffff',
        'ffffff84dfe7aeeeeeeed6bff92cffffff',
        'fffff75ffd6cdddeeeeedd5fffb2cfffff',
        'ffff95fff6cbabbaceefed99fffb3dffff',
        'fffb4fffa8bcec6547bddc569fff94ffff',
        'ffe3dff857dfc46cc95677689afff68fff',
        'ff79ffb9fade66b9cdecbcf7a7fffe3dff',
        'fc4fff789bee97babdcffffb87ffff95ff',
        'f6aff97ab98ae79bbdcefeea677bffe3df',
        'e4efa8ffefdce6abbeddddda6ff6cff77f',
        'a7ff6ddadbbd74c9ceeeedea47cd7ffc4f',
        '6aff5caca764668beddeedda5c7c7ffe4d',
        '5cff868d9cc5bc6df90dfb07aea98fff5b',
        '4dfff837dd7389aaec9eed995ba4dfff6a',
        '4dffffe543486a8adefeeef9667dffff69',
        '4dfffffed729b959bdedcde7efffffff6a',
        '5bffffb4698235b98decbdd6ffffffff5c',
        '78ffff599573766a9defff9afffffffe4e',
        'b5fffe5b64319c4448aaa85ffffffffb5f',
        'f3cffd3452a8367da65429fffffffff5af',
        'f86fffac62a9a735bcb9488cffffffd3ef',
        'fe2cfff6258248c47bbb45b5ffffff59ff',
        'ffa3ffa1959331773aba3077fffffa4fff',
        'fff57ffa54a731669fdfe466ffffd3dfff',
        'fffe3ac479889576bfaefe73affe3affff',
        'ffffe32bc94236a95bcba87547d49fffff',
        'fffffe47b4343148a4d89b34951affffff',
        'ffffffe62454347486ceffb363bfffffff',
        'ffffffff9234436577bba6526effffffff',
        'fffffffffe8322205637646cffffffffff',
        'ffffffffffffb8533457aeffffffffffff',
    ),
}
_GEOMETRY_DIGESTS={'logo': '1698a95188d1eb3a0ff17bae447f4326ea6a76a0ab95fa2f3c663ed8da04e267', 'voice': '74d76a6492bfabdc7001a28009883fd8af655ac38843b18b68f0f5e776c7a780'}


def prepare_geometry(role,*,head,trusted_head,admitted_a=False,local_bytes=None):
    """Validated 34px visual derivative, not original PNG bytes or a render receipt."""
    if role not in brand.SPECS or not brand.valid_pin(head,trusted_head): raise ValueError('ROLE_OR_PIN_INVALID')
    if role=='voice' and admitted_a is not True: raise ValueError('NO_ADMITTED_A')
    if type(local_bytes) is not bytes or not brand.checked(role,local_bytes): raise ValueError('ASSET_BYTES_INVALID')
    rows=_GEOMETRY_ROWS[role]; source=brand.SPECS[role][2]
    if type(rows) is not tuple or len(rows)!=34 or any(type(r) is not str or len(r)!=34 or any(c not in '0123456789abcdef' for c in r) for r in rows):
        raise ValueError('GEOMETRY_INVALID')
    digest=brand.hashlib.sha256((GEOMETRY_ENCODING+'\n'+role+'\n'+source+'\n'+'\n'.join(rows)).encode('ascii')).hexdigest()
    if digest!=_GEOMETRY_DIGESTS[role]: raise ValueError('GEOMETRY_INVALID')
    return dict(role=role,head=head,method='INLINE_GEOMETRY_34',authority=0,display_px=34,effect='DISPLAY_ONLY',
                sha256=source,geometry_sha256=digest,geometry_encoding=GEOMETRY_ENCODING,geometry_rows=rows,
                assurance='VERIFIED_SOURCE_QUANTIZED_GEOMETRY',native_visibility='NOT_ATTESTED',attempted=False)
