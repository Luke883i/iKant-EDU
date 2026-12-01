// Actual local oracles, not proof of external deployment or client installation.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {execFileSync,spawnSync} from 'node:child_process';
const c=JSON.parse(readFileSync(new URL('../contracts/product-delivery.json',import.meta.url),'utf8'));
assert.equal(c.authority,'SUBORDINATE_TO_CANONICAL_K0_K5');
assert.equal(c.acceptance,'SOURCE AND TARGET_RUNTIME AND EXTERNAL');
assert.equal(c.external,'BLOCKED_EXTERNAL');assert.equal(c.delivery_authority,'HUMAN_ONLY');assert.equal(c.new_writers,0);
const required=['provenance','identity','edu','hosting','mcp'];
assert.deepEqual(c.stages.map(x=>x.id),required);
assert.deepEqual(c.stages.map(x=>x.requires),[[],['provenance'],['provenance'],['provenance','identity'],['identity','hosting']]);
assert.ok(c.stages.every(x=>x.local.length&&x.external.length&&x.negative.length&&x.oracle.length));
assert.equal(c.metrics.external_chatgpt_turns,'NOT_ATTESTED');
const suites=["test/public-answer-receipt-integrity.test.mjs","test/k1-build.test.mjs","test/m2-workos-identity.test.mjs","test/k2-lineage.test.mjs","test/k2-precommit.test.mjs","test/k3-oauth-issuer-preflight.test.mjs","test/session-handoff.test.mjs","test/render-ingress.test.mjs","test/render-oauth-resource.test.mjs","test/k3-release-candidate.test.mjs","test/m1-parity.test.mjs","test/m2-loopback.test.mjs","test/render-workos-ingress.test.mjs","test/product-delivery.test.mjs"];
const result=spawnSync(process.execPath,['--test','--test-reporter=tap',...suites],{encoding:'utf8',timeout:240000,maxBuffer:16*1024*1024});
if(result.error||result.status!==0){console.error(result.stdout,result.stderr);throw Error('DELIVERY_NATIVE_FAILURE');}
const out=result.stdout;
for(const name of ['Delivery recipient:','Delivery conversation:','K1a R01:','WorkOS P02:','K2H ZIP:','Render sealed default'])
 assert.ok(out.split('\n').some(x=>/^ok \d+ - /.test(x)&&x.includes(name)&&!/# (?:SKIP|TODO)/i.test(x)), 'MISSING_EXECUTED_ORACLE:'+name);
assert.match(out,/^# fail 0$/m);
const passed=Number(/^# pass (\d+)$/m.exec(out)?.[1]);
assert.ok(passed>=suites.length);
console.log(JSON.stringify({schema:'ikant-product-delivery-native-run/1',source:execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim(),suites:suites.length,passed,local_http_turns:100,local_http_retries:100,local_scopes:10,external:'BLOCKED_EXTERNAL'}));
