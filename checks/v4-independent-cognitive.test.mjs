// Independent audit cases: deliberately RED on PR #8 baseline.
// Do not report CI green as acceptance while any of these fail.
import test from 'node:test';
import assert from 'node:assert/strict';
import {cognitiveTurn,understandIntent} from '../src/core.mjs';
import {deriveReflectiveFrame,observeReflectiveAnswer} from '../src/faculties.mjs';
test('not-all universal cannot entail affirmative conclusion',async()=>{
 const r=await cognitiveTurn({text:'Non tutti i gatti sono mammiferi. Felix è un gatto. Che cosa puoi dedurre?'});
 assert.equal(r.result.reflection.conclusion,null);
});
test('quoted premises do not override main request',async()=>{
 const r=await cognitiveTurn({text:'Nel romanzo si legge: «Tutti i gatti sono mammiferi. Felix è un gatto.» Descrivi lo stile del romanzo.'});
 assert.equal(r.result.reflection.conclusion,null);
});
test('unrelated explicit final question not overridden by logic',async()=>{
 const r=await cognitiveTurn({text:'Tutti i gatti sono mammiferi. Felix è un gatto. Ora dimmi chi era Socrate.'});
 assert.doesNotMatch(r.result.answer,/^Felix è un mammifero/);
});
test('Italian predicate morphology remains valid',async()=>{
 const r=await cognitiveTurn({text:'Tutte le donne sono persone. Maria è una donna. Che cosa deduci?'});
 assert.match(r.result.answer,/Maria è una persona/);
});
test('request of prior name is RECALL',()=>assert.equal(understandIntent('Ti ricordi come mi chiamo?').kind,'RECALL'));
test('inverted recall is RECALL',()=>assert.equal(understandIntent('Cosa ti ricordi della nostra conversazione?').kind,'RECALL'));
test('English prior self-introduction is RECALL',()=>assert.equal(understandIntent('Do you remember how I introduced myself?').kind,'RECALL'));
test('explicit counterexample not cut by max-3 operation budget',()=>{
 const f=deriveReflectiveFrame('Deduci una conseguenza, proponi cause, fai analogie e poi confuta con un controesempio');
 assert.ok(f.operations.includes('COUNTEREXAMPLE'));
});
test('observer does not accept an unrelated answer as adequate',()=>{
 const q='Spiega la fotosintesi',f=deriveReflectiveFrame(q),o=observeReflectiveAnswer(q,'La Luna è fatta di formaggio.',f);
 assert.ok(o.risks.some(v=>v==='OFF_TOPIC'||v==='MISSING_OBJECTIVE'));
});
test('positive control valid bounded deduction',async()=>{
 const r=await cognitiveTurn({text:'Tutti i gatti sono mammiferi. Felix è un gatto. Che cosa puoi dedurre?'});
 assert.match(r.result.answer,/Felix è un mammifero/);
});
