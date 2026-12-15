/** SESSION_CHAT field-readiness read-only SOURCE closure. Not an external ChatGPT witness. */
import {readFileSync} from 'node:fs';
import {join,resolve,dirname} from 'node:path';
import {fileURLToPath} from 'node:url';

export const ROOT=resolve(dirname(fileURLToPath(import.meta.url)),'..');
export const FIELD_FILES=Object.freeze([
 'contracts/session-chat-readiness-dod.json',
 'project/INSTALL_SESSION_CHAT.md','project/PROMPT.md',
 'project/COGNITIVE_BACKLOG_PRESENTATION.md',
 'project/ONESHELL_PRESENTATION.md',
 'src/session-chat.mjs','src/oneshell-visual.mjs',
 'src/cognitive-backlog.mjs','src/store.mjs',
 'scripts/build-session-handoff.mjs',
 '.github/workflows/session-handoff.yml'
]);
export const FIVE=Object.freeze(['P1.K2','P1.DIARY','P1.ONESH','P2.HANDOFF','P2.RESTART']);
function read(root,path){return readFileSync(join(root,path),'utf8');}
export function inspectSessionChatReadiness({root=ROOT}={}){
 const errors=[],source={};
 for(const path of FIELD_FILES){
  try{source[path]=read(root,path);}catch{errors.push('FILE_MISSING:'+path);}
 }
 if(errors.length)return {schema:'ikant-session-five-source-check/1',status:'REFUTED',errors};
 let c;
 try{c=JSON.parse(source['contracts/session-chat-readiness-dod.json']);}
 catch{errors.push('INVALID_CONTRACT_JSON');}
 if(c){
  if(c.schema!=='ikant-session-chat-five-priorities-dod/1'||c.mode!=='SESSION_CHAT_ONLY_NO_MCP_OR_RENDER'||
     c.a0?.oracle!=='STRICT_AND_OF_SOURCE_TARGET_RUNTIME_EXTERNAL_LEAVES; no weighted acceptance'||
     c.stop?.external!=='BLOCKED_EXTERNAL_UNTIL_REAL_CHATGPT_WITNESS')
    errors.push('CONTRACT_AUTHORITY_DRIFT');
  if(!Array.isArray(c.priorities)||c.priorities.length!==FIVE.length||
     FIVE.some(id=>c.priorities.filter(p=>p.id===id).length!==1))
    errors.push('CONTRACT_PRIORITY_INVENTORY');
  if(c.priorities?.some(p=>!p.source||!p.runtime||!p.external||!p.negative||!p.rollback))
    errors.push('CONTRACT_MISSING_AND_LEAF');
 }
 // Require complete identifiers or clauses, not a permissive prefix:
 // renamed foo_REMOVED must not satisfy the original foo owner token.
 function exactTerm(text,term){
  const idChar=/[A-Za-z0-9_$]/;
  let pos=text.indexOf(term);
  while(pos>=0){
   const before=pos>0?text[pos-1]:'',after=text[pos+term.length]??'';
   if(!idChar.test(before)&&!idChar.test(after))return true;
   pos=text.indexOf(term,pos+1);
  }
  return false;
 }
 function requireTokens(file,tokens,code){
  if(tokens.some(token=>!exactTerm(source[file],token)))errors.push(code);
 }
 const install='project/INSTALL_SESSION_CHAT.md';
 requireTokens(install,['## SESSION_CHAT · Cinque percorsi utilizzabili','P1 K2','P1 diario',
  'P1 OneShell','P2 ZIP','P2 recupero','persist:true','IKANT_SESSION_ALLOW_DURABLE=1',
  'NOT_ATTESTED','BLOCKED_EXTERNAL'], 'INSTALL_JOURNEY_INCOMPLETE');
 requireTokens('project/PROMPT.md',['--host-language','--host-ingress','HOST_METHOD_ONLY',
  'A=""','project/INSTALL_SESSION_CHAT.md'], 'PROMPT_LOST_OWNER');
 requireTokens('src/session-chat.mjs',['K2_ACTIONS=new Set','runHostLanguageLines',
  'diaryAfterAccepted','verifyLocalTurnReceipt','ALREADY_APPLIED',
  'LOCAL_PERSIST_REQUIRES_OPERATOR_AND_USER'], 'SESSION_CHAT_OWNER_DRIFT');
 requireTokens('src/cognitive-backlog.mjs',['createCognitiveDiaryDelivery',
  'verifyCognitiveDiaryHostHandoff','PRIVATE_FILE_READY_FOR_HOST_ATTACHMENT'],
  'DIARY_ORIGINAL_VERIFIER_LOST');
 requireTokens('project/COGNITIVE_BACKLOG_PRESENTATION.md',
  ['DOCUMENT_NOT_CREATED','PRIVATE_FILE_READY_FOR_HOST_ATTACHMENT','chat_attachment=NOT_ATTESTED'],
  'DIARY_HOST_CONSENT_LOST');
 requireTokens('src/oneshell-visual.mjs',['ONESHELL_BRAND','logo_sha256'],
  'BRAND_OWNER_DRIFT');
 requireTokens('project/ONESHELL_PRESENTATION.md',['R0','ESITO','PROVA','NEXT',
  'A remains empty','ChatGPT'], 'PRESENTATION_OWNER_DRIFT');
 requireTokens('project/ONESHELL_PRESENTATION.md',['U00 BOOTSTRAP','U01 RECONCILE','U02 ROADMAP','U03 AND','U04 COMPARE','U05 QUANTITY','U06 ONTOLOGY','U07 EVIDENCE','U08 CAUSAL','U09 RISK','U10 LIFECYCLE','U11 PLAIN','BLOCKED_EXTERNAL','H0 isolation rule'], 'EPISTEMIC_LIBRARY_DRIFT');
 requireTokens('scripts/build-session-handoff.mjs',['verifiedArtifactLink',
  'GITHUB_LOGIN_REQUIRED','SETUP_FILES','project/INSTALL_SESSION_CHAT.md'],
  'HANDOFF_AUTH_PROVENANCE_LOST');
 const workflow=source['.github/workflows/session-handoff.yml'];
 if(!/schedule:\s*\n\s*-\s*cron:\s*'17 4 \* \* 1'/.test(workflow)||
    !/workflow_dispatch:/.test(workflow)||!/branches:\s*\[main/.test(workflow)||
    !/retention-days:\s*14/.test(workflow)||
    !/permissions:\s*\n\s*contents:\s*read/.test(workflow))
   errors.push('HANDOFF_RENEWAL_NOT_BOUND');
 requireTokens('src/store.mjs',['DatabaseSync','refreshDurableSnapshot',
  'UNTRUSTED_SQLITE_FILE','EPHEMERAL_STATE_CANNOT_BECOME_DURABLE_START_NEW_SESSION'],
  'RESTART_TRUST_BOUNDARY_LOST');
 return {schema:'ikant-session-five-source-check/1',
  status:errors.length?'REFUTED':'PASS_SCOPED',
  checked_files:FIELD_FILES.length,priority_ids:[...FIVE],
  scope:'SOURCE_ONLY_NOT_CHATGPT',
  external:'BLOCKED_EXTERNAL',
  errors};
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 const result=inspectSessionChatReadiness();
 process.stdout.write(JSON.stringify(result)+'\n');
 if(result.status!=='PASS_SCOPED')process.exitCode=1;
}
