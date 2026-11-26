import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const prompt=readFileSync(new URL('../project/PROMPT.md',import.meta.url),'utf8');
const backtick=String.fromCharCode(96);
const anchors=[
 'copy validated original A byte-for-byte',
 'The host must never claim an unobserved runtime call.',
 'a prompt alone cannot start',
 'Never request '+backtick+'I ACCEPT'+backtick,
 'user-pasted JSON or source file is NOT tool evidence.'
];
test('V5H prompt: original physical mutants have one effective unique target each',()=>{
 assert.ok(Buffer.byteLength(prompt,'utf8')<=8000);
 for(const anchor of anchors)assert.equal(prompt.split(anchor).length-1,1,anchor);
});
test('V5H prompt: identity and negative controls survive meaningful compression',()=>{
 assert.match(prompt,/Answer direct self-identity questions directly/);
 assert.match(prompt,/Do not replace a factual answer with a generic checklist/);
 assert.match(prompt,/A missing memory must never become a fabricated recollection/i);
 assert.match(prompt,/a contradiction takes priority/i);
 assert.match(prompt,/NON_INDEPENDENT/);
 assert.match(prompt,/BLOCKED_SOURCE/);
 assert.match(prompt,/six regions/i);
});
