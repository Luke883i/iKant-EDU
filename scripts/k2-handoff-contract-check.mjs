/** A concrete coverage gate: every finding maps to positive and negative owner
 * oracles, but EXTERNAL leaves remain open even when all local tests pass. */
import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {verifyLocalDeliveryOverlay} from './canonical-roadmap-check.mjs';
const ROOT=resolve(fileURLToPath(new URL('..',import.meta.url)));
const read=p=>readFileSync(resolve(ROOT,p),'utf8');
const json=p=>JSON.parse(read(p));
export function verifyK2H(c=json('contracts/k2-handoff-closure-dod.json'),roadmap=json('contracts/canonical-roadmap.json')){
 const failures=[],codes=new Set(),fids=['F1','F2','F3','F4','F5','F6','F7'];
 const exact=(values,expected,reason)=>{if(JSON.stringify(values)!==JSON.stringify(expected))failures.push(reason)};
 if(c.schema!=='ikant-k2-handoff-closure-dod/1'||c.authority!=='SUBORDINATE_TO_CANONICAL_ROADMAP_AND_OWNER_TESTS'||
    c.target_repo!=='Luke883i/iKant-EDU'||c.base_head!==roadmap.local_delivery?.parent_main_head||
    c.branch_head!=='UNKNOWN_UNTIL_GIT_READBACK')failures.push('K2H_CONTRACT_SOURCE_DRIFT');
 if(!c.abstract_dod?.includes('ordinary ChatGPT Project')||!c.global_engineering_dod?.includes('AND EXTERNAL:'))failures.push('K2H_ABSTRACT_OR_GLOBAL_MISSING');
 exact(c.global_and?.map(x=>x.layer),['SOURCE','TARGET_RUNTIME','EXTERNAL'],'K2H_GLOBAL_AND_MISSING');
 exact(c.intermediate?.map(x=>x.id),['I1','I2','I3','I4','I5'],'K2H_INTERMEDIATE_DRIFT');
 exact(c.locals?.map(x=>x.id),Array.from({length:12},(_,i)=>'L'+String(i+1).padStart(2,'0')),'K2H_LOCAL_DRIFT');
 exact(c.findings?.map(x=>x.id),fids,'K2H_FINDING_COVERAGE_DRIFT');
 if(c.global_and?.[2]?.status!=='BLOCKED_EXTERNAL'||
    c.acceptance?.native_chatgpt!=='BLOCKED_EXTERNAL'||
    c.acceptance?.artifact_browser_delivery!=='NOT_ATTESTED'||
    c.acceptance?.release!=='NOT_AUTHORIZED'||
    c.source?.no_second_writer!==true||c.source?.no_second_gold!==true||c.source?.no_native_claim!==true)
  failures.push('K2H_EXTERNAL_AUTHORITY_FORGED');
 for(const x of [...(c.locals??[]),...(c.findings??[])]){
  if(codes.has(x.id))failures.push('K2H_DUPLICATE_LOCAL_ID:'+x.id);codes.add(x.id);
  const t=read(x.oracle_file);
  if(!t.includes(x.positive_anchor)||!t.includes(x.negative_anchor))
   failures.push('K2H_ORACLE_ANCHOR_MISSING:'+x.id);
 }
 const findings=new Set(c.findings?.map(x=>x.id));
 if(findings.size!==7||c.findings?.some(x=>!['P1','P2'].includes(x.priority)||
    !['EXTERNAL','SOURCE','TARGET_RUNTIME'].includes(x.closure_layer)||
    (x.closure_layer==='EXTERNAL'&&x.external_status!=='BLOCKED_EXTERNAL')))
   failures.push('K2H_FINDING_STATUS_PROMOTION');
 for(const i of c.intermediate??[])
  for(const l of i.requires??[])if(!codes.has(l))failures.push('K2H_UNOWNED_INTERMEDIATE_LEAF:'+l);
 for(const g of c.global_and??[])
  for(const i of g.needs??[])if(!c.intermediate?.some(x=>x.id===i))failures.push('K2H_UNOWNED_GLOBAL_LEAF:'+i);
 failures.push(...verifyLocalDeliveryOverlay(roadmap));
 const guide=read('project/INSTALL_SESSION_CHAT.md'),prompt=read('project/PROMPT.md');
 if(!guide.includes('28 regular file entries')||!guide.includes('20 pinned Node/runtime dependency files')||guide.includes('(**20 regular file entries**)')||!guide.includes('project/PROMPT.md')||
    !guide.includes('k2_command')||!guide.includes('not a native chat interception'))
  failures.push('K2H_GUIDANCE_OBSOLETE');
 if(!prompt.includes('K2 lane: use verified')||!prompt.includes('no OneShell A')||
   !prompt.includes('only a human-requested command'))
  failures.push('K2H_PROMPT_DISPATCH_GAP');
 const build=read('scripts/build-session-handoff.mjs'),verify=read('scripts/verify-session-handoff.py');
 for(const p of ['project/PROMPT.md','project/ONESHELL_PRESENTATION.md','project/ONESHELL_EPISTEMIC_LIBRARY.md','project/COGNITIVE_BACKLOG_PRESENTATION.md','project/INSTALL_SESSION_CHAT.md']){
  if(!build.includes("'"+p+"'")||!verify.includes('"'+p+'"'))
   failures.push('K2H_SETUP_MISSING:'+p);
 }
 const workflow=read('.github/workflows/session-handoff.yml');
 if(!workflow.includes('test/k2-session-handoff.test.mjs')||
   !workflow.includes("K2H ZIP|K2H SETUP")||
   !workflow.includes('node scripts/verify-handoff-upload.mjs')||
   !workflow.includes('steps.upload_handoff.outputs.artifact-digest'))
  failures.push('K2H_UPLOAD_WORKFLOW_ORACLE_MISSING');
 return failures;
}
if(process.argv[1]===fileURLToPath(import.meta.url)){
 const issues=verifyK2H();
 if(issues.length){console.error('K2H_REFUTED '+issues.join(','));process.exitCode=1;}
 else console.log(JSON.stringify({schema:'ikant-k2h-contract-check/1',status:'PASS_SCOPED_SOURCE_ONLY',
   findings:7,global_and:3,intermediate:5,locals:12,external:'BLOCKED_EXTERNAL'}));
}
