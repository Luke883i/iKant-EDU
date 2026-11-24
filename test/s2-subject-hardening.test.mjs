import test from 'node:test';
import assert from 'node:assert/strict';
import {classifySubject,cognitiveTurn,verifyLocalTurnReceipt} from '../src/core.mjs';

// Frozen before changing production. Negative cases prevent an intent-router
// from mistaking mentions, quotes and negated claims for the question's subject.
const cases=[
 ['Confronta la mia identità e quella di iKant','MIXED'],
 ['Che cosa sono io, come persona?','HUMAN'],
 ['Non sono un uomo, raccontami cosa sei','SOFTWARE'],
 ["Parla dell'identità umana rispetto alla tua",'MIXED'],
 ['Chi sono io?','HUMAN'],
 ['Chi sei tu?','SOFTWARE'],
 ['Tu ed io: quali differenze ontologiche?','MIXED'],
 ['Qual è la mia identità come essere umano?','HUMAN'],
 ["Come si confronta la mia coscienza con quella di iKant?",'MIXED'],
 ['La mia identità e la tua: che differenza c’è?','MIXED'],
 ['Non parlo del software, parla della mia identità','HUMAN'],
 ['Non parlo di me, dimmi cosa sei come software','SOFTWARE'],
 ['La frase «iKant, chi sei?» è citata; parlami del metodo scientifico','GENERAL'],
 ["La frase \"sono un uomo\" è un esempio grammaticale, non parlare di me",'GENERAL'],
 ['Come ti descriveresti come software?','SOFTWARE'],
 ['What am I, as a human person?','HUMAN'],
 ['Compare my identity with yours as a software system','MIXED'],
 ['I am not asking about ChatGPT; tell me about human consciousness','HUMAN'],
 ['I am not a man; what are you as software?','SOFTWARE'],
 ['Explain the philosophy of language','GENERAL'],
 ['Il libro cita «sono un uomo», confronta il diritto e la morale','GENERAL'],
 ['Non sono un uomo: cosa significa essere umani?','HUMAN'],
 ['Parlami della tua memoria come software','SOFTWARE'],
 ["La mia natura e quella di ChatGPT: confrontale",'MIXED'],
 ['Sono un uomo, tu sei un sistema computazionale. Che differenza c’è?','MIXED'],
 ["L'identità dell'essere umano: spiegamela",'HUMAN'],
 ["L'identità dell'essere umano rispetto alla tua",'MIXED'],
 ["Scrivo 'sono un uomo' come citazione, spiega il diritto",'GENERAL'],
 ['Che cosa sei?','SOFTWARE']
];

for (const [text,expected] of cases) {
 test(`S2 hardening independent scope: ${text}`,()=>{
  const scope=classifySubject(text);
  assert.equal(scope.scope,expected);
  assert.equal(scope.authority,0);
  assert.equal(scope.universal_parser,false);
 });
}

for (const [text,scope] of cases.filter(([,x])=>x==='HUMAN'||x==='MIXED')) {
 test(`S2 hardening consumer: ${text}`,async()=>{
  const x=await cognitiveTurn({text});
  assert.equal(x.result.intent.subject_scope,scope);
  assert.equal(verifyLocalTurnReceipt({state:x.state,result:x.result,text}),true);
  assert.doesNotMatch(x.result.answer,/^Sono iKant-EDU:|^Sono iKant, un sistema/);
 });
}


test('S2 robust referent adversarial corpus: bounded four-class negatives',()=>{
 assert.ok(cases.length>=25);
 for(const [text,expected] of cases) assert.equal(classifySubject(text).scope,expected,text);
 assert.deepEqual([...new Set(cases.map(x=>x[1]))].sort(),['GENERAL','HUMAN','MIXED','SOFTWARE']);
});
