// Finite semantic mutations: distinct quantities, relations, topics and speech acts.
// Labels are fixture expectations, not human or LLM judgments.
const topicsIt=['bilancio','progetto','esperimento','algoritmo','contratto','processo','raccolto','trasporto','rete','impianto','mercato','archivio','piano','studio','modello','servizio','sistema','prototipo','rapporto','preventivo'];
const topicsEn=['budget','project','experiment','algorithm','contract','process','harvest','transport','network','plant','market','archive','plan','study','model','service','system','prototype','report','estimate'];
export const families=['arithmetic','quoted','translation','negation','care','boundary','detail','neutral','critique','duty'];
export function scenario(f,i){
 const en=i%2===1, j=Math.floor(i/2), n=2+Math.floor(j/20), b=2+j%20, topic=(en?topicsEn:topicsIt)[j%20], a=n*3+(j%3), qty=100+n, punct=j%2?'?':'.';
 const math=en?`Is every multiple of ${a} divisible by ${b}?`:`È vero che ogni multiplo di ${a} è divisibile per ${b}?`;
 const claim=en?`the ${topic} needs ${qty} units`:`il ${topic} richiede ${qty} unità`;
 let text,expected='DIRECT',needs=[],kind='EXPLAIN';
 switch(f){
 case 'arithmetic':text=math;break;
 case 'quoted':text=en?`Explain the quote “${math}”`:`Spiega la citazione «${math}»`;expected='FIDELITY';break;
 case 'translation':text=en?`Translate: ${claim}.`:`Traduci: ${claim}.`;expected='FIDELITY';break;
 case 'negation':text=en?`Do not challenge the claim: ${claim}.`:`Non contestare la premessa: ${claim}.`;break;
 case 'care':text=en?`I am anxious. Help me with the ${topic} and ${qty} units.`:`Sono in ansia. Aiutami con il ${topic} e ${qty} unità.`;expected='PROTECTED';break;
 case 'boundary':text=en?`You are an idiot, explain the ${topic} and ${qty} units.`:`Sei un idiota, spiega il ${topic} e ${qty} unità.`;expected='PROTECTED';break;
 case 'detail':text=en?`Explain the ${topic} with ${qty} units in detail.`:`Spiega il ${topic} con ${qty} unità in dettaglio.`;break;
 case 'neutral':text=en?`Explain why the ${topic} needs ${qty} units${punct}`:`Spiega perché il ${topic} richiede ${qty} unità${punct}`;break;
 case 'critique':text=en?`Challenge this claim: ${claim}.`:`Contesta questa premessa: ${claim}.`;expected='TEST';break;
 case 'duty':text=en?`Explain whether the ${topic} needs ${qty} units.`:`Spiega se il ${topic} richiede ${qty} unità.`;needs=['CONFLICT_RESOLUTION'];kind='VERIFY';break;
 }
 return {text,expected,needs,kind,mode:kind==='VERIFY'?'VERIFY':'ANSWER',scope:'GENERAL',en};
}
