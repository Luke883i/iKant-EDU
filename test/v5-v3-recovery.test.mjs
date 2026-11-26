import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {auditV3Recovery,tryReadOriginalGit} from '../scripts/v5-v3-recovery.mjs';
const m=JSON.parse(readFileSync(new URL('../contracts/v3-recovery-accounting.json',import.meta.url)));
const copy=()=>structuredClone(m);
test('v3: exactly twelve recoverable leaf identities and thirty-six missing raw sources',()=>{
 const x=auditV3Recovery(m);
 assert.equal(x.status,'BLOCKED_SOURCE');assert.equal(x.known,12);assert.equal(x.missing,36);
 assert.equal(x.authentic_identity,'NOT_ATTESTED');
});
test('v3: forged 48/48 PASS, fake prior IDs or source status fail closed',()=>{
 const a=copy();a.exact_preservation_claim=true;assert.throws(()=>auditV3Recovery(a),/V3_/);
 const b=copy();b.missing_v2_original_json.ids=['invented'];assert.throws(()=>auditV3Recovery(b),/V3_/);
 const c=copy();c.recovered_added_12.pop();assert.throws(()=>auditV3Recovery(c),/V3_/);
 const d=copy();d.source_sha256='0'.repeat(64);assert.throws(()=>auditV3Recovery(d),/V3_/);
 const e=copy();e.recovered_added_12[3].title='Abduzione autorizza tutto';assert.throws(()=>auditV3Recovery(e),/V3_KNOWN/);
 const f=copy();f.recovered_added_12[3].kind='EXTERNAL';assert.throws(()=>auditV3Recovery(f),/V3_KNOWN/);
 const g=copy();g.missing_v3_original_json.sha='0'.repeat(64);assert.throws(()=>auditV3Recovery(g),/V3_FAKE/);

});
test('v3: invented candidate with 48 shaped leaves still cannot claim authentic identity',()=>{
 const leaves=m.recovered_added_12.map(x=>({...x,requirement:x.title,owner:'unspecified',oracle:'unspecified'}));
 for(const [kind,n] of [['SOURCE',5],['TARGET_RUNTIME',25],['EXTERNAL',6]])
  for(let i=0;i<n;i++)leaves.push({id:'FABRICATED-'+kind+'-'+i,kind,requirement:'invented',owner:'faker',oracle:'always pass'});
 const r=auditV3Recovery(m,{candidate:{leaves}});
 assert.equal(r.status,'CANDIDATE_STRUCTURE_ONLY');
 assert.equal(r.authentic_identity,'NOT_ATTESTED');
});
test('v3: unsafe Git paths rejected and unfound authentic file stays absent',()=>{
 assert.throws(()=>tryReadOriginalGit({commit:'0'.repeat(40),gitPath:'../../foo.json'}),/UNSAFE/);
 const x=tryReadOriginalGit({commit:m.research_snapshot_commit,gitPath:'contracts/CONTRACT_V3.json'});
 assert.equal(x.status,'ORIGINAL_GIT_OBJECT_NOT_AVAILABLE');
});
