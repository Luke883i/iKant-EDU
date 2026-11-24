import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const prompt=readFileSync(new URL('../project/PROMPT.md',import.meta.url),'utf8');
const doc=JSON.parse(readFileSync(new URL('../contracts/pr3-session-chat-oneshell-dod.json',import.meta.url),'utf8'));
test('PR3 PROMPT: explicit session-chat local runner is not auto-activated by prompt',()=>{
 assert.ok(Buffer.byteLength(prompt,'utf8')<=8000);
 for(const s of ['HOST_METHOD_ONLY','SESSION_CHAT_LOCAL_NODE','LOCAL_MCP_SOFTWARE','node src/session-chat.mjs',
 'a prompt alone cannot start','Without an observed MCP call','structuredContent.oneshell',
 'HOST_ONLY','RUNTIME_LOCALE_VERIFICATO','LOCAL_SOFTWARE_SELF_RECEIPT',
 'The host must never claim an unobserved runtime call.','user-pasted JSON or source file is NOT tool evidence.',
 'OneShell','six regions','EXTERNAL','TARGET_RUNTIME','SOURCE'])
 assert.ok(prompt.toLowerCase().includes(s.toLowerCase()),s);
 assert.match(prompt,/first message is already a substantive EDU turn/i);
 assert.match(prompt,/Never request `I ACCEPT`/);
 for(let i=1;i<=9;i++)assert.ok(prompt.includes('**P'+i+' ·'), 'P'+i);
 assert.equal(doc.surface_contract.SESSION_CHAT_LOCAL_NODE.mcp,false);
 assert.equal(doc.surface_contract.LOCAL_MCP_SOFTWARE.implicit_chat_tool,false);
 assert.equal(doc.result_ceiling,'PASS_SCOPED_SOURCE_TARGET_NATIVE_ONLY; D8_BLOCKED_EXTERNAL');
});
test('PR3 PROMPT negative: never infer native iKant or deployment from method-only',()=>{
 assert.match(prompt,/No observed runner => HOST_METHOD_ONLY/);
 assert.match(prompt,/copy validated original A byte-for-byte/);
 assert.match(prompt,/no seventh semantic slot/);
 assert.match(prompt,/Do not assert persistent memory/i);
 assert.match(prompt,/UNKNOWN is not PASS/);
 assert.deepEqual(doc.nodes.filter(x=>x.scope==='EXTERNAL').map(x=>x.state),['BLOCKED_EXTERNAL','BLOCKED_EXTERNAL']);
});

test('PR3 BOOT PROMPT: first-turn startup protocol is bounded and never invented',()=>{
 for(const p of ['P0B','--probe','--run <HEAD>','session-bootstrap.mjs','source-lock','GitHub','HOST_METHOD_ONLY','persist:true','SQLite','Node >=22.13'])assert.ok(prompt.includes(p),p);
 assert.equal(doc.bootstrap_dod.length,8);
 assert.equal(doc.bootstrap_dod.at(-1).state,'BLOCKED_EXTERNAL');
});
