import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {TOOLS,MCP_PROTOCOL_VERSION,runHttp} from '../src/server.mjs';
const contract=JSON.parse(readFileSync(new URL('../contracts/mcp-r10-release-gate.json',import.meta.url),'utf8'));
const FROZEN_MCP_TOOLS=Object.freeze(["ikant_turn","ikant_evidence","ikant_export","ikant_memory_view","ikant_forget_preview","ikant_schedule_preview","ikant_due","ikant_perceive","ikant_long_plan","ikant_replan_preview","ikant_status"]);
const doc=readFileSync(new URL('../docs/MCP_R10_RELEASE_GATE.md',import.meta.url),'utf8');
test('R10 only true current tool inventory is declared, not 17 Gold',()=>{
 const exposed=TOOLS.map(tool=>tool.name);
 assert.equal(TOOLS.length,FROZEN_MCP_TOOLS.length);
 assert.equal(new Set(exposed).size,FROZEN_MCP_TOOLS.length);
 // Count equality alone misses a rename or substitution preserving cardinality.
 assert.deepEqual([...exposed].sort(),[...FROZEN_MCP_TOOLS].sort());
 assert.deepEqual([...contract.preserved.mcp_tool_names].sort(),[...FROZEN_MCP_TOOLS].sort());
 assert.equal(contract.preserved.mcp_tools_declared,FROZEN_MCP_TOOLS.length);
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
 assert.match(readme,/docs\/DOCUMENTATION_REGISTER\.md/);assert.match(readFileSync(new URL('../docs/DOCUMENTATION_REGISTER.md',import.meta.url),'utf8'),/MCP_R10_RELEASE_GATE\.md/);
 assert.match(doc,/`src\/core\.mjs#cognitiveTurn`/);
 assert.match(doc,/`src\/store\.mjs#StateVault`/);
 assert.match(doc,/W4 external UX/);
});

test('R10 live tools/list mirrors the frozen 11-tool inventory, not only its cardinality',async()=>{
 const {createMcpRuntime}=await import('../src/server.mjs');
 const r=createMcpRuntime({principal:'r10_inventory'});
 try{
   const reply=await r.handle({jsonrpc:'2.0',id:1,method:'tools/list'});
   assert.deepEqual([...reply.result.tools.map(tool=>tool.name)].sort(),[...FROZEN_MCP_TOOLS].sort());
   const forged=reply.result.tools.map(tool=>({...tool}));
   forged[0].name='ikant_replaced_but_still_eleven';
   assert.equal(forged.length,FROZEN_MCP_TOOLS.length);
   assert.notDeepEqual([...forged.map(tool=>tool.name)].sort(),[...FROZEN_MCP_TOOLS].sort());
 }finally{r.vault.close();}
});
