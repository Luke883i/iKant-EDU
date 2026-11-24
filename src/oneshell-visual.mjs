/** Read-only projection: no new owner, native UI, approval or execution. */
import {createHash} from 'node:crypto';
import {renderOneShell,parseOneShell,ONE_SHELL_KEYS} from './oneshell.mjs';
const sha=s=>createHash('sha256').update(s,'utf8').digest('hex');
const routes=new Set(['HOST_METHOD_ONLY','SESSION_CHAT_LOCAL_NODE','LOCAL_MCP_SOFTWARE']);
const labels={HOST_METHOD_ONLY:'iKant (nessuna risposta)',SESSION_CHAT_LOCAL_NODE:'iKant · Node locale',LOCAL_MCP_SOFTWARE:'iKant · MCP locale'};
const md=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replace(/([\\*_{}\[\]()#+.!|~])/gu,'\\$1');
const fence=s=>{
 const mark=String.fromCharCode(96);
 const runs=[...s.matchAll(new RegExp(mark+'+','gu'))].map(x=>x[0].length);
 const f=mark.repeat(Math.max(3,0,...runs.map(n=>n+1)));
 return f+'text\n'+s+(s.endsWith('\n')?'':'\n')+f;
};
export const HOST_VISUAL_RENDER_PLAN=Object.freeze({
 schema:'ikant-edu-host-layout-plan/1',authority:0,
 renderer:'REAL_HOST_LAYOUT_IF_AVAILABLE_ELSE_MARKDOWN',
 enclosure:'SINGLE_CONTIGUOUS_SIX_SLOT_FRAME',separate_slot_cards:false,
 desktop:Object.freeze({A:'PRIMARY_TWO_THIRDS',B:'SMALL_HOST_ONE_THIRD'}),
 mobile:'SIX_STACKED_WITH_A_FULL_WIDTH',
 order:Object.freeze(['ESITO','A','B','PROVA','EDGE','NEXT']),
 A:'VERIFIED_OWNER_ANSWER_EXACT_OR_EMPTY_NO_HOST_AUTHORSHIP',
 B:'HOST_OBSERVATIONS_ONLY_SOFTWARE_B_REMAINS_IN_CANONICAL_FRAME',
 original_software_B:'IMMUTABLE_MACHINE_RECEIPT_FIELD',
 PROVA:'FULL_NO_CLAIM_OF_EXTERNAL_SIGNATURE',
 EDGE:'FIRST_OPEN_AND_LEAF',NEXT:'ONE_SAFE_STEP',
 appearance:'NEUTRAL_ACCESSIBLE_NO_FAKE_LOGO_OR_STATUS_BADGE',
 native_ui_attested:false,host_delivery_attested:false,executable:false
});
export const VISUAL_CONTRACT=Object.freeze({
 schema:'ikant-edu-host-visual/1',authority:0,layout:'SINGLE_CONTIGUOUS_SIX_SLOT',
 focus:'A',a_weight:3,support_weight:1,mobile:'SIX_SLOTS_STACKED',
 logo:'TEXT_ONLY_UNLESS_SOURCE_ASSET_VERIFIED',status:'NON_INTERACTIVE',
 native_ui_attested:false,host_delivery_attested:false,executable:false
});
export function projectOneShellVisual({frame,route,originalAnswer=null}={}){
 if(!routes.has(route)||!frame||typeof frame!=='object'||!frame.slots)throw new TypeError('VISUAL_ROUTE_OR_FRAME_INVALID');
 const canonical=renderOneShell(frame.slots);
 if(frame.text!==undefined&&frame.text!==canonical)throw new TypeError('VISUAL_ORIGINAL_FRAME_MISMATCH');
 const slots=parseOneShell(canonical);
 if(route==='HOST_METHOD_ONLY'){
   if(frame.origin!==route||frame.receipt_class!==undefined||
      originalAnswer!==null||slots.A!==''||!slots.ESITO.startsWith('NOT_RUN')||!slots.B.includes('HOST')||
      !slots.PROVA.includes('NESSUNA RICEVUTA'))
     throw new TypeError('VISUAL_HOST_CANNOT_CLAIM_RUNTIME');
 }else if(frame.origin!==route||frame.native_chat_delivery!=='NOT_ATTESTED'||
          frame.receipt_class!=='LOCAL_SOFTWARE_SELF_RECEIPT'||
          !slots.ESITO.startsWith('PASS_SCOPED')||
          typeof originalAnswer!=='string'||slots.A!==originalAnswer)
    throw new TypeError('VISUAL_RUNTIME_SOURCE_MISMATCH');
 const markdown=[
   '**ESITO** · '+md(slots.ESITO),
   '---',
   '## A · '+labels[route]+' — risposta',
   ...(slots.A===''?[]:[fence(slots.A)]),
   '### B · Origine ed esecuzione',
   md(slots.B),
   '### PROVA · Evidenze',
   md(slots.PROVA),
   '---',
   '### EDGE · Primo limite',
   md(slots.EDGE),
   '### NEXT · Prossima azione',
   md(slots.NEXT)
 ].join('\n\n')+'\n';
 return Object.freeze({...VISUAL_CONTRACT,route,machine_order:[...ONE_SHELL_KEYS],
   slots:Object.freeze(slots),
   slot_sha256:Object.freeze(Object.fromEntries(ONE_SHELL_KEYS.map(k=>[k,sha(slots[k])]))),
   original_a_sha256:sha(slots.A),host_render_plan:HOST_VISUAL_RENDER_PLAN,
   markdown_fallback_utf8:markdown,
   markdown_sha256:sha(markdown)});
}
export function hostMethodOnlyFrame({edge='Il runtime locale non e stato eseguito in questa chat.',next='Invocare il runner Node autorizzato per un nuovo turno EDU.'}={}){
 if(arguments.length>1||typeof arguments[0]==='string')throw new TypeError('HOST_A_PROHIBITED');
 const slots={
   ESITO:'NOT_RUN | HOST_ONLY | METHOD_ONLY', A:'',
   B:'HOST ChatGPT: metodologia EDU; nessun processo Node, MCP o owner iKant eseguito.',
   PROVA:'NESSUNA RICEVUTA RUNTIME; nessuna persistenza o consegna nativa attestata.',
   EDGE:edge,NEXT:next
 };
 const text=renderOneShell(slots);
 return Object.freeze({schema:'ikant-edu-host-method-only/1',origin:'HOST_METHOD_ONLY',
   slots:Object.freeze(slots),text});
}
