/** Read-only projection: no new owner, native UI, approval or execution. */
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {renderOneShell,parseOneShell,ONE_SHELL_KEYS} from './oneshell.mjs';
import {verifyLocalTurnReceipt} from './core.mjs';
const sha=s=>createHash('sha256').update(s,'utf8').digest('hex');
const routes=new Set(['HOST_METHOD_ONLY','SESSION_CHAT_LOCAL_NODE','LOCAL_MCP_SOFTWARE']);
// Read-only in-process projections; external ChatGPT delivery is never attested here.
const VALID_VIEWS=new WeakSet();

/** Single brand authority for the Host shell. The image is an optimized, transparent
 * derivative of the user-supplied black emblem. The original is not duplicated.
 * A Project prompt cannot mount a logo or prove native ChatGPT rendering.
 */
export const ONESHELL_BRAND=Object.freeze({
 schema:'ikant-edu-oneshell-brand/1',
 title:'OneShell v.1.0 - iKant',
 logo_path:'assets/branding/ikant-oneshell.png',
 logo_sha256:'8e8942acd7a3673bac453c4bedc50d73564e9c43e43a8995a8f07763bf47c15f',
 source_original_sha256:'3d2fa06557b728e8102553ac62efed0f8adf194bfad01eebed6ca64a385bf7a9',
 logo_alt:'Logo iKant', media_type:'image/png',
 width:192,height:190,background:'LIGHT_SOLID_FOR_DARK_LOGO',
 placement:'BEFORE_ESITO_NOT_SEVENTH_SEMANTIC_SLOT',
 native_delivery:'NOT_ATTESTED'
});
export function validateOneShellLogoBytes(bytes){
 if(!Buffer.isBuffer(bytes)||bytes.length>65536||bytes.length<32||
    bytes.subarray(0,8).toString('hex')!=='89504e470d0a1a0a'||
    bytes.readUInt32BE(16)!==ONESHELL_BRAND.width||
    bytes.readUInt32BE(20)!==ONESHELL_BRAND.height||
    sha(bytes)!==ONESHELL_BRAND.logo_sha256)
  return Object.freeze({status:'UNVERIFIED',reason:'LOGO_BYTES_OR_HASH_INVALID'});
 return Object.freeze({status:'VERIFIED',reason:'LOCAL_CANONICAL_BYTES_READBACK'});
}
function localLogoStatus(){
 try{
  const file=readFileSync(new URL('../assets/branding/ikant-oneshell.png',import.meta.url));
  const check=validateOneShellLogoBytes(file);
  if(check.status!=='VERIFIED')return check;
  // A relative repository path is not a usable image URL in a ChatGPT message.
  // Carry only validated canonical PNG bytes in a self-contained local projection.
  return Object.freeze({...check,data_uri:'data:image/png;base64,'+file.toString('base64')});
 }catch{
  return Object.freeze({status:'UNVERIFIED',reason:'LOGO_BYTES_UNAVAILABLE'});
 }
}
function headerForLogo(){
 const local=localLogoStatus();
 return Object.freeze({
  title:ONESHELL_BRAND.title,logo_path:ONESHELL_BRAND.logo_path,
  logo_sha256:ONESHELL_BRAND.logo_sha256,logo_alt:ONESHELL_BRAND.logo_alt,
  image_background:ONESHELL_BRAND.background,
  logo_status:local.status,logo_reason:local.reason,
  logo_data_uri:local.status==='VERIFIED'?local.data_uri:null,
  native_delivery:'NOT_ATTESTED',placement:ONESHELL_BRAND.placement
 });
}

