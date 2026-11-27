import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {TOOLS,MCP_PROTOCOL_VERSION,runHttp} from '../src/server.mjs';
const contract=JSON.parse(readFileSync(new URL('../contracts/mcp-r10-release-gate.json',import.meta.url),'utf8'));
const doc=readFileSync(new URL('../docs/MCP_R10_RELEASE_GATE.md',import.meta.url),'utf8');
test('R10 only true current tool inventory is declared, not 17 Gold',()=>{
 assert.equal(TOOLS.length,11); assert.equal(new Set(TOOLS.map(t=>t.name)).size,11);
 assert.equal(contract.preserved.mcp_tools_declared,11);
 assert.equal(MCP_PROTOCOL_VERSION,contract.preserved.mcp_protocol_declared);
 assert.match(doc,/11 transport tools|11 tools/);
});
test('R10 blocks deploy, false connection and missing AND gates',()=>{
 assert.equal(contract.release.render_status,'NOT_DEPLOYED');
 assert.equal(contract.release.chatgpt_status,'NOT_CONNECTED');
 assert.equal(contract.release.attestation_status,'NOT_ATTESTED');
 assert.equal(contract.operator_authority,false);
 assert.equal(contract.release.sbom_status,'LOCAL_INVENTORY_ONLY');
 for(const name of ['PROTOCOL_INTEROP','AUTHZ_ISOLATION','BUILD_PROVENANCE','STAGING_RUNTIME','CHATGPT_CONNECTION'])assert.notEqual(contract.requirements[name],'PASS');
 assert.equal(contract.stages[0].id,'M0');
 assert.deepEqual(contract.stages.map(x=>x.id),['M0','M1','M2','M3','M4','W5']);
 assert.ok(contract.stages.every((x,i)=>x.depends.every(d=>contract.stages.findIndex(z=>z.id===d)<i)));
});
test('R10 localhost-only HTTP refuses public bind, including Render shortcut',()=>{
 assert.throws(()=>runHttp({host:'0.0.0.0',port:0,token:'dummy'}),/EXTERNAL_BIND_UNSUPPORTED/);
 assert.throws(()=>runHttp({host:'example.com',port:0,token:'dummy'}),/EXTERNAL_BIND_UNSUPPORTED/);
 assert.match(doc,/0\.0\.0\.0:\$PORT/);
});
test('R10 README entry exists, and declared owners are in-source',()=>{
 const readme=readFileSync(new URL('../README.md',import.meta.url),'utf8');
 assert.match(readme,/docs\/MCP_R10_RELEASE_GATE\.md/);
 assert.match(doc,/`src\/core\.mjs#cognitiveTurn`/);
 assert.match(doc,/`src\/store\.mjs#StateVault`/);
 assert.match(doc,/W4 external UX/);
});
