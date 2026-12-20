"""Ordered, read-only presentation alternatives. No auto retry after a deny.
Capabilities are Host observations; no inference from the existence of files.
"""
import importlib.util,pathlib
_spec=importlib.util.spec_from_file_location('brand',pathlib.Path(__file__).with_name('host-brand-transport.py')); brand=importlib.util.module_from_spec(_spec); _spec.loader.exec_module(brand)
ORDER=('native_bytes','local_file','derived_png_34','pinned_public_url','html_data_uri')
def plan(role,*,head,trusted_head,admitted_a=False,local_bytes=None,capabilities=(),denied=(),public_fetch_allowed=False,metadata=None):
    if type(capabilities) not in (list,tuple,set,frozenset) or type(denied) not in (list,tuple,set,frozenset): raise ValueError('CAPABILITY_INVALID')
    if role not in brand.SPECS or not brand.valid_pin(head,trusted_head): raise ValueError('ROLE_OR_PIN_INVALID')
    # A platform denial is not a rendering failure; never use another transport to bypass the denial.
    if 'all' in denied:
        return {'role':role,'method':'OMIT','reason':'PLATFORM_DENIED','authority':0,'native_visibility':'NOT_ATTESTED'}
    for cap in ORDER:
        if cap not in capabilities or cap in denied: continue
        result=brand.select(role,head=head,trusted_head=trusted_head,admitted_a=admitted_a,local_bytes=local_bytes,capabilities=[cap],public_fetch_allowed=public_fetch_allowed,metadata=metadata)
        if result['method']!='OMIT' or result['reason'] in ('NO_ADMITTED_A','ASSET_BYTES_INVALID'): return result
    return brand.select(role,head=head,trusted_head=trusted_head,admitted_a=admitted_a,local_bytes=local_bytes)
