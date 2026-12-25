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
test('current prompt and operative presentation precedence: profile-specific RAW, WHR independence and byte boundary',async()=>{
 const {readFileSync}=await import('node:fs');
 const prompt=readFileSync(new URL('../project/PROMPT.md',import.meta.url),'utf8');
 const owner=readFileSync(new URL('../project/ONESHELL_PRESENTATION.md',import.meta.url),'utf8');
 const start='### Operative precedence and native transport (NMC/1)';
 const end='### Operative acceptance and capability selection';
 const rules=['not alternate current native policies','permanent R2 identity anchor, 46px portrait','No client pixel claim without independent current capture','prefer the existing scoped PINNED_PUBLIC_URL transport','Never place sandbox/local-file references','independent same-surface qualification','not a second image attempt'];
 const whrStart='## WHR/1 — declarative manifestation',whrEnd='## AXON/1 — single active algorithm for LARA/2 manifestation';
 const whrRules=['LARA RAW/native bytes/Project: optional, not a closed catalogue or priority for WHR.','Emit each eligible role; absent capture alone is not omission grounds.','do not apply their mandatory transport selection to WHR.'];
 const raw='non-WHR/1: scoped RAW preferred per owner, MUST emit eligible RAW; AXON/1 recheck map; no sandbox refs.';
 const legacy='operative only, legacy inert.';
 const section=(s,a,b)=>s.indexOf(a)>=0&&s.indexOf(b)>s.indexOf(a)?s.slice(s.indexOf(a),s.indexOf(b)):'';
 const bytes=s=>Buffer.byteLength(s,'utf8');
 const guard=(p,o)=>bytes(p)<8000&&p.includes(raw)&&p.includes(legacy)&&rules.every(s=>section(o,start,end).includes(s))&&whrRules.every(s=>section(o,whrStart,whrEnd).includes(s));
 assert.ok(guard(prompt,owner));
 for(const s of [raw,legacy])assert.equal(guard(prompt.replace(s,'[removed]'),owner),false,s);
 assert.equal(guard(prompt.replace(raw,raw.replace('non-WHR/1: ','')),owner),false,'RAW priority must not leak into WHR');
 for(const s of rules)assert.equal(guard(prompt,owner.replace(s,'[removed]')),false,s);
 for(const s of whrRules){
  const block=section(owner,whrStart,whrEnd);assert.equal(block.split(s).length,2,s);
  const mutant=owner.slice(0,owner.indexOf(whrStart))+block.replace(s,'[removed]')+owner.slice(owner.indexOf(whrEnd));
  assert.equal(guard(prompt,mutant),false,s);
 }
 // An overflow mutant must exceed the actual byte boundary, not the historical prompt length.
 // Test both sides and exact boundary in ASCII and UTF-8. Fitting editorial padding is neutral.
 for(const target of [7999,8000,8001]){
  const delta=target-bytes(prompt);assert.ok(delta>=0);
  const ascii=prompt+' '.repeat(delta);
  assert.equal(bytes(ascii),target);assert.equal(guard(ascii,owner),target<8000);
  // A two-byte UTF-8 code point prevents character count from masquerading as byte count.
  const utfBase=delta>=2?prompt:prompt.replace(/ +$/,'');
  const utfDelta=target-bytes(utfBase);
  // At a nearly full baseline, use a short synthetic documentary string retaining the same anchors.
  const utfSource=utfDelta>=2?utfBase:raw+' '+legacy;
  const utf= utfSource+' '.repeat(target-bytes(utfSource)-2)+'é';
  assert.equal(bytes(utf),target);assert.equal(guard(utf,owner),target<8000);
 }
 const neutral=prompt+' '.repeat(Math.min(100,7999-bytes(prompt)));
 assert.ok(guard(neutral,owner));
 console.log('Profile-scoped documentary controls, exact UTF-8 boundary and neutral padding; not native rendering evidence');
});
