/** Fast mechanical onboarding proxy; NEVER a human developer comprehension test. */
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {TOOLS,createMcpRuntime} from '../../../src/server.mjs';
import {createSessionChatRuntime} from '../../../src/session-chat.mjs';
const started=process.hrtime.bigint();
const bytes=p=>readFileSync(new URL('../../../'+p,import.meta.url));
const sha=x=>createHash('sha256').update(x).digest('hex');
const principal='r10_devex_proxy';
const mcp=createMcpRuntime({principal});
const chat=createSessionChatRuntime({principal});
let result;
try {
 const text='Quali limiti ha una ricevuta locale?',session='devex';
 const m=await mcp.callTool('ikant_turn',{text,session,requestId:'r10-proxy'});
 const n=await chat.turn({text,session,requestId:'r10-proxy'});
 result={same_answer:m.answer===n.answer,receipt_digest_match:m.receipt.answer_sha256===n.receipt.answer_sha256,
   same_A:m.oneshell.slots.A===n.oneshell.slots.A,
   no_native_claim:n.native_chat_delivery==='NOT_ATTESTED',
   replay_mcp:(await mcp.callTool('ikant_turn',{text,session,requestId:'r10-proxy'})).oneshell===null,
   replay_jsonl:(await chat.turn({text,session,requestId:'r10-proxy'})).answer===null};
}finally{mcp.vault.close();chat.close();}
const readme=bytes('README.md').toString('utf8'),guide=bytes('docs/MCP_FIRST_DEVELOPER.md').toString('utf8');
const report={schema:'ikant-mcp-devex-proxy-r10/1',kind:'MECHANICAL_PROXY_NOT_HUMAN_DEVEX',
 elapsed_ms:Number(process.hrtime.bigint()-started)/1e6,tool_count:TOOLS.length,
 readme_words:readme.trim().split(/\s+/u).length,guide_words:guide.trim().split(/\s+/u).length,
 readme_sha256:sha(bytes('README.md')),guide_sha256:sha(bytes('docs/MCP_FIRST_DEVELOPER.md')),
 pass:Object.values(result).every(x=>x===true),observed_checks:result,
 independent_developers:0,developer_time_to_first_A:'NOT_RUN',maintenance_change_trials:'NOT_RUN'};
console.log(JSON.stringify(report,null,2));if(!report.pass)process.exitCode=1;
