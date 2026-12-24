#!/usr/bin/env node
import {readFileSync} from 'node:fs';
import {resolve,dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
const root=resolve(dirname(fileURLToPath(import.meta.url)),'..');
const c=JSON.parse(readFileSync(resolve(root,'contracts/k1-global-dod.json'),'utf8'));
const errors=[];const expected=['K1a','K1b'];
if(c.schema!=='ikant-k1-engineering-reticulum/1'||c.authority!=='SUBORDINATE_TO_CANONICAL_K1_AND'||JSON.stringify(c.root)!==JSON.stringify(expected))errors.push('GLOBAL_AND_TAMPER');
if(c.leaves.length<12||new Set(c.leaves.map(x=>x.id)).size!==c.leaves.length)errors.push('LEAF_COVERAGE_LOSS');
const all=new Map(c.leaves.map(x=>[x.id,[]]));
for(const [id,deps] of Object.entries(c.gates))all.set(id,deps);
const visited=new Map();
function walk(id){
 if(!all.has(id)){errors.push('UNKNOWN_LEAF_'+id);return;}
 if(visited.get(id)===1){errors.push('DOD_CYCLE_'+id);return;}
 if(visited.get(id)===2)return;
 visited.set(id,1);for(const d of all.get(id))walk(d);visited.set(id,2);
}
for(const id of c.root)walk(id);
for(const id of all.keys())if(!visited.has(id))errors.push('UNREACHABLE_'+id);
for(const l of c.leaves)if(!l.owner||!l.positive||!l.negative||!l.test||l.status==='PASS_GLOBAL')errors.push('FALSE_PASS_'+l.id);
if(!c.leaves.some(l=>l.id==='B_INDEPENDENT'&&l.layer==='EXTERNAL'&&l.status==='BLOCKED_EXTERNAL')||c.acceptance.global!=='BLOCKED_EXTERNAL_PENDING_SIGNED_RECEIPT_AND_HUMAN_REVIEW')errors.push('FORGED_SIGNATURE_OR_HUMAN_REVIEW');
const composition=c.composition_scope;
if(!c.gates.K1b.includes('B_COMPOSITION')||!c.leaves.some(x=>x.id==='B_COMPOSITION'&&x.layer==='TARGET_RUNTIME'&&x.status==='NOT_ATTESTED'))errors.push('COMPOSITION_AND_LOSS');
if(composition?.schema!=='ikant-e2e-boundaries/1'||composition.authority!==0||composition.release!=='NOT_AUTHORIZED'||composition.compliance!=='NOT_ATTESTED'||composition.scope!=='DECLARED_SOURCE_BOUNDARIES_NOT_INSTALLATION'||JSON.stringify(composition.boundaries?.map(x=>x.id))!==JSON.stringify(['node-sqlite','python-os','git-tar-gzip','github-sigstore','chatgpt-host','openai-provider','render-mcp','identity-consent','state-recovery','turn-diary','release-review'])||composition.boundaries.some(x=>x.observed!=='NOT_ATTESTED'||!x.owners.length)||JSON.stringify(composition.external)!==JSON.stringify(['actual-toolchain-and-transitive-dependencies','signed-subject-and-source-ref','approved-release-and-installation','service-versions-and-configurations','controller-processor-purpose-retention-transfers','issuer-consent-custody-and-independent-review','independent-native-client-observation-and-delivery-rights']))errors.push('COMPOSITION_SCOPE_OR_AUTHORITY_DRIFT');
const hostBoundary=composition?.boundaries?.find(x=>x.id==='chatgpt-host');
if(!['scripts/host-brand-plan.py','scripts/ikcp.mjs','docs/IKCP_CONTRACT_PIN.md','docs/ONESHELL_NATIVE_MANIFESTATION_CLOSURE.md'].every(p=>hostBoundary?.owners.includes(p))||!['test/ikcp.test.mjs','test/oneshell-native-manifestation-test.py','test/oneshell-native-manifestation.test.mjs','test/oneshell-133-distribution-test.py'].every(p=>composition?.materials.includes(p)))errors.push('COMPOSITION_NATIVE_EVIDENCE_OWNER_LOSS');
if(!c.gates.K1b.includes('B_STANDARD_LIFECYCLE')||!c.leaves.some(x=>x.id==='B_STANDARD_LIFECYCLE'&&x.layer==='TARGET_RUNTIME'&&x.status==='NOT_ATTESTED'))errors.push('STANDARD_LIFECYCLE_AND_LOSS');
const road=JSON.parse(readFileSync(resolve(root,'contracts/canonical-roadmap.json'),'utf8'));
if(road.stages.find(x=>x.id==='K1')?.status!=='OPEN'||road.stop.next!=='K1')errors.push('FALSE_K1_CLOSURE');
if(road.audit4.first_safe_slice!=='K1a'||road.audit4.independent_k1_slice!=='K1b')errors.push('K1_SPLIT_DRIFT');
if(errors.length){console.error('K1_GLOBAL_REFUTED '+errors.join(','));process.exitCode=1;}
else console.log(JSON.stringify({schema:c.schema,leaves:c.leaves.length,gates:Object.keys(c.gates).length,status:'SOURCE_CONTRACT_PASS_SCOPED',external:'BLOCKED_EXTERNAL'}));
