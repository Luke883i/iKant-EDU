/** Local demo only; no claim of native ChatGPT display or externally signed proof. */
import {mkdirSync,writeFileSync} from 'node:fs';
import {resolve,join} from 'node:path';
import {createHash} from 'node:crypto';
import {cognitiveTurn} from '../src/core.mjs';
import {sessionChatOneShell} from '../src/session-chat.mjs';
import {hostMethodOnlyFrame,projectOneShellVisual,renderOneShellReaderHtml} from '../src/oneshell-visual.mjs';
const target=resolve(process.argv[2]??'./w4-local-preview');
mkdirSync(target,{recursive:true});
const readme=[];
const host=projectOneShellVisual({frame:hostMethodOnlyFrame(),route:'HOST_METHOD_ONLY'});
const text='Spiega cosa può e non può dimostrare una ricevuta locale.';
const principal='w4_demo',session='reader';
const result=await cognitiveTurn({text,principal,session,requestId:'w4_demo',now:'2026-01-02T12:00:00.000Z'});
const frame=sessionChatOneShell({...result,text,principal,session,persistence:{status:'EPHEMERAL_ONLY'}});
const ownerEvidence={state:result.state,result:result.result,text,principal,session};
const proof=projectOneShellVisual({frame,route:'SESSION_CHAT_LOCAL_NODE',originalAnswer:result.result.answer});
for(const [name,projection] of [['NO-RUN.html',host],['LOCAL-NODE.html',proof]]){
 const bytes=renderOneShellReaderHtml({projection,ownerEvidence:name==='LOCAL-NODE.html'?ownerEvidence:null});
 writeFileSync(join(target,name),bytes);
 readme.push({file:name,sha256:createHash('sha256').update(bytes).digest('hex'),
  route:projection.route,original_a_sha256:projection.original_a_sha256,native_ui_attested:false});
}
writeFileSync(join(target,'LOCAL-RECEIPT.json'),JSON.stringify({schema:'ikant-w4-local-preview/1',
 source:'LOCALLY_EXECUTED_SOFTWARE_NOT_CHATGPT_UI',files:readme},null,2)+'\n');
console.log(JSON.stringify({target,files:readme}));
