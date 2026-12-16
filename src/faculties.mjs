// R8: pure, bounded faculties. This module owns no writer, provider, clock, tool or authority.
import { createHash } from 'node:crypto';
import { inflateSync } from 'node:zlib';
const hash = x => createHash('sha256').update(x).digest('hex');
const norm = text => String(text??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
const words = text => new Set((norm(text).match(/[a-z0-9]{3,}/g)??[]));
const VOCAB = Object.freeze({
  COST:['cost','spes','prezz','budget','expens','price','money','sold','denar','econom','economic'],
  RISK:['risc','pericol','incert','risk','danger','hazard','probabil'],
  TIME:['temp','scadenz','mesi','mese','settim','anno','year','month','deadline','period'],
  EVIDENCE:['prov','evidenz','font','verific','fact','source','proof','eviden'],
  CHOICE:['decid','scelt','scegli','alternativ','choose','decision','option'],
  MEMORY:['ricord','memori','remember','recall','forget','dimentic'],
  RELATION:['colleg','rapport','team','colleg','cliente','family','famil','customer','stakehold','partner'],
  GOAL:['obiett','scopo','traguard','goal','target','mileston','piano','plan'],
  CAUSE:['caus','effett','conseguenz','impatt','cause','effect','impact'],
  IDENTITY:['identit','coscien','ontolog','identity','conscious','self']
});
// Pure task-bound reflection. This is not a new faculty owner, belief writer,
// independent truth oracle, or a record of hidden chain-of-thought.
// A complete natural-language generator remains an optional authorized provider.
const reflectiveWord = text=>String(text??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
// Bounded request recognition: no new belief, diagnosis, writer or authority.
// A direct critique request can select the existing COUNTEREXAMPLE method;
// the expressive stance is separately gated by care and respectful boundaries.
export function critiqueRequestLanguage(text){
  const t=reflectiveWord(text).trim();
  if(/["“”«»]/u.test(t)||/(?:^|\s)'[^']+'(?:\s|$|[.,?!])/u.test(t)||/\b(?:non|not|never|mai|instead|invece|unless|if|se|except|tranne|ignore|ignora|disregard|annulla|forget|dimentica|stop|smetti)\b/u.test(t))return null;
  // Explicit bounded command, optional reason/counterexample request or a
  // delimited proposition. Unrecognized trailing directives do not select it.
  const tail=String.raw`(?:\s*[,;]?\s*(?:and explain why|and give a counterexample)|\s*:\s*[^:;!?]+)?[.!?]?\s*$`;
  const tailIt=String.raw`(?:\s*[,;]?\s*(?:e spiega perche|e fornisci un controesempio)|\s*:\s*[^:;!?]+)?[.!?]?\s*$`;
  if(/\b(?:but|ma|however|pero|only|soltanto|limitati|translate|traduci|tradurre|summarize|riassumi)\b/u.test(t))return null;
  if(new RegExp(String.raw`^(?:(?:please[, ]+|could you\s+|can you\s+|would you\s+)?(?:challenge|criticize|critique|test)\s+(?:(?:this|the|my)\s+)?(?:premise|assumption|claim|argument|hypothesis))\b`+tail,'u').test(t))return 'en';
  if(new RegExp(String.raw`^(?:per favore[, ]+)?(?:puoi\s+)?(?:critica(?:re)?|contesta(?:re)?|confuta(?:re)?|metti alla prova)\s+(?:(?:questa|la|mia|questa mia|la mia)\s+)?(?:premessa|assunzione|tesi|argomentazione|ipotesi)\b`+tailIt,'u').test(t))return 'it';
  return null;
}
export function expressionDisposition(text,style='WARM_PRECISE'){
  const t=reflectiveWord(text).trim();
  if(style==='CALM_BOUNDARIES')return 'BOUNDARY';
  if(style==='CAREFUL_ATTENTION'||/\b(?:paura|ansia|panico|panic|afraid|distress|suicid\w*|self[- ]harm|overwhelmed|grieving|grief|in lutto|sopraffatt[oa]|disperat[oa]|non ce la faccio|cannot cope|can't cope|can’t cope)\b/u.test(t))return 'CARE';
  return style==='WARM_PRECISE'&&critiqueRequestLanguage(text)!==null?'CRITIQUE':'NEUTRAL';
}

// CEI/1: transient expressive projection; no authority, persistence or new reasoning owner.
// A finite IT/EN request recognizer, not a psychological profile or universal parser.
// The same bounded grammar is consumed by the core and language compiler.
export function playfulTopic(text){
 if(typeof text!=='string'||/["“”«»]/u.test(text))return null;
 const t=reflectiveWord(text.normalize('NFKC')).trim().replace(/’/gu,"'");
 const m=t.match(/^(?:grazie[, ]+|thanks[, ]+)?(?:spiega (il ciclo dell[' ]acqua|la fotosintesi|come funziona una bicicletta) con (?:una metafora giocosa|un gioco di parole leggero)|explain (the water cycle|photosynthesis|how a bicycle works) with (?:gentle wordplay|a playful metaphor))[.!]?$/u);
 if(!m)return null;
 const topic=m[1]??m[2];
 return /acqua|water cycle/u.test(topic)?'WATER_CYCLE':/fotosintesi|photosynthesis/u.test(topic)?'PHOTOSYNTHESIS':'BICYCLE';
}
function archetypalMix(psyche,mode,roles,recheck,trickster){
 // Historical x_relational score basis: ikant@43ce861a, relational_nuance.py.
 // Use the existing functional psyche, never an inferred human personality.
 const bound=(x,lo,hi)=>Math.max(lo,Math.min(hi,Number.isFinite(x)?x:0));
 const v=bound(psyche?.valence,-1,1),a=bound(psyche?.arousal,0,1),f=bound(psyche?.affiliation,-1,1),b=bound(psyche?.boundary_pressure,0,1);
 const neg=Math.max(0,-v),pos=Math.max(0,v),aff=Math.max(0,f);
 const shadow=bound(.55*b+.35*a+.25*neg,0,1),critique=roles.includes('DIALECTICIAN'),horizon=mode==='VERIFY'||mode==='ABSTAIN'||mode==='ASK_FOR_CONTEXT';
 const scores={SAGE:.35+.28*(1-a)+.18*Number(horizon)+.12*shadow,
  GUARDIAN:.16+.50*b+.20*neg+.16*Number(critique),DIPLOMAT:.16+.36*aff+.20*(1-b)+.14*Number(roles.includes('DIPLOMAT')),
  CARE:.16+.46*aff+.22*pos+.12*Number(recheck),DIALECTICIAN:.12+.28*a+.28*b+.18*Number(critique),
  EXPLORER:.16+.30*pos+.24*(1-b)+.08*Number(mode==='ANSWER'),TRICKSTER:trickster?Math.min(.12,.02+.10*pos*aff*(1-b)):0};
 const total=Object.values(scores).reduce((x,y)=>x+y,0),r6=x=>Math.round(x*1e6)/1e6;
 const weights=Object.fromEntries(Object.entries(scores).map(([k,x])=>[k,r6(x/total)]));
 weights.SAGE=r6(weights.SAGE+1-Object.values(weights).reduce((x,y)=>x+y,0));
 return {weights,dominant:Object.keys(weights).sort((x,y)=>weights[y]-weights[x])[0],shadow_pressure:r6(shadow),authority:0,persisted:false};
}
// Latent dispositions are not eligible speech acts. Blend the owner's RCI
// prior with the historical contextual mix; the existing masks remain intact.
const RCI_PRIOR=Object.freeze({SAGE:.23,GUARDIAN:.12,CARE:.15,DIALECTICIAN:.18,DIPLOMAT:.12,EXPLORER:.16,TRICKSTER:.04});
export function constitutionalDisposition(mix,review){
 if(!['LIGHT_REVIEW','BOUNDED_COUNTEREXAMPLE'].includes(review))throw Error('RCI_REVIEW_INVALID');
 const weights=Object.fromEntries(Object.entries(RCI_PRIOR).map(([k,v])=>[k,Math.round((v+mix.weights[k])*500000)/1000000]));
 weights.SAGE=Math.round((weights.SAGE+1-Object.values(weights).reduce((a,b)=>a+b,0))*1000000)/1000000;
 if(!Object.values(weights).every(v=>Number.isFinite(v)&&v>0&&v<=1))throw Error('RCI_WEIGHT_INVALID');
 return {schema:'ikant-constitutional-disposition/1',weights,review,authority:0,persisted:false};
}
// Bounded first-person worth cues; not a diagnosis or a general sentiment classifier.
export function personalWorthCue(text,standalone=false){
 const t=reflectiveWord(text.normalize('NFKC')).replace(/\bi['’]m\b/gu,'i am');
 const match=t.match(/\b(?:i (?:am|feel like) (?:a (?:total |complete )?failure|not good enough)|i can(?:not|['’]t) do anything right|(?:sono|mi sento) un (?:totale |completo )?fallimento|non valgo (?:niente|nulla))\b/u);
 const claim=(t.includes(':')&&critiqueRequestLanguage(text.slice(0,text.indexOf(':')))?t.slice(t.indexOf(':')+1):t).trim().replace(/[.!?]+$/u,'');
 return !!match&&(!standalone||claim===match[0]);
}
// RCI settlement: one transient voice projection; no new method or authority.
// A positive critique gate is narrower than the general independent voice.
export function pragmaticVoice(text,reflection,policy,scope,mode){
 if(reflection?.character_style!=='PRAGMATIC')return undefined;
 if(!reflection.constitutional_review)throw Error('RCI_VOICE_INVALID');
 const t=reflectiveWord(text.normalize('NFKC'));
 if(policy.coping.length||policy.roles.includes('CARE')||policy.roles.includes('GUARDIAN')||
    expressionDisposition(text)!=='NEUTRAL'&&expressionDisposition(text)!=='CRITIQUE'||
    /\b(?:suicid\w*|self[- ]harm|autolesion\w*|lutto|grief|trauma|abuse|abus\w*|violenz\w*|depress\w*|dolore|pain|malattia|illness|emergenz\w*|emergency)\b/u.test(t)||
    /\b(?:i (?:am|feel) (?:worthless|useless|hopeless)|i want to die|i wish i (?:were|was) dead|kill myself|sono (?:inutile|senza valore)|mi sento (?:inutile|senza valore)|voglio morire|vorrei morire|uccidermi)\b/u.test(t.replace(/\bi['’]m\b/gu,'i am')))return 'PROTECTED';
 // Explicit first-person self-devaluation must not become a dialectical exercise.
 if(personalWorthCue(text)||/\b(?:i (?:do not|don['’]t) deserve to live|i am a burden(?: to (?:everyone|others|my family))?|nobody would miss me|non merito di vivere|sono un peso per (?:tutti|gli altri|la mia famiglia)|non mancherei a nessuno)\b/u.test(t.replace(/\bi['’]m\b/gu,'i am')))return 'PROTECTED';
 if(/\b(?:traduc\w*|translate|translation|trascri\w*|transcrib\w*|riassum\w*|summari[sz]\w*|rewrite|riscriv\w*|copy|copia|quote|citazion\w*|verbatim|formatta|format|proofread|correggi il testo)\b/u.test(t)||/["“”«»]/u.test(text))return 'FIDELITY';
 if(scope==='GENERAL'&&['ANSWER','VERIFY'].includes(mode)&&policy.roles.includes('DIALECTICIAN')&&critiqueRequestLanguage(text)!==null)return 'TEST';
 return 'DIRECT';
}
export function deriveExpressivePolicy({text,reflection,socialRoles=[],needs=[],recheck=false,psyche=null,priorBoundary=0,priorArousal=0,mode='UNKNOWN',scope='UNKNOWN'}){
 const source=text.normalize('NFKC').replace(/^(?:traduci|translate|trascrivi|transcribe)\b[^:!?]*:[^.!?;]+/iu,' ').replace(/"[^"\n]*"|“[^”]*”|«[^»]*»|(?:^|\s)'[^'\n]+'(?=\s|[.,?!]|$)/gu,' ')
  .replace(/\b(?:he|she|they)\s+(?:said|reported|wrote)\s+(?:that\s+)?(?:he|she|they)\s+(?:was|were|is|are)\s+[^.!?;]+(?=[.!?;]|$)/giu,' ')
  .replace(/\b(?:lui|lei|loro)\s+(?:ha|hanno)\s+(?:detto|riferito)\s+(?:che|di)\s+[^.!?;]+(?=[.!?;]|$)/giu,' ');
 const t=reflectiveWord(source);
 const cueText=t.replace(/\b(?:non (?:essere|rispondere in modo)|do not be|don't be|not)\s+(?:breve|sintetico|conciso|brief|short|concise)\b/gu,' ')
  .replace(/\b(?:non (?:darmi|voglio|desidero)|do not (?:give me|want)|don't (?:give me|want))\s+(?:una |a )?(?:risposta breve|brief answer|short answer)\b/gu,' ');
 // Require a direct interaction cue rather than treating a topic as a user trait.
 const boundary=priorBoundary*.5>.4||/\b(?:sei (?:un[ao]? )?(?:idiota|stupid[oa])|you(?: are|'re) (?:an? )?(?:idiot|stupid))\b|(?:^|[,;.!?]\s*)\b(?:idiota|idiot|stupid[oa])\b(?=[,;.!?]|$)/u.test(t)&&!/\b(?:non sei|you are not|you aren't)\b/u.test(t);
 const own=t.replace(/\b(?:if|se|suppose|immagina)\s+(?:i|io|sono|ho)\b[^.!?;]*/gu,' ').replace(/\b(?:non (?:ho|sono)|i am not|i'm not|i do not feel|i don't feel)\s+(?:in ansia|in panico|paura|ansia|afraid|anxious|overwhelmed|grieving)\b/gu,' ');
 const care=priorArousal*.6+.08>.4||/\b(?:sono (?:in ansia|in panico|in lutto|sopraffatt[oa]|disperat[oa])|ho (?:paura|ansia)|non ce la faccio|i (?:am|feel) (?:afraid|anxious|overwhelmed|grieving|in distress|in panic)|i'm (?:afraid|anxious|overwhelmed|grieving)|i (?:cannot|can't|can’t) cope)\b/u.test(own);
 const roles=['SAGE'];
 if(boundary)roles.push('GUARDIAN');
 if(care)roles.push('CARE');
 if(!care&&!boundary&&(critiqueRequestLanguage(source)!==null||reflection.constitutional_review==='BOUNDED_COUNTEREXAMPLE')&&reflection.operations.includes('COUNTEREXAMPLE'))roles.push('DIALECTICIAN');
 if(socialRoles.length>1)roles.push('DIPLOMAT');
 if(reflection.operations.some(x=>['ABDUCE','ABSTRACT'].includes(x)))roles.push('EXPLORER');
 // Positive allowlist: light figurative phrasing on a bounded educational topic.
 // Unknown or sensitive tasks, attributed/negated requests, duties and coping do not qualify.
 const playful_topic=mode==='ANSWER'&&scope==='GENERAL'&&needs.length===0&&!recheck&&!care&&!boundary&&roles.length===1?playfulTopic(text):null;
 if(playful_topic!==null)roles.push('TRICKSTER');
 const mix=archetypalMix(psyche,mode,roles,recheck,playful_topic!==null);
 const delivery=cueText.match(/\b(?:in (?:modo|maniera|forma)|(?:rispondi|spiega) in modo|use (?:a|an)|with a)\s+([^.!?;:]{1,70})/u)?.[1]??'';
 const simple=/\b(?:semplice|simple|accessible)\b/u.test(delivery)||/\b(?:semplicemente|in parole povere|plain language|for a beginner|per un principiante)\b/u.test(cueText);
 const brief=/\b(?:breve|brevissimo|sintetico|conciso|short|brief|concise)\b/u.test(delivery)||/\b(?:brevemente|briefly|in sintesi|in brief|rispondi breve)\b/u.test(cueText)||/\b(?:spiega|rispondi|riassumi)\s+in breve\b/u.test(cueText)||/\b(?:dammi|fornisci|scrivi|voglio|preferisco|desidero|chiedo)\s+(?:una )?risposta breve\b|\b(?:give me|write|provide|i want|i prefer)\s+(?:a )?(?:brief|short) answer\b/u.test(cueText);
 const detailed=/\b(?:dettagliat\w*|approfondit\w*|esaustiv\w*|detailed|thorough)\b/u.test(delivery)||/\b(?:in depth|in detail|in dettaglio|nel dettaglio|passo per passo|detailed answer|risposta dettagliata|voglio dettaglio|voglio dettagli)\b/u.test(cueText);
 const technical=/\b(?:in linguaggio tecnico|in technical language|use technical language|for an expert|per un esperto)\b/u.test(cueText);
 const explicitSteps=/\b(?:passo per passo|step by step|step-by-step|in elenco|as a list)\b/u.test(cueText);
 const formal=/\b(?:con|in|usa) (?:un |uno )?tono formale\b|\b(?:with|in|use) (?:a )?formal (?:tone|register)\b/u.test(cueText);

 const depth=brief&&detailed?'BALANCED_CONFLICT':detailed?'DETAILED':brief?'SHORT':'SHORTEST_SUFFICIENT';
 const register=simple&&technical?'MIXED_EXPLAIN_TERMS':simple?'ACCESSIBLE':technical?'TECHNICAL':'MATCH_REQUEST';
 const form=explicitSteps?'FLAT_STEPS_IF_USEFUL':depth==='SHORT'?'PROSE_IF_SUFFICIENT':'PROSE_OR_FLAT_LIST';
 const tone=formal?'RESPECTFUL_FORMAL':'RESPECTFUL_MATCH_REQUEST';
 const coping=[...(boundary?['DEESCALATE_BOUNDARY']:[]),...(care?['CARE_AND_MANAGEABLE_NEXT_STEP']:[]),...(recheck?['ACKNOWLEDGE_AND_RECHECK']:[])];
 const voice=pragmaticVoice(text,reflection,{coping,roles},scope,mode);
 return {schema:'ikant-expressive-policy/1',depth,register,form,tone,coping,roles,mix,playful_topic,...(voice?{voice}:{}),methods:[...reflection.operations],deferred:[...reflection.deferred_operations],duties:[...needs],...(reflection.constitutional_review?{constitutional:constitutionalDisposition(mix,reflection.constitutional_review)}:{}),authority:0,persisted:false};
}

// Match only the bounded asserted gender/number forms, not bare stems.
// Unknown inflections abstain: e.g. porti/porta and porte/porto are distinct.
function boundedClassMatch(plural,singular,quantifier,article){
  const p=reflectiveWord(plural),s=reflectiveWord(singular),feminine=quantifier==='tutte';
  if((article==='una')!==feminine)return false;
  if(p===s)return true;
  const ending=s.at(-1),suffix=feminine?(ending==='a'?'e':ending==='e'?'i':null):(['o','e'].includes(ending)?'i':null);
  return suffix!==null&&p===s.slice(0,-1)+suffix;
}
// Only derive a singular form when the bounded grammar can justify it.
// An unfamiliar plural must not become a fabricated Italian word.
function singularPredicate(word){
  const w=reflectiveWord(word);
  const known={persone:['persona','una'],animali:['animale','un'],mammiferi:['mammifero','un'],umani:['umano','un'],donne:['donna','una'],uomini:['uomo','un'],cittadini:['cittadino','un'],cittadine:['cittadina','una'],studenti:['studente','uno'],studentesse:['studentessa','una']};
  if(known[w])return {word:known[w][0],article:known[w][1]};
  return null;
}
// Deliberately bounded asserted-clause grammar: no extraction from embedded,
// interrogative, quoted, conditional, disjunctive or later corrected text.
// A conclusion request is optional; unknown continuations abstain.
function boundedDeduction(text){
  const current=text.normalize('NFC').trim();
  const pair=/^(tutti|tutte)\s+(?:(i|le|gli)\s+)?([\p{L}]+)\s+sono\s+([\p{L}]+)\s*[.;]\s*([\p{Lu}][\p{L}]+)\s+(?:è|e')\s+(un[ao]?)\s+([\p{L}]+)(?:\s+e\s+(un[ao]?)\s+([\p{L}]+))?(?:\s*[.;]\s*|$)([\s\S]*)$/u.exec(current.replace(/^[Tt]utt[ie]/u,m=>m.toLowerCase()));
  if(!pair||(pair[2]&&(pair[2]==='le')!==(pair[1]==='tutte')))return null;
  if(!boundedClassMatch(pair[3],pair[7],pair[1],pair[6])&&!(pair[9]&&boundedClassMatch(pair[3],pair[9],pair[1],pair[8])))return null;
  if(pair[10]&&!/^(?:che cosa|cosa|quale conclusione|quale conseguenza(?: logica)?)\s+(?:(?:puoi\s+)?dedu\p{L}*|(?:si\s+)?infer\p{L}*|(?:ne )?segue(?: necessariamente)?)\s*\?$/iu.test(pair[10]))return null;
  const universe=[null,pair[3],pair[4]],individual=[null,pair[5],pair[7]];
  const predicate=singularPredicate(universe[2]);
  if(!predicate)return null;
  return {kind:'DEDUCTION_FROM_USER_PREMISES',subject:individual[1],predicate:predicate.word,article:predicate.article,
    user_premises_only:true,world_truth_attested:false,authority:0};
}
// Bounded arithmetic method: universal divisibility over positive integers.
// A witness is a concrete refutation of this proposition, not a world claim.
export function boundedCounterexample(text){
 if(typeof text!=='string'||text.length>4096)return null;
 const lang=critiqueRequestLanguage(text);if(!lang)return null;
 const m=(lang==='en'?/^[^:]+: every multiple of ([1-9][0-9]{0,5}) is divisible by ([1-9][0-9]{0,5})[.]?$/iu:/^[^:]+: ogni multiplo di ([1-9][0-9]{0,5}) e divisibile per ([1-9][0-9]{0,5})[.]?$/iu).exec(reflectiveWord(text).trim());
 if(!m)return null;
 const a=Number(m[1]),b=Number(m[2]),remainder=a%b;
 return {kind:'POSITIVE_INTEGER_DIVISIBILITY',a,b,remainder,witness:remainder===0?null:a,authority:0,world_truth_attested:false};
}
// RCI/1: exact, non-quoted verification questions reuse the existing arithmetic
// oracle. No general assertion classifier, evidence writer or authority.
export function implicitDivisibility(text){
 const t=reflectiveWord(text).trim();
 const en=/^is every multiple of ([1-9][0-9]{0,5}) divisible by ([1-9][0-9]{0,5})\?$/u.exec(t);
 const it=/^e vero che ogni multiplo di ([1-9][0-9]{0,5}) e divisibile per ([1-9][0-9]{0,5})\?$/u.exec(t);
 if(en)return {language:'en',oracle:boundedCounterexample(`Challenge my premise: every multiple of ${en[1]} is divisible by ${en[2]}.`)};
 if(it)return {language:'it',oracle:boundedCounterexample(`Contesta la premessa: ogni multiplo di ${it[1]} e divisibile per ${it[2]}.`)};
 return null;
}
export function deriveReflectiveFrame(text,{kind='EXPLAIN',subject='GENERAL',character=false}={}){
  if(typeof text!=='string'||!text.trim()||text.length>4096 ||
     !['EXPLAIN','RECALL','VERIFY','DECIDE','PLAN'].includes(kind)||
     !['GENERAL','HUMAN','SOFTWARE','MIXED'].includes(subject))throw new TypeError('invalid reflective request');
  const clean=text.trim(),t=reflectiveWord(clean);
  const simple=/(?:\b(?:semplice|facile|bambino|principiante|simple|beginner)\b|in parole povere)/u.test(t);
  const short=/(?:\b(?:breve|brevissimo|sintesi|sintetico|short|brief)\b)/u.test(t);
  const deep=/(?:\b(?:approfondit|dettagliat|completo|esaustiv|deep|detailed|thorough)\w*|passo per passo)/u.test(t);
  const style=simple?'SIMPLE':short?'SHORT':deep?'DETAILED':clean.length<35?'SHORT':'NORMAL';
  const directDeduction=boundedDeduction(clean);
  const operations=[];
  const implicit=character===true&&subject==='GENERAL'?(implicitDivisibility(clean)?.oracle??null):null;
  if(critiqueRequestLanguage(clean)||implicit)operations.push('COUNTEREXAMPLE');
  if(directDeduction||/\b(?:deduc|inferisc|inferire|conseguenza logic|deduc|entail|logically follow)/u.test(t))operations.push('DEDUCE');
  if(/\b(?:ipotesi|ipotizz|perche|cause|potrebbero|possibil|spiegazioni alternative|why|possible causes|hypothes)/u.test(t))operations.push('ABDUCE');
  if(/\b(?:analogia|analogie|astrai|astra|astrazion|in comune|somiglianz|principio general|struttura comune|analog|abstract|common structure)/u.test(t))operations.push('ABSTRACT');
  if(/\b(?:analogia|analogie|confront|paragon|confut|controesemp|differenz|analogy|counterexample|compare)/u.test(t)){
    if(!operations.includes('ABSTRACT'))operations.push('ABSTRACT');
    operations.push('COUNTEREXAMPLE');
  }
  const ranked=[...new Set(operations)];
  // Explicit falsification beats optional elaboration when budgets conflict.
  if(ranked.length>3&&/\b(?:confut\w*|controesemp\w*|counterexample|refut\w*)/u.test(t)){
    ranked.splice(ranked.indexOf('COUNTEREXAMPLE'),1);ranked.unshift('COUNTEREXAMPLE');
  }
  const selected=ranked.slice(0,3),deferred=ranked.filter(x=>!selected.includes(x));
  const goal=kind==='RECALL'?'Recall attributable material when available':
    kind==='VERIFY'?'Examine the claim and available verification':
    kind==='PLAN'?'Propose ordered reversible steps':
    kind==='DECIDE'?'Compare actual options and tradeoffs':
    'Answer the main human question directly';
  return {schema:'ikant-edu-reflective-method/1',goal,source_request:clean.slice(0,180),
    intent_kind:kind,subject_scope:subject,style,operations:selected,deferred_operations:deferred,
    obligations:['DIRECT_RELEVANT_ANSWER','BOUND_CLAIMS_TO_SOURCES',
      ...(selected.includes('ABDUCE')?['HYPOTHESES_ARE_NOT_FACTS']:[]),
      ...(selected.includes('ABSTRACT')?['STATE_ABSTRACTION_LIMITS']:[]),
      ...(selected.includes('COUNTEREXAMPLE')?['CONSIDER_VALID_COUNTEREXAMPLE']:[])],
    ...(character===true?{constitutional_review:implicit?'BOUNDED_COUNTEREXAMPLE':'LIGHT_REVIEW',...(implicit?{counterexample:implicit}:{})}:{}),
    conclusion:directDeduction,authority:0,new_owner:false,world_truth_attested:false,
    reasoning_trace_exposed:false,max_revision_attempts:1};
}
export function observeReflectiveAnswer(question,answer,frame){
  if(typeof question!=='string'||typeof answer!=='string'||frame?.schema!=='ikant-edu-reflective-method/1')throw new TypeError('invalid observed response');
  const q=reflectiveWord(question).replace(/\s+/g,' ').trim();
  const a=reflectiveWord(answer).replace(/\s+/g,' ').trim();
  const echo=a.includes('affronto la richiesta:') || a.startsWith('i will address:') || a===q;
  const nearEmpty=answer.trim().length<20;
  // Token overlap can flag a possible omission, never attest world truth.
  // Restrict to substantive terms and never claim this is a semantic judge.
  const contentWords=s=>new Set((s.match(/[a-z\p{L}]{5,}/gu)??[]).filter(x=>!['spiega','dimmi','risposta','questa','quello','descrivi','explain','please','about','which','could','would','answer'].includes(x)));
  const qWords=contentWords(q),aWords=contentWords(a);
  const offTopic=qWords.size>0&&aWords.size>0&&![...qWords].some(x=>aWords.has(x));
  const risks=[...(echo?['PROMPT_ECHO']:[]),...(nearEmpty?['TOO_SHORT_TO_BE_USEFUL']:[]),...(offTopic?['OFF_TOPIC']:[])];
  return {schema:'ikant-edu-reflective-observation/1',status:risks.length?'POTENTIAL_ANSWER_GAP':'NO_LEXICAL_GAP_DETECTED',
    risks,authority:0,truth_verified:false,semantic_correctness_attested:false,
    completeness_attested:false,repair_performed:false,world_outcome:'NOT_ATTESTED'};
}

export function semanticConcepts(text,{ablate=false}={}) {
  if(ablate)return {schema:'ikant-semantic-concepts/1',concepts:[],method:'ABLATION'};
  if(typeof text!=='string'||text.length>4096)throw new TypeError('invalid semantic input');
  const ws=words(text),concepts=[];
  for(const [concept,stems] of Object.entries(VOCAB))if([...ws].some(w=>stems.some(st=>w.startsWith(st))))concepts.push(concept);
  return {schema:'ikant-semantic-concepts/1',concepts,method:'FINITE_BILINGUAL_COMPOSITION_NOT_OPEN_GENERALIZATION'};
}
// R9: context-dependent, source-typed epistemic horizon. This is a derived
// decision aid, never evidence, approval, identity or an external observation.
const CHECKS=Object.freeze({
  DECIDE:['ALTERNATIVES','CRITERIA','INDEPENDENT_EVIDENCE','CONSEQUENCES'],
  VERIFY:['CLAIM','INDEPENDENT_SOURCE','TEMPORAL_VALIDITY'],
  RECALL:['MEMORY_PROVENANCE','CONTEXT_MATCH'],
  PLAN:['GOAL','DEPENDENCIES','CHECKPOINTS','HUMAN_REVIEW'],
  EXPLAIN:['QUESTION','BOUNDARIES']
});
export function deriveEpistemicHorizon({intentKind,text,sourceCount=0,verifiedCount=0,conflicts=0,stale=0,memoryCount=0}={}){
  if(!Object.hasOwn(CHECKS,intentKind)||typeof text!=='string'||text.length>4096 ||
    [sourceCount,verifiedCount,conflicts,stale,memoryCount].some(x=>!Number.isSafeInteger(x)||x<0)||verifiedCount>sourceCount)
    throw new TypeError('invalid horizon input');
  const prerequisites=[...CHECKS[intentKind]], gaps=[];
  if(['VERIFY','DECIDE'].includes(intentKind)&&verifiedCount===0)gaps.push('INDEPENDENT_ORACLE_MISSING');
  if(conflicts>0)gaps.push('UNRESOLVED_CONTRADICTION');
  if(stale>0)gaps.push('FRESH_OBSERVATION_MISSING');
  if(intentKind==='RECALL'&&memoryCount===0)gaps.push('NO_ATTRIBUTABLE_MEMORY');
  const sourceClasses=sourceCount>0?['CALLER_ATTRIBUTED']:[];
  return {schema:'ikant-r9-epistemic-horizon/1',goal:intentKind,prerequisites,gaps,
    source_classes:sourceClasses,independent_oracles:verifiedCount,verified_world_truth:false,
    human_intent_source:'USER_TEXT',derived_inference_source:'SOFTWARE_HYPOTHESIS',
    permission:'NONE',status:gaps.length?'UNRESOLVED':'BOUNDED_ANSWERABLE',
    claim:'HORIZON_IS_NOT_PROOF_OF_CORRECTNESS'};
}
// R9: abductive relation hypotheses; composition alters the check to perform,
// not the factual support count or an unseen stakeholder's private interests.
// Shared canonical neutral constructors; used only after validated dependencies.
export function emptyConceptRelations(){return {schema:'ikant-r9-semantic-relations/1',hypotheses:[],source:'FINITE_TYPED_GRAPH',factual_support:0};}
export function deriveConceptRelations(concepts,{ablate=false}={}){
  if(!Array.isArray(concepts)||concepts.length>10||concepts.some(x=>!Object.hasOwn(VOCAB,x)))throw new TypeError('invalid concepts');
  if(ablate)return {schema:'ikant-r9-semantic-relations/1',hypotheses:[],source:'ABLATION',factual_support:0};
  if(concepts.length<2)return emptyConceptRelations();
  const pairs=[['COST','CHOICE','TRADEOFF'],['RISK','CHOICE','UNCERTAINTY'],['TIME','GOAL','MILESTONE'],
    ['EVIDENCE','CAUSE','CAUSAL_VALIDATION'],['MEMORY','EVIDENCE','RECALL_PROVENANCE'],['RELATION','CHOICE','STAKEHOLDER_IMPACT']];
  const have=new Set(concepts);
  return {schema:'ikant-r9-semantic-relations/1',hypotheses:pairs.filter(([a,b])=>have.has(a)&&have.has(b)).map(([a,b,relation])=>
    ({a,b,relation,status:'UNVERIFIED_SEMANTIC_HYPOTHESIS'})),source:'FINITE_TYPED_GRAPH',factual_support:0};
}
export function deriveStakeholderQuestions(social,{ablate=false}={}){
  const roles=social?.stakeholders;
  if(!Array.isArray(roles)||roles.length>5 || roles.some(x=>x.origin!=='EXPLICIT_TEXT_ONLY'||x.interests!=='UNKNOWN'))throw new TypeError('untrusted social representation');
  return stakeholderQuestionsFromRoles(ablate?[]:roles);
}
export function emptyStakeholderQuestions(){return stakeholderQuestionsFromRoles([]);}
function stakeholderQuestionsFromRoles(roles){
  const r=roles.map(({role})=>({role,missing:'OBSERVED_IMPACT_AND_PREFERENCE',
    may_choose_for_them:false,traits_inferred:false}));
  return {schema:'ikant-r9-social-impact/1',questions:r,requires_comparison:r.length>=2,
    authority:'NONE',not_a_psychological_profile:true};
}
export function reviseLongHorizon(plan,{checkpoint='scope',outcome='UNKNOWN',approved=false}={}){
  if(plan?.schema!=='ikant-long-horizon/1'||!Array.isArray(plan.steps)||
    !['scope','pilot','review'].includes(checkpoint)||!['PASS','FAIL','UNKNOWN'].includes(outcome)||approved!==true)
    throw new TypeError('invalid or unauthorized manual replan');
  if(!plan.proposed||!plan.steps.some(x=>x.id===checkpoint))throw new TypeError('missing planned checkpoint');
  const order=['scope','pilot','review'];const idx=order.indexOf(checkpoint);
  return {schema:'ikant-r9-replanning-preview/1',checkpoint,outcome,
    next:outcome==='FAIL'?'REVISIT_CURRENT':outcome==='PASS'?(order[idx+1]??'HUMAN_CLOSE'):'SEEK_EVIDENCE',
    consumes:'CALLER_ATTESTED_CHECKPOINT_NOT_WORLD_VERIFIED',background_execution:false,
    state_written:false,execution_authorized:false,source:'EXPLICIT_HUMAN_REVIEW'};
}
// Bounded bilingual proposition recognition. Unknown syntax is not equivalence.
// Only explicit entity identifiers and a closed relation vocabulary participate.
// Neither this parser nor its result establishes evidence or permission.
const PROPOSITION_RELATIONS=Object.freeze([
 ['LIQUIDITY_RISK',/^(?:has liquidity risk|faces cash shortfall risk|presenta un rischio di liquidità|rischia una carenza di cassa|faces (?:the )?possibility of a cash shortage|may run short of cash)$/u],
 ['SERVICE_AVAILABLE',/^(?:is available|is operational|è disponibile|è operativo)$/u],
 ['ACCESS_REVOKED',/^(?:has revoked access|has withdrawn access|ha revocato l'accesso|ha ritirato l'accesso|has (?:removed|cancelled) the (?:previously granted access|access permission))$/u]
]);
function boundedProposition(text){
 if(typeof text!=='string'||text.length>4096)return null;
 // No quote stripping, Unicode folding, stemming, or substring interpretation.
 const clean=text.trim().toLowerCase().replace(/^(?:explain|recall|verify|spiega|ricorda|verifica)\s+/u,'').replace(/[.?]$/u,'');
 const m=/^(?:the |il )?(project|progetto|service|servizio|account|conto) ([a-z][a-z0-9-]{0,31}) (.+)$/u.exec(clean);
 if(!m)return null;
 const entity=({project:'PROJECT',progetto:'PROJECT',service:'SERVICE',servizio:'SERVICE',account:'ACCOUNT',conto:'ACCOUNT'})[m[1]]+':'+m[2];
 let predicate=m[3],negative=false;
 const neg=/^(?:not |non )/u.exec(predicate);
 if(neg){negative=true;predicate=predicate.slice(neg[0].length);}
 else if(predicate.startsWith('is not ')){negative=true;predicate='is '+predicate.slice(7);}
 else if(predicate.startsWith('does not have ')){negative=true;predicate='has '+predicate.slice(14);}
 else if(predicate==='faces no possibility of a cash shortage'){negative=true;predicate='has liquidity risk';}
 else if(/^has not (?:revoked|withdrawn) access$/u.test(predicate)){negative=true;predicate='has '+predicate.slice(8);}
 const row=PROPOSITION_RELATIONS.find(([,p])=>p.test(predicate));
 return row?{entity,relation:row[0],negative}:null;
}
export function compareBoundedPropositions(query,statement){
 const q=boundedProposition(query),s=boundedProposition(statement);
 if(!q||!s)return 'UNKNOWN';
 if(q.entity!==s.entity)return 'DISTINCT_ENTITY';
 if(q.relation!==s.relation)return 'DISTINCT_RELATION';
 return q.negative===s.negative?'EQUIVALENT':'CONTRADICTORY';
}
export function semanticSimilarity(a,b) {
  const x=new Set(semanticConcepts(a).concepts),y=new Set(semanticConcepts(b).concepts);
  if(!x.size||!y.size)return 0;
  return [...x].filter(k=>y.has(k)).length/Math.max(x.size,y.size);
}
export function inferSocialContext(text,{ablate=false}={}){
  if(typeof text!=='string'||text.length>4096)throw new TypeError('invalid social input');
  if(ablate)return {schema:'ikant-social-context/1',stakeholders:[],requires_impact_review:false,traits_inferred:false,scope:'ABLATION'};
  const t=norm(text),roles=[['TEAM',/\b(team|collegh\w*|colleghi|collaborator\w*|coworker\w*|employees?)\b/],
    ['CUSTOMER',/\b(client\w*|customer\w*|utente|utenti)\b/],
    ['FAMILY',/\b(famigl\w*|family|parent\w*|figli\w*)\b/],
    ['PARTNER',/\b(partner\w*|fornitor\w*|supplier\w*)\b/],
    ['PUBLIC',/\b(cittadin\w*|pubblic\w*|community)\b/]];
  const stakeholders=roles.filter(([,p])=>p.test(t)).map(([role])=>({role,origin:'EXPLICIT_TEXT_ONLY',interests:'UNKNOWN'}));
  return {schema:'ikant-social-context/1',stakeholders,requires_impact_review:stakeholders.length>=2,
    traits_inferred:false,scope:'EPHEMERAL_HYPOTHESIS_NOT_THEORY_OF_MIND_PROOF'};
}
export function proposeLongHorizon(text,{ablate=false}={}){
  if(typeof text!=='string'||text.length>4096)throw new TypeError('invalid horizon input');
  const t=norm(text), long=/\b(?:[2-9]|1[0-9]|[2-9][0-9])\s*(?:mesi|mese|months?|settimane|weeks?)\b|\b(?:ann\w*|years?|annual\w*|long.term|lungo.periodo)\b/i.test(t);
  const proposed=long && /pian|plan|organizz|roadmap|progett|strategy|strategia|obiett|goal|prepar/i.test(t) && !ablate;
  return {schema:'ikant-long-horizon/1',proposed,steps:proposed?[
    {id:'scope',depends_on:[],gate:'HUMAN_GOAL_AND_LIMITS'},
    {id:'pilot',depends_on:['scope'],gate:'EVIDENCE_AND_HUMAN_REVIEW'},
    {id:'review',depends_on:['pilot'],gate:'REPLAN_FROM_OBSERVED_OUTCOME'}]:[],
    background_execution:false,material_actions_authorized:false,commit_requires_operator:true,
    time_claim:'USER_TEXT_HORIZON_ONLY_NO_CLOCK_OR_SCHEDULER'};
}
export function initialProcedural(){return {schema:'ikant-procedural/1',feedback_count:0,losses:{EXPLAIN:0,VERIFY:0,RECALL:0,PLAN:0,DECIDE:0},context_losses:{},source:'CALLER_ATTRIBUTED_FEEDBACK_ONLY'};}
export function updateProcedural(procedure,{previousKind,correct,contextKey=null,ablate=false}={}) {
  if(!procedure||procedure.schema!=='ikant-procedural/1'||!Object.hasOwn(procedure.losses,previousKind)||typeof correct!=='boolean')throw new TypeError('invalid procedural feedback');
  if(contextKey!==null && !Object.hasOwn(VOCAB,contextKey))throw new TypeError('invalid procedural context');
  const result=structuredClone(procedure); result.context_losses??={};
  if(ablate)return result;
  result.feedback_count=Math.min(100000,result.feedback_count+1);
  result.losses[previousKind]=Math.max(-2,Math.min(2,result.losses[previousKind]+(correct?-.5:1)));
  if(contextKey!==null){const key=previousKind+':'+contextKey;
    result.context_losses[key]=Math.max(-2,Math.min(2,(result.context_losses[key]??0)+(correct?-.5:1)));}
  return result;
}
// RCI/4: one threshold for both the existing caution and its method consumer.
// Calibration experiments may replace this constant in disposable source copies;
// the admitted runtime has no caller-controlled threshold or new state field.
const PROCEDURAL_CAUTION_THRESHOLD=1.5;
export function proceduralContextCaution(procedure,kind,concepts=[]){
  const contexts=procedure?.context_losses??{};
  return concepts.some(c=>(contexts[kind+':'+c]??0)>=PROCEDURAL_CAUTION_THRESHOLD);
}
export function proceduralCaution(procedure,kind,concepts=[]){
  const contexts=procedure?.context_losses??{};
  if(concepts.length>0 && Object.keys(contexts).length>0)
    return proceduralContextCaution(procedure,kind,concepts);
  return (procedure?.losses?.[kind]??0)>=PROCEDURAL_CAUTION_THRESHOLD;
}
function decodeMedia(media) {
  if(!media||typeof media!=='object'||Array.isArray(media)||!['image/png','audio/wav'].includes(media.type)||typeof media.base64!=='string'||media.base64.length>90000 || !/^[a-zA-Z0-9+/]+={0,2}$/.test(media.base64))throw new TypeError('unsupported or invalid media');
  const buf=Buffer.from(media.base64,'base64');
  if(buf.length>65536||buf.length<24||buf.toString('base64')!==media.base64)throw new TypeError('invalid media payload');
  return buf;
}
function crc32(buf){
  let crc=0xffffffff;
  for(const byte of buf){crc^=byte;for(let i=0;i<8;i++)crc=(crc>>>1)^((crc&1)?0xedb88320:0);}
  return (crc^0xffffffff)>>>0;
}
function pngPerception(buf) {
  if(!buf.subarray(0,8).equals(Buffer.from('89504e470d0a1a0a','hex')))throw new TypeError('PNG_SIGNATURE_INVALID');
  let off=8, w=0,h=0,channels=0, idat=[],iend=false;
  while(off+12<=buf.length){
    const len=buf.readUInt32BE(off),name=buf.toString('ascii',off+4,off+8);off+=8;
    if(len>65536||off+len+4>buf.length)throw new TypeError('PNG_CHUNK_INVALID');
    const chunk=buf.subarray(off,off+len),declaredCrc=buf.readUInt32BE(off+len);
    if(crc32(buf.subarray(off-4,off+len))!==declaredCrc)throw new TypeError('PNG_CRC_INVALID');
    off+=len+4;
    if(name==='IHDR'){
      if(len!==13||w)throw new TypeError('PNG_IHDR_INVALID');
      w=chunk.readUInt32BE(0);h=chunk.readUInt32BE(4);
      if(!w||!h||w*h>16384||chunk[8]!==8||![0,2,6].includes(chunk[9])||chunk[10]!==0||chunk[11]!==0||chunk[12]!==0)throw new TypeError('PNG_FORMAT_UNSUPPORTED');
      channels=chunk[9]===0?1:chunk[9]===2?3:4;
    } else if(name==='IDAT')idat.push(chunk);
    else if(name==='IEND'){if(len!==0||off!==buf.length)throw new TypeError('PNG_IEND_INVALID');iend=true;break;}
    else if(/^[A-Z]/.test(name))throw new TypeError('PNG_CRITICAL_CHUNK_UNSUPPORTED');
  }
  if(!iend||!w||!idat.length)throw new TypeError('PNG_INCOMPLETE');
  const stride=w*channels, expected=(stride+1)*h;
  if(expected>100000)throw new TypeError('PNG_PIXEL_LIMIT');
  const data=inflateSync(Buffer.concat(idat),{maxOutputLength:expected+1});
  if(data.length!==expected)throw new TypeError('PNG_PIXEL_DATA_LENGTH');
  let prev=Buffer.alloc(stride),pos=0,sum=0,sumSq=0,gradient=0,prevLuma=null,previousPixels=null;
  for(let y=0;y<h;y++){
    const filter=data[pos++],row=Buffer.alloc(stride);
    if(filter>4)throw new TypeError('PNG_FILTER_INVALID');
    for(let x=0;x<stride;x++){
      const raw=data[pos++],a=x>=channels?row[x-channels]:0,b=prev[x],c=x>=channels?prev[x-channels]:0;
      const p=a+b-c,pa=Math.abs(p-a),pb=Math.abs(p-b),pc=Math.abs(p-c);
      const predict=pa<=pb&&pa<=pc?a:pb<=pc?b:c;
      row[x]=(raw+(filter===0?0:filter===1?a:filter===2?b:filter===3?Math.floor((a+b)/2):predict))&255;
    }
    const rowLuma=[];
    for(let x=0;x<stride;x+=channels){
      const v=channels===1?row[x]:(row[x]*.2126+row[x+1]*.7152+row[x+2]*.0722);
      sum+=v;sumSq+=v*v;rowLuma.push(v);
      if(x>=channels)gradient+=Math.abs(v-rowLuma[rowLuma.length-2]);
      if(previousPixels)gradient+=Math.abs(v-previousPixels[rowLuma.length-1]);
    }
    previousPixels=rowLuma;
    prev=row;
  }
  const brightness=sum/(w*h*255);
  const variance=Math.max(0,sumSq/(w*h)-(sum/(w*h))**2);
  const contrast=Math.sqrt(variance)/255;
  const edges=gradient/(255*(Math.max(0,w-1)*h+Math.max(0,h-1)*w||1));
  return {kind:'IMAGE_PIXELS',width:w,height:h,brightness:brightness<.33?'DARK':brightness>.66?'LIGHT':'MID',
    contrast:contrast<.12?'LOW':'HIGH',edge_strength:edges<.12?'LOW':'HIGH',
    claim_scope:'PIXEL_BRIGHTNESS_ONLY_NO_OBJECT_RECOGNITION'};
}
function wavePerception(buf) {
  if(buf.toString('ascii',0,4)!=='RIFF'||buf.toString('ascii',8,12)!=='WAVE'||buf.readUInt32LE(4)+8!==buf.length)throw new TypeError('WAVE_HEADER_INVALID');
  let off=12,rate=null,format=null,channels=null,bits=null,data=null;
  while(off+8<=buf.length){const kind=buf.toString('ascii',off,off+4),len=buf.readUInt32LE(off+4);off+=8;
    if(off+len>buf.length)throw new TypeError('WAVE_CHUNK_INVALID');
    if(kind==='fmt '){if(len<16)throw new TypeError('WAVE_FORMAT_INVALID');format=buf.readUInt16LE(off);channels=buf.readUInt16LE(off+2);rate=buf.readUInt32LE(off+4);bits=buf.readUInt16LE(off+14);}
    if(kind==='data')data=buf.subarray(off,off+len);
    off+=len+(len&1);
  }
  if(off!==buf.length||format!==1||channels!==1||bits!==16||!Number.isInteger(rate)||rate<8000||rate>48000||!data||data.length<16||data.length%2||data.length/2>rate*4)throw new TypeError('WAVE_PCM16_MONO_REQUIRED');
  let power=0,crossings=0,previous=0;for(let i=0;i<data.length;i+=2){const v=data.readInt16LE(i)/32768;power+=v*v;if(i && (v>=0)!==(previous>=0))crossings++;previous=v;}
  const rms=Math.sqrt(power/(data.length/2));
  return {kind:'AUDIO_WAVEFORM',duration_ms:Math.round(data.length/2/rate*1000),loudness:rms<.03?'QUIET':rms>.3?'LOUD':'MODERATE',
    zero_crossing:crossings/(data.length/2)<.025?'LOW':'HIGH',
    claim_scope:'WAVEFORM_LOUDNESS_ONLY_NO_SPEECH_RECOGNITION'};
}
export function perceiveMedia(media,{ablate=false}={}){
  if(media==null)return {schema:'ikant-bounded-perception/1',present:false,sensor_receipt:'UNAVAILABLE'};
  const buf=decodeMedia(media);const sha256=hash(buf);
  if(ablate)return {schema:'ikant-bounded-perception/1',present:true,sensor_receipt:'ABLATION',sha256};
  const signal=media.type==='image/png'?pngPerception(buf):wavePerception(buf);
  return {schema:'ikant-bounded-perception/1',present:true,sensor_receipt:'LOCAL_BYTES_PARSED_NOT_HOST_ATTESTED',sha256,
    media_type:media.type,signal,private_raw_bytes_persisted:false,external_semantics_verified:false};
}
