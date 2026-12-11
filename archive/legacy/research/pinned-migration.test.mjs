import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const root=new URL('../../../',import.meta.url),read=p=>readFileSync(new URL(p,root),'utf8');
test('source pin patcher handles handoff, prompt and no material-action authority',()=>{
 const s=read('archive/legacy/research/apply-to-pinned-repo.py');
 for(const p of ['src/core.mjs','src/session-bootstrap.mjs','src/cognitive-backlog.mjs','test/session-handoff.test.mjs','project/PROMPT.md','project/INSTALL_SESSION_CHAT.md'])assert.ok(s.includes(p),p);
 assert.ok(s.includes('PINNED_PR64_SHA_REQUIRED'));
 assert.ok(s.includes('COGNITIVE_BACKLOG_CORE_PIN_DRIFT'));
});
