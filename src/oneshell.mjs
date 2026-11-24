/**
 * iKant-EDU OneShell: presentation-only, not a ChatGPT renderer or a new
 * cognitive owner. Semantic port from iKant_EDU six-slot OneShell and CORA's
 * scoped evidence pattern. Never interpret a text shell as a tool receipt.
 */
import { verifyLocalTurnReceipt } from './core.mjs';

export const ONE_SHELL_KEYS = Object.freeze(['ESITO','A','B','PROVA','EDGE','NEXT']);
const STATUS = new Set(['PASS_SCOPED','NOT_RUN','UNKNOWN','BLOCKED_EXTERNAL','REFUTED']);
const SECTION = /^(ESITO|A|B|PROVA|EDGE|NEXT) \| /;
// Rendered control characters and bidi overrides can visually counterfeit a slot.
const UNSAFE_PRESENTATION = /[\u0000-\u0008\u000b-\u001f\u007f\u2028-\u202e\u2066-\u2069]/u;

export function renderOneShell(slots) {
  if (!slots || typeof slots !== 'object' || Array.isArray(slots) ||
      Object.keys(slots).length !== ONE_SHELL_KEYS.length ||
      ONE_SHELL_KEYS.some(k => !Object.hasOwn(slots,k) ||
        typeof slots[k] !== 'string' || (k !== 'A' && !slots[k].trim()) || (k === 'A' && slots[k] !== '' && !slots[k].trim()) || UNSAFE_PRESENTATION.test(slots[k])))
    throw new TypeError('ONESHELL_SLOTS_INVALID');
  if (!STATUS.has(slots.ESITO.split(/\s|:/)[0]) || slots.ESITO.includes('\n'))
    throw new TypeError('ONESHELL_STATUS_INVALID');
  // The transport/status boundary is fail-closed: non-success may never carry a voice.
  if (slots.ESITO.startsWith('PASS_SCOPED') ? !slots.A.trim() : slots.A !== '')
    throw new TypeError('ONESHELL_A_OWNER_ONLY');
  if (slots.NEXT.includes('\n')) throw new TypeError('ONESHELL_NEXT_NOT_SINGLE_ACTION');
  // Indentation prevents an adversarial answer from creating a fake section.
  return ONE_SHELL_KEYS.map(k => k+' | '+slots[k].replaceAll('\n','\n  ')).join('\n');
}

export function parseOneShell(text) {
  if (typeof text !== 'string' || !text || UNSAFE_PRESENTATION.test(text))throw new TypeError('ONESHELL_TEXT_INVALID');
  const lines=text.split('\n'),slots={}; let key=null;
  for(const line of lines){
    const m=SECTION.exec(line);
    if(m){
      const expected=ONE_SHELL_KEYS[Object.keys(slots).length];
      if(m[1]!==expected)throw new TypeError('ONESHELL_SECTION_ORDER');
      key=m[1];slots[key]=line.slice(m[0].length);
    }else{
      if(!key||!line.startsWith('  '))throw new TypeError('ONESHELL_SECTION_BOUNDARY');
      slots[key]+='\n'+line.slice(2);
    }
  }
  if(Object.keys(slots).length!==ONE_SHELL_KEYS.length || renderOneShell(slots)!==text)
    throw new TypeError('ONESHELL_TEXT_NOT_REVERSIBLE');
  return slots;
}

export function runtimeOneShell({result,persistence,state,text,media=null,principal,session}={}) {
  // A caller-supplied true flag is never evidence: recompute the exact core oracle.
  if(!state || typeof text!=='string' || typeof principal!=='string' ||
    typeof session!=='string' || result?.schema!=='ikant-edu-turn/1' ||
    result.identity!=='iKant' || typeof result.answer!=='string' || !result.answer.trim() ||
    result.receipt?.evidence_class!=='LOCAL_SOFTWARE_SELF_RECEIPT')
    throw new TypeError('ONESHELL_RUNTIME_PROOF_REQUIRED');
  if(!verifyLocalTurnReceipt({state,result,text,media,principal,session}))
    throw new TypeError('ONESHELL_RUNTIME_PROOF_REQUIRED');
  const r=result.receipt;
  const slots={
    ESITO:'PASS_SCOPED | RUNTIME_LOCALE_VERIFICATO; HOST_UI_NOT_ATTESTED',
    A:result.answer,
    B:'SERVER iKant-EDU: tool ikant_turn eseguito; questa sezione e una proiezione software, non una voce nativa ChatGPT.',
    PROVA:`Receipt locale: turn=${r.turn}; request_sha256=${r.request_sha256}; answer_sha256=${r.answer_sha256}; state_sha256=${r.state_sha256}; provider_invoked=${r.provider_invoked}; persistence=${persistence?.status??'NOT_ATTESTED'}. Hash non firmati.`,
    EDGE:'Consegna UI ChatGPT e identita nativa NON ATTESTATE; fonti esterne e valore umano NON VERIFICATI.',
    NEXT:'Verificare la prossima affermazione che richiede evidenza indipendente.'
  };
  const rendered=renderOneShell(slots);
  if(JSON.stringify(parseOneShell(rendered))!==JSON.stringify(slots))throw new TypeError('ONESHELL_INTERNAL_READBACK_FAILED');
  return Object.freeze({schema:'ikant-edu-oneshell/1',origin:'LOCAL_MCP_SOFTWARE',native_chat_delivery:'NOT_ATTESTED',receipt_class:r.evidence_class,slots:Object.freeze(slots),text:rendered});
}

// A host-only example template: this code cannot read the actual ChatGPT tool
// invocation log. The Project prompt must label the host's own observations.
export const HOST_ONLY_EXAMPLE = Object.freeze({
  ESITO:'NOT_RUN | HOST_ONLY; MCP_NOT_INVOKED',
  A:'',
  B:'HOST: nessun risultato ikant_turn osservato in questa risposta.',
  PROVA:'Nessuna ricevuta runtime; nessuna esecuzione MCP attestata.',
  EDGE:'Connessione e invocazione MCP iKant non verificate.',
  NEXT:'Invocare il runner session-chat autorizzato e verificare la ricevuta locale.'
});
