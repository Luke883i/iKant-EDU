import test from 'node:test';
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {bind,assess,digest} from '../scripts/ikcp.mjs';
const c={head:'a'.repeat(40),owner:'b'.repeat(40),session:'test',surface:'fixture',configuration:'desktop',challenge:'c'.repeat(64),profile:'iKCP/0'};
test('pin continuity, opaque implementation, exact receipt and no native self-attestation',()=>{
 let p,q;assert.doesNotThrow(()=>{p=bind(c,'raw','OPAQUE');q=bind(c,'other',digest('implementation'));});
 const e={pin_sha256:p.pin_sha256,challenge:'d'.repeat(64),frame_id:'frame-1',recipe_sha256:'e'.repeat(64),uncertain:false};
 const {uncertain,...r}=e; r.outcome='AUTHORED';
 let count=1;
 function check(c,p,e,r,status){assert.deepEqual(assess(c,p,e,r),{status,authority:0,effect:'NONE',native_visibility:'NOT_ATTESTED',implementation_assurance:'SELF_DECLARED',recovery:'NO_RETRY'});count++;}
 check(c,p,e,r,'HOST_REPORT_MATCHED_OBSERVER_UNATTESTED');
 check(c,p,e,null,'REPORT_NOT_OBSERVED');
 for(const k of Object.keys(c))check({...c,[k]:'wrong'},p,e,r,'PIN_MISMATCH');
 for(const [k,v] of Object.entries({head:'f'.repeat(40),owner:'f'.repeat(40),session:'another',surface:'another',configuration:'mobile',challenge:'f'.repeat(64)}))check({...c,[k]:v},p,e,r,'PIN_MISMATCH');
 for(const k of Object.keys(p))check(c,{...p,[k]:'wrong'},e,r,'PIN_MISMATCH');
 for(const k of ['pin_sha256','challenge','frame_id','recipe_sha256'])check(c,p,e,{...r,[k]:'wrong'},'REPORT_MISMATCH');
 check(c,p,e,{...r,outcome:'PASS'},'REPORT_INVALID');
 check(c,p,e,{...r,outcome:'ADVERSE'},'HOST_REPORTED_ADVERSE');
 check(c,p,e,{...r,outcome:'UNAVAILABLE'},'HOST_REPORTED_UNAVAILABLE');
 check(c,p,{...e,uncertain:true},r,'RECONCILE_SAME_ID');
 check(c,q,e,r,'EXPECTED_SCOPE_INVALID');
 check(c,p,e,{...r,authority:1},'REPORT_MISMATCH');
 const e2={...e,pin_sha256:q.pin_sha256};const r2={...r,pin_sha256:q.pin_sha256};check(c,q,e2,r2,'HOST_REPORT_MATCHED_OBSERVER_UNATTESTED');
 check(c,p,{...e,challenge:'f'.repeat(64)},r,'REPORT_MISMATCH');
 assert.throws(()=>bind(c,'raw','fake'));count++;
 // A separate language independently computes the pin; no shared library or network.
 const py=`import json,sys,hashlib\nc=json.load(sys.stdin)\nh=lambda v:hashlib.sha256(json.dumps(v,separators=(',',':')).encode()).hexdigest()\np=dict(contract_sha256=h([c[k] for k in ('head','owner','session','surface','configuration','challenge','profile')]),adapter='python',implementation='OPAQUE')\np['pin_sha256']=h([p[k] for k in ('contract_sha256','adapter','implementation')])\nprint(json.dumps(p))`;
 const child=spawnSync('python3',['-I','-c',py],{input:JSON.stringify(c),encoding:'utf8',timeout:5000});assert.equal(child.status,0,child.stderr);const pp=JSON.parse(child.stdout);assert.deepEqual(pp,bind(c,'python','OPAQUE'));count++;
 check(c,pp,{...e,pin_sha256:pp.pin_sha256},{...r,pin_sha256:pp.pin_sha256},'HOST_REPORT_MATCHED_OBSERVER_UNATTESTED');
 console.log(`${count} scoped protocol assertions`);
});
test('10,000 finite design policies: declared hard constraints, not LLM trials',()=>{
 const axes=[['none','head','head-owner','head-owner-session','full-challenge'],['fixed-runtime','raw-only','opaque-host','opaque-with-pin','unbound-host'],['self-pass','hash-pass','callback-pass','human-only','separate-witness'],['once','session','each-frame','always-retry'],['retry','restart','same-id','skip'],['implicit','user-only','operator-only','scope-bound','unrestricted']];
 const required=['full-challenge','opaque-with-pin','separate-witness','each-frame','same-id','scope-bound'];
 let total=0;const rejects=Array(6).fill(0),survivors=[];
 function visit(x){if(x.length===axes.length){total++;const i=x.findIndex((v,j)=>v!==required[j]);if(i<0)survivors.push(x);else rejects[i]++;return;}for(const v of axes[x.length])visit([...x,v]);}
 visit([]);assert.equal(total,10000);assert.deepEqual(rejects,[8000,1600,320,60,15,4]);assert.deepEqual(survivors,[required]);console.log(JSON.stringify({total,rejects,survivors}));
});
test('current prompt and operative presentation precedence: inherited RAW clause and negative controls',async()=>{
 const {readFileSync}=await import('node:fs');
 const prompt=readFileSync(new URL('../project/PROMPT.md',import.meta.url),'utf8');
 const owner=readFileSync(new URL('../project/ONESHELL_PRESENTATION.md',import.meta.url),'utf8');
 const start='### Operative precedence and native transport (NMC/1)';
 const end='### Operative acceptance and capability selection';
 const rules=['not alternate current native policies','permanent R2 identity anchor, 46px portrait','No client pixel claim without independent current capture','prefer the existing scoped PINNED_PUBLIC_URL transport','Never place sandbox/local-file references','independent same-surface qualification','not a second image attempt'];
 const guard=(p,o)=>Buffer.byteLength(p,'utf8')<=8000&&p.includes('scoped RAW preferred per owner, MUST emit eligible RAW; AXON/1 recheck map; no sandbox refs.')&&p.includes('operative only, legacy inert.')&&o.indexOf(start)>=0&&o.indexOf(end)>o.indexOf(start)&&rules.every(s=>o.slice(o.indexOf(start),o.indexOf(end)).includes(s));
 assert.ok(guard(prompt,owner));
 for(const s of ['scoped RAW preferred per owner, MUST emit eligible RAW; AXON/1 recheck map; no sandbox refs.','operative only, legacy inert.'])assert.equal(guard(prompt.replace(s,'[removed]'),owner),false);
 for(const s of rules)assert.equal(guard(prompt,owner.replace(s,'[removed]')),false);
 assert.equal(guard(prompt+' '.repeat(100),owner),false);
 console.log('11 documentary controls incl. 10 negative cases');
});
