import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {crosswalkAudit} from '../scripts/v5-crosswalk-audit.mjs';
const read=p=>JSON.parse(readFileSync(new URL(p,import.meta.url)));
const base={
 hardening:read('../contracts/v5-hardening-dod.json'),
 v3:read('../contracts/v3-recovery-accounting.json'),
 v4:read('../contracts/v4-convergence-dod.json')};
const changed=f=>{const obj=structuredClone(base);f(obj);return obj};
test('V5H: every one of twelve known v3 leaves links to real V4, not an invented 48th',()=>{
 const r=crosswalkAudit(base);
 assert.equal(r.status,'BLOCKED_SOURCE');
 assert.equal(r.v3_documented,12);
 assert.equal(r.v3_missing,36);
 assert.equal(r.v4_leaf_ids,26);
 assert.equal(r.unknown_v2_ids,'NOT_INVENTED');
 assert.equal(r.original_v3_exact_identity,'NOT_ATTESTED');
});
test('V5H: source forgery, owner weakening and fabricated v3 identities fail',()=>{
 const flips=[
  x=>x.hardening.source.mapping['ABS-RUN-08']=['V4-R99'],
  x=>x.hardening.source.mapping['ABS-RUN-02']=[],
  x=>x.hardening.source.mapping['FABRICATED-ID']=['V4-R01'],
  x=>x.hardening.leaves[0].acceptance='PASS',
  x=>x.hardening.leaves[1].owner='',
  x=>x.hardening.root='OR(48,26)',
  x=>x.hardening.source.v3_unverified=0,
  x=>x.v3.missing_v2_original_json.ids=['FAKE-V2'],
  x=>x.v4.leaves.pop()
 ];
 for(const flip of flips)assert.throws(()=>crosswalkAudit(changed(flip)),/V5H_|V3_/);
});
test('V5H: mere metadata note leaves the blocked root unchanged',()=>{
 const r=crosswalkAudit(changed(x=>{x.hardening.editor_note='display only'}));
 assert.equal(r.status,'BLOCKED_SOURCE');
});
