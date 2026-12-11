/** Inventory only, does not assert server installation, OAuth or deployment. */
import {readFileSync,existsSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';
import {resolve,dirname} from 'node:path';
import {MCP_PROTOCOL_VERSION,TOOLS} from '../src/server.mjs';
const root=resolve(dirname(fileURLToPath(import.meta.url)),'..');
const file=path=>readFileSync(resolve(root,path),'utf8');
const blob=path=>{const data=readFileSync(resolve(root,path));return createHash('sha1').update(`blob ${data.length}\0`).update(data).digest('hex');};
const code=file('src/server.mjs'),session=file('src/session-chat.mjs');
const contract=JSON.parse(file('archive/legacy/contracts/mcp-release-roadmap-r10.json'));
const flags={
 server_host_loopback_only:code.includes("if(!['127.0.0.1','::1'].includes(host))throw"),
 health_behind_bearer:code.indexOf("if(!client){res.writeHead(401")>=0 && code.indexOf("if(!client){res.writeHead(401")<code.indexOf("if(req.url==='/healthz')") && code.includes("if(req.url==='/healthz')"),
 mcp_id_required:TOOLS.find(t=>t.name==='ikant_turn').inputSchema.required.includes('requestId'),
 session_id_required:session.includes("if(typeof requestId!=='string'||!SESSION.test(requestId))"),
 mcp_one_writer:code.includes('vault.transact(principal,session'),
 mcp_precommit:code.includes('MCP_PRECOMMIT_TURN_RECEIPT_MISMATCH'),
 mcp_postcommit:code.includes('MCP_TURN_RECEIPT_MISMATCH'),
 mcp_http_accept_sse:code.includes("accept.includes('text/event-stream')"),
 mcp_public_oauth_implemented:false,
 mcp_render_adapter_implemented:existsSync(resolve(root,'src/render-ingress.mjs')),
 deployment_attested:false,
 chatgpt_plugin_connected_attested:false,
};
const report={schema:'ikant-mcp-audit-source-r10/1',scope:'SOURCE_AND_LOCAL_RUNTIME_NOT_DEPLOYMENT',
 source_claim_limit:'Git blob and local contract; no GitHub HEAD runtime proof',
 protocol_declared:MCP_PROTOCOL_VERSION,tools:TOOLS.map(t=>({name:t.name,required:t.inputSchema.required??[],fields:Object.keys(t.inputSchema.properties)})),
 tool_count:TOOLS.length,resource_count:1,resource_uri:'ikant://ontology',
 transport:['stdio','loopback-http-post'],flags,
 source_blobs:{'src/server.mjs':blob('src/server.mjs'),'src/session-chat.mjs':blob('src/session-chat.mjs')},
 contract_nodes:contract.ontology_nodes.length,contract_edges:contract.ontology_edges.length,contract_leaves:contract.leaves.length,
 blockers:['REMOTE_BIND_REJECTED','READINESS_REQUIRES_BEARER','PROTOCOL_SDK_INTEROP_NOT_RUN',
           'OAUTH_PER_USER_NOT_IMPLEMENTED','MCP_IDEMPOTENCY_REQUIRED_LOCAL_SCOPE','SBOM_NOT_DEPLOYED_ARTIFACT','CHATGPT_NOT_CONNECTED']};
if(process.argv.includes('--check')){
 const bad=[];
 if(TOOLS.length!==11)bad.push('TOOL_COUNT_DRIFT');
 if(new Set(TOOLS.map(t=>t.name)).size!==11)bad.push('DUPLICATE_TOOL_NAME');
 for(const id of ['ikant_turn','ikant_evidence','ikant_export','ikant_memory_view','ikant_forget_preview','ikant_schedule_preview','ikant_due','ikant_perceive','ikant_long_plan','ikant_replan_preview','ikant_status'])if(!TOOLS.some(x=>x.name===id))bad.push('MISSING_'+id);
 if(report.protocol_declared!=='2025-06-18')bad.push('PROTOCOL_CHANGE_REQUIRES_REBASE');
 for(const key of ['server_host_loopback_only','health_behind_bearer','mcp_id_required','session_id_required','mcp_one_writer','mcp_precommit','mcp_postcommit'])if(!flags[key])bad.push('AUDIT_SOURCE_DRIFT_'+key);
 if(contract.root!=='GLOBAL_MCP_CONNECTED'||contract.gates.GLOBAL_MCP_CONNECTED.join(',')!=='SOURCE,TARGET_RUNTIME,EXTERNAL_CONNECTION')bad.push('AND_GATE_DRIFT');
 if(contract.gates.EXTERNAL_CONNECTION.join(',')!=='E00,E01')bad.push('EXTERNAL_GATE_MISSING_OWNER');
 for(const id of ['S00','S01','S02','S03'])if(!contract.gates.SOURCE.includes(id))bad.push('SOURCE_LEAF_MISSING_'+id);
 for(const group of ['SOURCE','TARGET_RUNTIME','EXTERNAL_CONNECTION'])if(!contract.gates[group]?.length)bad.push('EMPTY_GATE_'+group);
 const allIds=new Set(contract.ontology_nodes.map(x=>x.id));
 if(allIds.size!==contract.ontology_nodes.length)bad.push('DUPLICATE_GRAPH_NODE');
 for(const edge of contract.ontology_edges)if(!allIds.has(edge.source)||!allIds.has(edge.target))bad.push('DANGLING_GRAPH_EDGE');
 const leafIds=new Set(contract.leaves.map(x=>x.id));
 if(leafIds.size!==contract.leaves.length)bad.push('DUPLICATE_DOD_LEAF');
 for(const [k,children] of Object.entries(contract.gates))for(const id of children)
  if(!contract.gates[id]&&!leafIds.has(id))bad.push('UNKNOWN_AND_DEPENDENCY_'+k+'_'+id);
 for(const leaf of contract.leaves){
  if(leaf.kind==='EXTERNAL'&&leaf.status!=='BLOCKED_EXTERNAL')bad.push('FALSE_EXTERNAL_PASS_'+leaf.id);
  if(leaf.status==='PASS_GLOBAL')bad.push('FALSE_GLOBAL_PASS_'+leaf.id);
  if(!leaf.positive||!leaf.negative||!leaf.owner)bad.push('MISSING_OWNER_OR_ORACLE_'+leaf.id);
 }
 for(const url of ['docs/MCP_RELEASE_READINESS.md','docs/MCP_FIRST_DEVELOPER.md','docs/MCP_RENDER_GATES.md','docs/INDEX.md'])if(!existsSync(resolve(root,url)))bad.push('MISSING_DOC_'+url);
 for(const [path,needle] of [
  ['README.md','not** automatically connected to ChatGPT'],
  ['docs/MCP_RELEASE_READINESS.md','NOT_DEPLOYED / NOT_ATTESTED'],
  ['docs/MCP_FIRST_DEVELOPER.md','not ChatGPT installation'],
  ['docs/MCP_RENDER_GATES.md','DEFAULT_SEALED_NOT_DEPLOYED']])
  if(!file(path).includes(needle))bad.push('AUTHORITY_BOUNDARY_DOC_DRIFT_'+path);

 if(bad.length){console.error('MCP_RELEASE_AUDIT_REFUTED '+bad.join(' '));process.exitCode=1;}
}
console.log(JSON.stringify(report,null,2));