const md=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replace(/([\\*_{}\[\]()#+.!|~])/gu,'\\$1');
const fence=s=>{
 const mark=String.fromCharCode(96);
 const runs=[...s.matchAll(new RegExp(mark+'+','gu'))].map(x=>x[0].length);
 const f=mark.repeat(Math.max(3,0,...runs.map(n=>n+1)));
 return f+'text\n'+s+(s.endsWith('\n')?'':'\n')+f;
};
const DISPLAY_TITLE='OneShell v.1.0 — Ambiente: iKant-EDU';
const HOST_B_PREFIX='HOST ChatGPT (self-reported; no native attestation): ';
// Equality of payload is not equality of provenance. Both origins remain explicit.
const sameB=(host,machine)=>typeof machine==='string'&&host===HOST_B_PREFIX+machine;
function verticalMarkdown(slots,route,header,originalSoftwareB=null){
 const identity=header.logo_status==='VERIFIED'&&header.logo_data_uri
  ?'**'+DISPLAY_TITLE+'** (byte logo verificati; immagine non resa in Markdown)'
  :'**'+DISPLAY_TITLE+'** (logo non verificato; immagine non resa in Markdown)';
 const markdown=[
   identity,
   '**ESITO** · '+md(slots.ESITO),
   ...(slots.A===''?[]:[fence(slots.A)]),
   '---',
   '### Host/Local Agent',
   md(slots.B),
   ...(originalSoftwareB===null?[]:[sameB(slots.B,originalSoftwareB)?'**B software originale** · identico al testo Host sopra (provenienze distinte).':'**B software originale** · '+md(originalSoftwareB)]),
   '### PROVA · Evidenze',
   md(slots.PROVA),
   '---',
   '### EDGE · Primo limite',
   md(slots.EDGE),
   '### NEXT · Prossima azione',
   md(slots.NEXT)
 ].join('\n\n')+'\n';
 return markdown;
}
export const HOST_VISUAL_RENDER_PLAN=Object.freeze({
 schema:'ikant-edu-host-layout-plan/1',authority:0,
 presentation_owner_path:'project/ONESHELL_PRESENTATION.md',
 renderer:'REAL_HOST_LAYOUT_IF_AVAILABLE_ELSE_MARKDOWN',
 enclosure:'SINGLE_CONTIGUOUS_SIX_SLOT_FRAME',separate_slot_cards:false,
 stack_axis:'VERTICAL',columns:1,side_by_side:false,
 desktop:Object.freeze({columns:1,A:'FULL_WIDTH_DOMINANT',B:'FULL_WIDTH_BELOW_A'}),
 mobile:'SIX_VERTICAL_SECTIONS_FULL_WIDTH',
 order:Object.freeze(['ESITO','A','B','PROVA','EDGE','NEXT']),
 A:'VERIFIED_OWNER_ANSWER_EXACT_OR_EMPTY_NO_HOST_AUTHORSHIP',
 B:'HOST_OBSERVATIONS_ONLY_SOFTWARE_B_REMAINS_IN_CANONICAL_FRAME',
 original_software_B:'IMMUTABLE_MACHINE_RECEIPT_FIELD',
 PROVA:'FULL_NO_CLAIM_OF_EXTERNAL_SIGNATURE',
 EDGE:'FIRST_OPEN_AND_LEAF',NEXT:'ONE_SAFE_STEP',
 appearance:'NEUTRAL_ACCESSIBLE_NO_FAKE_LOGO_OR_STATUS_BADGE',
 composition:Object.freeze({version:'OS/2.0',logo_box_css_px:28,logo_fit:'CONTAIN',
  logo_policy:'VERIFIED_COMPACT_INLINE_PREFERRED_EXACT_PIXELS_NOT_GATE',
  receipt_detail:'IN_FLOW_NO_OVERLAY_OR_NESTED_SCROLL',
  action_budget:'AUTHORIZED_OPERATIONS_NOT_EPISTEMIC_ELEMENTS',
  max_rich_elements:1,h0_rich_elements:0,support_summary_rows_target:3,
  continuity:'RECOMPOSE_FROM_CURRENT_VERIFIED_INPUT_NO_INHERITED_WIDGET_STATE',
  overflow:'PRESERVE_MATERIAL_CONTENT_INLINE',host_rendering:'BLOCKED_EXTERNAL'}),
 native_ui_attested:false,host_delivery_attested:false,executable:false
});
export const VISUAL_CONTRACT=Object.freeze({
 schema:'ikant-edu-host-visual/1',authority:0,layout:'SINGLE_CONTIGUOUS_SIX_SLOT_VERTICAL',
 stack_axis:'VERTICAL',columns:1,side_by_side:false,
 focus:'A',a_weight:3,support_weight:1,mobile:'SIX_VERTICAL_SECTIONS_FULL_WIDTH',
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
      originalAnswer!==null||slots.A!==''||!/^(NOT_RUN|UNKNOWN)\b/.test(slots.ESITO)||!slots.B.includes('HOST')||
      !slots.PROVA.includes('NESSUNA RICEVUTA'))
     throw new TypeError('VISUAL_HOST_CANNOT_CLAIM_RUNTIME');
 }else if(frame.origin!==route||frame.native_chat_delivery!=='NOT_ATTESTED'||
          frame.receipt_class!=='LOCAL_SOFTWARE_SELF_RECEIPT'||
          !slots.ESITO.startsWith('PASS_SCOPED')||
          typeof originalAnswer!=='string'||slots.A!==originalAnswer)
    throw new TypeError('VISUAL_RUNTIME_SOURCE_MISMATCH');
 const header=headerForLogo();
 const markdown=verticalMarkdown(slots,route,header);
 const projected=Object.freeze({...VISUAL_CONTRACT,route,machine_order:[...ONE_SHELL_KEYS],
   slots:Object.freeze(slots),header,
   slot_sha256:Object.freeze(Object.fromEntries(ONE_SHELL_KEYS.map(k=>[k,sha(slots[k])]))),
   original_a_sha256:sha(slots.A),host_render_plan:HOST_VISUAL_RENDER_PLAN,
   markdown_fallback_utf8:markdown,
   markdown_sha256:sha(markdown)});
 VALID_VIEWS.add(projected);
 return projected;
}
/** Host display is explicitly self-reported and cannot rewrite software ownership.
 * Software frame B remains immutable; no native UI claim or extra cognitive owner.
 */
export function projectHostObservedVisual({projection,hostObservation}={}){
 if(!VALID_VIEWS.has(projection)||!projection.slots||typeof hostObservation!=='string'||
    !hostObservation.trim()||hostObservation.length>4096)
    throw new TypeError('HOST_OBSERVATION_OR_PROJECTION_INVALID');
 const display={...projection.slots,
   B:HOST_B_PREFIX+hostObservation};
 const text=renderOneShell(display);
 if(parseOneShell(text).A!==projection.slots.A)
    throw new TypeError('HOST_CANNOT_REWRITE_OWNER_A');
 const markdown=verticalMarkdown(display,projection.route,projection.header,projection.slots.B);
 const observed=Object.freeze({
   schema:'ikant-edu-host-observed-visual/1',
   route:projection.route,source_projection:projection,
   machine_slots:projection.slots,header:projection.header,
   display_slots:Object.freeze(display),
   original_software_b_sha256:sha(projection.slots.B),
   original_a_sha256:projection.original_a_sha256,
   display_b_provenance:'HOST_SELF_REPORTED_NOT_INDEPENDENTLY_ATTESTED',
   host_render_plan:HOST_VISUAL_RENDER_PLAN,
   markdown_fallback_utf8:markdown,markdown_sha256:sha(markdown),
   native_ui_attested:false,host_delivery_attested:false,executable:false
 });
 VALID_VIEWS.add(observed);
 return observed;
}
// Compress only exact named digest assignments, not arbitrary prose or adverse facts.
// The unmodified original remains in one accessible disclosure. Never truncate.
function compactProof(value){
 if(value.includes('[digest '))return value; // ambiguous pre-existing marker: lossless inline fallback
 let n=0;
 const summary=value.replace(/(^|[;\s])([a-z][a-z0-9_]*_sha256=[a-f0-9]{64}|source_head_local=[a-f0-9]{40})(?=$|[;\s.])/gu,
  (_,prefix,field)=>prefix+field.slice(0,field.indexOf('=')+1)+'[digest '+(++n)+']');
 return summary.length<value.length?summary:value;
}
/** An optional, self-contained, accessible reader of an already-verified projection.
 * This is presentation only: never an execution oracle, Host authority, or new slot.
 * Full B is visible; compacted PROVA retains one keyboard-accessible disclosure.
 */
export function renderOneShellReaderHtml({projection,locale='it',ownerEvidence=null}={}){
 if(!VALID_VIEWS.has(projection)||!['it','en'].includes(locale))
   throw new TypeError('READER_VERIFIED_PROJECTION_REQUIRED');
 // A validated visual frame is NOT evidence that a core turn was executed.
 // Only an explicitly supplied original state/result can revalidate the local
 // self-receipt, and even that is not independent origin or ChatGPT delivery.
 let receiptRevalidated=false,verifiedReceipt=null;
 if(ownerEvidence!==null){
   try{
     const sourceSlots=projection.machine_slots??projection.slots;
     const receipt=ownerEvidence?.result?.receipt;
     // Identical answer text can occur on different turns. Bind request/state as well.
     const fields=[...sourceSlots.PROVA.matchAll(/(?:^|[;\s])([a-z][a-z0-9_]*_sha256)=([a-f0-9]{64})(?=$|[;\s.])/gu)];
     receiptRevalidated=sourceSlots.A===ownerEvidence?.result?.answer&&
       verifyLocalTurnReceipt(ownerEvidence)===true&&
       ['request_sha256','answer_sha256','state_sha256'].every(k=>{const matches=fields.filter(x=>x[1]===k);return matches.length===1&&matches[0][2]===receipt[k];});
     if(receiptRevalidated)verifiedReceipt=receipt;
   }catch{receiptRevalidated=false;}
   if(!receiptRevalidated)throw new TypeError('READER_OWNER_RECEIPT_INVALID');
 }
 const slots=projection.display_slots??projection.slots;
 const esc=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;')
   .replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&#39;');
 const labels=locale==='it'?{
  status:'ESITO · Stato',answer:'Risposta iKant',origin:'Host/Local Agent',
  proof:'PROVA · Evidenze',edge:'EDGE · Limite',next:'NEXT · Prossimo passo',
  originOpen:'B software originale',proofOpen:'Consulta le prove complete',logoMissing:'Logo non verificato o non disponibile in questa vista.',
  note:slots.A?(receiptRevalidated?
    'Ricevuta software locale rivalidata sui dati forniti; non è firmata e non prova esecuzione ChatGPT o verità.':
    'Cornice coerente; ricevuta del core non rivalidata da questa vista. Esecuzione e verità non attestate.'):
    'Nessuna risposta del software verificata in questa sessione.',
  title:'iKant · lettura essenziale'
 }:{
  status:'ESITO · Status',answer:'iKant answer',origin:'Host/Local Agent',
  proof:'PROVA · Evidence',edge:'EDGE · Limitation',next:'NEXT · Next step',
  originOpen:'Original software B',proofOpen:'Read complete evidence',logoMissing:'Logo unavailable or unverified in this view.',
  note:slots.A?(receiptRevalidated?
    'Local self-receipt revalidated against supplied turn data; not signed, not proof of ChatGPT execution or truth.':
    'Frame is consistent; this reader has not revalidated the original core receipt. Execution and truth are not attested.'):
    'No verified software answer is available in this session.',
  title:'iKant · focused reading'
 };
 const logoSize=HOST_VISUAL_RENDER_PLAN.composition.logo_box_css_px;
 const logo=projection.header.logo_status==='VERIFIED'&&
   projection.header.logo_data_uri?.startsWith('data:image/png;base64,')
  ?`<img width="${logoSize}" height="${logoSize}" alt="${esc(projection.header.logo_alt)}" src="${projection.header.logo_data_uri}">`:'';
 const section=(id,title,content,cls='')=>
   `<section class="slot ${cls}" aria-labelledby="${id}"><h2 id="${id}"${id==='answer'?' class="sr-only"':''}>${title}</h2>${content}</section>`;
 const machineB=projection.machine_slots?.B;
 // The canonical full Node proof starts with this exact, revalidated four-hash group.
 // Group only this literal run; arbitrary prose and unknown digest fields keep the ordinal fallback.
 const digestKeys=['request_sha256','answer_sha256','state_sha256','constitution_sha256'];
 const group=verifiedReceipt?digestKeys.map(k=>k+'='+verifiedReceipt[k]).join('; '):null;
 const prefix='Ricevuta software locale: ';
 const compactGroup=group&&!slots.PROVA.includes('[digest ')&&slots.PROVA.startsWith(prefix+group+'; ')?
   prefix+(locale==='it'?'4 impronte (richiesta, risposta, stato, costituzione)':'4 digests (request, answer, state, constitution)')+slots.PROVA.slice(prefix.length+group.length):slots.PROVA;
 const proofSummary=compactProof(compactGroup);
 // Use actual revalidated structured receipt, never parse an arbitrary Host dump.
 const receiptRows=verifiedReceipt?`<table class="receipt"><caption>${locale==='it'?'Ricevuta originale (valori JSON)':'Original receipt (JSON values)'}</caption><tbody>${Object.entries(verifiedReceipt).map(([k,v])=>`<tr><th scope="row">${esc(k)}</th><td>${esc(JSON.stringify(v))}</td></tr>`).join('')}</tbody></table>`:'';
 const proofDetail=proofSummary===slots.PROVA&&!receiptRows?'':
   `<details><summary>${labels.proofOpen}</summary>${receiptRows}<p class="raw">${esc(slots.PROVA)}</p></details>`;
 const body=[
  section('status',labels.status,`<p class="status">${esc(slots.ESITO)}</p><p class="hint">${labels.note}</p>`),
  section('answer',labels.answer,slots.A?`<p class="answer">${esc(slots.A)}</p>`:'','primary'),
  section('origin',labels.origin,`<p class="raw">${esc(slots.B)}</p>`+
    (machineB!==undefined?`<p class="raw"><strong>${labels.originOpen}</strong>: ${sameB(slots.B,machineB)?(locale==='it'?'identico al testo Host sopra; provenienze distinte.':'identical to Host text above; distinct provenance.'):esc(machineB)}</p>`:''),'technical'),
  section('proof',labels.proof,`<p class="raw">${esc(proofSummary)}</p>`+proofDetail,'technical'),
  section('edge',labels.edge,`<p class="raw">${esc(slots.EDGE)}</p>`),
  section('next',labels.next,`<p class="raw">${esc(slots.NEXT)}</p>`,'next')
 ].join('\n');
 return `<!doctype html>\n<html lang="${locale}"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src data:; style-src 'unsafe-inline'; base-uri 'none'; form-action 'none'">
<title>${labels.title}</title><style>
:root{color-scheme:light dark;font-family:system-ui,-apple-system,sans-serif;line-height:1.5;color:CanvasText;background:Canvas}
*{box-sizing:border-box}body{margin:0}main{max-width:760px;margin:0 auto;padding:12px 12px 24px}
header{display:flex;align-items:center;gap:8px;padding:8px 12px;flex-wrap:wrap}header strong{font-size:1.125rem;min-width:0;overflow-wrap:anywhere}
header img{width:${logoSize}px;height:${logoSize}px;object-fit:contain;flex:0 0 ${logoSize}px;background:#fff;border-radius:4px}
.frame{border:1px solid color-mix(in srgb,CanvasText 55%,Canvas);border-radius:8px}
.slot{padding:8px 12px;border-top:1px solid color-mix(in srgb,CanvasText 16%,Canvas)}.slot:first-child{border-top:0}
h2{font-size:.75rem;letter-spacing:.015em;margin:0 0 4px;color:CanvasText}
.sr-only{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap}p{margin:0}.status{font-weight:650;overflow-wrap:anywhere}.hint{font-size:.8125rem;margin-top:4px}
.answer{font-size:1.125rem;line-height:1.5;white-space:pre-wrap;overflow-wrap:anywhere}
.raw{font-size:.8125rem;white-space:pre-wrap;overflow-wrap:anywhere}.raw+.raw{margin-top:4px}
details summary{cursor:pointer;font-size:.8125rem;font-weight:600;padding:4px 0}
details .raw{margin-top:4px;border-left:2px solid color-mix(in srgb,CanvasText 20%,Canvas);padding-left:8px}
.receipt{width:100%;table-layout:fixed;border-collapse:collapse;font-size:.75rem;margin-top:8px;text-align:left}.receipt caption{text-align:left;font-weight:600}.receipt th,.receipt td{vertical-align:top;overflow-wrap:anywhere;white-space:pre-wrap;padding:3px 4px;border-bottom:1px solid color-mix(in srgb,CanvasText 16%,Canvas)}.receipt th{width:42%;font-weight:500}.receipt td{font-family:ui-monospace,monospace}
:focus-visible{outline:2px solid currentColor;outline-offset:3px}@media(max-width:360px){main{padding:8px}.slot{padding:8px}}
@media print{body{background:white;color:black}.frame{border:1px solid #999}}
</style></head><body><main><div class="frame" role="group" aria-label="OneShell"><header>${logo}<strong>${esc(DISPLAY_TITLE)}</strong>${logo?'':`<span class="hint">${esc(labels.logoMissing)}</span>`}</header>
${body}</div></main></body></html>\n`;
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
