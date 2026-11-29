import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {buildConsumerEvidence,scanDynamic,verifyBoundaries} from '../scripts/architecture-consumer-evidence.mjs';
import {trackedFiles} from '../scripts/architecture-census.mjs';
const root=fileURLToPath(new URL('..',import.meta.url));
const paths=trackedFiles(root);
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
test('D2 explicit dynamic import and all declared external boundaries remain fail-closed',()=>{
 const r=buildConsumerEvidence({paths,read});
 assert.deepEqual(r.issues,[]);
 assert.equal(r.acceptance.external_consumers,'BLOCKED_EXTERNAL');
 assert.equal(r.acceptance.all_consumers,'NOT_ATTESTED');
 assert.ok(r.files_scanned>=19);
 const dynamic=r.dynamic_sites.find(x=>x.owner==='src/session-bootstrap.mjs'&&
  x.literal==='./session-chat.mjs');
 assert.ok(dynamic,'BOOTSTRAP_DYNAMIC_IMPORT_NOT_DISCOVERED');
 assert.equal(dynamic.classification,'TRACKED_LITERAL_MODULE');
 assert.equal(dynamic.provider,'src/session-chat.mjs');
 assert.ok(r.public_boundaries.some(x=>x.id==='project_host'));
 assert.ok(r.public_boundaries.some(x=>x.id==='render_mcp'));
});
test('D2 physical negative: unknown computed target cannot be promoted to a static edge',()=>{
 const fixture={'src/loader.mjs':"export async function load(n){return import('./'+n+'.mjs')}",
  'src/known.mjs':'export const x=1'};
 const scan=scanDynamic({paths:Object.keys(fixture),read:p=>fixture[p]});
 assert.equal(scan.length,1);
 assert.equal(scan[0].classification,'COMPUTED_OR_UNCERTAIN');
 assert.equal(scan[0].provider,null);
 fixture['src/loader.mjs']="export async function load(){return import('./known.mjs')}";
 const changed=scanDynamic({paths:Object.keys(fixture),read:p=>fixture[p]});
 assert.equal(changed[0].classification,'TRACKED_LITERAL_MODULE');
 assert.equal(changed[0].provider,'src/known.mjs');
});
test('D2 falsification: a forged external approval and missing boundary owner are rejected',()=>{
 const b=JSON.parse(read('contracts/architecture-consumer-boundaries.json'));
 assert.deepEqual(verifyBoundaries(b,paths),[]);
 const forged=structuredClone(b);
 forged.sources.find(x=>x.id==='render_mcp').external_status='PASS_GLOBAL';
 assert.ok(verifyBoundaries(forged,paths).some(x=>x.startsWith('FORGED_EXTERNAL_PASS')));
 const missing=structuredClone(b);
 missing.sources.find(x=>x.id==='project_host').files[0]='project/ABSENT_PROMPT.md';
 assert.ok(verifyBoundaries(missing,paths).some(x=>x.startsWith('BOUNDARY_OWNER_MISSING')));
 const hidden=structuredClone(b);hidden.unresolved=[];
 assert.ok(verifyBoundaries(hidden,paths).includes('OPEN_WORLD_UNKNOWN_HIDDEN'));
});