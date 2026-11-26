import test from 'node:test';
import assert from 'node:assert/strict';
import {cognitiveTurn,understandIntent,verifyLocalTurnReceipt} from '../src/core.mjs';
import {deriveReflectiveFrame,observeReflectiveAnswer} from '../src/faculties.mjs';
const turn=async text=>cognitiveTurn({text});
test('V4 cognitive: quantified negation is not a valid universal premise',async()=>{
  for(const opening of ['Non tutti','non tutti']){
    const text=opening+' i gatti sono mammiferi. Felix e\u0300 un gatto. Che cosa puoi dedurre?';
    const t=await turn(text);
    assert.equal(t.result.reflection.conclusion,null);
    assert.ok(verifyLocalTurnReceipt({text,state:t.state,result:t.result}));
  }
});
test('V4 cognitive: quoted speech is not promoted to current user premises',async()=>{
  const cases=[
    'Il libro dice: "Tutti i gatti sono mammiferi. Felix e\u0300 un gatto." Spiega la trama.',
    'Nel testo: \u00abTutti i gatti sono mammiferi. Felix e\u0300 un gatto.\u00bb Riassumi il brano.',
    'Si legge: \u201cTutti i gatti sono mammiferi. Felix e\u0300 un gatto.\u201d Descrivi la fonte.'
  ];
  for(const text of cases)assert.equal((await turn(text)).result.reflection.conclusion,null);
});
test('V4 cognitive: unknown plural refuses a fabricated singular',async()=>{
  const x=await turn('Tutti i computer sono infallibili. Marco e\u0300 un computer. Che cosa deduci?');
  assert.equal(x.result.reflection.conclusion,null);
});
test('V4 cognitive: memory requests and mechanism explanations stay distinct',()=>{
  for(const q of ['Ti ricordi come mi chiamo?','Cosa ti ricordi della nostra conversazione?','Do you remember how I introduced myself?'])assert.equal(understandIntent(q).kind,'RECALL');
  for(const q of ['Come funziona la memoria del software?','Explain how memory works','Spiegami la differenza tra memoria umana e software'])assert.equal(understandIntent(q).kind,'EXPLAIN');
});
test('V4 cognitive: operator budget never silently drops explicit refutation',()=>{
  const f=deriveReflectiveFrame('Deduci, formula ipotesi, fai analogie e confuta con un controesempio');
  assert.equal(f.operations.length,3);
  assert.ok(f.operations.includes('COUNTEREXAMPLE'));
  assert.ok(f.deferred_operations.length>0);
});
test('V4 cognitive: lexical observer has no world-truth authority',()=>{
  const q='Spiega la fotosintesi';const f=deriveReflectiveFrame(q);
  const x=observeReflectiveAnswer(q,'La Luna e\u0300 fatta di formaggio.',f);
  assert.ok(x.risks.includes('OFF_TOPIC'));
  assert.equal(x.truth_verified,false);
  assert.equal(x.semantic_correctness_attested,false);
});
