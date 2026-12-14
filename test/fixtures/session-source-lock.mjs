// Test-owned synthetic current lock. No GitHub provenance or external grant.
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import {SOURCE_FILES} from '../../src/session-bootstrap.mjs';
const setup=['project/PROMPT.md','project/ONESHELL_PRESENTATION.md',
 'project/COGNITIVE_BACKLOG_PRESENTATION.md','project/INSTALL_SESSION_CHAT.md'];
export const fixtureFiles=Object.freeze([...SOURCE_FILES,...setup]);
export function fixtureLock(directory,head){
 const row=path=>{const b=readFileSync(join(directory,path));return {path,
  sha:createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex'),
  sha256:createHash('sha256').update(b).digest('hex')};};
 return {schema:'ikant-session-source-lock/1',repository:'Luke883i/iKant-EDU',head,
  blobs:SOURCE_FILES.map(row),handoff_profile:'OS2_SINGLE_OWNER',handoff_setup:setup.map(row)};
}
