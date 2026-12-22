import json,pathlib,subprocess,sys,tempfile
root=pathlib.Path(__file__).resolve().parents[1];p=root/'scripts/focus-operator-broker.py';original=p.read_text();test=root/'test/canary-operator-broker-test.py'
mutants=[
 ('exact-fields','set(q) != FIELDS','not FIELDS <= set(q)'),
 ('head-scope',"('source_head','principal','session')):","('principal','session')):"),
 ('principal-scope',"('source_head','principal','session')):","('source_head','session')):"),
 ('session-scope',"('source_head','principal','session')):","('source_head','principal')):"),
 ('address',"return q['address'] == digest(","return True or q['address'] == digest("),
 ('request-id',"not name(q['request_id'], re.compile(r'[A-Za-z0-9_-]{1,90}'))","False"),
 ('claim-id',"not name(q['claimId'])","False"),
 ('digest-format',"not all(name(q[k],HEX) for k in ('requestSha256','stateSha256','address'))","False"),
 ('seq-type',"type(q['stateSeq']) is not int","False"),
 ('no-fence','remaining();attempt_once(q,cfg)','remaining()'),
 ('no-address-fence',"for tag in ('id-'+key,'address-'+q['address']):\n        fd=os.open(d/(tag+'.attempt'),os.O_WRONLY","for tag in ('id-'+key,):\n        fd=os.open(d/(tag+'.attempt'),os.O_WRONLY"),
 ('ignore-reply-binding',"upstream==reply(q,upstream.get('status'))","True"),
 ('allow-authorized',"'REQUIRES_SUBJECT_CONSENT','PUBLICATION_REPORTED'),","'REQUIRES_SUBJECT_CONSENT','PUBLICATION_REPORTED','AUTHORIZED'),"),
 ('ignore-preflight',"v['preflight']!='PREFLIGHT_SCOPED' or ",""),
 ('ignore-delivery'," or v['delivery'] is not True", ""),
 ('skip-readback',"v=node_readback(env,q,min(1.0,remaining()))","v={'preflight':'PREFLIGHT_SCOPED','delivery':True}"),
 ('expired-attempt','remaining();attempt_once(q,cfg)','attempt_once(q,cfg)'),
 ('public-socket',"stat.S_IMODE(s.st_mode) == 0o600, 'SOCKET_SCOPE'","True, 'SOCKET_SCOPE'"),
 ('public-config',"s.st_uid == os.geteuid() and stat.S_IMODE(s.st_mode) == 0o600 and","s.st_uid == os.geteuid() and"),
 ('arbitrary-config',"set(cfg) == KEYS","KEYS <= set(cfg)"),
 ('skip-readback-fence',"require(attempt_matches(q,cfg),'ATTEMPT_NOT_OBSERVED')","pass"),
 ('ignore-fence-content',"f.read(len(expected)+1)==expected","True"),
]
# Falsifiers must discriminate semantic behavior, not fail at syntax/import.
results=[]
def run(path):return subprocess.run([sys.executable,'-I','-B',str(test),'--module',str(path)],cwd=root,capture_output=True,text=True,timeout=15)
baseline=run(p);assert baseline.returncode==0,baseline.stderr
for name,a,b in mutants:
    assert original.count(a)==1,(name,original.count(a))
    m=p.with_name('.broker-mutant.py');s=original.replace(a,b);compile(s,str(m),'exec');m.write_text(s)
    try:
        r=run(m);results.append({'id':name,'killed':r.returncode!=0 and 'AssertionError' in r.stderr,'diagnostic':r.stderr.splitlines()[-1] if r.stderr else ''})
    finally:m.unlink()
neutral=p.with_name('.broker-neutral.py');neutral.write_text(original+'\n# neutral\n')
try:control=run(neutral).returncode==0
finally:neutral.unlink()
restored=run(p).returncode==0
assert all(x['killed'] for x in results) and control and restored, 'UNQUALIFIED_MUTATION_CAMPAIGN'
print(json.dumps({'baseline':json.loads(baseline.stdout),'mutations':results,'killed':sum(x['killed'] for x in results),'neutral':control,'restored':restored},indent=2))
